import { useState, useEffect } from 'react';
import Modal from './Modal';
import { GROUP_CATEGORIES } from '../utils/constants';
import api, { getErrorMessage } from '../api/client';
import { useToast } from './Toast';

export default function GroupModal({ isOpen, onClose, onSaved, group = null }) {
  const { showToast } = useToast();
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('Friends');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (isOpen) {
      setName(group?.name || '');
      setDescription(group?.description || '');
      setCategory(group?.category || 'Friends');
      setError('');
    }
  }, [isOpen, group]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (name.trim().length < 2) {
      setError('Group name must be at least 2 characters.');
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        name: name.trim(),
        description: description.trim(),
        category,
      };
      const res = group
        ? await api.put(`/groups/${group._id}`, payload)
        : await api.post('/groups', payload);

      showToast(group ? 'Group updated.' : 'Group created successfully!');
      onSaved(res.data.group);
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
      title={group ? 'Edit Group' : 'Create New Group'}
      subtitle="Shared wallet for trips, flatmates, office lunches, or events."
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700">
            {error}
          </div>
        )}

        <div>
          <label className="label-text" htmlFor="group-name">
            Group Name *
          </label>
          <input
            id="group-name"
            type="text"
            className="input-field"
            placeholder="e.g., Goa Team Trip, Flat 402 Expenses"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />
        </div>

        <div>
          <label className="label-text" htmlFor="group-category">
            Category
          </label>
          <select
            id="group-category"
            className="input-field"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
          >
            {GROUP_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="label-text" htmlFor="group-desc">
            Description (optional)
          </label>
          <textarea
            id="group-desc"
            rows={3}
            className="input-field resize-none"
            placeholder="Short note about what expenses belong in this group..."
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
        </div>

        <div className="flex items-center justify-end gap-3 pt-2">
          <button type="button" onClick={onClose} className="btn-secondary">
            Cancel
          </button>
          <button type="submit" disabled={submitting} className="btn-primary">
            {submitting ? 'Saving...' : group ? 'Save Changes' : 'Create Group'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
