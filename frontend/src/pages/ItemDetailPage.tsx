import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { MapPin, Clock, Sparkles, Lock, Package, ArrowLeft } from 'lucide-react';
import { Item } from '../types';
import { apiRequest, resolveImageUrl } from '../api/client';
import { StatusBadge } from '../components/StatusBadge';
import { RecoveryTimeline } from '../components/RecoveryTimeline';

export function ItemDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [item, setItem] = useState<Item | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!id) return;
    apiRequest<{ item: Item }>(`/api/items/${id}`)
      .then((res) => setItem(res.item))
      .catch((err) => setError(err instanceof Error ? err.message : 'Item not found'))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) {
    return <div className="max-w-4xl mx-auto px-4 py-12 text-slate-500">Loading item...</div>;
  }

  if (error || !item) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-12 text-rose-700">
        {error || 'Item not found'}
      </div>
    );
  }

  const imgSrc = resolveImageUrl(item.image_url);
  const timelineStep = item.status === 'returned' ? 5 : 1;

  return (
    <div className="max-w-4xl mx-auto px-4 py-8 space-y-6">
      <Link
        to="/items"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-blue-900 hover:underline"
      >
        <ArrowLeft className="w-4 h-4" /> Back to Items
      </Link>

      <RecoveryTimeline currentStep={timelineStep} />

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden grid md:grid-cols-2">
        <div className="bg-slate-100 min-h-[280px] flex items-center justify-center">
          {imgSrc ? (
            <img src={imgSrc} alt={item.title} className="w-full h-full object-cover max-h-96" />
          ) : (
            <div className="text-slate-400 flex flex-col items-center">
              <Package className="w-16 h-16 mb-2" />
              <span className="text-xs">No photo available</span>
            </div>
          )}
        </div>

        <div className="p-6 space-y-4 flex flex-col justify-between">
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <StatusBadge status={item.status} />
              <span className="text-xs font-bold uppercase tracking-wider text-amber-700">
                {item.category.replace('_', ' ')}
              </span>
            </div>

            <h1 className="text-2xl font-bold text-slate-900">{item.title}</h1>
            <p className="text-sm text-slate-700 leading-relaxed">{item.description}</p>

            {item.is_redacted && (
              <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs flex items-start gap-2">
                <Lock className="w-4 h-4 shrink-0 mt-0.5" />
                <span>
                  Sensitive brand and visible-mark details are hidden until ownership is verified
                  through the Verification Agent.
                </span>
              </div>
            )}

            <div className="pt-2 space-y-1.5 text-sm text-slate-600">
              <div className="flex items-center gap-2">
                <MapPin className="w-4 h-4 text-blue-800" />
                <span>{item.location_name}</span>
              </div>
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-amber-600" />
                <span>{new Date(item.occurred_at).toLocaleString()}</span>
              </div>
            </div>

            <div className="pt-2 border-t border-slate-100">
              <p className="text-xs font-semibold uppercase text-slate-500 mb-2">
                AI-Extracted Attributes
              </p>
              <div className="flex flex-wrap gap-1.5">
                {Object.entries(item.attributes).map(([k, v]) => (
                  <span
                    key={k}
                    className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 text-xs font-medium"
                  >
                    {k.replace('_', ' ')}: <strong>{v}</strong>
                  </span>
                ))}
              </div>
            </div>
          </div>

          <div className="pt-4">
            <Link
              to={`/matches/${item._id}`}
              className="w-full py-3 rounded-xl bg-blue-900 hover:bg-blue-800 text-white font-bold text-sm inline-flex items-center justify-center gap-2 transition-colors"
            >
              <Sparkles className="w-4 h-4 text-amber-300" /> View AI Matches
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
