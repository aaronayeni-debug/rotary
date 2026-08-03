import React, { useState, useEffect } from 'react';
import { SystemSettings } from '../types/microcredit';
import { Settings, RotateCcw, X, Save, AlertTriangle, SlidersHorizontal } from 'lucide-react';

interface SettingsModalProps {
  settings: SystemSettings;
  isOpen: boolean;
  onClose: () => void;
  onSaveSettings: (settings: SystemSettings) => void;
  onResetToSeedData: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  settings, isOpen, onClose, onSaveSettings, onResetToSeedData,
}) => {
  const [orgName, setOrgName] = useState(settings.organizationName);
  const [totalFund, setTotalFund] = useState(settings.totalFund);
  const [maxPerCohort, setMaxPerCohort] = useState(settings.maxPerCohort);
  const [defaultLoanAmount, setDefaultLoanAmount] = useState(settings.defaultLoanAmount);
  const [defaultGracePeriodDays, setDefaultGracePeriodDays] = useState(settings.defaultGracePeriodDays);
  const [showConfirmReset, setShowConfirmReset] = useState(false);

  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
      return () => { document.body.style.overflow = ''; };
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveSettings({ organizationName: orgName, totalFund, maxPerCohort, defaultLoanAmount, defaultTenureMonths: 6, defaultGracePeriodDays, defaultAdminFeeRate: 0 });
    onClose();
  };

  const InputField = ({ label, value, onChange, type = 'text' }: { label: string; value: string | number; onChange: (v: any) => void; type?: string }) => (
    <div>
      <label className="block text-xs font-bold text-slate-600 mb-1.5 uppercase tracking-wider">{label}</label>
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(type === 'number' ? Number(e.target.value) : e.target.value)}
        className="w-full bg-white border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 font-semibold focus:ring-2 focus:ring-amber-500 focus:border-amber-500 outline-none transition-shadow"
      />
    </div>
  );

  return (
    <div className="fixed inset-0 z-50 flex" onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      {/* Backdrop */}
      <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm" onClick={onClose} />

      {/* Slide-over panel from right */}
      <div className="relative ml-auto w-full max-w-md bg-white h-full flex flex-col shadow-2xl animate-slideInRight">
        {/* Panel header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 bg-slate-50 shrink-0">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-amber-100 rounded-xl">
              <SlidersHorizontal className="w-4.5 h-4.5 text-amber-600" />
            </div>
            <div>
              <h3 className="font-bold text-slate-900 text-sm">System Configuration</h3>
              <p className="text-[11px] text-slate-500">Microcredit fund settings</p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
          {/* Organization */}
          <div>
            <h4 className="text-xs font-black text-slate-400 uppercase tracking-widest mb-3">Organization</h4>
            <InputField label="Organization Name" value={orgName} onChange={setOrgName} />
          </div>

          <div className="border-t border-slate-100" />

          {/* Fund Settings */}
          <div>
            <h4 className="text-xs font-black text-slate-400 uppercase tracking-widest mb-3">Fund Settings</h4>
            <div className="space-y-3">
              <InputField label="Total Revolving Fund (₦)" value={totalFund} onChange={setTotalFund} type="number" />
              <InputField label="Max Beneficiaries Per Cohort" value={maxPerCohort} onChange={setMaxPerCohort} type="number" />
            </div>
          </div>

          <div className="border-t border-slate-100" />

          {/* Loan Defaults */}
          <div>
            <h4 className="text-xs font-black text-slate-400 uppercase tracking-widest mb-3">Loan Defaults</h4>
            <div className="space-y-3">
              <InputField label="Default Loan Principal (₦)" value={defaultLoanAmount} onChange={setDefaultLoanAmount} type="number" />
              <InputField label="Default Grace Period (Days)" value={defaultGracePeriodDays} onChange={setDefaultGracePeriodDays} type="number" />
            </div>
          </div>

          <div className="border-t border-slate-100" />

          {/* Danger zone */}
          <div>
            <h4 className="text-xs font-black text-rose-400 uppercase tracking-widest mb-3">Danger Zone</h4>
            {!showConfirmReset ? (
              <button
                type="button"
                onClick={() => setShowConfirmReset(true)}
                className="w-full flex items-center justify-center gap-2 py-2.5 border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold rounded-xl transition-colors cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                Reset to Seed Data
              </button>
            ) : (
              <div className="bg-rose-50 border border-rose-200 rounded-xl p-4 space-y-3">
                <div className="flex items-center gap-2 text-rose-800 font-bold text-xs">
                  <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
                  Confirm: Reset all system data?
                </div>
                <p className="text-xs text-slate-600">This will restore all beneficiaries, cohorts, and loans to initial seed data. This cannot be undone.</p>
                <div className="flex gap-2">
                  <button type="button" onClick={() => setShowConfirmReset(false)} className="flex-1 py-2 bg-white border border-slate-200 text-slate-700 font-bold text-xs rounded-xl cursor-pointer hover:bg-slate-50 transition-colors">
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={() => { onResetToSeedData(); setShowConfirmReset(false); onClose(); }}
                    className="flex-1 py-2 bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs rounded-xl cursor-pointer transition-colors"
                  >
                    Yes, Reset
                  </button>
                </div>
              </div>
            )}
          </div>
        </form>

        {/* Footer actions */}
        <div className="shrink-0 px-6 py-4 border-t border-slate-200 bg-slate-50 flex gap-3">
          <button type="button" onClick={onClose} className="flex-1 py-2.5 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 font-semibold text-sm rounded-xl transition-colors cursor-pointer">
            Cancel
          </button>
          <button
            onClick={handleSubmit as any}
            className="flex-1 py-2.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-sm rounded-xl shadow-sm shadow-amber-500/20 transition-colors cursor-pointer flex items-center justify-center gap-2"
          >
            <Save className="w-4 h-4" />
            Save Changes
          </button>
        </div>
      </div>
    </div>
  );
};
