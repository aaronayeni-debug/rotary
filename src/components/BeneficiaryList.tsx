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
  FolderOpen
} from 'lucide-react';

interface BeneficiaryListProps {
  beneficiaries: Beneficiary[];
  loans: Loan[];
  onAddBeneficiary: (b: Omit<Beneficiary, 'id' | 'createdAt'>) => { success: boolean; message: string };
  onDisburseLoan: (beneficiaryId: string) => void;
  onViewLoanSchedule: (loanId: string) => void;
  onViewPortfolio: (beneficiaryId: string) => void;
  autoOpenRegisterModal?: boolean;
  onCloseRegisterModal?: () => void;
}

export const BeneficiaryList: React.FC<BeneficiaryListProps> = ({
  beneficiaries,
  loans,
  onAddBeneficiary,
  onDisburseLoan,
  onViewLoanSchedule,
  onViewPortfolio,
  autoOpenRegisterModal,
  onCloseRegisterModal,
}) => {
  const [selectedCohort, setSelectedCohort] = useState<CohortNumber | 'ALL'>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [isRegisterModalOpen, setIsRegisterModalOpen] = useState(false);
  const [selectedBeneficiary, setSelectedBeneficiary] = useState<Beneficiary | null>(null);

  useEffect(() => {
    if (autoOpenRegisterModal) {
      setIsRegisterModalOpen(true);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, [autoOpenRegisterModal]);

  // Lock main page scrolling when any modal is open
  useEffect(() => {
    if (isRegisterModalOpen || selectedBeneficiary !== null) {
      document.body.style.overflow = 'hidden';
      return () => {
        document.body.style.overflow = '';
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

  const cohortCounts: Record<CohortNumber, number> = {
    1: beneficiaries.filter((b) => b.cohort === 1).length,
    2: beneficiaries.filter((b) => b.cohort === 2).length,
    3: beneficiaries.filter((b) => b.cohort === 3).length,
    4: beneficiaries.filter((b) => b.cohort === 4).length,
  };

  const filteredBeneficiaries = beneficiaries.filter((b) => {
    const matchesCohort = selectedCohort === 'ALL' || b.cohort === selectedCohort;
    const q = searchQuery.toLowerCase();
    const matchesSearch =
      b.name.toLowerCase().includes(q) ||
      b.phone.includes(q) ||
      b.businessType.toLowerCase().includes(q) ||
      b.guarantor.name.toLowerCase().includes(q);
    return matchesCohort && matchesSearch;
  });

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!name || !phone || !businessType || !address || !guarantorName || !guarantorPhone) {
      setFormError('Please fill out all required fields marked with *');
      return;
    }

    const res = onAddBeneficiary({
      name,
      phone,
      businessType,
      address,
      cohort,
      guarantor: {
        name: guarantorName,
        phone: guarantorPhone,
        relationship: guarantorRelationship || 'Community Leader',
        address: guarantorAddress || address,
      },
    });

    if (!res.success) {
      setFormError(res.message);
    } else {
      setIsRegisterModalOpen(false);
      if (onCloseRegisterModal) onCloseRegisterModal();
      // Reset form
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

  const handleCloseRegisterModal = () => {
    setIsRegisterModalOpen(false);
    if (onCloseRegisterModal) onCloseRegisterModal();
  };

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* Header Banner */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <span className="text-[10px] font-bold uppercase tracking-wider bg-blue-100 text-[#00246B] px-2.5 py-0.5 rounded-md border border-blue-200">
            Rotary Microcredit Registry
          </span>
          <h2 className="text-xl font-black text-slate-900 mt-1 flex items-center gap-2">
            <Users className="w-6 h-6 text-[#00246B]" />
            Beneficiary & Guarantor Directory
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Managing beneficiaries across 4 staggered cohorts (Max 5 beneficiaries per cohort)
          </p>
        </div>

        <button
          onClick={() => {
            setIsRegisterModalOpen(true);
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          className="w-full md:w-auto bg-[#00246B] hover:bg-blue-900 text-white font-bold px-5 py-2.5 rounded-xl shadow-md transition-all flex items-center justify-center gap-2 text-xs cursor-pointer min-h-[44px]"
        >
          <Plus className="w-4 h-4 text-amber-400" />
          <span>Register New Beneficiary</span>
        </button>
      </div>

      {/* Cohort Stats Cards Header */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {([1, 2, 3, 4] as CohortNumber[]).map((cNum) => {
          const count = cohortCounts[cNum];
          const isFull = count >= 5;
          return (
            <div
              key={cNum}
              onClick={() => setSelectedCohort(cNum)}
              className={`p-4 rounded-2xl border transition-all cursor-pointer ${
                selectedCohort === cNum
                  ? 'bg-blue-50/80 border-[#00246B] ring-2 ring-blue-600/20 shadow-sm'
                  : 'bg-white border-slate-200 hover:border-slate-300'
              }`}
            >
              <div className="flex justify-between items-center">
                <span className="text-xs font-extrabold text-slate-900">Cohort {cNum}</span>
                <span
                  className={`text-[10px] font-bold px-2 py-0.5 rounded-md ${
                    isFull ? 'bg-amber-100 text-amber-800' : 'bg-emerald-100 text-emerald-800'
                  }`}
                >
                  {count}/5 {isFull ? 'Full' : 'Slots'}
                </span>
              </div>
              <p className="text-[11px] text-slate-500 mt-1 font-medium">Month {cNum} Disburse</p>
              <div className="w-full bg-slate-100 h-1.5 rounded-full mt-3 overflow-hidden">
                <div
                  className={`h-full rounded-full ${cNum === 1 ? 'bg-amber-500' : 'bg-blue-900'}`}
                  style={{ width: `${(count / 5) * 100}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>

      {/* Search & Cohort Filter Toolbar */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm flex flex-col sm:flex-row justify-between items-center gap-3">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search name, phone, business, guarantor..."
            className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-10 pr-4 py-2 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
          />
        </div>

        {/* Filter Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto w-full sm:w-auto">
          <span className="text-xs font-bold text-slate-500 flex items-center gap-1 mr-1 shrink-0">
            <Filter className="w-3.5 h-3.5 text-slate-400" /> Filter Cohort:
          </span>
          <button
            onClick={() => setSelectedCohort('ALL')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all shrink-0 cursor-pointer ${
              selectedCohort === 'ALL'
                ? 'bg-[#00246B] text-white shadow-xs'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            All ({beneficiaries.length})
          </button>
          {([1, 2, 3, 4] as CohortNumber[]).map((cNum) => (
            <button
              key={cNum}
              onClick={() => setSelectedCohort(cNum)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all shrink-0 cursor-pointer ${
                selectedCohort === cNum
                  ? 'bg-[#00246B] text-white shadow-xs'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              Cohort {cNum} ({cohortCounts[cNum]})
            </button>
          ))}
        </div>
      </div>

      {/* Beneficiaries Grid Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredBeneficiaries.map((b) => {
          const activeLoan = loans.find((l) => l.beneficiaryId === b.id && l.status === 'Active');
          const completedLoan = loans.find((l) => l.beneficiaryId === b.id && l.status === 'Completed');

          return (
            <div
              key={b.id}
              className="bg-white rounded-2xl border border-slate-200 shadow-sm hover:shadow-md hover:border-blue-300 transition-all flex flex-col justify-between overflow-hidden"
            >
              {/* Card Header & Main Info */}
              <div className="p-5 border-b border-slate-100 space-y-3">
                <div className="flex justify-between items-start">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-[#00246B] text-amber-400 flex items-center justify-center font-extrabold text-sm shadow-xs shrink-0">
                      {b.name
                        .split(' ')
                        .map((n) => n[0])
                        .join('')
                        .substring(0, 2)}
                    </div>
                    <div>
                      <h3 className="font-extrabold text-slate-900 text-base leading-snug">{b.name}</h3>
                      <p className="text-xs text-slate-500 flex items-center gap-1 font-mono">
                        <Phone className="w-3 h-3 text-slate-400" />
                        {b.phone}
                      </p>
                    </div>
                  </div>

                  <span className="bg-amber-100 text-amber-900 font-extrabold text-[10px] px-2.5 py-1 rounded-lg border border-amber-200 shrink-0">
                    Cohort {b.cohort}
                  </span>
                </div>

                <div className="space-y-1.5 text-xs text-slate-600 pt-1">
                  <div className="flex items-start gap-1.5">
                    <Briefcase className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
                    <span className="font-bold text-slate-800">{b.businessType}</span>
                  </div>
                  <div className="flex items-start gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
                    <span className="text-slate-500 line-clamp-1">{b.address}</span>
                  </div>
                </div>

                {/* Guarantor Sub-card */}
                <div className="bg-slate-50 p-3 rounded-xl border border-slate-200/80 space-y-1">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="font-bold text-blue-900 flex items-center gap-1">
                      <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                      VERIFIED GUARANTOR
                    </span>
                    <span className="text-slate-400 text-[10px]">{b.guarantor.relationship}</span>
                  </div>
                  <div className="flex justify-between items-center text-xs">
                    <span className="font-extrabold text-slate-900">{b.guarantor.name}</span>
                    <span className="font-mono text-slate-500 text-[11px]">{b.guarantor.phone}</span>
                  </div>
                </div>

                {/* Loan Status Pill */}
                <div className="flex justify-between items-center text-xs pt-1">
                  <span className="text-slate-500 font-medium">Loan Status:</span>
                  {activeLoan ? (
                    <span className="bg-emerald-100 text-emerald-900 font-extrabold text-[11px] px-2.5 py-0.5 rounded-full border border-emerald-200">
                      Active ({formatNGN(activeLoan.amount)})
                    </span>
                  ) : completedLoan ? (
                    <span className="bg-blue-100 text-blue-900 font-extrabold text-[11px] px-2.5 py-0.5 rounded-full border border-blue-200">
                      Completed (100% Repaid)
                    </span>
                  ) : (
                    <span className="bg-amber-100 text-amber-900 font-extrabold text-[11px] px-2.5 py-0.5 rounded-full border border-amber-200">
                      Eligible for Disburse
                    </span>
                  )}
                </div>
              </div>

              {/* Action Buttons */}
              <div className="p-4 bg-slate-50/60 border-t border-slate-100 flex items-center gap-2">
                <button
                  onClick={() => onViewPortfolio(b.id)}
                  className="flex-1 py-2 px-3 bg-[#00246B] hover:bg-blue-900 text-white font-bold text-xs rounded-xl transition-all shadow-xs flex items-center justify-center gap-1.5 cursor-pointer min-h-[38px]"
                >
                  <FolderOpen className="w-3.5 h-3.5 text-amber-400" />
                  <span>View Portfolio</span>
                </button>

                {!activeLoan && !completedLoan ? (
                  <button
                    onClick={() => onDisburseLoan(b.id)}
                    className="py-2 px-3 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs rounded-xl transition-all flex items-center justify-center gap-1 cursor-pointer min-h-[38px]"
                  >
                    <Banknote className="w-3.5 h-3.5" />
                    <span>Disburse</span>
                  </button>
                ) : (
                  <button
                    onClick={() => {
                      setSelectedBeneficiary(b);
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className="py-2 px-3 bg-white hover:bg-slate-100 text-slate-700 font-bold text-xs rounded-xl border border-slate-300 transition-all cursor-pointer min-h-[38px]"
                  >
                    Profile
                  </button>
                )}
              </div>
            </div>
          );
        })}

        {filteredBeneficiaries.length === 0 && (
          <div className="col-span-full bg-white rounded-2xl border border-slate-200 p-12 text-center text-slate-500">
            <Users className="w-12 h-12 text-slate-300 mx-auto mb-2" />
            <p className="font-bold text-slate-700 text-sm">No beneficiaries found in this filter.</p>
          </div>
        )}
      </div>

      {/* Registration Modal Overlay */}
      {isRegisterModalOpen && (
        <div
          className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-xs flex items-start justify-center p-3 sm:p-6 pt-4 sm:pt-8 animate-fadeIn"
          onClick={handleCloseRegisterModal}
        >
          {/* Modal Content Card */}
          <div
            className="relative bg-white rounded-2xl max-w-xl w-full shadow-2xl border border-slate-200 z-10 flex flex-col mb-6 text-left overflow-hidden max-h-[90dvh]"
            onClick={(e) => e.stopPropagation()}
          >


            {/* Modal Header */}
            <div className="flex justify-between items-center px-5 py-3.5 border-b border-slate-100 bg-white shrink-0">
              <div>
                <h3 className="text-base sm:text-lg font-bold text-slate-900">Register New Beneficiary</h3>
                <p className="text-[11px] sm:text-xs text-slate-500">Rotary Club of Lekki Phase 1 Revolving Scheme</p>
              </div>
              <button
                type="button"
                onClick={handleCloseRegisterModal}
                className="p-1.5 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Scrollable Form Body */}
            <form onSubmit={handleFormSubmit} className="flex flex-col flex-1 min-h-0 overflow-hidden">
              <div className="p-4 sm:p-5 overflow-y-auto space-y-3.5 flex-1 min-h-0">
                {formError && (
                  <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-800 flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
                    {formError}
                  </div>
                )}

                {/* Row 1: Full Name & Phone Number */}
                <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Full Name *</label>
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="e.g. Amina Bello"
                      className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2 text-xs text-slate-900 focus:ring-2 focus:ring-blue-600 outline-none"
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
                      className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2 text-xs text-slate-900 focus:ring-2 focus:ring-blue-600 outline-none"
                    />
                  </div>
                </div>

                {/* Row 2: Business Description Textarea */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Business Description *</label>
                  <textarea
                    rows={2}
                    required
                    value={businessType}
                    onChange={(e) => setBusinessType(e.target.value)}
                    placeholder="e.g. Fashion & Tailoring Services, Sewing, Alterations..."
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2 text-xs text-slate-900 focus:ring-2 focus:ring-blue-600 outline-none resize-none"
                  />
                </div>

                {/* Row 3: Business Address & Cohort Assignment in Same Row Grid */}
                <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Business Address *</label>
                    <input
                      type="text"
                      required
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      placeholder="e.g. Shop 14, Jakande Market"
                      className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2 text-xs text-slate-900 focus:ring-2 focus:ring-blue-600 outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Cohort * (Max 5/cohort)
                    </label>
                    <select
                      value={cohort}
                      onChange={(e) => setCohort(Number(e.target.value) as CohortNumber)}
                      className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2 text-xs text-slate-900 focus:ring-2 focus:ring-blue-600 outline-none cursor-pointer"
                    >
                      <option value={1}>Cohort 1 ({cohortCounts[1]}/5 Members)</option>
                      <option value={2}>Cohort 2 ({cohortCounts[2]}/5 Members)</option>
                      <option value={3}>Cohort 3 ({cohortCounts[3]}/5 Members)</option>
                      <option value={4}>Cohort 4 ({cohortCounts[4]}/5 Members)</option>
                    </select>
                  </div>
                </div>

                {/* Guarantor Section */}
                <div className="pt-2 border-t border-slate-200">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-blue-900 mb-2 flex items-center gap-1.5">
                    <ShieldCheck className="w-4 h-4 text-blue-600" />
                    Guarantor Information
                  </h4>

                  <div className="grid grid-cols-2 gap-2.5 sm:gap-3 mb-2.5">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Guarantor Name *</label>
                      <input
                        type="text"
                        required
                        value={guarantorName}
                        onChange={(e) => setGuarantorName(e.target.value)}
                        placeholder="e.g. Chief Emeka Okonkwo"
                        className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2 text-xs text-slate-900 focus:ring-2 focus:ring-blue-600 outline-none"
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
                        className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2 text-xs text-slate-900 focus:ring-2 focus:ring-blue-600 outline-none"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Relationship</label>
                      <input
                        type="text"
                        value={guarantorRelationship}
                        onChange={(e) => setGuarantorRelationship(e.target.value)}
                        placeholder="e.g. Spouse / Community Leader"
                        className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2 text-xs text-slate-900 focus:ring-2 focus:ring-blue-600 outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Guarantor Address</label>
                      <input
                        type="text"
                        value={guarantorAddress}
                        onChange={(e) => setGuarantorAddress(e.target.value)}
                        placeholder="Address in Lekki Phase 1"
                        className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2 text-xs text-slate-900 focus:ring-2 focus:ring-blue-600 outline-none"
                      />
                    </div>
                  </div>
                </div>

                {/* Action Buttons inside scroll container */}
                <div className="flex justify-end gap-2 pt-3 border-t border-slate-200">
                  <button
                    type="button"
                    onClick={handleCloseRegisterModal}
                    className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-xl cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 bg-[#00246B] hover:bg-blue-900 text-white text-xs font-bold rounded-xl shadow-md cursor-pointer"
                  >
                    Save Beneficiary Record
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}




      {/* Beneficiary Profile Details Modal */}
      {selectedBeneficiary && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-xs flex items-start justify-center p-4 pt-6 sm:pt-10 animate-fadeIn">
          {/* Backdrop */}
          <div
            className="fixed inset-0"
            onClick={() => setSelectedBeneficiary(null)}
          />
          {/* Card */}
          <div className="relative bg-white rounded-2xl max-w-lg w-full p-5 sm:p-6 shadow-2xl border border-slate-200 z-10 space-y-4 mb-6">
            <div className="flex justify-between items-start pb-3 border-b border-slate-100">
              <div>
                <span className="bg-amber-100 text-amber-900 text-[10px] font-bold px-2.5 py-0.5 rounded-md border border-amber-200">
                  Cohort {selectedBeneficiary.cohort} Member
                </span>
                <h3 className="text-xl font-bold text-slate-900 mt-1">{selectedBeneficiary.name}</h3>
                <p className="text-xs text-slate-500 font-mono">{selectedBeneficiary.id}</p>
              </div>
              <button
                onClick={() => setSelectedBeneficiary(null)}
                className="p-1.5 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 space-y-1">
                <span className="text-[10px] uppercase font-bold text-slate-400 block tracking-wider">Business Info</span>
                <p className="font-extrabold text-slate-900 text-sm">{selectedBeneficiary.businessType}</p>
                <p className="text-slate-600 flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-slate-400" />
                  {selectedBeneficiary.address}
                </p>
                <p className="text-slate-600 flex items-center gap-1 font-mono">
                  <Phone className="w-3.5 h-3.5 text-slate-400" />
                  {selectedBeneficiary.phone}
                </p>
              </div>

              <div className="bg-amber-50/70 p-3 rounded-xl border border-amber-200/80 space-y-1">
                <span className="text-[10px] uppercase font-bold text-amber-900 block tracking-wider flex items-center gap-1">
                  <ShieldCheck className="w-3.5 h-3.5 text-amber-600" />
                  Guarantor Details
                </span>
                <p className="font-extrabold text-slate-900">{selectedBeneficiary.guarantor.name}</p>
                <p className="text-slate-600">Relationship: {selectedBeneficiary.guarantor.relationship}</p>
                <p className="text-slate-600 font-mono">Phone: {selectedBeneficiary.guarantor.phone}</p>
                <p className="text-slate-600">Address: {selectedBeneficiary.guarantor.address}</p>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
              <button
                onClick={() => {
                  const bId = selectedBeneficiary.id;
                  setSelectedBeneficiary(null);
                  onViewPortfolio(bId);
                }}
                className="px-4 py-2 bg-[#00246B] hover:bg-blue-900 text-white text-xs font-bold rounded-xl shadow-md cursor-pointer flex items-center gap-1.5"
              >
                <FolderOpen className="w-4 h-4 text-amber-400" />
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
