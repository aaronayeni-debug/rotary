import React, { useState, useEffect } from 'react';
import { Loan, Beneficiary } from '../types/microcredit';
import { formatNGN, generateAmortizationSchedule } from '../utils/calculator';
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
  FolderOpen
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

  useEffect(() => {
    if (isDisburseModalOpen) {
      const originalStyle = window.getComputedStyle(document.body).overflow;
      document.body.style.overflow = 'hidden';
      return () => {
        document.body.style.overflow = originalStyle;
      };
    }
  }, [isDisburseModalOpen]);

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
      setSelectedBeneficiaryId('');
    }
  };

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* Header Banner */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
            <Banknote className="w-6 h-6 text-emerald-600" />
            Microcredit Loan Portfolio
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            0% Interest Social Model | Available Cash Pool: <span className="font-bold text-emerald-600">{formatNGN(availableCashPool)}</span>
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
          className="bg-emerald-600 hover:bg-emerald-500 disabled:bg-slate-300 disabled:text-slate-500 text-white font-bold px-4 py-2.5 rounded-xl shadow-md transition-all flex items-center gap-2 text-sm"
        >
          <ArrowUpRight className="w-4 h-4" />
          Disburse New Loan (₦100,000)
        </button>
      </div>

      {/* Filter & Search Bar */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm flex flex-col sm:flex-row justify-between items-center gap-3">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search loan ID or beneficiary..."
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
            All Loans ({loans.length})
          </button>
          <button
            onClick={() => setStatusFilter('Active')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${
              statusFilter === 'Active' ? 'bg-emerald-600 text-white' : 'bg-slate-100 text-slate-600'
            }`}
          >
            Active ({loans.filter((l) => l.status === 'Active').length})
          </button>
          <button
            onClick={() => setStatusFilter('Completed')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${
              statusFilter === 'Completed' ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-600'
            }`}
          >
            Completed ({loans.filter((l) => l.status === 'Completed').length})
          </button>
        </div>
      </div>

      {/* Loans Table & Mobile Cards */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden p-3.5 sm:p-0">
        {/* Mobile View Cards */}
        <div className="block md:hidden space-y-3.5">
          {filteredLoans.map((l) => {
            const ben = beneficiaries.find((b) => b.id === l.beneficiaryId);
            const totalPaid = l.repayments.reduce((acc, r) => acc + r.amountPaid, 0);
            const paidPct = Math.round((totalPaid / l.amount) * 100);

            return (
              <div
                key={`mobile-loan-${l.id}`}
                className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3.5 shadow-xs hover:border-slate-300 transition-colors"
              >
                {/* Header Row */}
                <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-extrabold text-amber-950 bg-amber-100 px-2.5 py-1 rounded-lg border border-amber-200/80">
                      {l.id}
                    </span>
                    <span className="text-slate-400 font-mono text-[11px]">{l.disbursementDate}</span>
                  </div>
                  <span
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-extrabold ${
                      l.status === 'Active'
                        ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                        : l.status === 'Completed'
                        ? 'bg-blue-100 text-blue-800 border border-blue-200'
                        : 'bg-rose-100 text-rose-800 border border-rose-200'
                    }`}
                  >
                    {l.status === 'Active' && <Clock className="w-3 h-3" />}
                    {l.status === 'Completed' && <CheckCircle2 className="w-3 h-3" />}
                    <span>{l.status}</span>
                  </span>
                </div>

                {/* Beneficiary Name & Business */}
                <div>
                  <h4 className="font-extrabold text-slate-900 text-base">{ben?.name || 'Unknown'}</h4>
                  <div className="text-xs text-slate-500 flex items-center gap-2 mt-0.5">
                    <span className="font-medium">{ben?.businessType}</span>
                    <span>•</span>
                    <span className="font-bold text-amber-900">Cohort {ben?.cohort}</span>
                  </div>
                </div>

                {/* Financial Grid */}
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-100">
                    <span className="text-slate-400 text-[10px] uppercase font-bold tracking-wider block">Principal</span>
                    <span className="font-extrabold text-slate-900 text-sm mt-0.5 block">{formatNGN(l.amount)}</span>
                  </div>
                  <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-100">
                    <span className="text-slate-400 text-[10px] uppercase font-bold tracking-wider block">Monthly EMI</span>
                    <span className="font-extrabold text-slate-800 text-sm mt-0.5 block">{formatNGN(l.monthlyInstallment)}</span>
                  </div>
                </div>

                {/* Recovery Progress Bar */}
                <div className="space-y-1.5 text-xs bg-emerald-50/50 p-2.5 rounded-xl border border-emerald-100/80">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="text-emerald-900 font-bold">Recovered: <strong>{formatNGN(totalPaid)}</strong></span>
                    <span className="font-extrabold text-emerald-950">{paidPct}%</span>
                  </div>
                  <div className="w-full bg-emerald-200/60 rounded-full h-2 overflow-hidden">
                    <div
                      className="bg-emerald-600 h-full rounded-full transition-all duration-300"
                      style={{ width: `${Math.min(100, paidPct)}%` }}
                    />
                  </div>
                </div>

                {/* Actions Bar */}
                <div className="pt-1 flex flex-wrap items-center gap-2">
                  <button
                    onClick={() => onViewPortfolio(l.beneficiaryId)}
                    className="flex-1 py-2.5 px-3 bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold rounded-xl text-xs cursor-pointer flex items-center justify-center gap-1.5 min-h-[44px] transition-colors shadow-xs"
                  >
                    <FolderOpen className="w-4 h-4 shrink-0" />
                    <span>View Portfolio</span>
                  </button>

                  <button
                    onClick={() => onViewSchedule(l)}
                    className="py-2.5 px-3 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-xl text-xs flex items-center justify-center gap-1 cursor-pointer min-h-[44px] transition-colors"
                  >
                    <FileText className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                    <span>Schedule</span>
                  </button>

                  <button
                    onClick={() => onExportLoanCSV(l)}
                    className="p-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl cursor-pointer min-h-[44px] min-w-[44px] flex items-center justify-center transition-colors border border-slate-200"
                    title="Export Schedule CSV"
                  >
                    <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {/* Desktop View Table */}
        <div className="hidden md:block overflow-x-auto rounded-xl border border-slate-200">
          <table className="w-full text-xs text-left min-w-[950px]">
            <thead className="bg-slate-900 text-slate-200 font-semibold border-b border-slate-800">
              <tr>
                <th className="py-3 px-4 min-w-[100px] whitespace-nowrap">Loan ID</th>
                <th className="py-3 px-4 min-w-[200px]">Beneficiary & Business</th>
                <th className="py-3 px-4 min-w-[130px] whitespace-nowrap">Principal Amount</th>
                <th className="py-3 px-4 min-w-[130px] whitespace-nowrap">Monthly EMI</th>
                <th className="py-3 px-4 min-w-[120px] whitespace-nowrap">Disbursed Date</th>
                <th className="py-3 px-4 min-w-[150px] whitespace-nowrap">Repayment Progress</th>
                <th className="py-3 px-4 min-w-[110px] whitespace-nowrap">Status</th>
                <th className="py-3 px-4 text-right min-w-[200px] whitespace-nowrap">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 bg-white">
              {filteredLoans.map((l) => {
                const b = beneficiaries.find((ben) => ben.id === l.beneficiaryId);
                const totalPaid = l.repayments.reduce((acc, r) => acc + r.amountPaid, 0);
                const paidPct = Math.round((totalPaid / l.amount) * 100);

                return (
                  <tr key={l.id} className="hover:bg-slate-50 transition-colors">
                    <td className="py-3.5 px-4 font-mono font-bold text-slate-900 whitespace-nowrap">
                      {l.id}
                    </td>

                    <td className="py-3.5 px-4">
                      <div className="font-extrabold text-slate-900 whitespace-nowrap">{b ? b.name : 'Unknown'}</div>
                      <div className="text-slate-500 text-[11px] truncate max-w-xs">{b ? b.businessType : ''}</div>
                    </td>

                    <td className="py-3.5 px-4 font-extrabold text-slate-900 whitespace-nowrap">
                      {formatNGN(l.amount)}
                    </td>

                    <td className="py-3.5 px-4 font-semibold text-slate-700 whitespace-nowrap">
                      {formatNGN(l.monthlyInstallment)} / mo
                    </td>

                    <td className="py-3.5 px-4 text-slate-600 font-mono text-[11px] whitespace-nowrap">
                      {l.disbursementDate}
                    </td>

                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <div className="flex items-center justify-between text-[11px] mb-1 gap-2">
                        <span className="text-slate-500 font-mono">{formatNGN(totalPaid)}</span>
                        <span className="font-bold text-slate-900">{paidPct}%</span>
                      </div>
                      <div className="w-24 bg-slate-200 rounded-full h-1.5 overflow-hidden">
                        <div
                          className="bg-emerald-500 h-full rounded-full"
                          style={{ width: `${Math.min(100, paidPct)}%` }}
                        />
                      </div>
                    </td>

                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-extrabold whitespace-nowrap ${
                          l.status === 'Active'
                            ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                            : l.status === 'Completed'
                            ? 'bg-blue-100 text-blue-800 border border-blue-200'
                            : 'bg-rose-100 text-rose-800 border border-rose-200'
                        }`}
                      >
                        {l.status === 'Active' && <Clock className="w-3 h-3" />}
                        {l.status === 'Completed' && <CheckCircle2 className="w-3 h-3" />}
                        {l.status}
                      </span>
                    </td>

                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      <div className="flex items-center justify-end gap-1.5 whitespace-nowrap">
                        <button
                          onClick={() => onViewPortfolio(l.beneficiaryId)}
                          className="px-2.5 py-1.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold rounded-lg text-[11px] cursor-pointer transition-colors whitespace-nowrap"
                        >
                          Portfolio
                        </button>
                        <button
                          onClick={() => onViewSchedule(l)}
                          className="px-2.5 py-1.5 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-lg text-[11px] flex items-center gap-1 cursor-pointer transition-colors whitespace-nowrap"
                        >
                          <FileText className="w-3 h-3 text-amber-400" />
                          <span>Schedule</span>
                        </button>
                        <button
                          onClick={() => onExportLoanCSV(l)}
                          className="p-1.5 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-lg cursor-pointer transition-colors"
                          title="Export Schedule CSV"
                        >
                          <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}

              {filteredLoans.length === 0 && (
                <tr>
                  <td colSpan={8} className="py-8 text-center text-slate-500">
                    No loan records match the filter criteria.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Disbursement Modal */}
      {isDisburseModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto animate-fadeIn">
          <div className="bg-white rounded-2xl max-w-2xl w-full p-6 shadow-2xl border border-slate-200 my-8">
            <div className="flex justify-between items-center pb-4 border-b border-slate-100">
              <div>
                <h3 className="text-lg font-bold text-slate-900">Disburse Loan Capital</h3>
                <p className="text-xs text-slate-500">
                  Rotary Club of Lekki Phase 1 - 0% Interest Social Microcredit
                </p>
              </div>
              <button
                onClick={() => setIsDisburseModalOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {errorMsg && (
              <div className="my-3 p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-800 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
                {errorMsg}
              </div>
            )}

            <form onSubmit={handleDisburseSubmit} className="space-y-4 mt-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Select Beneficiary *</label>
                {eligibleBeneficiaries.length === 0 ? (
                  <p className="text-xs text-amber-700 bg-amber-50 p-2.5 rounded-xl border border-amber-200">
                    All registered beneficiaries currently have active loans. Please register a new beneficiary first.
                  </p>
                ) : (
                  <select
                    value={selectedBeneficiaryId}
                    onChange={(e) => setSelectedBeneficiaryId(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 focus:ring-2 focus:ring-amber-500 outline-none"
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
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 font-bold focus:ring-2 focus:ring-amber-500 outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Tenure (Months)</label>
                  <input
                    type="number"
                    value={tenureMonths}
                    onChange={(e) => setTenureMonths(Number(e.target.value))}
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 font-bold focus:ring-2 focus:ring-amber-500 outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Grace Period (Days)</label>
                  <input
                    type="number"
                    value={gracePeriodDays}
                    onChange={(e) => setGracePeriodDays(Number(e.target.value))}
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 font-bold focus:ring-2 focus:ring-amber-500 outline-none"
                  />
                </div>
              </div>

              {/* Instant Schedule Preview */}
              {selectedBeneficiaryId && previewSchedule.length > 0 && (
                <div className="bg-slate-50 rounded-xl p-3 border border-slate-200">
                  <div className="flex justify-between items-center mb-2">
                    <span className="text-xs font-bold text-slate-800">
                      Amortization Schedule Preview (EMI: {formatNGN(principal / tenureMonths)}/mo)
                    </span>
                    <span className="text-[10px] text-slate-500">14-Day Grace Period Included</span>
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
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={eligibleBeneficiaries.length === 0}
                  className="px-5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold rounded-xl shadow-md disabled:bg-slate-300"
                >
                  Confirm Disbursement ({formatNGN(principal)})
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
