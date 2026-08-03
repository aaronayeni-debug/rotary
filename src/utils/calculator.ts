import { Loan, Repayment, FundSummary, Beneficiary, ActivityLog, CohortNumber } from '../types/microcredit';

/**
 * Formats a number into Nigerian Naira (NGN) string with proper grouping.
 */
export function formatNGN(amount: number, showDecimals: boolean = true): string {
  const rounded = Math.round(amount * 100) / 100;
  const formatted = new Intl.NumberFormat('en-NG', {
    minimumFractionDigits: showDecimals ? 2 : 0,
    maximumFractionDigits: showDecimals ? 2 : 0,
  }).format(rounded);
  return `₦${formatted}`;
}

/**
 * Calculates date addition safely
 */
export function addDays(dateStr: string, days: number): string {
  const date = new Date(dateStr);
  date.setDate(date.getDate() + days);
  return date.toISOString().split('T')[0];
}

export function addMonths(dateStr: string, months: number): string {
  const date = new Date(dateStr);
  date.setMonth(date.getMonth() + months);
  return date.toISOString().split('T')[0];
}

/**
 * Generates 6-month equal monthly installment (EMI) schedule with grace period
 * @param loanId ID of the loan
 * @param disbursementDate YYYY-MM-DD
 * @param principal Amount in NGN (e.g. 100,000)
 * @param tenureMonths e.g. 6
 * @param gracePeriodDays e.g. 14 days post-disbursement before calculation window
 */
export function generateAmortizationSchedule(
  loanId: string,
  disbursementDate: string,
  principal: number,
  tenureMonths: number = 6,
  gracePeriodDays: number = 14
): Repayment[] {
  // Equal monthly installment
  const rawEmi = principal / tenureMonths;
  const monthlyInstallment = Math.round(rawEmi * 100) / 100;
  
  // Base date after grace period
  const graceEndDate = addDays(disbursementDate, gracePeriodDays);
  
  const repayments: Repayment[] = [];
  
  for (let i = 1; i <= tenureMonths; i++) {
    // Each month after the grace period ends
    const dueDate = addMonths(graceEndDate, i);
    
    // For final installment, adjust any penny/kobo rounding discrepancy
    let amountDue = monthlyInstallment;
    if (i === tenureMonths) {
      const sumPrevious = monthlyInstallment * (tenureMonths - 1);
      amountDue = Math.round((principal - sumPrevious) * 100) / 100;
    }
    
    repayments.push({
      id: `REP-${loanId}-${i}-${Math.random().toString(36).substring(2, 7)}`,
      loanId,
      installmentNo: i,
      dueDate,
      amountDue,
      amountPaid: 0,
      status: 'Pending',
    });
  }
  
  return repayments;
}

/**
 * Checks all loans and updates repayment statuses to 'Overdue' if due date is in the past and unpaid.
 * Also checks if loans are completed (all repayments paid).
 */
export function updateLoanStatuses(loans: Loan[], currentDateStr: string = new Date().toISOString().split('T')[0]): {
  updatedLoans: Loan[];
  newActivityLogs: ActivityLog[];
} {
  const logs: ActivityLog[] = [];
  
  const updatedLoans = loans.map((loan) => {
    let allPaid = true;
    let hasOverdue = false;
    
    const updatedRepayments = loan.repayments.map((rep) => {
      let newStatus = rep.status;
      
      if (rep.amountPaid >= rep.amountDue) {
        newStatus = 'Paid';
      } else if (rep.dueDate < currentDateStr) {
        newStatus = 'Overdue';
        hasOverdue = true;
        allPaid = false;
      } else {
        if (rep.amountPaid > 0) {
          newStatus = 'Partial';
        } else {
          newStatus = 'Pending';
        }
        allPaid = false;
      }
      
      return { ...rep, status: newStatus as any };
    });

    let newLoanStatus = loan.status;
    if (allPaid && loan.repayments.length > 0 && loan.status !== 'Completed') {
      newLoanStatus = 'Completed';
      logs.push({
        id: `LOG-${Date.now()}-${Math.random().toString(36).substring(2, 5)}`,
        timestamp: new Date().toISOString(),
        type: 'COMPLETED',
        description: `Loan #${loan.id} fully repaid and completed!`,
        amount: loan.amount,
      });
    } else if (hasOverdue && loan.status === 'Active') {
      // Still active but has overdue payments
      newLoanStatus = 'Active';
    }

    return {
      ...loan,
      status: newLoanStatus,
      repayments: updatedRepayments,
    };
  });

  return { updatedLoans, newActivityLogs: logs };
}

/**
 * Calculates current real-time fund summary metrics.
 */
export function calculateFundSummary(
  totalFund: number,
  beneficiaries: Beneficiary[],
  loans: Loan[]
): FundSummary {
  let totalDisbursed = 0;
  let totalRecovered = 0;
  let activeLoansCount = 0;
  let completedLoansCount = 0;
  let overdueInstallmentsCount = 0;

  loans.forEach((loan) => {
    totalDisbursed += loan.amount;
    
    if (loan.status === 'Active') {
      activeLoansCount++;
    } else if (loan.status === 'Completed') {
      completedLoansCount++;
    }

    loan.repayments.forEach((rep) => {
      totalRecovered += rep.amountPaid;
      if (rep.status === 'Overdue') {
        overdueInstallmentsCount++;
      }
    });
  });

  // Active capital outstanding = Total Principal Disbursed - Principal Recovered
  const activeCapitalOutstanding = Math.max(0, totalDisbursed - totalRecovered);
  
  // Available Cash Pool = Total Fund - Total Disbursed + Total Recovered
  const availableCashPool = totalFund - totalDisbursed + totalRecovered;

  const cohortCounts: Record<CohortNumber, number> = {
    1: 0,
    2: 0,
    3: 0,
    4: 0,
  };

  beneficiaries.forEach((b) => {
    if (b.cohort in cohortCounts) {
      cohortCounts[b.cohort]++;
    }
  });

  return {
    totalFund,
    totalDisbursed,
    totalRecovered,
    activeCapitalOutstanding,
    availableCashPool,
    activeLoansCount,
    completedLoansCount,
    overdueInstallmentsCount,
    cohortCounts,
  };
}
