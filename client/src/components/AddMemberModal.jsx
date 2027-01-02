import { useState, useEffect } from 'react';
import Modal from './Modal';
import api, { getErrorMessage } from '../api/client';
import { useToast } from './Toast';

export default function AddMemberModal({ isOpen, onClose, groupId, onAdded }) {
  const { showToast } = useToast();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [upiId, setUpiId] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (isOpen) {
      setName('');
      setEmail('');
      setUpiId('');
      setError('');
    }
  }, [isOpen]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!groupId) {
      setError('Missing group ID. Please reload the group page and try again.');
      return;
    }

    if (!name.trim() && !email.trim()) {
      setError('Enter a member name or the email of a registered user.');
      return;
    }

    setSubmitting(true);
    try {
      const payload = {};
      if (name.trim()) payload.name = name.trim();
      if (email.trim()) payload.email = email.trim();
      if (upiId.trim()) payload.upiId = upiId.trim();

      const { data } = await api.post(`/groups/${groupId}/members`, payload);
      showToast(data.message || 'Member added!');
      onAdded(data.member);
      onClose();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Add Group Member"
      subtitle="Add a registered user by email, or add a member by name & UPI ID."
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700">
            {error}
          </div>
        )}

        <div>
          <label className="label-text" htmlFor="member-name">
            Member Name
          </label>
          <input
            id="member-name"
            type="text"
            className="input-field"
            placeholder="e.g., Rohan Mehta"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </div>

        <div>
          <label className="label-text" htmlFor="member-email">
            Email (optional — auto-links registered users)
          </label>
          <input
            id="member-email"
            type="email"
            className="input-field"
            placeholder="e.g., rohan@company.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </div>

        <div>
          <label className="label-text" htmlFor="member-upi">
            UPI ID (optional — used for payment links)
          </label>
          <input
            id="member-upi"
            type="text"
            className="input-field"
            placeholder="e.g., rohan@okaxis"
            value={upiId}
            onChange={(e) => setUpiId(e.target.value)}
          />
        </div>

        <div className="rounded-xl border border-slate-200/80 bg-emerald-50/70 px-3.5 py-2.5 text-xs text-slate-600">
          Tip: If the email belongs to an existing account, their profile and UPI ID will link automatically.
          When a new user signs up later with the same email, they will gain access to this group automatically.
        </div>

        <div className="flex items-center justify-end gap-3 pt-2">
          <button type="button" onClick={onClose} className="btn-secondary">
            Cancel
          </button>
          <button type="submit" disabled={submitting} className="btn-primary">
            {submitting ? 'Adding...' : 'Add Member'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
