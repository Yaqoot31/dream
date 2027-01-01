import { MapPin, ShieldCheck } from 'lucide-react';
import { formatMoney, getCategoryMeta, type CurrencyCode, type Listing } from '@/lib/types';

interface Props {
  listings: Listing[];
  currency: CurrencyCode;
  onSelectListing: (listing: Listing) => void;
}

// Equirectangular projection into a crisp 1000x440 SVG viewBox (privacy-safe approximate pins)
function project(lat: number, lng: number) {
  const x = ((lng + 180) / 360) * 1000;
  const y = ((90 - lat) / 180) * 440;
  return { x, y };
}

const HUBS = [
  { name: 'Karachi', lat: 24.86, lng: 67.0 },
  { name: 'Lahore', lat: 31.52, lng: 74.35 },
  { name: 'Islamabad', lat: 33.68, lng: 73.04 },
  { name: 'Dubai', lat: 25.2, lng: 55.27 },
  { name: 'Riyadh', lat: 24.71, lng: 46.67 },
  { name: 'London', lat: 51.5, lng: -0.12 },
  { name: 'New York', lat: 40.71, lng: -74.0 },
  { name: 'Toronto', lat: 43.65, lng: -79.38 },
  { name: 'Sydney', lat: -33.86, lng: 151.2 },
  { name: 'Singapore', lat: 1.35, lng: 103.81 },
];

export function MapDiscoveryView({ listings, currency, onSelectListing }: Props) {
  // Group listings by city to keep map pins clean and readable
  const cityGroups = new Map<string, Listing[]>();
  for (const item of listings) {
    const key = item.city;
    const arr = cityGroups.get(key) || [];
    arr.push(item);
    cityGroups.set(key, arr);
  }

  return (
    <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60">
        <div className="flex items-center gap-2">
          <MapPin className="w-4 h-4 text-sky-600 dark:text-sky-400" />
          <span className="text-sm font-bold text-slate-900 dark:text-white">
            International Hub Discovery Map
          </span>
          <span className="text-xs text-slate-500 dark:text-slate-400">
            · {listings.length} active pins on this page
          </span>
        </div>
        <span className="text-[11px] text-emerald-700 dark:text-emerald-400 flex items-center gap-1 font-medium">
          <ShieldCheck className="w-3.5 h-3.5" />
          Privacy-safe approximate zones (street addresses stay hidden)
        </span>
      </div>

      {/* Inline SVG World Grid */}
      <div className="relative bg-slate-100 dark:bg-slate-950 p-3">
        <svg viewBox="0 0 1000 440" className="w-full h-auto rounded-xl bg-sky-50/80 dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800">
          {/* Latitude / Longitude lines */}
          {[110, 220, 330].map((y) => (
            <line key={`lat-${y}`} x1="0" y1={y} x2="1000" y2={y} stroke="currentColor" strokeOpacity="0.08" strokeDasharray="4 6" className="text-slate-500" />
          ))}
          {[166, 333, 500, 666, 833].map((x) => (
            <line key={`lng-${x}`} x1={x} y1="0" x2={x} y2="440" stroke="currentColor" strokeOpacity="0.08" strokeDasharray="4 6" className="text-slate-500" />
          ))}

          {/* Stylized continent silhouettes */}
          <g fill="currentColor" className="text-slate-200 dark:text-slate-800">
            {/* North America */}
            <path d="M120,60 L290,65 L320,120 L270,190 L215,215 L170,170 L130,120 Z" />
            {/* South America */}
            <path d="M250,235 L320,255 L340,320 L295,390 L265,355 L245,280 Z" />
            {/* Europe */}
            <path d="M465,75 L560,70 L585,125 L520,150 L470,130 Z" />
            {/* Africa */}
            <path d="M470,160 L565,165 L600,245 L550,350 L505,310 L465,220 Z" />
            {/* Asia */}
            <path d="M565,65 L830,85 L840,185 L745,235 L635,215 L580,150 Z" />
            {/* Australia */}
            <path d="M775,285 L880,295 L890,360 L815,375 L770,335 Z" />
          </g>

          {/* Hub labels */}
          {HUBS.map((hub) => {
            const p = project(hub.lat, hub.lng);
            const count = cityGroups.get(hub.name)?.length || 0;
            return (
              <g key={hub.name} transform={`translate(${p.x}, ${p.y})`}>
                <circle r={count > 0 ? 12 : 4} fill={count > 0 ? '#0284c7' : '#94a3b8'} fillOpacity={count > 0 ? 0.18 : 0.35} />
                <circle r={count > 0 ? 5 : 2.5} fill={count > 0 ? '#0284c7' : '#64748b'} />
                <text
                  y={-14}
                  textAnchor="middle"
                  fontSize="10"
                  fontWeight={count > 0 ? '700' : '500'}
                  fill={count > 0 ? '#0369a1' : '#64748b'}
                  className="dark:fill-slate-200 select-none"
                >
                  {hub.name}{count > 0 ? ` (${count})` : ''}
                </text>
              </g>
            );
          })}

          {/* Individual jittered listing pins */}
          {listings.slice(0, 60).map((item, idx) => {
            const p = project(item.location?.lat ?? 30, item.location?.lng ?? 70);
            const jx = ((idx % 5) - 2) * 3.5;
            const jy = (Math.floor(idx / 5) % 4 - 1.5) * 3.5;
            const meta = getCategoryMeta(item.category);
            return (
              <circle
                key={item.id}
                cx={p.x + jx}
                cy={p.y + jy}
                r="4"
                fill={meta.color}
                stroke="#ffffff"
                strokeWidth="1.2"
                className="cursor-pointer hover:opacity-80"
                onClick={() => onSelectListing(item)}
              >
                <title>{`${item.title} · ${item.city} · ${formatMoney(item.pricePerUnitPkr, currency)}`}</title>
              </circle>
            );
          })}
        </svg>
      </div>

      {/* City clusters grid */}
      <div className="p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 border-t border-slate-200 dark:border-slate-800">
        {Array.from(cityGroups.entries()).slice(0, 6).map(([city, items]) => (
          <div
            key={city}
            className="rounded-xl border border-slate-200 dark:border-slate-800 p-3 bg-slate-50/50 dark:bg-slate-950/40"
          >
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold text-slate-900 dark:text-white">{city}</span>
              <span className="text-[11px] text-slate-500 dark:text-slate-400 rk-tabular">
                {items.length} item{items.length === 1 ? '' : 's'}
              </span>
            </div>
            <div className="space-y-1.5">
              {items.slice(0, 2).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectListing(item)}
                  className="w-full text-left text-xs p-1.5 rounded-lg hover:bg-white dark:hover:bg-slate-800 flex items-center justify-between gap-2 transition-colors"
                >
                  <span className="truncate text-slate-700 dark:text-slate-300 font-medium">{item.title}</span>
                  <span className="shrink-0 font-bold text-sky-700 dark:text-sky-400 rk-tabular">
                    {formatMoney(item.pricePerUnitPkr, currency)}
                  </span>
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
