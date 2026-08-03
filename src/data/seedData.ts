import { Beneficiary, Loan, ActivityLog, SystemSettings } from '../types/microcredit';
import { generateAmortizationSchedule } from '../utils/calculator';

export const DEFAULT_SETTINGS: SystemSettings = {
  organizationName: 'Rotary Club of Lekki Phase 1',
  totalFund: 2000000, // ₦2,000,000 Revolving Fund
  maxPerCohort: 5, // Max 5 beneficiaries per cohort
  defaultLoanAmount: 100000, // ₦100,000 principal
  defaultTenureMonths: 6, // 6 months tenure
  defaultGracePeriodDays: 14, // 14-day grace period
  defaultAdminFeeRate: 0, // 0% social impact
};

export const INITIAL_BENEFICIARIES: Beneficiary[] = [
  {
    id: 'BEN-101',
    name: 'Amina Bello',
    phone: '+234 803 123 4567',
    businessType: 'Fashion & Tailoring Services',
    address: 'Shop 14, Jakande Artisan Market, Lekki Phase 1, Lagos',
    cohort: 1,
    guarantor: {
      name: 'Alhaji Ibrahim Bello',
      phone: '+234 802 987 6543',
      relationship: 'Spouse / Community Elder',
      address: '24 Admiralty Way, Lekki Phase 1, Lagos',
    },
    createdAt: '2026-05-10',
  },
  {
    id: 'BEN-102',
    name: 'Chidi Okonkwo',
    phone: '+234 805 234 5678',
    businessType: 'Auto Spare Parts Retailing',
    address: 'Block B2, Maroko Motor Spare Parts Complex, Lekki',
    cohort: 1,
    guarantor: {
      name: 'Chief Emeka Okonkwo',
      phone: '+234 803 888 7766',
      relationship: 'Older Brother',
      address: '12 Freedom Way, Lekki Phase 1, Lagos',
    },
    createdAt: '2026-05-12',
  },
  {
    id: 'BEN-103',
    name: 'Funke Adebayo',
    phone: '+234 802 345 6789',
    businessType: 'Provisions Store & Frozen Foods',
    address: 'Kiosk 5, Elegushi Market Entrance, Lekki, Lagos',
    cohort: 1,
    guarantor: {
      name: 'Mrs. Yinka Adebayo',
      phone: '+234 809 111 2233',
      relationship: 'Mother',
      address: '5 Chief Yesufu Abiodun Oniru Rd, Oniru, Lekki',
    },
    createdAt: '2026-05-15',
  },
  {
    id: 'BEN-104',
    name: 'Grace Utomi',
    phone: '+234 812 456 7890',
    businessType: 'Catering & Pastry Bakery',
    address: 'Plot 8, Bisola Durosinmi Etti Drive, Lekki Phase 1',
    cohort: 1,
    guarantor: {
      name: 'Pastor Samuel Utomi',
      phone: '+234 806 444 5566',
      relationship: 'Father / Clergy',
      address: 'Plot 8, Bisola Durosinmi Etti Drive, Lekki Phase 1',
    },
    createdAt: '2026-05-18',
  },
  {
    id: 'BEN-105',
    name: 'Suleiman Danjuma',
    phone: '+234 807 567 8901',
    businessType: 'Fruit & Fresh Produce Wholesale',
    address: 'Shed 3, Lekki Wholesale Produce Market, Lagos',
    cohort: 1,
    guarantor: {
      name: 'Malam Garba Danjuma',
      phone: '+234 813 222 3344',
      relationship: 'Uncle',
      address: 'Jakande Estate, Mile 2 Extension, Lekki',
    },
    createdAt: '2026-05-20',
  },

  // Cohort 2
  {
    id: 'BEN-106',
    name: 'Blessing Nwachukwu',
    phone: '+234 808 678 9012',
    businessType: 'Hairdressing Salon & Cosmetics',
    address: 'Suite 3, Admiralty Plaza, Admiralty Way, Lekki Phase 1',
    cohort: 2,
    guarantor: {
      name: 'Elder Jude Nwachukwu',
      phone: '+234 802 777 8899',
      relationship: 'Father',
      address: 'Flat 4, Block C, Lekki Phase 1',
    },
    createdAt: '2026-06-05',
  },
  {
    id: 'BEN-107',
    name: 'Kabiru Sanusi',
    phone: '+234 809 789 0123',
    businessType: 'Shoe Cobbler & Leather Repair',
    address: 'Kiosk 12, Oniru Market, Lekki, Lagos',
    cohort: 2,
    guarantor: {
      name: 'Alhaji Danladi Sanusi',
      phone: '+234 810 999 0011',
      relationship: 'Father',
      address: 'Oniru Private Estate, Lekki',
    },
    createdAt: '2026-06-10',
  },
  {
    id: 'BEN-108',
    name: 'Efe Okojie',
    phone: '+234 810 890 1234',
    businessType: 'Mobile Phone & Laptop Accessories',
    address: 'Shop 9, Providence Street, Lekki Phase 1',
    cohort: 2,
    guarantor: {
      name: 'Mr. Osaro Okojie',
      phone: '+234 803 333 2211',
      relationship: 'Brother',
      address: 'Providence Street, Lekki Phase 1',
    },
    createdAt: '2026-06-12',
  },

  // Cohort 3
  {
    id: 'BEN-109',
    name: 'Mariam Lawal',
    phone: '+234 811 901 2345',
    businessType: 'Fabrics & Ankara Merchant',
    address: 'Shop 22, Lekki New Market, Lekki Phase 1',
    cohort: 3,
    guarantor: {
      name: 'Mrs. Rahamat Lawal',
      phone: '+234 805 444 3322',
      relationship: 'Mother',
      address: 'Lekki Phase 1, Lagos',
    },
    createdAt: '2026-07-02',
  },
  {
    id: 'BEN-110',
    name: 'Emeka Nwosu',
    phone: '+234 813 012 3456',
    businessType: 'Dry Cleaning & Laundry Kiosk',
    address: 'Fola Osibo Road, Lekki Phase 1, Lagos',
    cohort: 3,
    guarantor: {
      name: 'Dr. Kevin Nwosu',
      phone: '+234 802 123 9988',
      relationship: 'Cousin',
      address: 'Fola Osibo Road, Lekki Phase 1',
    },
    createdAt: '2026-07-08',
  },

  // Cohort 4 (Pending Disburse)
  {
    id: 'BEN-111',
    name: 'Zainab Abubakar',
    phone: '+234 814 123 4567',
    businessType: 'Spices & Food Ingredients Shop',
    address: 'Jakande Market Extension, Lekki',
    cohort: 4,
    guarantor: {
      name: 'Mallam Idris Abubakar',
      phone: '+234 803 555 6677',
      relationship: 'Husband',
      address: 'Jakande, Lekki',
    },
    createdAt: '2026-07-25',
  }
];

// Seed Disbursed Loans for Cohort 1 & Cohort 2
export function getInitialLoans(): Loan[] {
  const c1_disbursement = '2026-05-15'; // Month 1
  const c2_disbursement = '2026-06-15'; // Month 2

  // BEN-101 Loan (Cohort 1) - Disbursed May 15, 2026. Paid 3 installments.
  const repayments101 = generateAmortizationSchedule('LN-1001', c1_disbursement, 100000, 6, 14);
  repayments101[0].amountPaid = 16666.67;
  repayments101[0].status = 'Paid';
  repayments101[0].paidDate = '2026-06-28';
  repayments101[0].paymentMethod = 'Bank Transfer';
  repayments101[0].referenceNo = 'TRX-98214-ROT';

  repayments101[1].amountPaid = 16666.67;
  repayments101[1].status = 'Paid';
  repayments101[1].paidDate = '2026-07-28';
  repayments101[1].paymentMethod = 'POS';
  repayments101[1].referenceNo = 'POS-88219-ROT';

  // BEN-102 Loan (Cohort 1) - Disbursed May 15, 2026. Paid 2 installments.
  const repayments102 = generateAmortizationSchedule('LN-1002', c1_disbursement, 100000, 6, 14);
  repayments102[0].amountPaid = 16666.67;
  repayments102[0].status = 'Paid';
  repayments102[0].paidDate = '2026-06-29';
  repayments102[0].paymentMethod = 'Bank Transfer';
  repayments102[0].referenceNo = 'TRX-10293-ROT';

  repayments102[1].amountPaid = 16666.67;
  repayments102[1].status = 'Paid';
  repayments102[1].paidDate = '2026-07-30';
  repayments102[1].paymentMethod = 'Cash';
  repayments102[1].referenceNo = 'CSH-00214-ROT';

  // BEN-103 Loan (Cohort 1) - Disbursed May 15, 2026. Paid 2 installments.
  const repayments103 = generateAmortizationSchedule('LN-1003', c1_disbursement, 100000, 6, 14);
  repayments103[0].amountPaid = 16666.67;
  repayments103[0].status = 'Paid';
  repayments103[0].paidDate = '2026-06-30';
  repayments103[0].paymentMethod = 'Bank Transfer';

  repayments103[1].amountPaid = 16666.67;
  repayments103[1].status = 'Paid';
  repayments103[1].paidDate = '2026-07-31';
  repayments103[1].paymentMethod = 'Bank Transfer';

  // BEN-104 Loan (Cohort 1) - Disbursed May 15, 2026.
  const repayments104 = generateAmortizationSchedule('LN-1004', c1_disbursement, 100000, 6, 14);
  repayments104[0].amountPaid = 16666.67;
  repayments104[0].status = 'Paid';
  repayments104[0].paidDate = '2026-07-02';

  // BEN-105 Loan (Cohort 1) - Disbursed May 15, 2026.
  const repayments105 = generateAmortizationSchedule('LN-1005', c1_disbursement, 100000, 6, 14);
  repayments105[0].amountPaid = 16666.67;
  repayments105[0].status = 'Paid';
  repayments105[0].paidDate = '2026-07-05';

  // BEN-106 Loan (Cohort 2) - Disbursed June 15, 2026. Paid 1 installment.
  const repayments106 = generateAmortizationSchedule('LN-1006', c2_disbursement, 100000, 6, 14);
  repayments106[0].amountPaid = 16666.67;
  repayments106[0].status = 'Paid';
  repayments106[0].paidDate = '2026-07-29';

  return [
    {
      id: 'LN-1001',
      beneficiaryId: 'BEN-101',
      amount: 100000,
      tenureMonths: 6,
      adminFeeRate: 0,
      adminFeeAmount: 0,
      monthlyInstallment: 16666.67,
      gracePeriodDays: 14,
      disbursementDate: c1_disbursement,
      status: 'Active',
      repayments: repayments101,
    },
    {
      id: 'LN-1002',
      beneficiaryId: 'BEN-102',
      amount: 100000,
      tenureMonths: 6,
      adminFeeRate: 0,
      adminFeeAmount: 0,
      monthlyInstallment: 16666.67,
      gracePeriodDays: 14,
      disbursementDate: c1_disbursement,
      status: 'Active',
      repayments: repayments102,
    },
    {
      id: 'LN-1003',
      beneficiaryId: 'BEN-103',
      amount: 100000,
      tenureMonths: 6,
      adminFeeRate: 0,
      adminFeeAmount: 0,
      monthlyInstallment: 16666.67,
      gracePeriodDays: 14,
      disbursementDate: c1_disbursement,
      status: 'Active',
      repayments: repayments103,
    },
    {
      id: 'LN-1004',
      beneficiaryId: 'BEN-104',
      amount: 100000,
      tenureMonths: 6,
      adminFeeRate: 0,
      adminFeeAmount: 0,
      monthlyInstallment: 16666.67,
      gracePeriodDays: 14,
      disbursementDate: c1_disbursement,
      status: 'Active',
      repayments: repayments104,
    },
    {
      id: 'LN-1005',
      beneficiaryId: 'BEN-105',
      amount: 100000,
      tenureMonths: 6,
      adminFeeRate: 0,
      adminFeeAmount: 0,
      monthlyInstallment: 16666.67,
      gracePeriodDays: 14,
      disbursementDate: c1_disbursement,
      status: 'Active',
      repayments: repayments105,
    },
    {
      id: 'LN-1006',
      beneficiaryId: 'BEN-106',
      amount: 100000,
      tenureMonths: 6,
      adminFeeRate: 0,
      adminFeeAmount: 0,
      monthlyInstallment: 16666.67,
      gracePeriodDays: 14,
      disbursementDate: c2_disbursement,
      status: 'Active',
      repayments: repayments106,
    },
  ];
}

export const INITIAL_ACTIVITY_LOGS: ActivityLog[] = [
  {
    id: 'LOG-1',
    timestamp: '2026-05-10T09:00:00Z',
    type: 'REGISTRATION',
    description: 'Initial 5 beneficiaries registered for Cohort 1',
  },
  {
    id: 'LOG-2',
    timestamp: '2026-05-15T10:30:00Z',
    type: 'DISBURSEMENT',
    description: 'Cohort 1 disbursed: ₦500,000 across 5 beneficiaries (₦100,000 each)',
    amount: 500000,
  },
  {
    id: 'LOG-3',
    timestamp: '2026-06-15T11:00:00Z',
    type: 'DISBURSEMENT',
    description: 'Cohort 2 initial disburse: ₦100,000 to Blessing Nwachukwu',
    amount: 100000,
  },
  {
    id: 'LOG-4',
    timestamp: '2026-07-28T14:15:00Z',
    type: 'REPAYMENT',
    description: 'Repayment of ₦16,666.67 received from Amina Bello (#LN-1001)',
    amount: 16666.67,
  },
];
