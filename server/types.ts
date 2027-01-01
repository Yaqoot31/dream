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

export interface UserRecord {
  id: string;
  name: string;
  email: string;
  phone: string;
  country: string;
  city: string;
  role: RoleKey;
  extraRoles?: RoleKey[];
  status: 'active' | 'suspended';
  passwordHash: string;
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

export type PublicUser = Omit<UserRecord, 'passwordHash'>;

export interface RoleRecord {
  key: RoleKey;
  label: string;
  description: string;
  permissions: {
    manageUsers: boolean;
    manageRoles: boolean;
    moderateListings: boolean;
    createListings: boolean;
    manageBookings: boolean;
    resolveDisputes: boolean;
    viewAuditLogs: boolean;
    editSettings: boolean;
    viewAnalytics: boolean;
    managePayments: boolean;
    manageBanksAndPos: boolean;
  };
}

export interface ListingRecord {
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
  description: string;
  features: string[];
  createdAt: string;
  updatedAt: string;
}

export interface BookingRecord {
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
  bankPartnerId?: string;
  bankOfferLabel?: string;
  paymentMethod?: string;
  status: 'pending' | 'confirmed' | 'completed' | 'cancelled' | 'disputed';
  escrowStatus: 'held' | 'released' | 'refunded';
  isTryBeforeBuy: boolean;
  prescriptionNote?: string;
  disputeNote?: string;
  // Immutable transaction currency snapshot (never shifts after confirmation)
  lockedCountryCode?: string;
  lockedCurrency?: CurrencyCode;
  lockedExchangeRate?: number;
  lockedTaxAmountPkr?: number;
  lockedTaxPercent?: number;
  lockedFinalAmountInCurrency?: number;
  createdAt: string;
  updatedAt: string;
}

export interface DirectOfferRecord {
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

export interface BankPartnerRecord {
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

export interface PosDeviceRecord {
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

export interface PaymentOrderRecord {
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
  bankDiscountPkr: number;
  promoDiscountPkr: number;
  cashbackEarnedPkr: number;
  finalTotalPkr: number;
  currency: CurrencyCode;
  paymentMethod: 'wallet' | 'card_token' | 'qr_pos' | 'bank_transfer' | 'cod';
  bankPartnerId?: string;
  bankOfferApplied?: string;
  promoCodeApplied?: string;
  posTerminalId?: string;
  fulfillmentStatus: 'placed' | 'preparing' | 'picked_up' | 'in_transit' | 'delivered';
  taxAmountPkr?: number;
  taxPercent?: number;
  // Immutable transaction currency snapshot
  lockedCountryCode?: string;
  lockedCurrency?: CurrencyCode;
  lockedExchangeRate?: number;
  lockedFinalAmountInCurrency?: number;
  createdAt: string;
  updatedAt: string;
}

export interface DispatchJobRecord {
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

export interface BrokerLeadRecord {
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

export interface PromoCampaignRecord {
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

export interface LegalDocumentRecord {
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
  type: 'topup' | 'escrow_hold' | 'escrow_release' | 'refund' | 'payout' | 'withdrawal' | 'order_payment' | 'commission' | 'cashback';
  amountPkr: number;
  currency?: CurrencyCode;
  countryCode?: string;
  exchangeRateLocked?: number;
  amountInCurrency?: number;
  reference: string;
  description: string;
  status: 'completed' | 'pending' | 'failed';
  createdAt: string;
}

export interface MessageRecord {
  id: string;
  threadId: string;
  listingId: string;
  senderId: string;
  senderName: string;
  senderRole: RoleKey;
  body: string;
  createdAt: string;
}

export interface NotificationRecord {
  id: string;
  userId: string;
  title: string;
  message: string;
  category: 'booking' | 'message' | 'security' | 'system' | 'dispute' | 'payment' | 'delivery';
  read: boolean;
  createdAt: string;
}

export interface AuditLogRecord {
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

export interface ImageAssetRecord {
  id: string;
  entityType: 'listing' | 'category' | 'banner' | 'avatar' | 'showcase';
  entityId: string;
  title: string;
  url: string;
  fallbackUrl: string;
  altText: string;
  category: CategoryKey | 'brand';
  subcategory?: string;
  sourceType: 'local_raster' | 'generated_studio_svg' | 'external_https';
  format: 'jpg' | 'png' | 'svg' | 'webp' | 'avif';
  width: number;
  height: number;
  license: string;
  contentHash: string;
  perceptualHash: string;
  paletteSignature: string;
  compositionSeed: number;
  status: 'verified' | 'pending' | 'duplicate' | 'broken' | 'invalid';
  validationNotes?: string;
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

export interface CountryProfile {
  code: string;
  name: string;
  currency: CurrencyCode;
  symbol: string;
  taxName: string;
  taxPercent: number;
  serviceFeePercent: number;
  deliveryBasePkr: number;
  priceMultiplier: number;
  active: boolean;
  flag: string;
}

export interface FxState {
  base: 'PKR';
  ratesFromPkr: Record<CurrencyCode, number>;
  source: 'live_api' | 'reference_fallback';
  providerLabel: string;
  lastUpdatedAt: string;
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

export interface DealRecord {
  id: string;
  code: string;
  title: string;
  description: string;
  type: 'daily' | 'weekly' | 'seasonal' | 'country' | 'corporate' | 'first_time' | 'referral' | 'membership' | 'provider';
  discountPercent: number;
  maxDiscountPkr: number;
  minSpendPkr: number;
  eligibleCategories: CategoryKey[];
  applicableCountries: string[]; // ['ALL'] or ISO codes like ['PK', 'AE']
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

export interface ReviewRecord {
  id: string;
  listingId: string;
  listingTitle: string;
  providerId: string;
  providerName: string;
  reviewerId: string;
  reviewerName: string;
  transactionRef: string; // Booking invoice or Order number (proves genuine transaction)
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

export interface WithdrawalRequestRecord {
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
  accountMask: string; // Masked account ref only — never raw secrets
  status: 'pending' | 'approved' | 'paid' | 'rejected';
  adminNote?: string;
  createdAt: string;
  updatedAt: string;
}

export interface TrackingPingRecord {
  lat: number;
  lng: number;
  speedKmh: number;
  note: string;
  source: 'gps_consent' | 'manual_demo_update';
  timestamp: string;
}

export interface TrackingSessionRecord {
  id: string;
  jobId: string;
  jobNumber: string;
  title: string;
  type: DispatchJobRecord['type'];
  customerId: string;
  customerName: string;
  assigneeName: string;
  pickup: string;
  dropoff: string;
  pickupLat: number;
  pickupLng: number;
  dropoffLat: number;
  dropoffLng: number;
  currentLat: number;
  currentLng: number;
  etaMinutes: number;
  progressPercent: number;
  routeStatus: 'awaiting_consent' | 'active' | 'paused' | 'arrived' | 'completed';
  consentGranted: boolean;
  isDemoSimulation: boolean;
  history: TrackingPingRecord[];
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

export interface SupportTicketRecord {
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

export interface FraudAlertRecord {
  id: string;
  severity: 'low' | 'medium' | 'high';
  code: string;
  actorId: string;
  actorName: string;
  detail: string;
  status: 'open' | 'reviewed' | 'dismissed' | 'escalated';
  createdAt: string;
}

export interface RentKrDatabase {
  schemaVersion: number;
  adminClaimed: boolean;
  users: UserRecord[];
  roles: RoleRecord[];
  listings: ListingRecord[];
  imageAssets: ImageAssetRecord[];
  bookings: BookingRecord[];
  orders: PaymentOrderRecord[];
  offers: DirectOfferRecord[];
  bankPartners: BankPartnerRecord[];
  posDevices: PosDeviceRecord[];
  dispatchJobs: DispatchJobRecord[];
  brokerLeads: BrokerLeadRecord[];
  promos: PromoCampaignRecord[];
  deals: DealRecord[];
  reviews: ReviewRecord[];
  withdrawals: WithdrawalRequestRecord[];
  trackingSessions: TrackingSessionRecord[];
  supportTickets: SupportTicketRecord[];
  fraudAlerts: FraudAlertRecord[];
  countryProfiles: CountryProfile[];
  fxState: FxState;
  legalDocs: LegalDocumentRecord[];
  transactions: WalletTransaction[];
  messages: MessageRecord[];
  notifications: NotificationRecord[];
  auditLogs: AuditLogRecord[];
  settings: SystemSettings;
}
