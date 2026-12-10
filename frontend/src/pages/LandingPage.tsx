import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  SearchX,
  HeartHandshake,
  Upload,
  Sparkles,
  ShieldCheck,
  ArrowRight,
  Play,
  Loader2,
  PackageCheck,
} from 'lucide-react';
import { apiRequest } from '../api/client';
import { Item } from '../types';
import { RecoveryTimeline } from '../components/RecoveryTimeline';
import { ItemCard } from '../components/ItemCard';

interface DemoResult {
  message: string;
  lost_item_id: string;
  found_item_id: string;
  match: { _id: string; final_score: number; explanation: string };
  claim: { _id: string; ai_recommendation: string; ai_confidence: number };
  handover: { _id: string; collection_code: string; pickup_location: string; status: string };
}

export function LandingPage() {
  const [demoLoading, setDemoLoading] = useState(false);
  const [demoResult, setDemoResult] = useState<DemoResult | null>(null);
  const [demoError, setDemoError] = useState('');
  const [recentItems, setRecentItems] = useState<Item[]>([]);

  useEffect(() => {
    apiRequest<{ items: Item[] }>('/api/items')
      .then((res) => setRecentItems(res.items.slice(0, 3)))
      .catch(() => setRecentItems([]));
  }, [demoResult]);

  async function runDemoMode() {
    setDemoLoading(true);
    setDemoError('');
    try {
      const res = await apiRequest<DemoResult>('/api/demo/simulate', { method: 'POST' });
      setDemoResult(res);
    } catch (err) {
      setDemoError(err instanceof Error ? err.message : 'Demo simulation failed');
    } finally {
      setDemoLoading(false);
    }
  }

  return (
    <div className="max-w-[1200px] mx-auto px-4 lg:px-8 py-6 lg:py-8 space-y-10 pb-16">
      {/* Stitch Glassmorphism Hero Section */}
      <section className="relative overflow-hidden rounded-[20px] border border-outline-variant/60 shadow-hero bg-gradient-to-br from-primary via-primary-hover to-accent/60">
        <div className="relative z-10 p-6 md:p-10 lg:p-12">
          <div className="max-w-2xl rounded-[16px] bg-surface-container-lowest/90 backdrop-blur-md p-6 md:p-8 border border-surface-container-lowest/70 shadow-sm">
            <h1 className="font-headline text-3xl md:text-5xl font-bold tracking-tight text-on-surface leading-tight mb-4">
              Lost something? Let AI bring it back.
            </h1>
            <p className="text-base md:text-lg text-on-surface-variant mb-6 leading-relaxed">
              ReUnite AI matches lost campus items with found reports in minutes—from student IDs
              and backpacks to keys and headphones—using private AI verification.
            </p>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3.5">
              <Link
                to="/report/lost"
                className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-[10px] bg-primary text-on-primary hover:bg-primary-hover font-semibold text-sm transition-colors shadow-sm"
              >
                <SearchX className="w-4 h-4" /> I lost something
              </Link>

              <Link
                to="/report/found"
                className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-[10px] bg-accent text-on-accent hover:bg-accent-hover font-semibold text-sm transition-colors shadow-sm"
              >
                <HeartHandshake className="w-4 h-4" /> I found something
              </Link>

              <button
                onClick={runDemoMode}
                disabled={demoLoading}
                className="inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-[10px] bg-returned text-on-returned hover:opacity-95 font-semibold text-sm transition-opacity shadow-sm disabled:opacity-60"
              >
                {demoLoading ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Play className="w-4 h-4" />
                )}
                {demoLoading ? 'Running Demo...' : 'Run Demo Mode'}
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Demo Mode Live Result */}
      {(demoResult || demoError) && (
        <section>
          {demoError ? (
            <div className="p-4 rounded-[16px] bg-lost-container border border-lost/20 text-on-lost-container text-sm">
              {demoError}
            </div>
          ) : (
            demoResult && (
              <div className="bg-surface-container-lowest rounded-[16px] border-2 border-returned p-6 shadow-card space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <PackageCheck className="w-6 h-6 text-returned" />
                    <h2 className="text-lg font-bold text-on-surface">
                      Demo Journey Complete — Black Backpack Returned!
                    </h2>
                  </div>
                  <span className="px-3 py-1 rounded-full bg-returned-container text-on-returned-container font-mono text-xs font-bold">
                    Collection Code: {demoResult.handover.collection_code}
                  </span>
                </div>

                <RecoveryTimeline currentStep={5} />

                <div className="grid sm:grid-cols-3 gap-4 text-sm">
                  <div className="p-4 rounded-[12px] bg-surface-container-low border border-outline-variant/60">
                    <p className="text-xs font-semibold text-on-surface-variant uppercase">
                      Matching Agent
                    </p>
                    <p className="text-xl font-extrabold text-primary mt-1">
                      {Math.round(demoResult.match.final_score * 100)}% Match
                    </p>
                    <p className="text-xs text-on-surface-variant mt-1">
                      {demoResult.match.explanation}
                    </p>
                  </div>
                  <div className="p-4 rounded-[12px] bg-surface-container-low border border-outline-variant/60">
                    <p className="text-xs font-semibold text-on-surface-variant uppercase">
                      Verification Agent
                    </p>
                    <p className="text-xl font-extrabold text-found mt-1 capitalize">
                      {demoResult.claim.ai_recommendation} (
                      {Math.round(demoResult.claim.ai_confidence * 100)}%)
                    </p>
                    <p className="text-xs text-on-surface-variant mt-1">
                      3 hidden-detail questions verified semantically.
                    </p>
                  </div>
                  <div className="p-4 rounded-[12px] bg-surface-container-low border border-outline-variant/60">
                    <p className="text-xs font-semibold text-on-surface-variant uppercase">
                      Handover Agent
                    </p>
                    <p className="text-xl font-extrabold font-mono text-returned mt-1">
                      {demoResult.handover.collection_code}
                    </p>
                    <p className="text-xs text-on-surface-variant mt-1">
                      {demoResult.handover.pickup_location}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap gap-3">
                  <Link
                    to={`/matches/${demoResult.lost_item_id}`}
                    className="px-4 py-2 rounded-[10px] bg-primary text-on-primary text-sm font-semibold hover:bg-primary-hover"
                  >
                    Inspect AI Match Breakdown
                  </Link>
                  <Link
                    to="/items"
                    className="px-4 py-2 rounded-[10px] bg-surface-container text-on-surface text-sm font-semibold hover:bg-surface-container-high"
                  >
                    Browse Campus Items
                  </Link>
                </div>
              </div>
            )
          )}
        </section>
      )}

      {/* Live Stats Strip */}
      <section className="bg-surface-container-lowest rounded-[16px] border border-outline-variant/60 shadow-card px-6 py-4">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="w-2.5 h-2.5 rounded-full bg-returned shrink-0" />
            <p className="font-title font-semibold text-sm sm:text-base text-on-surface">
              6-Agent Pipeline Active · Multimodal AI Matching · Private Ownership Verification
            </p>
          </div>
          <Link
            to="/items"
            className="inline-flex items-center gap-1.5 text-primary hover:text-primary-hover font-semibold text-sm"
          >
            View campus board <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </section>

      {/* Three-Step Visual Explainer */}
      <section className="space-y-5">
        <div className="max-w-xl">
          <h2 className="font-headline text-2xl font-semibold text-on-surface mb-1">
            How campus recovery works
          </h2>
          <p className="text-sm text-on-surface-variant">
            Three quick steps designed to protect privacy while getting your belongings back fast.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <article className="bg-surface-container-lowest rounded-[16px] p-6 border border-outline-variant/60 shadow-card space-y-4">
            <div className="w-12 h-12 rounded-[12px] bg-primary-container text-on-primary-container flex items-center justify-center">
              <Upload className="w-6 h-6" />
            </div>
            <div>
              <h3 className="font-title text-lg font-semibold text-on-surface mb-1">1. Report</h3>
              <p className="text-sm text-on-surface-variant">
                Share a quick photo, campus location, and time. Private details stay hidden from
                public view.
              </p>
            </div>
          </article>

          <article className="bg-surface-container-lowest rounded-[16px] p-6 border border-outline-variant/60 shadow-card space-y-4">
            <div className="w-12 h-12 rounded-[12px] bg-accent-container text-on-accent-container flex items-center justify-center">
              <Sparkles className="w-6 h-6" />
            </div>
            <div>
              <h3 className="font-title text-lg font-semibold text-on-surface mb-1">2. AI Match</h3>
              <p className="text-sm text-on-surface-variant">
                Our AI compares image (40%), text (25%), location (15%), time (10%), and attributes
                (10%).
              </p>
            </div>
          </article>

          <article className="bg-surface-container-lowest rounded-[16px] p-6 border border-outline-variant/60 shadow-card space-y-4">
            <div className="w-12 h-12 rounded-[12px] bg-returned-container text-on-returned-container flex items-center justify-center">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <div>
              <h3 className="font-title text-lg font-semibold text-on-surface mb-1">
                3. Verify &amp; Collect
              </h3>
              <p className="text-sm text-on-surface-variant">
                Answer 3 hidden-detail questions and receive a one-time code for pickup at the
                campus desk.
              </p>
            </div>
          </article>
        </div>
      </section>

      {/* Recent Campus Activity */}
      {recentItems.length > 0 && (
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-headline text-2xl font-semibold text-on-surface">
              Recent Campus Activity
            </h2>
            <Link to="/items" className="text-sm font-semibold text-primary hover:underline">
              See all items
            </Link>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {recentItems.map((item) => (
              <ItemCard key={item._id} item={item} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
