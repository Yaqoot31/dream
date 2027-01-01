export const RENTKR_LOGO_URL = '/assets/aistudio/Glossy_Rent_Kr_House_Key_Logo_a818b9a1.png';

export type PlatformMode =
  | 'web'
  | 'deals'
  | 'tracking'
  | 'finance'
  | 'support'
  | 'ops'
  | 'ios'
  | 'android'
  | 'presentation'
  | 'admin'
  | 'docs';

export type RoleKey =
  | 'super_admin'
  | 'admin'
  | 'moderator'
  | 'vendor'
  | 'broker'
  | 'driver'
  | 'worker'
  | 'customer';

export type CategoryKey =
  | 'housing'
  | 'vehicles'
  | 'groceries'
  | 'food'
  | 'medicines'
  | 'fashion'
  | 'electronics'
  | 'furniture'
  | 'tools'
  | 'education'
  | 'services'
  | 'hiring'
  | 'lifestyle';

export type ListingMode = 'rent' | 'buy' | 'book' | 'hire' | 'order';
export type PriceUnit = '5min' | '15min' | '30min' | 'hour' | 'day' | 'week' | 'month' | 'item' | 'trip';

export type CurrencyCode = 'PKR' | 'USD' | 'EUR' | 'GBP' | 'AED' | 'SAR' | 'INR' | 'CAD' | 'AUD' | 'SGD';

export interface GeoLocation {
  country: string;
  countryCode: string;
  region: string;
  city: string;
  district: string;
  lat: number;
  lng: number;
  approximateOnly: boolean;
  university?: string;
}

export interface VerificationState {
  phoneVerified: boolean;
  emailVerified: boolean;
  govIdVerified: boolean;
  photoVerified: boolean;
  addressVerified: boolean;
  trustScore: number;
}

export interface User {
  id: string;
  name: string;
  email: string;
  phone: string;
  country: string;
  city: string;
  role: RoleKey;
  extraRoles?: RoleKey[];
  status: 'active' | 'suspended';
  avatar: string;
  walletBalancePkr: number;
  escrowHeldPkr: number;
  loyaltyPoints: number;
  preferredCurrency: CurrencyCode;
  verification: VerificationState;
  referralCode: string;
  createdAt: string;
  lastActiveAt: string;
}

export interface RoleRecord {
  key: RoleKey;
  label: string;
  description: string;
  permissions: Record<
    | 'manageUsers'
    | 'manageRoles'
    | 'moderateListings'
    | 'createListings'
    | 'manageBookings'
    | 'resolveDisputes'
    | 'viewAuditLogs'
    | 'editSettings'
    | 'viewAnalytics'
    | 'managePayments'
    | 'manageBanksAndPos',
    boolean
  >;
}

export interface Listing {
  id: string;
  sku: string;
  ownerId: string;
  ownerName: string;
  storeName: string;
  title: string;
  category: CategoryKey;
  subcategory: string;
  modes: ListingMode[];
  country: string;
  city: string;
  neighborhood: string;
  location: GeoLocation;
  pricePerUnitPkr: number;
  priceUnit: PriceUnit;
  microRentalSupported: boolean;
  micro5MinPricePkr?: number;
  depositPkr: number;
  rating: number;
  reviewCount: number;
  verified: boolean;
  tryBeforeBuy: boolean;
  requiresPrescription?: boolean;
  available: boolean;
  status: 'approved' | 'pending' | 'flagged' | 'suspended';
  image: string;
  imageAssetId?: string;
  imageFallbackUrl?: string;
  imageAlt?: string;
  tags?: SmartTag[];
  bestDiscountPercent?: number;
  description: string;
  features: string[];
  createdAt: string;
  updatedAt: string;
}

export interface SmartTag {
  label:
    | 'Best Deal'
    | 'Special Offer'
    | 'Limited-Time Offer'
    | 'Popular Choice'
    | 'Newly Added'
    | 'Verified Provider'
    | 'Premium Service'
    | 'Corporate Discount'
    | 'Available Now'
    | 'Recommended'
    | 'Discount Available';
  tone: 'emerald' | 'sky' | 'amber' | 'rose' | 'violet' | 'slate';
}

export interface CountryProfile {
  code: string;
  name: string;
  currency: CurrencyCode;
  symbol: string;
  flag: string;
  taxName: string;
  taxPercent: number;
  serviceFeePercent: number;
  deliveryBasePkr: number;
  priceMultiplier: number;
  active: boolean;
}

export interface FxState {
  base: 'PKR';
  ratesFromPkr: Record<CurrencyCode, number>;
  source: 'live_api' | 'reference_fallback';
  providerLabel: string;
  lastUpdatedAt: string;
}

export interface Deal {
  id: string;
  code: string;
  title: string;
  description: string;
  type: 'daily' | 'weekly' | 'seasonal' | 'country' | 'corporate' | 'first_time' | 'referral' | 'membership' | 'provider';
  discountPercent: number;
  maxDiscountPkr: number;
  minSpendPkr: number;
  eligibleCategories: CategoryKey[];
  applicableCountries: string[];
  startsAt: string;
  validUntil: string;
  restrictions: string;
  createdById: string;
  createdByName: string;
  redemptions: number;
  maxRedemptions: number;
  active: boolean;
  createdAt: string;
}

export interface Review {
  id: string;
  listingId: string;
  listingTitle: string;
  providerId: string;
  providerName: string;
  reviewerId: string;
  reviewerName: string;
  transactionRef: string;
  ratingOverall: number;
  ratingQuality: number;
  ratingTimeliness: number;
  ratingCommunication: number;
  comment: string;
  verifiedTransaction: boolean;
  integrityHash: string;
  status: 'approved' | 'flagged' | 'hidden';
  createdAt: string;
}

export interface ProviderPerformance {
  providerId: string;
  totalBookings: number;
  completedCount: number;
  cancelledCount: number;
  completionRatePercent: number;
  cancellationRatePercent: number;
  verifiedReviewCount: number;
  averageOverall: number | null;
  averageQuality: number | null;
  averageTimeliness: number | null;
  averageCommunication: number | null;
  responseTimeIndicator: string;
}

export interface WithdrawalRequest {
  id: string;
  requestNumber: string;
  userId: string;
  userName: string;
  userRole: RoleKey;
  amountPkr: number;
  currency: CurrencyCode;
  exchangeRateLocked: number;
  amountInCurrency: number;
  payoutMethod: 'bank_transfer' | 'mobile_wallet' | 'stripe_connect';
  accountMask: string;
  status: 'pending' | 'approved' | 'paid' | 'rejected';
  adminNote?: string;
  createdAt: string;
  updatedAt: string;
}

export interface TrackingPing {
  lat: number;
  lng: number;
  speedKmh: number;
  note: string;
  source: 'gps_consent' | 'manual_demo_update';
  timestamp: string;
}

export interface TrackingSession {
  id: string;
  jobId: string;
  jobNumber: string;
  title: string;
  assigneeName: string;
  customerId: string;
  customerName: string;
  pickup: string;
  dropoff: string;
  pickupLat: number;
  pickupLng: number;
  dropoffLat: number;
  dropoffLng: number;
  currentLat: number;
  currentLng: number;
  progressPercent: number;
  etaMinutes: number;
  consentGranted: boolean;
  isDemoSimulation: boolean;
  routeStatus: 'active' | 'paused' | 'arrived';
  history: TrackingPing[];
  updatedAt: string;
}

export interface SupportTicketMessage {
  id: string;
  senderId: string;
  senderName: string;
  senderRole: RoleKey;
  body: string;
  createdAt: string;
}

export interface SupportTicket {
  id: string;
  ticketNumber: string;
  userId: string;
  userName: string;
  userRole: RoleKey;
  subject: string;
  category: 'booking' | 'payment' | 'refund' | 'tracking' | 'dispute' | 'account' | 'other';
  priority: 'low' | 'medium' | 'high' | 'urgent';
  status: 'open' | 'in_progress' | 'resolved' | 'closed';
  linkedRef?: string;
  messages: SupportTicketMessage[];
  createdAt: string;
  updatedAt: string;
}

export interface FraudAlert {
  id: string;
  severity: 'low' | 'medium' | 'high';
  code: string;
  actorId: string;
  actorName: string;
  detail: string;
  status: 'open' | 'reviewed' | 'dismissed' | 'escalated';
  createdAt: string;
}

export interface KbArticle {
  id: string;
  category: string;
  title: string;
  summary: string;
  steps: string[];
  keywords: string[];
}

export interface FinanceSummary {
  verifiedAvailablePkr: number;
  pendingEscrowPkr: number;
  completedRevenuePkr: number;
  platformCommissionsPkr: number;
  depositsHeldPkr: number;
  refundsTotalPkr: number;
  pendingWithdrawalsPkr: number;
  fxState: FxState;
  gatewayMode: string;
  byCountry: Array<{
    countryCode: string;
    currency: CurrencyCode;
    count: number;
    volumePkr: number;
    taxPkr: number;
  }>;
  withdrawals: WithdrawalRequest[];
  transactions: WalletTransaction[];
  bookings: Booking[];
  orders: PaymentOrder[];
}

export interface LockedInvoice {
  type: 'booking' | 'order';
  reference: string;
  issuedAt: string;
  customer: string;
  provider: string;
  item?: string;
  countryCode: string;
  lockedCurrency: CurrencyCode;
  lockedExchangeRate: number;
  subtotalPkr: number;
  depositPkr: number;
  deliveryFeePkr?: number;
  platformFeePkr: number;
  taxPercent: number;
  taxAmountPkr: number;
  bankDiscountPkr: number;
  promoDiscountPkr: number;
  totalPkr: number;
  totalInLockedCurrency: number;
  status: string;
  escrowStatus?: string;
  immutableNote: string;
}

export interface ImageAsset {
  id: string;
  entityType: 'listing' | 'category' | 'banner' | 'showcase' | 'avatar';
  entityId: string;
  title: string;
  url: string;
  fallbackUrl: string;
  altText: string;
  category: CategoryKey | 'brand';
  subcategory?: string;
  sourceType: 'local_raster' | 'generated_studio_svg' | 'external_https';
  format: 'jpg' | 'png' | 'webp' | 'avif' | 'svg';
  width: number;
  height: number;
  license: string;
  contentHash: string;
  perceptualHash: string;
  paletteSignature: string;
  compositionSeed: number;
  status: 'verified' | 'duplicate' | 'invalid' | 'broken';
  lastValidatedAt: string;
  updatedAt: string;
}

export interface ImageAuditReport {
  generatedAt: string;
  totalAssets: number;
  verifiedCount: number;
  duplicateUrlCount: number;
  duplicateHashCount: number;
  similarVisualCount: number;
  missingCount: number;
  brokenOrInvalidCount: number;
  categoryMismatchCount: number;
  uniquenessScorePercent: number;
  bySourceType: Record<string, number>;
  byEntityType: Record<string, number>;
  issues: Array<{
    severity: 'error' | 'warning';
    code: string;
    assetId: string;
    entityId: string;
    message: string;
  }>;
}

export interface PaginatedListingsResponse {
  listings: Listing[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  facets?: {
    countries: string[];
    cities: string[];
    universities: string[];
    subcategories: string[];
    categoryCounts: Record<string, number>;
  };
}

export interface Booking {
  id: string;
  invoiceNumber: string;
  listingId: string;
  listingTitle: string;
  category: CategoryKey;
  mode: ListingMode;
  customerId: string;
  customerName: string;
  vendorId: string;
  vendorName: string;
  startDate: string;
  durationUnits: number;
  priceUnit: PriceUnit;
  subtotalPkr: number;
  depositPkr: number;
  platformFeePkr: number;
  bankDiscountPkr: number;
  promoDiscountPkr: number;
  totalPkr: number;
  currency: CurrencyCode;
  lockedCountryCode?: string;
  lockedCurrency?: CurrencyCode;
  lockedExchangeRate?: number;
  lockedTaxAmountPkr?: number;
  lockedTaxPercent?: number;
  lockedFinalAmountInCurrency?: number;
  bankPartnerId?: string;
  bankOfferLabel?: string;
  paymentMethod?: string;
  status: 'pending' | 'confirmed' | 'completed' | 'cancelled' | 'disputed';
  escrowStatus: 'held' | 'released' | 'refunded';
  isTryBeforeBuy: boolean;
  prescriptionNote?: string;
  disputeNote?: string;
  createdAt: string;
  updatedAt: string;
}

export interface DirectOffer {
  id: string;
  listingId: string;
  listingTitle: string;
  category: CategoryKey;
  buyerId: string;
  buyerName: string;
  vendorId: string;
  vendorName: string;
  originalPricePkr: number;
  offeredPricePkr: number;
  counterPricePkr?: number;
  message: string;
  status: 'pending' | 'accepted' | 'rejected' | 'countered';
  createdAt: string;
  updatedAt: string;
}

export interface BankPartner {
  id: string;
  name: string;
  shortCode: string;
  country: string;
  accentColor: string;
  cardNetworks: string[];
  offerTitle: string;
  discountPercent: number;
  cashbackPercent: number;
  minSpendPkr: number;
  maxDiscountPkr: number;
  eligibleCategories: CategoryKey[];
  instalmentMonths?: number;
  active: boolean;
  sandboxNotice: boolean;
  validUntil: string;
}

export interface PosDevice {
  id: string;
  storeName: string;
  vendorId: string;
  terminalSerial: string;
  model: string;
  provider: string;
  country: string;
  city: string;
  status: 'online' | 'offline' | 'maintenance';
  supportsQr: boolean;
  supportsContactless: boolean;
  totalVolumePkr: number;
  transactionCount: number;
  lastHeartbeatAt: string;
  createdAt: string;
}

export interface CartItem {
  listing: Listing;
  mode: ListingMode;
  qty: number;
  priceUnit: PriceUnit;
  prescriptionNote?: string;
}

export interface PaymentEvaluation {
  countryCode?: string;
  countryName?: string;
  currency?: CurrencyCode;
  exchangeRate?: number;
  fxSource?: 'live_api' | 'reference_fallback';
  taxName?: string;
  taxPercent?: number;
  taxAmountPkr?: number;
  subtotalPkr: number;
  depositPkr: number;
  deliveryFeePkr: number;
  platformFeePkr: number;
  bankDiscountPkr: number;
  promoDiscountPkr: number;
  cashbackEarnedPkr: number;
  finalTotalPkr: number;
  finalAmountInCurrency?: number;
  appliedBankOffer: { bankPartnerId: string; bankName: string; offerTitle: string } | null;
  appliedPromo: { code: string; title: string } | null;
  eligibleBanks: Array<{
    bankPartnerId: string;
    name: string;
    shortCode: string;
    offerTitle: string;
    discountPkr: number;
    cashbackPkr: number;
  }>;
  hasRxItem: boolean;
}

export interface PaymentOrder {
  id: string;
  orderNumber: string;
  customerId: string;
  customerName: string;
  items: Array<{
    listingId: string;
    title: string;
    category: CategoryKey;
    storeName: string;
    mode: ListingMode;
    qty: number;
    unitPricePkr: number;
    priceUnit: PriceUnit;
    requiresPrescription?: boolean;
  }>;
  subtotalPkr: number;
  depositPkr: number;
  deliveryFeePkr: number;
  platformFeePkr: number;
  taxAmountPkr?: number;
  taxPercent?: number;
  bankDiscountPkr: number;
  promoDiscountPkr: number;
  cashbackEarnedPkr: number;
  finalTotalPkr: number;
  currency: CurrencyCode;
  lockedCountryCode?: string;
  lockedCurrency?: CurrencyCode;
  lockedExchangeRate?: number;
  lockedFinalAmountInCurrency?: number;
  paymentMethod: 'wallet' | 'card_token' | 'qr_pos' | 'bank_transfer' | 'cod';
  bankPartnerId?: string;
  bankOfferApplied?: string;
  promoCodeApplied?: string;
  posTerminalId?: string;
  fulfillmentStatus: 'placed' | 'preparing' | 'picked_up' | 'in_transit' | 'delivered';
  createdAt: string;
  updatedAt: string;
}

export interface DispatchJob {
  id: string;
  jobNumber: string;
  type: 'taxi' | 'food_delivery' | 'grocery_delivery' | 'medicine_delivery' | 'package' | 'worker_hire';
  customerId: string;
  customerName: string;
  title: string;
  pickup: string;
  dropoff: string;
  vehicleOrRole: string;
  distanceKm: number;
  farePkr: number;
  currency: CurrencyCode;
  status: 'requested' | 'assigned' | 'en_route' | 'completed' | 'cancelled';
  assigneeName: string;
  scheduledFor: string;
  createdAt: string;
  updatedAt: string;
}

export interface BrokerLead {
  id: string;
  brokerId: string;
  brokerName: string;
  clientName: string;
  category: CategoryKey;
  dealValuePkr: number;
  commissionRatePercent: number;
  commissionPkr: number;
  status: 'open' | 'converted' | 'paid';
  createdAt: string;
}

export interface PromoCampaign {
  id: string;
  code: string;
  title: string;
  discountPercent: number;
  maxDiscountPkr: number;
  minSpendPkr: number;
  eligibleCategories: CategoryKey[];
  redemptions: number;
  maxRedemptions: number;
  active: boolean;
  validUntil: string;
}

export interface LegalDocument {
  id: string;
  audience: 'customer' | 'vendor' | 'worker' | 'broker' | 'pharmacy';
  title: string;
  version: string;
  jurisdiction: string;
  summary: string;
  updatedAt: string;
  acceptedBy: Array<{ userId: string; userName: string; acceptedAt: string }>;
}

export interface WalletTransaction {
  id: string;
  userId: string;
  type: 'topup' | 'escrow_hold' | 'escrow_release' | 'refund' | 'payout' | 'order_payment' | 'commission' | 'cashback' | 'withdrawal';
  amountPkr: number;
  currency?: CurrencyCode;
  exchangeRateLocked?: number;
  amountInCurrency?: number;
  reference: string;
  description: string;
  status: 'completed' | 'pending' | 'failed';
  createdAt: string;
}

export interface ChatMessage {
  id: string;
  threadId: string;
  listingId: string;
  senderId: string;
  senderName: string;
  senderRole: RoleKey;
  body: string;
  createdAt: string;
}

export interface AppNotification {
  id: string;
  userId: string;
  title: string;
  message: string;
  category: 'booking' | 'message' | 'security' | 'system' | 'dispute' | 'payment' | 'delivery';
  read: boolean;
  createdAt: string;
}

export interface AuditLog {
  id: string;
  actorId: string;
  actorName: string;
  actorRole: RoleKey;
  action: string;
  resource: string;
  detail: string;
  ip: string;
  createdAt: string;
}

export interface SystemSettings {
  brandName: string;
  tagline: string;
  commissionPercent: number;
  brokerDefaultPercent: number;
  escrowHoldHours: number;
  tryBeforeBuyDays: number;
  disputeSlaHours: number;
  microRentalEnabled: boolean;
  activeCurrencies: CurrencyCode[];
  maintenanceMode: boolean;
  requireGovIdAbovePkr: number;
  supportEmail: string;
  supportPhone: string;
  updatedAt: string;
}

export interface CategoryMeta {
  key: CategoryKey;
  label: string;
  short: string;
  image: string;
  summary: string;
  color: string;
}

export const CATEGORIES: CategoryMeta[] = [
  {
    key: 'housing',
    label: 'Real Estate & Property',
    short: 'Housing',
    image: '/category-housing.jpg',
    summary: 'Houses, hostels, offices, warehouses, parking & event spaces.',
    color: '#0284c7',
  },
  {
    key: 'vehicles',
    label: 'Vehicles & Transport',
    short: 'Vehicles',
    image: '/category-transport.jpg',
    summary: 'Cars, EVs, bikes, trucks, taxi rides & airport transfers.',
    color: '#0891b2',
  },
  {
    key: 'groceries',
    label: 'Groceries & Essentials',
    short: 'Groceries',
    image: '/categories/groceries.jpg',
    summary: 'Fresh produce, dairy, meat, grains, baby & household items.',
    color: '#059669',
  },
  {
    key: 'food',
    label: 'Bakery & Food',
    short: 'Food',
    image: '/category-hotels.jpg',
    summary: 'Restaurants, cafes, bakeries, desserts & meal subscriptions.',
    color: '#d97706',
  },
  {
    key: 'medicines',
    label: 'Medicines & Pharmacy',
    short: 'Pharmacy',
    image: '/categories/medicines.jpg',
    summary: 'OTC wellness, medical gear & Rx-flagged pharmacy essentials.',
    color: '#e11d48',
  },
  {
    key: 'fashion',
    label: 'Clothing & Fashion',
    short: 'Fashion',
    image: '/categories/fashion.jpg',
    summary: 'Occasion wear, formal rentals, footwear, bags & accessories.',
    color: '#9333ea',
  },
  {
    key: 'electronics',
    label: 'Electronics & Tech',
    short: 'Tech',
    image: '/category-electronics.jpg',
    summary: 'Laptops, cameras, cinema rigs, drones & Try Before You Buy.',
    color: '#4f46e5',
  },
  {
    key: 'furniture',
    label: 'Furniture & Home',
    short: 'Furniture',
    image: '/categories/furniture.jpg',
    summary: 'Sofas, beds, desks, appliances & office fit-out packages.',
    color: '#0369a1',
  },
  {
    key: 'tools',
    label: 'Tools & Machinery',
    short: 'Tools',
    image: '/categories/tools.jpg',
    summary: 'Power tools, generators, scaffolding & industrial equipment.',
    color: '#b45309',
  },
  {
    key: 'education',
    label: 'Education & Students',
    short: 'Students',
    image: '/categories/education.jpg',
    summary: 'Textbooks, lab kits, tutoring & international student bundles.',
    color: '#2563eb',
  },
  {
    key: 'services',
    label: 'Professional Services',
    short: 'Services',
    image: '/category-vip.jpg',
    summary: 'IT, design, legal, photo/video, tutoring & consulting experts.',
    color: '#7c3aed',
  },
  {
    key: 'hiring',
    label: 'Agents & Workers Hiring',
    short: 'Hiring',
    image: '/categories/hiring.jpg',
    summary: 'Electricians, plumbers, movers, drivers, guards & helpers.',
    color: '#0d9488',
  },
  {
    key: 'lifestyle',
    label: 'Outdoor, Sports & Events',
    short: 'Lifestyle',
    image: '/category-outdoor.jpg',
    summary: 'Camping kits, sports gear, music instruments & party decor.',
    color: '#16a34a',
  },
];

export const CITIES = [
  'All Cities',
  'Karachi',
  'Lahore',
  'Islamabad',
  'Dubai',
  'London',
  'New York',
  'Riyadh',
  'Toronto',
  'Sydney',
  'Singapore',
];

export const SUPPORTED_COUNTRIES = [
  'All Countries',
  'Pakistan',
  'United Arab Emirates',
  'United Kingdom',
  'United States',
  'Saudi Arabia',
  'Canada',
  'Australia',
  'Singapore',
];

export const PRICE_UNIT_LABELS: Record<PriceUnit, string> = {
  '5min': '5 min (~$1)',
  '15min': '15 min',
  '30min': '30 min',
  hour: 'hour',
  day: 'day',
  week: 'week',
  month: 'month',
  item: 'item',
  trip: 'trip',
};

export const CURRENCY_RATES: Record<CurrencyCode, number> = {
  PKR: 1,
  USD: 0.0036,
  EUR: 0.0033,
  GBP: 0.0028,
  AED: 0.0132,
  SAR: 0.0135,
  INR: 0.30,
  CAD: 0.0049,
  AUD: 0.0055,
  SGD: 0.0048,
};

export const CURRENCY_SYMBOLS: Record<CurrencyCode, string> = {
  PKR: 'Rs.',
  USD: '$',
  EUR: '€',
  GBP: '£',
  AED: 'AED ',
  SAR: 'SAR ',
  INR: '₹',
  CAD: 'CA$',
  AUD: 'A$',
  SGD: 'S$',
};

export function formatMoney(
  amountPkr: number,
  currency: CurrencyCode,
  rates: Record<CurrencyCode, number> = CURRENCY_RATES
): string {
  const rate = rates[currency] || 1;
  const converted = amountPkr * rate;
  const sym = CURRENCY_SYMBOLS[currency] || `${currency} `;
  if (currency === 'PKR') {
    return `${sym} ${Math.round(converted).toLocaleString()}`;
  }
  return `${sym}${converted.toLocaleString(undefined, {
    minimumFractionDigits: converted >= 100 ? 0 : 2,
    maximumFractionDigits: converted >= 100 ? 0 : 2,
  })}`;
}

export function isStaffRole(role?: RoleKey): boolean {
  return role === 'super_admin' || role === 'admin' || role === 'moderator';
}

export function getCategoryMeta(key: CategoryKey): CategoryMeta {
  return CATEGORIES.find((c) => c.key === key) || CATEGORIES[0];
}
