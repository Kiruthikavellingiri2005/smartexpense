import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Search, Pencil, Trash2, Receipt } from 'lucide-react';
import api, { getErrorMessage } from '../api/client';
import { formatCurrency, formatDate } from '../utils/format';
import { EXPENSE_CATEGORIES, CATEGORY_BADGE_CLASSES } from '../utils/constants';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';
import ExpenseModal from '../components/ExpenseModal';
import GroupModal from '../components/GroupModal';
import { useToast } from '../components/Toast';

export default function ExpensesPage() {
  const { showToast } = useToast();
  const [expenses, setExpenses] = useState([]);
  const [groups, setGroups] = useState([]);
  const [groupFilter, setGroupFilter] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [showExpenseModal, setShowExpenseModal] = useState(false);
  const [showGroupModal, setShowGroupModal] = useState(false);
  const [editingExpense, setEditingExpense] = useState(null);

  const loadData = useCallback(async () => {
    try {
      const [grpRes, expRes] = await Promise.all([
        api.get('/groups'),
        api.get('/expenses', {
          params: {
            groupId: groupFilter,
            category: categoryFilter,
            search: search.trim() || undefined,
          },
        }),
      ]);
      setGroups(grpRes.data.groups || []);
      setExpenses(expRes.data.expenses || []);
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    } finally {
      setLoading(false);
    }
  }, [groupFilter, categoryFilter, search, showToast]);

  useEffect(() => {
    const timer = setTimeout(loadData, 200);
    return () => clearTimeout(timer);
  }, [loadData]);

  const handleDelete = async (exp) => {
    if (!window.confirm(`Delete "${exp.title}" (${formatCurrency(exp.amount)})?`)) return;
    try {
      await api.delete(`/expenses/${exp._id}`);
      showToast('Expense deleted.');
      loadData();
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    }
  };

  const totalShown = expenses.reduce((acc, e) => acc + Number(e.amount || 0), 0);

  return (
    <div className="space-y-6">
      {/* Header & Filters */}
      <div className="card p-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-bold text-navy-900">All Expenses</h2>
            <p className="text-sm text-slate-500">
              Showing {expenses.length} transaction{expenses.length === 1 ? '' : 's'} totaling{' '}
              <strong className="text-navy-900">{formatCurrency(totalShown)}</strong>
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              if (groups.length === 0) {
                setShowGroupModal(true);
              } else {
                setEditingExpense(null);
                setShowExpenseModal(true);
              }
            }}
            className="btn-primary"
          >
            <Plus className="h-4 w-4" />
            Add Expense
          </button>
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              className="input-field pl-9"
              placeholder="Search expense title..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <select
            className="input-field"
            value={groupFilter}
            onChange={(e) => setGroupFilter(e.target.value)}
          >
            <option value="all">All Groups</option>
            {groups.map((g) => (
              <option key={g._id} value={g._id}>
                {g.name}
              </option>
            ))}
          </select>

          <select
            className="input-field"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
          >
            <option value="all">All Categories</option>
            {EXPENSE_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Table */}
      {loading ? (
        <LoadingSpinner label="Loading expenses..." />
      ) : expenses.length > 0 ? (
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-left text-sm">
              <thead className="bg-emerald-50/70 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-5 py-3.5">Expense</th>
                  <th className="px-4 py-3.5">Group</th>
                  <th className="px-4 py-3.5">Category</th>
                  <th className="px-4 py-3.5">Paid By</th>
                  <th className="px-4 py-3.5">Split</th>
                  <th className="px-4 py-3.5 text-right">Amount</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {expenses.map((exp) => (
                  <tr key={exp._id} className="transition hover:bg-emerald-50/35">
                    <td className="px-5 py-3.5">
                      <p className="font-semibold text-navy-900">{exp.title}</p>
                      <p className="text-xs text-slate-500">{formatDate(exp.date)}</p>
                    </td>
                    <td className="px-4 py-3.5">
                      <Link
                        to={`/groups/${exp.groupId}`}
                        className="font-medium text-brandBlue-600 hover:underline"
                      >
                        {exp.groupName}
                      </Link>
                    </td>
                    <td className="px-4 py-3.5">
                      <span
                        className={`inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                          CATEGORY_BADGE_CLASSES[exp.category] || CATEGORY_BADGE_CLASSES.Other
                        }`}
                      >
                        {exp.category}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-slate-700">{exp.paidBy.memberName}</td>
                    <td className="px-4 py-3.5">
                      <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-semibold uppercase text-slate-600">
                        {exp.splitType} ({exp.splits.length})
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-right font-extrabold text-navy-900">
                      {formatCurrency(exp.amount)}
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <div className="inline-flex gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingExpense(exp);
                            setShowExpenseModal(true);
                          }}
                          className="rounded-lg border border-emerald-200 p-1.5 text-brandBlue-700 hover:bg-emerald-50"
                          title="Edit"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(exp)}
                          className="rounded-lg border border-rose-200 p-1.5 text-rose-600 hover:bg-rose-50"
                          title="Delete"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <EmptyState
          icon={Receipt}
          title="No matching expenses"
          description="Try changing your filters or add a new expense to get started."
          action={
            <button
              type="button"
              onClick={() =>
                groups.length === 0 ? setShowGroupModal(true) : setShowExpenseModal(true)
              }
              className="btn-primary"
            >
              <Plus className="h-4 w-4" />
              {groups.length === 0 ? 'Create Group First' : 'Add Expense'}
            </button>
          }
        />
      )}

      <GroupModal
        isOpen={showGroupModal}
        onClose={() => setShowGroupModal(false)}
        onSaved={loadData}
      />

      <ExpenseModal
        isOpen={showExpenseModal}
        onClose={() => {
          setShowExpenseModal(false);
          setEditingExpense(null);
        }}
        groups={groups}
        defaultGroupId={groupFilter !== 'all' ? groupFilter : undefined}
        expense={editingExpense}
        onSaved={loadData}
      />
    </div>
  );
}
