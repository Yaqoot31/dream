import { useCallback, useEffect, useState } from 'react';
import { ShieldCheck, Star } from 'lucide-react';
import { apiRequest } from '@/lib/api';
import type { ProviderPerformance, Review, User } from '@/lib/types';

interface VerifiedReviewPanelProps {
  listingId: string;
  providerId: string;
  user: User | null;
  onRequireAuth: () => void;
}

export function VerifiedReviewPanel({
  listingId,
  providerId,
  user,
  onRequireAuth,
}: VerifiedReviewPanelProps) {
  const [reviews, setReviews] = useState<Review[]>([]);
  const [perf, setPerf] = useState<ProviderPerformance | null>(null);
  const [transactionRef, setTransactionRef] = useState('');
  const [ratingQuality, setRatingQuality] = useState(5);
  const [ratingTimeliness, setRatingTimeliness] = useState(5);
  const [ratingCommunication, setRatingCommunication] = useState(5);
  const [comment, setComment] = useState('');
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  const loadData = useCallback(async () => {
    try {
      const [rev, prf] = await Promise.all([
        apiRequest<{ reviews: Review[] }>(`/api/reviews?listingId=${encodeURIComponent(listingId)}`),
        apiRequest<ProviderPerformance>(`/api/providers/${encodeURIComponent(providerId)}/performance`),
      ]);
      setReviews(rev.reviews);
      setPerf(prf);
    } catch {
      // ignore
    }
  }, [listingId, providerId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!user) {
      onRequireAuth();
      return;
    }
    setBusy(true);
    setFeedback(null);
    try {
      await apiRequest('/api/reviews', {
        method: 'POST',
        body: JSON.stringify({
          transactionRef: transactionRef.trim().toUpperCase(),
          ratingQuality,
          ratingTimeliness,
          ratingCommunication,
          comment: comment.trim(),
        }),
      });
      setTransactionRef('');
      setComment('');
      setFeedback({ type: 'ok', text: 'Verified review submitted and provider score recalculated server-side.' });
      loadData();
    } catch (err) {
      setFeedback({ type: 'err', text: (err as Error).message });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-4 text-xs">
      {perf && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
          <div>
            <div className="text-[11px] text-slate-500">Completion</div>
            <div className="font-bold rk-tabular">{perf.completionRatePercent}%</div>
          </div>
          <div>
            <div className="text-[11px] text-slate-500">Cancellations</div>
            <div className="font-bold rk-tabular">{perf.cancellationRatePercent}%</div>
          </div>
          <div>
            <div className="text-[11px] text-slate-500">Verified Avg</div>
            <div className="font-bold rk-tabular">{perf.averageOverall ?? '—'} ★</div>
          </div>
          <div>
            <div className="text-[11px] text-slate-500">Reviews</div>
            <div className="font-bold rk-tabular">{perf.verifiedReviewCount}</div>
          </div>
        </div>
      )}

      <div className="space-y-2 max-h-40 overflow-y-auto">
        {reviews.length === 0 ? (
          <div className="p-4 text-center text-slate-500 rounded-xl border border-dashed border-slate-300 dark:border-slate-700">
            No transaction-verified reviews for this listing yet.
          </div>
        ) : (
          reviews.map((r) => (
            <div key={r.id} className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 space-y-1">
              <div className="flex items-center justify-between gap-2">
                <div className="font-bold flex items-center gap-1.5">
                  {r.reviewerName}
                  <span className="inline-flex items-center gap-0.5 text-emerald-600 text-[10px] font-semibold">
                    <ShieldCheck className="w-3 h-3" /> Verified ({r.transactionRef})
                  </span>
                </div>
                <span className="font-bold text-amber-500 flex items-center gap-0.5">
                  <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" /> {r.ratingOverall.toFixed(1)}
                </span>
              </div>
              <p className="text-slate-600 dark:text-slate-300">{r.comment}</p>
              <div className="text-[10px] text-slate-400">
                Quality {r.ratingQuality}★ · Timeliness {r.ratingTimeliness}★ · Communication {r.ratingCommunication}★
              </div>
            </div>
          ))
        )}
      </div>

      <form onSubmit={handleSubmit} className="space-y-2.5 pt-3 border-t border-slate-200 dark:border-slate-800">
        <div className="font-bold text-slate-900 dark:text-white">
          Leave a Verified Review (Completed Booking Required)
        </div>
        <input
          required
          value={transactionRef}
          onChange={(e) => setTransactionRef(e.target.value.toUpperCase())}
          placeholder="Completed Booking Ref (e.g. RKR-2027-1002)"
          className="w-full h-9 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 font-mono"
        />
        <div className="grid grid-cols-3 gap-2">
          <label className="space-y-1">
            <span className="text-[11px] text-slate-500">Quality</span>
            <select value={ratingQuality} onChange={(e) => setRatingQuality(Number(e.target.value))} className="w-full h-8 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-1.5">
              {[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{n} ★</option>)}
            </select>
          </label>
          <label className="space-y-1">
            <span className="text-[11px] text-slate-500">Timeliness</span>
            <select value={ratingTimeliness} onChange={(e) => setRatingTimeliness(Number(e.target.value))} className="w-full h-8 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-1.5">
              {[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{n} ★</option>)}
            </select>
          </label>
          <label className="space-y-1">
            <span className="text-[11px] text-slate-500">Communication</span>
            <select value={ratingCommunication} onChange={(e) => setRatingCommunication(Number(e.target.value))} className="w-full h-8 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-1.5">
              {[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{n} ★</option>)}
            </select>
          </label>
        </div>
        <textarea
          required
          rows={2}
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          placeholder="Share honest feedback about quality, timing, and communication..."
          className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 p-2.5"
        />
        {feedback && (
          <div className={`text-xs font-medium ${feedback.type === 'ok' ? 'text-emerald-600' : 'text-rose-600'}`}>
            {feedback.text}
          </div>
        )}
        <button type="submit" disabled={busy} className="rk-btn-primary w-full h-9 text-xs">
          {user ? 'Submit Verified Review' : 'Sign In to Review'}
        </button>
      </form>
    </div>
  );
}
