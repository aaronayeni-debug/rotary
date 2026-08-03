import { Beneficiary, Loan, ActivityLog, SystemSettings, Repayment } from '../types/microcredit';
import { DEFAULT_SETTINGS, INITIAL_BENEFICIARIES, getInitialLoans, INITIAL_ACTIVITY_LOGS } from '../data/seedData';
import { updateLoanStatuses } from './calculator';
import { supabase } from './supabaseClient';

const STORAGE_KEYS = {
  BENEFICIARIES: 'rotary_lekki_beneficiaries_v1',
  LOANS: 'rotary_lekki_loans_v1',
  LOGS: 'rotary_lekki_logs_v1',
  SETTINGS: 'rotary_lekki_settings_v1',
};

// ----------------------------------------------------
// SUPABASE ASYNC FETCH & SYNC HELPERS
// ----------------------------------------------------

export async function fetchBeneficiariesFromDB(): Promise<Beneficiary[]> {
  try {
    const { data, error } = await supabase.from('portal_beneficiaries').select('*').order('created_at', { ascending: false });
    if (error || !data || data.length === 0) {
      console.warn('DB fetch empty/failed for beneficiaries, using local cache', error);
      return loadBeneficiariesLocal();
    }
    const list: Beneficiary[] = data.map((b: any) => ({
      id: b.id,
      name: b.name,
      phone: b.phone,
      businessType: b.business_type,
      address: b.address,
      cohort: b.cohort,
      guarantor: {
        name: b.guarantor_name,
        phone: b.guarantor_phone,
        relationship: b.guarantor_relationship,
        address: b.guarantor_address,
      },
      createdAt: b.created_at,
    }));
    saveBeneficiariesLocal(list);
    return list;
  } catch (err) {
    console.error('Error fetching beneficiaries from Supabase:', err);
    return loadBeneficiariesLocal();
  }
}

export async function saveBeneficiaryToDB(b: Beneficiary): Promise<void> {
  saveBeneficiariesLocal([b, ...loadBeneficiariesLocal().filter((x) => x.id !== b.id)]);
  try {
    await supabase.from('portal_beneficiaries').upsert({
      id: b.id,
      name: b.name,
      phone: b.phone,
      business_type: b.businessType,
      address: b.address,
      cohort: b.cohort,
      guarantor_name: b.guarantor.name,
      guarantor_phone: b.guarantor.phone,
      guarantor_relationship: b.guarantor.relationship,
      guarantor_address: b.guarantor.address,
      created_at: b.createdAt,
    });
  } catch (err) {
    console.error('Error saving beneficiary to Supabase:', err);
  }
}

export async function fetchLoansFromDB(): Promise<Loan[]> {
  try {
    const { data: loansData, error: lError } = await supabase.from('portal_loans').select('*').order('created_at', { ascending: false });
    const { data: repData, error: rError } = await supabase.from('portal_repayments').select('*');

    if (lError || !loansData || loansData.length === 0) {
      return loadLoansLocal();
    }

    const loans: Loan[] = loansData.map((l: any) => {
      const repayments: Repayment[] = (repData || [])
        .filter((r: any) => r.loan_id === l.id)
        .map((r: any) => ({
          id: r.id,
          loanId: r.loan_id,
          installmentNo: Number(r.installment_no),
          dueDate: r.due_date,
          amountDue: Number(r.amount_due),
          amountPaid: Number(r.amount_paid),
          paidDate: r.paid_date || undefined,
          paymentMethod: r.payment_method || undefined,
          referenceNo: r.reference_no || undefined,
          status: r.status,
          notes: r.notes || undefined,
        }))
        .sort((a, b) => a.installmentNo - b.installmentNo);

      return {
        id: l.id,
        beneficiaryId: l.beneficiary_id,
        amount: Number(l.amount),
        tenureMonths: Number(l.tenure_months),
        adminFeeRate: Number(l.admin_fee_rate),
        adminFeeAmount: Number(l.admin_fee_amount),
        monthlyInstallment: Number(l.monthly_installment),
        gracePeriodDays: Number(l.grace_period_days),
        disbursementDate: l.disbursement_date,
        status: l.status,
        repayments,
      };
    });

    const { updatedLoans } = updateLoanStatuses(loans);
    saveLoansLocal(updatedLoans);
    return updatedLoans;
  } catch (err) {
    console.error('Error fetching loans from Supabase:', err);
    return loadLoansLocal();
  }
}

export async function saveLoanToDB(loan: Loan): Promise<void> {
  const current = loadLoansLocal();
  const updated = [loan, ...current.filter((x) => x.id !== loan.id)];
  saveLoansLocal(updated);

  try {
    await supabase.from('portal_loans').upsert({
      id: loan.id,
      beneficiary_id: loan.beneficiaryId,
      amount: loan.amount,
      tenure_months: loan.tenureMonths,
      admin_fee_rate: loan.adminFeeRate,
      admin_fee_amount: loan.adminFeeAmount,
      monthly_installment: loan.monthlyInstallment,
      grace_period_days: loan.gracePeriodDays,
      disbursement_date: loan.disbursementDate,
      status: loan.status,
    });

    const repRows = loan.repayments.map((r) => ({
      id: r.id,
      loan_id: r.loanId,
      installment_no: r.installmentNo,
      due_date: r.dueDate,
      amount_due: r.amountDue,
      amount_paid: r.amountPaid,
      paid_date: r.paidDate || null,
      payment_method: r.paymentMethod || null,
      reference_no: r.referenceNo || null,
      status: r.status,
      notes: r.notes || null,
    }));

    await supabase.from('portal_repayments').upsert(repRows);
  } catch (err) {
    console.error('Error saving loan to Supabase:', err);
  }
}

export async function saveRepaymentToDB(repayment: Repayment): Promise<void> {
  try {
    await supabase.from('portal_repayments').upsert({
      id: repayment.id,
      loan_id: repayment.loanId,
      installment_no: repayment.installmentNo,
      due_date: repayment.dueDate,
      amount_due: repayment.amountDue,
      amount_paid: repayment.amountPaid,
      paid_date: repayment.paidDate || null,
      payment_method: repayment.paymentMethod || null,
      reference_no: repayment.referenceNo || null,
      status: repayment.status,
      notes: repayment.notes || null,
    });
  } catch (err) {
    console.error('Error saving repayment to Supabase:', err);
  }
}

export async function fetchActivityLogsFromDB(): Promise<ActivityLog[]> {
  try {
    const { data, error } = await supabase.from('portal_activity_logs').select('*').order('timestamp', { ascending: false });
    if (error || !data || data.length === 0) {
      return loadActivityLogsLocal();
    }
    const logs: ActivityLog[] = data.map((l: any) => ({
      id: l.id,
      timestamp: l.timestamp,
      type: l.type,
      description: l.description,
      amount: l.amount ? Number(l.amount) : undefined,
    }));
    saveActivityLogsLocal(logs);
    return logs;
  } catch (err) {
    console.error('Error fetching activity logs from Supabase:', err);
    return loadActivityLogsLocal();
  }
}

export async function saveActivityLogToDB(log: ActivityLog): Promise<void> {
  const logs = [log, ...loadActivityLogsLocal()];
  saveActivityLogsLocal(logs);
  try {
    await supabase.from('portal_activity_logs').upsert({
      id: log.id,
      timestamp: log.timestamp,
      type: log.type,
      description: log.description,
      amount: log.amount || null,
    });
  } catch (err) {
    console.error('Error saving activity log to Supabase:', err);
  }
}

export async function fetchTotalFundFromDB(): Promise<number> {
  try {
    const { data, error } = await supabase
      .from('portal_settings')
      .select('total_fund')
      .eq('id', 1)
      .single();
    if (error || !data) return 2000000;
    return Number(data.total_fund);
  } catch {
    return 2000000;
  }
}

export async function updateTotalFundInDB(amount: number): Promise<void> {
  try {
    await supabase
      .from('portal_settings')
      .update({ total_fund: amount })
      .eq('id', 1);
  } catch (err) {
    console.error('Error updating total fund in Supabase:', err);
  }
}


// ----------------------------------------------------
// LOCAL STORAGE FALLBACKS & SYNC METHODS
// ----------------------------------------------------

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
    supabase.from('portal_settings').upsert({
      id: 1,
      organization_name: settings.organizationName,
      total_fund: settings.totalFund,
      max_per_cohort: settings.maxPerCohort,
      default_loan_amount: settings.defaultLoanAmount,
      default_tenure_months: settings.defaultTenureMonths,
      default_grace_period_days: settings.defaultGracePeriodDays,
      default_admin_fee_rate: settings.defaultAdminFeeRate,
    }).then();
  } catch (e) {
    console.error('Failed to save settings', e);
  }
}

export function loadBeneficiaries(): Beneficiary[] {
  return loadBeneficiariesLocal();
}

function loadBeneficiariesLocal(): Beneficiary[] {
  try {
    const data = localStorage.getItem(STORAGE_KEYS.BENEFICIARIES);
    if (data) return JSON.parse(data);
  } catch (e) {
    console.error('Failed to load beneficiaries', e);
  }
  return INITIAL_BENEFICIARIES;
}

export function saveBeneficiaries(beneficiaries: Beneficiary[]): void {
  saveBeneficiariesLocal(beneficiaries);
}

function saveBeneficiariesLocal(beneficiaries: Beneficiary[]): void {
  try {
    localStorage.setItem(STORAGE_KEYS.BENEFICIARIES, JSON.stringify(beneficiaries));
  } catch (e) {
    console.error('Failed to save beneficiaries', e);
  }
}

export function loadLoans(): Loan[] {
  return loadLoansLocal();
}

function loadLoansLocal(): Loan[] {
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
  saveLoansLocal(loans);
}

function saveLoansLocal(loans: Loan[]): void {
  try {
    localStorage.setItem(STORAGE_KEYS.LOANS, JSON.stringify(loans));
  } catch (e) {
    console.error('Failed to save loans', e);
  }
}

export function loadActivityLogs(): ActivityLog[] {
  return loadActivityLogsLocal();
}

function loadActivityLogsLocal(): ActivityLog[] {
  try {
    const data = localStorage.getItem(STORAGE_KEYS.LOGS);
    if (data) return JSON.parse(data);
  } catch (e) {
    console.error('Failed to load logs', e);
  }
  return INITIAL_ACTIVITY_LOGS;
}

export function saveActivityLogs(logs: ActivityLog[]): void {
  saveActivityLogsLocal(logs);
}

function saveActivityLogsLocal(logs: ActivityLog[]): void {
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
  saveBeneficiariesLocal(beneficiaries);
  saveLoansLocal(loans);
  saveActivityLogsLocal(logs);

  return { settings, beneficiaries, loans, logs };
}
