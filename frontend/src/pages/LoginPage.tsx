import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ShieldCheck, UserCheck, Database, Loader2, Phone } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../api/client';

export function LoginPage() {
  const { login, register } = useAuth();
  const navigate = useNavigate();

  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [dbStatus, setDbStatus] = useState<'checking' | 'connected' | 'offline'>('checking');
  const [dbMode, setDbMode] = useState<string>('');

  useEffect(() => {
    let active = true;
    const checkHealth = () => {
      apiRequest<{ status: string; db_mode: string }>('/api/health')
        .then((res) => {
          if (!active) return;
          setDbStatus('connected');
          setDbMode(res.db_mode);
        })
        .catch(() => {
          if (!active) return;
          setDbStatus('offline');
        });
    };

    checkHealth();
    const timer = setInterval(checkHealth, 5000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const user =
        mode === 'login'
          ? await login(email, password)
          : await register(email, password, fullName, phone);
      navigate(user.role === 'admin' ? '/admin' : '/items');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed');
    } finally {
      setLoading(false);
    }
  }

  async function quickLogin(demoEmail: string, demoPass: string) {
    setError('');
    setLoading(true);
    try {
      const user = await login(demoEmail, demoPass);
      navigate(user.role === 'admin' ? '/admin' : '/items');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Demo login failed');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="max-w-md mx-auto px-4 py-10">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 sm:p-8 space-y-5">
        <div className="text-center space-y-1">
          <div className="w-12 h-12 rounded-xl bg-blue-950 text-amber-400 flex items-center justify-center mx-auto mb-2">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <h1 className="text-2xl font-bold text-slate-900">
            {mode === 'login' ? 'Sign in to ReUnite AI' : 'Create Your Account'}
          </h1>
          <p className="text-sm text-slate-500">
            {mode === 'login'
              ? 'Sign in with your email and password.'
              : 'Register a new email and password in the database.'}
          </p>
        </div>

        {/* Live Database Connection Status */}
        <div
          className={`px-3 py-2 rounded-xl border text-xs font-medium flex items-center justify-between ${
            dbStatus === 'connected'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : dbStatus === 'checking'
                ? 'bg-slate-50 border-slate-200 text-slate-600'
                : 'bg-amber-50 border-amber-200 text-amber-900'
          }`}
        >
          <span className="inline-flex items-center gap-1.5">
            {dbStatus === 'checking' ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Database className="w-3.5 h-3.5" />
            )}
            {dbStatus === 'connected'
              ? `Database Connected (${dbMode === 'memory' ? 'MongoDB In-Memory' : 'MongoDB'})`
              : dbStatus === 'checking'
                ? 'Checking database connection...'
                : 'Backend starting / initializing MongoDB...'}
          </span>
        </div>

        {/* Prominent Sign In / Create Account Tabs */}
        <div className="grid grid-cols-2 p-1 bg-slate-100 rounded-xl">
          <button
            type="button"
            onClick={() => {
              setMode('login');
              setError('');
            }}
            className={`py-2 rounded-lg text-sm font-semibold transition-all ${
              mode === 'login'
                ? 'bg-white text-blue-950 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('register');
              setError('');
            }}
            className={`py-2 rounded-lg text-sm font-semibold transition-all ${
              mode === 'register'
                ? 'bg-white text-blue-950 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Create Account
          </button>
        </div>

        {error && (
          <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-800 text-sm">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === 'register' && (
            <>
              <div>
                <label className="block text-sm font-medium text-on-surface mb-1">Full Name</label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Alex Morgan"
                  className="w-full px-3.5 py-2.5 rounded-[10px] border border-outline-variant focus:ring-2 focus:ring-primary/20 focus:border-primary focus:outline-none text-sm"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-on-surface mb-1">
                  Phone Number <span className="text-xs text-on-surface-variant">(for call access)</span>
                </label>
                <div className="relative flex items-center">
                  <Phone className="w-4 h-4 absolute left-3.5 text-on-surface-variant pointer-events-none" />
                  <input
                    type="tel"
                    required
                    minLength={7}
                    maxLength={20}
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+1 555 123 4567"
                    className="w-full pl-10 pr-3.5 py-2.5 rounded-[10px] border border-outline-variant focus:ring-2 focus:ring-primary/20 focus:border-primary focus:outline-none text-sm"
                  />
                </div>
                <p className="text-[11px] text-on-surface-variant mt-1">
                  Used by campus security or verified finders to call you when your item is found.
                </p>
              </div>
            </>
          )}

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Email</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@campus.edu"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-blue-600 focus:outline-none text-sm"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Password</label>
            <input
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Minimum 6 characters"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-blue-600 focus:outline-none text-sm"
            />
          </div>

          <button
            type="submit"
            disabled={loading || dbStatus === 'offline'}
            className="w-full py-3 rounded-xl bg-blue-900 hover:bg-blue-800 text-white font-semibold text-sm transition-colors disabled:opacity-60"
          >
            {loading
              ? 'Please wait...'
              : mode === 'login'
                ? 'Sign In'
                : 'Create Account & Sign In'}
          </button>
        </form>

        {/* One-click Demo Logins */}
        <div className="p-3.5 rounded-xl bg-blue-50 border border-blue-200 space-y-2">
          <p className="text-xs font-bold uppercase tracking-wider text-blue-900 flex items-center gap-1.5">
            <UserCheck className="w-4 h-4" /> Quick Demo Accounts
          </p>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              disabled={dbStatus === 'offline'}
              onClick={() => quickLogin('student@campus.edu', 'student123')}
              className="px-3 py-2 rounded-lg bg-white border border-blue-200 text-xs font-semibold text-blue-900 hover:bg-blue-100 disabled:opacity-50"
            >
              Demo Student
            </button>
            <button
              type="button"
              disabled={dbStatus === 'offline'}
              onClick={() => quickLogin('admin@campus.edu', 'admin123')}
              className="px-3 py-2 rounded-lg bg-blue-900 text-xs font-semibold text-amber-300 hover:bg-blue-800 disabled:opacity-50"
            >
              Demo Admin
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
