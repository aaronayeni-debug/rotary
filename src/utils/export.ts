import { Beneficiary, Loan, Repayment } from '../types/microcredit';
import { formatNGN } from './calculator';

export function downloadCSV(filename: string, content: string): void {
  const blob = new Blob([content], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.setAttribute('href', url);
  link.setAttribute('download', filename);
  link.style.visibility = 'hidden';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

export function exportBeneficiariesCSV(beneficiaries: Beneficiary[], loans: Loan[]): void {
  const headers = [
    'Beneficiary ID',
    'Full Name',
    'Phone',
    'Business Type',
    'Address',
    'Cohort',
    'Guarantor Name',
    'Guarantor Phone',
    'Guarantor Relationship',
    'Loan Status',
    'Disbursed Principal',
    'Registration Date'
  ];

  const rows = beneficiaries.map((b) => {
    const loan = loans.find((l) => l.beneficiaryId === b.id);
    const loanStatus = loan ? loan.status : 'Pending Disburse';
    const amount = loan ? loan.amount : 0;

    return [
      `"${b.id}"`,
      `"${b.name}"`,
      `"${b.phone}"`,
      `"${b.businessType}"`,
      `"${b.address.replace(/"/g, '""')}"`,
      `"Cohort ${b.cohort}"`,
      `"${b.guarantor.name}"`,
      `"${b.guarantor.phone}"`,
      `"${b.guarantor.relationship}"`,
      `"${loanStatus}"`,
      `"${amount}"`,
      `"${b.createdAt}"`
    ].join(',');
  });

  const csvContent = [headers.join(','), ...rows].join('\n');
  downloadCSV(`Rotary_Lekki_Beneficiaries_${new Date().toISOString().split('T')[0]}.csv`, csvContent);
}

export function exportLoanAmortizationCSV(loan: Loan, beneficiary?: Beneficiary): void {
  const beneficiaryName = beneficiary ? beneficiary.name : 'Beneficiary';
  const headers = [
    'Installment #',
    'Due Date',
    'Amount Due (NGN)',
    'Amount Paid (NGN)',
    'Status',
    'Paid Date',
    'Payment Method',
    'Reference No'
  ];

  const rows = loan.repayments.map((r) => [
    `"${r.installmentNo}"`,
    `"${r.dueDate}"`,
    `"${r.amountDue}"`,
    `"${r.amountPaid}"`,
    `"${r.status}"`,
    `"${r.paidDate || ''}"`,
    `"${r.paymentMethod || ''}"`,
    `"${r.referenceNo || ''}"`
  ].join(','));

  const meta = [
    `"Rotary Club of Lekki Phase 1 - Amortization Schedule"`,
    `"Beneficiary: ${beneficiaryName}"`,
    `"Loan ID: ${loan.id}"`,
    `"Principal: ${formatNGN(loan.amount)}"`,
    `"Disbursement Date: ${loan.disbursementDate}"`,
    `"Grace Period: ${loan.gracePeriodDays} days"`,
    `""`
  ].join('\n');

  const csvContent = `${meta}\n${headers.join(',')}\n${rows.join('\n')}`;
  downloadCSV(`Amortization_Schedule_${loan.id}_${beneficiaryName.replace(/\s+/g, '_')}.csv`, csvContent);
}

export function exportRepaymentsLedgerCSV(loans: Loan[], beneficiaries: Beneficiary[]): void {
  const headers = [
    'Loan ID',
    'Beneficiary Name',
    'Cohort',
    'Installment #',
    'Due Date',
    'Amount Due (NGN)',
    'Amount Paid (NGN)',
    'Status',
    'Paid Date',
    'Payment Method',
    'Reference No'
  ];

  const rows: string[] = [];

  loans.forEach((loan) => {
    const ben = beneficiaries.find((b) => b.id === loan.beneficiaryId);
    const benName = ben ? ben.name : 'Unknown';
    const cohort = ben ? `Cohort ${ben.cohort}` : 'N/A';

    loan.repayments.forEach((rep) => {
      rows.push([
        `"${loan.id}"`,
        `"${benName}"`,
        `"${cohort}"`,
        `"${rep.installmentNo}"`,
        `"${rep.dueDate}"`,
        `"${rep.amountDue}"`,
        `"${rep.amountPaid}"`,
        `"${rep.status}"`,
        `"${rep.paidDate || ''}"`,
        `"${rep.paymentMethod || ''}"`,
        `"${rep.referenceNo || ''}"`
      ].join(','));
    });
  });

  const csvContent = [headers.join(','), ...rows].join('\n');
  downloadCSV(`Rotary_Lekki_Repayments_Ledger_${new Date().toISOString().split('T')[0]}.csv`, csvContent);
}
