export type CohortNumber = 1 | 2 | 3 | 4;

export type LoanStatus = 'Pending' | 'Active' | 'Completed' | 'Defaulted';

export type RepaymentStatus = 'Pending' | 'Paid' | 'Partial' | 'Overdue';

export type PaymentMethod = 'Bank Transfer' | 'Cash' | 'POS' | 'Cheque';

export interface Guarantor {
  name: string;
  phone: string;
  relationship: string;
  address: string;
}

export interface Beneficiary {
  id: string;
  name: string;
  phone: string;
  businessType: string;
  address: string;
  cohort: CohortNumber;
  guarantor: Guarantor;
  createdAt: string;
}

export interface Repayment {
  id: string;
  loanId: string;
  installmentNo: number;
  dueDate: string; // YYYY-MM-DD
  amountDue: number;
  amountPaid: number;
  paidDate?: string;
  paymentMethod?: PaymentMethod;
  referenceNo?: string;
  status: RepaymentStatus;
  notes?: string;
}

export interface Loan {
  id: string;
  beneficiaryId: string;
  amount: number; // Principal NGN (e.g. 100000)
  tenureMonths: number; // e.g. 6
  adminFeeRate: number; // Percentage, e.g., 0% - 5%
  adminFeeAmount: number; // Computed NGN
  monthlyInstallment: number; // NGN EMI
  gracePeriodDays: number; // Default 14 days
  disbursementDate: string; // YYYY-MM-DD
  status: LoanStatus;
  repayments: Repayment[];
}

export interface FundSummary {
  totalFund: number; // Default 2,000,000 NGN
  totalDisbursed: number;
  totalRecovered: number;
  activeCapitalOutstanding: number;
  availableCashPool: number;
  activeLoansCount: number;
  completedLoansCount: number;
  overdueInstallmentsCount: number;
  cohortCounts: Record<CohortNumber, number>;
}

export interface ActivityLog {
  id: string;
  timestamp: string;
  type: 'REGISTRATION' | 'DISBURSEMENT' | 'REPAYMENT' | 'OVERDUE' | 'COMPLETED';
  description: string;
  amount?: number;
}

export interface SystemSettings {
  organizationName: string;
  totalFund: number;
  maxPerCohort: number;
  defaultLoanAmount: number;
  defaultTenureMonths: number;
  defaultGracePeriodDays: number;
  defaultAdminFeeRate: number;
}
