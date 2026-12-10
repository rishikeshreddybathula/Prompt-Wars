import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  ShieldCheck,
  Home,
  Search,
  SearchX,
  HeartHandshake,
  LayoutDashboard,
  LogOut,
  Menu,
  X,
  GraduationCap,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export function AppShell({ children }: { children: React.ReactNode }) {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');

  const isActive = (path: string) => location.pathname === path;

  const sideLinkClass = (path: string) =>
    `flex items-center gap-3 px-3.5 py-2.5 rounded-[10px] text-sm font-semibold transition-colors ${
      isActive(path)
        ? 'bg-primary text-on-primary shadow-sm'
        : 'text-on-surface-variant hover:bg-surface-container-low hover:text-on-surface'
    }`;

  const mobileTabClass = (path: string) =>
    `flex flex-col items-center justify-center gap-0.5 py-1.5 text-[11px] font-semibold transition-colors ${
      isActive(path) ? 'text-primary' : 'text-on-surface-variant'
    }`;

  function handleSearchSubmit(e: React.FormEvent) {
    e.preventDefault();
    const q = searchTerm.trim();
    navigate(q ? `/items?q=${encodeURIComponent(q)}` : '/items');
  }

  return (
    <div className="min-h-screen flex bg-surface text-on-surface">
      {/* Desktop Left Sidebar */}
      <aside className="hidden lg:flex lg:flex-col w-64 shrink-0 bg-surface-container-lowest border-r border-outline-variant/60 sticky top-0 h-screen">
        <div className="px-5 h-16 flex items-center gap-2.5 border-b border-outline-variant/50">
          <Link to="/" className="flex items-center gap-2.5">
            <span className="w-9 h-9 rounded-[10px] bg-primary text-accent flex items-center justify-center shadow-sm">
              <ShieldCheck className="w-5 h-5" />
            </span>
            <span className="font-headline font-bold text-lg text-on-surface tracking-tight">
              ReUnite AI
            </span>
          </Link>
        </div>

        <nav className="flex-1 p-4 space-y-1.5 overflow-y-auto">
          <Link to="/" className={sideLinkClass('/')}>
            <Home className="w-4 h-4" /> Home
          </Link>
          <Link to="/items" className={sideLinkClass('/items')}>
            <Search className="w-4 h-4" /> Browse Items
          </Link>
          <Link to="/report/lost" className={sideLinkClass('/report/lost')}>
            <SearchX className="w-4 h-4" /> Report Lost
          </Link>
          <Link to="/report/found" className={sideLinkClass('/report/found')}>
            <HeartHandshake className="w-4 h-4" /> Report Found
          </Link>

          <div className="pt-4 mt-4 border-t border-outline-variant/50">
            <Link to="/admin" className={sideLinkClass('/admin')}>
              <LayoutDashboard className="w-4 h-4" /> Admin Desk
            </Link>
          </div>
        </nav>

        <div className="p-4 border-t border-outline-variant/50">
          <div className="rounded-xl bg-surface-container-low p-3.5">
            <p className="text-xs font-semibold text-on-surface mb-1">Central Help Desk</p>
            <p className="text-xs text-on-surface-variant leading-relaxed">
              Student Union, Room 104 · Open 8 AM – 8 PM
            </p>
          </div>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex-1 flex flex-col min-w-0 pb-16 lg:pb-0">
        {/* Sticky Top Header */}
        <header className="sticky top-0 z-30 bg-surface-container-lowest/95 backdrop-blur-sm border-b border-outline-variant/60 px-4 lg:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5 min-w-0">
            <Link
              to="/"
              className="lg:hidden w-8 h-8 rounded-[10px] bg-primary flex items-center justify-center text-accent shrink-0"
            >
              <ShieldCheck className="w-4 h-4" />
            </Link>
            <div className="flex items-center gap-1.5 min-w-0">
              <GraduationCap className="w-5 h-5 text-primary shrink-0" />
              <span className="font-title font-semibold text-sm sm:text-base text-on-surface truncate">
                Campus Lost &amp; Found
              </span>
            </div>
          </div>

          <form onSubmit={handleSearchSubmit} className="hidden sm:flex flex-1 max-w-md">
            <div className="relative flex items-center w-full">
              <Search className="w-4 h-4 absolute left-3.5 text-on-surface-variant pointer-events-none" />
              <input
                type="search"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search items, locations, or categories..."
                className="w-full pl-10 pr-4 py-2 rounded-[10px] bg-surface-container-low border border-outline-variant/80 text-sm text-on-surface placeholder:text-on-surface-variant focus:bg-surface-container-lowest focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none transition-colors"
              />
            </div>
          </form>

          <div className="flex items-center gap-2.5 shrink-0">
            {user ? (
              <div className="flex items-center gap-2.5">
                <div className="hidden md:block text-right leading-tight">
                  <p className="text-xs font-semibold text-on-surface">{user.full_name}</p>
                  <p className="text-[11px] font-semibold text-found uppercase">{user.role}</p>
                </div>
                <button
                  onClick={logout}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-[10px] bg-surface-container-low hover:bg-surface-container text-on-surface text-xs font-semibold border border-outline-variant/60 transition-colors"
                  title="Sign out"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Sign Out</span>
                </button>
              </div>
            ) : (
              <Link
                to="/login"
                className="px-4 py-2 rounded-[10px] bg-primary hover:bg-primary-hover text-on-primary text-sm font-semibold transition-colors shadow-sm"
              >
                Sign In
              </Link>
            )}

            <button
              onClick={() => setMobileOpen(!mobileOpen)}
              className="lg:hidden p-2 rounded-[10px] bg-surface-container-low text-on-surface border border-outline-variant/60"
              aria-label="Toggle menu"
            >
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </header>

        {/* Mobile Drawer */}
        {mobileOpen && (
          <div className="lg:hidden bg-surface-container-lowest border-b border-outline-variant px-4 py-3 space-y-1">
            <Link to="/" onClick={() => setMobileOpen(false)} className={sideLinkClass('/')}>
              <Home className="w-4 h-4" /> Home
            </Link>
            <Link
              to="/items"
              onClick={() => setMobileOpen(false)}
              className={sideLinkClass('/items')}
            >
              <Search className="w-4 h-4" /> Browse Items
            </Link>
            <Link
              to="/report/lost"
              onClick={() => setMobileOpen(false)}
              className={sideLinkClass('/report/lost')}
            >
              <SearchX className="w-4 h-4" /> Report Lost
            </Link>
            <Link
              to="/report/found"
              onClick={() => setMobileOpen(false)}
              className={sideLinkClass('/report/found')}
            >
              <HeartHandshake className="w-4 h-4" /> Report Found
            </Link>
            <Link
              to="/admin"
              onClick={() => setMobileOpen(false)}
              className={sideLinkClass('/admin')}
            >
              <LayoutDashboard className="w-4 h-4" /> Admin Desk
            </Link>
          </div>
        )}

        <main className="flex-1 w-full">{children}</main>
      </div>

      {/* Mobile Bottom Navigation Bar */}
      <nav className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-surface-container-lowest/95 backdrop-blur-md border-t border-outline-variant/60 grid grid-cols-5 h-16 px-1">
        <Link to="/" className={mobileTabClass('/')}>
          <Home className="w-5 h-5" />
          <span>Home</span>
        </Link>
        <Link to="/items" className={mobileTabClass('/items')}>
          <Search className="w-5 h-5" />
          <span>Browse</span>
        </Link>
        <Link to="/report/lost" className={mobileTabClass('/report/lost')}>
          <SearchX className="w-5 h-5" />
          <span>Lost</span>
        </Link>
        <Link to="/report/found" className={mobileTabClass('/report/found')}>
          <HeartHandshake className="w-5 h-5" />
          <span>Found</span>
        </Link>
        <Link to="/admin" className={mobileTabClass('/admin')}>
          <LayoutDashboard className="w-5 h-5" />
          <span>Admin</span>
        </Link>
      </nav>
    </div>
  );
}
