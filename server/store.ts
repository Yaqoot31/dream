import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { generate520PlusCatalog } from './catalogSeed.ts';
import { buildInitialImageRegistry } from './imageRegistry.ts';
import { buildDefaultFxState, DEFAULT_COUNTRY_PROFILES } from './currency.ts';
import type {
  BankPartnerRecord,
  BrokerLeadRecord,
  DealRecord,
  DispatchJobRecord,
  FraudAlertRecord,
  LegalDocumentRecord,
  PosDeviceRecord,
  PromoCampaignRecord,
  PublicUser,
  RentKrDatabase,
  ReviewRecord,
  RoleRecord,
  SupportTicketRecord,
  TrackingSessionRecord,
  UserRecord,
  VerificationState,
  WithdrawalRequestRecord,
} from './types.ts';

const DATA_DIR = path.resolve(process.cwd(), 'data');
const DB_FILE = path.join(DATA_DIR, 'rentkr-db.json');
const CURRENT_SCHEMA_VERSION = 4;

export function computeTrustScore(v: Omit<VerificationState, 'trustScore'>): number {
  let score = 30;
  if (v.phoneVerified) score += 15;
  if (v.emailVerified) score += 10;
  if (v.govIdVerified) score += 25;
  if (v.photoVerified) score += 10;
  if (v.addressVerified) score += 10;
  return Math.min(100, score);
}

export function toPublicUser(user: UserRecord): PublicUser {
  const { passwordHash: _removed, ...rest } = user;
  void _removed;
  return rest;
}

const DEFAULT_ROLES: RoleRecord[] = [
  {
    key: 'super_admin',
    label: 'Super Admin',
    description: 'Full global platform governance, security, banks, POS devices, roles & settings.',
    permissions: {
      manageUsers: true, manageRoles: true, moderateListings: true, createListings: true,
      manageBookings: true, resolveDisputes: true, viewAuditLogs: true, editSettings: true,
      viewAnalytics: true, managePayments: true, manageBanksAndPos: true,
    },
  },
  {
    key: 'admin',
    label: 'Admin',
    description: 'Operational admin managing users, listings, disputes, promos, and bank campaigns.',
    permissions: {
      manageUsers: true, manageRoles: false, moderateListings: true, createListings: true,
      manageBookings: true, resolveDisputes: true, viewAuditLogs: true, editSettings: true,
      viewAnalytics: true, managePayments: true, manageBanksAndPos: true,
    },
  },
  {
    key: 'moderator',
    label: 'Moderator',
    description: 'Reviews listings (including pharmacy Rx compliance), flags fraud, resolves disputes.',
    permissions: {
      manageUsers: false, manageRoles: false, moderateListings: true, createListings: false,
      manageBookings: true, resolveDisputes: true, viewAuditLogs: true, editSettings: false,
      viewAnalytics: true, managePayments: false, manageBanksAndPos: false,
    },
  },
  {
    key: 'vendor',
    label: 'Merchant / Owner',
    description: 'Manages stores, products, rentals, POS devices, offers, and payouts.',
    permissions: {
      manageUsers: false, manageRoles: false, moderateListings: false, createListings: true,
      manageBookings: true, resolveDisputes: false, viewAuditLogs: false, editSettings: false,
      viewAnalytics: true, managePayments: true, manageBanksAndPos: false,
    },
  },
  {
    key: 'broker',
    label: 'Broker / Agent',
    description: 'Connects buyers, renters, and owners; tracks referral leads and commissions.',
    permissions: {
      manageUsers: false, manageRoles: false, moderateListings: false, createListings: true,
      manageBookings: false, resolveDisputes: false, viewAuditLogs: false, editSettings: false,
      viewAnalytics: true, managePayments: false, manageBanksAndPos: false,
    },
  },
  {
    key: 'driver',
    label: 'Driver / Courier',
    description: 'Accepts taxi rides, food/grocery/medicine deliveries, and completes proof-of-delivery.',
    permissions: {
      manageUsers: false, manageRoles: false, moderateListings: false, createListings: false,
      manageBookings: true, resolveDisputes: false, viewAuditLogs: false, editSettings: false,
      viewAnalytics: false, managePayments: false, manageBanksAndPos: false,
    },
  },
  {
    key: 'worker',
    label: 'Service Worker',
    description: 'Receives hourly to full-time hiring contracts, updates job status & tracks earnings.',
    permissions: {
      manageUsers: false, manageRoles: false, moderateListings: false, createListings: false,
      manageBookings: true, resolveDisputes: false, viewAuditLogs: false, editSettings: false,
      viewAnalytics: false, managePayments: false, manageBanksAndPos: false,
    },
  },
  {
    key: 'customer',
    label: 'Customer',
    description: 'Rents, buys, orders groceries/food/medicines, hires workers, books rides & makes offers.',
    permissions: {
      manageUsers: false, manageRoles: false, moderateListings: false, createListings: false,
      manageBookings: false, resolveDisputes: false, viewAuditLogs: false, editSettings: false,
      viewAnalytics: false, managePayments: false, manageBanksAndPos: false,
    },
  },
];

function buildBankPartners(): BankPartnerRecord[] {
  return [
    {
      id: 'bank-hbl',
      name: 'HBL Connect',
      shortCode: 'HBL',
      country: 'Pakistan',
      accentColor: '#059669',
      cardNetworks: ['Visa', 'Mastercard', 'PayPak'],
      offerTitle: '10% off Groceries, Bakery & Medicines',
      discountPercent: 10,
      cashbackPercent: 2,
      minSpendPkr: 1500,
      maxDiscountPkr: 5000,
      eligibleCategories: ['groceries', 'food', 'medicines'],
      active: true,
      sandboxNotice: true,
      validUntil: '2027-12-31',
    },
    {
      id: 'bank-meezan',
      name: 'Meezan Partner',
      shortCode: 'MEEZ',
      country: 'Pakistan',
      accentColor: '#6d28d9',
      cardNetworks: ['Mastercard', 'Debit'],
      offerTitle: '8% Student Discount on Education & Housing',
      discountPercent: 8,
      cashbackPercent: 0,
      minSpendPkr: 5000,
      maxDiscountPkr: 12000,
      eligibleCategories: ['education', 'housing', 'furniture'],
      instalmentMonths: 6,
      active: true,
      sandboxNotice: true,
      validUntil: '2027-12-31',
    },
    {
      id: 'bank-scb',
      name: 'Standard Chartered',
      shortCode: 'SCB',
      country: 'Global',
      accentColor: '#0284c7',
      cardNetworks: ['Visa', 'Mastercard'],
      offerTitle: '12% off Vehicles, Travel & Electronics',
      discountPercent: 12,
      cashbackPercent: 3,
      minSpendPkr: 4000,
      maxDiscountPkr: 15000,
      eligibleCategories: ['vehicles', 'electronics', 'tools', 'lifestyle'],
      instalmentMonths: 12,
      active: true,
      sandboxNotice: true,
      validUntil: '2027-12-31',
    },
    {
      id: 'bank-enbd',
      name: 'Emirates NBD',
      shortCode: 'ENBD',
      country: 'UAE',
      accentColor: '#1d4ed8',
      cardNetworks: ['Visa', 'Apple Pay'],
      offerTitle: '15% off Fashion & Dining Orders',
      discountPercent: 15,
      cashbackPercent: 2,
      minSpendPkr: 3000,
      maxDiscountPkr: 10000,
      eligibleCategories: ['fashion', 'food'],
      active: true,
      sandboxNotice: true,
      validUntil: '2027-12-31',
    },
    {
      id: 'bank-hsbc',
      name: 'HSBC International',
      shortCode: 'HSBC',
      country: 'Global',
      accentColor: '#dc2626',
      cardNetworks: ['Visa', 'Mastercard', 'Google Pay'],
      offerTitle: '7% Cashback on Services & Hiring',
      discountPercent: 5,
      cashbackPercent: 7,
      minSpendPkr: 2500,
      maxDiscountPkr: 8000,
      eligibleCategories: ['services', 'hiring', 'education'],
      active: true,
      sandboxNotice: true,
      validUntil: '2027-12-31',
    },
    {
      id: 'bank-wallet',
      name: 'Rent Kr Unified Wallet',
      shortCode: 'RKR',
      country: 'Global',
      accentColor: '#0f172a',
      cardNetworks: ['Escrow Balance', 'QR'],
      offerTitle: '3% Instant Cashback Across All Categories',
      discountPercent: 3,
      cashbackPercent: 3,
      minSpendPkr: 500,
      maxDiscountPkr: 4000,
      eligibleCategories: ['housing', 'vehicles', 'groceries', 'food', 'medicines', 'fashion', 'electronics', 'furniture', 'tools', 'education', 'services', 'hiring', 'lifestyle'],
      active: true,
      sandboxNotice: true,
      validUntil: '2027-12-31',
    },
  ];
}

function buildPosDevices(): PosDeviceRecord[] {
  const now = new Date().toISOString();
  return [
    {
      id: 'pos-01',
      storeName: 'FreshCart Mart',
      vendorId: 'usr-vendor-ahmed',
      terminalSerial: 'RKR-POS-KHI-1042',
      model: 'PAX A920 Pro Smart',
      provider: 'Partner Acquirer SDK (Sandbox)',
      country: 'Pakistan',
      city: 'Karachi',
      status: 'online',
      supportsQr: true,
      supportsContactless: true,
      totalVolumePkr: 482000,
      transactionCount: 164,
      lastHeartbeatAt: now,
      createdAt: now,
    },
    {
      id: 'pos-02',
      storeName: 'HealthPlus Pharmacy',
      vendorId: 'usr-vendor-sana',
      terminalSerial: 'RKR-POS-LHR-2088',
      model: 'Verifone V400m NFC',
      provider: 'Partner Acquirer SDK (Sandbox)',
      country: 'Pakistan',
      city: 'Lahore',
      status: 'online',
      supportsQr: true,
      supportsContactless: true,
      totalVolumePkr: 319500,
      transactionCount: 211,
      lastHeartbeatAt: now,
      createdAt: now,
    },
    {
      id: 'pos-03',
      storeName: 'Oven & Crumb Bakery',
      vendorId: 'usr-vendor-ahmed',
      terminalSerial: 'RKR-POS-DXB-3105',
      model: 'Ingenico Move/5000',
      provider: 'Global Acquirer API (Sandbox)',
      country: 'UAE',
      city: 'Dubai',
      status: 'online',
      supportsQr: true,
      supportsContactless: true,
      totalVolumePkr: 245000,
      transactionCount: 98,
      lastHeartbeatAt: now,
      createdAt: now,
    },
    {
      id: 'pos-04',
      storeName: 'TechVault Rent Kr',
      vendorId: 'usr-vendor-sana',
      terminalSerial: 'RKR-POS-LDN-4410',
      model: 'Stripe Terminal S700',
      provider: 'Stripe Terminal (Pending Live Key)',
      country: 'United Kingdom',
      city: 'London',
      status: 'maintenance',
      supportsQr: true,
      supportsContactless: true,
      totalVolumePkr: 890000,
      transactionCount: 47,
      lastHeartbeatAt: now,
      createdAt: now,
    },
  ];
}

function buildPromos(): PromoCampaignRecord[] {
  return [
    {
      id: 'prm-1',
      code: 'WELCOME10',
      title: 'Welcome First-Order 10% Off',
      discountPercent: 10,
      maxDiscountPkr: 3500,
      minSpendPkr: 1000,
      eligibleCategories: ['housing', 'vehicles', 'groceries', 'food', 'medicines', 'fashion', 'electronics', 'furniture', 'tools', 'education', 'services', 'hiring', 'lifestyle'],
      redemptions: 42,
      maxRedemptions: 1000,
      active: true,
      validUntil: '2027-12-31',
    },
    {
      id: 'prm-2',
      code: 'STUDENT15',
      title: 'International Student Support 15%',
      discountPercent: 15,
      maxDiscountPkr: 8000,
      minSpendPkr: 2000,
      eligibleCategories: ['education', 'housing', 'electronics', 'furniture'],
      redemptions: 19,
      maxRedemptions: 500,
      active: true,
      validUntil: '2027-12-31',
    },
    {
      id: 'prm-3',
      code: 'HEALTH10',
      title: 'Essential Pharmacy & Wellness 10%',
      discountPercent: 10,
      maxDiscountPkr: 2500,
      minSpendPkr: 800,
      eligibleCategories: ['medicines', 'groceries'],
      redemptions: 27,
      maxRedemptions: 1000,
      active: true,
      validUntil: '2027-12-31',
    },
  ];
}

function buildLegalDocs(): LegalDocumentRecord[] {
  const now = new Date().toISOString();
  return [
    {
      id: 'leg-customer',
      audience: 'customer',
      title: 'Customer Terms, Rental & Refund Policy',
      version: 'v2.0',
      jurisdiction: 'Global Template (Local Legal Review Required)',
      summary: 'Covers escrow holds, cancellation tiers, micro-rental start/end metering, late-return fees, and 48-hour dispute SLA.',
      updatedAt: now,
      acceptedBy: [],
    },
    {
      id: 'leg-vendor',
      audience: 'vendor',
      title: 'Merchant, Landlord & POS Terminal Agreement',
      version: 'v2.0',
      jurisdiction: 'Global Template (Local Legal Review Required)',
      summary: 'Defines listing authenticity, verified photography, commission rates, bank partnership offer funding, and POS settlement terms.',
      updatedAt: now,
      acceptedBy: [],
    },
    {
      id: 'leg-pharmacy',
      audience: 'pharmacy',
      title: 'Medicines & Prescription Compliance Policy',
      version: 'v1.4',
      jurisdiction: 'National Health Regulator Adaptable',
      summary: 'Mandates licensed pharmacist review before dispensing Rx-flagged items, temperature-safe delivery, and non-returnable safety rules.',
      updatedAt: now,
      acceptedBy: [],
    },
    {
      id: 'leg-broker',
      audience: 'broker',
      title: 'Broker & Referral Commission Agreement',
      version: 'v1.6',
      jurisdiction: 'Global Template (Local Legal Review Required)',
      summary: 'Establishes transparent fixed/percentage commission disclosures, lead attribution rules, and payout verification checks.',
      updatedAt: now,
      acceptedBy: [],
    },
    {
      id: 'leg-worker',
      audience: 'worker',
      title: 'Independent Contractor & On-Demand Service Terms',
      version: 'v1.5',
      jurisdiction: 'Global Template (Local Legal Review Required)',
      summary: 'Outlines 1-hour to full-time engagements, attendance confirmation, confidentiality obligations, and completion payouts.',
      updatedAt: now,
      acceptedBy: [],
    },
  ];
}

function buildDispatchJobs(): DispatchJobRecord[] {
  const now = new Date().toISOString();
  return [
    {
      id: 'job-1',
      jobNumber: 'RKR-TRIP-401',
      type: 'taxi',
      customerId: 'usr-cust-imran',
      customerName: 'Imran Hussain',
      title: 'Airport Transfer — Jinnah International',
      pickup: 'Clifton Block 4, Karachi',
      dropoff: 'KHI Terminal 1',
      vehicleOrRole: 'Executive Hybrid Sedan',
      distanceKm: 19.4,
      farePkr: 2450,
      currency: 'PKR',
      status: 'en_route',
      assigneeName: 'Kamran Malik',
      scheduledFor: now,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'job-2',
      jobNumber: 'RKR-MED-208',
      type: 'medicine_delivery',
      customerId: 'usr-cust-fatima',
      customerName: 'Fatima Ali',
      title: 'Urgent Pharmacy Pack (Rx Checked)',
      pickup: 'HealthPlus Pharmacy, Gulberg',
      dropoff: 'DHA Phase 5, Lahore',
      vehicleOrRole: 'Thermal Courier Bike',
      distanceKm: 6.2,
      farePkr: 350,
      currency: 'PKR',
      status: 'assigned',
      assigneeName: 'Bilal Raza',
      scheduledFor: now,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'job-3',
      jobNumber: 'RKR-GRO-119',
      type: 'grocery_delivery',
      customerId: 'usr-cust-fatima',
      customerName: 'Fatima Ali',
      title: 'FreshCart Express Basket (12 items)',
      pickup: 'FreshCart Mart, F-7',
      dropoff: 'NUST H-12, Islamabad',
      vehicleOrRole: 'Express Electric Bike',
      distanceKm: 8.7,
      farePkr: 400,
      currency: 'PKR',
      status: 'requested',
      assigneeName: 'Pending Dispatch',
      scheduledFor: now,
      createdAt: now,
      updatedAt: now,
    },
  ];
}

function buildBrokerLeads(): BrokerLeadRecord[] {
  const now = new Date().toISOString();
  return [
    {
      id: 'brk-1',
      brokerId: 'usr-vendor-ahmed',
      brokerName: 'Ahmed Khan',
      clientName: 'Zainab Corporate Housing',
      category: 'housing',
      dealValuePkr: 240000,
      commissionRatePercent: 4,
      commissionPkr: 9600,
      status: 'converted',
      createdAt: now,
    },
    {
      id: 'brk-2',
      brokerId: 'usr-vendor-sana',
      brokerName: 'Sana Tariq',
      clientName: 'Apex Summit Fleet Rental',
      category: 'vehicles',
      dealValuePkr: 185000,
      commissionRatePercent: 5,
      commissionPkr: 9250,
      status: 'paid',
      createdAt: now,
    },
  ];
}

function buildInitialSeed(): RentKrDatabase {
  const now = new Date().toISOString();
  const daysAgo = (d: number) => new Date(Date.now() - d * 86_400_000).toISOString();

  const users: UserRecord[] = [
    {
      id: 'usr-vendor-ahmed',
      name: 'Ahmed Khan',
      email: 'ahmed.owner@rentkr.com',
      phone: '+92 300 411 2290',
      country: 'Pakistan',
      city: 'Karachi',
      role: 'vendor',
      extraRoles: ['broker'],
      status: 'active',
      passwordHash: '',
      avatar: '/testimonial-1.jpg',
      walletBalancePkr: 185000,
      escrowHeldPkr: 35000,
      loyaltyPoints: 1240,
      preferredCurrency: 'PKR',
      referralCode: 'AHMED-RK',
      verification: {
        phoneVerified: true, emailVerified: true, govIdVerified: true,
        photoVerified: true, addressVerified: true, trustScore: 100,
      },
      createdAt: daysAgo(62),
      lastActiveAt: daysAgo(0),
    },
    {
      id: 'usr-cust-fatima',
      name: 'Fatima Ali',
      email: 'fatima.student@rentkr.com',
      phone: '+92 321 778 9012',
      country: 'Pakistan',
      city: 'Lahore',
      role: 'customer',
      status: 'active',
      passwordHash: '',
      avatar: '/testimonial-2.jpg',
      walletBalancePkr: 92000,
      escrowHeldPkr: 18000,
      loyaltyPoints: 620,
      preferredCurrency: 'PKR',
      referralCode: 'FATIMA-RK',
      verification: {
        phoneVerified: true, emailVerified: true, govIdVerified: true,
        photoVerified: true, addressVerified: false, trustScore: 90,
      },
      createdAt: daysAgo(45),
      lastActiveAt: daysAgo(0),
    },
    {
      id: 'usr-cust-imran',
      name: 'Imran Hussain',
      email: 'imran.exec@rentkr.com',
      phone: '+92 333 980 4421',
      country: 'UAE',
      city: 'Dubai',
      role: 'customer',
      status: 'active',
      passwordHash: '',
      avatar: '/testimonial-3.jpg',
      walletBalancePkr: 410000,
      escrowHeldPkr: 45000,
      loyaltyPoints: 2150,
      preferredCurrency: 'USD',
      referralCode: 'IMRAN-RK',
      verification: {
        phoneVerified: true, emailVerified: true, govIdVerified: true,
        photoVerified: true, addressVerified: true, trustScore: 100,
      },
      createdAt: daysAgo(30),
      lastActiveAt: daysAgo(1),
    },
    {
      id: 'usr-vendor-sana',
      name: 'Sana Tariq',
      email: 'sana.fleet@rentkr.com',
      phone: '+92 315 204 8810',
      country: 'United Kingdom',
      city: 'London',
      role: 'vendor',
      extraRoles: ['broker'],
      status: 'active',
      passwordHash: '',
      avatar: '/about-person.jpg',
      walletBalancePkr: 260000,
      escrowHeldPkr: 20000,
      loyaltyPoints: 980,
      preferredCurrency: 'GBP',
      referralCode: 'SANA-RK',
      verification: {
        phoneVerified: true, emailVerified: true, govIdVerified: true,
        photoVerified: false, addressVerified: true, trustScore: 90,
      },
      createdAt: daysAgo(28),
      lastActiveAt: daysAgo(1),
    },
  ];

  const listings = generate520PlusCatalog({
    ahmed: 'usr-vendor-ahmed',
    sana: 'usr-vendor-sana',
  });
  const imageAssets = buildInitialImageRegistry(listings);

  const bookings: RentKrDatabase['bookings'] = [
    {
      id: 'bkg-1001',
      invoiceNumber: 'RKR-2027-1001',
      listingId: listings[0].id,
      listingTitle: listings[0].title,
      category: listings[0].category,
      mode: 'rent',
      customerId: 'usr-cust-fatima',
      customerName: 'Fatima Ali',
      vendorId: listings[0].ownerId,
      vendorName: listings[0].ownerName,
      startDate: '2027-01-05',
      durationUnits: 1,
      priceUnit: listings[0].priceUnit,
      subtotalPkr: listings[0].pricePerUnitPkr,
      depositPkr: listings[0].depositPkr,
      platformFeePkr: Math.round(listings[0].pricePerUnitPkr * 0.05),
      bankDiscountPkr: 0,
      promoDiscountPkr: 0,
      totalPkr: listings[0].pricePerUnitPkr + listings[0].depositPkr + Math.round(listings[0].pricePerUnitPkr * 0.05),
      currency: 'PKR',
      paymentMethod: 'wallet',
      status: 'confirmed',
      escrowStatus: 'held',
      isTryBeforeBuy: false,
      createdAt: daysAgo(6),
      updatedAt: daysAgo(5),
    },
    {
      id: 'bkg-1002',
      invoiceNumber: 'RKR-2027-1002',
      listingId: 'lst-vehicles-001',
      listingTitle: 'Hybrid Sedan — Lahore',
      category: 'vehicles',
      mode: 'rent',
      customerId: 'usr-cust-imran',
      customerName: 'Imran Hussain',
      vendorId: 'usr-vendor-sana',
      vendorName: 'Sana Tariq',
      startDate: '2027-01-08',
      durationUnits: 2,
      priceUnit: 'day',
      subtotalPkr: 28000,
      depositPkr: 20000,
      platformFeePkr: 1400,
      bankDiscountPkr: 3360,
      promoDiscountPkr: 0,
      totalPkr: 46040,
      currency: 'USD',
      bankPartnerId: 'bank-scb',
      bankOfferLabel: 'SCB 12% off Vehicles',
      paymentMethod: 'card_token',
      status: 'completed',
      escrowStatus: 'released',
      isTryBeforeBuy: false,
      createdAt: daysAgo(12),
      updatedAt: daysAgo(9),
    },
  ];

  const offers: RentKrDatabase['offers'] = [
    {
      id: 'off-1',
      listingId: 'lst-housing-001',
      listingTitle: listings[0].title,
      category: 'housing',
      buyerId: 'usr-cust-fatima',
      buyerName: 'Fatima Ali',
      vendorId: 'usr-vendor-ahmed',
      vendorName: 'Ahmed Khan',
      originalPricePkr: listings[0].pricePerUnitPkr,
      offeredPricePkr: Math.round(listings[0].pricePerUnitPkr * 0.9),
      message: 'Signing a 6-month student lease — can we agree on a 10% loyalty rate?',
      status: 'pending',
      createdAt: daysAgo(1),
      updatedAt: daysAgo(1),
    },
  ];

  const fxState = buildDefaultFxState();
  const countryProfiles = DEFAULT_COUNTRY_PROFILES.map((c) => ({ ...c }));

  const deals: DealRecord[] = [
    {
      id: 'deal-daily-1',
      code: 'FLASH20',
      title: 'Daily Flash: 20% off Electronics & Tech',
      description: 'Valid on same-day electronics, cameras, and laptop micro-rentals across global hubs.',
      type: 'daily',
      discountPercent: 20,
      maxDiscountPkr: 10000,
      minSpendPkr: 1000,
      eligibleCategories: ['electronics', 'tools'],
      applicableCountries: ['ALL'],
      startsAt: daysAgo(1),
      validUntil: '2027-06-30T23:59:59.000Z',
      restrictions: 'One redemption per booking. Excludes security deposits.',
      createdById: 'system',
      createdByName: 'Rent Kr Global',
      redemptions: 18,
      maxRedemptions: 500,
      active: true,
      createdAt: daysAgo(1),
    },
    {
      id: 'deal-weekly-2',
      code: 'GROCERY15',
      title: 'Weekly Essentials: 15% off Groceries & Pharmacy',
      description: 'Save on fresh groceries, bakery orders, and OTC pharmacy deliveries every week.',
      type: 'weekly',
      discountPercent: 15,
      maxDiscountPkr: 4000,
      minSpendPkr: 800,
      eligibleCategories: ['groceries', 'food', 'medicines'],
      applicableCountries: ['PK', 'IN', 'AE', 'SA'],
      startsAt: daysAgo(3),
      validUntil: '2027-12-31T23:59:59.000Z',
      restrictions: 'Rx medicines still require pharmacist verification.',
      createdById: 'system',
      createdByName: 'Rent Kr Global',
      redemptions: 41,
      maxRedemptions: 1500,
      active: true,
      createdAt: daysAgo(3),
    },
    {
      id: 'deal-corp-3',
      code: 'CORP18',
      title: 'Corporate Fleet & Office Discount 18%',
      description: 'Tailored for registered teams booking commercial spaces, vehicles, and worker crews.',
      type: 'corporate',
      discountPercent: 18,
      maxDiscountPkr: 25000,
      minSpendPkr: 15000,
      eligibleCategories: ['housing', 'vehicles', 'hiring', 'services', 'furniture'],
      applicableCountries: ['ALL'],
      startsAt: daysAgo(7),
      validUntil: '2027-12-31T23:59:59.000Z',
      restrictions: 'Available to verified accounts and business partners.',
      createdById: 'usr-vendor-ahmed',
      createdByName: 'Ahmed Khan',
      redemptions: 12,
      maxRedemptions: 300,
      active: true,
      createdAt: daysAgo(7),
    },
    {
      id: 'deal-country-4',
      code: 'UKSTUDENT12',
      title: 'UK & EU Student Housing & Study 12% Off',
      description: 'Regional welcome rate for international students renting rooms, laptops, or study kits.',
      type: 'country',
      discountPercent: 12,
      maxDiscountPkr: 15000,
      minSpendPkr: 3000,
      eligibleCategories: ['housing', 'education', 'electronics'],
      applicableCountries: ['GB', 'EU', 'CA', 'AU'],
      startsAt: daysAgo(5),
      validUntil: '2027-12-31T23:59:59.000Z',
      restrictions: 'Valid in United Kingdom, EU, Canada, and Australia.',
      createdById: 'system',
      createdByName: 'Rent Kr Global',
      redemptions: 9,
      maxRedemptions: 400,
      active: true,
      createdAt: daysAgo(5),
    },
    {
      id: 'deal-first-5',
      code: 'FIRSTTIME10',
      title: 'First-Time Customer Welcome 10%',
      description: 'Instant savings across all 13 categories for newly registered Rent Kr members.',
      type: 'first_time',
      discountPercent: 10,
      maxDiscountPkr: 5000,
      minSpendPkr: 500,
      eligibleCategories: ['housing', 'vehicles', 'groceries', 'food', 'medicines', 'fashion', 'electronics', 'furniture', 'tools', 'education', 'services', 'hiring', 'lifestyle'],
      applicableCountries: ['ALL'],
      startsAt: daysAgo(10),
      validUntil: '2027-12-31T23:59:59.000Z',
      restrictions: 'New accounts only. Cannot stack with duplicate promo codes.',
      createdById: 'system',
      createdByName: 'Rent Kr Global',
      redemptions: 63,
      maxRedemptions: 2000,
      active: true,
      createdAt: daysAgo(10),
    },
  ];

  const reviews: ReviewRecord[] = [
    {
      id: 'rev-1',
      listingId: 'lst-vehicles-001',
      listingTitle: 'Hybrid Sedan — Lahore',
      providerId: 'usr-vendor-sana',
      providerName: 'Sana Tariq',
      reviewerId: 'usr-cust-imran',
      reviewerName: 'Imran Hussain',
      transactionRef: 'RKR-2027-1002',
      ratingOverall: 5,
      ratingQuality: 5,
      ratingTimeliness: 5,
      ratingCommunication: 5,
      comment: 'Spotless hybrid sedan, transparent USD conversion at checkout, and smooth escrow release.',
      verifiedTransaction: true,
      integrityHash: crypto.createHash('sha256').update('rev-1:RKR-2027-1002:usr-cust-imran:5').digest('hex').slice(0, 24),
      status: 'approved',
      createdAt: daysAgo(8),
    },
  ];

  const withdrawals: WithdrawalRequestRecord[] = [
    {
      id: 'wdr-1',
      requestNumber: 'RKR-WDR-901',
      userId: 'usr-vendor-sana',
      userName: 'Sana Tariq',
      userRole: 'vendor',
      amountPkr: 45000,
      currency: 'GBP',
      exchangeRateLocked: fxState.ratesFromPkr.GBP,
      amountInCurrency: Number((45000 * fxState.ratesFromPkr.GBP).toFixed(2)),
      payoutMethod: 'bank_transfer',
      accountMask: 'GB•• •••• 4410',
      status: 'approved',
      adminNote: 'Verified against settled vehicle rental earnings.',
      createdAt: daysAgo(3),
      updatedAt: daysAgo(2),
    },
  ];

  const trackingSessions: TrackingSessionRecord[] = [
    {
      id: 'trk-1',
      jobId: 'job-1',
      jobNumber: 'RKR-TRIP-401',
      title: 'Airport Transfer — Jinnah International',
      type: 'taxi',
      customerId: 'usr-cust-imran',
      customerName: 'Imran Hussain',
      assigneeName: 'Kamran Malik',
      pickup: 'Clifton Block 4, Karachi',
      dropoff: 'KHI Terminal 1',
      pickupLat: 24.8138,
      pickupLng: 67.0300,
      dropoffLat: 24.9065,
      dropoffLng: 67.1608,
      currentLat: 24.8615,
      currentLng: 67.0924,
      etaMinutes: 14,
      progressPercent: 56,
      routeStatus: 'active',
      consentGranted: true,
      isDemoSimulation: true,
      history: [
        { lat: 24.8138, lng: 67.0300, speedKmh: 0, note: 'Picked up passenger at Clifton Block 4', source: 'manual_demo_update', timestamp: daysAgo(0) },
        { lat: 24.8615, lng: 67.0924, speedKmh: 46, note: 'En route via Shahrah-e-Faisal (demo ping)', source: 'manual_demo_update', timestamp: now },
      ],
      updatedAt: now,
    },
    {
      id: 'trk-2',
      jobId: 'job-2',
      jobNumber: 'RKR-MED-208',
      title: 'Urgent Pharmacy Pack (Rx Checked)',
      type: 'medicine_delivery',
      customerId: 'usr-cust-fatima',
      customerName: 'Fatima Ali',
      assigneeName: 'Bilal Raza',
      pickup: 'HealthPlus Pharmacy, Gulberg',
      dropoff: 'DHA Phase 5, Lahore',
      pickupLat: 31.5102,
      pickupLng: 74.3441,
      dropoffLat: 31.4697,
      dropoffLng: 74.4094,
      currentLat: 31.5102,
      currentLng: 74.3441,
      etaMinutes: 22,
      progressPercent: 18,
      routeStatus: 'awaiting_consent',
      consentGranted: false,
      isDemoSimulation: true,
      history: [
        { lat: 31.5102, lng: 74.3441, speedKmh: 0, note: 'Dispatched from pharmacy (awaiting courier GPS consent)', source: 'manual_demo_update', timestamp: now },
      ],
      updatedAt: now,
    },
  ];

  const supportTickets: SupportTicketRecord[] = [
    {
      id: 'tkt-1',
      ticketNumber: 'RKR-SUP-501',
      userId: 'usr-cust-fatima',
      userName: 'Fatima Ali',
      userRole: 'customer',
      subject: 'Invoice currency breakdown question for RKR-2027-1001',
      category: 'payment',
      priority: 'medium',
      status: 'in_progress',
      linkedRef: 'RKR-2027-1001',
      messages: [
        {
          id: 'tmsg-1',
          senderId: 'usr-cust-fatima',
          senderName: 'Fatima Ali',
          senderRole: 'customer',
          body: 'Hi team, can you confirm whether my GST and escrow deposit remain locked if FX rates change?',
          createdAt: daysAgo(1),
        },
        {
          id: 'tmsg-2',
          senderId: 'system',
          senderName: 'Rent Kr Support Desk',
          senderRole: 'admin',
          body: 'Confirmed! Your booking permanently locks its exchange rate, tax percentage, and final payable total at checkout confirmation.',
          createdAt: now,
        },
      ],
      createdAt: daysAgo(1),
      updatedAt: now,
    },
  ];

  const fraudAlerts: FraudAlertRecord[] = [
    {
      id: 'frd-1',
      severity: 'low',
      code: 'NEW_DEVICE_CHECK',
      actorId: 'usr-vendor-ahmed',
      actorName: 'Ahmed Khan',
      detail: 'Sample security rule log: cross-country currency switch observed (PKR → AED). No suspicious payout detected.',
      status: 'reviewed',
      createdAt: daysAgo(2),
    },
  ];

  return {
    schemaVersion: CURRENT_SCHEMA_VERSION,
    adminClaimed: false,
    users,
    roles: DEFAULT_ROLES,
    listings,
    imageAssets,
    bookings,
    orders: [],
    offers,
    bankPartners: buildBankPartners(),
    posDevices: buildPosDevices(),
    dispatchJobs: buildDispatchJobs(),
    brokerLeads: buildBrokerLeads(),
    promos: buildPromos(),
    deals,
    reviews,
    withdrawals,
    trackingSessions,
    supportTickets,
    fraudAlerts,
    countryProfiles,
    fxState,
    legalDocs: buildLegalDocs(),
    transactions: [
      {
        id: 'tx-2001',
        userId: 'usr-cust-fatima',
        type: 'topup',
        amountPkr: 120000,
        reference: 'TOP-9012',
        description: 'Wallet top-up via partner bank transfer',
        status: 'completed',
        createdAt: daysAgo(8),
      },
      {
        id: 'tx-2002',
        userId: 'usr-vendor-sana',
        type: 'commission',
        amountPkr: 9250,
        reference: 'BRK-2027-02',
        description: 'Broker commission settled for Apex Summit Fleet Rental',
        status: 'completed',
        createdAt: daysAgo(4),
      },
    ],
    messages: [
      {
        id: 'msg-1',
        threadId: listings[0].id,
        listingId: listings[0].id,
        senderId: 'usr-cust-fatima',
        senderName: 'Fatima Ali',
        senderRole: 'customer',
        body: 'Hi Ahmed, is this available for semester move-in with escrow protection?',
        createdAt: daysAgo(2),
      },
      {
        id: 'msg-2',
        threadId: listings[0].id,
        listingId: listings[0].id,
        senderId: 'usr-vendor-ahmed',
        senderName: 'Ahmed Khan',
        senderRole: 'vendor',
        body: 'Yes! Move-in is ready and bank offer instalments are supported at checkout.',
        createdAt: daysAgo(1),
      },
    ],
    notifications: [
      {
        id: 'ntf-1',
        userId: 'all',
        title: 'Rent Kr Super App Ready',
        message: `${listings.length} verified listings across 13 categories (incl. Medicines) with unified bank offers.`,
        category: 'system',
        read: false,
        createdAt: now,
      },
      {
        id: 'ntf-2',
        userId: 'all',
        title: 'Partner Bank Offers Active',
        message: 'HBL 10% off Groceries/Medicines, SCB 12% off Vehicles/Electronics, Meezan 8% Student discount.',
        category: 'payment',
        read: false,
        createdAt: now,
      },
    ],
    auditLogs: [
      {
        id: 'aud-1',
        actorId: 'system',
        actorName: 'Rent Kr Platform',
        actorRole: 'super_admin',
        action: 'catalog.seeded',
        resource: 'database',
        detail: `Seeded ${listings.length} international catalogue items with ${imageAssets.length} unique registered image assets, 6 partner banks, 4 POS terminals, and 5 legal templates.`,
        ip: '127.0.0.1',
        createdAt: now,
      },
    ],
    settings: {
      brandName: 'Rent Kr',
      tagline: 'Rent • Book • Buy • Sell • Hire • Deliver',
      commissionPercent: 5,
      brokerDefaultPercent: 4,
      escrowHoldHours: 48,
      tryBeforeBuyDays: 7,
      disputeSlaHours: 48,
      microRentalEnabled: true,
      activeCurrencies: ['PKR', 'USD', 'EUR', 'GBP', 'AED', 'SAR', 'INR', 'CAD', 'AUD', 'SGD'],
      maintenanceMode: false,
      requireGovIdAbovePkr: 50000,
      supportEmail: 'hello@rentkr.com',
      supportPhone: '+92 312 640 6045',
      updatedAt: now,
    },
  };
}

class DataStore {
  private data: RentKrDatabase;

  constructor() {
    this.data = this.load();
  }

  private load(): RentKrDatabase {
    try {
      if (fs.existsSync(DB_FILE)) {
        const raw = fs.readFileSync(DB_FILE, 'utf8');
        const parsed = JSON.parse(raw) as Partial<RentKrDatabase>;
        if (
          parsed &&
          parsed.schemaVersion === CURRENT_SCHEMA_VERSION &&
          Array.isArray(parsed.listings) &&
          parsed.listings.length >= 500 &&
          Array.isArray(parsed.imageAssets) &&
          parsed.imageAssets.length >= 500 &&
          Array.isArray(parsed.deals) &&
          Array.isArray(parsed.countryProfiles) &&
          parsed.fxState
        ) {
          return parsed as RentKrDatabase;
        }
        // Upgrade prior schema → v4 (global pricing, FX, tracking, deals, finance, reviews, support) while keeping claimed admin credentials
        const seeded = buildInitialSeed();
        if (parsed?.adminClaimed && Array.isArray(parsed.users)) {
          const claimedAdmins = parsed.users.filter((u) => u.role === 'super_admin' && u.passwordHash);
          if (claimedAdmins.length) {
            seeded.users = [...claimedAdmins, ...seeded.users];
            seeded.adminClaimed = true;
          }
        }
        this.persist(seeded);
        return seeded;
      }
    } catch (err) {
      console.warn('[Rent Kr] Failed to load DB file, re-seeding:', (err as Error).message);
    }
    const seeded = buildInitialSeed();
    this.persist(seeded);
    return seeded;
  }

  private persist(data: RentKrDatabase = this.data) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    const tmp = `${DB_FILE}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(data), 'utf8');
    fs.renameSync(tmp, DB_FILE);
  }

  get(): RentKrDatabase {
    return this.data;
  }

  save(): void {
    this.persist(this.data);
  }

  resetId(prefix: string): string {
    return `${prefix}-${crypto.randomBytes(4).toString('hex')}`;
  }

  addAudit(entry: {
    actorId: string;
    actorName: string;
    actorRole: UserRecord['role'];
    action: string;
    resource: string;
    detail: string;
    ip?: string;
  }) {
    const rec = {
      id: this.resetId('aud'),
      actorId: entry.actorId,
      actorName: entry.actorName,
      actorRole: entry.actorRole,
      action: entry.action,
      resource: entry.resource,
      detail: entry.detail,
      ip: entry.ip || '127.0.0.1',
      createdAt: new Date().toISOString(),
    };
    this.data.auditLogs.unshift(rec);
    if (this.data.auditLogs.length > 300) {
      this.data.auditLogs.length = 300;
    }
    this.save();
    return rec;
  }
}

export const db = new DataStore();
