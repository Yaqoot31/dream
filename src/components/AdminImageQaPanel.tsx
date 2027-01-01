import { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Download,
  Edit3,
  Image as ImageIcon,
  RefreshCw,
  Search,
  Wrench,
  X,
} from 'lucide-react';
import { SmartImage } from './SmartImage';
import { apiRequest } from '@/lib/api';
import {
  CATEGORIES,
  type ImageAsset,
  type ImageAuditReport,
} from '@/lib/types';

interface AdminImageQaPanelProps {
  onToast: (msg: string) => void;
  onRefreshParent: () => void;
}

interface ImagesPageResponse {
  assets: ImageAsset[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export function AdminImageQaPanel({ onToast, onRefreshParent }: AdminImageQaPanelProps) {
  const [audit, setAudit] = useState<ImageAuditReport | null>(null);
  const [data, setData] = useState<ImagesPageResponse>({
    assets: [],
    total: 0,
    page: 1,
    limit: 18,
    totalPages: 1,
  });
  const [loading, setLoading] = useState(false);
  const [repairing, setRepairing] = useState(false);
  const [entityType, setEntityType] = useState('all');
  const [category, setCategory] = useState('all');
  const [status, setStatus] = useState('all');
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(1);

  // Isolated inline replace state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draftUrl, setDraftUrl] = useState('');
  const [draftAlt, setDraftAlt] = useState('');
  const [editError, setEditError] = useState<string | null>(null);
  const [savingId, setSavingId] = useState<string | null>(null);

  const loadAudit = useCallback(async () => {
    try {
      const res = await apiRequest<{ report: ImageAuditReport }>('/api/admin/images/audit');
      setAudit(res.report);
    } catch (err) {
      onToast((err as Error).message);
    }
  }, [onToast]);

  const loadAssets = useCallback(async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams();
      qs.set('page', String(page));
      qs.set('limit', '18');
      if (entityType !== 'all') qs.set('entityType', entityType);
      if (category !== 'all') qs.set('category', category);
      if (status !== 'all') qs.set('status', status);
      if (query.trim()) qs.set('q', query.trim());
      const res = await apiRequest<ImagesPageResponse>(`/api/admin/images?${qs.toString()}`);
      setData(res);
    } catch (err) {
      onToast((err as Error).message);
    } finally {
      setLoading(false);
    }
  }, [page, entityType, category, status, query, onToast]);

  useEffect(() => {
    loadAudit();
  }, [loadAudit]);

  useEffect(() => {
    const t = setTimeout(loadAssets, 140);
    return () => clearTimeout(t);
  }, [loadAssets]);

  async function handleRepair() {
    setRepairing(true);
    try {
      const res = await apiRequest<{ repaired: number; report: ImageAuditReport }>('/api/admin/images/repair', {
        method: 'POST',
      });
      setAudit(res.report);
      onToast(`Auto-repair finished (${res.repaired} repaired). Uniqueness: ${res.report.uniquenessScorePercent}%.`);
      loadAssets();
      onRefreshParent();
    } catch (err) {
      onToast((err as Error).message);
    } finally {
      setRepairing(false);
    }
  }

  function handleExportReport() {
    if (!audit) return;
    const blob = new Blob([JSON.stringify(audit, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `rentkr-image-qa-report-${audit.generatedAt.slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  function startEdit(asset: ImageAsset) {
    setEditingId(asset.id);
    setDraftUrl(asset.url);
    setDraftAlt(asset.altText);
    setEditError(null);
  }

  async function saveEdit(assetId: string) {
    setSavingId(assetId);
    setEditError(null);
    try {
      await apiRequest(`/api/admin/images/${assetId}`, {
        method: 'PATCH',
        body: JSON.stringify({ url: draftUrl.trim(), altText: draftAlt.trim() }),
      });
      setEditingId(null);
      onToast('Replaced single asset safely without modifying any other item.');
      loadAssets();
      loadAudit();
      onRefreshParent();
    } catch (err) {
      setEditError((err as Error).message);
    } finally {
      setSavingId(null);
    }
  }

  return (
    <div className="space-y-5">
      {/* Action Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="text-xs text-slate-600 dark:text-slate-400">
          Centralized asset registry enforcing unique URLs, SHA-256 byte hashes, perceptual checks, and isolated replacement.
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={loadAudit} className="rk-btn-secondary text-xs px-3 py-2">
            <RefreshCw className="w-3.5 h-3.5" /> Run Full Audit
          </button>
          <button
            type="button"
            disabled={repairing}
            onClick={handleRepair}
            className="rk-btn-secondary text-xs px-3 py-2"
          >
            <Wrench className="w-3.5 h-3.5" /> {repairing ? 'Repairing…' : 'Auto-Repair'}
          </button>
          <button
            type="button"
            disabled={!audit}
            onClick={handleExportReport}
            className="rk-btn-primary text-xs px-3 py-2"
          >
            <Download className="w-3.5 h-3.5" /> Export JSON Report
          </button>
        </div>
      </div>

      {/* Audit KPI Grid */}
      {audit && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="rk-surface rounded-xl p-4">
              <div className="text-xs text-slate-500 flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> Uniqueness Score
              </div>
              <div className="text-2xl font-extrabold rk-tabular mt-1 text-emerald-600 dark:text-emerald-400">
                {audit.uniquenessScorePercent}%
              </div>
              <div className="text-[11px] text-slate-500">{audit.verifiedCount} / {audit.totalAssets} verified</div>
            </div>
            <div className="rk-surface rounded-xl p-4">
              <div className="text-xs text-slate-500">Duplicate URLs / Hashes</div>
              <div className={`text-2xl font-extrabold rk-tabular mt-1 ${audit.duplicateUrlCount + audit.duplicateHashCount === 0 ? 'text-slate-900 dark:text-white' : 'text-rose-600'}`}>
                {audit.duplicateUrlCount} / {audit.duplicateHashCount}
              </div>
              <div className="text-[11px] text-slate-500">Similar visual: {audit.similarVisualCount}</div>
            </div>
            <div className="rk-surface rounded-xl p-4">
              <div className="text-xs text-slate-500">Missing / Broken</div>
              <div className={`text-2xl font-extrabold rk-tabular mt-1 ${audit.missingCount + audit.brokenOrInvalidCount === 0 ? 'text-slate-900 dark:text-white' : 'text-rose-600'}`}>
                {audit.missingCount} / {audit.brokenOrInvalidCount}
              </div>
              <div className="text-[11px] text-slate-500">Category mismatch: {audit.categoryMismatchCount}</div>
            </div>
            <div className="rk-surface rounded-xl p-4">
              <div className="text-xs text-slate-500">Source Breakdown</div>
              <div className="mt-1.5 space-y-0.5 text-[11px] rk-tabular text-slate-700 dark:text-slate-300">
                {Object.entries(audit.bySourceType).map(([k, v]) => (
                  <div key={k} className="flex justify-between">
                    <span className="truncate">{k.replace(/_/g, ' ')}</span>
                    <span className="font-bold">{v}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {audit.issues.length > 0 && (
            <div className="rounded-xl border border-amber-200 dark:border-amber-900 bg-amber-50/70 dark:bg-amber-950/30 p-4 space-y-2 text-xs">
              <div className="font-bold text-amber-800 dark:text-amber-300 flex items-center gap-1.5">
                <AlertTriangle className="w-4 h-4" />
                {audit.issues.length} QA Issue(s) Detected
              </div>
              <div className="max-h-36 overflow-y-auto space-y-1">
                {audit.issues.slice(0, 20).map((iss, idx) => (
                  <div key={`${iss.assetId}-${idx}`} className="text-amber-900 dark:text-amber-200">
                    <span className="font-mono font-semibold">{iss.code}</span> · {iss.assetId}: {iss.message}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Search & Filters */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-12 gap-2.5">
        <div className="lg:col-span-5 relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={query}
            onChange={(e) => { setPage(1); setQuery(e.target.value); }}
            placeholder="Search asset ID, title, URL, palette..."
            className="w-full h-9 pl-9 pr-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
          />
        </div>
        <select
          value={entityType}
          onChange={(e) => { setPage(1); setEntityType(e.target.value); }}
          className="lg:col-span-2 h-9 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 text-xs"
        >
          <option value="all">All Entities</option>
          <option value="listing">Listings</option>
          <option value="category">Categories</option>
          <option value="banner">Banners</option>
          <option value="showcase">Showcases</option>
          <option value="avatar">Avatars</option>
        </select>
        <select
          value={category}
          onChange={(e) => { setPage(1); setCategory(e.target.value); }}
          className="lg:col-span-3 h-9 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 text-xs"
        >
          <option value="all">All Categories</option>
          <option value="brand">Brand Assets</option>
          {CATEGORIES.map((c) => (
            <option key={c.key} value={c.key}>{c.label}</option>
          ))}
        </select>
        <select
          value={status}
          onChange={(e) => { setPage(1); setStatus(e.target.value); }}
          className="lg:col-span-2 h-9 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 text-xs"
        >
          <option value="all">All Status</option>
          <option value="verified">Verified</option>
          <option value="duplicate">Duplicate</option>
          <option value="broken">Broken</option>
          <option value="invalid">Invalid</option>
        </select>
      </div>

      {/* Asset Registry Table */}
      <div className="rk-surface rounded-2xl overflow-x-auto">
        <table className="w-full text-xs">
          <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-500">
            <tr>
              <th className="text-left px-4 py-2.5">Preview</th>
              <th className="text-left px-4 py-2.5">Asset / Entity</th>
              <th className="text-left px-4 py-2.5">Source &amp; Palette</th>
              <th className="text-left px-4 py-2.5">Hash (SHA-256)</th>
              <th className="text-left px-4 py-2.5">Status</th>
              <th className="text-right px-4 py-2.5">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {loading && data.assets.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-10 text-center text-slate-500">
                  Loading registered image assets…
                </td>
              </tr>
            ) : data.assets.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-10 text-center text-slate-500">
                  <ImageIcon className="w-6 h-6 mx-auto mb-2 opacity-40" />
                  No image assets match your filter.
                </td>
              </tr>
            ) : (
              data.assets.map((asset) => {
                const isEditing = editingId === asset.id;
                return (
                  <tr key={asset.id} className="align-top">
                    <td className="px-4 py-2.5">
                      <SmartImage
                        src={asset.url}
                        fallbackSrc={asset.fallbackUrl}
                        alt={asset.altText}
                        containerClassName="w-16 h-12 rounded-lg border border-slate-200 dark:border-slate-700 shrink-0"
                        className="w-full h-full object-cover"
                      />
                    </td>
                    <td className="px-4 py-2.5 min-w-[220px]">
                      <div className="font-semibold text-slate-900 dark:text-white">{asset.title}</div>
                      <div className="text-[11px] font-mono text-slate-500">
                        {asset.id} · {asset.entityType} · {asset.category}
                      </div>
                      {isEditing ? (
                        <div className="mt-2 space-y-1.5">
                          <input
                            value={draftUrl}
                            onChange={(e) => setDraftUrl(e.target.value)}
                            placeholder="Unique HTTPS URL or /path"
                            className="w-full h-8 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2 text-[11px]"
                          />
                          <input
                            value={draftAlt}
                            onChange={(e) => setDraftAlt(e.target.value)}
                            placeholder="Alt text"
                            className="w-full h-8 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2 text-[11px]"
                          />
                          {editError && (
                            <p className="text-[11px] font-medium text-rose-600 dark:text-rose-400">{editError}</p>
                          )}
                          <div className="flex gap-2">
                            <button
                              type="button"
                              disabled={savingId === asset.id}
                              onClick={() => saveEdit(asset.id)}
                              className="px-2.5 py-1 rounded bg-sky-600 text-white text-[11px] font-semibold"
                            >
                              {savingId === asset.id ? 'Validating…' : 'Save Isolated Change'}
                            </button>
                            <button
                              type="button"
                              onClick={() => { setEditingId(null); setEditError(null); }}
                              className="px-2 py-1 rounded border border-slate-300 dark:border-slate-700 text-[11px]"
                            >
                              <X className="w-3 h-3 inline" /> Cancel
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div className="text-[11px] text-slate-400 truncate max-w-[260px]">{asset.url}</div>
                      )}
                    </td>
                    <td className="px-4 py-2.5 whitespace-nowrap">
                      <div className="font-medium capitalize">{asset.sourceType.replace(/_/g, ' ')}</div>
                      <div className="text-[11px] text-slate-500 uppercase">{asset.format} · {asset.paletteSignature}</div>
                    </td>
                    <td className="px-4 py-2.5 font-mono text-[11px] text-slate-500 whitespace-nowrap">
                      {(asset.contentHash || '').slice(0, 14)}…
                    </td>
                    <td className="px-4 py-2.5 whitespace-nowrap">
                      <span
                        className={`font-semibold capitalize ${
                          asset.status === 'verified'
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : 'text-rose-600 dark:text-rose-400'
                        }`}
                      >
                        {asset.status}
                      </span>
                    </td>
                    <td className="px-4 py-2.5 text-right whitespace-nowrap">
                      {!isEditing && (
                        <button
                          type="button"
                          onClick={() => startEdit(asset)}
                          className="inline-flex items-center gap-1 text-sky-600 dark:text-sky-400 font-semibold hover:underline"
                        >
                          <Edit3 className="w-3.5 h-3.5" /> Replace URL
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      {data.totalPages > 1 && (
        <div className="flex items-center justify-between text-xs pt-1">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 disabled:opacity-40"
          >
            <ChevronLeft className="w-4 h-4" /> Previous
          </button>
          <span className="font-semibold text-slate-600 dark:text-slate-400 rk-tabular">
            Page {data.page} of {data.totalPages} ({data.total} assets)
          </span>
          <button
            type="button"
            disabled={page >= data.totalPages}
            onClick={() => setPage((p) => Math.min(data.totalPages, p + 1))}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 disabled:opacity-40"
          >
            Next <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  );
}
