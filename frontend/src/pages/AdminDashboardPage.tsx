import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { BarChart3, AlertTriangle, CheckCircle2, ShieldAlert, ArrowRight } from 'lucide-react';
import { AdminAnalytics, Claim, Item } from '../types';
import { apiRequest } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { StatusBadge } from '../components/StatusBadge';

interface EnrichedAdminClaim extends Claim {
  claimant?: { email: string; full_name: string } | null;
  lost_item?: Item | null;
  found_item?: Item | null;
}

export function AdminDashboardPage() {
  const { user } = useAuth();
  const [analytics, setAnalytics] = useState<AdminAnalytics | null>(null);
  const [claims, setClaims] = useState<EnrichedAdminClaim[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!user || user.role !== 'admin') {
      setLoading(false);
      return;
    }

    Promise.all([
      apiRequest<AdminAnalytics>('/api/admin/analytics'),
      apiRequest<{ claims: EnrichedAdminClaim[] }>('/api/admin/claims'),
    ])
      .then(([analyticsData, claimsData]) => {
        setAnalytics(analyticsData);
        setClaims(claimsData.claims);
      })
      .catch((err) => setError(err instanceof Error ? err.message : 'Failed to load admin data'))
      .finally(() => setLoading(false));
  }, [user]);

  if (!user || user.role !== 'admin') {
    return (
      <div className="max-w-lg mx-auto px-4 py-12 text-center">
        <div className="bg-white p-8 rounded-2xl border border-slate-200 shadow-sm space-y-3">
          <ShieldAlert className="w-10 h-10 text-amber-600 mx-auto" />
          <h1 className="text-xl font-bold text-slate-900">Admin Access Required</h1>
          <p className="text-sm text-slate-600">
            Sign in with the Demo Admin account on the login page to review claims and view Insights
            Agent analytics.
          </p>
          <Link
            to="/login"
            className="inline-block px-5 py-2.5 rounded-xl bg-blue-900 text-white text-sm font-semibold"
          >
            Go to Sign In
          </Link>
        </div>
      </div>
    );
  }

  if (loading) {
    return <div className="max-w-6xl mx-auto px-4 py-12 text-slate-500">Loading dashboard...</div>;
  }

  return (
    <div className="max-w-6xl mx-auto px-4 py-8 space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Admin &amp; Insights Agent Console</h1>
        <p className="text-sm text-slate-500">
          Review ownership verification claims, approve handovers, and monitor campus recovery
          bottlenecks.
        </p>
      </div>

      {error && (
        <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-sm">
          {error}
        </div>
      )}

      {analytics && (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
              <p className="text-xs font-semibold uppercase text-slate-500">Recovery Rate</p>
              <p className="text-3xl font-extrabold text-emerald-700 mt-1">
                {analytics.recovery_rate_percent}%
              </p>
              <p className="text-xs text-slate-500 mt-1">
                {analytics.totals.returned_items} item(s) returned
              </p>
            </div>
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
              <p className="text-xs font-semibold uppercase text-slate-500">Total Reports</p>
              <p className="text-3xl font-extrabold text-blue-950 mt-1">
                {analytics.totals.total_items}
              </p>
              <p className="text-xs text-slate-500 mt-1">
                {analytics.totals.lost_items} lost / {analytics.totals.found_items} found
              </p>
            </div>
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
              <p className="text-xs font-semibold uppercase text-slate-500">Pending Review</p>
              <p className="text-3xl font-extrabold text-amber-600 mt-1">
                {analytics.totals.pending_review_claims}
              </p>
              <p className="text-xs text-slate-500 mt-1">
                {analytics.totals.total_claims} total claims
              </p>
            </div>
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
              <p className="text-xs font-semibold uppercase text-slate-500">Avg AI Match Score</p>
              <p className="text-3xl font-extrabold text-blue-900 mt-1">
                {Math.round(analytics.avg_match_score * 100)}%
              </p>
              <p className="text-xs text-slate-500 mt-1">
                {analytics.totals.completed_handovers} completed handovers
              </p>
            </div>
          </div>

          <div className="bg-amber-50 border border-amber-200 rounded-2xl p-5 space-y-2">
            <h2 className="text-sm font-bold text-amber-950 flex items-center gap-2">
              <BarChart3 className="w-4 h-4" /> Insights Agent Bottleneck Report
            </h2>
            <ul className="space-y-1 text-sm text-amber-900">
              {analytics.bottlenecks.map((b, i) => (
                <li key={i} className="flex items-center gap-2">
                  {b.includes('healthy') ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
                  ) : (
                    <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0" />
                  )}
                  <span>{b}</span>
                </li>
              ))}
            </ul>
          </div>
        </>
      )}

      {/* Claims Queue */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-5 border-b border-slate-100">
          <h2 className="text-lg font-bold text-slate-900">Verification Claims Queue</h2>
        </div>

        {claims.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500">No claims submitted yet.</div>
        ) : (
          <div className="divide-y divide-slate-100">
            {claims.map((c) => (
              <div
                key={c._id}
                className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-slate-50"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <StatusBadge status={c.status} />
                    <span className="text-xs font-semibold text-blue-900">
                      AI: {c.ai_recommendation} ({Math.round(c.ai_confidence * 100)}%)
                    </span>
                  </div>
                  <p className="font-bold text-slate-900">
                    {c.found_item?.title || 'Found Item'} ↔ {c.lost_item?.title || 'Lost Item'}
                  </p>
                  <p className="text-xs text-slate-500">
                    Claimant: {c.claimant?.full_name || 'Student'} ({c.claimant?.email || ''})
                  </p>
                </div>

                <Link
                  to={`/admin/claims/${c._id}`}
                  className="px-4 py-2.5 rounded-xl bg-blue-900 hover:bg-blue-800 text-white text-xs font-bold inline-flex items-center gap-1.5 self-start sm:self-center"
                >
                  Review Claim <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
