import React, { useState, useEffect } from 'react';
import {
  LayoutDashboard,
  Users,
  Banknote,
  Receipt,
  BookOpen,
  Settings,
  RotateCcw,
  Menu,
  X,
  ShieldAlert,
  Coins,
  TrendingUp,
  ShieldCheck,
} from 'lucide-react';
import { FundSummary, SystemSettings } from '../types/microcredit';
import { formatNGN } from '../utils/calculator';

type TabKey = 'dashboard' | 'beneficiaries' | 'loans' | 'repayments' | 'docs' | 'portfolio' | 'admin';

interface SidebarProps {
  settings: SystemSettings;
  activeTab: TabKey;
  setActiveTab: (tab: TabKey) => void;
  summary: FundSummary;
  onOpenSettings: () => void;
  onResetData: () => void;
  isSuperAdmin: boolean;
}

const NAV_ITEMS: { key: TabKey; label: string; icon: React.ReactNode; danger?: boolean }[] = [
  { key: 'dashboard',     label: 'Dashboard',          icon: <LayoutDashboard className="w-4.5 h-4.5" /> },
  { key: 'beneficiaries', label: 'Beneficiaries',      icon: <Users className="w-4.5 h-4.5" /> },
  { key: 'loans',         label: 'Loan Portfolio',     icon: <Banknote className="w-4.5 h-4.5" /> },
  { key: 'repayments',    label: 'Repayment Ledger',   icon: <Receipt className="w-4.5 h-4.5" /> },
  { key: 'docs',          label: 'Documentation',      icon: <BookOpen className="w-4.5 h-4.5" /> },
  { key: 'admin',         label: 'Admin Console',      icon: <ShieldCheck className="w-4.5 h-4.5" />, danger: true },
];

export const Sidebar: React.FC<SidebarProps> = ({
  settings,
  activeTab,
  setActiveTab,
  summary,
  onOpenSettings,
  onResetData,
  isSuperAdmin,
}) => {
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    if (mobileOpen) {
      document.body.style.overflow = 'hidden';
      return () => { document.body.style.overflow = ''; };
    }
  }, [mobileOpen]);

  const handleNav = (tab: TabKey) => {
    setActiveTab(tab);
    setMobileOpen(false);
  };

  const SidebarContent = () => (
    <div className="flex flex-col h-full">
      {/* Logo area */}
      <div className="px-5 pt-6 pb-5 border-b border-white/10">
        <div className="flex items-center gap-3">
          <img
            src="/rotarylekki.png"
            alt="Rotary Club of Lekki Golden"
            className="w-32 h-auto object-contain"
            style={{ filter: 'brightness(0) invert(1)' }}
          />
        </div>
        <p className="text-[10px] text-slate-400 mt-2 font-medium uppercase tracking-widest">
          Microcredit Revolving Fund Portal
        </p>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        {NAV_ITEMS.filter(({ key }) => key !== 'admin' || isSuperAdmin).map(({ key, label, icon, danger }) => {
          const isActive = activeTab === key || (key === 'beneficiaries' && activeTab === 'portfolio');
          return (
            <button
              key={key}
              onClick={() => handleNav(key)}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all duration-200 cursor-pointer text-left ${
                isActive
                  ? danger
                    ? 'bg-rose-500 text-white shadow-lg shadow-rose-500/20 font-bold'
                    : 'bg-amber-500 text-slate-950 shadow-lg shadow-amber-500/20 font-bold'
                  : danger
                  ? 'text-rose-400 hover:text-rose-200 hover:bg-rose-500/15'
                  : 'text-slate-300 hover:text-white hover:bg-white/8'
              }`}
            >
              <span className={isActive ? (danger ? 'text-white' : 'text-slate-950') : (danger ? 'text-rose-400' : 'text-slate-400')}>{icon}</span>
              {label}
            </button>
          );
        })}
      </nav>

      {/* Fund metrics summary */}
      <div className="px-3 pb-4 space-y-2">
        <p className="text-[10px] text-slate-500 uppercase tracking-widest font-semibold px-1 mb-1">Live Fund Metrics</p>

        <div className="bg-emerald-500/10 border border-emerald-500/20 rounded-xl px-3.5 py-2.5 flex items-center gap-3">
          <Coins className="w-4 h-4 text-emerald-400 shrink-0" />
          <div>
            <p className="text-[10px] text-emerald-400 uppercase font-bold tracking-wider">Available Cash</p>
            <p className="text-sm font-black text-emerald-300">{formatNGN(summary.availableCashPool)}</p>
          </div>
        </div>

        <div className="bg-amber-500/10 border border-amber-500/20 rounded-xl px-3.5 py-2.5 flex items-center gap-3">
          <Banknote className="w-4 h-4 text-amber-400 shrink-0" />
          <div>
            <p className="text-[10px] text-amber-400 uppercase font-bold tracking-wider">Active Capital</p>
            <p className="text-sm font-black text-amber-300">{formatNGN(summary.activeCapitalOutstanding)}</p>
          </div>
        </div>

        <div className="bg-purple-500/10 border border-purple-500/20 rounded-xl px-3.5 py-2.5 flex items-center gap-3">
          <TrendingUp className="w-4 h-4 text-purple-400 shrink-0" />
          <div>
            <p className="text-[10px] text-purple-400 uppercase font-bold tracking-wider">Recovered</p>
            <p className="text-sm font-black text-purple-300">{formatNGN(summary.totalRecovered)}</p>
          </div>
        </div>

        {summary.overdueInstallmentsCount > 0 && (
          <div className="bg-rose-500/10 border border-rose-500/20 rounded-xl px-3.5 py-2.5 flex items-center gap-3 animate-pulse">
            <ShieldAlert className="w-4 h-4 text-rose-400 shrink-0" />
            <div>
              <p className="text-[10px] text-rose-400 uppercase font-bold tracking-wider">Overdue</p>
              <p className="text-sm font-black text-rose-300">{summary.overdueInstallmentsCount} installment{summary.overdueInstallmentsCount > 1 ? 's' : ''}</p>
            </div>
          </div>
        )}
      </div>

      {/* Bottom Actions */}
      <div className="px-3 pb-5 pt-3 border-t border-white/10 flex items-center gap-2">
        <button
          onClick={onOpenSettings}
          className="flex-1 flex items-center justify-center gap-2 px-3 py-2 rounded-xl text-slate-400 hover:text-white hover:bg-white/8 transition-all text-xs font-medium cursor-pointer"
          title="System Settings"
        >
          <Settings className="w-4 h-4" />
          <span className="hidden lg:inline">Settings</span>
        </button>
        <button
          onClick={onResetData}
          className="flex-1 flex items-center justify-center gap-2 px-3 py-2 rounded-xl text-slate-400 hover:text-amber-400 hover:bg-white/8 transition-all text-xs font-medium cursor-pointer"
          title="Reset to Seed Data"
        >
          <RotateCcw className="w-4 h-4" />
          <span className="hidden lg:inline">Reset Data</span>
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Mobile hamburger trigger - rendered in TopBar, this is the overlay */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          {/* Backdrop */}
          <div
            className="fixed inset-0 bg-slate-900/70 backdrop-blur-sm"
            onClick={() => setMobileOpen(false)}
          />
          {/* Slide-in sidebar */}
          <div className="relative w-72 sidebar-bg flex flex-col h-full shadow-2xl animate-slideInLeft">
            <button
              onClick={() => setMobileOpen(false)}
              className="absolute top-4 right-4 p-1.5 text-slate-400 hover:text-white rounded-lg transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
            <SidebarContent />
          </div>
        </div>
      )}

      {/* Desktop sidebar */}
      <aside className="hidden lg:flex flex-col w-64 sidebar-bg h-screen sticky top-0 shrink-0 overflow-hidden">
        <SidebarContent />
      </aside>

      {/* Mobile hamburger button (portal into TopBar via prop) */}
      <button
        id="sidebar-mobile-toggle"
        onClick={() => setMobileOpen(true)}
        className="lg:hidden p-2 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-xl transition-all cursor-pointer"
        aria-label="Open navigation"
      >
        <Menu className="w-5 h-5" />
      </button>
    </>
  );
};
