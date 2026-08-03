import React, { useEffect, useState } from 'react';
import { Loan, Repayment, Beneficiary } from '../types/microcredit';
import { formatNGN } from '../utils/calculator';
import { buildWhatsAppUrl, repaymentWhatsAppMessage } from '../utils/whatsapp';
import { Printer, X, CheckCircle2, BadgeCheck, MessageCircle, Copy, Check } from 'lucide-react';

interface ReceiptModalProps {
  receiptData: { repayment: Repayment; loan: Loan; beneficiary?: Beneficiary } | null;
  onClose: () => void;
}

export const ReceiptModal: React.FC<ReceiptModalProps> = ({ receiptData, onClose }) => {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (receiptData) {
      document.body.style.overflow = 'hidden';
      return () => { document.body.style.overflow = ''; };
    }
  }, [receiptData]);

  if (!receiptData) return null;
  const { repayment, loan, beneficiary } = receiptData;
  const totalPaidSoFar = loan.repayments.reduce((acc, r) => acc + r.amountPaid, 0);
  const remainingBalance = Math.max(0, loan.amount - totalPaidSoFar);

  const waMessage = beneficiary
    ? repaymentWhatsAppMessage(beneficiary, repayment, loan, totalPaidSoFar)
    : '';
  const waUrl = beneficiary
    ? buildWhatsAppUrl(waMessage, beneficiary.phone)
    : buildWhatsAppUrl(waMessage);

  const handleCopyText = async () => {
    try {
      await navigator.clipboard.writeText(waMessage);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      // fallback – select and copy
      const ta = document.createElement('textarea');
      ta.value = waMessage;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-4 sm:pt-8 pb-4 px-4 animate-fadeIn overflow-y-auto">
      <div className="fixed inset-0 bg-slate-900/70 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-white rounded-2xl max-w-md w-full shadow-2xl border border-slate-200 overflow-hidden my-auto max-h-[90vh] overflow-y-auto z-10">

        {/* Modal header */}
        <div className="flex justify-between items-center px-5 py-3.5 border-b border-slate-200 print:hidden bg-slate-50">
          <div className="flex items-center gap-2">
            <Printer className="w-4.5 h-4.5 text-amber-500" />
            <h3 className="text-sm font-bold text-slate-900">Official Payment Receipt</h3>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => window.print()}
              title="Print / Save as PDF"
              className="flex items-center gap-1.5 bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold px-3 py-1.5 rounded-xl transition-colors cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" /> PDF
            </button>
            <button onClick={onClose} className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-xl cursor-pointer transition-colors">
              <X className="w-4.5 h-4.5" />
            </button>
          </div>
        </div>

        {/* Receipt body */}
        <div className="p-6 print:p-4">
          {/* Branding header */}
          <div className="text-center pb-5 border-b border-slate-200">
            <img
              src="/rotarylekki.png"
              alt="Rotary Club of Lekki Golden"
              className="h-14 w-auto mx-auto mb-3 object-contain"
            />
            <p className="text-[10px] text-amber-700 font-bold uppercase tracking-widest">
              Social Impact Microcredit Scheme
            </p>
            <p className="text-[10px] text-slate-400 mt-0.5">District 9110, Lagos, Nigeria</p>
          </div>

          {/* Receipt ID */}
          <div className="mt-4 mb-3 bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 flex items-center justify-between font-mono text-xs">
            <span className="text-slate-500">Receipt Ref:</span>
            <span className="font-bold text-slate-900">{repayment.referenceNo || `RCT-${repayment.id.slice(-6).toUpperCase()}`}</span>
          </div>

          {/* Beneficiary details */}
          <div className="grid grid-cols-2 gap-3 text-xs mb-4">
            <div className="bg-slate-50 rounded-xl p-3 border border-slate-100">
              <span className="text-slate-400 text-[10px] uppercase font-bold tracking-wider block mb-0.5">Beneficiary</span>
              <span className="font-bold text-slate-900">{beneficiary?.name || 'N/A'}</span>
            </div>
            <div className="bg-slate-50 rounded-xl p-3 border border-slate-100">
              <span className="text-slate-400 text-[10px] uppercase font-bold tracking-wider block mb-0.5">Business</span>
              <span className="font-semibold text-slate-800">{beneficiary?.businessType || 'N/A'}</span>
            </div>
            <div className="bg-slate-50 rounded-xl p-3 border border-slate-100">
              <span className="text-slate-400 text-[10px] uppercase font-bold tracking-wider block mb-0.5">Cohort</span>
              <span className="font-semibold text-slate-800">Cohort {beneficiary?.cohort || 1}</span>
            </div>
            <div className="bg-slate-50 rounded-xl p-3 border border-slate-100">
              <span className="text-slate-400 text-[10px] uppercase font-bold tracking-wider block mb-0.5">Loan Account</span>
              <span className="font-mono font-bold text-slate-900">{loan.id}</span>
            </div>
          </div>

          {/* Payment amount highlight */}
          <div className="bg-gradient-to-br from-emerald-50 to-emerald-100/60 border border-emerald-200 rounded-2xl p-5 text-center mb-4">
            <div className="flex items-center justify-center gap-1.5 text-emerald-700 text-xs font-bold uppercase tracking-wider mb-1">
              <BadgeCheck className="w-4 h-4" />
              Installment #{repayment.installmentNo} Settled via Bank Transfer
            </div>
            <div className="text-3xl font-black text-emerald-900 my-1">{formatNGN(repayment.amountPaid)}</div>
            <div className="flex items-center justify-center gap-1 text-[11px] text-emerald-700">
              <CheckCircle2 className="w-3.5 h-3.5" />
              {repayment.paidDate || new Date().toISOString().split('T')[0]} · Bank Transfer
            </div>
          </div>

          {/* Loan summary */}
          <div className="border-t border-slate-200 pt-3 space-y-2 text-xs">
            <div className="flex justify-between text-slate-600">
              <span>Total Principal Disbursed:</span>
              <span className="font-semibold text-slate-900">{formatNGN(loan.amount)}</span>
            </div>
            <div className="flex justify-between text-slate-600">
              <span>Cumulative Recovered:</span>
              <span className="font-semibold text-emerald-700">{formatNGN(totalPaidSoFar)}</span>
            </div>
            <div className="flex justify-between font-bold pt-1.5 border-t border-slate-200 text-slate-900">
              <span>Outstanding Balance:</span>
              <span className="text-amber-600">{formatNGN(remainingBalance)}</span>
            </div>
          </div>

          {/* Signatures */}
          <div className="mt-6 pt-4 border-t border-slate-200 grid grid-cols-2 gap-6 text-center text-[10px] text-slate-400">
            <div>
              <div className="border-b border-slate-300 h-8 mb-1.5" />
              <span>Beneficiary Signature</span>
            </div>
            <div>
              <div className="border-b border-slate-300 h-8 mb-1.5" />
              <span>Club Treasurer / Admin</span>
            </div>
          </div>
        </div>

        {/* WhatsApp + Copy actions — hidden from print */}
        <div className="px-6 pb-5 pt-2 border-t border-slate-100 print:hidden">
          <p className="text-[10px] text-slate-400 font-semibold uppercase tracking-wider mb-2">
            Send Receipt Confirmation
          </p>
          <div className="flex gap-2">
            <a
              href={waUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex-1 flex items-center justify-center gap-2 py-2.5 bg-[#25D366] hover:bg-[#1ebe59] text-white font-bold text-xs rounded-xl shadow transition-colors cursor-pointer"
            >
              <MessageCircle className="w-4 h-4" />
              Send via WhatsApp
            </a>
            <button
              onClick={handleCopyText}
              className="flex items-center gap-1.5 px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl transition-colors cursor-pointer"
            >
              {copied ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
              {copied ? 'Copied!' : 'Copy Text'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
