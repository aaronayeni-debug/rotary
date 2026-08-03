import React, { useState, useEffect } from 'react';

import { Loan, Repayment, Beneficiary, PaymentMethod } from '../types/microcredit';
import { formatNGN } from '../utils/calculator';
import {
  Receipt,
  Search,
  Filter,
  CheckCircle2,
  Clock,
  AlertCircle,
  ShieldAlert,
  Printer,
  Banknote,
  X,
  FileSpreadsheet,
  AlertTriangle,
  CreditCard
} from 'lucide-react';

interface RepaymentLedgerProps {
  loans: Loan[];
  beneficiaries: Beneficiary[];
  onRecordPayment: (
    repaymentId: string,
    amountPaid: number,
    paymentMethod: PaymentMethod,
    referenceNo?: string,
    notes?: string
  ) => void;
  onPrintReceipt: (repayment: Repayment, loan: Loan, beneficiary?: Beneficiary) => void;
  onExportLedgerCSV: () => void;
}

export const RepaymentLedger: React.FC<RepaymentLedgerProps> = ({
  loans,
  beneficiaries,
  onRecordPayment,
  onPrintReceipt,
  onExportLedgerCSV,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'Pending' | 'Paid' | 'Partial' | 'Overdue'>('ALL');

  // Payment Modal State
  const [selectedRepayment, setSelectedRepayment] = useState<{ repayment: Repayment; loan: Loan } | null>(null);

  // Lock background scroll when modal is open
  useEffect(() => {
    if (selectedRepayment) {
      document.body.style.overflow = 'hidden';
      return () => { document.body.style.overflow = ''; };
    }
  }, [selectedRepayment]);

  const [paymentAmount, setPaymentAmount] = useState<number>(0);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('Bank Transfer');
  const [referenceNo, setReferenceNo] = useState('');
  const [notes, setNotes] = useState('');

  // Flat list of all repayments
  const allRepayments = loans.flatMap((l) => {
    const ben = beneficiaries.find((b) => b.id === l.beneficiaryId);
    return l.repayments.map((r) => ({
      repayment: r,
      loan: l,
      beneficiary: ben,
    }));
  });

  const filteredItems = allRepayments.filter((item) => {
    const benName = item.beneficiary ? item.beneficiary.name.toLowerCase() : '';
    const q = searchQuery.toLowerCase();
    const matchesSearch =
      benName.includes(q) ||
      item.loan.id.toLowerCase().includes(q) ||
      (item.repayment.referenceNo && item.repayment.referenceNo.toLowerCase().includes(q));

    const matchesStatus = statusFilter === 'ALL' || item.repayment.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const openPaymentModal = (repayment: Repayment, loan: Loan) => {
    setSelectedRepayment({ repayment, loan });
    window.scrollTo({ top: 0, behavior: 'smooth' });
    const remainingDue = repayment.amountDue - repayment.amountPaid;
    setPaymentAmount(remainingDue > 0 ? remainingDue : repayment.amountDue);
    setPaymentMethod('Bank Transfer');
    setReferenceNo(`TRF-${Math.floor(100000 + Math.random() * 900000)}`);
    setNotes('');
  };

  const handlePaymentSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedRepayment || paymentAmount <= 0) return;

    onRecordPayment(
      selectedRepayment.repayment.id,
      paymentAmount,
      paymentMethod,
      referenceNo,
      notes
    );

    setSelectedRepayment(null);
  };

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* Header Banner */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <span className="text-[10px] font-bold uppercase tracking-wider bg-purple-100 text-purple-900 px-2.5 py-0.5 rounded-md border border-purple-200">
            Microcredit Capital Turnover Ledger
          </span>
          <h2 className="text-xl font-black text-slate-900 mt-1 flex items-center gap-2">
            <Receipt className="w-6 h-6 text-purple-600" />
            Amortization & Repayment Ledger
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Real-time tracking of 6-month loan installments across all cohorts
          </p>
        </div>

        <button
          onClick={onExportLedgerCSV}
          className="w-full md:w-auto bg-[#00246B] hover:bg-blue-900 text-white font-bold px-4 py-2.5 rounded-xl shadow-md transition-all flex items-center justify-center gap-2 text-xs cursor-pointer min-h-[44px]"
        >
          <FileSpreadsheet className="w-4 h-4 text-amber-400" />
          <span>Export Ledger CSV</span>
        </button>
      </div>

      {/* Filter & Search Toolbar */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm flex flex-col sm:flex-row justify-between items-center gap-3">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search beneficiary, loan ID, reference..."
            className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-10 pr-4 py-2 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
          />
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto w-full sm:w-auto">
          <button
            onClick={() => setStatusFilter('ALL')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all shrink-0 cursor-pointer ${
              statusFilter === 'ALL' ? 'bg-[#00246B] text-white shadow-xs' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            All ({allRepayments.length})
          </button>
          <button
            onClick={() => setStatusFilter('Overdue')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all shrink-0 cursor-pointer ${
              statusFilter === 'Overdue' ? 'bg-rose-600 text-white shadow-xs' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            Overdue ({allRepayments.filter((r) => r.repayment.status === 'Overdue').length})
          </button>
          <button
            onClick={() => setStatusFilter('Pending')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all shrink-0 cursor-pointer ${
              statusFilter === 'Pending' ? 'bg-amber-500 text-slate-950 shadow-xs' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            Pending ({allRepayments.filter((r) => r.repayment.status === 'Pending').length})
          </button>
          <button
            onClick={() => setStatusFilter('Paid')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all shrink-0 cursor-pointer ${
              statusFilter === 'Paid' ? 'bg-emerald-600 text-white shadow-xs' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            Paid ({allRepayments.filter((r) => r.repayment.status === 'Paid').length})
          </button>
        </div>
      </div>

      {/* Repayments Grid Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredItems.map(({ repayment: r, loan: l, beneficiary: b }) => {
          const isOverdue = r.status === 'Overdue';
          const isPaid = r.status === 'Paid';

          return (
            <div
              key={r.id}
              className={`bg-white rounded-2xl border shadow-sm transition-all flex flex-col justify-between overflow-hidden ${
                isOverdue
                  ? 'border-rose-300 ring-1 ring-rose-200 bg-rose-50/20'
                  : isPaid
                  ? 'border-slate-200 hover:border-emerald-300'
                  : 'border-slate-200 hover:border-amber-300'
              }`}
            >
              <div className="p-5 border-b border-slate-100 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="font-extrabold text-xs text-slate-900 bg-slate-100 px-2.5 py-1 rounded-lg">
                    Installment #{r.installmentNo} of 6
                  </span>
                  <span
                    className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${
                      r.status === 'Paid'
                        ? 'bg-emerald-100 text-emerald-800 border-emerald-200'
                        : r.status === 'Overdue'
                        ? 'bg-rose-100 text-rose-800 border-rose-200'
                        : r.status === 'Partial'
                        ? 'bg-purple-100 text-purple-800 border-purple-200'
                        : 'bg-amber-100 text-amber-800 border-amber-200'
                    }`}
                  >
                    {r.status === 'Paid' && <CheckCircle2 className="w-3 h-3" />}
                    {r.status === 'Overdue' && <AlertCircle className="w-3 h-3" />}
                    {r.status}
                  </span>
                </div>

                <div>
                  <h3 className="font-extrabold text-slate-900 text-base leading-snug">{b ? b.name : 'Unknown Beneficiary'}</h3>
                  <div className="flex items-center justify-between text-xs text-slate-500 mt-0.5">
                    <span>{b?.businessType}</span>
                    <span className="font-mono text-[11px]">Loan: {l.id}</span>
                  </div>
                </div>

                {/* Amount Due Box */}
                <div className="grid grid-cols-2 gap-2 text-xs pt-1">
                  <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-100">
                    <span className="text-slate-400 text-[10px] uppercase font-bold tracking-wider block">Due Date</span>
                    <span className="font-mono font-bold text-slate-900 text-xs">{r.dueDate}</span>
                  </div>
                  <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-100">
                    <span className="text-slate-400 text-[10px] uppercase font-bold tracking-wider block">Amount Due</span>
                    <span className="font-black text-slate-900 text-sm">{formatNGN(r.amountDue)}</span>
                  </div>
                </div>

                {r.amountPaid > 0 && (
                  <div className="bg-emerald-50 p-2.5 rounded-xl border border-emerald-100 flex justify-between items-center text-xs">
                    <span className="text-emerald-800 font-medium">Paid So Far:</span>
                    <span className="font-extrabold text-emerald-950">{formatNGN(r.amountPaid)} ({r.paymentMethod})</span>
                  </div>
                )}
              </div>

              {/* Card Footer Actions */}
              <div className="p-4 bg-slate-50/60 border-t border-slate-100 flex items-center gap-2">
                {r.status !== 'Paid' ? (
                  <button
                    onClick={() => openPaymentModal(r, l)}
                    className="flex-1 py-2 px-3 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs rounded-xl transition-all shadow-xs flex items-center justify-center gap-1.5 cursor-pointer min-h-[38px]"
                  >
                    <CreditCard className="w-3.5 h-3.5" />
                    <span>Record Payment</span>
                  </button>
                ) : (
                  <button
                    onClick={() => onPrintReceipt(r, l, b)}
                    className="flex-1 py-2 px-3 bg-[#00246B] hover:bg-blue-900 text-white font-bold text-xs rounded-xl transition-all shadow-xs flex items-center justify-center gap-1.5 cursor-pointer min-h-[38px]"
                  >
                    <Printer className="w-3.5 h-3.5 text-amber-400" />
                    <span>Print Receipt</span>
                  </button>
                )}
              </div>
            </div>
          );
        })}

        {filteredItems.length === 0 && (
          <div className="col-span-full bg-white rounded-2xl border border-slate-200 p-12 text-center text-slate-500">
            <Receipt className="w-12 h-12 text-slate-300 mx-auto mb-2" />
            <p className="font-bold text-slate-700 text-sm">No repayment records match the selected criteria.</p>
          </div>
        )}
      </div>

      {/* Record Payment Modal */}
      {selectedRepayment && (
        <div className="fixed inset-0 z-50 flex items-start justify-center p-4 pt-6 animate-fadeIn">
          {/* Backdrop */}
          <div
            className="absolute inset-0 bg-slate-900/60 backdrop-blur-xs"
            onClick={() => setSelectedRepayment(null)}
          />
          {/* Modal Card */}
          <div className="relative bg-white rounded-2xl max-w-md w-full p-5 sm:p-6 shadow-2xl border border-slate-200 z-10 space-y-4">
            <div className="flex justify-between items-center pb-3 border-b border-slate-100">
              <div>
                <h3 className="text-base font-bold text-slate-900">Record Installment Payment</h3>
                <p className="text-xs text-slate-500">
                  Loan Account: <span className="font-mono font-bold text-blue-900">{selectedRepayment.loan.id}</span>
                </p>
              </div>
              <button
                onClick={() => setSelectedRepayment(null)}
                className="p-1.5 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handlePaymentSubmit} className="space-y-4 text-xs">
              <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 space-y-1">
                <div className="flex justify-between text-slate-600">
                  <span>Installment Number:</span>
                  <span className="font-bold text-slate-900">#{selectedRepayment.repayment.installmentNo} of 6</span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>Due Date:</span>
                  <span className="font-mono font-semibold text-slate-900">{selectedRepayment.repayment.dueDate}</span>
                </div>
                <div className="flex justify-between text-slate-600 font-bold">
                  <span>Amount Due:</span>
                  <span className="text-emerald-700">{formatNGN(selectedRepayment.repayment.amountDue - selectedRepayment.repayment.amountPaid)}</span>
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Payment Amount (NGN) *</label>
                <input
                  type="number"
                  step="0.01"
                  required
                  value={paymentAmount}
                  onChange={(e) => setPaymentAmount(Number(e.target.value))}
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm font-bold text-slate-900 focus:ring-2 focus:ring-emerald-600 outline-none"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Payment Method *</label>
                <select
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2 text-xs font-bold text-slate-900 focus:ring-2 focus:ring-emerald-600 outline-none cursor-pointer"
                >
                  <option value="Bank Transfer">Bank Transfer (NIBSS / Instant GTBank/FirstBank)</option>
                  <option value="Cash">Cash Handover to Rotary Treasurer</option>
                  <option value="POS">POS Terminal Card Transaction</option>
                  <option value="Cheque">Bankers Cheque</option>
                </select>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Transaction Ref / Teller No</label>
                <input
                  type="text"
                  value={referenceNo}
                  onChange={(e) => setReferenceNo(e.target.value)}
                  placeholder="e.g. TRF-948271"
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2 text-xs text-slate-900 focus:ring-2 focus:ring-emerald-600 outline-none"
                />
              </div>

              <div className="flex justify-end gap-2 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setSelectedRepayment(null)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold rounded-xl cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-xl shadow-md cursor-pointer"
                >
                  Confirm Payment ({formatNGN(paymentAmount)})
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
