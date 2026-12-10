import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, XCircle, KeyRound } from 'lucide-react';
import { Claim, Handover, Item } from '../types';
import { apiRequest } from '../api/client';
import { StatusBadge } from '../components/StatusBadge';

export function AdminClaimDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [claim, setClaim] = useState<Claim | null>(null);
  const [foundItem, setFoundItem] = useState<Item | null>(null);
  const [handover, setHandover] = useState<Handover | null>(null);
  const [notes, setNotes] = useState('');
  const [pickupLocation, setPickupLocation] = useState('Student Union Security Desk, Room 104');
  const [codeInput, setCodeInput] = useState('');
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [error, setError] = useState('');

  async function load() {
    if (!id) return;
    setLoading(true);
    try {
      const res = await apiRequest<{
        claim: Claim;
        found_item: Item | null;
        handover: Handover | null;
      }>(`/api/claims/${id}`);
      setClaim(res.claim);
      setFoundItem(res.found_item);
      setHandover(res.handover);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load claim');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, [id]);

  async function decide(decision: 'approved' | 'rejected') {
    if (!claim) return;
    setActionLoading(true);
    setError('');
    try {
      await apiRequest(`/api/claims/${claim._id}/decision`, {
        method: 'POST',
        body: JSON.stringify({
          decision,
          admin_notes: notes,
          pickup_location: pickupLocation,
        }),
      });
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to submit decision');
    } finally {
      setActionLoading(false);
    }
  }

  async function completeHandover() {
    if (!handover) return;
    setActionLoading(true);
    setError('');
    try {
      await apiRequest(`/api/handovers/${handover._id}/complete`, {
        method: 'POST',
        body: JSON.stringify({ collection_code: codeInput }),
      });
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to verify collection code');
    } finally {
      setActionLoading(false);
    }
  }

  if (loading) {
    return <div className="max-w-3xl mx-auto px-4 py-12 text-slate-500">Loading claim...</div>;
  }

  if (!claim) {
    return <div className="max-w-3xl mx-auto px-4 py-12 text-rose-700">{error || 'Not found'}</div>;
  }

  return (
    <div className="max-w-3xl mx-auto px-4 py-8 space-y-6">
      <Link
        to="/admin"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-blue-900 hover:underline"
      >
        <ArrowLeft className="w-4 h-4" /> Back to Admin Console
      </Link>

      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-5">
        <div className="flex items-center justify-between border-b border-slate-100 pb-4">
          <div>
            <p className="text-xs font-bold uppercase text-amber-700">Admin Claim Review</p>
            <h1 className="text-xl font-bold text-slate-900">
              {foundItem?.title || 'Claim Review'}
            </h1>
          </div>
          <StatusBadge status={claim.status} />
        </div>

        {error && (
          <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-800 text-sm">
            {error}
          </div>
        )}

        <div className="p-4 rounded-xl bg-blue-50 border border-blue-200">
          <p className="text-xs font-semibold uppercase text-blue-900">
            Verification Agent Recommendation
          </p>
          <p className="text-lg font-bold text-blue-950 capitalize">
            {claim.ai_recommendation} ({Math.round(claim.ai_confidence * 100)}% confidence)
          </p>
        </div>

        <div className="space-y-3">
          {claim.questions.map((q, i) => {
            const ans = claim.answers.find((a) => a.question_id === q.id);
            return (
              <div key={q.id} className="p-4 rounded-xl border border-slate-200 space-y-1">
                <p className="text-sm font-bold text-slate-900">
                  {i + 1}. {q.question}
                </p>
                {q.expected_hint && (
                  <p className="text-xs text-amber-800">Expected hint: {q.expected_hint}</p>
                )}
                <p className="text-sm text-slate-700">Claimant answer: {ans?.answer || 'Pending'}</p>
                {ans && (
                  <p className="text-xs font-semibold text-blue-800">
                    Score: {Math.round(ans.score * 100)}% — {ans.feedback}
                  </p>
                )}
              </div>
            );
          })}
        </div>

        {claim.admin_decision === 'pending' && (
          <div className="pt-4 border-t border-slate-100 space-y-3">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Pickup Location
              </label>
              <input
                type="text"
                value={pickupLocation}
                onChange={(e) => setPickupLocation(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Admin Notes</label>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Optional verification notes..."
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <button
                onClick={() => decide('approved')}
                disabled={actionLoading}
                className="py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-sm inline-flex items-center justify-center gap-2"
              >
                <CheckCircle2 className="w-4 h-4" /> Approve &amp; Issue Code
              </button>
              <button
                onClick={() => decide('rejected')}
                disabled={actionLoading}
                className="py-3 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold text-sm inline-flex items-center justify-center gap-2"
              >
                <XCircle className="w-4 h-4" /> Reject Claim
              </button>
            </div>
          </div>
        )}

        {handover && (
          <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 space-y-3">
            <div className="flex items-center justify-between">
              <span className="font-bold text-emerald-900 inline-flex items-center gap-1.5">
                <KeyRound className="w-4 h-4" /> Code: {handover.collection_code}
              </span>
              <StatusBadge status={handover.status} />
            </div>

            {handover.status === 'scheduled' && (
              <div className="flex gap-2">
                <input
                  type="text"
                  value={codeInput}
                  onChange={(e) => setCodeInput(e.target.value)}
                  placeholder="Enter student's collection code..."
                  className="flex-1 px-3 py-2 rounded-xl border border-emerald-300 text-sm bg-white"
                />
                <button
                  onClick={completeHandover}
                  disabled={actionLoading}
                  className="px-4 py-2 rounded-xl bg-blue-900 text-white text-xs font-bold hover:bg-blue-800"
                >
                  Complete Handover
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
