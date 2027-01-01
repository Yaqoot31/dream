import type { RentKrDatabase, UserRecord } from './types.ts';

export interface KbArticle {
  id: string;
  category: 'pricing' | 'tracking' | 'payments' | 'deals' | 'support' | 'security';
  title: string;
  summary: string;
  steps: string[];
}

export const KNOWLEDGE_BASE: KbArticle[] = [
  {
    id: 'kb-currency',
    category: 'pricing',
    title: 'How Country Pricing & Live Currency Conversion Works',
    summary: 'Rent Kr auto-detects your region and displays prices in local currency with separate tax and fee breakdowns.',
    steps: [
      'Use the country/currency selector in the top header at any time to switch between PKR, GBP, USD, EUR, SAR, AED, CAD, AUD, INR, and SGD.',
      'Exchange rates refresh from open.er-api.com when reachable; otherwise the system explicitly labels reference fallback rates.',
      'Checkout, invoices, refunds, and payouts permanently lock the exchange rate and tax percentage at confirmation time.',
    ],
  },
  {
    id: 'kb-escrow',
    category: 'payments',
    title: 'Escrow Protection, Refunds & Withdrawals',
    summary: 'Funds are held in escrow until handover or completion; only verified available balances can be withdrawn.',
    steps: [
      'When you book or order, Rent Kr records an immutable currency and tax snapshot on the invoice.',
      'Eligible cancellations or approved disputes trigger refunds back to your wallet in the original transaction currency.',
      'Providers can request withdrawals from verified available balances inside the Finance Hub.',
    ],
  },
  {
    id: 'kb-tracking',
    category: 'tracking',
    title: 'Live Tracking & Location Sharing Consent',
    summary: 'Real-time dispatch and delivery tracking requires explicit user/driver consent and respects privacy controls.',
    steps: [
      'Open the Tracking tab to inspect active rides, grocery/medicine deliveries, and service dispatches.',
      'Toggle location-sharing consent ON or OFF at any time.',
      'Authorized drivers and couriers can push real GPS pings using browser geolocation or clearly labeled demo updates.',
    ],
  },
  {
    id: 'kb-deals',
    category: 'deals',
    title: 'Applying Deals, Corporate Discounts & Bank Offers',
    summary: 'All promotional tags and discounts are condition-verified server-side against expiry, category, and country.',
    steps: [
      'Browse the Deals Hub to view daily, weekly, seasonal, country-specific, corporate, and first-time offers.',
      'Copy an active deal code and apply it in the Unified Cart Checkout drawer alongside eligible partner bank offers.',
      'Expired or ineligible deals are automatically blocked by the server.',
    ],
  },
  {
    id: 'kb-reviews',
    category: 'security',
    title: 'Verified Reviews & Performance Scores',
    summary: 'Only completed transactions can post ratings — preventing fake reviews and score manipulation.',
    steps: [
      'Complete a booking or order to receive a verified invoice or order number.',
      'Submit quality, timeliness, and communication scores linked directly to that transaction reference.',
      'Listing and provider scores are recalculated exclusively by the backend server.',
    ],
  },
  {
    id: 'kb-tickets',
    category: 'support',
    title: 'Submitting Disputes & Support Tickets',
    summary: 'Customers and providers can open tracked support tickets for booking, payment, refund, or tracking issues.',
    steps: [
      'Go to Help Center & Support → Submit Ticket and include your booking or order reference.',
      'Track replies and status updates (`open → in_progress → resolved → closed`) inside your ticket history.',
      'Urgent payment or pharmacy compliance tickets are prioritized for staff review.',
    ],
  },
];

export function runHelpAssistant(
  question: string,
  store: RentKrDatabase,
  user?: UserRecord
): { answer: string; matchedArticles: KbArticle[]; suggestedActions: string[] } {
  const q = question.trim().toLowerCase();
  const matched: KbArticle[] = [];

  if (/(currency|rate|pkr|usd|gbp|eur|aed|sar|cad|aud|tax|vat|gst|price)/.test(q)) {
    matched.push(KNOWLEDGE_BASE[0]);
  }
  if (/(refund|withdraw|wallet|fund|escrow|payout|invoice|receipt|money|payment)/.test(q)) {
    matched.push(KNOWLEDGE_BASE[1]);
  }
  if (/(track|gps|map|driver|delivery|eta|location|consent)/.test(q)) {
    matched.push(KNOWLEDGE_BASE[2]);
  }
  if (/(deal|offer|coupon|promo|discount|corporate|loyalty|reward|bank)/.test(q)) {
    matched.push(KNOWLEDGE_BASE[3]);
  }
  if (/(review|rating|score|fake|feedback|verified)/.test(q)) {
    matched.push(KNOWLEDGE_BASE[4]);
  }
  if (/(ticket|dispute|help|agent|complaint|support|human|problem)/.test(q)) {
    matched.push(KNOWLEDGE_BASE[5]);
  }

  let answer = '';
  const suggestedActions: string[] = [];

  if (/(currency|rate|pkr|usd|gbp|eur|aed|sar|cad|aud|tax)/.test(q)) {
    const fx = store.fxState;
    answer = `Current FX source: ${fx.providerLabel}. 1 USD ≈ Rs. ${Math.round(1 / fx.ratesFromPkr.USD).toLocaleString()} PKR · 1 GBP ≈ Rs. ${Math.round(1 / fx.ratesFromPkr.GBP).toLocaleString()} PKR · 1 EUR ≈ Rs. ${Math.round(1 / fx.ratesFromPkr.EUR).toLocaleString()} PKR. Country taxes (GST/VAT/Sales Tax) and fees are itemized transparently before payment and locked permanently after confirmation.`;
    suggestedActions.push('Open Country & Currency selector in header', 'View Finance Hub invoices');
  } else if (/(refund|withdraw|wallet|fund|escrow|payout|invoice)/.test(q)) {
    if (user) {
      answer = `Your verified available balance is PKR ${Math.round(user.walletBalancePkr).toLocaleString()}, with PKR ${Math.round(user.escrowHeldPkr).toLocaleString()} currently held in escrow. You can download locked-currency invoices or submit a withdrawal request from the Finance Hub.`;
    } else {
      answer = 'Sign in to view your verified wallet balance, escrow holds, refunds, and downloadable invoices in the Finance Hub. Unverified or failed transactions are never counted as available funds.';
    }
    suggestedActions.push('Open Finance Hub', 'Submit a Payment/Refund Ticket');
  } else if (/(track|gps|map|driver|delivery|eta|location)/.test(q)) {
    const active = store.trackingSessions.filter((t) => t.routeStatus === 'active' || t.routeStatus === 'awaiting_consent').length;
    answer = `There are currently ${active} active dispatch tracking session(s). Live tracking requires explicit location-sharing consent; external turn-by-turn routing is marked as demo mode until a Maps API key is configured.`;
    suggestedActions.push('Open Live Tracking Hub', 'Manage location consent');
  } else if (/(deal|offer|coupon|promo|discount|corporate)/.test(q)) {
    const activeDeals = store.deals.filter((d) => d.active).slice(0, 3).map((d) => `${d.code} (${d.discountPercent}% off)`).join(', ');
    answer = `We currently have ${store.deals.filter((d) => d.active).length} active deals including: ${activeDeals || 'none'}. All tags and discounts are verified server-side against expiry, category, and country eligibility.`;
    suggestedActions.push('Open Deals & Offers Hub');
  } else if (/(ticket|dispute|complaint|agent|human)/.test(q)) {
    const userTickets = user ? store.supportTickets.filter((t) => t.userId === user.id).length : 0;
    answer = user
      ? `You currently have ${userTickets} support ticket(s). Submit a new ticket right below for booking, refund, tracking, or dispute resolution — staff receive real-time alerts.`
      : 'Please sign in to submit a tracked support ticket or dispute linked to your booking or order reference.';
    suggestedActions.push('Create a Support Ticket below');
  } else {
    answer = 'I am the Rent Kr Automated Help Assistant (rule-based over our live Knowledge Base, FX rates, deals, and your account status — no external AI key required). Ask me about currency rates, country taxes, refunds, withdrawals, live tracking consent, active deals, verified reviews, or opening a support ticket.';
    suggestedActions.push('Check live FX rates', 'Ask about refunds', 'Open a support ticket');
  }

  return {
    answer,
    matchedArticles: matched.length ? matched : KNOWLEDGE_BASE.slice(0, 2),
    suggestedActions,
  };
}
