import { useCallback, useEffect, useState } from 'react';
import {
  Clock,
  LocateFixed,
  MapPin,
  Navigation,
  ShieldAlert,
  Truck,
} from 'lucide-react';
import { OperationsHub } from './OperationsHub';
import { apiRequest } from '@/lib/api';
import type {
  BankPartner,
  CurrencyCode,
  DispatchJob,
  PosDevice,
  PromoCampaign,
  TrackingSession,
  User,
} from '@/lib/types';

interface LiveTrackingHubProps {
  user: User | null;
  currency: CurrencyCode;
  banks: BankPartner[];
  posDevices: PosDevice[];
  promos: PromoCampaign[];
  dispatchJobs: DispatchJob[];
  onDispatchRefresh: () => void;
  onRequireAuth: () => void;
  onNotify: (msg: string, tone?: 'info' | 'success' | 'error') => void;
}

export function LiveTrackingHub(props: LiveTrackingHubProps) {
  const { user, onRequireAuth, onNotify } = props;
  const [subView, setSubView] = useState<'tracking' | 'ops'>('tracking');
  const [sessions, setSessions] = useState<TrackingSession[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [externalRoutingConfigured, setExternalRoutingConfigured] = useState(false);
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);

  const loadTracking = useCallback(async () => {
    try {
      const res = await apiRequest<{
        sessions: TrackingSession[];
        externalRoutingConfigured: boolean;
        notice: string;
      }>('/api/tracking');
      setSessions(res.sessions);
      setExternalRoutingConfigured(res.externalRoutingConfigured);
      setNotice(res.notice);
      setSelectedId((prev) => prev || res.sessions[0]?.id || null);
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    loadTracking();
  }, [loadTracking]);

  const active = sessions.find((s) => s.id === selectedId) || sessions[0] || null;

  async function toggleConsent(session: TrackingSession) {
    if (!user) {
      onRequireAuth();
      return;
    }
    setBusy(true);
    try {
      const res = await apiRequest<{ session: TrackingSession }>(`/api/tracking/${session.jobId}/consent`, {
        method: 'POST',
        body: JSON.stringify({ consentGranted: !session.consentGranted }),
      });
      setSessions((prev) => prev.map((s) => (s.id === res.session.id ? res.session : s)));
      onNotify(
        res.session.consentGranted ? 'Location-sharing consent enabled.' : 'Location sharing paused.',
        'success'
      );
    } catch (err) {
      onNotify((err as Error).message, 'error');
    } finally {
      setBusy(false);
    }
  }

  async function sendDemoStep(session: TrackingSession) {
    if (!user) {
      onRequireAuth();
      return;
    }
    setBusy(true);
    try {
      const nextProgress = Math.min(100, session.progressPercent + 15);
      const t = nextProgress / 100;
      const lat = session.pickupLat + (session.dropoffLat - session.pickupLat) * t;
      const lng = session.pickupLng + (session.dropoffLng - session.pickupLng) * t;
      const res = await apiRequest<{ session: TrackingSession }>(`/api/tracking/${session.jobId}/ping`, {
        method: 'POST',
        body: JSON.stringify({
          lat,
          lng,
          progressPercent: nextProgress,
          speedKmh: nextProgress >= 100 ? 0 : 41,
          source: 'manual_demo_update',
          note: nextProgress >= 100 ? 'Arrived at drop-off (demo route)' : 'Route checkpoint updated (demo mode)',
        }),
      });
      setSessions((prev) => prev.map((s) => (s.id === res.session.id ? res.session : s)));
      onNotify(`Tracking updated to ${res.session.progressPercent}%.`, 'success');
    } catch (err) {
      onNotify((err as Error).message, 'error');
    } finally {
      setBusy(false);
    }
  }

  function sendBrowserGps(session: TrackingSession) {
    if (!user) {
      onRequireAuth();
      return;
    }
    if (!navigator.geolocation) {
      onNotify('Browser geolocation unavailable on this device.', 'error');
      return;
    }
    setBusy(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        try {
          const res = await apiRequest<{ session: TrackingSession }>(`/api/tracking/${session.jobId}/ping`, {
            method: 'POST',
            body: JSON.stringify({
              lat: pos.coords.latitude,
              lng: pos.coords.longitude,
              speedKmh: Math.max(0, Math.round((pos.coords.speed || 0) * 3.6)),
              source: 'gps_consent',
              note: 'Verified browser GPS coordinate ping',
            }),
          });
          setSessions((prev) => prev.map((s) => (s.id === res.session.id ? res.session : s)));
          onNotify('Real GPS coordinate shared with consent.', 'success');
        } catch (err) {
          onNotify((err as Error).message, 'error');
        } finally {
          setBusy(false);
        }
      },
      (err) => {
        setBusy(false);
        onNotify(`Location permission denied or unavailable: ${err.message}`, 'error');
      },
      { enableHighAccuracy: true, timeout: 6000 }
    );
  }

  return (
    <div className="rk-container py-8 space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-sky-600 dark:text-sky-400">
            Live Tracking &amp; Dispatch Operations
          </p>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white mt-1">
            Consent-Gated Route Tracking
          </h1>
        </div>
        <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-200/70 dark:bg-slate-800/80">
          <button
            type="button"
            onClick={() => setSubView('tracking')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
              subView === 'tracking' ? 'bg-white dark:bg-slate-950 text-slate-900 dark:text-white shadow-sm' : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            Live Coordinate Map
          </button>
          <button
            type="button"
            onClick={() => setSubView('ops')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
              subView === 'ops' ? 'bg-white dark:bg-slate-950 text-slate-900 dark:text-white shadow-sm' : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            Dispatch, Banks &amp; POS
          </button>
        </div>
      </div>

      {subView === 'ops' ? (
        <OperationsHub
          user={props.user}
          currency={props.currency}
          banks={props.banks}
          posDevices={props.posDevices}
          promos={props.promos}
          dispatchJobs={props.dispatchJobs}
          onDispatchRefresh={props.onDispatchRefresh}
          onRequireAuth={props.onRequireAuth}
          onNotify={props.onNotify}
        />
      ) : (
        <div className="space-y-5">
          {!externalRoutingConfigured && (
            <div className="rounded-xl border border-amber-200 dark:border-amber-900 bg-amber-50/70 dark:bg-amber-950/30 px-4 py-3 text-xs text-amber-900 dark:text-amber-200 flex items-center gap-2.5">
              <ShieldAlert className="w-4 h-4 shrink-0" />
              <span>
                <strong>Transparent Mode Notice:</strong> {notice || 'Interactive coordinate map in demo mode — live GPS sharing uses browser geolocation consent when enabled.'}
              </span>
            </div>
          )}

          <div className="grid lg:grid-cols-[320px_1fr] gap-5 items-start">
            {/* Session list */}
            <div className="rk-surface rounded-2xl divide-y divide-slate-100 dark:divide-slate-800 overflow-hidden">
              <div className="px-4 py-3 text-xs font-bold text-slate-500 uppercase tracking-wider bg-slate-50 dark:bg-slate-900/60">
                Active Jobs ({sessions.length})
              </div>
              {sessions.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setSelectedId(s.id)}
                  className={`w-full text-left px-4 py-3.5 space-y-1 transition-colors ${
                    active?.id === s.id
                      ? 'bg-sky-50 dark:bg-sky-950/40'
                      : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs font-bold text-sky-700 dark:text-sky-400">{s.jobNumber}</span>
                    <span className="text-[11px] font-semibold uppercase text-slate-500">{s.routeStatus}</span>
                  </div>
                  <div className="text-sm font-semibold text-slate-900 dark:text-white">{s.title}</div>
                  <div className="text-xs text-slate-500">
                    {s.assigneeName} · ETA {s.etaMinutes} min · {s.progressPercent}%
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden mt-1.5">
                    <div
                      className="h-full bg-sky-600 transition-all"
                      style={{ width: `${s.progressPercent}%` }}
                    />
                  </div>
                </button>
              ))}
            </div>

            {/* Active Coordinate Map & History */}
            {active ? (
              <div className="space-y-5">
                <div className="rk-surface rounded-2xl p-5 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h2 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                        <Truck className="w-5 h-5 text-sky-600" /> {active.title}
                      </h2>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {active.assigneeName} → {active.customerName} · {active.isDemoSimulation ? 'Demo simulation' : 'Consent GPS feed'}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 text-xs font-semibold">
                      <Clock className="w-4 h-4 text-sky-600" />
                      ETA: <span className="rk-tabular text-base font-extrabold">{active.etaMinutes} min</span>
                    </div>
                  </div>

                  {/* Interactive SVG Coordinate Route Map */}
                  <div className="relative rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-950 overflow-hidden h-64">
                    <svg viewBox="0 0 600 260" className="w-full h-full" role="img" aria-label={`Route map for ${active.jobNumber}`}>
                      <defs>
                        <pattern id="rk-grid" width="30" height="30" patternUnits="userSpaceOnUse">
                          <path d="M 30 0 L 0 0 0 30" fill="none" stroke="#1e293b" strokeWidth="1" />
                        </pattern>
                      </defs>
                      <rect width="600" height="260" fill="url(#rk-grid)" />
                      {/* Route curve */}
                      <path
                        d="M 85 190 Q 250 70 515 80"
                        fill="none"
                        stroke="#334155"
                        strokeWidth="6"
                        strokeLinecap="round"
                      />
                      <path
                        d="M 85 190 Q 250 70 515 80"
                        fill="none"
                        stroke="#0ea5e9"
                        strokeWidth="6"
                        strokeLinecap="round"
                        strokeDasharray="520"
                        strokeDashoffset={520 - (520 * active.progressPercent) / 100}
                      />
                      {/* Pickup pin */}
                      <circle cx="85" cy="190" r="10" fill="#10b981" />
                      <circle cx="85" cy="190" r="4" fill="#ecfdf5" />
                      <text x="85" y="218" textAnchor="middle" fill="#cbd5e1" fontSize="11" fontWeight="600">Pickup</text>
                      {/* Dropoff pin */}
                      <circle cx="515" cy="80" r="10" fill="#f43f5e" />
                      <circle cx="515" cy="80" r="4" fill="#fff1f2" />
                      <text x="515" y="58" textAnchor="middle" fill="#cbd5e1" fontSize="11" fontWeight="600">Drop-off</text>
                      {/* Current position along quadratic Bezier */}
                      {(() => {
                        const t = active.progressPercent / 100;
                        const cx = (1 - t) * (1 - t) * 85 + 2 * (1 - t) * t * 250 + t * t * 515;
                        const cy = (1 - t) * (1 - t) * 190 + 2 * (1 - t) * t * 70 + t * t * 80;
                        return (
                          <g>
                            <circle cx={cx} cy={cy} r="18" fill="#0ea5e9" fillOpacity="0.28" />
                            <circle cx={cx} cy={cy} r="9" fill="#0ea5e9" stroke="#f8fafc" strokeWidth="2.5" />
                          </g>
                        );
                      })()}
                    </svg>
                    <div className="absolute top-3 left-3 px-2.5 py-1 rounded-md bg-slate-900/90 border border-slate-700 text-[11px] font-mono text-sky-300">
                      {active.currentLat.toFixed(4)}, {active.currentLng.toFixed(4)}
                    </div>
                    <div className="absolute bottom-3 right-3 px-2.5 py-1 rounded-md bg-slate-900/90 border border-slate-700 text-[11px] font-semibold text-slate-200">
                      {active.isDemoSimulation ? 'DEMO MAP PIN' : 'GPS CONSENT LIVE'}
                    </div>
                  </div>

                  {/* Route details & controls */}
                  <div className="grid sm:grid-cols-2 gap-3 text-xs">
                    <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex items-start gap-2">
                      <MapPin className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                      <div><div className="font-bold">Pickup</div><div className="text-slate-500">{active.pickup}</div></div>
                    </div>
                    <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex items-start gap-2">
                      <Navigation className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
                      <div><div className="font-bold">Drop-off</div><div className="text-slate-500">{active.dropoff}</div></div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
                    <label className="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer">
                      <input
                        type="checkbox"
                        checked={active.consentGranted}
                        disabled={busy}
                        onChange={() => toggleConsent(active)}
                        className="w-4 h-4 accent-sky-600"
                      />
                      Location-Sharing Consent ({active.consentGranted ? 'Enabled' : 'Paused'})
                    </label>
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        disabled={busy || !active.consentGranted}
                        onClick={() => sendDemoStep(active)}
                        className="rk-btn-secondary text-xs px-3 py-1.5 disabled:opacity-50"
                      >
                        Advance Demo Step
                      </button>
                      <button
                        type="button"
                        disabled={busy || !active.consentGranted}
                        onClick={() => sendBrowserGps(active)}
                        className="rk-btn-primary text-xs px-3 py-1.5 disabled:opacity-50"
                      >
                        <LocateFixed className="w-3.5 h-3.5" /> Share My GPS
                      </button>
                    </div>
                  </div>
                </div>

                {/* History log */}
                <div className="rk-surface rounded-2xl overflow-hidden">
                  <div className="px-5 py-3 border-b border-slate-200 dark:border-slate-800 text-xs font-bold uppercase tracking-wider text-slate-500">
                    Coordinate &amp; Status History ({active.history.length})
                  </div>
                  <div className="divide-y divide-slate-100 dark:divide-slate-800 max-h-60 overflow-y-auto text-xs">
                    {active.history.map((h, i) => (
                      <div key={i} className="px-5 py-2.5 flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <span className="font-semibold text-slate-900 dark:text-white">{h.note}</span>
                          <span className="ml-2 font-mono text-[11px] text-slate-500">
                            {h.lat.toFixed(4)}, {h.lng.toFixed(4)} · {h.speedKmh} km/h
                          </span>
                        </div>
                        <span className="text-[11px] text-slate-400">
                          {new Date(h.timestamp).toLocaleTimeString()} · {h.source === 'gps_consent' ? 'GPS' : 'Demo'}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              <div className="rk-surface rounded-2xl p-10 text-center text-sm text-slate-500">
                No active tracking sessions available.
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
