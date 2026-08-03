import React, { useState } from 'react';
import { FundSummary, SystemSettings } from '../types/microcredit';
import { formatNGN } from '../utils/calculator';
import { RotaryLogo } from './RotaryLogo';
import {
  LayoutDashboard,
  Users,
  Banknote,
  Receipt,
  BookOpen,
  Settings,
  RotateCcw,
  ShieldAlert,
  Coins,
  Menu,
  X
} from 'lucide-react';

type TabKey = 'dashboard' | 'beneficiaries' | 'loans' | 'repayments' | 'docs' | 'portfolio' | 'admin';

interface HeaderProps {
  settings: SystemSettings;
  activeTab: TabKey;
  setActiveTab: (tab: TabKey) => void;
  summary: FundSummary;
  onOpenSettings: () => void;
  onResetData: () => void;
  onOpenRegisterModal?: () => void;
  onOpenDisburseModal?: () => void;
  isSuperAdmin: boolean;
}

export const Header: React.FC<HeaderProps> = ({
  settings,
  activeTab,
  setActiveTab,
  summary,
  onOpenSettings,
  onResetData,
  isSuperAdmin,
}) => {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const handleNavClick = (tab: TabKey) => {
    setActiveTab(tab);
    setIsMobileMenuOpen(false);
  };

  const navItems: { key: TabKey; label: string; icon: React.ReactNode; danger?: boolean }[] = [
    { key: 'dashboard', label: 'Dashboard', icon: <LayoutDashboard className="w-4 h-4" /> },
    { key: 'beneficiaries', label: 'Beneficiaries & Cohorts', icon: <Users className="w-4 h-4" /> },
    { key: 'loans', label: 'Loan Portfolio', icon: <Banknote className="w-4 h-4" /> },
    { key: 'repayments', label: 'Repayment Ledger', icon: <Receipt className="w-4 h-4" /> },
  ];

  if (isSuperAdmin) {
    navItems.push({
      key: 'admin',
      label: 'Admin Console',
      icon: <ShieldAlert className="w-4 h-4 text-rose-400" />,
      danger: true,
    });
  }


  return (
    <header className="bg-[#00246B] text-white shadow-md sticky top-0 z-40">
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between py-2.5 sm:py-3 border-b border-blue-800/60 gap-2">
          {/* Logo & Branding */}
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="bg-white p-1 rounded-xl shadow-xs shrink-0">
              <RotaryLogo className="h-8 sm:h-9 w-auto" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="text-[9px] sm:text-[10px] font-extrabold uppercase tracking-wider bg-amber-500 text-slate-950 px-1.5 py-0.5 rounded shrink-0">
                  Microcredit Fund
                </span>
                <span className="text-xs text-blue-200 hidden md:inline font-medium">
                  Rotary District 9110
                </span>
              </div>
              <h1 className="text-xs sm:text-sm md:text-base font-black tracking-tight text-white mt-0.5 truncate">
                {settings.organizationName}
              </h1>
            </div>
          </div>

          {/* Desktop Quick Metrics & Actions */}
          <div className="hidden lg:flex items-center gap-3 text-xs shrink-0">
            <div className="bg-blue-950/60 border border-blue-700/50 rounded-xl px-3 py-1.5 flex items-center gap-2.5">
              <Coins className="w-4 h-4 text-emerald-400 shrink-0" />
              <div>
                <span className="text-[10px] text-blue-200 uppercase font-semibold block">Available Cash</span>
                <span className="font-bold text-white text-xs">{formatNGN(summary.availableCashPool)}</span>
              </div>
            </div>

            <div className="bg-blue-950/60 border border-blue-700/50 rounded-xl px-3 py-1.5 flex items-center gap-2.5">
              <Banknote className="w-4 h-4 text-amber-400 shrink-0" />
              <div>
                <span className="text-[10px] text-blue-200 uppercase font-semibold block">Active Deployed</span>
                <span className="font-bold text-white text-xs">{formatNGN(summary.activeCapitalOutstanding)}</span>
              </div>
            </div>

            {summary.overdueInstallmentsCount > 0 && (
              <div className="bg-rose-500/20 border border-rose-500/40 rounded-xl px-3 py-1.5 flex items-center gap-2 text-rose-200">
                <ShieldAlert className="w-4 h-4 text-rose-400" />
                <div>
                  <span className="text-[10px] uppercase font-bold block">Overdue</span>
                  <span className="font-bold text-white text-xs">{summary.overdueInstallmentsCount} Due</span>
                </div>
              </div>
            )}

            {isSuperAdmin && (
              <div className="flex items-center gap-1 pl-2 border-l border-blue-800">
                <button
                  onClick={onOpenSettings}
                  className="p-2 text-blue-200 hover:text-white hover:bg-blue-800/60 rounded-xl transition-colors cursor-pointer"
                  title="System Settings"
                >
                  <Settings className="w-4 h-4" />
                </button>
                <button
                  onClick={onResetData}
                  className="p-2 text-blue-200 hover:text-amber-400 hover:bg-blue-800/60 rounded-xl transition-colors cursor-pointer"
                  title="Reset to Seed Data"
                >
                  <RotateCcw className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>

          {/* Mobile Actions & Menu Toggle */}
          <div className="flex items-center gap-1.5 lg:hidden shrink-0">
            {isSuperAdmin && (
              <button
                onClick={onOpenSettings}
                className="p-2 text-blue-200 hover:text-white hover:bg-blue-800/60 rounded-xl transition-colors"
                title="Settings"
              >
                <Settings className="w-4 h-4" />
              </button>
            )}
            <button
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              className="p-2 bg-amber-500 text-slate-950 rounded-xl font-bold hover:bg-amber-400 transition-colors"
              aria-label="Toggle navigation menu"
            >
              {isMobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Desktop Navigation Links */}
        <nav className="hidden lg:flex items-center space-x-1 py-2">
          {navItems.map((item) => {
            const isActive = activeTab === item.key || (item.key === 'beneficiaries' && activeTab === 'portfolio');
            return (
              <button
                key={item.key}
                onClick={() => handleNavClick(item.key)}
                className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  isActive
                    ? item.danger
                      ? 'bg-rose-600 text-white shadow-sm font-extrabold'
                      : 'bg-amber-500 text-slate-950 shadow-sm font-extrabold'
                    : item.danger
                    ? 'text-rose-400 hover:text-rose-300 hover:bg-rose-950/40'
                    : 'text-blue-100 hover:text-white hover:bg-blue-800/60'
                }`}
              >
                {item.icon}
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      {/* Mobile Navigation Drawer Dropdown */}
      {isMobileMenuOpen && (
        <div className="lg:hidden bg-[#001847] border-t border-blue-800 px-4 py-3 space-y-3 animate-fadeIn">
          {/* Quick Metrics Bar on Mobile */}
          <div className="grid grid-cols-2 gap-2">
            <div className="bg-blue-900/60 p-2.5 rounded-xl border border-blue-700/50">
              <span className="text-[10px] text-blue-200 block uppercase font-bold">Available Cash</span>
              <span className="font-bold text-white text-xs">{formatNGN(summary.availableCashPool)}</span>
            </div>
            <div className="bg-blue-900/60 p-2.5 rounded-xl border border-blue-700/50">
              <span className="text-[10px] text-blue-200 block uppercase font-bold">Active Deployed</span>
              <span className="font-bold text-white text-xs">{formatNGN(summary.activeCapitalOutstanding)}</span>
            </div>
          </div>

          <div className="space-y-1">
            {navItems.map((item) => {
              const isActive = activeTab === item.key || (item.key === 'beneficiaries' && activeTab === 'portfolio');
              return (
                <button
                  key={item.key}
                  onClick={() => handleNavClick(item.key)}
                  className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-bold transition-all ${
                    isActive
                      ? item.danger
                        ? 'bg-rose-600 text-white font-extrabold shadow-sm'
                        : 'bg-amber-500 text-slate-950 font-extrabold shadow-sm'
                      : item.danger
                      ? 'text-rose-400 hover:bg-rose-950/65'
                      : 'text-blue-100 hover:bg-blue-800/80'
                  }`}
                >
                  {item.icon}
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>

          <div className="pt-2 border-t border-blue-800/80 flex gap-2">
            <button
              onClick={() => { onResetData(); setIsMobileMenuOpen(false); }}
              className="flex-1 flex items-center justify-center gap-2 py-2 bg-blue-900/80 text-blue-200 rounded-xl text-xs font-bold hover:bg-blue-800"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset Data
            </button>
          </div>
        </div>
      )}
    </header>
  );
};
