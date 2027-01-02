import { useState, useEffect } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { Menu, X, LogOut, Wallet, ArrowRight } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { useAuth } from '../context/AuthContext';
import { getInitials } from '../utils/format';

const NAV_LINKS = [
  { to: '/home', label: 'Home' },
  { to: '/', label: 'Dashboard', end: true },
  { to: '/groups', label: 'Groups' },
  { to: '/expenses', label: 'Expenses' },
  { to: '/videos', label: 'Videos' },
  { to: '/analytics', label: 'Analytics' },
];

export default function Navbar() {
  const { user, isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const handleLogout = () => {
    setMobileOpen(false);
    logout();
    navigate('/home');
  };

  return (
    <header
      className={`sticky top-0 z-40 w-full transition-all duration-300 ${
        scrolled
          ? 'border-b border-slate-200/80 bg-white/95 shadow-sm backdrop-blur-xl'
          : 'border-b border-slate-100 bg-white/90 backdrop-blur-md'
      }`}
    >
      {/* Slim emerald accent line */}
      <div className="h-[2px] w-full bg-gradient-to-r from-ink via-emerald-500 to-forest-800" />

      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        {/* Left: Brand Logo */}
        <Link
          to={isAuthenticated ? '/' : '/home'}
          className="group flex shrink-0 items-center gap-2.5"
        >
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-ink via-forest-900 to-emerald-600 text-emerald-300 shadow-sm transition-transform duration-200 group-hover:scale-105">
            <Wallet className="h-5 w-5" />
          </div>
          <span className="font-heading text-lg font-extrabold tracking-tight text-ink">
            Smart<span className="text-emerald-600">Expense</span>
          </span>
        </Link>

        {/* Center: Desktop Menu */}
        <nav aria-label="Main navigation" className="hidden items-center gap-1 lg:flex">
          {NAV_LINKS.map((item) => {
            const target = !isAuthenticated && item.to === '/' ? '/login' : item.to;
            return (
              <NavLink
                key={item.label}
                to={target}
                end={item.end}
                className={({ isActive }) =>
                  `relative rounded-xl px-3.5 py-2 text-sm font-semibold transition-all duration-200 ${
                    isActive && (isAuthenticated || item.to === '/home')
                      ? 'bg-emerald-50 text-emerald-700'
                      : 'text-slate-600 hover:bg-slate-50 hover:text-ink'
                  }`
                }
              >
                {item.label}
              </NavLink>
            );
          })}
        </nav>

        {/* Right: Auth / Profile Controls */}
        <div className="hidden items-center gap-2.5 lg:flex">
          {isAuthenticated ? (
            <>
              <Link
                to="/profile"
                className="flex items-center gap-2 rounded-full border border-slate-200 bg-slate-50/70 py-1 pl-1 pr-3 transition-all duration-200 hover:border-emerald-300 hover:bg-emerald-50/60"
                title="View profile & UPI ID"
              >
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-forest-900 text-xs font-bold text-emerald-300">
                  {getInitials(user?.name)}
                </span>
                <span className="max-w-[120px] truncate text-xs font-semibold text-ink">
                  {user?.name?.split(' ')[0] || 'Profile'}
                </span>
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition-all duration-200 hover:scale-[1.03] hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700 active:scale-[0.98]"
              >
                <LogOut className="h-3.5 w-3.5" />
                Logout
              </button>
            </>
          ) : (
            <>
              <Link
                to="/login"
                className="rounded-xl px-4 py-2 text-sm font-semibold text-ink transition hover:bg-slate-100"
              >
                Login
              </Link>
              <Link to="/signup" className="btn-emerald py-2 text-sm">
                Get Started
                <ArrowRight className="h-4 w-4" />
              </Link>
            </>
          )}
        </div>

        {/* Mobile Menu Toggle */}
        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          className="inline-flex items-center justify-center rounded-xl border border-slate-200 bg-white p-2 text-ink transition hover:bg-emerald-50 lg:hidden"
          aria-label="Toggle navigation menu"
          aria-expanded={mobileOpen}
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {/* Mobile Dropdown Navigation */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.22 }}
            className="overflow-hidden border-t border-slate-100 bg-white lg:hidden"
          >
            <div className="space-y-1 px-4 py-4">
              {NAV_LINKS.map((item) => {
                const target = !isAuthenticated && item.to === '/' ? '/login' : item.to;
                return (
                  <NavLink
                    key={item.label}
                    to={target}
                    end={item.end}
                    onClick={() => setMobileOpen(false)}
                    className={({ isActive }) =>
                      `block rounded-xl px-4 py-2.5 text-sm font-semibold transition ${
                        isActive && (isAuthenticated || item.to === '/home')
                          ? 'bg-emerald-50 text-emerald-700'
                          : 'text-slate-700 hover:bg-slate-50'
                      }`
                    }
                  >
                    {item.label}
                  </NavLink>
                );
              })}

              <div className="my-3 border-t border-slate-100 pt-3">
                {isAuthenticated ? (
                  <div className="space-y-2">
                    <Link
                      to="/profile"
                      onClick={() => setMobileOpen(false)}
                      className="flex items-center gap-3 rounded-xl bg-slate-50 px-3 py-2.5"
                    >
                      <span className="flex h-8 w-8 items-center justify-center rounded-full bg-forest-900 text-xs font-bold text-emerald-300">
                        {getInitials(user?.name)}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-ink">{user?.name}</p>
                        <p className="truncate text-xs text-slate-500">{user?.email}</p>
                      </div>
                    </Link>
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="btn-danger w-full"
                    >
                      <LogOut className="h-4 w-4" />
                      Logout
                    </button>
                  </div>
                ) : (
                  <div className="flex gap-2">
                    <Link
                      to="/login"
                      onClick={() => setMobileOpen(false)}
                      className="btn-secondary flex-1"
                    >
                      Login
                    </Link>
                    <Link
                      to="/signup"
                      onClick={() => setMobileOpen(false)}
                      className="btn-emerald flex-1"
                    >
                      Sign Up
                    </Link>
                  </div>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
