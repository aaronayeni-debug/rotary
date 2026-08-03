import React from 'react';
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
} from 'lucide-react';

interface DashboardProps {
  summary: FundSummary;
  beneficiaries: Beneficiary[];
  loans: Loan[];
  logs: ActivityLog[];
  onNavigateTab: (tab: 'dashboard' | 'beneficiaries' | 'loans' | 'repayments' | 'portfolio' | 'docs') => void;
  onOpenRegisterModal: () => void;
  onOpenDisburseModal: (beneficiaryId?: string) => void;
  onExportSummaryCSV: () => void;
  onViewPortfolio: (beneficiaryId: string) => void;
}

const LOG_TYPE_STYLES: Record<string, string> = {
  DISBURSEMENT: 'bg-amber-100 text-amber-800 border-amber-200',
  REPAYMENT:    'bg-emerald-100 text-emerald-800 border-emerald-200',
  COMPLETED:    'bg-blue-100 text-blue-800 border-blue-200',
  OVERDUE:      'bg-rose-100 text-rose-800 border-rose-200',
  REGISTRATION: 'bg-purple-100 text-purple-800 border-purple-200',
};

const LOG_DOT_STYLES: Record<string, string> = {
  DISBURSEMENT: 'bg-amber-500',
  REPAYMENT:    'bg-emerald-500',
  COMPLETED:    'bg-blue-500',
  OVERDUE:      'bg-rose-500',
  REGISTRATION: 'bg-purple-500',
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
}) => {
  const cohorts: CohortNumber[] = [1, 2, 3, 4];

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

  // Fund utilization percentage
  const utilizationPct = summary.totalFund > 0
    ? Math.round((summary.activeCapitalOutstanding / summary.totalFund) * 100)
    : 0;

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* Hero Banner */}
      <div className="relative rounded-2xl overflow-hidden" style={{ background: 'linear-gradient(135deg, #0a1628 0%, #1e3a5f 50%, #1a3258 100%)' }}>
        <div className="absolute inset-0 opacity-10">
          <div className="absolute top-0 right-0 w-96 h-96 bg-amber-400 rounded-full blur-3xl translate-x-32 -translate-y-32" />
          <div className="absolute bottom-0 left-0 w-64 h-64 bg-blue-400 rounded-full blur-3xl -translate-x-16 translate-y-16" />
        </div>
        <div className="relative z-10 p-6 md:p-8">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
            <div>
              <div className="flex items-center gap-2 mb-2">
                <span className="bg-amber-500/20 border border-amber-500/30 text-amber-400 text-[10px] font-bold px-3 py-1 rounded-full uppercase tracking-wider">
                  Social Microcredit Engine
                </span>
                <span className="text-slate-400 text-xs hidden sm:inline">Rotary Club of Lekki Golden</span>
              </div>
              <h2 className="text-2xl md:text-3xl font-black text-white tracking-tight">
                Revolving Fund Portal
              </h2>
              <p className="text-slate-400 text-sm mt-1 max-w-xl">
                ₦2,000,000 capital across 4 cohorts · 0% interest · 14-day grace · 6-month EMI
              </p>
            </div>

            <div className="flex flex-wrap gap-2 w-full md:w-auto">
              <button
                onClick={onOpenRegisterModal}
                className="flex items-center gap-2 px-4 py-2.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-sm rounded-xl transition-all shadow-lg shadow-amber-500/25 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                Register Beneficiary
              </button>
              <button
                onClick={() => onOpenDisburseModal()}
                disabled={summary.availableCashPool < 100000}
                className="flex items-center gap-2 px-4 py-2.5 bg-emerald-500 hover:bg-emerald-400 disabled:bg-slate-600 disabled:text-slate-400 text-white font-bold text-sm rounded-xl transition-all shadow-lg shadow-emerald-500/20 cursor-pointer"
              >
                <Zap className="w-4 h-4" />
                Disburse Loan
              </button>
              <button
                onClick={onExportSummaryCSV}
                className="flex items-center gap-2 px-4 py-2.5 bg-white/10 hover:bg-white/20 text-white border border-white/20 font-semibold text-sm rounded-xl transition-all cursor-pointer"
              >
                <FileSpreadsheet className="w-4 h-4 text-emerald-400" />
                Export CSV
              </button>
            </div>
          </div>

          {/* Utilization bar */}
          <div className="mt-6">
            <div className="flex items-center justify-between text-xs text-slate-400 mb-1.5">
              <span>Fund Utilization</span>
              <span className="font-bold text-white">{utilizationPct}% Deployed</span>
            </div>
            <div className="w-full bg-white/10 rounded-full h-2 overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-amber-500 to-amber-400 rounded-full transition-all duration-1000"
                style={{ width: `${utilizationPct}%` }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Overdue Alert */}
      {overdueItems.length > 0 && (
        <div className="bg-rose-50 border border-rose-200 rounded-2xl p-4 shadow-sm animate-pulse-ring">
          <div className="flex items-start gap-3">
            <div className="p-2 bg-rose-100 rounded-xl shrink-0">
              <ShieldAlert className="w-5 h-5 text-rose-600" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between gap-2">
                <h4 className="font-bold text-rose-900">{overdueItems.length} Overdue Installment{overdueItems.length > 1 ? 's' : ''} Detected</h4>
                <button
                  onClick={() => onNavigateTab('repayments')}
                  className="text-xs font-bold text-rose-700 hover:text-rose-900 flex items-center gap-1 shrink-0 cursor-pointer"
                >
                  View Ledger <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
              <p className="text-xs text-rose-600 mt-0.5">Follow up with beneficiaries and their guarantors immediately.</p>
              <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                {overdueItems.slice(0, 3).map((item, idx) => (
                  <div key={idx} className="bg-white rounded-xl border border-rose-200 p-2.5 flex justify-between items-center text-xs">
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

      {/* Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Fund */}
        <div className="stat-card-fund rounded-2xl p-5 text-white shadow-lg">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold text-blue-300 uppercase tracking-wider">Total Fund Capital</span>
            <div className="p-2 bg-white/10 rounded-xl"><Wallet className="w-4 h-4 text-blue-300" /></div>
          </div>
          <div className="text-2xl font-black tracking-tight">{formatNGN(summary.totalFund)}</div>
          <div className="mt-2 text-xs text-blue-300 font-medium">Rotary Capital Base · 100% Allocated</div>
        </div>

        {/* Available Cash */}
        <div className="stat-card-cash rounded-2xl p-5 text-white shadow-lg">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold text-emerald-300 uppercase tracking-wider">Available Cash Pool</span>
            <div className="p-2 bg-white/10 rounded-xl"><ArrowDownLeft className="w-4 h-4 text-emerald-300" /></div>
          </div>
          <div className="text-2xl font-black tracking-tight">{formatNGN(summary.availableCashPool)}</div>
          <div className="mt-2 text-xs text-emerald-300 font-medium">
            {Math.floor(summary.availableCashPool / 100000)} loan{Math.floor(summary.availableCashPool / 100000) !== 1 ? 's' : ''} available to disburse
          </div>
        </div>

        {/* Active Capital */}
        <div className="stat-card-capital rounded-2xl p-5 text-white shadow-lg">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold text-amber-300 uppercase tracking-wider">Capital Deployed</span>
            <div className="p-2 bg-white/10 rounded-xl"><Banknote className="w-4 h-4 text-amber-300" /></div>
          </div>
          <div className="text-2xl font-black tracking-tight">{formatNGN(summary.activeCapitalOutstanding)}</div>
          <div className="mt-2 text-xs text-amber-300 font-medium">{summary.activeLoansCount} active loan{summary.activeLoansCount !== 1 ? 's' : ''} · In field</div>
        </div>

        {/* Total Recovered */}
        <div className="stat-card-recovery rounded-2xl p-5 text-white shadow-lg">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold text-purple-300 uppercase tracking-wider">Total Recovered</span>
            <div className="p-2 bg-white/10 rounded-xl"><TrendingUp className="w-4 h-4 text-purple-300" /></div>
          </div>
          <div className="text-2xl font-black tracking-tight">{formatNGN(summary.totalRecovered)}</div>
          <div className="mt-2 text-xs text-purple-300 font-medium">{summary.completedLoansCount} loan{summary.completedLoansCount !== 1 ? 's' : ''} completed · Revolving back</div>
        </div>
      </div>

      {/* Cohort Cards */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 mb-5">
          <div>
            <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Users className="w-5 h-5 text-amber-500" />
              Cohort Staggered Rollout
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">4 cohorts · Max 5 beneficiaries · ₦500,000 per cohort · 1-month stagger</p>
          </div>
          <button onClick={() => onNavigateTab('beneficiaries')} className="text-xs font-semibold text-amber-600 hover:text-amber-700 flex items-center gap-1 cursor-pointer">
            Manage <ChevronRight className="w-4 h-4" />
          </button>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {cohorts.map((cohortNum) => {
            const stats = getCohortStats(cohortNum);
            const isFull = stats.count >= 5;
            const progressPct = Math.round((stats.count / 5) * 100);
            return (
              <div key={cohortNum} className="bg-slate-50 rounded-xl p-4 border border-slate-200 hover:border-amber-300 hover:shadow-sm transition-all">
                <div className="flex items-center justify-between mb-3">
                  <span className="font-bold text-sm text-slate-900">Cohort {cohortNum}</span>
                  <span className={`text-[11px] font-bold px-2 py-0.5 rounded-full border ${isFull ? 'bg-amber-100 text-amber-800 border-amber-200' : 'bg-emerald-100 text-emerald-800 border-emerald-200'}`}>
                    {stats.count}/5 {isFull ? '· Full' : '· Open'}
                  </span>
                </div>
                <div className="w-full bg-slate-200 rounded-full h-1.5 mb-3 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-700 ${isFull ? 'bg-amber-500' : 'bg-emerald-500'}`}
                    style={{ width: `${progressPct}%` }}
                  />
                </div>
                <div className="space-y-1 text-xs text-slate-600">
                  <div className="flex justify-between">
                    <span>Disbursed:</span>
                    <span className="font-semibold text-slate-800">{formatNGN(stats.totalDisbursed)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Recovered:</span>
                    <span className="font-semibold text-emerald-600">{formatNGN(stats.totalPaid)}</span>
                  </div>
                </div>
                <div className="pt-2 mt-2 border-t border-slate-200 flex items-center justify-between text-xs">
                  <span className="text-slate-500">Repayment Rate:</span>
                  <span className={`font-bold ${stats.repaymentRate >= 80 ? 'text-emerald-600' : stats.repaymentRate >= 50 ? 'text-amber-600' : 'text-rose-600'}`}>
                    {stats.repaymentRate}%
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Bottom grid: Portfolio table + Activity log */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Portfolio Table */}
        <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
          <div className="flex items-center justify-between mb-4 pb-3 border-b border-slate-100">
            <div>
              <h3 className="text-base font-bold text-slate-900">Active Beneficiary Portfolio</h3>
              <p className="text-xs text-slate-500">Recent loans and repayment statuses</p>
            </div>
            <button onClick={() => onNavigateTab('loans')} className="text-xs font-semibold text-amber-600 hover:text-amber-700 flex items-center gap-1 cursor-pointer">
              View All <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          {/* Mobile cards */}
          <div className="block sm:hidden space-y-3">
            {beneficiaries.slice(0, 5).map((b) => {
              const loan = loans.find((l) => l.beneficiaryId === b.id);
              const totalPaid = loan ? loan.repayments.reduce((s, r) => s + r.amountPaid, 0) : 0;
              return (
                <div key={b.id} className="bg-slate-50 rounded-xl border border-slate-200 p-3.5 space-y-2">
                  <div className="flex justify-between items-start">
                    <div>
                      <span className="font-bold text-slate-900 text-sm block">{b.name}</span>
                      <span className="text-xs text-slate-500">{b.businessType}</span>
                    </div>
                    <span className="bg-slate-200 text-slate-700 text-[10px] font-bold px-2 py-0.5 rounded-full">Cohort {b.cohort}</span>
                  </div>
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-500">Recovered: <span className="font-bold text-emerald-600">{loan ? formatNGN(totalPaid) : '—'}</span></span>
                    {loan ? (
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${loan.status === 'Active' ? 'bg-emerald-100 text-emerald-800 border-emerald-200' : loan.status === 'Completed' ? 'bg-blue-100 text-blue-800 border-blue-200' : 'bg-rose-100 text-rose-800 border-rose-200'}`}>
                        {loan.status}
                      </span>
                    ) : (
                      <span className="bg-amber-100 text-amber-800 px-2 py-0.5 rounded-full text-[10px] font-bold border border-amber-200">Pending</span>
                    )}
                  </div>
                  <button onClick={() => onViewPortfolio(b.id)} className="w-full bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs py-2 rounded-xl transition-colors cursor-pointer">
                    View Portfolio
                  </button>
                </div>
              );
            })}
          </div>

          {/* Desktop table */}
          <div className="hidden sm:block overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="bg-slate-50 text-slate-500 font-semibold border-b border-slate-200">
                  <th className="py-2.5 px-3 text-left">Beneficiary</th>
                  <th className="py-2.5 px-3 text-left">Cohort</th>
                  <th className="py-2.5 px-3 text-left">Disbursed</th>
                  <th className="py-2.5 px-3 text-left">Recovered</th>
                  <th className="py-2.5 px-3 text-left">Status</th>
                  <th className="py-2.5 px-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {beneficiaries.slice(0, 6).map((b) => {
                  const loan = loans.find((l) => l.beneficiaryId === b.id);
                  const totalPaid = loan ? loan.repayments.reduce((s, r) => s + r.amountPaid, 0) : 0;
                  return (
                    <tr key={b.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3 px-3">
                        <span className="font-bold text-slate-900 block">{b.name}</span>
                        <span className="text-slate-500 text-[11px]">{b.businessType}</span>
                      </td>
                      <td className="py-3 px-3">
                        <span className="bg-slate-100 text-slate-700 font-medium px-2 py-0.5 rounded text-[11px]">Cohort {b.cohort}</span>
                      </td>
                      <td className="py-3 px-3 font-semibold text-slate-800">{loan ? formatNGN(loan.amount) : '—'}</td>
                      <td className="py-3 px-3 font-bold text-emerald-600">{loan ? formatNGN(totalPaid) : '—'}</td>
                      <td className="py-3 px-3">
                        {loan ? (
                          <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${loan.status === 'Active' ? 'bg-emerald-100 text-emerald-800 border-emerald-200 glow-green' : loan.status === 'Completed' ? 'bg-blue-100 text-blue-800 border-blue-200' : 'bg-rose-100 text-rose-800 border-rose-200'}`}>
                            {loan.status === 'Active' && <Clock className="w-3 h-3" />}
                            {loan.status === 'Completed' && <CheckCircle2 className="w-3 h-3" />}
                            {loan.status}
                          </span>
                        ) : (
                          <span className="bg-amber-100 text-amber-800 px-2 py-0.5 rounded-full text-[11px] font-bold border border-amber-200">Pending</span>
                        )}
                      </td>
                      <td className="py-3 px-3 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button onClick={() => onViewPortfolio(b.id)} className="px-2.5 py-1 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold rounded-lg text-[11px] cursor-pointer transition-colors">
                            Portfolio
                          </button>
                          {!loan && (
                            <button onClick={() => onOpenDisburseModal(b.id)} className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-lg text-[11px] cursor-pointer transition-colors">
                              Disburse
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

        {/* Activity Log */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm flex flex-col">
          <h3 className="text-base font-bold text-slate-900 flex items-center gap-2 mb-1">
            <Activity className="w-4.5 h-4.5 text-amber-500" />
            Activity Log
          </h3>
          <p className="text-xs text-slate-500 mb-4">Real-time ledger events</p>

          <div className="space-y-3 overflow-y-auto flex-1 pr-1">
            {logs.slice(0, 15).map((log) => (
              <div key={log.id} className="flex items-start gap-3">
                <div className={`w-2 h-2 rounded-full mt-1.5 shrink-0 ${LOG_DOT_STYLES[log.type] || 'bg-slate-400'}`} />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2 mb-0.5">
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded border ${LOG_TYPE_STYLES[log.type] || 'bg-slate-100 text-slate-700 border-slate-200'}`}>
                      {log.type}
                    </span>
                    <span className="text-[10px] text-slate-400 shrink-0">{new Date(log.timestamp).toLocaleDateString('en-NG', { day: '2-digit', month: 'short' })}</span>
                  </div>
                  <p className="text-xs text-slate-700 leading-relaxed">{log.description}</p>
                  {log.amount && (
                    <span className="text-xs font-bold text-slate-900 mt-0.5 block">{formatNGN(log.amount)}</span>
                  )}
                </div>
              </div>
            ))}
            {logs.length === 0 && (
              <p className="text-xs text-slate-400 text-center py-8">No activity recorded yet.</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
