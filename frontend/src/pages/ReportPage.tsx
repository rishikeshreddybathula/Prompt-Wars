import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Upload, MapPin, Loader2, Sparkles } from 'lucide-react';
import { apiRequest } from '../api/client';
import { useAuth } from '../context/AuthContext';

interface Props {
  type: 'lost' | 'found';
}

const CATEGORIES = ['bags', 'electronics', 'id_cards', 'wallets', 'books', 'keys', 'accessories', 'other'];

const CAMPUS_PRESETS = [
  { name: 'Main Science Library', lat: 37.4275, lng: -122.1697 },
  { name: 'Student Union', lat: 37.4265, lng: -122.1705 },
  { name: 'Engineering Quad', lat: 37.4282, lng: -122.1712 },
  { name: 'Campus Dining Hall', lat: 37.4258, lng: -122.1688 },
];

export function ReportPage({ type }: Props) {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('bags');
  const [locationName, setLocationName] = useState('Main Science Library');
  const [latitude, setLatitude] = useState('37.4275');
  const [longitude, setLongitude] = useState('-122.1697');
  const [occurredAt, setOccurredAt] = useState(new Date().toISOString().slice(0, 16));
  const [distinguishing, setDistinguishing] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  if (!user) {
    return (
      <div className="max-w-lg mx-auto px-4 py-12 text-center space-y-4">
        <div className="bg-white p-8 rounded-2xl border border-slate-200 shadow-sm space-y-4">
          <h1 className="text-xl font-bold text-slate-900">Sign in required to submit a report</h1>
          <p className="text-sm text-slate-600">
            We link reports to your campus account so the Notification Agent can alert you when an AI
            match is found.
          </p>
          <Link
            to="/login"
            className="inline-block px-6 py-3 rounded-xl bg-blue-900 text-white font-semibold text-sm hover:bg-blue-800"
          >
            Go to Sign In
          </Link>
        </div>
      </div>
    );
  }

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const selected = e.target.files?.[0] || null;
    setFile(selected);
    if (selected) {
      setPreviewUrl(URL.createObjectURL(selected));
    } else {
      setPreviewUrl('');
    }
  }

  function applyPreset(preset: { name: string; lat: number; lng: number }) {
    setLocationName(preset.name);
    setLatitude(String(preset.lat));
    setLongitude(String(preset.lng));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const formData = new FormData();
      formData.append('title', title);
      formData.append('description', description);
      formData.append('category', category);
      formData.append('location_name', locationName);
      formData.append('latitude', latitude);
      formData.append('longitude', longitude);
      formData.append('occurred_at', new Date(occurredAt).toISOString());
      if (distinguishing.trim()) {
        formData.append('distinguishing_details', distinguishing.trim());
      }
      if (file) {
        formData.append('image', file);
      }

      const res = await apiRequest<{ item: { _id: string } }>(`/api/items/${type}`, {
        method: 'POST',
        body: formData,
      });

      navigate(`/matches/${res.item._id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to submit report');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="max-w-2xl mx-auto px-4 lg:px-8 py-8">
      <div className="bg-surface-container-lowest rounded-[16px] border border-outline-variant/60 shadow-card p-6 sm:p-8 space-y-6">
        <div className="border-b border-outline-variant/40 pb-4">
          <span
            className={`inline-block px-3 py-1 rounded-full text-xs font-bold uppercase mb-2 ${
              type === 'lost'
                ? 'bg-lost-container text-on-lost-container'
                : 'bg-found-container text-on-found-container'
            }`}
          >
            {type === 'lost' ? 'Lost Item Report' : 'Found Item Report'}
          </span>
          <h1 className="text-2xl font-bold text-on-surface">
            {type === 'lost' ? 'Report a Lost Item' : 'Report a Found Item'}
          </h1>
          <p className="text-sm text-on-surface-variant mt-1">
            Our Intake &amp; Matching Agents will extract attributes and search for matches right away.
          </p>
        </div>

        {error && (
          <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-800 text-sm">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Image Upload */}
          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-1.5">
              Item Photo (JPEG/PNG/WEBP, max 5MB)
            </label>
            <label className="flex flex-col items-center justify-center border-2 border-dashed border-slate-300 rounded-2xl p-5 cursor-pointer hover:border-blue-500 hover:bg-blue-50/40 transition-colors">
              {previewUrl ? (
                <img src={previewUrl} alt="Preview" className="h-44 object-contain rounded-xl" />
              ) : (
                <div className="text-center space-y-1 text-slate-500">
                  <Upload className="w-8 h-8 mx-auto text-blue-800" />
                  <p className="text-sm font-medium">Tap to upload a photo</p>
                  <p className="text-xs">Used for 40% visual embedding match</p>
                </div>
              )}
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif,image/svg+xml"
                onChange={handleFileChange}
                className="hidden"
              />
            </label>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1">Title</label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Black North Face Backpack"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-blue-600 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1">Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white focus:ring-2 focus:ring-blue-600 focus:outline-none"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c.replace('_', ' ').toUpperCase()}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-1">Description</label>
            <textarea
              required
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe colour, brand, material, and condition..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-blue-600 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-1">
              Optional Distinguishing Details{' '}
              <span className="text-xs font-normal text-amber-700">
                (Protected for ownership verification)
              </span>
            </label>
            <input
              type="text"
              value={distinguishing}
              onChange={(e) => setDistinguishing(e.target.value)}
              placeholder="e.g. Red luggage tag with initials A.M., sticker inside pocket"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-blue-600 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-1">
              Campus Location Presets
            </label>
            <div className="flex flex-wrap gap-2 mb-2">
              {CAMPUS_PRESETS.map((p) => (
                <button
                  key={p.name}
                  type="button"
                  onClick={() => applyPreset(p)}
                  className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-blue-100 text-xs font-medium text-slate-700 inline-flex items-center gap-1"
                >
                  <MapPin className="w-3 h-3 text-blue-800" /> {p.name}
                </button>
              ))}
            </div>
            <input
              type="text"
              required
              value={locationName}
              onChange={(e) => setLocationName(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-blue-600 focus:outline-none"
            />
          </div>

          <div className="grid sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1">Latitude</label>
              <input
                type="number"
                step="any"
                required
                value={latitude}
                onChange={(e) => setLatitude(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1">Longitude</label>
              <input
                type="number"
                step="any"
                required
                value={longitude}
                onChange={(e) => setLongitude(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1">Date &amp; Time</label>
              <input
                type="datetime-local"
                required
                value={occurredAt}
                onChange={(e) => setOccurredAt(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className={`w-full py-3.5 rounded-[10px] font-bold text-sm inline-flex items-center justify-center gap-2 transition-colors shadow-sm disabled:opacity-60 ${
              type === 'lost'
                ? 'bg-primary hover:bg-primary-hover text-on-primary'
                : 'bg-accent hover:bg-accent-hover text-on-accent'
            }`}
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" /> Running Intake &amp; Matching Agents...
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4" /> Submit Report &amp; Find AI Matches
              </>
            )}
          </button>
        </form>
      </div>
    </div>
  );
}
