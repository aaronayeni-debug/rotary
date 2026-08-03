import React, { useState, useEffect } from 'react';
import { Beneficiary, Loan, CohortNumber } from '../types/microcredit';
import { formatNGN } from '../utils/calculator';
import { 
  Users, 
  Search, 
  Plus, 
  Filter, 
  Phone, 
  MapPin, 
  Briefcase, 
  ShieldCheck, 
  Banknote, 
  X, 
  AlertCircle,
  CheckCircle2,
  Calendar,
  FolderOpen
} from 'lucide-react';

interface BeneficiaryListProps {
  beneficiaries: Beneficiary[];
  loans: Loan[];
  onAddBeneficiary: (b: Omit<Beneficiary, 'id' | 'createdAt'>) => { success: boolean; message: string };
  onDisburseLoan: (beneficiaryId: string) => void;
  onViewLoanSchedule: (loanId: string) => void;
  onViewPortfolio: (beneficiaryId: string) => void;
}

export const BeneficiaryList: React.FC<BeneficiaryListProps> = ({
  beneficiaries,
  loans,
  onAddBeneficiary,
  onDisburseLoan,
  onViewLoanSchedule,
  onViewPortfolio,
}) => {
  const [selectedCohort, setSelectedCohort] = useState<CohortNumber | 'ALL'>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [isRegisterModalOpen, setIsRegisterModalOpen] = useState(false);
  const [selectedBeneficiary, setSelectedBeneficiary] = useState<Beneficiary | null>(null);

  useEffect(() => {
    if (isRegisterModalOpen || selectedBeneficiary !== null) {
      const originalStyle = window.getComputedStyle(document.body).overflow;
      document.body.style.overflow = 'hidden';
      return () => {
        document.body.style.overflow = originalStyle;
      };
    }
  }, [isRegisterModalOpen, selectedBeneficiary]);

  // Form State
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [businessType, setBusinessType] = useState('');
  const [address, setAddress] = useState('');
  const [cohort, setCohort] = useState<CohortNumber>(1);
  
  // Guarantor Form State
  const [guarantorName, setGuarantorName] = useState('');
  const [guarantorPhone, setGuarantorPhone] = useState('');
  const [guarantorRelationship, setGuarantorRelationship] = useState('');
  const [guarantorAddress, setGuarantorAddress] = useState('');

  const [formError, setFormError] = useState<string | null>(null);

  // Cohort Counts
  const cohortCounts: Record<CohortNumber, number> = {
    1: beneficiaries.filter((b) => b.cohort === 1).length,
    2: beneficiaries.filter((b) => b.cohort === 2).length,
    3: beneficiaries.filter((b) => b.cohort === 3).length,
    4: beneficiaries.filter((b) => b.cohort === 4).length,
  };

  // Filtered List
  const filteredBeneficiaries = beneficiaries.filter((b) => {
    const matchesCohort = selectedCohort === 'ALL' || b.cohort === selectedCohort;
    const q = searchQuery.toLowerCase();
    const matchesSearch =
      b.name.toLowerCase().includes(q) ||
      b.phone.toLowerCase().includes(q) ||
      b.businessType.toLowerCase().includes(q) ||
      b.guarantor.name.toLowerCase().includes(q);
    return matchesCohort && matchesSearch;
  });

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!name || !phone || !businessType || !address || !guarantorName || !guarantorPhone) {
      setFormError('Please fill in all required fields.');
      return;
    }

    const result = onAddBeneficiary({
      name,
      phone,
      businessType,
      address,
      cohort,
      guarantor: {
        name: guarantorName,
        phone: guarantorPhone,
        relationship: guarantorRelationship || 'Community Sponsor',
        address: guarantorAddress || address,
      },
    });

    if (!result.success) {
      setFormError(result.message);
    } else {
      setIsRegisterModalOpen(false);
      // Reset Form
      setName('');
      setPhone('');
      setBusinessType('');
      setAddress('');
      setGuarantorName('');
      setGuarantorPhone('');
      setGuarantorRelationship('');
      setGuarantorAddress('');
    }
  };

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* Header & Cohort Slots Overview */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-6">
          <div>
            <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
              <Users className="w-6 h-6 text-amber-500" />
              Beneficiary & Guarantor Registry
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Strict 4-cohort staggering enforced (Maximum 5 beneficiaries per cohort for ₦2M initial revolving pool)
            </p>
          </div>

          <button
            onClick={() => setIsRegisterModalOpen(true)}
            className="w-full sm:w-auto bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold px-5 py-2.5 rounded-xl shadow-xs transition-all flex items-center justify-center gap-2 text-sm cursor-pointer min-h-[44px]"
          >
            <Plus className="w-4 h-4 shrink-0" />
            <span>Register Beneficiary</span>
          </button>
        </div>

        {/* Cohort Capacity Counters Bar */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {([1, 2, 3, 4] as CohortNumber[]).map((c) => {
            const count = cohortCounts[c];
            const isFull = count >= 5;
            const isSelected = selectedCohort === c;

            return (
              <button
                key={c}
                onClick={() => setSelectedCohort(isSelected ? 'ALL' : c)}
                className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer ${
                  isSelected
                    ? 'border-amber-500 bg-amber-50/90 ring-2 ring-amber-400/30 shadow-xs'
                    : 'border-slate-200 hover:border-slate-300 bg-slate-50/60'
                }`}
              >
                {/* Cohort Number on line 1, status underneath it on line 2 */}
                <div className="space-y-1">
                  <span className="font-extrabold text-xs text-slate-900 block">Cohort {c}</span>
                  <span
                    className={`inline-block text-[11px] font-extrabold px-2.5 py-0.5 rounded-md whitespace-nowrap ${
                      isFull
                        ? 'bg-rose-100 text-rose-800 border border-rose-200'
                        : 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                    }`}
                  >
                    {count}/5 {isFull ? 'Full' : 'Open'}
                  </span>
                </div>
                <div className="w-full bg-slate-200 rounded-full h-1.5 overflow-hidden mt-2.5">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${isFull ? 'bg-amber-500' : 'bg-emerald-500'}`}
                    style={{ width: `${(count / 5) * 100}%` }}
                  />
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Search & Filters */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs flex flex-col sm:flex-row gap-3 justify-between items-center">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search name, phone, business, guarantor..."
            className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-4 py-2 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-500"
          />
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto overflow-x-auto">
          <span className="text-xs text-slate-500 font-medium flex items-center gap-1 shrink-0">
            <Filter className="w-3.5 h-3.5" /> Filter Cohort:
          </span>
          <button
            onClick={() => setSelectedCohort('ALL')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors shrink-0 cursor-pointer ${
              selectedCohort === 'ALL'
                ? 'bg-slate-900 text-white'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            All ({beneficiaries.length})
          </button>
          {([1, 2, 3, 4] as CohortNumber[]).map((c) => (
            <button
              key={c}
              onClick={() => setSelectedCohort(c)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors shrink-0 cursor-pointer ${
                selectedCohort === c
                  ? 'bg-slate-900 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              Cohort {c} ({cohortCounts[c]})
            </button>
          ))}
        </div>
      </div>

      {/* Beneficiaries Table & Mobile Cards */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden p-3.5 sm:p-0">
        {/* Mobile View Cards */}
        <div className="block md:hidden space-y-3.5">
          {filteredBeneficiaries.map((b) => {
            const loan = loans.find((l) => l.beneficiaryId === b.id);
            return (
              <div
                key={`mobile-ben-${b.id}`}
                className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3.5 shadow-xs hover:border-slate-300 transition-colors"
              >
                {/* Header Row */}
                <div className="flex items-start justify-between gap-3 pb-3 border-b border-slate-100">
                  <div className="space-y-0.5">
                    <h4 className="font-extrabold text-slate-900 text-base">{b.name}</h4>
                    <span className="text-slate-500 font-mono text-xs flex items-center gap-1.5 pt-0.5">
                      <Phone className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      {b.phone}
                    </span>
                  </div>
                  <span className="bg-amber-100 text-amber-950 font-extrabold px-2.5 py-1 rounded-full text-[11px] border border-amber-200/80 shrink-0">
                    Cohort {b.cohort}
                  </span>
                </div>

                {/* Business & Loan Info */}
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-100">
                    <span className="text-slate-400 text-[10px] uppercase font-bold tracking-wider block">Business</span>
                    <span className="font-extrabold text-slate-800 flex items-center gap-1.5 mt-1">
                      <Briefcase className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                      <span className="truncate">{b.businessType}</span>
                    </span>
                  </div>
                  <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-100">
                    <span className="text-slate-400 text-[10px] uppercase font-bold tracking-wider block">Loan Status</span>
                    <div className="mt-1">
                      {loan ? (
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold ${
                            loan.status === 'Active'
                              ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                              : loan.status === 'Completed'
                              ? 'bg-blue-100 text-blue-800 border border-blue-200'
                              : 'bg-rose-100 text-rose-800 border border-rose-200'
                          }`}
                        >
                          {loan.status} ({formatNGN(loan.amount)})
                        </span>
                      ) : (
                        <span className="bg-amber-100 text-amber-800 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold border border-amber-200 inline-block">
                          Pending Disburse
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Guarantor Details */}
                <div className="bg-blue-50/70 p-3 rounded-xl border border-blue-100 space-y-1 text-xs">
                  <span className="text-blue-900 text-[10px] uppercase font-extrabold tracking-wider block">
                    Guarantor Information
                  </span>
                  <div className="font-semibold text-slate-800 flex flex-wrap items-center justify-between gap-1">
                    <span className="flex items-center gap-1 text-slate-900 font-bold">
                      <ShieldCheck className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                      {b.guarantor.name} ({b.guarantor.relationship})
                    </span>
                    <span className="text-slate-600 font-mono text-[11px]">{b.guarantor.phone}</span>
                  </div>
                </div>

                {/* Actions */}
                <div className="pt-1 flex flex-wrap items-center gap-2">
                  <button
                    onClick={() => onViewPortfolio(b.id)}
                    className="flex-1 py-2.5 px-3 bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold rounded-xl text-xs shadow-xs cursor-pointer flex items-center justify-center gap-1.5 min-h-[44px] transition-colors"
                  >
                    <FolderOpen className="w-4 h-4 shrink-0" />
                    <span>View Portfolio Page</span>
                  </button>
                  <button
                    onClick={() => setSelectedBeneficiary(b)}
                    className="py-2.5 px-3.5 bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold rounded-xl text-xs cursor-pointer min-h-[44px] transition-colors"
                  >
                    Profile
                  </button>
                  {!loan && (
                    <button
                      onClick={() => onDisburseLoan(b.id)}
                      className="py-2.5 px-3.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-xl text-xs flex items-center justify-center gap-1.5 cursor-pointer min-h-[44px] transition-colors"
                    >
                      <Banknote className="w-4 h-4 shrink-0" />
                      <span>Disburse</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Desktop View Table */}
        <div className="hidden md:block overflow-x-auto rounded-xl border border-slate-200">
          <table className="w-full text-xs text-left min-w-[950px]">
            <thead className="bg-slate-900 text-slate-200 font-semibold border-b border-slate-800">
              <tr>
                <th className="py-3 px-4 min-w-[160px]">Beneficiary</th>
                <th className="py-3 px-4 min-w-[220px]">Business & Address</th>
                <th className="py-3 px-4 min-w-[110px] whitespace-nowrap">Cohort</th>
                <th className="py-3 px-4 min-w-[200px]">Guarantor Info</th>
                <th className="py-3 px-4 min-w-[140px] whitespace-nowrap">Loan Status</th>
                <th className="py-3 px-4 text-right min-w-[220px] whitespace-nowrap">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 bg-white">
              {filteredBeneficiaries.map((b) => {
                const loan = loans.find((l) => l.beneficiaryId === b.id);

                return (
                  <tr key={b.id} className="hover:bg-slate-50 transition-colors">
                    <td className="py-3.5 px-4">
                      <div className="font-extrabold text-slate-900 text-sm whitespace-nowrap">{b.name}</div>
                      <div className="text-slate-500 font-mono text-[11px] flex items-center gap-1 mt-0.5 whitespace-nowrap">
                        <Phone className="w-3 h-3 text-slate-400 shrink-0" />
                        {b.phone}
                      </div>
                    </td>

                    <td className="py-3.5 px-4">
                      <div className="font-semibold text-slate-800 flex items-center gap-1.5">
                        <Briefcase className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                        <span>{b.businessType}</span>
                      </div>
                      <div className="text-slate-500 text-[11px] flex items-center gap-1 mt-0.5 truncate max-w-xs" title={b.address}>
                        <MapPin className="w-3 h-3 text-slate-400 shrink-0" />
                        <span>{b.address}</span>
                      </div>
                    </td>

                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <span className="inline-block whitespace-nowrap bg-slate-100 text-slate-900 font-extrabold px-2.5 py-1 rounded-lg border border-slate-200">
                        Cohort {b.cohort}
                      </span>
                    </td>

                    <td className="py-3.5 px-4">
                      <div className="font-semibold text-slate-900 flex items-center gap-1 whitespace-nowrap">
                        <ShieldCheck className="w-3.5 h-3.5 text-blue-500 shrink-0" />
                        <span>{b.guarantor.name}</span>
                      </div>
                      <div className="text-slate-500 text-[11px] font-mono whitespace-nowrap">
                        {b.guarantor.phone} <span className="text-slate-400">({b.guarantor.relationship})</span>
                      </div>
                    </td>

                    <td className="py-3.5 px-4 whitespace-nowrap">
                      {loan ? (
                        <div>
                          <span
                            className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-extrabold whitespace-nowrap ${
                              loan.status === 'Active'
                                ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                                : loan.status === 'Completed'
                                ? 'bg-blue-100 text-blue-800 border border-blue-200'
                                : 'bg-rose-100 text-rose-800 border border-rose-200'
                            }`}
                          >
                            {loan.status}
                          </span>
                          <div className="text-[10px] text-slate-500 mt-1 font-mono whitespace-nowrap">
                            Principal: {formatNGN(loan.amount)}
                          </div>
                        </div>
                      ) : (
                        <span className="inline-block bg-amber-100 text-amber-800 px-2.5 py-1 rounded-full text-[11px] font-extrabold border border-amber-200 whitespace-nowrap">
                          Pending Disburse
                        </span>
                      )}
                    </td>

                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      <div className="flex items-center justify-end gap-1.5 whitespace-nowrap">
                        <button
                          onClick={() => onViewPortfolio(b.id)}
                          className="px-2.5 py-1.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold rounded-lg text-[11px] cursor-pointer shadow-2xs transition-colors whitespace-nowrap"
                        >
                          View Portfolio
                        </button>
                        <button
                          onClick={() => setSelectedBeneficiary(b)}
                          className="px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold rounded-lg text-[11px] cursor-pointer transition-colors whitespace-nowrap"
                        >
                          Details
                        </button>
                        {!loan && (
                          <button
                            onClick={() => onDisburseLoan(b.id)}
                            className="px-2.5 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-lg text-[11px] flex items-center gap-1 cursor-pointer transition-colors whitespace-nowrap"
                          >
                            <Banknote className="w-3.5 h-3.5" />
                            <span>Disburse</span>
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}

              {filteredBeneficiaries.length === 0 && (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-slate-500">
                    No beneficiaries match the selected criteria.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Registration Modal */}
      {isRegisterModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto animate-fadeIn">
          <div className="bg-white rounded-2xl max-w-xl w-full p-6 shadow-2xl border border-slate-200 my-8">
            <div className="flex justify-between items-center pb-4 border-b border-slate-100">
              <div>
                <h3 className="text-lg font-bold text-slate-900">Register Beneficiary</h3>
                <p className="text-xs text-slate-500">Rotary Club of Lekki Phase 1 Revolving Scheme</p>
              </div>
              <button
                onClick={() => setIsRegisterModalOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {formError && (
              <div className="my-4 p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-800 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
                {formError}
              </div>
            )}

            <form onSubmit={handleFormSubmit} className="space-y-4 mt-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Full Name *</label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Amina Bello"
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 focus:ring-2 focus:ring-amber-500 outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Phone Number *</label>
                  <input
                    type="text"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+234 800 000 0000"
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 focus:ring-2 focus:ring-amber-500 outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Business Description *</label>
                <input
                  type="text"
                  required
                  value={businessType}
                  onChange={(e) => setBusinessType(e.target.value)}
                  placeholder="e.g. Fashion & Tailoring Services"
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 focus:ring-2 focus:ring-amber-500 outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Business Address *</label>
                <input
                  type="text"
                  required
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="e.g. Shop 14, Jakande Market, Lekki Phase 1, Lagos"
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 focus:ring-2 focus:ring-amber-500 outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Cohort Assignment * (Max 5 per cohort)
                </label>
                <select
                  value={cohort}
                  onChange={(e) => setCohort(Number(e.target.value) as CohortNumber)}
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 focus:ring-2 focus:ring-amber-500 outline-none"
                >
                  <option value={1}>Cohort 1 ({cohortCounts[1]}/5 Members)</option>
                  <option value={2}>Cohort 2 ({cohortCounts[2]}/5 Members)</option>
                  <option value={3}>Cohort 3 ({cohortCounts[3]}/5 Members)</option>
                  <option value={4}>Cohort 4 ({cohortCounts[4]}/5 Members)</option>
                </select>
              </div>

              <div className="pt-2 border-t border-slate-200">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-600 mb-3 flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-blue-600" />
                  Guarantor Information
                </h4>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Guarantor Name *</label>
                    <input
                      type="text"
                      required
                      value={guarantorName}
                      onChange={(e) => setGuarantorName(e.target.value)}
                      placeholder="e.g. Chief Emeka Okonkwo"
                      className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 focus:ring-2 focus:ring-amber-500 outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Guarantor Phone *</label>
                    <input
                      type="text"
                      required
                      value={guarantorPhone}
                      onChange={(e) => setGuarantorPhone(e.target.value)}
                      placeholder="+234 800 000 0000"
                      className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 focus:ring-2 focus:ring-amber-500 outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Relationship</label>
                    <input
                      type="text"
                      value={guarantorRelationship}
                      onChange={(e) => setGuarantorRelationship(e.target.value)}
                      placeholder="e.g. Spouse / Community Leader"
                      className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 focus:ring-2 focus:ring-amber-500 outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Guarantor Address</label>
                    <input
                      type="text"
                      value={guarantorAddress}
                      onChange={(e) => setGuarantorAddress(e.target.value)}
                      placeholder="Address in Lekki Phase 1"
                      className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 focus:ring-2 focus:ring-amber-500 outline-none"
                    />
                  </div>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsRegisterModalOpen(false)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold rounded-xl shadow-md"
                >
                  Save Beneficiary Record
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Beneficiary Details Modal */}
      {selectedBeneficiary && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 animate-fadeIn">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200">
            <div className="flex justify-between items-start pb-3 border-b border-slate-100">
              <div>
                <span className="bg-amber-100 text-amber-800 text-[10px] font-bold px-2.5 py-0.5 rounded-full border border-amber-200">
                  Cohort {selectedBeneficiary.cohort} Member
                </span>
                <h3 className="text-xl font-bold text-slate-900 mt-1">{selectedBeneficiary.name}</h3>
                <p className="text-xs text-slate-500 font-mono">{selectedBeneficiary.id}</p>
              </div>
              <button
                onClick={() => setSelectedBeneficiary(null)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4 my-4 text-xs">
              <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-slate-500 flex items-center gap-1.5 font-medium">
                    <Briefcase className="w-3.5 h-3.5 text-amber-500" /> Business:
                  </span>
                  <span className="font-bold text-slate-900">{selectedBeneficiary.businessType}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500 flex items-center gap-1.5 font-medium">
                    <Phone className="w-3.5 h-3.5 text-slate-400" /> Phone:
                  </span>
                  <span className="font-bold text-slate-900 font-mono">{selectedBeneficiary.phone}</span>
                </div>
                <div className="flex items-start justify-between">
                  <span className="text-slate-500 flex items-center gap-1.5 font-medium">
                    <MapPin className="w-3.5 h-3.5 text-slate-400" /> Address:
                  </span>
                  <span className="font-medium text-slate-800 text-right max-w-xs">{selectedBeneficiary.address}</span>
                </div>
              </div>

              {/* Guarantor Details Card */}
              <div className="bg-blue-50/60 p-3.5 rounded-xl border border-blue-200 space-y-2">
                <h4 className="font-bold text-blue-900 flex items-center gap-1.5 text-xs">
                  <ShieldCheck className="w-4 h-4 text-blue-600" /> Verified Guarantor
                </h4>
                <div className="flex justify-between">
                  <span className="text-blue-700">Guarantor Name:</span>
                  <span className="font-bold text-blue-950">{selectedBeneficiary.guarantor.name}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-blue-700">Phone Number:</span>
                  <span className="font-bold text-blue-950 font-mono">{selectedBeneficiary.guarantor.phone}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-blue-700">Relationship:</span>
                  <span className="font-medium text-blue-900">{selectedBeneficiary.guarantor.relationship}</span>
                </div>
              </div>
            </div>

            <div className="flex justify-between items-center pt-3 border-t border-slate-100">
              <button
                onClick={() => {
                  const bId = selectedBeneficiary.id;
                  setSelectedBeneficiary(null);
                  onViewPortfolio(bId);
                }}
                className="px-4 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold text-xs rounded-xl shadow-xs cursor-pointer flex items-center gap-1.5"
              >
                <Banknote className="w-4 h-4" />
                Open Loan Portfolio Page
              </button>
              <button
                onClick={() => setSelectedBeneficiary(null)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-xl cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
