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
    return (
      <div className="max-w-5xl mx-auto px-4 py-12 text-on-surface-variant">
        Loading AI matches...
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-4 lg:px-8 py-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to={sourceItem ? `/items/${sourceItem._id}` : '/items'}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline"
        >
          <ArrowLeft className="w-4 h-4" /> Back to Item
        </Link>

        {user && (
          <button
            onClick={rerunSearch}
            disabled={searching}
            className="px-4 py-2 rounded-[10px] bg-primary hover:bg-primary-hover text-on-primary text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-60"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${searching ? 'animate-spin' : ''}`} />
            {searching ? 'Running Matching Agent...' : 'Re-run Matching Agent'}
          </button>
        )}
      </div>

      <RecoveryTimeline currentStep={matches.length > 0 ? 2 : 1} />

      {sourceItem && (
        <div className="bg-primary text-on-primary rounded-[16px] p-5 flex flex-wrap items-center justify-between gap-4 shadow-card">
          <div>
            <p className="text-xs uppercase tracking-wider text-accent font-bold">
              Source {sourceItem.status} Report
            </p>
            <h1 className="text-xl font-bold mt-0.5">{sourceItem.title}</h1>
            <p className="text-xs text-primary-container mt-1">{sourceItem.location_name}</p>
          </div>
          <StatusBadge status={sourceItem.status} />
        </div>
      )}

      {error && (
        <div className="p-3 rounded-[12px] bg-lost-container border border-lost/20 text-on-lost-container text-sm">
          {error}
        </div>
      )}

      {matches.length === 0 ? (
        <div className="bg-surface-container-lowest rounded-[16px] border border-outline-variant/60 p-10 text-center space-y-2 shadow-card">
          <Sparkles className="w-8 h-8 text-accent mx-auto" />
          <h2 className="text-lg font-bold text-on-surface">No matches found yet</h2>
          <p className="text-sm text-on-surface-variant">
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
                className="bg-surface-container-lowest rounded-[16px] border border-outline-variant/60 p-5 shadow-card grid md:grid-cols-4 gap-5 items-center"
              >
                <div className="h-36 bg-surface-container-low rounded-[12px] overflow-hidden flex items-center justify-center">
                  {imgSrc ? (
                    <img
                      src={imgSrc}
                      alt={candidate?.title || 'Candidate'}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <span className="text-xs text-on-surface-variant">No photo</span>
                  )}
                </div>

                <div className="md:col-span-2 space-y-2.5">
                  <div className="flex items-center gap-2">
                    <span className="px-2.5 py-0.5 rounded-full bg-primary text-accent font-mono text-xs font-bold">
                      {Math.round(match.final_score * 100)}% AI Match
                    </span>
                    <StatusBadge status={match.status} />
                  </div>
                  <h3 className="text-lg font-bold text-on-surface">
                    {candidate?.title || 'Matched Item'}
                  </h3>
                  <p className="text-sm text-on-surface-variant">{match.explanation}</p>

                  {/* Component Score Breakdown with progress bars */}
                  <div className="grid grid-cols-5 gap-2 pt-1">
                    {[
                      { label: 'Img 40%', val: match.image_score },
                      { label: 'Txt 25%', val: match.text_score },
                      { label: 'Loc 15%', val: match.location_score },
                      { label: 'Time 10%', val: match.time_score },
                      { label: 'Attr 10%', val: match.attribute_score },
                    ].map((s) => {
                      const pct = Math.round((s.val || 0) * 100);
                      return (
                        <div
                          key={s.label}
                          className="bg-surface-container-low rounded-[10px] p-2 border border-outline-variant/40 text-center"
                        >
                          <p className="text-[10px] text-on-surface-variant">{s.label}</p>
                          <p className="text-xs font-bold font-mono text-primary my-0.5">{pct}%</p>
                          <div className="h-1 w-full bg-surface-container rounded-full overflow-hidden">
                            <div
                              className="h-full bg-accent rounded-full"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="flex flex-col gap-2">
                  <button
                    onClick={() => startClaim(match._id)}
                    disabled={claimingId === match._id}
                    className="w-full py-3 px-4 rounded-[10px] bg-accent hover:bg-accent-hover text-on-accent font-bold text-sm inline-flex items-center justify-center gap-2 transition-colors shadow-sm disabled:opacity-60"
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
                      className="text-center text-xs font-semibold text-primary hover:underline"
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
