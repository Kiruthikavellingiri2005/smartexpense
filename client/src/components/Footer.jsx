import { Link } from 'react-router-dom';
import { Wallet, ShieldAlert } from 'lucide-react';

const FOOTER_LINKS = [
  { to: '/', label: 'Dashboard' },
  { to: '/groups', label: 'Groups' },
  { to: '/expenses', label: 'Expenses' },
  { to: '/settlements', label: 'Settlements' },
  { to: '/analytics', label: 'Analytics' },
  { to: '/profile', label: 'Profile' },
];

export default function Footer({ variant = 'app' }) {
  const year = new Date().getFullYear();

  return (
    <footer className="mt-auto border-t border-blue-100 bg-gradient-to-r from-white via-blue-50/40 to-white">
      <div className="mx-auto flex w-full max-w-7xl flex-col gap-4 px-4 py-5 sm:px-6 lg:px-8">
        <div className="flex flex-col items-start justify-between gap-4 md:flex-row md:items-center">
          {/* Brand */}
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-navy-900 text-emerald-400 shadow-sm">
              <Wallet className="h-4 w-4" />
            </div>
            <div>
              <p className="text-sm font-bold text-navy-900">
                Smart Expense Splitter &amp; Group Wallet
              </p>
              <p className="text-[11px] text-slate-500">
                &copy; {year} Smart Expense Splitter. All rights reserved.
              </p>
            </div>
          </div>

          {/* Quick Links */}
          {variant === 'app' ? (
            <nav
              aria-label="Footer navigation"
              className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-medium text-slate-600"
            >
              {FOOTER_LINKS.map((item) => (
                <Link
                  key={item.to}
                  to={item.to}
                  className="transition hover:text-brandBlue-600"
                >
                  {item.label}
                </Link>
              ))}
            </nav>
          ) : (
            <nav
              aria-label="Footer navigation"
              className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-medium text-slate-600"
            >
              <Link to="/login" className="transition hover:text-brandBlue-600">
                Sign In
              </Link>
              <Link to="/signup" className="transition hover:text-brandBlue-600">
                Create Account
              </Link>
            </nav>
          )}
        </div>

        <div className="flex flex-col items-start justify-between gap-2 border-t border-blue-100/80 pt-3 text-[11px] text-slate-500 sm:flex-row sm:items-center">
          <p className="inline-flex items-center gap-1.5">
            <ShieldAlert className="h-3.5 w-3.5 shrink-0 text-amber-600" />
            <span>
              UPI links are provided for convenience only; automatic payment verification is not
              implemented.
            </span>
          </p>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-blue-100 bg-white px-2.5 py-0.5 font-semibold text-navy-900">
            React &bull; Node.js &bull; MongoDB
          </span>
        </div>
      </div>
    </footer>
  );
}
