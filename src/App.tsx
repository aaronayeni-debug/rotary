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
  resetToSeedData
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

import { Sidebar } from './components/Sidebar';
import { TopBar } from './components/TopBar';
import { Dashboard } from './components/Dashboard';
import { BeneficiaryList } from './components/BeneficiaryList';
import { LoanPortfolio } from './components/LoanPortfolio';
import { RepaymentLedger } from './components/RepaymentLedger';
import { BeneficiaryPortfolioView } from './components/BeneficiaryPortfolioView';
import { ReceiptModal } from './components/ReceiptModal';
import { DocumentationTab } from './components/DocumentationTab';
import { SettingsModal } from './components/SettingsModal';

type TabKey = 'dashboard' | 'beneficiaries' | 'loans' | 'repayments' | 'portfolio' | 'docs';

export default function App() {
  const [activeTab, setActiveTab] = useState<TabKey>('dashboard');
  const [settings, setSettings] = useState<SystemSettings>(loadSettings);
  const [beneficiaries, setBeneficiaries] = useState<Beneficiary[]>(loadBeneficiaries);
  const [loans, setLoans] = useState<Loan[]>(loadLoans);
  const [logs, setLogs] = useState<ActivityLog[]>(loadActivityLogs);

  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [receiptData, setReceiptData] = useState<{ repayment: Repayment; loan: Loan; beneficiary?: Beneficiary } | null>(null);
  const [selectedPortfolioBeneficiaryId, setSelectedPortfolioBeneficiaryId] = useState<string>(
    beneficiaries[0]?.id || 'BEN-101'
  );

  const handleViewPortfolio = (beneficiaryId: string) => {
    setSelectedPortfolioBeneficiaryId(beneficiaryId);
    setActiveTab('portfolio');
  };

  useEffect(() => {
    const { updatedLoans, newActivityLogs } = updateLoanStatuses(loans);
    setLoans(updatedLoans);
    saveLoans(updatedLoans);
    if (newActivityLogs.length > 0) {
      const combinedLogs = [...newActivityLogs, ...logs];
      setLogs(combinedLogs);
      saveActivityLogs(combinedLogs);
    }
  }, []);

  const summary = calculateFundSummary(settings.totalFund, beneficiaries, loans);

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

    const newLog: ActivityLog = {
      id: `LOG-${Date.now()}`,
      timestamp: new Date().toISOString(),
      type: 'REGISTRATION',
      description: `New beneficiary ${newBeneficiary.name} registered in Cohort ${newBeneficiary.cohort}.`,
    };
    const updatedLogs = [newLog, ...logs];
    setLogs(updatedLogs);
    saveActivityLogs(updatedLogs);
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
        message: `Insufficient fund. Available: ₦${summary.availableCashPool.toLocaleString()}, Required: ₦${principal.toLocaleString()}`,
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
    const updatedLoans = loans.map((loan) => {
      const updatedRepayments = loan.repayments.map((rep) => {
        if (rep.id === repaymentId) {
          const newPaid = rep.amountPaid + amountPaid;
          const isSettled = newPaid >= rep.amountDue;
          const ben = beneficiaries.find((b) => b.id === loan.beneficiaryId);
          if (ben) paidBeneficiaryName = ben.name;
          return {
            ...rep,
            amountPaid: newPaid,
            paidDate: new Date().toISOString().split('T')[0],
            paymentMethod,
            referenceNo: referenceNo || rep.referenceNo,
            notes: notes || rep.notes,
            status: isSettled ? ('Paid' as const) : ('Partial' as const),
          };
        }
        return rep;
      });
      const allPaidNow = updatedRepayments.every((r) => r.status === 'Paid');
      return { ...loan, status: allPaidNow ? ('Completed' as const) : loan.status, repayments: updatedRepayments };
    });
    setLoans(updatedLoans);
    saveLoans(updatedLoans);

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
  };

  const handleResetData = () => {
    const seeded = resetToSeedData();
    setSettings(seeded.settings);
    setBeneficiaries(seeded.beneficiaries);
    setLoans(seeded.loans);
    setLogs(seeded.logs);
  };

  return (
    <div className="flex h-screen bg-slate-100 overflow-hidden">
      {/* Sidebar */}
      <Sidebar
        settings={settings}
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        summary={summary}
        onOpenSettings={() => setIsSettingsOpen(true)}
        onResetData={handleResetData}
      />

      {/* Main content area */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <TopBar
          activeTab={activeTab}
          onOpenSettings={() => setIsSettingsOpen(true)}
          onResetData={handleResetData}
          onBackToBeneficiaries={() => setActiveTab('beneficiaries')}
        />

        <main className="flex-1 overflow-y-auto">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6">
            {activeTab === 'dashboard' && (
              <Dashboard
                summary={summary}
                beneficiaries={beneficiaries}
                loans={loans}
                logs={logs}
                onNavigateTab={setActiveTab}
                onOpenRegisterModal={() => setActiveTab('beneficiaries')}
                onOpenDisburseModal={() => setActiveTab('loans')}
                onExportSummaryCSV={() => exportBeneficiariesCSV(beneficiaries, loans)}
                onViewPortfolio={handleViewPortfolio}
              />
            )}

            {activeTab === 'beneficiaries' && (
              <BeneficiaryList
                beneficiaries={beneficiaries}
                loans={loans}
                onAddBeneficiary={handleAddBeneficiary}
                onDisburseLoan={(beneficiaryId) => { handleDisburseLoan(beneficiaryId); setActiveTab('loans'); }}
                onViewLoanSchedule={() => setActiveTab('repayments')}
                onViewPortfolio={handleViewPortfolio}
              />
            )}

            {activeTab === 'loans' && (
              <LoanPortfolio
                loans={loans}
                beneficiaries={beneficiaries}
                availableCashPool={summary.availableCashPool}
                onDisburseLoan={handleDisburseLoan}
                onViewSchedule={() => setActiveTab('repayments')}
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
                onBack={() => setActiveTab('beneficiaries')}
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
          </div>
        </main>
      </div>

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
