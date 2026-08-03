import { Loan, Repayment, Beneficiary } from '../types/microcredit';
import { formatNGN } from './calculator';

/**
 * Builds a wa.me WhatsApp deep-link with a pre-filled text message.
 * If phone is provided, it pre-selects the recipient.
 */
export function buildWhatsAppUrl(message: string, phone?: string): string {
  const encoded = encodeURIComponent(message);
  const base = phone
    ? `https://wa.me/${phone.replace(/\D/g, '')}` // strip non-digits
    : 'https://wa.me';
  return `${base}?text=${encoded}`;
}

/**
 * Generates the WhatsApp disbursement confirmation message (admin → beneficiary).
 */
export function disbursementWhatsAppMessage(
  beneficiary: Beneficiary,
  loan: Loan
): string {
  const emi = formatNGN(loan.monthlyInstallment);
  const firstDue = loan.repayments[0]?.dueDate ?? 'TBD';

  return (
    `*ROTARY CLUB OF LEKKI PHASE 1*\n` +
    `_Microcredit Revolving Fund — Official Disbursement Notice_\n\n` +
    `Dear *${beneficiary.name}*,\n\n` +
    `We are pleased to confirm that your microcredit loan has been successfully disbursed via *Bank Transfer* to your registered account.\n\n` +
    `📋 *Loan Details:*\n` +
    `• Loan Reference: *${loan.id}*\n` +
    `• Principal Amount: *${formatNGN(loan.amount)}*\n` +
    `• Tenure: *${loan.tenureMonths} months*\n` +
    `• Grace Period: *${loan.gracePeriodDays} days*\n` +
    `• Monthly Installment: *${emi}*\n` +
    `• Disbursement Date: *${loan.disbursementDate}*\n` +
    `• First Repayment Due: *${firstDue}*\n\n` +
    `⚠️ Please ensure each monthly installment of *${emi}* is transferred back to the club account by the due date.\n\n` +
    `Guarantor: ${beneficiary.guarantor.name} (${beneficiary.guarantor.phone})\n\n` +
    `Thank you for being part of the Rotary Microcredit Programme.\n\n` +
    `_Service Above Self_ 🔵`
  );
}

/**
 * Generates the WhatsApp repayment confirmation/receipt message (admin → beneficiary).
 */
export function repaymentWhatsAppMessage(
  beneficiary: Beneficiary,
  repayment: Repayment,
  loan: Loan,
  totalPaidSoFar: number
): string {
  const balance = Math.max(0, loan.amount - totalPaidSoFar);
  const receiptRef = repayment.referenceNo ?? `RCT-${repayment.id.slice(-6).toUpperCase()}`;

  return (
    `*ROTARY CLUB OF LEKKI PHASE 1*\n` +
    `_Microcredit Revolving Fund — Repayment Receipt_\n\n` +
    `Dear *${beneficiary.name}*,\n\n` +
    `We acknowledge receipt of your repayment via *Bank Transfer*. Details below:\n\n` +
    `🧾 *Receipt: ${receiptRef}*\n` +
    `• Loan Reference: *${loan.id}*\n` +
    `• Installment: *#${repayment.installmentNo}*\n` +
    `• Amount Paid: *${formatNGN(repayment.amountPaid)}*\n` +
    `• Payment Date: *${repayment.paidDate ?? new Date().toISOString().split('T')[0]}*\n` +
    `• Outstanding Balance: *${formatNGN(balance)}*\n\n` +
    `${balance <= 0 ? '🎉 Your loan is now *FULLY SETTLED*. Congratulations!\n\n' : ''}` +
    `Thank you for your prompt repayment.\n\n` +
    `_Rotary Club of Lekki Phase 1 · Service Above Self_ 🔵`
  );
}
