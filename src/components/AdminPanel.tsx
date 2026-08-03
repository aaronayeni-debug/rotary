import React, { useState, useEffect, useCallback } from 'react';
import {
  ShieldCheck,
  Trash2,
  RefreshCw,
  AlertTriangle,
  CheckSquare,
  Square,
  Eye,
  EyeOff,
  Lock,
  Users,
  Banknote,
  X,
  Search,
  ChevronDown,
  ChevronRight,
} from 'lucide-react';
import { Beneficiary, Loan } from '../types/microcredit';
import { formatNGN } from '../utils/calculator';
import { supabase } from '../utils/supabaseClient';

interface AdminPanelProps {
  beneficiaries: Beneficiary[];
  loans: Loan[];
  onRefresh: () => void;
  isSuperAdmin: boolean;
  setIsSuperAdmin: (val: boolean) => void;
}

type ActiveSection = 'beneficiaries' | 'loans';

export const AdminPanel: React.FC<AdminPanelProps> = ({
  beneficiaries,
  loans,
  onRefresh,
  isSuperAdmin,
  setIsSuperAdmin,
}) => {
  // Auth state
  const [email, setEmail] = useState('');
  const [emailError, setEmailError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Section
  const [activeSection, setActiveSection] = useState<ActiveSection>('beneficiaries');

  // Search
  const [searchBen, setSearchBen] = useState('');
  const [searchLoan, setSearchLoan] = useState('');

  // Selections
  const [selectedBenIds, setSelectedBenIds] = useState<Set<string>>(new Set());
  const [selectedLoanIds, setSelectedLoanIds] = useState<Set<string>>(new Set());

  // Confirm delete modal
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [deleteSuccess, setDeleteSuccess] = useState<string | null>(null);

  // Expanded beneficiary rows to show loans
  const [expandedBenIds, setExpandedBenIds] = useState<Set<string>>(new Set());

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) {
      setEmailError('Please enter an email address.');
      return;
    }
    setIsSubmitting(true);
    setEmailError('');
    try {
      const { data, error } = await supabase
        .from('portal_admins')
        .select('*')
        .eq('email', email.trim().toLowerCase())
        .eq('is_active', true)
        .maybeSingle();

      if (error) {
        throw error;
      }

      if (data) {
        setIsSuperAdmin(true);
        setEmailError('');
      } else {
        setEmailError('Unauthorized. Email not registered or inactive.');
      }
    } catch (err: any) {
      console.error(err);
      setEmailError('Error checking authorization. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const filteredBeneficiaries = beneficiaries.filter((b) => {
    const q = searchBen.toLowerCase();
    return (
      b.name.toLowerCase().includes(q) ||
      b.id.toLowerCase().includes(q) ||
      b.phone.includes(q) ||
      b.businessType.toLowerCase().includes(q)
    );
  });

  const filteredLoans = loans.filter((l) => {
    const q = searchLoan.toLowerCase();
    const ben = beneficiaries.find((b) => b.id === l.beneficiaryId);
    return (
      l.id.toLowerCase().includes(q) ||
      (ben?.name.toLowerCase().includes(q) ?? false) ||
      l.status.toLowerCase().includes(q)
    );
  });

  // ---- Selection helpers ----
  const toggleBen = (id: string) => {
    setSelectedBenIds((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  };

  const toggleAllBen = () => {
    if (selectedBenIds.size === filteredBeneficiaries.length) {
      setSelectedBenIds(new Set());
    } else {
      setSelectedBenIds(new Set(filteredBeneficiaries.map((b) => b.id)));
    }
  };

  const toggleLoan = (id: string) => {
    setSelectedLoanIds((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  };

  const toggleAllLoans = () => {
    if (selectedLoanIds.size === filteredLoans.length) {
      setSelectedLoanIds(new Set());
    } else {
      setSelectedLoanIds(new Set(filteredLoans.map((l) => l.id)));
    }
  };

  const toggleExpandBen = (id: string) => {
    setExpandedBenIds((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  };

  // ---- Delete logic ----
  const handleDelete = async () => {
    setIsDeleting(true);
    setDeleteError(null);
    setDeleteSuccess(null);

    try {
      if (activeSection === 'beneficiaries' && selectedBenIds.size > 0) {
        const ids = Array.from(selectedBenIds);

        // First delete all repayments for loans belonging to these beneficiaries
        const relatedLoanIds = loans
          .filter((l) => ids.includes(l.beneficiaryId))
          .map((l) => l.id);

        if (relatedLoanIds.length > 0) {
          const { error: repErr } = await supabase
            .from('portal_repayments')
            .delete()
            .in('loan_id', relatedLoanIds);
          if (repErr) throw new Error(`Repayments delete failed: ${repErr.message}`);

          const { error: loanErr } = await supabase
            .from('portal_loans')
            .delete()
            .in('id', relatedLoanIds);
          if (loanErr) throw new Error(`Loans delete failed: ${loanErr.message}`);
        }

        const { error: benErr } = await supabase
          .from('portal_beneficiaries')
          .delete()
          .in('id', ids);
        if (benErr) throw new Error(`Beneficiaries delete failed: ${benErr.message}`);

        setDeleteSuccess(`Successfully deleted ${ids.length} beneficiar${ids.length > 1 ? 'ies' : 'y'} and all associated loans/repayments.`);
        setSelectedBenIds(new Set());
      }

      if (activeSection === 'loans' && selectedLoanIds.size > 0) {
        const ids = Array.from(selectedLoanIds);

        const { error: repErr } = await supabase
          .from('portal_repayments')
          .delete()
          .in('loan_id', ids);
        if (repErr) throw new Error(`Repayments delete failed: ${repErr.message}`);

        const { error: loanErr } = await supabase
          .from('portal_loans')
          .delete()
          .in('id', ids);
        if (loanErr) throw new Error(`Loans delete failed: ${loanErr.message}`);

        setDeleteSuccess(`Successfully deleted ${ids.length} loan${ids.length > 1 ? 's' : ''} and all associated repayments.`);
        setSelectedLoanIds(new Set());
      }

      setConfirmOpen(false);
      onRefresh();
    } catch (err: any) {
      setDeleteError(err.message || 'An error occurred during deletion.');
    } finally {
      setIsDeleting(false);
    }
  };

  const selectedCount =
    activeSection === 'beneficiaries' ? selectedBenIds.size : selectedLoanIds.size;

  // ---- Email Login Screen ----
  if (!isSuperAdmin) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center py-12 animate-fadeIn">
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xl p-8 w-full max-w-sm text-center">
          <div className="w-16 h-16 rounded-2xl bg-[#00246B] flex items-center justify-center mx-auto mb-5 shadow-lg">
            <Lock className="w-8 h-8 text-amber-400" />
          </div>
          <h2 className="text-xl font-black text-slate-900 mb-1">Superadmin Access</h2>
          <p className="text-xs text-slate-500 mb-6">
            Enter your administrator email to access the admin console.
          </p>

          <form onSubmit={handleEmailSubmit} className="space-y-3 text-left">
            <div>
              <label htmlFor="admin-email" className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                Email Address
              </label>
              <input
                id="admin-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@rotarylekki.org"
                className="w-full bg-slate-50 border border-slate-300 rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-blue-600 outline-none font-medium"
                autoFocus
                disabled={isSubmitting}
              />
            </div>
            {emailError && (
              <p className="text-xs text-rose-600 font-semibold flex items-center justify-start gap-1">
                <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                {emailError}
              </p>
            )}
            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-3 bg-[#00246B] hover:bg-blue-900 disabled:bg-slate-300 disabled:text-slate-500 text-white font-bold rounded-xl shadow-md transition-all text-sm cursor-pointer flex items-center justify-center gap-2"
            >
              {isSubmitting ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  Verifying...
                </>
              ) : (
                'Unlock Admin Console'
              )}
            </button>
          </form>
        </div>
      </div>
    );
  }

  // ---- Admin Console ----
  return (
    <div className="space-y-6 animate-fadeIn">
      {/* Header */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <span className="text-[10px] font-bold uppercase tracking-wider bg-rose-100 text-rose-800 px-2.5 py-0.5 rounded-md border border-rose-200">
            Superadmin Console
          </span>
          <h2 className="text-xl font-black text-slate-900 mt-1 flex items-center gap-2">
            <ShieldCheck className="w-6 h-6 text-[#00246B]" />
            Database Administration
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Select and delete records in bulk. All deletions are permanent and cascade to related data.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={onRefresh}
            className="flex items-center gap-2 px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl transition-all cursor-pointer"
          >
            <RefreshCw className="w-4 h-4" />
            Refresh Data
          </button>
          <button
            onClick={() => setIsSuperAdmin(false)}
            className="flex items-center gap-2 px-4 py-2 bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold text-xs rounded-xl border border-rose-200 transition-all cursor-pointer"
          >
            <Lock className="w-4 h-4" />
            Lock
          </button>
        </div>
      </div>

      {/* Section Tabs */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="flex border-b border-slate-200">
          <button
            onClick={() => setActiveSection('beneficiaries')}
            className={`flex items-center gap-2 px-5 py-3.5 text-xs font-bold transition-all cursor-pointer border-b-2 ${
              activeSection === 'beneficiaries'
                ? 'border-[#00246B] text-[#00246B] bg-blue-50/50'
                : 'border-transparent text-slate-500 hover:text-slate-800 hover:bg-slate-50'
            }`}
          >
            <Users className="w-4 h-4" />
            Beneficiaries
            <span className="ml-1 bg-slate-100 text-slate-600 text-[10px] font-bold px-1.5 py-0.5 rounded-md">
              {beneficiaries.length}
            </span>
          </button>
          <button
            onClick={() => setActiveSection('loans')}
            className={`flex items-center gap-2 px-5 py-3.5 text-xs font-bold transition-all cursor-pointer border-b-2 ${
              activeSection === 'loans'
                ? 'border-[#00246B] text-[#00246B] bg-blue-50/50'
                : 'border-transparent text-slate-500 hover:text-slate-800 hover:bg-slate-50'
            }`}
          >
            <Banknote className="w-4 h-4" />
            Loans
            <span className="ml-1 bg-slate-100 text-slate-600 text-[10px] font-bold px-1.5 py-0.5 rounded-md">
              {loans.length}
            </span>
          </button>
        </div>

        {/* Toolbar */}
        <div className="px-5 py-3 border-b border-slate-100 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
          <div className="relative w-full sm:w-72">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              value={activeSection === 'beneficiaries' ? searchBen : searchLoan}
              onChange={(e) =>
                activeSection === 'beneficiaries'
                  ? setSearchBen(e.target.value)
                  : setSearchLoan(e.target.value)
              }
              placeholder={`Search ${activeSection}...`}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-4 py-2 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>

          {selectedCount > 0 && (
            <button
              onClick={() => setConfirmOpen(true)}
              className="flex items-center gap-2 px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs rounded-xl shadow-md transition-all cursor-pointer"
            >
              <Trash2 className="w-4 h-4" />
              Delete Selected ({selectedCount})
            </button>
          )}
        </div>

        {/* Success / Error banners */}
        {deleteSuccess && (
          <div className="mx-5 mt-3 p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-xs text-emerald-800 font-semibold flex items-center justify-between gap-2">
            <span>✓ {deleteSuccess}</span>
            <button onClick={() => setDeleteSuccess(null)} className="text-emerald-600 hover:text-emerald-800 cursor-pointer">
              <X className="w-4 h-4" />
            </button>
          </div>
        )}
        {deleteError && (
          <div className="mx-5 mt-3 p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-800 font-semibold flex items-center justify-between gap-2">
            <span>⚠ {deleteError}</span>
            <button onClick={() => setDeleteError(null)} className="text-rose-600 hover:text-rose-800 cursor-pointer">
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* ---- BENEFICIARIES TABLE ---- */}
        {activeSection === 'beneficiaries' && (
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200">
                  <th className="px-4 py-3 text-left w-10">
                    <button
                      onClick={toggleAllBen}
                      className="text-slate-500 hover:text-[#00246B] cursor-pointer"
                    >
                      {selectedBenIds.size === filteredBeneficiaries.length && filteredBeneficiaries.length > 0 ? (
                        <CheckSquare className="w-4 h-4 text-[#00246B]" />
                      ) : (
                        <Square className="w-4 h-4" />
                      )}
                    </button>
                  </th>
                  <th className="px-3 py-3 text-left font-bold text-slate-600 uppercase tracking-wider">ID</th>
                  <th className="px-3 py-3 text-left font-bold text-slate-600 uppercase tracking-wider">Name</th>
                  <th className="px-3 py-3 text-left font-bold text-slate-600 uppercase tracking-wider hidden sm:table-cell">Phone</th>
                  <th className="px-3 py-3 text-left font-bold text-slate-600 uppercase tracking-wider hidden md:table-cell">Business</th>
                  <th className="px-3 py-3 text-left font-bold text-slate-600 uppercase tracking-wider">Cohort</th>
                  <th className="px-3 py-3 text-left font-bold text-slate-600 uppercase tracking-wider">Loans</th>
                  <th className="px-3 py-3 text-left font-bold text-slate-600 uppercase tracking-wider w-10"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredBeneficiaries.length === 0 && (
                  <tr>
                    <td colSpan={8} className="text-center py-8 text-slate-400 font-medium">
                      No beneficiaries found.
                    </td>
                  </tr>
                )}
                {filteredBeneficiaries.map((b) => {
                  const benLoans = loans.filter((l) => l.beneficiaryId === b.id);
                  const isExpanded = expandedBenIds.has(b.id);
                  return (
                    <React.Fragment key={b.id}>
                      <tr
                        className={`transition-colors ${
                          selectedBenIds.has(b.id)
                            ? 'bg-rose-50/60'
                            : 'hover:bg-slate-50/80'
                        }`}
                      >
                        <td className="px-4 py-3">
                          <button
                            onClick={() => toggleBen(b.id)}
                            className="text-slate-400 hover:text-[#00246B] cursor-pointer"
                          >
                            {selectedBenIds.has(b.id) ? (
                              <CheckSquare className="w-4 h-4 text-rose-600" />
                            ) : (
                              <Square className="w-4 h-4" />
                            )}
                          </button>
                        </td>
                        <td className="px-3 py-3 font-mono text-slate-500">{b.id}</td>
                        <td className="px-3 py-3 font-bold text-slate-900">{b.name}</td>
                        <td className="px-3 py-3 text-slate-500 hidden sm:table-cell font-mono">{b.phone}</td>
                        <td className="px-3 py-3 text-slate-600 hidden md:table-cell max-w-[160px] truncate">{b.businessType}</td>
                        <td className="px-3 py-3">
                          <span className="bg-amber-100 text-amber-900 font-bold text-[10px] px-2 py-0.5 rounded-md">
                            C{b.cohort}
                          </span>
                        </td>
                        <td className="px-3 py-3 text-slate-600">
                          {benLoans.length > 0 ? (
                            <span className="bg-blue-100 text-blue-900 font-bold text-[10px] px-2 py-0.5 rounded-md">
                              {benLoans.length} loan{benLoans.length > 1 ? 's' : ''}
                            </span>
                          ) : (
                            <span className="text-slate-400 text-[10px]">None</span>
                          )}
                        </td>
                        <td className="px-3 py-3">
                          {benLoans.length > 0 && (
                            <button
                              onClick={() => toggleExpandBen(b.id)}
                              className="text-slate-400 hover:text-slate-700 cursor-pointer"
                            >
                              {isExpanded ? (
                                <ChevronDown className="w-4 h-4" />
                              ) : (
                                <ChevronRight className="w-4 h-4" />
                              )}
                            </button>
                          )}
                        </td>
                      </tr>
                      {isExpanded && benLoans.map((loan) => (
                        <tr key={loan.id} className="bg-blue-50/40 border-l-4 border-blue-300">
                          <td className="px-4 py-2"></td>
                          <td className="px-3 py-2 font-mono text-[10px] text-blue-600 col-span-2">
                            ↳ {loan.id}
                          </td>
                          <td className="px-3 py-2 hidden sm:table-cell text-[10px] text-blue-700">
                            {loan.disbursementDate}
                          </td>
                          <td className="px-3 py-2 hidden md:table-cell text-[10px] font-bold text-blue-900">
                            {formatNGN(loan.amount)}
                          </td>
                          <td className="px-3 py-2 text-[10px]">
                            <span className={`font-bold px-2 py-0.5 rounded-md ${
                              loan.status === 'Active' ? 'bg-emerald-100 text-emerald-800' :
                              loan.status === 'Completed' ? 'bg-blue-100 text-blue-800' :
                              'bg-rose-100 text-rose-800'
                            }`}>
                              {loan.status}
                            </span>
                          </td>
                          <td className="px-3 py-2 text-[10px] text-slate-500">
                            {loan.repayments.length} installments
                          </td>
                          <td></td>
                        </tr>
                      ))}
                    </React.Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* ---- LOANS TABLE ---- */}
        {activeSection === 'loans' && (
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200">
                  <th className="px-4 py-3 text-left w-10">
                    <button
                      onClick={toggleAllLoans}
                      className="text-slate-500 hover:text-[#00246B] cursor-pointer"
                    >
                      {selectedLoanIds.size === filteredLoans.length && filteredLoans.length > 0 ? (
                        <CheckSquare className="w-4 h-4 text-[#00246B]" />
                      ) : (
                        <Square className="w-4 h-4" />
                      )}
                    </button>
                  </th>
                  <th className="px-3 py-3 text-left font-bold text-slate-600 uppercase tracking-wider">Loan ID</th>
                  <th className="px-3 py-3 text-left font-bold text-slate-600 uppercase tracking-wider">Beneficiary</th>
                  <th className="px-3 py-3 text-left font-bold text-slate-600 uppercase tracking-wider hidden sm:table-cell">Amount</th>
                  <th className="px-3 py-3 text-left font-bold text-slate-600 uppercase tracking-wider hidden md:table-cell">Disbursed</th>
                  <th className="px-3 py-3 text-left font-bold text-slate-600 uppercase tracking-wider">Status</th>
                  <th className="px-3 py-3 text-left font-bold text-slate-600 uppercase tracking-wider hidden lg:table-cell">Repayments</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredLoans.length === 0 && (
                  <tr>
                    <td colSpan={7} className="text-center py-8 text-slate-400 font-medium">
                      No loans found.
                    </td>
                  </tr>
                )}
                {filteredLoans.map((loan) => {
                  const ben = beneficiaries.find((b) => b.id === loan.beneficiaryId);
                  return (
                    <tr
                      key={loan.id}
                      className={`transition-colors ${
                        selectedLoanIds.has(loan.id)
                          ? 'bg-rose-50/60'
                          : 'hover:bg-slate-50/80'
                      }`}
                    >
                      <td className="px-4 py-3">
                        <button
                          onClick={() => toggleLoan(loan.id)}
                          className="text-slate-400 hover:text-[#00246B] cursor-pointer"
                        >
                          {selectedLoanIds.has(loan.id) ? (
                            <CheckSquare className="w-4 h-4 text-rose-600" />
                          ) : (
                            <Square className="w-4 h-4" />
                          )}
                        </button>
                      </td>
                      <td className="px-3 py-3 font-mono text-slate-500 text-[10px]">{loan.id}</td>
                      <td className="px-3 py-3 font-bold text-slate-900">{ben?.name ?? 'Unknown'}</td>
                      <td className="px-3 py-3 font-bold text-emerald-700 hidden sm:table-cell">
                        {formatNGN(loan.amount)}
                      </td>
                      <td className="px-3 py-3 text-slate-500 hidden md:table-cell font-mono">
                        {loan.disbursementDate}
                      </td>
                      <td className="px-3 py-3">
                        <span className={`font-bold text-[10px] px-2 py-0.5 rounded-md ${
                          loan.status === 'Active' ? 'bg-emerald-100 text-emerald-800' :
                          loan.status === 'Completed' ? 'bg-blue-100 text-blue-800' :
                          'bg-rose-100 text-rose-800'
                        }`}>
                          {loan.status}
                        </span>
                      </td>
                      <td className="px-3 py-3 text-slate-500 hidden lg:table-cell">
                        {loan.repayments.filter((r) => r.status === 'Paid').length}/{loan.repayments.length} paid
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Footer row count */}
        <div className="px-5 py-3 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-400">
          <span>
            Showing{' '}
            <strong className="text-slate-600">
              {activeSection === 'beneficiaries' ? filteredBeneficiaries.length : filteredLoans.length}
            </strong>{' '}
            of{' '}
            <strong className="text-slate-600">
              {activeSection === 'beneficiaries' ? beneficiaries.length : loans.length}
            </strong>{' '}
            records
          </span>
          {selectedCount > 0 && (
            <span className="text-rose-600 font-semibold">
              {selectedCount} selected for deletion
            </span>
          )}
        </div>
      </div>

      {/* ---- Confirm Delete Modal ---- */}
      {confirmOpen && (
        <div
          className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/70 backdrop-blur-xs animate-fadeIn"
          onClick={() => !isDeleting && setConfirmOpen(false)}
        >
          <div className="flex min-h-full items-center justify-center p-4">
            <div
              className="relative bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-rose-200 z-10"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center gap-3 mb-4">
                <div className="w-12 h-12 rounded-2xl bg-rose-100 flex items-center justify-center shrink-0">
                  <AlertTriangle className="w-6 h-6 text-rose-600" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900">Confirm Permanent Deletion</h3>
                  <p className="text-xs text-slate-500">This action cannot be undone.</p>
                </div>
              </div>

              <div className="bg-rose-50 border border-rose-200 rounded-xl p-3 mb-4 text-xs text-rose-800 space-y-1">
                <p className="font-bold">
                  You are about to permanently delete {selectedCount}{' '}
                  {activeSection === 'beneficiaries'
                    ? `beneficiar${selectedCount > 1 ? 'ies' : 'y'}`
                    : `loan${selectedCount > 1 ? 's' : ''}`}
                  .
                </p>
                {activeSection === 'beneficiaries' && (
                  <p>All associated loans and repayment schedules will also be deleted.</p>
                )}
                {activeSection === 'loans' && (
                  <p>All associated repayment records will also be deleted.</p>
                )}
              </div>

              {deleteError && (
                <div className="bg-rose-50 border border-rose-200 rounded-xl p-3 mb-4 text-xs text-rose-800 font-semibold">
                  ⚠ {deleteError}
                </div>
              )}

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmOpen(false)}
                  disabled={isDeleting}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-xl cursor-pointer disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleDelete}
                  disabled={isDeleting}
                  className="px-5 py-2 bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold rounded-xl shadow-md cursor-pointer disabled:opacity-50 flex items-center gap-2"
                >
                  {isDeleting ? (
                    <>
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                      Deleting...
                    </>
                  ) : (
                    <>
                      <Trash2 className="w-3.5 h-3.5" />
                      Yes, Delete Permanently
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
