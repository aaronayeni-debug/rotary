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

  useEffect(() => {
    if (selectedRepayment !== null) {
      const originalStyle = window.getComputedStyle(document.body).overflow;
      document.body.style.overflow = 'hidden';
      return () => {
        document.body.style.overflow = originalStyle;
      };
    }
  }, [selectedRepayment]);
  const [paymentAmount, setPaymentAmount] = useState<number>(0);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('Bank Transfer');
  const [referenceNo, setReferenceNo] = useState('');
  const [notes, setNotes] = useState('');

  // Flat list of all repayments with associated loan & beneficiary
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

  const handleOpenPaymentModal = (repayment: Repayment, loan: Loan) => {
    const remaining = repayment.amountDue - repayment.amountPaid;
    setSelectedRepayment({ repayment, loan });
    setPaymentAmount(Math.round(remaining * 100) / 100);
    setPaymentMethod('Bank Transfer');
    setReferenceNo(`TRX-${Math.floor(10000 + Math.random() * 90000)}-ROT`);
    setNotes('');
  };

  const handlePaymentSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedRepayment) return;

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
          <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
            <Receipt className="w-6 h-6 text-amber-500" />
            Amortization Repayment Ledger
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Record equal monthly installments (EMI), generate receipts, and track collection progress.
          </p>
        </div>

        <button
          onClick={onExportLedgerCSV}
          className="bg-slate-900 hover:bg-slate-800 text-white font-semibold px-4 py-2.5 rounded-xl shadow transition-all flex items-center gap-2 text-sm"
        >
          <FileSpreadsheet className="w-4 h-4 text-emerald-400" />
          Export Ledger CSV
        </button>
      </div>

      {/* Filter & Search */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm flex flex-col sm:flex-row justify-between items-center gap-3">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search beneficiary, loan ID, reference..."
            className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-4 py-2 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-500"
          />
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto w-full sm:w-auto">
          <button
            onClick={() => setStatusFilter('ALL')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${
              statusFilter === 'ALL' ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-600'
            }`}
          >
            All Items
          </button>
          <button
            onClick={() => setStatusFilter('Paid')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${
              statusFilter === 'Paid' ? 'bg-emerald-600 text-white' : 'bg-slate-100 text-slate-600'
            }`}
          >
            Paid
          </button>
          <button
            onClick={() => setStatusFilter('Pending')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${
              statusFilter === 'Pending' ? 'bg-amber-500 text-slate-950 font-bold' : 'bg-slate-100 text-slate-600'
            }`}
          >
            Pending
          </button>
          <button
            onClick={() => setStatusFilter('Overdue')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${
              statusFilter === 'Overdue' ? 'bg-rose-600 text-white' : 'bg-slate-100 text-slate-600'
            }`}
          >
            Overdue
          </button>
        </div>
      </div>

      {/* Master Ledger Table & Mobile Cards */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden p-4 sm:p-0">
        {/* Mobile View Cards */}
        <div className="block md:hidden space-y-3.5">
          {filteredItems.map(({ repayment, loan, beneficiary }) => (
            <div
              key={`mobile-ledger-${repayment.id}`}
              className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3.5 shadow-xs hover:border-slate-300 transition-colors"
            >
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div>
                  <h4 className="font-extrabold text-slate-900 text-base">{beneficiary ? beneficiary.name : 'Unknown'}</h4>
                  <span className="text-slate-400 font-mono text-[11px] block mt-0.5">{loan.id} • Inst. #{repayment.installmentNo}</span>
                </div>
                <span
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-extrabold ${
                    repayment.status === 'Paid'
                      ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                      : repayment.status === 'Overdue'
                      ? 'bg-rose-100 text-rose-800 border border-rose-200 animate-pulse'
                      : repayment.status === 'Partial'
                      ? 'bg-amber-100 text-amber-800 border border-amber-200'
                      : 'bg-slate-100 text-slate-700 border border-slate-200'
                  }`}
                >
                  {repayment.status === 'Paid' && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />}
                  {repayment.status === 'Overdue' && <AlertTriangle className="w-3.5 h-3.5 text-rose-600" />}
                  <span>{repayment.status}</span>
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-100">
                  <span className="text-slate-400 text-[10px] uppercase font-bold tracking-wider block">Due Date</span>
                  <span className="font-bold text-slate-900 font-mono mt-0.5 block">{repayment.dueDate}</span>
                </div>
                <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-100">
                  <span className="text-slate-400 text-[10px] uppercase font-bold tracking-wider block">Amount Due</span>
                  <span className="font-extrabold text-slate-900 text-sm mt-0.5 block">{formatNGN(repayment.amountDue)}</span>
                </div>
                <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-100">
                  <span className="text-slate-400 text-[10px] uppercase font-bold tracking-wider block">Paid Date</span>
                  <span className="font-bold text-slate-700 font-mono mt-0.5 block">{repayment.paidDate || '-'}</span>
                </div>
                <div className="bg-emerald-50/70 p-2.5 rounded-xl border border-emerald-100">
                  <span className="text-emerald-800 text-[10px] uppercase font-bold tracking-wider block">Amount Paid</span>
                  <span className="font-extrabold text-emerald-800 text-sm mt-0.5 block">{formatNGN(repayment.amountPaid)}</span>
                </div>
              </div>

              {(repayment.paymentMethod || repayment.referenceNo) && (
                <div className="text-xs p-2.5 rounded-xl bg-slate-50 border border-slate-100 text-slate-600 flex items-center justify-between gap-1">
                  <span>Method: <strong className="text-slate-900">{repayment.paymentMethod || '-'}</strong></span>
                  {repayment.referenceNo && <span className="font-mono text-slate-500 text-[11px]">Ref: {repayment.referenceNo}</span>}
                </div>
              )}

              <div className="pt-1">
                {repayment.status !== 'Paid' ? (
                  <button
                    onClick={() => handleOpenPaymentModal(repayment, loan)}
                    className="w-full py-2.5 px-4 bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold rounded-xl text-xs shadow-xs cursor-pointer flex items-center justify-center gap-2 min-h-[44px] transition-colors"
                  >
                    <CreditCard className="w-4 h-4 shrink-0" />
                    <span>Record Repayment</span>
                  </button>
                ) : (
                  <button
                    onClick={() => onPrintReceipt(repayment, loan, beneficiary)}
                    className="w-full py-2.5 px-4 bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold rounded-xl text-xs shadow-xs cursor-pointer flex items-center justify-center gap-2 min-h-[44px] transition-colors"
                  >
                    <Receipt className="w-4 h-4 shrink-0" />
                    <span>Print Official Receipt</span>
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>

        {/* Desktop View Table */}
        <div className="hidden md:block overflow-x-auto rounded-xl border border-slate-200">
          <table className="w-full text-xs text-left min-w-[950px]">
            <thead className="bg-slate-900 text-slate-200 font-semibold border-b border-slate-800">
              <tr>
                <th className="py-3 px-4 min-w-[170px]">Beneficiary</th>
                <th className="py-3 px-4 min-w-[120px] whitespace-nowrap">Installment</th>
                <th className="py-3 px-4 min-w-[110px] whitespace-nowrap">Due Date</th>
                <th className="py-3 px-4 min-w-[120px] whitespace-nowrap">Amount Due</th>
                <th className="py-3 px-4 min-w-[120px] whitespace-nowrap">Amount Paid</th>
                <th className="py-3 px-4 min-w-[110px] whitespace-nowrap">Status</th>
                <th className="py-3 px-4 min-w-[160px]">Payment Method / Ref</th>
                <th className="py-3 px-4 text-right min-w-[170px] whitespace-nowrap">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 bg-white">
              {filteredItems.map(({ repayment, loan, beneficiary }) => (
                <tr key={repayment.id} className="hover:bg-slate-50 transition-colors">
                  <td className="py-3.5 px-4 whitespace-nowrap">
                    <div className="font-extrabold text-slate-900">{beneficiary ? beneficiary.name : 'Unknown'}</div>
                    <div className="text-slate-500 text-[11px] font-mono">{loan.id}</div>
                  </td>

                  <td className="py-3.5 px-4 font-extrabold text-slate-800 whitespace-nowrap">
                    Installment #{repayment.installmentNo}
                  </td>

                  <td className="py-3.5 px-4 font-mono text-slate-700 whitespace-nowrap">
                    {repayment.dueDate}
                  </td>

                  <td className="py-3.5 px-4 font-extrabold text-slate-900 whitespace-nowrap">
                    {formatNGN(repayment.amountDue)}
                  </td>

                  <td className="py-3.5 px-4 font-extrabold text-emerald-600 whitespace-nowrap">
                    {formatNGN(repayment.amountPaid)}
                  </td>

                  <td className="py-3.5 px-4 whitespace-nowrap">
                    <span
                      className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-extrabold whitespace-nowrap ${
                        repayment.status === 'Paid'
                          ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                          : repayment.status === 'Overdue'
                          ? 'bg-rose-100 text-rose-800 border border-rose-200'
                          : repayment.status === 'Partial'
                          ? 'bg-blue-100 text-blue-800 border border-blue-200'
                          : 'bg-amber-100 text-amber-800 border border-amber-200'
                      }`}
                    >
                      {repayment.status === 'Paid' && <CheckCircle2 className="w-3 h-3" />}
                      {repayment.status === 'Overdue' && <ShieldAlert className="w-3 h-3 text-rose-600" />}
                      {repayment.status === 'Pending' && <Clock className="w-3 h-3" />}
                      {repayment.status}
                    </span>
                  </td>

                  <td className="py-3.5 px-4 text-slate-600 font-mono text-[11px]">
                    {repayment.paymentMethod ? (
                      <div>
                        <span className="font-semibold text-slate-800">{repayment.paymentMethod}</span>
                        {repayment.referenceNo && (
                          <span className="block text-[10px] text-slate-400">{repayment.referenceNo}</span>
                        )}
                      </div>
                    ) : (
                      '—'
                    )}
                  </td>

                  <td className="py-3.5 px-4 text-right">
                    <div className="flex items-center justify-end gap-1.5">
                      {repayment.status !== 'Paid' ? (
                        <button
                          onClick={() => handleOpenPaymentModal(repayment, loan)}
                          className="px-3 py-1 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-lg text-[11px]"
                        >
                          Record Payment
                        </button>
                      ) : (
                        <button
                          onClick={() => onPrintReceipt(repayment, loan, beneficiary)}
                          className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold rounded-lg text-[11px] flex items-center gap-1"
                        >
                          <Printer className="w-3 h-3 text-slate-500" />
                          Receipt
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}

              {filteredItems.length === 0 && (
                <tr>
                  <td colSpan={8} className="py-8 text-center text-slate-500">
                    No repayments match the search query.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Record Repayment Modal */}
      {selectedRepayment && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 animate-fadeIn">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200">
            <div className="flex justify-between items-center pb-3 border-b border-slate-100">
              <div>
                <h3 className="text-lg font-bold text-slate-900">Record Installment Payment</h3>
                <p className="text-xs text-slate-500">
                  Loan #{selectedRepayment.loan.id} - Installment #{selectedRepayment.repayment.installmentNo}
                </p>
              </div>
              <button
                onClick={() => setSelectedRepayment(null)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handlePaymentSubmit} className="space-y-4 my-4">
              <div className="bg-amber-50 p-3 rounded-xl border border-amber-200 text-xs flex justify-between items-center">
                <span className="text-amber-800">Total Due for Installment:</span>
                <span className="font-extrabold text-amber-950 text-sm">
                  {formatNGN(selectedRepayment.repayment.amountDue - selectedRepayment.repayment.amountPaid)}
                </span>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Amount Paid (NGN) *</label>
                <input
                  type="number"
                  step="0.01"
                  required
                  value={paymentAmount}
                  onChange={(e) => setPaymentAmount(Number(e.target.value))}
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs font-bold text-slate-900 focus:ring-2 focus:ring-amber-500 outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Payment Method *</label>
                <select
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 focus:ring-2 focus:ring-amber-500 outline-none"
                >
                  <option value="Bank Transfer">Bank Transfer</option>
                  <option value="POS">POS Terminal</option>
                  <option value="Cash">Cash Handover</option>
                  <option value="Cheque">Bank Cheque</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Reference / Bank Receipt No.</label>
                <input
                  type="text"
                  value={referenceNo}
                  onChange={(e) => setReferenceNo(e.target.value)}
                  placeholder="e.g. TRX-98214-ROT"
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 focus:ring-2 focus:ring-amber-500 outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Notes / Remarks</label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Optional payment notes..."
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 focus:ring-2 focus:ring-amber-500 outline-none"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setSelectedRepayment(null)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold rounded-xl shadow-md"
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
