import { Link, useLocation } from 'react-router-dom';
import { Wallet, LogIn, UserPlus } from 'lucide-react';

export default function PublicHeader() {
  const { pathname } = useLocation();
  const isLogin = pathname === '/login';

  return (
    <header className="sticky top-0 z-20 border-b border-blue-100 bg-white/95 backdrop-blur-md">
      <div className="h-0.5 w-full bg-gradient-to-r from-navy-900 via-brandBlue-600 to-emerald-500" />
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link to="/login" className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-navy-900 to-brandBlue-700 text-emerald-400 shadow-sm">
            <Wallet className="h-5 w-5" />
          </div>
          <div>
            <p className="text-sm font-extrabold leading-tight text-navy-900 sm:text-base">
              Smart Expense Splitter
            </p>
            <p className="text-[11px] font-medium text-slate-500">&amp; Group Wallet</p>
          </div>
        </Link>

        <nav aria-label="Authentication navigation" className="flex items-center gap-2 sm:gap-3">
          <Link
            to="/login"
            className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition sm:text-sm ${
              isLogin
                ? 'bg-navy-900 text-white shadow-sm'
                : 'border border-blue-200 bg-white text-navy-900 hover:bg-blue-50'
            }`}
          >
            <LogIn className="h-4 w-4" />
            <span>Sign In</span>
          </Link>
          <Link
            to="/signup"
            className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition sm:text-sm ${
              !isLogin
                ? 'bg-emerald-600 text-white shadow-sm hover:bg-emerald-700'
                : 'border border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
            }`}
          >
            <UserPlus className="h-4 w-4" />
            <span>Sign Up</span>
          </Link>
        </nav>
      </div>
    </header>
  );
}
