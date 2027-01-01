import { useEffect, useState } from 'react';
import {
  ArrowRight,
  Building2,
  Car,
  GraduationCap,
  HeartPulse,
  Laptop,
  MapPin,
  ShieldAlert,
  Shirt,
  ShoppingBasket,
  Sparkles,
  Store,
  Truck,
  Users,
  UtensilsCrossed,
  Wrench,
  Zap,
} from 'lucide-react';
import { SmartImage } from './SmartImage';
import { apiRequest } from '@/lib/api';
import type { VerticalSlug } from '@/lib/router';

export interface VerticalSummary {
  slug: VerticalSlug;
  order: number;
  name: string;
  shortName: string;
  headline: string;
  description: string;
  accentColor: string;
  primaryCategory: string;
  listingCount: number;
  microRentalCount: number;
  verifiedCount: number;
  featuredImage: string;
  supportsMicroRental: boolean;
  requiresComplianceNotice: boolean;
  subcategories: Array<{ slug: string; label: string; count: number }>;
  routePath: string;
}

const ICON_MAP: Record<VerticalSlug, typeof Building2> = {
  property: Building2,
  vehicles: Car,
  grocery: ShoppingBasket,
  food: UtensilsCrossed,
  pharmacy: HeartPulse,
  fashion: Shirt,
  technology: Laptop,
  equipment: Wrench,
  education: GraduationCap,
  workers: Users,
  logistics: Truck,
  travel: MapPin,
  'local-services': Store,
};

interface VerticalDirectoryProps {
  onOpenVertical: (slug: VerticalSlug, subcategory?: string) => void;
  onBackHome: () => void;
}

export function VerticalDirectory({ onOpenVertical, onBackHome }: VerticalDirectoryProps) {
  const [verticals, setVerticals] = useState<VerticalSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [totalListings, setTotalListings] = useState(0);

  useEffect(() => {
    let active = true;
    apiRequest<{ verticals: VerticalSummary[]; totalApprovedListings: number }>('/api/v1/verticals')
      .then((res) => {
        if (!active) return;
        setVerticals(res.verticals);
        setTotalListings(res.totalApprovedListings);
      })
      .catch(() => {
        if (active) setVerticals([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="rk-container py-8 sm:py-10 space-y-8">
      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs text-slate-500">
        <button type="button" onClick={onBackHome} className="hover:text-sky-600 font-medium">
          Home
        </button>
        <span>/</span>
        <span className="font-semibold text-slate-900 dark:text-white">Explore Marketplace</span>
      </nav>

      {/* Hero Header */}
      <div className="rounded-3xl bg-gradient-to-br from-slate-900 via-sky-950 to-slate-900 text-white p-7 sm:p-10 border border-slate-800 shadow-xl">
        <div className="max-w-3xl space-y-3">
          <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-sky-300">
            <Sparkles className="w-3.5 h-3.5" /> Modular Monolith • 13 Dedicated Marketplace Verticals
          </p>
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight">
            One platform. Thirteen purpose-built marketplaces.
          </h1>
          <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
            Every vertical runs inside one cohesive architecture sharing authentication, multi-currency FX, escrow checkout,
            deals, live tracking, and verified reviews — with dedicated URLs, industry-specific filters, and {totalListings || 525}+ demonstration listings.
          </p>
          <div className="pt-2 flex flex-wrap items-center gap-2 text-[11px] text-sky-200/90">
            <span className="px-2.5 py-1 rounded-full bg-white/10 border border-white/15">
              Demo Catalog Disclosure: sample listings &amp; pricing shown for preview
            </span>
          </div>
        </div>
      </div>

      {/* 13 Verticals Grid */}
      {loading ? (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="rk-surface rounded-2xl h-80 animate-pulse" />
          ))}
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {verticals.map((v) => {
            const Icon = ICON_MAP[v.slug] || Store;
            return (
              <article
                key={v.slug}
                className="rk-surface rounded-2xl overflow-hidden flex flex-col border border-slate-200 dark:border-slate-800 hover:border-sky-400 dark:hover:border-sky-600 transition-all hover:shadow-lg group"
              >
                <button
                  type="button"
                  onClick={() => onOpenVertical(v.slug)}
                  className="relative h-44 w-full overflow-hidden bg-slate-100 dark:bg-slate-900 text-left focus:outline-none"
                >
                  <SmartImage
                    src={v.featuredImage}
                    fallbackSrc={`/api/media/fallback-${v.primaryCategory}.svg`}
                    alt={v.name}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-slate-950/20 to-transparent" />
                  <div className="absolute top-3 left-3 flex items-center gap-2">
                    <span
                      className="w-8 h-8 rounded-xl text-white flex items-center justify-center shadow-md"
                      style={{ backgroundColor: v.accentColor }}
                    >
                      <Icon className="w-4 h-4" />
                    </span>
                    <span className="text-[11px] font-bold text-white bg-black/50 backdrop-blur px-2 py-0.5 rounded-full">
                      {String(v.order).padStart(2, '0')} / 13
                    </span>
                  </div>
                  <div className="absolute bottom-3 left-3 right-3 flex items-end justify-between gap-2">
                    <h2 className="text-base font-extrabold text-white leading-tight">{v.name}</h2>
                    <span className="text-[11px] font-bold text-white bg-sky-600/90 px-2 py-0.5 rounded-full shrink-0 rk-tabular">
                      {v.listingCount} items
                    </span>
                  </div>
                </button>

                <div className="p-4 flex-1 flex flex-col gap-3">
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed line-clamp-2">
                    {v.headline}
                  </p>

                  {/* Subcategory deep-links */}
                  <div className="flex flex-wrap gap-1.5">
                    {v.subcategories.slice(0, 4).map((sub) => (
                      <button
                        key={sub.slug}
                        type="button"
                        onClick={() => onOpenVertical(v.slug, sub.slug)}
                        className="text-[11px] font-medium px-2.5 py-1 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-sky-100 hover:text-sky-800 dark:hover:bg-sky-900/60 dark:hover:text-sky-200 transition-colors"
                      >
                        {sub.label} ({sub.count})
                      </button>
                    ))}
                  </div>

                  <div className="mt-auto pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-[11px] text-slate-500">
                      {v.supportsMicroRental && (
                        <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400 font-semibold">
                          <Zap className="w-3 h-3" /> 5-min rental
                        </span>
                      )}
                      {v.requiresComplianceNotice && (
                        <span className="inline-flex items-center gap-1 text-amber-700 dark:text-amber-400 font-medium">
                          <ShieldAlert className="w-3 h-3" /> Safety rules
                        </span>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => onOpenVertical(v.slug)}
                      className="inline-flex items-center gap-1 text-xs font-bold text-sky-600 dark:text-sky-400 hover:underline shrink-0"
                    >
                      Open Vertical <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
