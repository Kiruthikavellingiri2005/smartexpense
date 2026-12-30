import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Menu, ShieldCheck, LogOut, Wallet, AlertCircle } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { getInitials } from '../utils/format';

const PAGE_TITLES = {
  '/': { title: 'Dashboard', subtitle: 'Overview of your group wallet & balances' },
  '/groups': { title: 'Groups', subtitle: 'Manage shared wallets and group members' },
  '/expenses': { title: 'Expenses', subtitle: 'Track, filter, edit and split transactions' },
  '/settlements': {
    title: 'Settlements & UPI',
    subtitle: 'Greedy debt simplification & UPI payment links',
  },
  '/analytics': { title: 'Analytics', subtitle: 'Monthly trends & category spending charts' },
  '/profile': { title: 'Profile & UPI ID', subtitle: 'Manage account details for receiving payments' },
};

const QUICK_LINKS = [
  { to: '/groups', label: 'Groups' },
  { to: '/expenses', label: 'Expenses' },
  { to: '/analytics', label: 'Analytics' },
];

export default function Topbar({ onOpenMenu }) {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useAuth();

  const meta =
    PAGE_TITLES[pathname] ||
    (pathname.startsWith('/groups/')
      ? { title: 'Group Wallet', subtitle: 'Members, expenses, balances & simplified settlements' }
      : { title: 'Smart Expense Splitter', subtitle: 'Professional group expense manager' });

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <header className="sticky top-0 z-20 border-b border-blue-100 bg-white/95 shadow-sm backdrop-blur-md">
      {/* Subtle fintech brand accent bar */}
      <div className="h-0.5 w-full bg-gradient-to-r from-navy-900 via-brandBlue-600 to-emerald-500" />

      <div className="flex h-16 items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        {/* Left: Mobile Menu + Page Title */}
        <div className="flex min-w-0 items-center gap-3">
          <button
            type="button"
            onClick={onOpenMenu}
            className="rounded-xl border border-blue-100 bg-blue-50/70 p-2 text-navy-900 transition hover:bg-blue-100 lg:hidden"
            aria-label="Open menu"
          >
            <Menu className="h-5 w-5" />
          </button>

          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-navy-900 text-emerald-400 lg:hidden">
            <Wallet className="h-4 w-4" />
          </div>

          <div className="min-w-0">
            <h1 className="truncate text-base font-bold text-navy-900 sm:text-lg">{meta.title}</h1>
            <p className="hidden truncate text-xs text-slate-500 sm:block">{meta.subtitle}</p>
          </div>
        </div>

        {/* Right: Quick Nav + UPI Status + Profile + Logout */}
        <div className="flex shrink-0 items-center gap-2 sm:gap-3">
          <nav aria-label="Quick links" className="hidden items-center gap-1 xl:flex">
            {QUICK_LINKS.map((item) => {
              const active = pathname === item.to || pathname.startsWith(`${item.to}/`);
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold transition ${
                    active
                      ? 'bg-blue-100/80 text-brandBlue-700'
                      : 'text-slate-600 hover:bg-blue-50 hover:text-navy-900'
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          {user?.upiId ? (
            <Link
              to="/profile"
              className="hidden items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700 transition hover:bg-emerald-100 md:flex"
              title="Manage your UPI ID"
            >
              <ShieldCheck className="h-3.5 w-3.5" />
              <span>UPI: {user.upiId}</span>
            </Link>
          ) : (
            <Link
              to="/profile"
              className="hidden items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-xs font-medium text-amber-800 transition hover:bg-amber-100 md:flex"
            >
              <AlertCircle className="h-3.5 w-3.5" />
              <span>Add UPI ID</span>
            </Link>
          )}

          <Link
            to="/profile"
            className="flex items-center gap-2 rounded-full border border-blue-100 bg-blue-50/60 py-1 pl-1 pr-2.5 transition hover:border-blue-200 hover:bg-blue-50"
            title="View Profile"
          >
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-navy-900 text-[11px] font-bold text-white">
              {getInitials(user?.name)}
            </span>
            <span className="hidden max-w-[110px] truncate text-xs font-semibold text-navy-900 sm:inline">
              {user?.name?.split(' ')[0] || 'Account'}
            </span>
          </Link>

          <button
            type="button"
            onClick={handleLogout}
            className="hidden items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-600 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700 sm:inline-flex"
            title="Sign Out"
            aria-label="Sign Out"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span className="hidden md:inline">Logout</span>
          </button>
        </div>
      </div>
    </header>
  );
}
