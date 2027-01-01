import type { BankPartnerRecord, CategoryKey, ListingRecord, PriceUnit, PromoCampaignRecord } from './types.ts';

export function computeRentalUnitPricePkr(
  listing: ListingRecord,
  selectedUnit: PriceUnit
): number {
  const base = listing.pricePerUnitPkr;
  if (selectedUnit === '5min') {
    return listing.micro5MinPricePkr ?? Math.max(200, Math.round(base * 0.04));
  }
  if (selectedUnit === '15min') {
    return Math.round((listing.micro5MinPricePkr ?? 280) * 2.4);
  }
  if (selectedUnit === '30min') {
    return Math.round((listing.micro5MinPricePkr ?? 280) * 4.2);
  }
  if (selectedUnit === 'hour' && listing.priceUnit === 'day') {
    return Math.max(300, Math.round(base / 8));
  }
  if (selectedUnit === 'week' && listing.priceUnit === 'day') {
    return Math.round(base * 6.2);
  }
  if (selectedUnit === 'month' && listing.priceUnit === 'day') {
    return Math.round(base * 22);
  }
  return base;
}

export interface EvaluatedBankOffer {
  bank: BankPartnerRecord;
  discountPkr: number;
  cashbackPkr: number;
  eligibleAmountPkr: number;
}

export function evaluateBankOffers(
  items: Array<{ category: CategoryKey; lineTotalPkr: number }>,
  banks: BankPartnerRecord[]
): EvaluatedBankOffer[] {
  const results: EvaluatedBankOffer[] = [];
  for (const bank of banks) {
    if (!bank.active) continue;
    const eligibleAmountPkr = items
      .filter((i) => bank.eligibleCategories.includes(i.category))
      .reduce((sum, i) => sum + i.lineTotalPkr, 0);
    if (eligibleAmountPkr < bank.minSpendPkr) continue;
    const rawDiscount = Math.round((eligibleAmountPkr * bank.discountPercent) / 100);
    const discountPkr = Math.min(bank.maxDiscountPkr, rawDiscount);
    const cashbackPkr = Math.round((eligibleAmountPkr * bank.cashbackPercent) / 100);
    results.push({ bank, discountPkr, cashbackPkr, eligibleAmountPkr });
  }
  return results.sort((a, b) => (b.discountPkr + b.cashbackPkr) - (a.discountPkr + a.cashbackPkr));
}

export function evaluatePromoCode(
  code: string | undefined,
  items: Array<{ category: CategoryKey; lineTotalPkr: number }>,
  promos: PromoCampaignRecord[]
): { promo: PromoCampaignRecord | null; discountPkr: number; error?: string } {
  const clean = (code || '').trim().toUpperCase();
  if (!clean) return { promo: null, discountPkr: 0 };
  const promo = promos.find((p) => p.code.toUpperCase() === clean);
  if (!promo || !promo.active) return { promo: null, discountPkr: 0, error: 'Promo code is invalid or expired.' };
  if (promo.redemptions >= promo.maxRedemptions) {
    return { promo: null, discountPkr: 0, error: 'Promo code redemption limit reached.' };
  }
  const eligible = items
    .filter((i) => promo.eligibleCategories.includes(i.category))
    .reduce((sum, i) => sum + i.lineTotalPkr, 0);
  if (eligible < promo.minSpendPkr) {
    return {
      promo: null,
      discountPkr: 0,
      error: `Minimum spend of PKR ${promo.minSpendPkr.toLocaleString()} required for ${promo.code}.`,
    };
  }
  const discountPkr = Math.min(promo.maxDiscountPkr, Math.round((eligible * promo.discountPercent) / 100));
  return { promo, discountPkr };
}
