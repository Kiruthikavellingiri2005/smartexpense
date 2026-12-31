import { useState, useEffect, useMemo } from 'react';
import Modal from './Modal';
import { EXPENSE_CATEGORIES } from '../utils/constants';
import { formatCurrency, toInputDate } from '../utils/format';
import api, { getErrorMessage } from '../api/client';
import { useToast } from './Toast';

export default function ExpenseModal({
  isOpen,
  onClose,
  groups = [],
  defaultGroupId = '',
  expense = null,
  onSaved,
}) {
  const { showToast } = useToast();
  const [groupId, setGroupId] = useState(defaultGroupId);
  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState('Food');
  const [date, setDate] = useState(toInputDate());
  const [notes, setNotes] = useState('');
  const [paidByMemberId, setPaidByMemberId] = useState('');
  const [splitType, setSplitType] = useState('equal');
  const [selectedIds, setSelectedIds] = useState([]);
  const [exactValues, setExactValues] = useState({});
  const [percentValues, setPercentValues] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const activeGroup = useMemo(
    () => groups.find((g) => g._id === groupId) || null,
    [groups, groupId]
  );

  const members = activeGroup?.members || [];

  useEffect(() => {
    if (!isOpen) return;
    setError('');

    const targetGroupId = expense?.groupId || defaultGroupId || groups[0]?._id || '';
    setGroupId(targetGroupId);
    const grp = groups.find((g) => g._id === targetGroupId);
    const grpMembers = grp?.members || [];

    if (expense) {
      setTitle(expense.title || '');
      setAmount(String(expense.amount ?? ''));
      setCategory(expense.category || 'Food');
      setDate(toInputDate(expense.date));
      setNotes(expense.notes || '');
      setPaidByMemberId(String(expense.paidBy?.memberId || grpMembers[0]?._id || ''));
      setSplitType(expense.splitType || 'equal');
      const ids = expense.splits.map((s) => String(s.memberId));
      setSelectedIds(ids);

      const exactMap = {};
      const pctMap = {};
      expense.splits.forEach((s) => {
        exactMap[String(s.memberId)] = String(s.shareAmount ?? '');
        pctMap[String(s.memberId)] = s.percentage != null ? String(s.percentage) : '';
      });
      setExactValues(exactMap);
      setPercentValues(pctMap);
    } else {
      setTitle('');
      setAmount('');
      setCategory('Food');
      setDate(toInputDate());
      setNotes('');
      setPaidByMemberId(grpMembers[0]?._id ? String(grpMembers[0]._id) : '');
      setSplitType('equal');
      setSelectedIds(grpMembers.map((m) => String(m._id)));
      setExactValues({});
      setPercentValues({});
    }
  }, [isOpen, expense, defaultGroupId, groups]);

  const handleGroupChange = (newGroupId) => {
    setGroupId(newGroupId);
    const grp = groups.find((g) => g._id === newGroupId);
    const grpMembers = grp?.members || [];
    setPaidByMemberId(grpMembers[0]?._id ? String(grpMembers[0]._id) : '');
    setSelectedIds(grpMembers.map((m) => String(m._id)));
    setExactValues({});
    setPercentValues({});
  };

  const toggleParticipant = (memberId) => {
    setSelectedIds((prev) =>
      prev.includes(memberId) ? prev.filter((id) => id !== memberId) : [...prev, memberId]
    );
  };

  const numericAmount = Number(amount) || 0;

  const splitSummary = useMemo(() => {
    if (selectedIds.length === 0) return { label: 'Select at least 1 participant', valid: false };

    if (splitType === 'equal') {
      const perPerson = numericAmount > 0 ? numericAmount / selectedIds.length : 0;
      return {
        label: `${formatCurrency(perPerson)} each (${selectedIds.length} member${selectedIds.length > 1 ? 's' : ''})`,
        valid: numericAmount > 0,
      };
    }

    if (splitType === 'exact') {
      const sum = selectedIds.reduce((acc, id) => acc + (Number(exactValues[id]) || 0), 0);
      const diff = Number((numericAmount - sum).toFixed(2));
      return {
        label:
          Math.abs(diff) <= 0.01 && numericAmount > 0
            ? `Matched: ${formatCurrency(sum)}`
            : `Entered ${formatCurrency(sum)} / ${formatCurrency(numericAmount)} (${diff >= 0 ? 'remaining' : 'over'} ${formatCurrency(Math.abs(diff))})`,
        valid: Math.abs(diff) <= 0.01 && numericAmount > 0,
      };
    }

    const pctSum = selectedIds.reduce((acc, id) => acc + (Number(percentValues[id]) || 0), 0);
    const diff = Number((100 - pctSum).toFixed(2));
    return {
      label:
        Math.abs(diff) <= 0.05
          ? `Matched: ${pctSum.toFixed(1)}%`
          : `Entered ${pctSum.toFixed(1)}% / 100% (${diff >= 0 ? 'remaining' : 'over'} ${Math.abs(diff).toFixed(1)}%)`,
      valid: Math.abs(diff) <= 0.05,
    };
  }, [selectedIds, splitType, numericAmount, exactValues, percentValues]);

  const fillEqualHelper = () => {
    if (selectedIds.length === 0) return;
    if (splitType === 'exact' && numericAmount > 0) {
      const totalPaise = Math.round(numericAmount * 100);
      const base = Math.floor(totalPaise / selectedIds.length);
      let rem = totalPaise - base * selectedIds.length;
      const next = {};
      selectedIds.forEach((id) => {
        const extra = rem > 0 ? 1 : 0;
        rem -= extra;
        next[id] = ((base + extra) / 100).toFixed(2);
      });
      setExactValues(next);
    } else if (splitType === 'percentage') {
      const base = Math.floor((10000 / selectedIds.length)) / 100;
      let rem = Number((100 - base * selectedIds.length).toFixed(2));
      const next = {};
      selectedIds.forEach((id, idx) => {
        next[id] = (idx === 0 ? base + rem : base).toFixed(2);
      });
      setPercentValues(next);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!groupId) {
      setError('Please select a group.');
      return;
    }
    if (!paidByMemberId) {
      setError('Please select who paid.');
      return;
    }
    if (selectedIds.length === 0) {
      setError('Please select at least one participant.');
      return;
    }
    if (!splitSummary.valid) {
      setError(
        splitType === 'exact'
          ? 'Exact split amounts must add up to the total expense amount.'
          : splitType === 'percentage'
            ? 'Split percentages must add up to 100%.'
            : 'Please enter a valid positive amount.'
      );
      return;
    }

    const participants = selectedIds.map((memberId) => ({
      memberId,
      ...(splitType === 'exact' ? { amount: Number(exactValues[memberId]) || 0 } : {}),
      ...(splitType === 'percentage' ? { percentage: Number(percentValues[memberId]) || 0 } : {}),
    }));

    setSubmitting(true);
    try {
      const payload = {
        groupId,
        title: title.trim(),
        amount: numericAmount,
        category,
        date,
        notes: notes.trim(),
        paidByMemberId,
        splitType,
        participants,
      };

      const res = expense
        ? await api.put(`/expenses/${expense._id}`, payload)
        : await api.post('/expenses', payload);

      showToast(expense ? 'Expense updated.' : 'Expense added successfully!');
      onSaved(res.data.expense);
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
      title={expense ? 'Edit Expense' : 'Add Expense'}
      subtitle="Split equally, by exact amount, or by percentage."
      maxWidth="max-w-2xl"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700">
            {error}
          </div>
        )}

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="label-text" htmlFor="exp-group">
              Group *
            </label>
            <select
              id="exp-group"
              className="input-field"
              value={groupId}
              onChange={(e) => handleGroupChange(e.target.value)}
              disabled={Boolean(expense)}
              required
            >
              {groups.map((g) => (
                <option key={g._id} value={g._id}>
                  {g.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="label-text" htmlFor="exp-category">
              Category
            </label>
            <select
              id="exp-category"
              className="input-field"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
            >
              {EXPENSE_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <div className="sm:col-span-2">
            <label className="label-text" htmlFor="exp-title">
              Expense Title *
            </label>
            <input
              id="exp-title"
              type="text"
              className="input-field"
              placeholder="e.g., Hotel Booking, Team Lunch"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
            />
          </div>

          <div>
            <label className="label-text" htmlFor="exp-amount">
              Amount (INR) *
            </label>
            <input
              id="exp-amount"
              type="number"
              step="0.01"
              min="0.01"
              className="input-field"
              placeholder="0.00"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              required
            />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="label-text" htmlFor="exp-payer">
              Paid By *
            </label>
            <select
              id="exp-payer"
              className="input-field"
              value={paidByMemberId}
              onChange={(e) => setPaidByMemberId(e.target.value)}
              required
            >
              {members.map((m) => (
                <option key={m._id} value={m._id}>
                  {m.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="label-text" htmlFor="exp-date">
              Date *
            </label>
            <input
              id="exp-date"
              type="date"
              className="input-field"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              required
            />
          </div>
        </div>

        {/* Split Mode Selector */}
        <div className="rounded-2xl border border-slate-200/80 bg-emerald-50/40 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="label-text mb-0">Split Method</span>
            <div className="inline-flex rounded-xl border border-emerald-200 bg-white p-1">
              {[
                { key: 'equal', label: 'Equal' },
                { key: 'exact', label: 'Exact (₹)' },
                { key: 'percentage', label: 'Percent (%)' },
              ].map((opt) => (
                <button
                  key={opt.key}
                  type="button"
                  onClick={() => setSplitType(opt.key)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                    splitType === opt.key
                      ? 'bg-navy-900 text-white shadow-sm'
                      : 'text-slate-600 hover:bg-emerald-50'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
            <span
              className={`text-xs font-semibold ${
                splitSummary.valid ? 'text-emerald-700' : 'text-amber-700'
              }`}
            >
              {splitSummary.label}
            </span>
            {splitType !== 'equal' && selectedIds.length > 0 && (
              <button
                type="button"
                onClick={fillEqualHelper}
                className="text-xs font-semibold text-brandBlue-600 hover:underline"
              >
                Auto-fill evenly
              </button>
            )}
          </div>

          <div className="mt-3 space-y-2">
            {members.map((m) => {
              const id = String(m._id);
              const checked = selectedIds.includes(id);
              return (
                <div
                  key={id}
                  className={`flex items-center justify-between gap-3 rounded-xl border px-3 py-2.5 transition ${
                    checked ? 'border-emerald-200 bg-white' : 'border-transparent bg-white/50 opacity-70'
                  }`}
                >
                  <label className="flex cursor-pointer items-center gap-2.5 text-sm font-medium text-navy-900">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleParticipant(id)}
                      className="h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
                    />
                    <span>{m.name}</span>
                  </label>

                  {checked && splitType === 'equal' && (
                    <span className="text-xs font-semibold text-slate-600">
                      {formatCurrency(
                        selectedIds.length > 0 && numericAmount > 0
                          ? numericAmount / selectedIds.length
                          : 0
                      )}
                    </span>
                  )}

                  {checked && splitType === 'exact' && (
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs font-medium text-slate-400">₹</span>
                      <input
                        type="number"
                        step="0.01"
                        min="0"
                        className="w-28 rounded-lg border border-slate-200 px-2.5 py-1.5 text-right text-sm focus:border-brandBlue-500 focus:outline-none focus:ring-2 focus:ring-brandBlue-500/20"
                        placeholder="0.00"
                        value={exactValues[id] ?? ''}
                        onChange={(e) =>
                          setExactValues((prev) => ({ ...prev, [id]: e.target.value }))
                        }
                      />
                    </div>
                  )}

                  {checked && splitType === 'percentage' && (
                    <div className="flex items-center gap-1.5">
                      <input
                        type="number"
                        step="0.01"
                        min="0"
                        max="100"
                        className="w-24 rounded-lg border border-slate-200 px-2.5 py-1.5 text-right text-sm focus:border-brandBlue-500 focus:outline-none focus:ring-2 focus:ring-brandBlue-500/20"
                        placeholder="0"
                        value={percentValues[id] ?? ''}
                        onChange={(e) =>
                          setPercentValues((prev) => ({ ...prev, [id]: e.target.value }))
                        }
                      />
                      <span className="text-xs font-medium text-slate-400">%</span>
                      {numericAmount > 0 && (
                        <span className="w-20 text-right text-xs text-slate-500">
                          {formatCurrency(((Number(percentValues[id]) || 0) * numericAmount) / 100)}
                        </span>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        <div>
          <label className="label-text" htmlFor="exp-notes">
            Notes (optional)
          </label>
          <input
            id="exp-notes"
            type="text"
            className="input-field"
            placeholder="Receipt ref, vendor, or context..."
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
          />
        </div>

        <div className="flex items-center justify-end gap-3 pt-2">
          <button type="button" onClick={onClose} className="btn-secondary">
            Cancel
          </button>
          <button type="submit" disabled={submitting} className="btn-primary">
            {submitting ? 'Saving...' : expense ? 'Update Expense' : 'Add Expense'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
