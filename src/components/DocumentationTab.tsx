import React, { useState } from 'react';
import { 
  Database, 
  Copy, 
  Check, 
  BookOpen, 
  Layers, 
  ShieldCheck, 
  Code2, 
  ArrowRight,
  Cpu,
  Sparkles,
  Globe,
  FileCode,
  Terminal,
  CheckCircle2,
  Lock
} from 'lucide-react';

export const DocumentationTab: React.FC = () => {
  const [copiedSupabase, setCopiedSupabase] = useState(false);
  const [copiedFrontend, setCopiedFrontend] = useState(false);
  const [activeDocSection, setActiveDocSection] = useState<'frontend' | 'supabase'>('frontend');

  const supabaseSql = `-- =============================================================================
-- ROTARY CLUB OF LEKKI PHASE 1 - MICROCREDIT REVOLVING FUND SYSTEM
-- Production-Ready Supabase (PostgreSQL) Schema & Security Definer Engine
-- =============================================================================

-- 1. ENUMS FOR STRICT DATA INTEGRITY
CREATE TYPE cohort_number AS ENUM ('1', '2', '3', '4');
CREATE TYPE loan_status AS ENUM ('Pending', 'Active', 'Completed', 'Defaulted');
CREATE TYPE repayment_status AS ENUM ('Pending', 'Paid', 'Partial', 'Overdue');
CREATE TYPE payment_method AS ENUM ('Bank Transfer', 'Cash', 'POS', 'Cheque');

-- 2. SYSTEM CONFIGURATION TABLE
CREATE TABLE IF NOT EXISTS system_config (
  id INT PRIMARY KEY DEFAULT 1,
  organization_name TEXT NOT NULL DEFAULT 'Rotary Club of Lekki Phase 1',
  total_fund NUMERIC(12, 2) NOT NULL DEFAULT 2000000.00,
  max_per_cohort INT NOT NULL DEFAULT 5,
  default_loan_amount NUMERIC(12, 2) NOT NULL DEFAULT 100000.00,
  default_tenure_months INT NOT NULL DEFAULT 6,
  default_grace_period_days INT NOT NULL DEFAULT 14,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT single_config CHECK (id = 1)
);

INSERT INTO system_config (id, organization_name, total_fund)
VALUES (1, 'Rotary Club of Lekki Phase 1', 2000000.00)
ON CONFLICT (id) DO NOTHING;

-- 3. BENEFICIARIES TABLE
CREATE TABLE IF NOT EXISTS beneficiaries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  beneficiary_code TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  phone TEXT NOT NULL,
  business_type TEXT NOT NULL,
  address TEXT NOT NULL,
  cohort cohort_number NOT NULL,
  guarantor_name TEXT NOT NULL,
  guarantor_phone TEXT NOT NULL,
  guarantor_relationship TEXT NOT NULL,
  guarantor_address TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. LOANS TABLE
CREATE TABLE IF NOT EXISTS loans (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  loan_code TEXT UNIQUE NOT NULL,
  beneficiary_id UUID NOT NULL REFERENCES beneficiaries(id) ON DELETE RESTRICT,
  principal_amount NUMERIC(12, 2) NOT NULL DEFAULT 100000.00,
  tenure_months INT NOT NULL DEFAULT 6,
  admin_fee_rate NUMERIC(5, 2) NOT NULL DEFAULT 0.00,
  admin_fee_amount NUMERIC(12, 2) NOT NULL DEFAULT 0.00,
  monthly_installment NUMERIC(12, 2) NOT NULL,
  grace_period_days INT NOT NULL DEFAULT 14,
  disbursement_date DATE NOT NULL DEFAULT CURRENT_DATE,
  status loan_status NOT NULL DEFAULT 'Active',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 5. REPAYMENTS SCHEDULE TABLE
CREATE TABLE IF NOT EXISTS repayments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  loan_id UUID NOT NULL REFERENCES loans(id) ON DELETE CASCADE,
  installment_no INT NOT NULL,
  due_date DATE NOT NULL,
  amount_due NUMERIC(12, 2) NOT NULL,
  amount_paid NUMERIC(12, 2) NOT NULL DEFAULT 0.00,
  paid_date DATE,
  payment_method payment_method,
  reference_no TEXT,
  notes TEXT,
  status repayment_status NOT NULL DEFAULT 'Pending',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT unique_loan_installment UNIQUE (loan_id, installment_no)
);

-- 6. REAL-TIME FUND SUMMARY VIEW
CREATE OR REPLACE VIEW v_fund_summary AS
SELECT 
  cfg.total_fund,
  COALESCE(SUM(l.principal_amount), 0) AS total_disbursed,
  COALESCE(SUM(r.amount_paid), 0) AS total_recovered,
  (cfg.total_fund - COALESCE(SUM(l.principal_amount), 0) + COALESCE(SUM(r.amount_paid), 0)) AS available_cash_pool,
  (COALESCE(SUM(l.principal_amount), 0) - COALESCE(SUM(r.amount_paid), 0)) AS active_capital_outstanding,
  COUNT(DISTINCT b.id) AS total_beneficiaries,
  COUNT(DISTINCT l.id) FILTER (WHERE l.status = 'Active') AS active_loans_count,
  COUNT(DISTINCT l.id) FILTER (WHERE l.status = 'Completed') AS completed_loans_count
FROM system_config cfg
LEFT JOIN beneficiaries b ON true
LEFT JOIN loans l ON l.beneficiary_id = b.id
LEFT JOIN repayments r ON r.loan_id = l.id
WHERE cfg.id = 1
GROUP BY cfg.total_fund;

-- 7. SECURITY DEFINER FUNCTIONS FOR ATOMIC OPERATIONS
CREATE OR REPLACE FUNCTION disburse_loan(
  p_beneficiary_id UUID,
  p_principal NUMERIC DEFAULT 100000.00,
  p_tenure_months INT DEFAULT 6,
  p_grace_days INT DEFAULT 14,
  p_admin_fee_rate NUMERIC DEFAULT 0.00
)
RETURNS UUID
LANGUAGE plpgsql SECURITY DEFINER AS $$
DECLARE
  v_available_cash NUMERIC(12, 2);
  v_total_fund NUMERIC(12, 2);
  v_loan_id UUID;
  v_loan_code TEXT;
  v_monthly_emi NUMERIC(12, 2);
  v_grace_end_date DATE;
  v_total_disbursed NUMERIC(12, 2);
  v_total_recovered NUMERIC(12, 2);
BEGIN
  SELECT total_fund INTO v_total_fund FROM system_config WHERE id = 1;

  SELECT COALESCE(SUM(principal_amount), 0) INTO v_total_disbursed FROM loans;
  SELECT COALESCE(SUM(amount_paid), 0) INTO v_total_recovered FROM repayments;
  v_available_cash := v_total_fund - v_total_disbursed + v_total_recovered;

  IF v_available_cash < p_principal THEN
    RAISE EXCEPTION 'Insufficient cash pool. Available: ₦%', v_available_cash;
  END IF;

  v_loan_code := 'LN-' || FLOOR(1000 + RANDOM() * 8999)::TEXT;
  v_monthly_emi := ROUND((p_principal / p_tenure_months), 2);

  INSERT INTO loans (
    loan_code, beneficiary_id, principal_amount, tenure_months,
    admin_fee_rate, monthly_installment, grace_period_days, disbursement_date, status
  ) VALUES (
    v_loan_code, p_beneficiary_id, p_principal, p_tenure_months,
    p_admin_fee_rate, v_monthly_emi, p_grace_days, CURRENT_DATE, 'Active'
  ) RETURNING id INTO v_loan_id;

  v_grace_end_date := CURRENT_DATE + (p_grace_days || ' days')::INTERVAL;

  FOR v_i IN 1..p_tenure_months LOOP
    INSERT INTO repayments (loan_id, installment_no, due_date, amount_due)
    VALUES (v_loan_id, v_i, (v_grace_end_date + (v_i || ' month')::INTERVAL)::DATE, v_monthly_emi);
  END LOOP;

  RETURN v_loan_id;
END;
$$;`;

  const frontendArchDocs = `// =============================================================================
// FRONTEND ARCHITECTURE & STATE PERSISTENCE ENGINE
// Rotary Club of Lekki Phase 1 - Revolving Microcredit Portal
// =============================================================================

1. CORE FRAMEWORK & STACK
   • React 18 + Vite (TypeScript)
   • Tailwind CSS v4 Utility Styling
   • Lucide React Icons & Print Engine
   • Standard LocalStorage Key-Value Engine with Automatic Fallback & Seed Recovery

2. FINANCIAL MATHEMATICS ENGINE
   • 0% Interest Social Model: Principal / Tenure (e.g., ₦100,000 / 6 = ₦16,666.67/mo)
   • 14-Day Grace Period: Due date offset from disbursement date
   • Capital Recycling Math:
     Available Cash Pool = Total Fund Capital (₦2M) - Disbursed Capital + Recovered Capital
   • Automatic Status Engine:
     Scans past-due dates automatically on mount and transitions overdue installments to 'Overdue'

3. MODULE STRUCTURE
   ├── src/
   │   ├── types/microcredit.ts       # Global TypeScript Interfaces
   │   ├── utils/calculator.ts       # Amortization & Cash Pool Logic
   │   ├── utils/storage.ts          # LocalStorage Sync & Seed Restoration
   │   ├── utils/export.ts           # CSV Export Generators
   │   └── components/
   │       ├── Header.tsx            # Navigation & Top Summary Metrics
   │       ├── Dashboard.tsx         # Executive Overview & Cohort Progress
   │       ├── BeneficiaryList.tsx   # Beneficiary & Guarantor Registry
   │       ├── LoanPortfolio.tsx     # Disbursement & Schedule Preview
   │       ├── RepaymentLedger.tsx   # Repayment Tracking & Modals
   │       ├── ReceiptModal.tsx      # Printable Official Voucher
   │       └── SettingsModal.tsx     # System Config & Seed Data Reset`;

  const handleCopySupabase = () => {
    navigator.clipboard.writeText(supabaseSql);
    setCopiedSupabase(true);
    setTimeout(() => setCopiedSupabase(false), 2500);
  };

  const handleCopyFrontend = () => {
    navigator.clipboard.writeText(frontendArchDocs);
    setCopiedFrontend(true);
    setTimeout(() => setCopiedFrontend(false), 2500);
  };

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* Header Banner */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="bg-amber-100 text-amber-800 text-xs font-bold px-2.5 py-0.5 rounded-full border border-amber-200">
                System Documentation & Specs
              </span>
            </div>
            <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
              <BookOpen className="w-6 h-6 text-amber-500" />
              Frontend Architecture & Supabase Cloud Documentation
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              Complete technical specifications for the React frontend application and production Supabase PostgreSQL integration.
            </p>
          </div>

          <div className="flex items-center gap-2 bg-slate-100 p-1.5 rounded-2xl">
            <button
              onClick={() => setActiveDocSection('frontend')}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 cursor-pointer ${
                activeDocSection === 'frontend'
                  ? 'bg-amber-500 text-slate-950 shadow-md'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Code2 className="w-4 h-4" />
              Frontend Architecture
            </button>
            <button
              onClick={() => setActiveDocSection('supabase')}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 cursor-pointer ${
                activeDocSection === 'supabase'
                  ? 'bg-blue-600 text-white shadow-md'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Database className="w-4 h-4" />
              Supabase (PostgreSQL)
            </button>
          </div>
        </div>
      </div>

      {activeDocSection === 'frontend' ? (
        /* Frontend Architecture Section */
        <div className="space-y-6">
          <div className="bg-white text-slate-900 rounded-2xl p-6 shadow-sm border border-slate-200">
            <div className="flex justify-between items-start mb-4">
              <div>
                <span className="text-xs font-bold text-amber-800 uppercase tracking-wider bg-amber-100 px-2 py-0.5 rounded border border-amber-200">
                  Client-Side Application Specs
                </span>
                <h3 className="text-lg font-bold text-slate-900 mt-2">
                  React + Vite Architecture & Financial Engine Details
                </h3>
              </div>

              <button
                onClick={handleCopyFrontend}
                className="bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs px-4 py-2 rounded-xl transition-all flex items-center gap-2 shadow-xs cursor-pointer"
              >
                {copiedFrontend ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                {copiedFrontend ? 'Copied Specs!' : 'Copy Architecture Specs'}
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4 text-xs">
              <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200">
                <span className="text-amber-800 font-bold block text-[11px]">0% Interest Amortization</span>
                <p className="text-slate-600 text-[11px] mt-1">
                  Calculates equal monthly installments without interest surcharge. Applies 14-day grace period to first installment due date.
                </p>
              </div>

              <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200">
                <span className="text-emerald-800 font-bold block text-[11px]">Dynamic Capital Recycling</span>
                <p className="text-slate-600 text-[11px] mt-1">
                  Monitors the ₦2M revolving cash pool in real time. Disbursing a loan reduces pool; recording repayment replenishes it.
                </p>
              </div>

              <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200">
                <span className="text-blue-800 font-bold block text-[11px]">Overdue Auto-Detection</span>
                <p className="text-slate-600 text-[11px] mt-1">
                  Scans installment schedules upon mount and automatically marks past-due installments as 'Overdue'.
                </p>
              </div>
            </div>

            <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 overflow-x-auto text-xs font-mono text-slate-800 leading-relaxed">
              <pre>{frontendArchDocs}</pre>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
            <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-amber-500" />
              Key Business Rules Built into Frontend State Engine
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
              <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-1.5">
                <div className="font-bold text-slate-900 flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  Cohort Capacity Limit
                </div>
                <p className="text-slate-600 leading-relaxed">
                  Enforces maximum of 5 beneficiaries per cohort across Cohorts 1, 2, 3, and 4 (₦500,000 max capital per cohort).
                </p>
              </div>

              <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-1.5">
                <div className="font-bold text-slate-900 flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  Guarantor Validation
                </div>
                <p className="text-slate-600 leading-relaxed">
                  Requires verified guarantor name, phone number, and community relationship for every beneficiary registration.
                </p>
              </div>

              <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-1.5">
                <div className="font-bold text-slate-900 flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  Printable Official Voucher
                </div>
                <p className="text-slate-600 leading-relaxed">
                  Generates browser-printable official transaction vouchers with Rotary Club branding and signature placeholders.
                </p>
              </div>
            </div>
          </div>
        </div>
      ) : (
        /* Supabase Cloud Section */
        <div className="space-y-6">
          <div className="bg-white text-slate-900 rounded-2xl p-6 shadow-sm border border-slate-200">
            <div className="flex justify-between items-start mb-4">
              <div>
                <span className="text-xs font-bold text-blue-800 uppercase tracking-wider bg-blue-100 px-2 py-0.5 rounded border border-blue-200">
                  Production Supabase (PostgreSQL) Integration
                </span>
                <h3 className="text-lg font-bold text-slate-900 mt-2">
                  Database Schema, Views & Security Definer Functions
                </h3>
              </div>

              <button
                onClick={handleCopySupabase}
                className="bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs px-4 py-2 rounded-xl transition-all flex items-center gap-2 shadow-xs cursor-pointer"
              >
                {copiedSupabase ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                {copiedSupabase ? 'SQL Copied!' : 'Copy Complete SQL'}
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4 text-xs">
              <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200">
                <span className="text-slate-500 block text-[10px]">Atomic Function</span>
                <span className="font-mono font-bold text-emerald-700">disburse_loan()</span>
                <p className="text-slate-600 text-[11px] mt-1">
                  Enforces ₦2M cash pool balance, generates 6-month EMI, and applies 14-day grace period.
                </p>
              </div>

              <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200">
                <span className="text-slate-500 block text-[10px]">Real-time Calculation</span>
                <span className="font-mono font-bold text-blue-700">v_fund_summary</span>
                <p className="text-slate-600 text-[11px] mt-1">
                  Calculates total disbursed capital, recovered capital, and active balance dynamically.
                </p>
              </div>

              <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200">
                <span className="text-slate-500 block text-[10px]">Data Integrity</span>
                <span className="font-mono font-bold text-amber-700">PostgreSQL ENUMs</span>
                <p className="text-slate-600 text-[11px] mt-1">
                  Restricts cohort numbers, loan statuses, and payment methods to valid microcredit values.
                </p>
              </div>
            </div>

            {/* SQL Code Block */}
            <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 overflow-x-auto text-xs font-mono text-slate-800 max-h-96 leading-relaxed">
              <pre>{supabaseSql}</pre>
            </div>
          </div>

          {/* Setup Instructions */}
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
            <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Layers className="w-5 h-5 text-blue-600" />
              Step-by-Step Supabase Integration Instructions
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
              <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-2">
                <div className="w-6 h-6 bg-blue-600 text-white rounded-full flex items-center justify-center font-bold">1</div>
                <h4 className="font-bold text-slate-900">Create Supabase Project</h4>
                <p className="text-slate-600 leading-relaxed">
                  Go to <a href="https://supabase.com" target="_blank" rel="noreferrer" className="text-blue-600 underline font-semibold">Supabase.com</a>, create a project named "Rotary Lekki Microcredit".
                </p>
              </div>

              <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-2">
                <div className="w-6 h-6 bg-blue-600 text-white rounded-full flex items-center justify-center font-bold">2</div>
                <h4 className="font-bold text-slate-900">Execute SQL Script</h4>
                <p className="text-slate-600 leading-relaxed">
                  Open <strong>SQL Editor</strong> in Supabase dashboard, paste the SQL above, and click <strong>Run</strong>.
                </p>
              </div>

              <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-2">
                <div className="w-6 h-6 bg-blue-600 text-white rounded-full flex items-center justify-center font-bold">3</div>
                <h4 className="font-bold text-slate-900">Connect Client Credentials</h4>
                <p className="text-slate-600 leading-relaxed">
                  Copy <code>VITE_SUPABASE_URL</code> and <code>VITE_SUPABASE_ANON_KEY</code> from Project Settings &gt; API into your environment variables.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
