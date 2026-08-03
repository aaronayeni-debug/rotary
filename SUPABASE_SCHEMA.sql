-- =============================================================================
-- ROTARY CLUB OF LEKKI PHASE 1 - MICROCREDIT REVOLVING FUND SYSTEM
-- Production-Ready Supabase (PostgreSQL) Schema & Security Definer Engine
-- =============================================================================

-- 1. ENUMS FOR STRICT DATA INTEGRITY
CREATE TYPE cohort_number AS ENUM ('1', '2', '3', '4');
CREATE TYPE loan_status AS ENUM ('Pending', 'Active', 'Completed', 'Defaulted');
CREATE TYPE repayment_status AS ENUM ('Pending', 'Paid', 'Partial', 'Overdue');
CREATE TYPE payment_method AS ENUM ('Bank Transfer', 'Cash', 'POS', 'Cheque');

-- 2. SYSTEM SETTINGS & FUND CONFIGURATION TABLE
CREATE TABLE IF NOT EXISTS system_config (
  id INT PRIMARY KEY DEFAULT 1,
  organization_name TEXT NOT NULL DEFAULT 'Rotary Club of Lekki Phase 1',
  total_fund NUMERIC(12, 2) NOT NULL DEFAULT 2000000.00, -- ₦2,000,000 Initial Fund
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
  beneficiary_code TEXT UNIQUE NOT NULL, -- e.g. BEN-101
  name TEXT NOT NULL,
  phone TEXT NOT NULL,
  business_type TEXT NOT NULL,
  address TEXT NOT NULL,
  cohort cohort_number NOT NULL,
  
  -- Guarantor Details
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
  loan_code TEXT UNIQUE NOT NULL, -- e.g. LN-1001
  beneficiary_id UUID NOT NULL REFERENCES beneficiaries(id) ON DELETE RESTRICT,
  principal_amount NUMERIC(12, 2) NOT NULL DEFAULT 100000.00,
  tenure_months INT NOT NULL DEFAULT 6,
  admin_fee_rate NUMERIC(5, 2) NOT NULL DEFAULT 0.00, -- e.g. 0% - 5%
  admin_fee_amount NUMERIC(12, 2) NOT NULL DEFAULT 0.00,
  monthly_installment NUMERIC(12, 2) NOT NULL, -- Calculated EMI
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

-- 6. INDEXES FOR PERFORMANCE
CREATE INDEX IF NOT EXISTS idx_beneficiaries_cohort ON beneficiaries(cohort);
CREATE INDEX IF NOT EXISTS idx_loans_beneficiary ON loans(beneficiary_id);
CREATE INDEX IF NOT EXISTS idx_loans_status ON loans(status);
CREATE INDEX IF NOT EXISTS idx_repayments_loan ON repayments(loan_id);
CREATE INDEX IF NOT EXISTS idx_repayments_due_date ON repayments(due_date);
CREATE INDEX IF NOT EXISTS idx_repayments_status ON repayments(status);

-- 7. TRIGGER FOR AUTO-UPDATING updated_at
CREATE OR REPLACE FUNCTION update_timestamp_column()
RETURNS TRIGGER AS $$
BEGIN
   NEW.updated_at = NOW();
   RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_beneficiaries_updated BEFORE UPDATE ON beneficiaries FOR EACH ROW EXECUTE FUNCTION update_timestamp_column();
CREATE TRIGGER trg_loans_updated BEFORE UPDATE ON loans FOR EACH ROW EXECUTE FUNCTION update_timestamp_column();
CREATE TRIGGER trg_repayments_updated BEFORE UPDATE ON repayments FOR EACH ROW EXECUTE FUNCTION update_timestamp_column();

-- =============================================================================
-- 8. SECURITY DEFINER FUNCTIONS & BUSINESS LOGIC
-- =============================================================================

-- A. DISBURSE LOAN FUNCTION (Enforces limits, creates 6-month schedule with 14-day grace)
CREATE OR REPLACE FUNCTION disburse_loan(
  p_beneficiary_id UUID,
  p_principal NUMERIC DEFAULT 100000.00,
  p_tenure_months INT DEFAULT 6,
  p_grace_days INT DEFAULT 14,
  p_admin_fee_rate NUMERIC DEFAULT 0.00
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_available_cash NUMERIC(12, 2);
  v_cohort_count INT;
  v_beneficiary_cohort cohort_number;
  v_max_per_cohort INT;
  v_total_fund NUMERIC(12, 2);
  v_loan_id UUID;
  v_loan_code TEXT;
  v_monthly_emi NUMERIC(12, 2);
  v_admin_fee NUMERIC(12, 2);
  v_grace_end_date DATE;
  v_due_date DATE;
  v_i INT;
  v_total_disbursed NUMERIC(12, 2);
  v_total_recovered NUMERIC(12, 2);
BEGIN
  -- Get system limits
  SELECT total_fund, max_per_cohort INTO v_total_fund, v_max_per_cohort FROM system_config WHERE id = 1;

  -- Check beneficiary cohort & existing loans
  SELECT cohort INTO v_beneficiary_cohort FROM beneficiaries WHERE id = p_beneficiary_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Beneficiary not found.';
  END IF;

  IF EXISTS (SELECT 1 FROM loans WHERE beneficiary_id = p_beneficiary_id AND status = 'Active') THEN
    RAISE EXCEPTION 'Beneficiary already has an active loan.';
  END IF;

  -- Calculate Available Cash Pool
  SELECT COALESCE(SUM(principal_amount), 0) INTO v_total_disbursed FROM loans;
  SELECT COALESCE(SUM(amount_paid), 0) INTO v_total_recovered FROM repayments;
  v_available_cash := v_total_fund - v_total_disbursed + v_total_recovered;

  IF v_available_cash < p_principal THEN
    RAISE EXCEPTION 'Insufficient fund balance in cash pool. Available: ₦%, Required: ₦%', v_available_cash, p_principal;
  END IF;

  -- Generate unique Loan Code
  v_loan_code := 'LN-' || FLOOR(1000 + RANDOM() * 8999)::TEXT;

  -- Calculate EMI & Fees
  v_admin_fee := ROUND((p_principal * (p_admin_fee_rate / 100.0)), 2);
  v_monthly_emi := ROUND((p_principal / p_tenure_months), 2);

  -- Insert Loan Record
  INSERT INTO loans (
    loan_code, beneficiary_id, principal_amount, tenure_months,
    admin_fee_rate, admin_fee_amount, monthly_installment, grace_period_days,
    disbursement_date, status
  ) VALUES (
    v_loan_code, p_beneficiary_id, p_principal, p_tenure_months,
    p_admin_fee_rate, v_admin_fee, v_monthly_emi, p_grace_days,
    CURRENT_DATE, 'Active'
  ) RETURNING id INTO v_loan_id;

  -- Generate 6-Month Amortization Schedule with 14-Day Grace Period
  v_grace_end_date := CURRENT_DATE + (p_grace_days || ' days')::INTERVAL;

  FOR v_i IN 1..p_tenure_months LOOP
    -- Add months after grace period
    v_due_date := (v_grace_end_date + (v_i || ' month')::INTERVAL)::DATE;
    
    INSERT INTO repayments (
      loan_id, installment_no, due_date, amount_due, amount_paid, status
    ) VALUES (
      v_loan_id, v_i, v_due_date, v_monthly_emi, 0.00, 'Pending'
    );
  END LOOP;

  RETURN v_loan_id;
END;
$$;


-- B. RECORD REPAYMENT FUNCTION (Records full/partial payment & auto-completes loan)
CREATE OR REPLACE FUNCTION record_repayment(
  p_repayment_id UUID,
  p_amount_paid NUMERIC,
  p_payment_method payment_method DEFAULT 'Bank Transfer',
  p_reference_no TEXT DEFAULT NULL,
  p_notes TEXT DEFAULT NULL
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_loan_id UUID;
  v_amount_due NUMERIC(12, 2);
  v_curr_paid NUMERIC(12, 2);
  v_new_paid NUMERIC(12, 2);
  v_new_status repayment_status;
  v_unpaid_count INT;
BEGIN
  SELECT loan_id, amount_due, amount_paid INTO v_loan_id, v_amount_due, v_curr_paid
  FROM repayments WHERE id = p_repayment_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Repayment record not found.';
  END IF;

  v_new_paid := v_curr_paid + p_amount_paid;

  IF v_new_paid >= v_amount_due THEN
    v_new_status := 'Paid';
  ELSE
    v_new_status := 'Partial';
  END IF;

  UPDATE repayments
  SET amount_paid = v_new_paid,
      status = v_new_status,
      paid_date = CURRENT_DATE,
      payment_method = p_payment_method,
      reference_no = p_reference_no,
      notes = p_notes
  WHERE id = p_repayment_id;

  -- Check if all installments for this loan are now fully paid
  SELECT COUNT(*) INTO v_unpaid_count
  FROM repayments
  WHERE loan_id = v_loan_id AND status != 'Paid';

  IF v_unpaid_count = 0 THEN
    UPDATE loans SET status = 'Completed' WHERE id = v_loan_id;
  END IF;
END;
$$;


-- C. OVERDUE DETECTION FUNCTION
CREATE OR REPLACE FUNCTION mark_overdue_repayments()
RETURNS INT
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_count INT;
BEGIN
  WITH updated AS (
    UPDATE repayments
    SET status = 'Overdue'
    WHERE status IN ('Pending', 'Partial')
      AND due_date < CURRENT_DATE
    RETURNING id
  )
  SELECT COUNT(*) INTO v_count FROM updated;
  
  RETURN v_count;
END;
$$;

-- =============================================================================
-- 9. ANALYTICAL VIEWS FOR REAL-TIME DASHBOARD
-- =============================================================================

-- View 1: Revolving Fund Summary Metrics
CREATE OR REPLACE VIEW v_fund_summary AS
WITH loan_stats AS (
  SELECT
    COALESCE(SUM(principal_amount), 0) AS total_disbursed,
    COUNT(CASE WHEN status = 'Active' THEN 1 END) AS active_loans_count,
    COUNT(CASE WHEN status = 'Completed' THEN 1 END) AS completed_loans_count
  FROM loans
),
repayment_stats AS (
  SELECT
    COALESCE(SUM(amount_paid), 0) AS total_recovered,
    COUNT(CASE WHEN status = 'Overdue' THEN 1 END) AS overdue_count
  FROM repayments
),
config AS (
  SELECT total_fund FROM system_config WHERE id = 1
)
SELECT
  c.total_fund,
  l.total_disbursed,
  r.total_recovered,
  (l.total_disbursed - r.total_recovered) AS active_capital_outstanding,
  (c.total_fund - l.total_disbursed + r.total_recovered) AS available_cash_pool,
  l.active_loans_count,
  l.completed_loans_count,
  r.overdue_count AS overdue_installments_count
FROM config c, loan_stats l, repayment_stats r;


-- View 2: Beneficiary Loan Portfolio Summary
CREATE OR REPLACE VIEW v_loan_portfolio AS
SELECT
  b.id AS beneficiary_id,
  b.beneficiary_code,
  b.name AS beneficiary_name,
  b.phone,
  b.business_type,
  b.cohort,
  b.guarantor_name,
  b.guarantor_phone,
  l.id AS loan_id,
  l.loan_code,
  l.principal_amount,
  l.monthly_installment,
  l.disbursement_date,
  l.status AS loan_status,
  COALESCE(SUM(r.amount_paid), 0) AS total_paid,
  (l.principal_amount - COALESCE(SUM(r.amount_paid), 0)) AS balance_remaining
FROM beneficiaries b
LEFT JOIN loans l ON b.id = l.beneficiary_id
LEFT JOIN repayments r ON l.id = r.loan_id
GROUP BY b.id, b.beneficiary_code, b.name, b.phone, b.business_type, b.cohort, b.guarantor_name, b.guarantor_phone, l.id, l.loan_code, l.principal_amount, l.monthly_installment, l.disbursement_date, l.status;


-- =============================================================================
-- 10. ROW LEVEL SECURITY (RLS) POLICIES
-- =============================================================================
ALTER TABLE beneficiaries ENABLE ROW LEVEL SECURITY;
ALTER TABLE loans ENABLE ROW LEVEL SECURITY;
ALTER TABLE repayments ENABLE ROW LEVEL SECURITY;
ALTER TABLE system_config ENABLE ROW LEVEL SECURITY;

-- Allow authenticated users / service role full access
CREATE POLICY "Allow authenticated read/write on beneficiaries" ON beneficiaries FOR ALL USING (auth.role() = 'authenticated' OR auth.role() = 'service_role');
CREATE POLICY "Allow authenticated read/write on loans" ON loans FOR ALL USING (auth.role() = 'authenticated' OR auth.role() = 'service_role');
CREATE POLICY "Allow authenticated read/write on repayments" ON repayments FOR ALL USING (auth.role() = 'authenticated' OR auth.role() = 'service_role');
CREATE POLICY "Allow authenticated read on system_config" ON system_config FOR SELECT USING (auth.role() = 'authenticated' OR auth.role() = 'service_role');
