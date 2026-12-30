import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Wallet, ShieldCheck, Split, BarChart3, ArrowRight } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { getErrorMessage } from '../api/client';
import PublicHeader from '../components/PublicHeader';
import Footer from '../components/Footer';

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await login(email.trim(), password);
      navigate('/', { replace: true });
    } catch (err) {
      setError(getErrorMessage(err, 'Unable to log in. Check your credentials.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-app-surface">
      <PublicHeader />
      <div className="flex flex-1">
        {/* Left Hero Panel */}
        <div className="bg-navy-hero relative hidden flex-1 flex-col justify-between overflow-hidden p-12 text-white lg:flex">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-400 to-emerald-600 shadow-lg">
              <Wallet className="h-6 w-6 text-navy-950" />
            </div>
            <div>
              <p className="text-lg font-extrabold tracking-tight">Smart Expense Splitter</p>
              <p className="text-xs font-medium text-blue-200">&amp; Group Wallet</p>
            </div>
          </div>

          <div className="max-w-lg">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/30 bg-emerald-500/15 px-3 py-1 text-xs font-semibold text-emerald-300">
              Professional Group Finance Platform
            </span>
            <h1 className="mt-5 text-4xl font-extrabold leading-tight tracking-tight">
              Split shared bills with clarity, fairness, and fewer transfers.
            </h1>
            <p className="mt-4 text-sm leading-relaxed text-blue-100/85">
              Track group expenses across trips, teams, and households. Our greedy debt simplification
              algorithm minimizes settlement payments and generates ready-to-use UPI payment links.
            </p>

            <div className="mt-8 grid gap-4 sm:grid-cols-3">
              {[
                { icon: Split, title: 'Smart Splits', text: 'Equal, exact, and percentage splits' },
                { icon: ShieldCheck, title: 'Secure Auth', text: 'Hashed passwords & JWT sessions' },
                { icon: BarChart3, title: 'Live Analytics', text: 'Monthly & category charts' },
              ].map(({ icon: Icon, title, text }) => (
                <div
                  key={title}
                  className="rounded-2xl border border-white/15 bg-white/10 p-4 backdrop-blur-sm"
                >
                  <Icon className="h-5 w-5 text-emerald-300" />
                  <p className="mt-2.5 text-sm font-bold">{title}</p>
                  <p className="mt-1 text-xs text-blue-100/75">{text}</p>
                </div>
              ))}
            </div>
          </div>

          <p className="text-xs text-blue-200/70">
            Smart Expense Splitter &amp; Group Wallet • MERN Full-Stack MVP
          </p>
        </div>

        {/* Right Form Panel */}
        <div className="flex flex-1 items-center justify-center p-6 sm:p-10">
          <div className="w-full max-w-md rounded-3xl border border-blue-100 bg-white p-8 shadow-card">
            <div className="mb-6 flex items-center gap-3 lg:hidden">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-navy-900 text-emerald-400">
                <Wallet className="h-5 w-5" />
              </div>
              <div>
                <p className="text-base font-extrabold text-navy-900">Smart Expense Splitter</p>
                <p className="text-xs text-slate-500">&amp; Group Wallet</p>
              </div>
            </div>

            <h2 className="text-2xl font-extrabold text-navy-900">Welcome back</h2>
            <p className="mt-1 text-sm text-slate-500">
              Sign in to access your groups, balances, and analytics.
            </p>

            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              {error && (
                <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700">
                  {error}
                </div>
              )}

              <div>
                <label className="label-text" htmlFor="login-email">
                  Email Address
                </label>
                <input
                  id="login-email"
                  type="email"
                  className="input-field"
                  placeholder="you@company.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  autoComplete="email"
                />
              </div>

              <div>
                <label className="label-text" htmlFor="login-password">
                  Password
                </label>
                <input
                  id="login-password"
                  type="password"
                  className="input-field"
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  autoComplete="current-password"
                />
              </div>

              <button type="submit" disabled={submitting} className="btn-navy w-full py-3">
                {submitting ? 'Signing in...' : 'Sign In'}
                {!submitting && <ArrowRight className="h-4 w-4" />}
              </button>
            </form>

            <p className="mt-6 text-center text-sm text-slate-600">
              Don&apos;t have an account?{' '}
              <Link to="/signup" className="font-semibold text-brandBlue-600 hover:underline">
                Create account
              </Link>
            </p>
          </div>
        </div>
      </div>
      <Footer variant="public" />
    </div>
  );
}
