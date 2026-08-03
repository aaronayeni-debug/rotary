import React, { useState } from 'react';

import { Loan, Beneficiary } from '../types/microcredit';
import { formatNGN, generateAmortizationSchedule } from '../utils/calculator';
import { buildWhatsAppUrl, disbursementWhatsAppMessage } from '../utils/whatsapp';
import {
  Banknote,
  Search,
  Plus,
  Calendar,
  Clock,
  CheckCircle2,
  AlertCircle,
  Coins,
  ArrowUpRight,
  FileText,
  X,
  FileSpreadsheet,
  FolderOpen,
  User,
  Zap,
  MessageCircle,
  Copy,
  Check,
  Building2,
} from 'lucide-react';

interface LoanPortfolioProps {
  loans: Loan[];
  beneficiaries: Beneficiary[];
  availableCashPool: number;
  onDisburseLoan: (
    beneficiaryId: string,
    principal: number,
    tenureMonths: number,
    gracePeriodDays: number,
    adminFeeRate: number
  ) => { success: boolean; message: string };
  onViewSchedule: (loan: Loan) => void;
  onExportLoanCSV: (loan: Loan) => void;
  onViewPortfolio: (beneficiaryId: string) => void;
}

export const LoanPortfolio: React.FC<LoanPortfolioProps> = ({
  loans,
  beneficiaries,
  availableCashPool,
  onDisburseLoan,
  onViewSchedule,
  onExportLoanCSV,
  onViewPortfolio,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'Active' | 'Completed' | 'Defaulted'>('ALL');
  const [isDisburseModalOpen, setIsDisburseModalOpen] = useState(false);
  const [disbursedLoan, setDisbursedLoan] = useState<Loan | null>(null);
  const [disbursedBeneficiary, setDisbursedBeneficiary] = useState<Beneficiary | null>(null);
  const [waCopied, setWaCopied] = useState(false);
  // Form State
  const [selectedBeneficiaryId, setSelectedBeneficiaryId] = useState('');
  const [principal, setPrincipal] = useState(100000);
  const [tenureMonths, setTenureMonths] = useState(6);
  const [gracePeriodDays, setGracePeriodDays] = useState(14);
  const [adminFeeRate, setAdminFeeRate] = useState(0);
  const [disbursementDate, setDisbursementDate] = useState(new Date().toISOString().split('T')[0]);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Beneficiaries without active loans
  const eligibleBeneficiaries = beneficiaries.filter((b) => {
    const activeLoan = loans.find((l) => l.beneficiaryId === b.id && l.status === 'Active');
    return !activeLoan;
  });

  const filteredLoans = loans.filter((l) => {
    const b = beneficiaries.find((ben) => ben.id === l.beneficiaryId);
    const name = b ? b.name.toLowerCase() : '';
    const matchesSearch =
      l.id.toLowerCase().includes(searchQuery.toLowerCase()) ||
      name.includes(searchQuery.toLowerCase());
    const matchesStatus = statusFilter === 'ALL' || l.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  // Calculate live preview EMI & Amortization
  const previewSchedule = selectedBeneficiaryId
    ? generateAmortizationSchedule(
        'PREVIEW',
        disbursementDate,
        principal,
        tenureMonths,
        gracePeriodDays
      )
    : [];

  const handleDisburseSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!selectedBeneficiaryId) {
      setErrorMsg('Please select a beneficiary for loan disbursement.');
      return;
    }

    if (principal > availableCashPool) {
      setErrorMsg(`Insufficient cash pool. Available: ${formatNGN(availableCashPool)}, Requested: ${formatNGN(principal)}`);
      return;
    }

    const result = onDisburseLoan(
      selectedBeneficiaryId,
      principal,
      tenureMonths,
      gracePeriodDays,
      adminFeeRate
    );

    if (!result.success) {
      setErrorMsg(result.message);
    } else {
      setIsDisburseModalOpen(false);
      // Find the newly created loan and beneficiary for WhatsApp confirmation
      const ben = beneficiaries.find((b) => b.id === selectedBeneficiaryId);
      // Loans are passed by parent; use a tiny timeout to let parent update state
      setTimeout(() => {
        const newLoan = loans
          .filter((l) => l.beneficiaryId === selectedBeneficiaryId)
          .sort((a, b) => b.disbursementDate.localeCompare(a.disbursementDate))[0];
        if (ben && newLoan) {
          setDisbursedLoan(newLoan);
          setDisbursedBeneficiary(ben);
        }
      }, 300);
      setSelectedBeneficiaryId('');
    }
  };

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* Header Banner */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <span className="text-[10px] font-bold uppercase tracking-wider bg-emerald-100 text-emerald-900 px-2.5 py-0.5 rounded-md border border-emerald-200">
            0% Interest Revolving Pool
          </span>
          <h2 className="text-xl font-black text-slate-900 mt-1 flex items-center gap-2">
            <Banknote className="w-6 h-6 text-emerald-600" />
            Microcredit Loan Portfolio
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Available Disburse Pool: <span className="font-extrabold text-emerald-700">{formatNGN(availableCashPool)}</span>
          </p>
        </div>

        <button
          onClick={() => {
            if (eligibleBeneficiaries.length > 0) {
              setSelectedBeneficiaryId(eligibleBeneficiaries[0].id);
            }
            setIsDisburseModalOpen(true);
          }}
          disabled={availableCashPool < 100000}
          className="w-full md:w-auto bg-emerald-600 hover:bg-emerald-500 disabled:bg-slate-300 disabled:text-slate-500 text-white font-bold px-5 py-2.5 rounded-xl shadow-md transition-all flex items-center justify-center gap-2 text-xs cursor-pointer min-h-[44px]"
        >
          <Zap className="w-4 h-4 text-amber-300" />
          <span>Disburse Loan (₦100,000)</span>
        </button>
      </div>

      {/* Filter & Search Bar */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm flex flex-col sm:flex-row justify-between items-center gap-3">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search loan ID or beneficiary..."
            className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-10 pr-4 py-2 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600"
          />
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto w-full sm:w-auto">
          <button
            onClick={() => setStatusFilter('ALL')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all shrink-0 cursor-pointer ${
              statusFilter === 'ALL' ? 'bg-[#00246B] text-white shadow-xs' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            All Loans ({loans.length})
          </button>
          <button
            onClick={() => setStatusFilter('Active')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all shrink-0 cursor-pointer ${
              statusFilter === 'Active' ? 'bg-emerald-600 text-white shadow-xs' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            Active ({loans.filter((l) => l.status === 'Active').length})
          </button>
          <button
            onClick={() => setStatusFilter('Completed')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all shrink-0 cursor-pointer ${
              statusFilter === 'Completed' ? 'bg-blue-600 text-white shadow-xs' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            Completed ({loans.filter((l) => l.status === 'Completed').length})
          </button>
        </div>
      </div>

      {/* Loan Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredLoans.map((l) => {
          const ben = beneficiaries.find((b) => b.id === l.beneficiaryId);
          const totalPaid = l.repayments.reduce((acc, r) => acc + r.amountPaid, 0);
          const paidPct = Math.round((totalPaid / l.amount) * 100);

          return (
            <div
              key={l.id}
              className="bg-white rounded-2xl border border-slate-200 shadow-sm hover:shadow-md hover:border-emerald-300 transition-all flex flex-col justify-between overflow-hidden"
            >
              {/* Top Row: Loan ID & Status */}
              <div className="p-5 border-b border-slate-100 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-extrabold text-blue-900 bg-blue-50 px-2.5 py-1 rounded-lg border border-blue-200">
                      {l.id}
                    </span>
                    <span className="text-[11px] text-slate-400 font-mono">{l.disbursementDate}</span>
                  </div>
                  <span
                    className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${
                      l.status === 'Active'
                        ? 'bg-emerald-100 text-emerald-800 border-emerald-200'
                        : l.status === 'Completed'
                        ? 'bg-blue-100 text-blue-800 border-blue-200'
                        : 'bg-rose-100 text-rose-800 border-rose-200'
                    }`}
                  >
                    {l.status === 'Active' && <Clock className="w-3 h-3" />}
                    {l.status === 'Completed' && <CheckCircle2 className="w-3 h-3" />}
                    {l.status}
                  </span>
                </div>

                {/* Beneficiary Details */}
                <div>
                  <h3 className="font-extrabold text-slate-900 text-base leading-snug">{ben?.name || 'Unknown'}</h3>
                  <div className="flex items-center justify-between text-xs text-slate-500 mt-0.5">
                    <span className="truncate">{ben?.businessType}</span>
                    <span className="bg-amber-100 text-amber-900 font-extrabold text-[10px] px-2 py-0.5 rounded border border-amber-200 shrink-0">
                      Cohort {ben?.cohort}
                    </span>
                  </div>
                </div>

                {/* Principal & Installment Financials */}
                <div className="grid grid-cols-2 gap-2 text-xs pt-1">
                  <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-100">
                    <span className="text-slate-400 text-[10px] uppercase font-bold tracking-wider block">Principal</span>
                    <span className="font-black text-slate-900 text-sm">{formatNGN(l.amount)}</span>
                  </div>
                  <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-100">
                    <span className="text-slate-400 text-[10px] uppercase font-bold tracking-wider block">Monthly EMI</span>
                    <span className="font-extrabold text-slate-800 text-sm">{formatNGN(l.monthlyInstallment)}</span>
                  </div>
                </div>

                {/* Recovery Progress Bar */}
                <div className="bg-emerald-50/70 p-3 rounded-xl border border-emerald-100 space-y-1.5">
                  <div className="flex justify-between items-center text-xs">
                    <span className="text-emerald-900 font-medium">Recovered: <strong>{formatNGN(totalPaid)}</strong></span>
                    <span className="font-black text-emerald-950 text-xs">{paidPct}%</span>
                  </div>
                  <div className="w-full bg-emerald-200/60 rounded-full h-2 overflow-hidden">
                    <div
                      className="bg-emerald-600 h-full rounded-full transition-all duration-500"
                      style={{ width: `${Math.min(100, paidPct)}%` }}
                    />
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="p-4 bg-slate-50/60 border-t border-slate-100 flex items-center gap-2">
                <button
                  onClick={() => onViewPortfolio(l.beneficiaryId)}
                  className="flex-1 py-2 px-3 bg-[#00246B] hover:bg-blue-900 text-white font-bold text-xs rounded-xl transition-all shadow-xs flex items-center justify-center gap-1.5 cursor-pointer min-h-[38px]"
                >
                  <FolderOpen className="w-3.5 h-3.5 text-amber-400" />
                  <span>Portfolio</span>
                </button>

                <button
                  onClick={() => onViewSchedule(l)}
                  className="py-2 px-3 bg-slate-800 hover:bg-slate-900 text-white font-bold text-xs rounded-xl transition-all flex items-center justify-center gap-1 cursor-pointer min-h-[38px]"
                >
                  <FileText className="w-3.5 h-3.5 text-amber-400" />
                  <span>Schedule</span>
                </button>

                <button
                  onClick={() => onExportLoanCSV(l)}
                  className="p-2 bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 rounded-xl cursor-pointer min-h-[38px] transition-all"
                  title="Export Schedule CSV"
                >
                  <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
                </button>
              </div>
            </div>
          );
        })}

        {filteredLoans.length === 0 && (
          <div className="col-span-full bg-white rounded-2xl border border-slate-200 p-12 text-center text-slate-500">
            <Banknote className="w-12 h-12 text-slate-300 mx-auto mb-2" />
            <p className="font-bold text-slate-700 text-sm">No loan records match the filter.</p>
          </div>
        )}
      </div>

      {/* Loan Disbursement Modal */}
      {isDisburseModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 animate-fadeIn">
          {/* Backdrop */}
          <div
            className="absolute inset-0 bg-slate-900/60 backdrop-blur-xs"
            onClick={() => setIsDisburseModalOpen(false)}
          />
          {/* Modal Card */}
          <div className="relative bg-white rounded-2xl max-w-2xl w-full p-5 sm:p-6 shadow-2xl border border-slate-200 z-10 space-y-4 max-h-[85vh] overflow-y-auto">
            <div className="flex justify-between items-center pb-3 border-b border-slate-100">
              <div>
                <h3 className="text-lg font-bold text-slate-900">Disburse Loan Capital</h3>
                <p className="text-xs text-slate-500">
                  Rotary Club of Lekki Phase 1 - 0% Interest Social Microcredit
                </p>
              </div>
              <button
                onClick={() => setIsDisburseModalOpen(false)}
                className="p-1.5 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {errorMsg && (
              <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-800 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
                {errorMsg}
              </div>
            )}

            <form onSubmit={handleDisburseSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Select Beneficiary *</label>
                {eligibleBeneficiaries.length === 0 ? (
                  <p className="text-xs text-amber-800 bg-amber-50 p-3 rounded-xl border border-amber-200 font-medium">
                    All registered beneficiaries currently have active loans. Please register a new beneficiary first.
                  </p>
                ) : (
                  <select
                    value={selectedBeneficiaryId}
                    onChange={(e) => setSelectedBeneficiaryId(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2 text-xs text-slate-900 font-bold focus:ring-2 focus:ring-blue-600 outline-none cursor-pointer"
                  >
                    {eligibleBeneficiaries.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.name} ({b.businessType}) - Cohort {b.cohort}
                      </option>
                    ))}
                  </select>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Principal Amount (NGN)</label>
                  <input
                    type="number"
                    value={principal}
                    onChange={(e) => setPrincipal(Number(e.target.value))}
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2 text-xs text-slate-900 font-bold focus:ring-2 focus:ring-blue-600 outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Tenure (Months)</label>
                  <input
                    type="number"
                    value={tenureMonths}
                    onChange={(e) => setTenureMonths(Number(e.target.value))}
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2 text-xs text-slate-900 font-bold focus:ring-2 focus:ring-blue-600 outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Grace Period (Days)</label>
                  <input
                    type="number"
                    value={gracePeriodDays}
                    onChange={(e) => setGracePeriodDays(Number(e.target.value))}
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2 text-xs text-slate-900 font-bold focus:ring-2 focus:ring-blue-600 outline-none"
                  />
                </div>
              </div>

              {/* Schedule Preview */}
              {selectedBeneficiaryId && previewSchedule.length > 0 && (
                <div className="bg-slate-50 rounded-xl p-3 border border-slate-200">
                  <div className="flex justify-between items-center mb-2">
                    <span className="text-xs font-bold text-slate-800">
                      Amortization Schedule Preview (EMI: {formatNGN(principal / tenureMonths)}/mo)
                    </span>
                    <span className="text-[10px] text-slate-500 font-medium">14-Day Grace Period Included</span>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-[11px]">
                    {previewSchedule.map((rep) => (
                      <div key={rep.installmentNo} className="bg-white p-2 rounded-lg border border-slate-200">
                        <div className="font-semibold text-slate-900">Installment #{rep.installmentNo}</div>
                        <div className="text-slate-500">Due: {rep.dueDate}</div>
                        <div className="font-bold text-emerald-600">{formatNGN(rep.amountDue)}</div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex justify-end gap-2 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsDisburseModalOpen(false)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-xl cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={eligibleBeneficiaries.length === 0}
                  className="px-5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold rounded-xl shadow-md disabled:bg-slate-300 cursor-pointer"
                >
                  Confirm Disbursement ({formatNGN(principal)})
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ---- Post-Disbursement WhatsApp Confirmation ---- */}
      {disbursedLoan && disbursedBeneficiary && (() => {
        const msg = disbursementWhatsAppMessage(disbursedBeneficiary, disbursedLoan);
        const waUrl = buildWhatsAppUrl(msg, disbursedBeneficiary.phone);
        const handleCopy = async () => {
          try { await navigator.clipboard.writeText(msg); } catch { /* ignore */ }
          setWaCopied(true);
          setTimeout(() => setWaCopied(false), 2500);
        };
        return (
          <div
            className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/70 backdrop-blur-sm animate-fadeIn"
            onClick={() => { setDisbursedLoan(null); setDisbursedBeneficiary(null); }}
          >
            <div className="flex min-h-full items-center justify-center p-4">
              <div
                className="relative bg-white rounded-2xl max-w-sm w-full p-6 shadow-2xl border border-emerald-200 z-10"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="text-center mb-5">
                  <div className="w-14 h-14 rounded-2xl bg-emerald-100 flex items-center justify-center mx-auto mb-3">
                    <Building2 className="w-7 h-7 text-emerald-600" />
                  </div>
                  <h3 className="text-base font-black text-slate-900">Disbursement Confirmed</h3>
                  <p className="text-xs text-slate-500 mt-1">
                    <span className="font-bold text-emerald-700">{formatNGN(disbursedLoan.amount)}</span> disbursed to{' '}
                    <span className="font-bold">{disbursedBeneficiary.name}</span> via Bank Transfer.
                  </p>
                </div>

                <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 mb-4 text-[11px] text-slate-600 leading-relaxed max-h-36 overflow-y-auto font-mono whitespace-pre-wrap">
                  {msg}
                </div>

                <p className="text-[10px] text-slate-400 font-semibold uppercase tracking-wider mb-2 text-center">
                  Send Disbursement Notice to Beneficiary
                </p>
                <div className="flex gap-2">
                  <a
                    href={waUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex-1 flex items-center justify-center gap-2 py-2.5 bg-[#25D366] hover:bg-[#1ebe59] text-white font-bold text-xs rounded-xl shadow transition-colors cursor-pointer"
                  >
                    <MessageCircle className="w-4 h-4" />
                    WhatsApp
                  </a>
                  <button
                    onClick={handleCopy}
                    className="flex items-center gap-1.5 px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl transition-colors cursor-pointer"
                  >
                    {waCopied ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
                    {waCopied ? 'Copied!' : 'Copy'}
                  </button>
                  <button
                    onClick={() => { setDisbursedLoan(null); setDisbursedBeneficiary(null); }}
                    className="flex items-center gap-1.5 px-4 py-2.5 bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs rounded-xl cursor-pointer"
                  >
                    Done
                  </button>
                </div>
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
};
