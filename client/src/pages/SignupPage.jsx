import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Wallet, CheckCircle2, ArrowRight } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { getErrorMessage } from '../api/client';
import PublicHeader from '../components/PublicHeader';
import Footer from '../components/Footer';

export default function SignupPage() {
  const { signup } = useAuth();
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [upiId, setUpiId] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (password.length < 6) {
      setError('Password must be at least 6 characters long.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      await signup({
        name: name.trim(),
        email: email.trim(),
        password,
        upiId: upiId.trim(),
      });
      navigate('/', { replace: true });
    } catch (err) {
      setError(getErrorMessage(err, 'Could not create account. Please try again.'));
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
          <h1 className="text-4xl font-extrabold leading-tight tracking-tight">
            Create your Group Wallet account in seconds.
          </h1>
          <p className="mt-4 text-sm leading-relaxed text-blue-100/85">
            Collaborate with colleagues, friends, or roommates with accurate split accounting and
            instant settlement plans.
          </p>

          <ul className="mt-8 space-y-3 text-sm text-blue-50">
            {[
              'Real MongoDB database storage with secure bcrypt hashing',
              'Equal, exact amount, and percentage expense splitting',
              'Greedy algorithm minimizes group settlement transfers',
              'Generate UPI payment links (with clear manual verification notice)',
              'Monthly and category-wise spending analytics with Chart.js',
            ].map((item) => (
              <li key={item} className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-400" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        <p className="text-xs text-blue-200/70">
          Smart Expense Splitter &amp; Group Wallet • Built for Clarity &amp; Trust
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

          <h2 className="text-2xl font-extrabold text-navy-900">Create account</h2>
          <p className="mt-1 text-sm text-slate-500">
            Get started with your personal &amp; group expense dashboard.
          </p>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            {error && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700">
                {error}
              </div>
            )}

            <div>
              <label className="label-text" htmlFor="signup-name">
                Full Name *
              </label>
              <input
                id="signup-name"
                type="text"
                className="input-field"
                placeholder="e.g., Priya Nair"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </div>

            <div>
              <label className="label-text" htmlFor="signup-email">
                Email Address *
              </label>
              <input
                id="signup-email"
                type="email"
                className="input-field"
                placeholder="priya@company.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>

            <div>
              <label className="label-text" htmlFor="signup-upi">
                UPI ID (optional)
              </label>
              <input
                id="signup-upi"
                type="text"
                className="input-field"
                placeholder="e.g., priya@okaxis"
                value={upiId}
                onChange={(e) => setUpiId(e.target.value)}
              />
              <p className="mt-1 text-[11px] text-slate-400">
                Used only to generate UPI links when friends owe you money.
              </p>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="label-text" htmlFor="signup-password">
                  Password *
                </label>
                <input
                  id="signup-password"
                  type="password"
                  className="input-field"
                  placeholder="Min 6 chars"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
              </div>

              <div>
                <label className="label-text" htmlFor="signup-confirm">
                  Confirm *
                </label>
                <input
                  id="signup-confirm"
                  type="password"
                  className="input-field"
                  placeholder="Repeat password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  required
                />
              </div>
            </div>

            <button type="submit" disabled={submitting} className="btn-primary w-full py-3">
              {submitting ? 'Creating account...' : 'Create Account'}
              {!submitting && <ArrowRight className="h-4 w-4" />}
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-slate-600">
            Already have an account?{' '}
            <Link to="/login" className="font-semibold text-brandBlue-600 hover:underline">
              Sign in
            </Link>
          </p>
        </div>
      </div>
      </div>
      <Footer variant="public" />
    </div>
  );
}
