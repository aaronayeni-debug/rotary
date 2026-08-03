"""
Rotary Club of Lekki Phase 1 - Microcredit Revolving Fund Portal
Lightweight Single-File Flask + SQLite Application
Run: pip install Flask Flask-SQLAlchemy
Then: python app.py -> http://127.0.0.1:5000
"""

from datetime import datetime, timedelta
from flask import Flask, flash, redirect, render_template_string, request, url_for
from flask_sqlalchemy import SQLAlchemy

app = Flask(__name__)
app.config["SQLALCHEMY_DATABASE_URI"] = "sqlite:///rotary_lekki_microcredit.db"
app.config["SECRET_KEY"] = "rotary-club-lekki-phase-1-revolving-fund-secret-2026"
db = SQLAlchemy(app)

TOTAL_REVOLVING_FUND = 2000000.0  # ₦2,000,000 NGN
MAX_PER_COHORT = 5  # Max 5 beneficiaries per cohort

# --- Database Models ---

class Beneficiary(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    beneficiary_code = db.Column(db.String(20), unique=True, nullable=False)
    name = db.Column(db.String(100), nullable=False)
    phone = db.Column(db.String(20), nullable=False)
    business_type = db.Column(db.String(100), nullable=False)
    address = db.Column(db.String(200), nullable=False)
    cohort = db.Column(db.Integer, nullable=False)  # 1, 2, 3, or 4
    guarantor_name = db.Column(db.String(100), nullable=False)
    guarantor_phone = db.Column(db.String(20), nullable=False)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    loans = db.relationship("Loan", backref="beneficiary", lazy=True)

class Loan(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    loan_code = db.Column(db.String(20), unique=True, nullable=False)
    beneficiary_id = db.Column(db.Integer, db.ForeignKey("beneficiary.id"), nullable=False)
    amount = db.Column(db.Float, nullable=False, default=100000.0)
    tenure_months = db.Column(db.Integer, nullable=False, default=6)
    grace_period_days = db.Column(db.Integer, nullable=False, default=14)
    monthly_installment = db.Column(db.Float, nullable=False)
    disbursement_date = db.Column(db.Date, nullable=False, default=datetime.utcnow)
    status = db.Column(db.String(20), default="Active")  # Active, Completed, Defaulted
    repayments = db.relationship("Repayment", backref="loan", cascade="all, delete-orphan", lazy=True)

class Repayment(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    loan_id = db.Column(db.Integer, db.ForeignKey("loan.id"), nullable=False)
    installment_no = db.Column(db.Integer, nullable=False)
    due_date = db.Column(db.Date, nullable=False)
    amount_due = db.Column(db.Float, nullable=False)
    amount_paid = db.Column(db.Float, default=0.0)
    paid_date = db.Column(db.Date, nullable=True)
    payment_method = db.Column(db.String(50), nullable=True)
    status = db.Column(db.String(20), default="Pending")  # Pending, Paid, Partial, Overdue

# --- Helper Functions ---

def scan_overdue_repayments():
    """Scans and updates past-due pending/partial installments to Overdue status."""
    today = datetime.utcnow().date()
    repayments = Repayment.query.filter(Repayment.status.in_(["Pending", "Partial"]), Repayment.due_date < today).all()
    for rep in repayments:
        rep.status = "Overdue"
    if repayments:
        db.session.commit()

def calculate_fund_metrics():
    """Calculates active capital, total recovered, and available cash pool."""
    loans = Loan.query.all()
    total_disbursed = sum(l.amount for l in loans)
    
    repayments = Repayment.query.all()
    total_recovered = sum(r.amount_paid for r in repayments)
    
    active_capital_outstanding = max(0.0, total_disbursed - total_recovered)
    available_cash_pool = TOTAL_REVOLVING_FUND - total_disbursed + total_recovered
    
    active_loans_count = Loan.query.filter_by(status="Active").count()
    completed_loans_count = Loan.query.filter_by(status="Completed").count()
    
    return {
        "total_fund": TOTAL_REVOLVING_FUND,
        "total_disbursed": total_disbursed,
        "total_recovered": total_recovered,
        "active_capital": active_capital_outstanding,
        "available_cash": available_cash_pool,
        "active_loans": active_loans_count,
        "completed_loans": completed_loans_count
    }

# --- HTML Templates (Embedded Bootstrap 5) ---

BASE_LAYOUT = """
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Rotary Lekki Phase 1 - Microcredit Portal</title>
    <link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.2/dist/css/bootstrap.min.css" rel="stylesheet">
    <style>
        .card-stat { border-radius: 12px; border: none; box-shadow: 0 4px 12px rgba(0,0,0,0.05); }
        .badge-active { background-color: #22c55e; }
        .badge-pending { background-color: #f59e0b; color: #fff; }
        .badge-overdue { background-color: #ef4444; }
    </style>
</head>
<body class="bg-light">
    <nav class="navbar navbar-expand-lg navbar-dark bg-primary shadow-sm py-3">
        <div class="container">
            <a class="navbar-brand fw-bold" href="{{ url_for('index') }}">
                ⚙️ Rotary Club of Lekki Phase 1 | Microcredit Portal
            </a>
            <div class="navbar-nav ms-auto">
                <a class="nav-link active" href="{{ url_for('index') }}">Dashboard</a>
                <a class="nav-link text-white bg-white bg-opacity-20 px-3 rounded-pill ms-2" href="{{ url_for('add_beneficiary') }}">+ Register Beneficiary</a>
            </div>
        </div>
    </nav>
    <div class="container my-4">
        {% with messages = get_flashed_messages(with_categories=true) %}
            {% if messages %}
                {% for category, message in messages %}
                    <div class="alert alert-{{ 'success' if category == 'success' else 'danger' }} alert-dismissible fade show shadow-sm" role="alert">
                        {{ message }}
                        <button type="button" class="btn-close" data-bs-dismiss="alert"></button>
                    </div>
                {% endfor %}
            {% endif %}
        {% endwith %}
        {% block content %}{% endblock %}
    </div>
    <script src="https://cdn.jsdelivr.net/npm/bootstrap@5.3.2/dist/js/bootstrap.bundle.min.js"></script>
</body>
</html>
"""

INDEX_TEMPLATE = BASE_LAYOUT.replace("{% block content %}{% endblock %}", """
<div class="row g-3 mb-4">
    <div class="col-md-3">
        <div class="card card-stat p-3 bg-white border-start border-primary border-4">
            <span class="text-muted small">Total Revolving Fund</span>
            <h3 class="fw-bold text-primary mb-0">₦{{ "%.2f"|format(metrics.total_fund) }}</h3>
        </div>
    </div>
    <div class="col-md-3">
        <div class="card card-stat p-3 bg-white border-start border-warning border-4">
            <span class="text-muted small">Active Capital Outstanding</span>
            <h3 class="fw-bold text-warning mb-0">₦{{ "%.2f"|format(metrics.active_capital) }}</h3>
        </div>
    </div>
    <div class="col-md-3">
        <div class="card card-stat p-3 bg-white border-start border-success border-4">
            <span class="text-muted small">Total Recovered</span>
            <h3 class="fw-bold text-success mb-0">₦{{ "%.2f"|format(metrics.total_recovered) }}</h3>
        </div>
    </div>
    <div class="col-md-3">
        <div class="card card-stat p-3 bg-white border-start border-info border-4">
            <span class="text-muted small">Available Cash Pool</span>
            <h3 class="fw-bold text-info mb-0">₦{{ "%.2f"|format(metrics.available_cash) }}</h3>
        </div>
    </div>
</div>

<div class="card card-stat mb-4">
    <div class="card-header bg-white py-3 d-flex justify-content-between align-items-center">
        <h5 class="mb-0 fw-bold text-dark">Beneficiary Loan Portfolio</h5>
        <a href="{{ url_for('add_beneficiary') }}" class="btn btn-primary btn-sm">+ Register Beneficiary</a>
    </div>
    <div class="card-body p-0 table-responsive">
        <table class="table table-hover align-middle mb-0">
            <thead class="table-light">
                <tr>
                    <th class="ps-3">Code</th>
                    <th>Beneficiary Name</th>
                    <th>Business Type</th>
                    <th>Cohort</th>
                    <th>Loan Principal</th>
                    <th>Status</th>
                    <th class="text-end pe-3">Action</th>
                </tr>
            </thead>
            <tbody>
                {% for b in beneficiaries %}
                <tr>
                    <td class="ps-3 fw-bold text-secondary">{{ b.beneficiary_code }}</td>
                    <td>
                        <strong>{{ b.name }}</strong><br>
                        <small class="text-muted">{{ b.phone }}</small>
                    </td>
                    <td>{{ b.business_type }}</td>
                    <td><span class="badge bg-secondary">Cohort {{ b.cohort }}</span></td>
                    <td>₦100,000.00</td>
                    <td>
                        {% if b.loans %}
                            {% set l = b.loans[0] %}
                            <span class="badge {{ 'badge-active' if l.status == 'Active' else ('bg-secondary' if l.status == 'Completed' else 'badge-overdue') }}">{{ l.status }}</span>
                        {% else %}
                            <span class="badge badge-pending">Pending Disburse</span>
                        {% endif %}
                    </td>
                    <td class="text-end pe-3">
                        {% if b.loans %}
                            <a href="{{ url_for('view_loan', loan_id=b.loans[0].id) }}" class="btn btn-sm btn-outline-primary">View Schedule</a>
                        {% else %}
                            <form action="{{ url_for('disburse_loan', beneficiary_id=b.id) }}" method="POST" class="d-inline">
                                <button type="submit" class="btn btn-sm btn-success" {% if metrics.available_cash < 100000 %}disabled title="Insufficient Cash Pool"{% endif %}>
                                    Disburse ₦100k
                                </button>
                            </form>
                        {% endif %}
                    </td>
                </tr>
                {% else %}
                <tr>
                    <td colspan="7" class="text-center text-muted py-5">No beneficiaries registered yet.</td>
                </tr>
                {% endfor %}
            </tbody>
        </table>
    </div>
</div>
""")

ADD_BENEFICIARY_TEMPLATE = BASE_LAYOUT.replace("{% block content %}{% endblock %}", """
<div class="row justify-content-center">
    <div class="col-md-7">
        <div class="card card-stat p-4">
            <h4 class="fw-bold text-primary mb-3">Register Beneficiary</h4>
            <form method="POST">
                <div class="row g-3 mb-3">
                    <div class="col-md-6">
                        <label class="form-label font-weight-bold">Full Name</label>
                        <input type="text" name="name" class="form-control" placeholder="e.g. Amina Bello" required>
                    </div>
                    <div class="col-md-6">
                        <label class="form-label">Phone Number</label>
                        <input type="text" name="phone" class="form-control" placeholder="+234 800 000 0000" required>
                    </div>
                </div>
                <div class="mb-3">
                    <label class="form-label">Business Description</label>
                    <input type="text" name="business_type" class="form-control" placeholder="e.g. Fashion & Tailoring Services" required>
                </div>
                <div class="mb-3">
                    <label class="form-label">Business Address</label>
                    <input type="text" name="address" class="form-control" placeholder="e.g. Jakande Market, Lekki Phase 1" required>
                </div>
                <div class="mb-3">
                    <label class="form-label">Cohort Assignment (Max 5 per cohort)</label>
                    <select name="cohort" class="form-select" required>
                        <option value="1">Cohort 1 (Month 1 Disburse)</option>
                        <option value="2">Cohort 2 (Month 2 Disburse)</option>
                        <option value="3">Cohort 3 (Month 3 Disburse)</option>
                        <option value="4">Cohort 4 (Month 4 Disburse)</option>
                    </select>
                </div>
                <hr class="my-4">
                <h6 class="fw-bold text-secondary mb-3">Guarantor Information</h6>
                <div class="row g-3 mb-3">
                    <div class="col-md-6">
                        <label class="form-label">Guarantor Name</label>
                        <input type="text" name="guarantor_name" class="form-control" required>
                    </div>
                    <div class="col-md-6">
                        <label class="form-label">Guarantor Phone</label>
                        <input type="text" name="guarantor_phone" class="form-control" required>
                    </div>
                </div>
                <button type="submit" class="btn btn-primary w-100 py-2 fw-bold">Save Beneficiary</button>
            </form>
        </div>
    </div>
</div>
""")

VIEW_LOAN_TEMPLATE = BASE_LAYOUT.replace("{% block content %}{% endblock %}", """
<div class="mb-3">
    <a href="{{ url_for('index') }}" class="btn btn-outline-secondary btn-sm">&larr; Back to Dashboard</a>
</div>
<div class="card card-stat p-4 mb-4">
    <div class="d-flex justify-content-between align-items-start">
        <div>
            <h3 class="fw-bold text-primary mb-1">{{ loan.beneficiary.name }}</h3>
            <p class="text-muted mb-0">{{ loan.beneficiary.business_type }} | Phone: {{ loan.beneficiary.phone }}</p>
            <p class="text-muted small">Guarantor: {{ loan.beneficiary.guarantor_name }} ({{ loan.beneficiary.guarantor_phone }})</p>
        </div>
        <span class="badge bg-success fs-6">{{ loan.status }}</span>
    </div>
    <hr>
    <div class="row text-center">
        <div class="col-md-3">
            <span class="text-muted small">Principal Amount</span>
            <h5 class="fw-bold text-dark">₦{{ "%.2f"|format(loan.amount) }}</h5>
        </div>
        <div class="col-md-3">
            <span class="text-muted small">Tenure & Grace</span>
            <h5 class="fw-bold text-dark">6 Months (14 Days Grace)</h5>
        </div>
        <div class="col-md-3">
            <span class="text-muted small">Monthly Installment</span>
            <h5 class="fw-bold text-primary">₦{{ "%.2f"|format(loan.monthly_installment) }}</h5>
        </div>
        <div class="col-md-3">
            <span class="text-muted small">Disbursement Date</span>
            <h5 class="fw-bold text-dark">{{ loan.disbursement_date }}</h5>
        </div>
    </div>
</div>

<div class="card card-stat">
    <div class="card-header bg-white py-3">
        <h5 class="mb-0 fw-bold">6-Month Amortization & Repayment Schedule</h5>
    </div>
    <div class="card-body p-0 table-responsive">
        <table class="table table-bordered align-middle mb-0">
            <thead class="table-light">
                <tr>
                    <th class="ps-3">Installment</th>
                    <th>Due Date</th>
                    <th>Amount Due</th>
                    <th>Amount Paid</th>
                    <th>Status</th>
                    <th class="text-end pe-3">Action</th>
                </tr>
            </thead>
            <tbody>
                {% for rep in loan.repayments %}
                <tr>
                    <td class="ps-3 fw-bold">#{{ rep.installment_no }}</td>
                    <td>{{ rep.due_date }}</td>
                    <td>₦{{ "%.2f"|format(rep.amount_due) }}</td>
                    <td>₦{{ "%.2f"|format(rep.amount_paid) }}</td>
                    <td>
                        <span class="badge {{ 'badge-active' if rep.status == 'Paid' else ('badge-overdue' if rep.status == 'Overdue' else 'badge-pending') }}">
                            {{ rep.status }}
                        </span>
                    </td>
                    <td class="text-end pe-3">
                        {% if rep.status != 'Paid' %}
                        <form action="{{ url_for('record_payment', repayment_id=rep.id) }}" method="POST" class="d-inline-flex gap-2">
                            <input type="number" step="0.01" name="amount" value="{{ '%.2f'|format(rep.amount_due - rep.amount_paid) }}" class="form-control form-control-sm" style="width: 110px;" required>
                            <button type="submit" class="btn btn-sm btn-success">Pay</button>
                        </form>
                        {% else %}
                        <span class="text-success small fw-bold">✓ Settled</span>
                        {% endif %}
                    </td>
                </tr>
                {% endfor %}
            </tbody>
        </table>
    </div>
</div>
""")

# --- Routes ---

@app.route("/")
def index():
    scan_overdue_repayments()
    beneficiaries = Beneficiary.query.order_by(Beneficiary.created_at.desc()).all()
    metrics = calculate_fund_metrics()
    return render_template_string(INDEX_TEMPLATE, beneficiaries=beneficiaries, metrics=metrics)

@app.route("/beneficiary/add", methods=["GET", "POST"])
def add_beneficiary():
    if request.method == "POST":
        cohort = int(request.form["cohort"])
        
        # Enforce Cohort Limit (Max 5)
        existing_count = Beneficiary.query.filter_by(cohort=cohort).count()
        if existing_count >= MAX_PER_COHORT:
            flash(f"Cohort {cohort} has reached its maximum limit of {MAX_PER_COHORT} beneficiaries.", "danger")
            return redirect(url_for("add_beneficiary"))

        code = f"BEN-{100 + Beneficiary.query.count() + 1}"
        b = Beneficiary(
            beneficiary_code=code,
            name=request.form["name"],
            phone=request.form["phone"],
            business_type=request.form["business_type"],
            address=request.form["address"],
            cohort=cohort,
            guarantor_name=request.form["guarantor_name"],
            guarantor_phone=request.form["guarantor_phone"],
        )
        db.session.add(b)
        db.session.commit()
        flash(f"Beneficiary {b.name} registered successfully in Cohort {cohort}!", "success")
        return redirect(url_for("index"))
        
    return render_template_string(ADD_BENEFICIARY_TEMPLATE)

@app.route("/loan/disburse/<int:beneficiary_id>", methods=["POST"])
def disburse_loan(beneficiary_id):
    b = Beneficiary.query.get_or_404(beneficiary_id)
    
    # Check Fund Balance
    metrics = calculate_fund_metrics()
    amount = 100000.0
    if metrics["available_cash"] < amount:
        flash(f"Cannot disburse loan. Available cash pool (₦{metrics['available_cash']:.2f}) is below ₦100,000.", "danger")
        return redirect(url_for("index"))

    # Create Loan
    loan_code = f"LN-{1000 + Loan.query.count() + 1}"
    tenure = 6
    grace_days = 14
    emi = amount / tenure

    disbursement_date = datetime.utcnow().date()
    loan = Loan(
        loan_code=loan_code,
        beneficiary_id=b.id,
        amount=amount,
        tenure_months=tenure,
        grace_period_days=grace_days,
        monthly_installment=emi,
        disbursement_date=disbursement_date,
        status="Active"
    )
    db.session.add(loan)
    db.session.commit()

    # Generate 6-Month Schedule with 14-Day Grace Period
    # Installment 1 Due = Disbursement + 14 Days Grace + 30 Days (1st Month)
    grace_end_date = disbursement_date + timedelta(days=grace_days)
    for i in range(1, tenure + 1):
        due_date = grace_end_date + timedelta(days=30 * i)
        repayment = Repayment(
            loan_id=loan.id,
            installment_no=i,
            due_date=due_date,
            amount_due=emi,
            amount_paid=0.0,
            status="Pending"
        )
        db.session.add(repayment)

    db.session.commit()
    flash(f"Loan of ₦100,000 disbursed to {b.name}. 6-month amortization schedule created with 14-day grace period.", "success")
    return redirect(url_for("index"))

@app.route("/loan/<int:loan_id>")
def view_loan(loan_id):
    scan_overdue_repayments()
    loan = Loan.query.get_or_404(loan_id)
    return render_template_string(VIEW_LOAN_TEMPLATE, loan=loan)

@app.route("/repayment/pay/<int:repayment_id>", methods=["POST"])
def record_payment(repayment_id):
    repayment = Repayment.query.get_or_404(repayment_id)
    paid_amount = float(request.form["amount"])

    repayment.amount_paid += paid_amount
    repayment.paid_date = datetime.utcnow().date()

    if repayment.amount_paid >= repayment.amount_due:
        repayment.status = "Paid"
    else:
        repayment.status = "Partial"

    # Check if all loan repayments are complete
    unpaid_repayments = Repayment.query.filter(Repayment.loan_id == repayment.loan_id, Repayment.status != "Paid").count()
    if unpaid_repayments == 0:
        loan = Loan.query.get(repayment.loan_id)
        loan.status = "Completed"
        flash(f"Loan #{loan.loan_code} has been fully repaid and marked Completed!", "success")
    else:
        flash("Repayment recorded successfully.", "success")

    db.session.commit()
    return redirect(url_for("view_loan", loan_id=repayment.loan_id))

if __name__ == "__main__":
    with app.app_context():
        db.create_all()
    app.run(debug=True, port=5000)
