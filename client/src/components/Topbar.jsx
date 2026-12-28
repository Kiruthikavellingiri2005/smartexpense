import { Menu, ShieldCheck } from 'lucide-react';
import { useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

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

export default function Topbar({ onOpenMenu }) {
  const { pathname } = useLocation();
  const { user } = useAuth();

  const meta =
    PAGE_TITLES[pathname] ||
    (pathname.startsWith('/groups/')
      ? { title: 'Group Wallet', subtitle: 'Members, expenses, balances & simplified settlements' }
      : { title: 'Smart Expense Splitter', subtitle: 'Professional group expense manager' });

  return (
    <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-blue-100 bg-white/90 px-4 backdrop-blur-md sm:px-6 lg:px-8">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onOpenMenu}
          className="rounded-xl border border-blue-100 bg-blue-50/70 p-2 text-navy-900 hover:bg-blue-100 lg:hidden"
          aria-label="Open menu"
        >
          <Menu className="h-5 w-5" />
        </button>
        <div>
          <h1 className="text-base font-bold text-navy-900 sm:text-lg">{meta.title}</h1>
          <p className="hidden text-xs text-slate-500 sm:block">{meta.subtitle}</p>
        </div>
      </div>

      <div className="flex items-center gap-3">
        {user?.upiId ? (
          <div className="hidden items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700 sm:flex">
            <ShieldCheck className="h-3.5 w-3.5" />
            <span>UPI: {user.upiId}</span>
          </div>
        ) : (
          <div className="hidden items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-xs font-medium text-amber-800 sm:flex">
            <span>Add UPI ID in Profile to receive payments</span>
          </div>
        )}
      </div>
    </header>
  );
}
