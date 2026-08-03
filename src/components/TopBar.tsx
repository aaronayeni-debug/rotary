import React from 'react';
import { Menu, Settings, RotateCcw, ChevronRight, User } from 'lucide-react';

type TabKey = 'dashboard' | 'beneficiaries' | 'loans' | 'repayments' | 'docs' | 'portfolio';

const TAB_LABELS: Record<TabKey, string> = {
  dashboard: 'Dashboard',
  beneficiaries: 'Beneficiaries & Cohorts',
  loans: 'Loan Portfolio',
  repayments: 'Repayment Ledger',
  docs: 'Documentation',
  portfolio: 'Individual Portfolio',
};

interface TopBarProps {
  activeTab: TabKey;
  onOpenSettings: () => void;
  onResetData: () => void;
  onBackToBeneficiaries?: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({
  activeTab,
  onOpenSettings,
  onResetData,
  onBackToBeneficiaries,
}) => {
  const isPortfolio = activeTab === 'portfolio';

  return (
    <header className="h-14 bg-white border-b border-slate-200 flex items-center px-4 sm:px-6 gap-4 sticky top-0 z-30 shadow-sm">
      {/* Mobile hamburger - triggers the button rendered in Sidebar */}
      <button
        onClick={() => {
          const btn = document.getElementById('sidebar-mobile-toggle');
          btn?.click();
        }}
        className="lg:hidden p-2 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-xl transition-all cursor-pointer"
        aria-label="Open navigation"
      >
        <Menu className="w-5 h-5" />
      </button>

      {/* Breadcrumb / Page title */}
      <div className="flex items-center gap-2 flex-1 text-sm min-w-0">
        {isPortfolio ? (
          <>
            <button
              onClick={onBackToBeneficiaries}
              className="text-slate-500 hover:text-amber-600 font-medium transition-colors cursor-pointer shrink-0"
            >
              Beneficiaries
            </button>
            <ChevronRight className="w-4 h-4 text-slate-300 shrink-0" />
            <span className="flex items-center gap-1.5 font-bold text-slate-900 bg-amber-50 border border-amber-200 px-2.5 py-0.5 rounded-lg text-xs">
              <User className="w-3.5 h-3.5 text-amber-600" />
              Individual Loan Portfolio
            </span>
          </>
        ) : (
          <h1 className="font-bold text-slate-900 text-base truncate">
            {TAB_LABELS[activeTab]}
          </h1>
        )}
      </div>

      {/* Right actions */}
      <div className="flex items-center gap-1.5 shrink-0">
        <button
          onClick={onOpenSettings}
          className="p-2 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-xl transition-all cursor-pointer"
          title="System Settings"
        >
          <Settings className="w-4.5 h-4.5" />
        </button>
        <button
          onClick={onResetData}
          className="p-2 text-slate-500 hover:text-amber-600 hover:bg-slate-100 rounded-xl transition-all cursor-pointer"
          title="Reset to Seed Data"
        >
          <RotateCcw className="w-4.5 h-4.5" />
        </button>
      </div>
    </header>
  );
};
