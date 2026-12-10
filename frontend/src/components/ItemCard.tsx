import { Link } from 'react-router-dom';
import { MapPin, Clock, Lock, Package } from 'lucide-react';
import { Item } from '../types';
import { resolveImageUrl } from '../api/client';
import { StatusBadge } from './StatusBadge';

export function ItemCard({ item }: { item: Item }) {
  const imgSrc = resolveImageUrl(item.image_url);

  return (
    <Link
      to={`/items/${item._id}`}
      className="group bg-surface-container-lowest rounded-[16px] border border-outline-variant/60 overflow-hidden shadow-card hover:shadow-hero hover:border-primary/40 transition-all flex flex-col"
    >
      <div className="relative h-52 bg-surface-container-low flex items-center justify-center overflow-hidden">
        {imgSrc ? (
          <img
            src={imgSrc}
            alt={item.title}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
          />
        ) : (
          <div className="flex flex-col items-center text-on-surface-variant">
            <Package className="w-12 h-12 mb-1 opacity-60" />
            <span className="text-xs">No photo uploaded</span>
          </div>
        )}
        <div className="absolute top-3 left-3">
          <StatusBadge status={item.status} />
        </div>
        {item.is_redacted && (
          <div className="absolute bottom-3 right-3 bg-primary/90 text-accent text-[11px] font-semibold px-2.5 py-1 rounded-full inline-flex items-center gap-1 backdrop-blur-sm">
            <Lock className="w-3 h-3" /> Details Protected
          </div>
        )}
      </div>

      <div className="p-4 sm:p-5 flex-1 flex flex-col justify-between space-y-3">
        <div>
          <span className="text-[11px] font-bold uppercase tracking-wider text-found">
            {item.category.replace('_', ' ')}
          </span>
          <h3 className="text-base font-bold text-on-surface mt-0.5 line-clamp-1">{item.title}</h3>
          <p className="text-sm text-on-surface-variant mt-1 line-clamp-2">{item.description}</p>
        </div>

        <div className="pt-2.5 border-t border-outline-variant/40 space-y-1 text-xs text-on-surface-variant">
          <div className="flex items-center gap-1.5">
            <MapPin className="w-3.5 h-3.5 text-primary shrink-0" />
            <span className="truncate">{item.location_name}</span>
          </div>
          <div className="flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5 text-accent shrink-0" />
            <span>{new Date(item.occurred_at).toLocaleString()}</span>
          </div>
        </div>
      </div>
    </Link>
  );
}
