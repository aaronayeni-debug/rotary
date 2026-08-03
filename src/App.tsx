import React, { useState, useEffect } from 'react';
import {
  Beneficiary,
  Loan,
  Repayment,
  ActivityLog,
  SystemSettings,
  PaymentMethod
} from './types/microcredit';
import {
  loadSettings,
  saveSettings,
  loadBeneficiaries,
  saveBeneficiaries,
  loadLoans,
  saveLoans,
  loadActivityLogs,
  saveActivityLogs,
  resetToSeedData,
  fetchBeneficiariesFromDB,
  saveBeneficiaryToDB,
  fetchLoansFromDB,
  saveLoanToDB,
  fetchActivityLogsFromDB,
  saveActivityLogToDB,
  saveRepaymentToDB,
  fetchTotalFundFromDB,
  updateTotalFundInDB,
} from './utils/storage';
import {
  calculateFundSummary,
  generateAmortizationSchedule,
  updateLoanStatuses
} from './utils/calculator';
import {
  exportBeneficiariesCSV,
  exportRepaymentsLedgerCSV,
  exportLoanAmortizationCSV
} from './utils/export';

import { Header } from './components/Header';
import { Dashboard } from './components/Dashboard';
import { BeneficiaryList } from './components/BeneficiaryList';
import { LoanPortfolio } from './components/LoanPortfolio';
import { RepaymentLedger } from './components/RepaymentLedger';
import { BeneficiaryPortfolioView } from './components/BeneficiaryPortfolioView';
import { ReceiptModal } from './components/ReceiptModal';
import { DocumentationTab } from './components/DocumentationTab';
import { SettingsModal } from './components/SettingsModal';
import { AdminPanel } from './components/AdminPanel';

type TabKey = 'dashboard' | 'beneficiaries' | 'loans' | 'repayments' | 'portfolio' | 'docs' | 'admin';

export default function App() {
  const [activeTab, setActiveTab] = useState<TabKey>('dashboard');
  const [previousTab, setPreviousTab] = useState<TabKey>('dashboard');

  const [settings, setSettings] = useState<SystemSettings>(loadSettings);
  const [beneficiaries, setBeneficiaries] = useState<Beneficiary[]>(loadBeneficiaries);
  const [loans, setLoans] = useState<Loan[]>(loadLoans);
  const [logs, setLogs] = useState<ActivityLog[]>(loadActivityLogs);
  const [totalFund, setTotalFund] = useState<number>(loadSettings().totalFund);

  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isRegisterModalOpen, setIsRegisterModalOpen] = useState(false);
  const [receiptData, setReceiptData] = useState<{ repayment: Repayment; loan: Loan; beneficiary?: Beneficiary } | null>(null);
  const [selectedPortfolioBeneficiaryId, setSelectedPortfolioBeneficiaryId] = useState<string>(
    beneficiaries[0]?.id || 'BEN-101'
  );

  const [isSuperAdmin, setIsSuperAdmin] = useState<boolean>(() => {
    return sessionStorage.getItem('isSuperAdmin') === 'true';
  });

  const handleSetSuperAdmin = (val: boolean) => {
    setIsSuperAdmin(val);
    if (val) {
      sessionStorage.setItem('isSuperAdmin', 'true');
    } else {
      sessionStorage.removeItem('isSuperAdmin');
    }
  };

  // Fetch live data from Supabase on mount
  useEffect(() => {
    async function loadSupabaseData() {
      try {
        const [bData, lData, logData, fundAmount] = await Promise.all([
          fetchBeneficiariesFromDB(),
          fetchLoansFromDB(),
          fetchActivityLogsFromDB(),
          fetchTotalFundFromDB(),
        ]);
        setBeneficiaries(bData);
        setLoans(lData);
        setLogs(logData);
        setTotalFund(fundAmount);
      } catch (err) {
        console.error('Error initializing Supabase data:', err);
      }
    }
    loadSupabaseData();

    // Check initial path on load to auto-route to admin
    const path = window.location.pathname;
    if (path === '/admin' || path === '/admin/') {
      setActiveTab('admin');
    }
  }, []);

  // Listen to browser navigation popstate
  useEffect(() => {
    const handlePopState = () => {
      const path = window.location.pathname;
      if (path === '/admin' || path === '/admin/') {
        setActiveTab('admin');
      } else {
        setActiveTab('dashboard');
      }
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const navigateToTab = (newTab: TabKey) => {
    if (newTab !== activeTab) {
      setPreviousTab(activeTab);
      setActiveTab(newTab);

      // Sync the URL pathname bar
      if (newTab === 'admin') {
        window.history.pushState({}, '', '/admin');
      } else {
        window.history.pushState({}, '', '/');
      }
    }
  };

  const handleOpenRegisterModal = () => {
    setIsRegisterModalOpen(true);
    navigateToTab('beneficiaries');
  };

  const handleViewPortfolio = (beneficiaryId: string) => {
    setPreviousTab(activeTab);
    setSelectedPortfolioBeneficiaryId(beneficiaryId);
    setActiveTab('portfolio');
  };

  // Scroll to top immediately whenever active tab or portfolio beneficiary changes
  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
    const mainElement = document.querySelector('main');
    if (mainElement) {
      mainElement.scrollTop = 0;
    }
  }, [activeTab, selectedPortfolioBeneficiaryId]);

  useEffect(() => {
    const { updatedLoans, newActivityLogs } = updateLoanStatuses(loans);
    setLoans(updatedLoans);
    saveLoans(updatedLoans);
    if (newActivityLogs.length > 0) {
      const combinedLogs = [...newActivityLogs, ...logs];
      setLogs(combinedLogs);
      saveActivityLogs(combinedLogs);
      newActivityLogs.forEach((l) => saveActivityLogToDB(l));
    }
  }, []);

  const summary = calculateFundSummary(totalFund, beneficiaries, loans);

  const handleUpdateTotalFund = async (newAmount: number) => {
    setTotalFund(newAmount);
    const updatedSettings = { ...settings, totalFund: newAmount };
    setSettings(updatedSettings);
    saveSettings(updatedSettings);
    await updateTotalFundInDB(newAmount);
  };

  const handleAddBeneficiary = (bData: Omit<Beneficiary, 'id' | 'createdAt'>) => {
    const currentCohortCount = beneficiaries.filter((b) => b.cohort === bData.cohort).length;
    if (currentCohortCount >= settings.maxPerCohort) {
      return {
        success: false,
        message: `Cohort ${bData.cohort} has reached the maximum limit of ${settings.maxPerCohort} beneficiaries.`,
      };
    }
    const newId = `BEN-${100 + beneficiaries.length + 1}`;
    const newBeneficiary: Beneficiary = { ...bData, id: newId, createdAt: new Date().toISOString().split('T')[0] };
    const updatedBeneficiaries = [newBeneficiary, ...beneficiaries];
    setBeneficiaries(updatedBeneficiaries);
    saveBeneficiaries(updatedBeneficiaries);
    saveBeneficiaryToDB(newBeneficiary);

    const newLog: ActivityLog = {
      id: `LOG-${Date.now()}`,
      timestamp: new Date().toISOString(),
      type: 'REGISTRATION',
      description: `New beneficiary ${newBeneficiary.name} registered in Cohort ${newBeneficiary.cohort}.`,
    };
    const updatedLogs = [newLog, ...logs];
    setLogs(updatedLogs);
    saveActivityLogs(updatedLogs);
    saveActivityLogToDB(newLog);

    return { success: true, message: 'Beneficiary registered successfully.' };
  };

  const handleDisburseLoan = (
    beneficiaryId: string,
    principal: number = 100000,
    tenureMonths: number = 6,
    gracePeriodDays: number = 14,
    adminFeeRate: number = 0
  ) => {
    if (summary.availableCashPool < principal) {
      return {
        success: false,
        message: `Insufficient fund in cash pool. Available: ₦${summary.availableCashPool.toLocaleString()}, Required: ₦${principal.toLocaleString()}`,
      };
    }
    const targetBeneficiary = beneficiaries.find((b) => b.id === beneficiaryId);
    if (!targetBeneficiary) return { success: false, message: 'Beneficiary not found.' };

    const loanId = `LN-${1000 + loans.length + 1}`;
    const disbursementDate = new Date().toISOString().split('T')[0];
    const emi = Math.round((principal / tenureMonths) * 100) / 100;
    const adminFeeAmount = Math.round((principal * (adminFeeRate / 100)) * 100) / 100;
    const repayments = generateAmortizationSchedule(loanId, disbursementDate, principal, tenureMonths, gracePeriodDays);

    const newLoan: Loan = {
      id: loanId,
      beneficiaryId,
      amount: principal,
      tenureMonths,
      adminFeeRate,
      adminFeeAmount,
      monthlyInstallment: emi,
      gracePeriodDays,
      disbursementDate,
      status: 'Active',
      repayments,
    };
    const updatedLoans = [newLoan, ...loans];
    setLoans(updatedLoans);
    saveLoans(updatedLoans);
    saveLoanToDB(newLoan);

    const newLog: ActivityLog = {
      id: `LOG-${Date.now()}`,
      timestamp: new Date().toISOString(),
      type: 'DISBURSEMENT',
      description: `Disbursed ₦${principal.toLocaleString()} loan (#${loanId}) to ${targetBeneficiary.name} with ${gracePeriodDays}-day grace period.`,
      amount: principal,
    };
    const updatedLogs = [newLog, ...logs];
    setLogs(updatedLogs);
    saveActivityLogs(updatedLogs);
    saveActivityLogToDB(newLog);

    return { success: true, message: 'Loan disbursed successfully.' };
  };

  const handleRecordPayment = (
    repaymentId: string,
    amountPaid: number,
    paymentMethod: PaymentMethod,
    referenceNo?: string,
    notes?: string
  ) => {
    let paidBeneficiaryName = '';
    let targetLoan: Loan | undefined;

    const updatedLoans = loans.map((loan) => {
      let containsTarget = false;
      const updatedRepayments = loan.repayments.map((rep) => {
        if (rep.id === repaymentId) {
          containsTarget = true;
          const newPaid = rep.amountPaid + amountPaid;
          const isSettled = newPaid >= rep.amountDue;
          const ben = beneficiaries.find((b) => b.id === loan.beneficiaryId);
          if (ben) paidBeneficiaryName = ben.name;
          const updatedRep = {
            ...rep,
            amountPaid: newPaid,
            paidDate: new Date().toISOString().split('T')[0],
            paymentMethod,
            referenceNo: referenceNo || rep.referenceNo,
            notes: notes || rep.notes,
            status: isSettled ? ('Paid' as const) : ('Partial' as const),
          };
          saveRepaymentToDB(updatedRep);
          return updatedRep;
        }
        return rep;
      });
      const allPaidNow = updatedRepayments.every((r) => r.status === 'Paid');
      const modLoan = { ...loan, status: allPaidNow ? ('Completed' as const) : loan.status, repayments: updatedRepayments };
      if (containsTarget) targetLoan = modLoan;
      return modLoan;
    });

    setLoans(updatedLoans);
    saveLoans(updatedLoans);
    if (targetLoan) saveLoanToDB(targetLoan);

    const newLog: ActivityLog = {
      id: `LOG-${Date.now()}`,
      timestamp: new Date().toISOString(),
      type: 'REPAYMENT',
      description: `Recorded repayment of ₦${amountPaid.toLocaleString()} from ${paidBeneficiaryName || 'Beneficiary'} via ${paymentMethod}.`,
      amount: amountPaid,
    };
    const updatedLogs = [newLog, ...logs];
    setLogs(updatedLogs);
    saveActivityLogs(updatedLogs);
    saveActivityLogToDB(newLog);
  };

  const handleResetData = () => {
    const seeded = resetToSeedData();
    setSettings(seeded.settings);
    setBeneficiaries(seeded.beneficiaries);
    setLoans(seeded.loans);
    setLogs(seeded.logs);
  };

  const handleAdminRefresh = async () => {
    try {
      const [bData, lData, logData] = await Promise.all([
        fetchBeneficiariesFromDB(),
        fetchLoansFromDB(),
        fetchActivityLogsFromDB(),
      ]);
      setBeneficiaries(bData);
      setLoans(lData);
      setLogs(logData);
    } catch (err) {
      console.error('Admin refresh error:', err);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 font-sans antialiased pb-12">
      {/* Rotary Standard Header */}
      <Header
        settings={settings}
        activeTab={activeTab}
        setActiveTab={navigateToTab}
        summary={summary}
        onOpenSettings={() => setIsSettingsOpen(true)}
        onResetData={handleResetData}
        onOpenRegisterModal={handleOpenRegisterModal}
        onOpenDisburseModal={() => navigateToTab('loans')}
        isSuperAdmin={isSuperAdmin}
      />

      {/* Main Container */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6">
        {activeTab === 'dashboard' && (
          <Dashboard
            summary={summary}
            beneficiaries={beneficiaries}
            loans={loans}
            logs={logs}
            onNavigateTab={navigateToTab}
            onOpenRegisterModal={handleOpenRegisterModal}
            onOpenDisburseModal={() => navigateToTab('loans')}
            onExportSummaryCSV={() => exportBeneficiariesCSV(beneficiaries, loans)}
            onViewPortfolio={handleViewPortfolio}
            onUpdateTotalFund={handleUpdateTotalFund}
            isSuperAdmin={isSuperAdmin}
          />
        )}

        {activeTab === 'beneficiaries' && (
          <BeneficiaryList
            beneficiaries={beneficiaries}
            loans={loans}
            onAddBeneficiary={handleAddBeneficiary}
            onDisburseLoan={(beneficiaryId) => { handleDisburseLoan(beneficiaryId); navigateToTab('loans'); }}
            onViewLoanSchedule={() => navigateToTab('repayments')}
            onViewPortfolio={handleViewPortfolio}
            autoOpenRegisterModal={isRegisterModalOpen}
            onCloseRegisterModal={() => setIsRegisterModalOpen(false)}
          />
        )}

        {activeTab === 'loans' && (
          <LoanPortfolio
            loans={loans}
            beneficiaries={beneficiaries}
            availableCashPool={summary.availableCashPool}
            onDisburseLoan={handleDisburseLoan}
            onViewSchedule={() => navigateToTab('repayments')}
            onExportLoanCSV={(loan) => {
              const ben = beneficiaries.find((b) => b.id === loan.beneficiaryId);
              exportLoanAmortizationCSV(loan, ben);
            }}
            onViewPortfolio={handleViewPortfolio}
          />
        )}

        {activeTab === 'repayments' && (
          <RepaymentLedger
            loans={loans}
            beneficiaries={beneficiaries}
            onRecordPayment={handleRecordPayment}
            onPrintReceipt={(repayment, loan, beneficiary) => { setReceiptData({ repayment, loan, beneficiary }); }}
            onExportLedgerCSV={() => exportRepaymentsLedgerCSV(loans, beneficiaries)}
          />
        )}

        {activeTab === 'portfolio' && (
          <BeneficiaryPortfolioView
            beneficiaries={beneficiaries}
            loans={loans}
            selectedBeneficiaryId={selectedPortfolioBeneficiaryId}
            onSelectBeneficiary={(id) => setSelectedPortfolioBeneficiaryId(id)}
            onBack={() => navigateToTab(previousTab)}
            onDisburseLoan={(beneficiaryId) => { handleDisburseLoan(beneficiaryId); }}
            onRecordPayment={handleRecordPayment}
            onPrintReceipt={(repayment, loan, beneficiary) => { setReceiptData({ repayment, loan, beneficiary }); }}
            onExportLoanCSV={(loan) => {
              const ben = beneficiaries.find((b) => b.id === loan.beneficiaryId);
              exportLoanAmortizationCSV(loan, ben);
            }}
          />
        )}

        {activeTab === 'docs' && <DocumentationTab />}

        {activeTab === 'admin' && (
          <AdminPanel
            beneficiaries={beneficiaries}
            loans={loans}
            onRefresh={handleAdminRefresh}
            isSuperAdmin={isSuperAdmin}
            setIsSuperAdmin={handleSetSuperAdmin}
          />
        )}
      </main>

      <ReceiptModal receiptData={receiptData} onClose={() => setReceiptData(null)} />
      <SettingsModal
        settings={settings}
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        onSaveSettings={(newSettings) => { setSettings(newSettings); saveSettings(newSettings); }}
        onResetToSeedData={handleResetData}
      />
    </div>
  );
}
