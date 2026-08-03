import { Beneficiary, Loan, ActivityLog, SystemSettings } from '../types/microcredit';
import { DEFAULT_SETTINGS, INITIAL_BENEFICIARIES, getInitialLoans, INITIAL_ACTIVITY_LOGS } from '../data/seedData';
import { updateLoanStatuses } from './calculator';

const STORAGE_KEYS = {
  BENEFICIARIES: 'rotary_lekki_beneficiaries_v1',
  LOANS: 'rotary_lekki_loans_v1',
  LOGS: 'rotary_lekki_logs_v1',
  SETTINGS: 'rotary_lekki_settings_v1',
};

export function loadSettings(): SystemSettings {
  try {
    const data = localStorage.getItem(STORAGE_KEYS.SETTINGS);
    if (data) return JSON.parse(data);
  } catch (e) {
    console.error('Failed to load settings', e);
  }
  return DEFAULT_SETTINGS;
}

export function saveSettings(settings: SystemSettings): void {
  try {
    localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(settings));
  } catch (e) {
    console.error('Failed to save settings', e);
  }
}

export function loadBeneficiaries(): Beneficiary[] {
  try {
    const data = localStorage.getItem(STORAGE_KEYS.BENEFICIARIES);
    if (data) return JSON.parse(data);
  } catch (e) {
    console.error('Failed to load beneficiaries', e);
  }
  return INITIAL_BENEFICIARIES;
}

export function saveBeneficiaries(beneficiaries: Beneficiary[]): void {
  try {
    localStorage.setItem(STORAGE_KEYS.BENEFICIARIES, JSON.stringify(beneficiaries));
  } catch (e) {
    console.error('Failed to save beneficiaries', e);
  }
}

export function loadLoans(): Loan[] {
  try {
    const data = localStorage.getItem(STORAGE_KEYS.LOANS);
    if (data) {
      const parsed: Loan[] = JSON.parse(data);
      const { updatedLoans } = updateLoanStatuses(parsed);
      return updatedLoans;
    }
  } catch (e) {
    console.error('Failed to load loans', e);
  }
  const initial = getInitialLoans();
  const { updatedLoans } = updateLoanStatuses(initial);
  return updatedLoans;
}

export function saveLoans(loans: Loan[]): void {
  try {
    localStorage.setItem(STORAGE_KEYS.LOANS, JSON.stringify(loans));
  } catch (e) {
    console.error('Failed to save loans', e);
  }
}

export function loadActivityLogs(): ActivityLog[] {
  try {
    const data = localStorage.getItem(STORAGE_KEYS.LOGS);
    if (data) return JSON.parse(data);
  } catch (e) {
    console.error('Failed to load logs', e);
  }
  return INITIAL_ACTIVITY_LOGS;
}

export function saveActivityLogs(logs: ActivityLog[]): void {
  try {
    localStorage.setItem(STORAGE_KEYS.LOGS, JSON.stringify(logs));
  } catch (e) {
    console.error('Failed to save logs', e);
  }
}

export function resetToSeedData(): {
  settings: SystemSettings;
  beneficiaries: Beneficiary[];
  loans: Loan[];
  logs: ActivityLog[];
} {
  const settings = DEFAULT_SETTINGS;
  const beneficiaries = INITIAL_BENEFICIARIES;
  const loans = getInitialLoans();
  const logs = INITIAL_ACTIVITY_LOGS;

  saveSettings(settings);
  saveBeneficiaries(beneficiaries);
  saveLoans(loans);
  saveActivityLogs(logs);

  return { settings, beneficiaries, loans, logs };
}
