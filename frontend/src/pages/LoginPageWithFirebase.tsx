import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ShieldCheck, UserCheck, Database, Loader2, Phone, Cloud } from 'lucide-react';
import { useFirebaseAuth } from '../context/FirebaseAuthContext';
import { apiRequest } from '../api/client';

export function LoginPageWithFirebase() {
  const { 
    login, 
    register, 
    loginWithFirebase, 
    registerWithFirebase,
    authMode,
    switchAuthMode
  } = useFirebaseAuth();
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
      let user;
      
      if (authMode === 'firebase') {
        // Use Firebase Authentication
        user = mode === 'login'
          ? await loginWithFirebase(email, password)
          : await registerWithFirebase(email, password, fullName, phone);
      } else {
        // Use JWT Authentication (original)
        user = mode === 'login'
          ? await login(email, password)
          : await register(email, password, fullName, phone);
      }
      
      navigate(user.role === 'admin' ? '/admin' : '/items');
    } catch (err: any) {
      console.error('Auth error:', err);
      setError(err.message || 'Authentication failed');
    } finally {
      setLoading(false);
    }
  }

  async function quickLogin(demoEmail: string, demoPass: string) {
    setError('');
    setLoading(true);
    try {
      const user = authMode === 'firebase' 
        ? await loginWithFirebase(demoEmail, demoPass)
        : await login(demoEmail, demoPass);
      navigate(user.role === 'admin' ? '/admin' : '/items');
    } catch (err: any) {
      setError(err.message || 'Demo login failed');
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
              ? `Sign in with your email and password${authMode === 'firebase' ? ' via Firebase' : ''}.`
              : `Register a new account${authMode === 'firebase' ? ' with Firebase Auth' : ''}.`}
          </p>
        </div>

        {/* Authentication Mode Selector */}
        <div className="p-3 rounded-xl bg-gradient-to-r from-blue-50 to-purple-50 border border-blue-200">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold text-slate-700">Authentication Mode</span>
            <button
              type="button"
              onClick={() => switchAuthMode(authMode === 'firebase' ? 'jwt' : 'firebase')}
              className="text-xs font-medium text-blue-600 hover:text-blue-700 underline"
            >
              Switch to {authMode === 'firebase' ? 'JWT' : 'Firebase'}
            </button>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div
              className={`px-3 py-2 rounded-lg border flex items-center gap-2 ${
                authMode === 'jwt'
                  ? 'bg-white border-blue-500 shadow-sm'
                  : 'bg-white/50 border-slate-200'
              }`}
            >
              <Database className="w-4 h-4 text-slate-600" />
              <div>
                <div className="text-xs font-semibold text-slate-900">JWT Auth</div>
                <div className="text-[10px] text-slate-500">Database</div>
              </div>
            </div>
            <div
              className={`px-3 py-2 rounded-lg border flex items-center gap-2 ${
                authMode === 'firebase'
                  ? 'bg-white border-purple-500 shadow-sm'
                  : 'bg-white/50 border-slate-200'
              }`}
            >
              <Cloud className="w-4 h-4 text-orange-500" />
              <div>
                <div className="text-xs font-semibold text-slate-900">Firebase</div>
                <div className="text-[10px] text-slate-500">Google Cloud</div>
              </div>
            </div>
          </div>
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
              ? `Database Connected (${dbMode === 'memory' ? 'MongoDB In-Memory' : 'MongoDB Atlas'})`
              : dbStatus === 'checking'
                ? 'Checking database connection...'
                : 'Backend starting / initializing MongoDB...'}
          </span>
        </div>

        {/* Sign In / Create Account Tabs */}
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
                <label className="block text-sm font-medium text-slate-700 mb-1">Full Name</label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Alex Morgan"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-blue-600 focus:outline-none text-sm"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Phone Number <span className="text-xs text-slate-500">(for contact)</span>
                </label>
                <div className="relative flex items-center">
                  <Phone className="w-4 h-4 absolute left-3.5 text-slate-400 pointer-events-none" />
                  <input
                    type="tel"
                    required
                    minLength={7}
                    maxLength={20}
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+1 555 123 4567"
                    className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-blue-600 focus:outline-none text-sm"
                  />
                </div>
                <p className="text-[11px] text-slate-500 mt-1">
                  Used for item recovery coordination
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
              placeholder="you@example.com"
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
            className={`w-full py-3 rounded-xl font-semibold text-sm transition-colors disabled:opacity-60 ${
              authMode === 'firebase'
                ? 'bg-gradient-to-r from-orange-500 to-purple-600 hover:from-orange-600 hover:to-purple-700 text-white'
                : 'bg-blue-900 hover:bg-blue-800 text-white'
            }`}
          >
            {loading ? (
              <span className="inline-flex items-center gap-2">
                <Loader2 className="w-4 h-4 animate-spin" />
                Please wait...
              </span>
            ) : (
              <>
                {mode === 'login' ? 'Sign In' : 'Create Account & Sign In'}
                {authMode === 'firebase' && ' with Firebase'}
              </>
            )}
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
              disabled={dbStatus === 'offline' || loading}
              onClick={() => quickLogin('student@campus.edu', 'student123')}
              className="px-3 py-2 rounded-lg bg-white border border-blue-200 text-xs font-semibold text-blue-900 hover:bg-blue-100 disabled:opacity-50"
            >
              Demo Student
            </button>
            <button
              type="button"
              disabled={dbStatus === 'offline' || loading}
              onClick={() => quickLogin('admin@campus.edu', 'admin123')}
              className="px-3 py-2 rounded-lg bg-blue-900 text-xs font-semibold text-amber-300 hover:bg-blue-800 disabled:opacity-50"
            >
              Demo Admin
            </button>
          </div>
          <p className="text-[10px] text-slate-500 text-center">
            Demo accounts work with {authMode === 'firebase' ? 'Firebase' : 'JWT'} mode
          </p>
        </div>

        {/* Firebase Info Badge */}
        {authMode === 'firebase' && (
          <div className="text-center">
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-gradient-to-r from-orange-100 to-purple-100 border border-orange-200">
              <Cloud className="w-3.5 h-3.5 text-orange-600" />
              <span className="text-xs font-medium text-slate-700">
                Powered by Firebase Authentication
              </span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
