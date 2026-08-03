import React, { useState } from 'react';
import { FundSummary, Beneficiary, Loan, ActivityLog, CohortNumber } from '../types/microcredit';
import { formatNGN } from '../utils/calculator';
import {
  Banknote,
  Wallet,
  ArrowUpRight,
  ArrowDownLeft,
  Users,
  Clock,
  ShieldAlert,
  CheckCircle2,
  Plus,
  ChevronRight,
  TrendingUp,
  FileSpreadsheet,
  Activity,
  Zap,
  Pencil,
  Check,
  X,
} from 'lucide-react';

interface DashboardProps {
  summary: FundSummary;
  beneficiaries: Beneficiary[];
  loans: Loan[];
  logs: ActivityLog[];
  onNavigateTab: (tab: 'dashboard' | 'beneficiaries' | 'loans' | 'repayments' | 'portfolio' | 'docs' | 'admin') => void;
  onOpenRegisterModal: () => void;
  onOpenDisburseModal: (beneficiaryId?: string) => void;
  onExportSummaryCSV: () => void;
  onViewPortfolio: (beneficiaryId: string) => void;
  onUpdateTotalFund: (amount: number) => Promise<void>;
  isSuperAdmin: boolean;
}

const LOG_TYPE_STYLES: Record<string, string> = {
  DISBURSEMENT: 'bg-amber-100 text-amber-800 border-amber-200',
  REPAYMENT:    'bg-emerald-100 text-emerald-800 border-emerald-200',
  COMPLETED:    'bg-blue-100 text-blue-800 border-blue-200',
  OVERDUE:      'bg-rose-100 text-rose-800 border-rose-200',
  REGISTRATION: 'bg-purple-100 text-purple-800 border-purple-200',
};

export const Dashboard: React.FC<DashboardProps> = ({
  summary,
  beneficiaries,
  loans,
  logs,
  onNavigateTab,
  onOpenRegisterModal,
  onOpenDisburseModal,
  onExportSummaryCSV,
  onViewPortfolio,
  onUpdateTotalFund,
  isSuperAdmin,
}) => {
  const cohorts: CohortNumber[] = [1, 2, 3, 4];

  // Inline edit state for Total Fund Capital
  const [isEditingFund, setIsEditingFund] = useState(false);
  const [fundInput, setFundInput] = useState('');
  const [isSavingFund, setIsSavingFund] = useState(false);

  const startEditFund = () => {
    setFundInput(String(summary.totalFund));
    setIsEditingFund(true);
  };

  const cancelEditFund = () => {
    setIsEditingFund(false);
    setFundInput('');
  };

  const saveFund = async () => {
    const parsed = parseFloat(fundInput.replace(/,/g, ''));
    if (isNaN(parsed) || parsed <= 0) return;
    setIsSavingFund(true);
    await onUpdateTotalFund(parsed);
    setIsSavingFund(false);
    setIsEditingFund(false);
  };

  const handleFundKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') saveFund();
    if (e.key === 'Escape') cancelEditFund();
  };

  const getCohortStats = (cohortNum: CohortNumber) => {
    const cohortBeneficiaries = beneficiaries.filter((b) => b.cohort === cohortNum);
    const count = cohortBeneficiaries.length;
    const ids = new Set(cohortBeneficiaries.map((b) => b.id));
    const cohortLoans = loans.filter((l) => ids.has(l.beneficiaryId));
    let totalDisbursed = 0;
    let totalPaid = 0;
    cohortLoans.forEach((l) => {
      totalDisbursed += l.amount;
      l.repayments.forEach((r) => { totalPaid += r.amountPaid; });
    });
    return {
      count,
      loansCount: cohortLoans.length,
      totalDisbursed,
      totalPaid,
      repaymentRate: totalDisbursed > 0 ? Math.round((totalPaid / totalDisbursed) * 100) : 0,
    };
  };

  const overdueItems = loans.flatMap((l) => {
    const b = beneficiaries.find((ben) => ben.id === l.beneficiaryId);
    return l.repayments
      .filter((r) => r.status === 'Overdue')
      .map((r) => ({ loan: l, repayment: r, beneficiaryName: b?.name || 'Unknown', beneficiaryPhone: b?.phone || '' }));
  });

  const utilizationPct = summary.totalFund > 0
    ? Math.round((summary.activeCapitalOutstanding / summary.totalFund) * 100)
    : 0;

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* Rotary Welcome Hero Banner */}
      <div className="bg-[#00246B] text-white rounded-2xl p-6 md:p-8 shadow-md relative overflow-hidden">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6 relative z-10">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <span className="bg-amber-500 text-slate-950 text-[10px] font-extrabold px-3 py-1 rounded uppercase tracking-widest">
                Service Above Self
              </span>
              <span className="text-blue-200 text-xs font-medium">Rotary Club of Lekki Phase 1</span>
            </div>
            <h2 className="text-2xl md:text-3xl font-black tracking-tight text-white">
              Microcredit Revolving Operations
            </h2>
            <p className="text-blue-100 text-sm mt-1 max-w-xl">
              Managing ₦2,000,000 fund capital across 4 staggered cohorts with 0% interest & 14-day grace period.
            </p>
          </div>

          <div className="flex flex-wrap gap-2.5 w-full md:w-auto">
            <button
              onClick={onOpenRegisterModal}
              className="flex items-center gap-2 px-4 py-2.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs rounded-xl transition-all shadow-md cursor-pointer min-h-[44px]"
            >
              <Plus className="w-4 h-4" />
              Register Beneficiary
            </button>
            <button
              onClick={() => onOpenDisburseModal()}
              disabled={summary.availableCashPool < 100000}
              className="flex items-center gap-2 px-4 py-2.5 bg-emerald-600 hover:bg-emerald-500 disabled:bg-blue-900 disabled:text-blue-300 text-white font-bold text-xs rounded-xl transition-all shadow-md cursor-pointer min-h-[44px]"
            >
              <Zap className="w-4 h-4 text-amber-300" />
              Disburse ₦100k Loan
            </button>
            <button
              onClick={onExportSummaryCSV}
              className="flex items-center gap-2 px-4 py-2.5 bg-blue-900/80 hover:bg-blue-800 text-white border border-blue-700 font-bold text-xs rounded-xl transition-all cursor-pointer min-h-[44px]"
            >
              <FileSpreadsheet className="w-4 h-4 text-amber-400" />
              Export CSV
            </button>
          </div>
        </div>

        {/* Capital Deployment Bar */}
        <div className="mt-6 pt-4 border-t border-blue-800/80">
          <div className="flex items-center justify-between text-xs text-blue-200 mb-1.5 font-medium">
            <span>Capital Deployment Progress</span>
            <span className="font-bold text-white">{utilizationPct}% Active in Field</span>
          </div>
          <div className="w-full bg-blue-950/80 rounded-full h-2.5 overflow-hidden">
            <div
              className="h-full bg-amber-500 rounded-full transition-all duration-700"
              style={{ width: `${utilizationPct}%` }}
            />
          </div>
        </div>
      </div>

      {/* Overdue Alert Banner if any */}
      {overdueItems.length > 0 && (
        <div className="bg-rose-50 border border-rose-200 rounded-2xl p-4 shadow-sm">
          <div className="flex items-start gap-3">
            <div className="p-2 bg-rose-100 text-rose-600 rounded-xl shrink-0">
              <ShieldAlert className="w-5 h-5" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between gap-2">
                <h4 className="font-bold text-rose-900 text-sm">
                  {overdueItems.length} Overdue Installment(s) Flagged
                </h4>
                <button
                  onClick={() => onNavigateTab('repayments')}
                  className="text-xs font-bold text-rose-700 hover:text-rose-900 flex items-center gap-1 shrink-0 cursor-pointer"
                >
                  View Repayment Ledger <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
              <p className="text-xs text-rose-700 mt-0.5">Please contact beneficiaries and guarantors immediately.</p>
              <div className="mt-3 grid grid-cols-1 sm:grid-cols-3 gap-2">
                {overdueItems.slice(0, 3).map((item, idx) => (
                  <div key={idx} className="bg-white p-2.5 rounded-xl border border-rose-200 text-xs flex justify-between items-center">
                    <div>
                      <span className="font-bold text-slate-900 block">{item.beneficiaryName}</span>
                      <span className="text-slate-500 text-[11px]">Due: {item.repayment.dueDate}</span>
                    </div>
                    <span className="font-bold text-rose-600">{formatNGN(item.repayment.amountDue - item.repayment.amountPaid)}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Financial Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Revolving Capital — Editable only by Superadmin */}
        <div className="bg-white p-5 rounded-2xl border-l-4 border-l-[#00246B] border border-slate-200 shadow-sm hover:shadow-md transition-all">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Total Fund Capital</span>
            <div className="flex items-center gap-1">
              {isSuperAdmin && !isEditingFund && (
                <button
                  onClick={startEditFund}
                  title="Edit Total Fund Capital"
                  className="p-1.5 bg-blue-50 hover:bg-blue-100 text-[#00246B] rounded-lg transition-colors cursor-pointer"
                >
                  <Pencil className="w-3.5 h-3.5" />
                </button>
              )}
              <div className="p-2 bg-blue-50 text-[#00246B] rounded-xl"><Wallet className="w-5 h-5" /></div>
            </div>
          </div>

          {isEditingFund ? (
            <div className="space-y-2">
              <input
                type="number"
                value={fundInput}
                onChange={(e) => setFundInput(e.target.value)}
                onKeyDown={handleFundKeyDown}
                autoFocus
                placeholder="e.g. 2000000"
                className="w-full bg-slate-50 border border-blue-400 rounded-xl px-3 py-2 text-sm font-bold text-slate-900 focus:ring-2 focus:ring-blue-600 outline-none"
              />
              <div className="flex gap-1.5">
                <button
                  onClick={saveFund}
                  disabled={isSavingFund}
                  className="flex-1 flex items-center justify-center gap-1 py-1.5 bg-[#00246B] hover:bg-blue-900 text-white text-xs font-bold rounded-lg cursor-pointer disabled:opacity-60"
                >
                  <Check className="w-3.5 h-3.5" />
                  {isSavingFund ? 'Saving...' : 'Save'}
                </button>
                <button
                  onClick={cancelEditFund}
                  className="flex-1 flex items-center justify-center gap-1 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-lg cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                  Cancel
                </button>
              </div>
            </div>
          ) : (
            <>
              <div className="text-2xl font-black text-slate-900">{formatNGN(summary.totalFund)}</div>
              <div className="mt-2 text-xs text-slate-500 font-medium">
                Rotary Revolving Pool{isSuperAdmin && <> · <span className="text-blue-700 font-bold cursor-pointer hover:underline" onClick={startEditFund}>Edit</span></>}
              </div>
            </>
          )}
        </div>

        {/* Available Cash */}
        <div className="bg-white p-5 rounded-2xl border-l-4 border-l-emerald-600 border border-slate-200 shadow-sm hover:shadow-md transition-all">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold text-emerald-800 uppercase tracking-wider">Available Cash Pool</span>
            <div className="p-2 bg-emerald-50 text-emerald-600 rounded-xl"><ArrowDownLeft className="w-5 h-5" /></div>
          </div>
          <div className="text-2xl font-black text-emerald-700">{formatNGN(summary.availableCashPool)}</div>
          <div className="mt-2 text-xs text-emerald-600 font-bold">
            {Math.floor(summary.availableCashPool / 100000)} Loans Ready to Disburse
          </div>
        </div>

        {/* Active Capital */}
        <div className="bg-white p-5 rounded-2xl border-l-4 border-l-amber-500 border border-slate-200 shadow-sm hover:shadow-md transition-all">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold text-amber-900 uppercase tracking-wider">Active Capital Deployed</span>
            <div className="p-2 bg-amber-50 text-amber-600 rounded-xl"><Banknote className="w-5 h-5" /></div>
          </div>
          <div className="text-2xl font-black text-slate-900">{formatNGN(summary.activeCapitalOutstanding)}</div>
          <div className="mt-2 text-xs text-amber-700 font-bold">{summary.activeLoansCount} Active Loans in Field</div>
        </div>

        {/* Total Recovered */}
        <div className="bg-white p-5 rounded-2xl border-l-4 border-l-purple-600 border border-slate-200 shadow-sm hover:shadow-md transition-all">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold text-purple-900 uppercase tracking-wider">Total Capital Recovered</span>
            <div className="p-2 bg-purple-50 text-purple-600 rounded-xl"><TrendingUp className="w-5 h-5" /></div>
          </div>
          <div className="text-2xl font-black text-purple-900">{formatNGN(summary.totalRecovered)}</div>
          <div className="mt-2 text-xs text-purple-700 font-bold">{summary.completedLoansCount} Loans Fully Settled</div>
        </div>
      </div>

      {/* Cohort Staggered Cards Grid */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 mb-4 pb-3 border-b border-slate-100">
          <div>
            <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Users className="w-5 h-5 text-[#00246B]" />
              Cohort Staggered Rollout Overview
            </h3>
            <p className="text-xs text-slate-500">4 cohorts · 5 beneficiaries per cohort · ₦500,000 capital block</p>
          </div>
          <button onClick={() => onNavigateTab('beneficiaries')} className="text-xs font-bold text-[#00246B] hover:underline flex items-center gap-1 cursor-pointer">
            Manage Cohorts <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {cohorts.map((cohortNum) => {
            const stats = getCohortStats(cohortNum);
            const isFull = stats.count >= 5;
            const progressPct = Math.round((stats.count / 5) * 100);

            return (
              <div key={cohortNum} className="bg-slate-50 rounded-2xl p-4 border border-slate-200 hover:border-blue-300 transition-all">
                <div className="flex items-center justify-between mb-2">
                  <span className="font-extrabold text-sm text-slate-900">Cohort {cohortNum}</span>
                  <span className={`text-[11px] font-bold px-2 py-0.5 rounded-md ${isFull ? 'bg-amber-100 text-amber-900 border border-amber-200' : 'bg-emerald-100 text-emerald-800 border border-emerald-200'}`}>
                    {stats.count}/5 {isFull ? 'Full' : 'Slots'}
                  </span>
                </div>
                <div className="w-full bg-slate-200 rounded-full h-1.5 mb-3 overflow-hidden">
                  <div className={`h-full rounded-full transition-all duration-500 ${isFull ? 'bg-amber-500' : 'bg-[#00246B]'}`} style={{ width: `${progressPct}%` }} />
                </div>
                <div className="space-y-1 text-xs text-slate-600">
                  <div className="flex justify-between">
                    <span>Disbursed:</span>
                    <span className="font-bold text-slate-900">{formatNGN(stats.totalDisbursed)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Recovered:</span>
                    <span className="font-bold text-emerald-700">{formatNGN(stats.totalPaid)}</span>
                  </div>
                </div>
                <div className="pt-2 mt-2 border-t border-slate-200 flex items-center justify-between text-xs font-bold">
                  <span className="text-slate-500 font-medium">Repayment Rate:</span>
                  <span className="text-slate-900">{stats.repaymentRate}%</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Portfolio Table & Activity Stream */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
          <div className="flex items-center justify-between mb-4 pb-3 border-b border-slate-100">
            <div>
              <h3 className="text-base font-bold text-slate-900">Beneficiary Portfolio Overview</h3>
              <p className="text-xs text-slate-500">Quick list of registered beneficiaries and loan statuses</p>
            </div>
            <button onClick={() => onNavigateTab('beneficiaries')} className="text-xs font-bold text-[#00246B] hover:underline flex items-center gap-1 cursor-pointer">
              View All <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          {/* Mobile Grid Cards View (Replaces horizontal overflowing table on small screens) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 md:hidden">
            {beneficiaries.slice(0, 2).map((b) => {
              const loan = loans.find((l) => l.beneficiaryId === b.id);
              const totalPaid = loan ? loan.repayments.reduce((s, r) => s + r.amountPaid, 0) : 0;
              return (
                <div key={b.id} className="bg-slate-50 rounded-2xl border border-slate-200 p-4 space-y-3 shadow-xs">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h4 className="font-extrabold text-slate-900 text-sm">{b.name}</h4>
                      <p className="text-xs text-slate-500">{b.businessType}</p>
                    </div>
                    <span className="bg-amber-100 text-amber-900 font-extrabold text-[10px] px-2 py-0.5 rounded border border-amber-200 shrink-0">
                      Cohort {b.cohort}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-xs pt-1">
                    <div className="bg-white p-2 rounded-xl border border-slate-100">
                      <span className="text-slate-400 text-[10px] font-bold block uppercase">Disbursed</span>
                      <span className="font-bold text-slate-900">{loan ? formatNGN(loan.amount) : '—'}</span>
                    </div>
                    <div className="bg-white p-2 rounded-xl border border-slate-100">
                      <span className="text-slate-400 text-[10px] font-bold block uppercase">Recovered</span>
                      <span className="font-extrabold text-emerald-700">{loan ? formatNGN(totalPaid) : '—'}</span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-1">
                    {loan ? (
                      <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${loan.status === 'Active' ? 'bg-emerald-100 text-emerald-800 border-emerald-200' : loan.status === 'Completed' ? 'bg-blue-100 text-blue-800 border-blue-200' : 'bg-rose-100 text-rose-800 border-rose-200'}`}>
                        {loan.status}
                      </span>
                    ) : (
                      <span className="bg-amber-100 text-amber-800 px-2 py-0.5 rounded-full text-[10px] font-bold border border-amber-200">Pending</span>
                    )}

                    <button
                      onClick={() => onViewPortfolio(b.id)}
                      className="px-3 py-1.5 bg-[#00246B] hover:bg-blue-900 text-white font-bold text-xs rounded-xl shadow-xs cursor-pointer"
                    >
                      Portfolio
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Desktop Table View */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-50 text-slate-500 font-semibold border-b border-slate-200">
                <tr>
                  <th className="py-2.5 px-3">Beneficiary</th>
                  <th className="py-2.5 px-3">Cohort</th>
                  <th className="py-2.5 px-3">Disbursed</th>
                  <th className="py-2.5 px-3">Recovered</th>
                  <th className="py-2.5 px-3">Status</th>
                  <th className="py-2.5 px-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {beneficiaries.slice(0, 2).map((b) => {
                  const loan = loans.find((l) => l.beneficiaryId === b.id);
                  const totalPaid = loan ? loan.repayments.reduce((s, r) => s + r.amountPaid, 0) : 0;
                  return (
                    <tr key={b.id} className="hover:bg-slate-50 transition-colors">
                      <td className="py-3 px-3">
                        <span className="font-bold text-slate-900 block">{b.name}</span>
                        <span className="text-slate-500 text-[11px]">{b.businessType}</span>
                      </td>
                      <td className="py-3 px-3">
                        <span className="bg-slate-100 text-slate-800 font-bold px-2 py-0.5 rounded text-[11px]">Cohort {b.cohort}</span>
                      </td>
                      <td className="py-3 px-3 font-semibold text-slate-800">{loan ? formatNGN(loan.amount) : '—'}</td>
                      <td className="py-3 px-3 font-bold text-emerald-700">{loan ? formatNGN(totalPaid) : '—'}</td>
                      <td className="py-3 px-3">
                        {loan ? (
                          <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${loan.status === 'Active' ? 'bg-emerald-100 text-emerald-800 border-emerald-200' : loan.status === 'Completed' ? 'bg-blue-100 text-blue-800 border-blue-200' : 'bg-rose-100 text-rose-800 border-rose-200'}`}>
                            {loan.status}
                          </span>
                        ) : (
                          <span className="bg-amber-100 text-amber-800 px-2 py-0.5 rounded-full text-[11px] font-bold border border-amber-200">Pending</span>
                        )}
                      </td>
                      <td className="py-3 px-3 text-right">
                        <button onClick={() => onViewPortfolio(b.id)} className="px-3 py-1 bg-[#00246B] hover:bg-blue-900 text-white font-bold rounded-lg text-[11px] cursor-pointer">
                          Portfolio
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Activity Trail */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm flex flex-col">
          <h3 className="text-base font-bold text-slate-900 flex items-center gap-2 mb-1">
            <Activity className="w-4.5 h-4.5 text-[#00246B]" />
            Audit Log Stream
          </h3>
          <p className="text-xs text-slate-500 mb-4">Real-time ledger events</p>

          <div className="space-y-3 overflow-y-auto flex-1 max-h-80">
            {logs.slice(0, 10).map((log) => (
              <div key={log.id} className="p-3 bg-slate-50 rounded-xl border border-slate-100 text-xs">
                <div className="flex justify-between items-start gap-2 mb-1">
                  <span className={`font-bold text-[10px] uppercase px-2 py-0.5 rounded border ${LOG_TYPE_STYLES[log.type] || 'bg-slate-100 text-slate-700'}`}>
                    {log.type}
                  </span>
                  <span className="text-[10px] text-slate-400">{new Date(log.timestamp).toLocaleDateString()}</span>
                </div>
                <p className="text-slate-800 font-medium leading-relaxed">{log.description}</p>
                {log.amount && (
                  <span className="font-bold text-slate-900 mt-1 block">{formatNGN(log.amount)}</span>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
