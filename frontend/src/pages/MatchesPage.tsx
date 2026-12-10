import { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { Sparkles, RefreshCw, ShieldCheck, ArrowLeft, Loader2 } from 'lucide-react';
import { Item, MatchRecord } from '../types';
import { apiRequest, resolveImageUrl } from '../api/client';
import { StatusBadge } from '../components/StatusBadge';
import { RecoveryTimeline } from '../components/RecoveryTimeline';
import { useAuth } from '../context/AuthContext';

export function MatchesPage() {
  const { itemId } = useParams<{ itemId: string }>();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [sourceItem, setSourceItem] = useState<Item | null>(null);
  const [matches, setMatches] = useState<MatchRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [searching, setSearching] = useState(false);
  const [claimingId, setClaimingId] = useState<string | null>(null);
  const [error, setError] = useState('');

  async function loadMatches() {
    if (!itemId) return;
    setLoading(true);
    try {
      const res = await apiRequest<{ source_item: Item; matches: MatchRecord[] }>(
        `/api/matches/${itemId}`
      );
      setSourceItem(res.source_item);
      setMatches(res.matches);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load matches');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadMatches();
  }, [itemId]);

  async function rerunSearch() {
    if (!itemId) return;
    setSearching(true);
    setError('');
    try {
      await apiRequest(`/api/matches/search/${itemId}`, { method: 'POST' });
      await loadMatches();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sign in to re-run matching search');
    } finally {
      setSearching(false);
    }
  }

  async function startClaim(matchId: string) {
    if (!user) {
      navigate('/login');
      return;
    }
    setClaimingId(matchId);
    setError('');
    try {
      const res = await apiRequest<{ claim: { _id: string } }>('/api/claims', {
        method: 'POST',
        body: JSON.stringify({ match_id: matchId }),
      });
      navigate(`/claims/${res.claim._id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not initiate claim');
    } finally {
      setClaimingId(null);
    }
  }

  if (loading) {
    return <div className="max-w-5xl mx-auto px-4 py-12 text-slate-500">Loading AI matches...</div>;
  }

  return (
    <div className="max-w-5xl mx-auto px-4 py-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to={sourceItem ? `/items/${sourceItem._id}` : '/items'}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-blue-900 hover:underline"
        >
          <ArrowLeft className="w-4 h-4" /> Back to Item
        </Link>

        {user && (
          <button
            onClick={rerunSearch}
            disabled={searching}
            className="px-4 py-2 rounded-xl bg-blue-900 hover:bg-blue-800 text-white text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-60"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${searching ? 'animate-spin' : ''}`} />
            {searching ? 'Running Matching Agent...' : 'Re-run Matching Agent'}
          </button>
        )}
      </div>

      <RecoveryTimeline currentStep={matches.length > 0 ? 2 : 1} />

      {sourceItem && (
        <div className="bg-blue-950 text-white rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs uppercase tracking-wider text-amber-300 font-bold">
              Source {sourceItem.status} Report
            </p>
            <h1 className="text-xl font-bold mt-0.5">{sourceItem.title}</h1>
            <p className="text-xs text-blue-200 mt-1">{sourceItem.location_name}</p>
          </div>
          <StatusBadge status={sourceItem.status} />
        </div>
      )}

      {error && (
        <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-sm">
          {error}
        </div>
      )}

      {matches.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center space-y-2">
          <Sparkles className="w-8 h-8 text-amber-500 mx-auto" />
          <h2 className="text-lg font-bold text-slate-900">No matches found yet</h2>
          <p className="text-sm text-slate-500">
            Our Matching Agent automatically checks every new report and will notify you if a match
            crosses the confidence threshold.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {matches.map((match) => {
            const candidate =
              sourceItem?.status === 'lost' ? match.found_item : match.lost_item;
            const imgSrc = resolveImageUrl(candidate?.image_url);

            return (
              <div
                key={match._id}
                className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm grid md:grid-cols-4 gap-5 items-center"
              >
                <div className="h-36 bg-slate-100 rounded-xl overflow-hidden flex items-center justify-center">
                  {imgSrc ? (
                    <img
                      src={imgSrc}
                      alt={candidate?.title || 'Candidate'}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <span className="text-xs text-slate-400">No photo</span>
                  )}
                </div>

                <div className="md:col-span-2 space-y-2">
                  <div className="flex items-center gap-2">
                    <span className="px-2.5 py-0.5 rounded-full bg-blue-900 text-amber-300 text-xs font-extrabold">
                      {Math.round(match.final_score * 100)}% AI Match
                    </span>
                    <StatusBadge status={match.status} />
                  </div>
                  <h3 className="text-lg font-bold text-slate-900">
                    {candidate?.title || 'Matched Item'}
                  </h3>
                  <p className="text-sm text-slate-600">{match.explanation}</p>

                  {/* Component Score Breakdown */}
                  <div className="grid grid-cols-5 gap-1.5 pt-1 text-center">
                    {[
                      { label: 'Img 40%', val: match.image_score },
                      { label: 'Txt 25%', val: match.text_score },
                      { label: 'Loc 15%', val: match.location_score },
                      { label: 'Time 10%', val: match.time_score },
                      { label: 'Attr 10%', val: match.attribute_score },
                    ].map((s) => (
                      <div key={s.label} className="bg-slate-50 rounded-lg p-1.5 border border-slate-100">
                        <p className="text-[10px] text-slate-500">{s.label}</p>
                        <p className="text-xs font-bold text-blue-900">
                          {Math.round((s.val || 0) * 100)}%
                        </p>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="flex flex-col gap-2">
                  <button
                    onClick={() => startClaim(match._id)}
                    disabled={claimingId === match._id}
                    className="w-full py-3 px-4 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-sm inline-flex items-center justify-center gap-2 transition-colors disabled:opacity-60"
                  >
                    {claimingId === match._id ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <ShieldCheck className="w-4 h-4" />
                    )}
                    Verify &amp; Claim
                  </button>
                  {candidate && (
                    <Link
                      to={`/items/${candidate._id}`}
                      className="text-center text-xs font-semibold text-blue-900 hover:underline"
                    >
                      View Candidate Details
                    </Link>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
