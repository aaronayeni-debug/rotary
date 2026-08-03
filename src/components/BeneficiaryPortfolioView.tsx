import React, { useState } from 'react';
import { 
  Beneficiary, 
  Loan, 
  Repayment, 
  PaymentMethod 
} from '../types/microcredit';
import { formatNGN } from '../utils/calculator';
import { 
  User, 
  Users, 
  Briefcase, 
  Phone, 
  MapPin, 
  ShieldCheck, 
  Banknote, 
  Calendar, 
  Clock, 
  CheckCircle2, 
  AlertTriangle, 
  FileSpreadsheet, 
  Printer, 
  Plus, 
  ArrowLeft, 
  Check, 
  X, 
  Receipt,
  Coins,
  ChevronRight,
  TrendingUp,
  CreditCard,
  FileText
} from 'lucide-react';

interface BeneficiaryPortfolioViewProps {
  beneficiaries: Beneficiary[];
  loans: Loan[];
  selectedBeneficiaryId: string;
  onSelectBeneficiary: (id: string) => void;
  onBack?: () => void;
  onDisburseLoan: (beneficiaryId: string) => void;
  onRecordPayment: (
    repaymentId: string,
    amountPaid: number,
    paymentMethod: PaymentMethod,
    referenceNo?: string,
    notes?: string
  ) => void;
  onPrintReceipt: (repayment: Repayment, loan: Loan, beneficiary?: Beneficiary) => void;
  onExportLoanCSV: (loan: Loan) => void;
}

export const BeneficiaryPortfolioView: React.FC<BeneficiaryPortfolioViewProps> = ({
  beneficiaries,
  loans,
  selectedBeneficiaryId,
  onSelectBeneficiary,
  onBack,
  onDisburseLoan,
  onRecordPayment,
  onPrintReceipt,
  onExportLoanCSV,
}) => {
  const beneficiary = beneficiaries.find((b) => b.id === selectedBeneficiaryId) || beneficiaries[0];
  const loan = loans.find((l) => l.beneficiaryId === beneficiary?.id);

  // Modal State for Recording Payment inside Portfolio
  const [payModalRepayment, setPayModalRepayment] = useState<Repayment | null>(null);
  const [payAmount, setPayAmount] = useState<number>(0);
  const [payMethod, setPayMethod] = useState<PaymentMethod>('Bank Transfer');
  const [payRef, setPayRef] = useState<string>('');
  const [payNotes, setPayNotes] = useState<string>('');

  // Print Statement Modal
  const [isPrintStatementOpen, setIsPrintStatementOpen] = useState(false);

  if (!beneficiary) {
    return (
      <div className="bg-white rounded-2xl p-8 border border-slate-200 text-center">
        <User className="w-12 h-12 text-slate-300 mx-auto mb-3" />
        <h3 className="text-lg font-bold text-slate-800">No Beneficiary Selected</h3>
        <p className="text-xs text-slate-500 mt-1">Please select a beneficiary to view their loan portfolio.</p>
      </div>
    );
  }

  // Financial Calculations for this beneficiary
  const principal = loan ? loan.amount : 0;
  const totalPaid = loan
    ? loan.repayments.reduce((acc, r) => acc + r.amountPaid, 0)
    : 0;
  const balanceRemaining = Math.max(0, principal - totalPaid);
  const progressPercent = principal > 0 ? Math.min(100, Math.round((totalPaid / principal) * 100)) : 0;
  const paidCount = loan ? loan.repayments.filter((r) => r.status === 'Paid').length : 0;

  // Next installment due
  const nextPendingInstallment = loan
    ? loan.repayments.find((r) => r.status !== 'Paid')
    : null;

  const openPayModal = (repayment: Repayment) => {
    setPayModalRepayment(repayment);
    const remainingDue = repayment.amountDue - repayment.amountPaid;
    setPayAmount(remainingDue > 0 ? remainingDue : repayment.amountDue);
    setPayMethod('Bank Transfer');
    setPayRef(`REF-${Math.floor(100000 + Math.random() * 900000)}`);
    setPayNotes('');
  };

  const handlePaySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!payModalRepayment || payAmount <= 0) return;

    onRecordPayment(payModalRepayment.id, payAmount, payMethod, payRef, payNotes);
    setPayModalRepayment(null);
  };

  return (
    <div className="space-y-6 animate-fadeIn pb-12">
      {/* Top Navigation & Beneficiary Switcher Bar */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div className="flex items-center gap-3 w-full md:w-auto">
          {onBack && (
            <button
              onClick={onBack}
              className="p-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl transition-all cursor-pointer shrink-0"
              title="Back to Registry"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
          )}
          <div>
            <div className="flex items-center gap-2">
              <span className="bg-amber-100 text-amber-800 text-[10px] font-extrabold px-2 py-0.5 rounded-full border border-amber-200 uppercase tracking-wider">
                Individual Loan Portfolio
              </span>
            </div>
            <h2 className="text-lg font-extrabold text-slate-900 mt-0.5">
              {beneficiary.name}'s Statement & Loan Record
            </h2>
          </div>
        </div>

        {/* Selector & Action Controls */}
        <div className="flex flex-wrap items-center gap-2.5 w-full md:w-auto justify-end">
          <div className="relative w-full sm:w-64">
            <select
              value={selectedBeneficiaryId}
              onChange={(e) => onSelectBeneficiary(e.target.value)}
              className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-500 cursor-pointer"
            >
              {beneficiaries.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name} (Cohort {b.cohort}) - {b.phone}
                </option>
              ))}
            </select>
          </div>

          {loan && (
            <>
              <button
                onClick={() => setIsPrintStatementOpen(true)}
                className="bg-slate-800 hover:bg-slate-900 text-white text-xs font-bold px-3.5 py-2 rounded-xl transition-all flex items-center gap-1.5 shadow-xs cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                Print Statement
              </button>

              <button
                onClick={() => onExportLoanCSV(loan)}
                className="bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold px-3.5 py-2 rounded-xl transition-all flex items-center gap-1.5 shadow-xs cursor-pointer"
              >
                <FileSpreadsheet className="w-3.5 h-3.5" />
                Export CSV
              </button>
            </>
          )}
        </div>
      </div>

      {/* Profile Header & Guarantor Details Card */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Beneficiary Core Identity Card */}
        <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 pb-4 border-b border-slate-100">
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 rounded-2xl bg-amber-500 text-slate-950 font-extrabold text-xl flex items-center justify-center shadow-md shadow-amber-500/20 shrink-0">
                {beneficiary.name.split(' ').map((n) => n[0]).join('').slice(0, 2)}
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="bg-slate-100 text-slate-800 text-[11px] font-bold px-2.5 py-0.5 rounded-md border border-slate-200">
                    Cohort {beneficiary.cohort}
                  </span>
                  <span className="text-xs text-slate-500 font-mono">ID: {beneficiary.id}</span>
                </div>
                <h3 className="text-xl font-extrabold text-slate-900 mt-0.5">{beneficiary.name}</h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Member since {beneficiary.createdAt || 'Initial Launch'}
                </p>
              </div>
            </div>

            {loan ? (
              <div className="flex flex-col items-end">
                <span
                  className={`px-3 py-1 rounded-full text-xs font-bold border ${
                    loan.status === 'Active'
                      ? 'bg-emerald-100 text-emerald-900 border-emerald-300'
                      : loan.status === 'Completed'
                      ? 'bg-blue-100 text-blue-900 border-blue-300'
                      : 'bg-rose-100 text-rose-900 border-rose-300'
                  }`}
                >
                  Loan Status: {loan.status}
                </span>
                <span className="text-[11px] font-mono text-slate-500 mt-1">
                  Disbursed: {loan.disbursementDate}
                </span>
              </div>
            ) : (
              <span className="bg-amber-100 text-amber-900 text-xs font-bold px-3 py-1 rounded-full border border-amber-200">
                Pending Disburse
              </span>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <div className="bg-slate-50 p-3 rounded-xl border border-slate-200">
              <span className="text-slate-500 font-medium block text-[10px] uppercase tracking-wider flex items-center gap-1">
                <Briefcase className="w-3.5 h-3.5 text-amber-600" /> Business Enterprise
              </span>
              <span className="font-bold text-slate-900 text-sm mt-1 block">{beneficiary.businessType}</span>
            </div>

            <div className="bg-slate-50 p-3 rounded-xl border border-slate-200">
              <span className="text-slate-500 font-medium block text-[10px] uppercase tracking-wider flex items-center gap-1">
                <Phone className="w-3.5 h-3.5 text-slate-500" /> Phone Contact
              </span>
              <span className="font-bold text-slate-900 text-sm mt-1 block font-mono">{beneficiary.phone}</span>
            </div>

            <div className="bg-slate-50 p-3 rounded-xl border border-slate-200">
              <span className="text-slate-500 font-medium block text-[10px] uppercase tracking-wider flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5 text-slate-500" /> Address Location
              </span>
              <span className="font-semibold text-slate-800 text-xs mt-1 block truncate" title={beneficiary.address}>
                {beneficiary.address}
              </span>
            </div>
          </div>
        </div>

        {/* Guarantor Details Card */}
        <div className="bg-gradient-to-br from-blue-50/90 to-blue-100/40 rounded-2xl border border-blue-200 p-6 shadow-sm flex flex-col justify-between space-y-4">
          <div>
            <div className="flex items-center justify-between mb-3">
              <span className="bg-blue-600 text-white text-[10px] font-extrabold px-2.5 py-0.5 rounded-full uppercase tracking-wider flex items-center gap-1">
                <ShieldCheck className="w-3 h-3" /> Verified Guarantor
              </span>
              <span className="text-[10px] font-semibold text-blue-700">Lekki Phase 1 Community</span>
            </div>

            <h4 className="text-base font-extrabold text-blue-950">{beneficiary.guarantor.name}</h4>
            <p className="text-xs text-blue-800 font-medium mt-0.5">
              Relationship: <strong className="text-blue-950 font-bold">{beneficiary.guarantor.relationship}</strong>
            </p>

            <div className="mt-4 space-y-2 text-xs">
              <div className="flex justify-between items-center py-1 border-b border-blue-200/60">
                <span className="text-blue-800 font-medium">Guarantor Phone:</span>
                <span className="font-bold text-blue-950 font-mono">{beneficiary.guarantor.phone}</span>
              </div>
              <div className="flex justify-between items-center py-1">
                <span className="text-blue-800 font-medium">Address:</span>
                <span className="font-semibold text-blue-950 text-right truncate max-w-[180px]">
                  {beneficiary.guarantor.address}
                </span>
              </div>
            </div>
          </div>

          <div className="pt-3 border-t border-blue-200/60 text-[11px] text-blue-800 italic flex items-center gap-1.5">
            <CheckCircle2 className="w-4 h-4 text-blue-600 shrink-0" />
            Guarantor deed signed & community background verified.
          </div>
        </div>
      </div>

      {/* Financial Overview Metrics (KPI Cards) */}
      {loan ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-2">
            <span className="text-slate-500 text-xs font-medium uppercase tracking-wider block">
              Principal Granted
            </span>
            <div className="text-2xl font-black text-slate-900">{formatNGN(loan.amount)}</div>
            <div className="flex items-center justify-between text-[11px] text-slate-500 font-medium">
              <span>0% Social Interest</span>
              <span>{loan.tenureMonths} Months EMI</span>
            </div>
          </div>

          <div className="bg-emerald-50/80 p-5 rounded-2xl border border-emerald-200 shadow-sm space-y-2">
            <span className="text-emerald-800 text-xs font-bold uppercase tracking-wider block">
              Capital Recovered (Paid)
            </span>
            <div className="text-2xl font-black text-emerald-950">{formatNGN(totalPaid)}</div>
            <div className="flex items-center justify-between text-[11px] text-emerald-800 font-semibold">
              <span>{paidCount} of {loan.tenureMonths} Paid</span>
              <span>{progressPercent}% Settled</span>
            </div>
          </div>

          <div className="bg-amber-50/80 p-5 rounded-2xl border border-amber-200 shadow-sm space-y-2">
            <span className="text-amber-800 text-xs font-bold uppercase tracking-wider block">
              Outstanding Balance
            </span>
            <div className="text-2xl font-black text-amber-950">{formatNGN(balanceRemaining)}</div>
            <div className="flex items-center justify-between text-[11px] text-amber-800 font-semibold">
              <span>Monthly EMI</span>
              <span>{formatNGN(loan.monthlyInstallment)}/mo</span>
            </div>
          </div>

          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-2">
            <span className="text-slate-500 text-xs font-medium uppercase tracking-wider block">
              Repayment Progress
            </span>
            <div className="flex items-baseline justify-between">
              <span className="text-xl font-extrabold text-slate-900">{progressPercent}%</span>
              <span className="text-xs font-bold text-slate-600">{paidCount}/6 Paid</span>
            </div>
            <div className="w-full bg-slate-200 rounded-full h-2.5 overflow-hidden">
              <div
                className="bg-gradient-to-r from-amber-500 to-emerald-500 h-full rounded-full transition-all duration-500"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
            <div className="text-[11px] text-slate-500 truncate pt-1">
              {nextPendingInstallment ? (
                <>Next due: <strong>{nextPendingInstallment.dueDate}</strong> ({formatNGN(nextPendingInstallment.amountDue)})</>
              ) : (
                <span className="text-emerald-700 font-bold">Loan Fully Paid Off 🎉</span>
              )}
            </div>
          </div>
        </div>
      ) : (
        /* Empty Loan Card - Disburse Action Banner */
        <div className="bg-gradient-to-r from-amber-500/15 via-amber-50 to-white rounded-2xl p-6 border border-amber-200 shadow-sm flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <span className="bg-amber-200 text-amber-900 text-xs font-bold px-2.5 py-0.5 rounded-full border border-amber-300">
              Eligible for Disburse
            </span>
            <h3 className="text-xl font-extrabold text-slate-900 mt-2">
              No Active Loan for {beneficiary.name}
            </h3>
            <p className="text-xs text-slate-600 mt-1 max-w-xl">
              This beneficiary is registered in Cohort {beneficiary.cohort}. You can disburse the standard ₦100,000 microcredit loan with 0% interest and 14-day grace period.
            </p>
          </div>

          <button
            onClick={() => onDisburseLoan(beneficiary.id)}
            className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold px-5 py-3 rounded-xl shadow-md transition-all flex items-center gap-2 text-sm cursor-pointer shrink-0"
          >
            <Banknote className="w-5 h-5" />
            Disburse ₦100,000 Loan Now
          </button>
        </div>
      )}

      {/* Amortization Schedule Table for this Beneficiary */}
      {loan && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden space-y-4 p-6">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 pb-3 border-b border-slate-100">
            <div>
              <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                <Calendar className="w-5 h-5 text-amber-500" />
                6-Month Amortization Repayment Schedule
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                0% Interest model (₦100,000 principal split into equal ₦16,666.67 monthly installments with 14-day grace period on first due date)
              </p>
            </div>

            <div className="flex items-center gap-2 text-xs font-mono bg-slate-50 px-3 py-1.5 rounded-xl border border-slate-200">
              <span className="text-slate-500">Grace Period:</span>
              <span className="font-bold text-slate-900">{loan.gracePeriodDays} Days</span>
            </div>
          </div>

          {/* Mobile Amortization Card Layout (visible on small screens) */}
          <div className="block sm:hidden space-y-3">
            {loan.repayments.map((r) => {
              const bal = Math.max(0, r.amountDue - r.amountPaid);
              return (
                <div 
                  key={`mobile-inst-${r.id}`}
                  className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-3 shadow-2xs"
                >
                  <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                    <div className="flex items-center gap-2">
                      <span className="font-extrabold text-sm text-slate-900 bg-white px-2 py-0.5 rounded border border-slate-200">
                        Inst. #{r.installmentNo}
                      </span>
                      {r.installmentNo === 1 && (
                        <span className="text-[10px] text-amber-800 bg-amber-100 px-1.5 py-0.5 rounded font-bold">
                          +14d Grace
                        </span>
                      )}
                    </div>
                    <span
                      className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                        r.status === 'Paid'
                          ? 'bg-emerald-100 text-emerald-900 border border-emerald-300'
                          : r.status === 'Overdue'
                          ? 'bg-rose-100 text-rose-900 border border-rose-300 animate-pulse'
                          : r.status === 'Partial'
                          ? 'bg-amber-100 text-amber-900 border border-amber-300'
                          : 'bg-slate-100 text-slate-700 border border-slate-300'
                      }`}
                    >
                      {r.status === 'Paid' && <CheckCircle2 className="w-3 h-3 text-emerald-600" />}
                      {r.status === 'Overdue' && <AlertTriangle className="w-3 h-3 text-rose-600" />}
                      {r.status}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <div>
                      <span className="text-slate-500 text-[10px] uppercase font-semibold block">Due Date</span>
                      <span className="font-bold text-slate-900 font-mono">{r.dueDate}</span>
                    </div>
                    <div>
                      <span className="text-slate-500 text-[10px] uppercase font-semibold block">Amount Due</span>
                      <span className="font-bold text-slate-900">{formatNGN(r.amountDue)}</span>
                    </div>
                    <div>
                      <span className="text-slate-500 text-[10px] uppercase font-semibold block">Amount Paid</span>
                      <span className="font-extrabold text-emerald-700">{formatNGN(r.amountPaid)}</span>
                    </div>
                    <div>
                      <span className="text-slate-500 text-[10px] uppercase font-semibold block">Remaining</span>
                      <span className="font-bold text-slate-700 font-mono">{formatNGN(bal)}</span>
                    </div>
                  </div>

                  {(r.paymentMethod || r.referenceNo || r.paidDate) && (
                    <div className="pt-2 border-t border-slate-200 text-[11px] text-slate-600 flex flex-wrap justify-between gap-1">
                      <span>Paid: <strong>{r.paidDate || '-'}</strong> ({r.paymentMethod || 'N/A'})</span>
                      {r.referenceNo && <span className="font-mono text-slate-500">Ref: {r.referenceNo}</span>}
                    </div>
                  )}

                  <div className="pt-2">
                    {r.status !== 'Paid' ? (
                      <button
                        onClick={() => openPayModal(r)}
                        className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-xl text-xs shadow-xs transition-all flex items-center justify-center gap-1.5 cursor-pointer min-h-[44px]"
                      >
                        <CreditCard className="w-4 h-4" />
                        Record Installment Repayment
                      </button>
                    ) : (
                      <button
                        onClick={() => onPrintReceipt(r, loan, beneficiary)}
                        className="w-full py-2.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold rounded-xl text-xs transition-all flex items-center justify-center gap-1.5 cursor-pointer min-h-[44px]"
                      >
                        <Receipt className="w-4 h-4" />
                        View / Print Official Receipt
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Desktop Amortization Schedule Table */}
          <div className="hidden sm:block overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-900 text-white font-semibold">
                <tr>
                  <th className="py-3 px-4 rounded-l-xl">Inst. #</th>
                  <th className="py-3 px-4">Due Date</th>
                  <th className="py-3 px-4">Amount Due</th>
                  <th className="py-3 px-4">Amount Paid</th>
                  <th className="py-3 px-4">Balance</th>
                  <th className="py-3 px-4">Paid Date</th>
                  <th className="py-3 px-4">Payment Method</th>
                  <th className="py-3 px-4">Reference / Notes</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right rounded-r-xl">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {loan.repayments.map((r) => {
                  const bal = Math.max(0, r.amountDue - r.amountPaid);

                  return (
                    <tr key={r.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3.5 px-4 font-extrabold text-slate-900">
                        #{r.installmentNo}
                      </td>

                      <td className="py-3.5 px-4">
                        <div className="font-bold text-slate-900 font-mono">{r.dueDate}</div>
                        {r.installmentNo === 1 && (
                          <span className="text-[10px] text-amber-700 bg-amber-100 px-1.5 py-0.5 rounded font-medium">
                            +14d Grace
                          </span>
                        )}
                      </td>

                      <td className="py-3.5 px-4 font-bold text-slate-900">
                        {formatNGN(r.amountDue)}
                      </td>

                      <td className="py-3.5 px-4 font-extrabold text-emerald-700">
                        {formatNGN(r.amountPaid)}
                      </td>

                      <td className="py-3.5 px-4 font-bold text-slate-700 font-mono">
                        {formatNGN(bal)}
                      </td>

                      <td className="py-3.5 px-4 font-mono text-slate-600">
                        {r.paidDate || '-'}
                      </td>

                      <td className="py-3.5 px-4 text-slate-800 font-medium">
                        {r.paymentMethod ? (
                          <span className="bg-slate-100 px-2 py-0.5 rounded text-[11px] font-semibold text-slate-800 border border-slate-200">
                            {r.paymentMethod}
                          </span>
                        ) : (
                          <span className="text-slate-400">-</span>
                        )}
                      </td>

                      <td className="py-3.5 px-4 text-slate-600 font-mono text-[11px] truncate max-w-[140px]">
                        {r.referenceNo || r.notes || '-'}
                      </td>

                      <td className="py-3.5 px-4">
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                            r.status === 'Paid'
                              ? 'bg-emerald-100 text-emerald-900 border border-emerald-300'
                              : r.status === 'Overdue'
                              ? 'bg-rose-100 text-rose-900 border border-rose-300 animate-pulse'
                              : r.status === 'Partial'
                              ? 'bg-amber-100 text-amber-900 border border-amber-300'
                              : 'bg-slate-100 text-slate-700 border border-slate-300'
                          }`}
                        >
                          {r.status === 'Paid' && <CheckCircle2 className="w-3 h-3 text-emerald-600" />}
                          {r.status === 'Overdue' && <AlertTriangle className="w-3 h-3 text-rose-600" />}
                          {r.status}
                        </span>
                      </td>

                      <td className="py-3.5 px-4 text-right">
                        <div className="flex items-center justify-end gap-2">
                          {r.status !== 'Paid' ? (
                            <button
                              onClick={() => openPayModal(r)}
                              className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-xl text-xs shadow-xs transition-all flex items-center gap-1 cursor-pointer min-h-[36px]"
                            >
                              <CreditCard className="w-3.5 h-3.5" />
                              Pay
                            </button>
                          ) : (
                            <button
                              onClick={() => onPrintReceipt(r, loan, beneficiary)}
                              className="px-2.5 py-1.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold rounded-lg text-[11px] transition-all flex items-center gap-1 cursor-pointer min-h-[36px]"
                            >
                              <Receipt className="w-3.5 h-3.5" />
                              Receipt
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Record Repayment Modal */}
      {payModalRepayment && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 animate-fadeIn">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200">
            <div className="flex justify-between items-center pb-3 border-b border-slate-100">
              <div>
                <span className="text-[10px] font-bold text-amber-800 bg-amber-100 px-2 py-0.5 rounded uppercase tracking-wider">
                  Record Beneficiary Payment
                </span>
                <h3 className="text-lg font-bold text-slate-900 mt-1">
                  Installment #{payModalRepayment.installmentNo} for {beneficiary.name}
                </h3>
              </div>
              <button
                onClick={() => setPayModalRepayment(null)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handlePaySubmit} className="space-y-4 my-4 text-xs">
              <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 flex justify-between items-center">
                <div>
                  <span className="text-slate-500 block">Scheduled Due Amount:</span>
                  <span className="font-extrabold text-slate-900 text-base">
                    {formatNGN(payModalRepayment.amountDue)}
                  </span>
                </div>
                <div className="text-right">
                  <span className="text-slate-500 block">Due Date:</span>
                  <span className="font-bold text-amber-800">{payModalRepayment.dueDate}</span>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Payment Amount (NGN) *
                </label>
                <input
                  type="number"
                  required
                  min={1}
                  step={0.01}
                  value={payAmount}
                  onChange={(e) => setPayAmount(parseFloat(e.target.value) || 0)}
                  className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-sm font-bold text-slate-900 focus:ring-2 focus:ring-amber-500 outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Payment Method *
                </label>
                <select
                  value={payMethod}
                  onChange={(e) => setPayMethod(e.target.value as PaymentMethod)}
                  className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs font-bold text-slate-900 focus:ring-2 focus:ring-amber-500 outline-none cursor-pointer"
                >
                  <option value="Bank Transfer">Bank Transfer</option>
                  <option value="Cash">Cash</option>
                  <option value="POS">POS Terminal</option>
                  <option value="Cheque">Cheque</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Transaction Reference / Voucher No.
                </label>
                <input
                  type="text"
                  value={payRef}
                  onChange={(e) => setPayRef(e.target.value)}
                  placeholder="e.g. TRF/2026/08/88921"
                  className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs font-mono text-slate-900 focus:ring-2 focus:ring-amber-500 outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Notes / Teller Info
                </label>
                <input
                  type="text"
                  value={payNotes}
                  onChange={(e) => setPayNotes(e.target.value)}
                  placeholder="e.g. Paid at Access Bank Lekki Phase 1"
                  className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 focus:ring-2 focus:ring-amber-500 outline-none"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setPayModalRepayment(null)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold rounded-xl cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-xl shadow-md cursor-pointer flex items-center gap-1.5"
                >
                  <Check className="w-4 h-4" />
                  Confirm & Save Payment
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Official Statement of Loan Account Modal / Print view */}
      {isPrintStatementOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/70 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto animate-fadeIn">
          <div className="bg-white rounded-2xl max-w-2xl w-full p-8 shadow-2xl border border-slate-200 my-8 space-y-6 printable-content">
            {/* Header */}
            <div className="flex justify-between items-start border-b border-slate-200 pb-4">
              <div>
                <div className="text-[10px] font-extrabold uppercase tracking-widest text-amber-700 bg-amber-100 px-2.5 py-0.5 rounded border border-amber-200 inline-block mb-1">
                  Rotary Club of Lekki Phase 1
                </div>
                <h2 className="text-xl font-black text-slate-900">STATEMENT OF LOAN ACCOUNT</h2>
                <p className="text-xs text-slate-500 mt-0.5">Microcredit Revolving Fund Program</p>
              </div>

              <div className="text-right print:hidden">
                <button
                  onClick={() => setIsPrintStatementOpen(false)}
                  className="p-1 text-slate-400 hover:text-slate-600 rounded-lg cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Beneficiary & Guarantor Info Grid */}
            <div className="grid grid-cols-2 gap-4 text-xs bg-slate-50 p-4 rounded-xl border border-slate-200">
              <div>
                <span className="text-slate-500 uppercase text-[10px] font-bold block">Beneficiary Details</span>
                <p className="font-extrabold text-slate-900 text-sm mt-0.5">{beneficiary.name}</p>
                <p className="text-slate-600 font-mono mt-0.5">Code: {beneficiary.id}</p>
                <p className="text-slate-600">Cohort: {beneficiary.cohort}</p>
                <p className="text-slate-600">Business: {beneficiary.businessType}</p>
                <p className="text-slate-600">Phone: {beneficiary.phone}</p>
              </div>

              <div>
                <span className="text-slate-500 uppercase text-[10px] font-bold block">Guarantor Information</span>
                <p className="font-extrabold text-slate-900 text-sm mt-0.5">{beneficiary.guarantor.name}</p>
                <p className="text-slate-600">Relationship: {beneficiary.guarantor.relationship}</p>
                <p className="text-slate-600">Phone: {beneficiary.guarantor.phone}</p>
                <p className="text-slate-600 truncate">Address: {beneficiary.guarantor.address}</p>
              </div>
            </div>

            {/* Financial Summary */}
            {loan && (
              <div className="grid grid-cols-3 gap-3 text-xs text-center">
                <div className="bg-slate-100 p-3 rounded-xl border border-slate-200">
                  <span className="text-slate-500 block text-[10px] font-bold">Principal Loan</span>
                  <span className="font-black text-slate-900 text-sm">{formatNGN(loan.amount)}</span>
                </div>
                <div className="bg-emerald-50 p-3 rounded-xl border border-emerald-200">
                  <span className="text-emerald-800 block text-[10px] font-bold">Total Recovered</span>
                  <span className="font-black text-emerald-950 text-sm">{formatNGN(totalPaid)}</span>
                </div>
                <div className="bg-amber-50 p-3 rounded-xl border border-amber-200">
                  <span className="text-amber-800 block text-[10px] font-bold">Balance Remaining</span>
                  <span className="font-black text-amber-950 text-sm">{formatNGN(balanceRemaining)}</span>
                </div>
              </div>
            )}

            {/* Repayments Table */}
            {loan && (
              <table className="w-full text-xs text-left border border-slate-200 rounded-xl overflow-hidden">
                <thead className="bg-slate-900 text-white font-bold">
                  <tr>
                    <th className="p-2.5">Inst. #</th>
                    <th className="p-2.5">Due Date</th>
                    <th className="p-2.5">Amount Due</th>
                    <th className="p-2.5">Amount Paid</th>
                    <th className="p-2.5">Paid Date</th>
                    <th className="p-2.5">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {loan.repayments.map((r) => (
                    <tr key={r.id}>
                      <td className="p-2.5 font-bold">#{r.installmentNo}</td>
                      <td className="p-2.5 font-mono">{r.dueDate}</td>
                      <td className="p-2.5 font-bold">{formatNGN(r.amountDue)}</td>
                      <td className="p-2.5 font-bold text-emerald-800">{formatNGN(r.amountPaid)}</td>
                      <td className="p-2.5 font-mono">{r.paidDate || '-'}</td>
                      <td className="p-2.5 font-bold">{r.status}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}

            {/* Signatures placeholder */}
            <div className="pt-6 border-t border-slate-200 grid grid-cols-2 gap-8 text-xs text-slate-600">
              <div>
                <div className="border-b border-slate-400 h-10 mb-1" />
                <p className="font-bold text-slate-900">Beneficiary Signature</p>
                <p className="text-[10px]">{beneficiary.name}</p>
              </div>

              <div>
                <div className="border-b border-slate-400 h-10 mb-1" />
                <p className="font-bold text-slate-900">Project Committee Officer</p>
                <p className="text-[10px]">Rotary Club of Lekki Phase 1</p>
              </div>
            </div>

            {/* Print Action Buttons */}
            <div className="flex justify-end gap-2 pt-4 border-t border-slate-100 print:hidden">
              <button
                onClick={() => setIsPrintStatementOpen(false)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-xs rounded-xl cursor-pointer"
              >
                Close
              </button>
              <button
                onClick={() => window.print()}
                className="px-5 py-2 bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs rounded-xl shadow-md flex items-center gap-1.5 cursor-pointer"
              >
                <Printer className="w-4 h-4" />
                Print Statement
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
