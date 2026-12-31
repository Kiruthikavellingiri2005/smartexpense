import { useState } from 'react';
import { ShieldCheck, Save, AlertTriangle } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import api, { getErrorMessage } from '../api/client';
import { getInitials } from '../utils/format';
import { useToast } from '../components/Toast';

export default function ProfilePage() {
  const { user, updateUser } = useAuth();
  const { showToast } = useToast();
  const [name, setName] = useState(user?.name || '');
  const [upiId, setUpiId] = useState(user?.upiId || '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      const { data } = await api.put('/auth/profile', {
        name: name.trim(),
        upiId: upiId.trim(),
      });
      updateUser(data.user);
      showToast('Profile and UPI ID updated successfully!');
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div className="bg-emerald-hero flex items-center gap-4 rounded-3xl p-6 text-white shadow-card">
        <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-emerald-400 text-xl font-extrabold text-navy-950 shadow-lg">
          {getInitials(user?.name)}
        </div>
        <div>
          <h2 className="text-xl font-extrabold">{user?.name}</h2>
          <p className="text-sm text-emerald-100">{user?.email}</p>
          <p className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-emerald-300">
            <ShieldCheck className="h-3.5 w-3.5" />
            {user?.upiId ? `UPI ID configured: ${user.upiId}` : 'No UPI ID configured yet'}
          </p>
        </div>
      </div>

      <div className="card p-6">
        <h3 className="text-base font-bold text-navy-900">Account &amp; Payment Settings</h3>
        <p className="mt-0.5 text-xs text-slate-500">
          Your UPI ID is automatically synced across your groups so others can generate UPI payment
          links when settling with you.
        </p>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          {error && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700">
              {error}
            </div>
          )}

          <div>
            <label className="label-text" htmlFor="prof-name">
              Full Name
            </label>
            <input
              id="prof-name"
              type="text"
              className="input-field"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
          </div>

          <div>
            <label className="label-text" htmlFor="prof-email">
              Email Address (read-only)
            </label>
            <input
              id="prof-email"
              type="email"
              className="input-field bg-slate-50 text-slate-500"
              value={user?.email || ''}
              disabled
            />
          </div>

          <div>
            <label className="label-text" htmlFor="prof-upi">
              Your UPI ID
            </label>
            <input
              id="prof-upi"
              type="text"
              className="input-field"
              placeholder="e.g., yourname@okaxis or 9876543210@ybl"
              value={upiId}
              onChange={(e) => setUpiId(e.target.value)}
            />
          </div>

          <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-900">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
            <p>
              UPI payment verification is not implemented in this MVP. Sharing your UPI ID only
              generates a standard <code>upi://pay</code> link for convenience.
            </p>
          </div>

          <div className="flex justify-end pt-2">
            <button type="submit" disabled={saving} className="btn-primary">
              <Save className="h-4 w-4" />
              {saving ? 'Saving...' : 'Save Profile'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
