import { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  ArrowLeft,
  Plus,
  UserPlus,
  Pencil,
  Trash2,
  AlertTriangle,
  IndianRupee,
  Receipt,
  Users,
  ArrowLeftRight,
  CheckCircle2,
} from 'lucide-react';
import api, { getErrorMessage } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { formatCurrency, formatDate, getInitials } from '../utils/format';
import { CATEGORY_BADGE_CLASSES } from '../utils/constants';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';
import GroupModal from '../components/GroupModal';
import AddMemberModal from '../components/AddMemberModal';
import ExpenseModal from '../components/ExpenseModal';
import UpiPayModal from '../components/UpiPayModal';
import { useToast } from '../components/Toast';

export default function GroupDetailPage() {
  const { groupId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { showToast } = useToast();

  const [details, setDetails] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState('expenses');

  const [showEditGroup, setShowEditGroup] = useState(false);
  const [showAddMember, setShowAddMember] = useState(false);
  const [showExpenseModal, setShowExpenseModal] = useState(false);
  const [editingExpense, setEditingExpense] = useState(null);
  const [selectedTxn, setSelectedTxn] = useState(null);

  const loadGroup = useCallback(async () => {
    setError('');
    try {
      const { data } = await api.get(`/groups/${groupId}`);
      setDetails(data);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [groupId]);

  useEffect(() => {
    loadGroup();
  }, [loadGroup]);

  const handleDeleteExpense = async (expense) => {
    if (!window.confirm(`Delete expense "${expense.title}" (${formatCurrency(expense.amount)})?`)) {
      return;
    }
    try {
      await api.delete(`/expenses/${expense._id}`);
      showToast('Expense deleted.');
      loadGroup();
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    }
  };

  const handleDeleteGroup = async () => {
    if (
      !window.confirm(
        `Delete group "${details.group.name}" and ALL its expenses? This cannot be undone.`
      )
    ) {
      return;
    }
    try {
      await api.delete(`/groups/${groupId}`);
      showToast('Group deleted.');
      navigate('/groups', { replace: true });
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    }
  };

  const handleRemoveMember = async (member) => {
    if (!window.confirm(`Remove ${member.name} from this group?`)) return;
    try {
      await api.delete(`/groups/${groupId}/members/${member._id}`);
      showToast('Member removed.');
      loadGroup();
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    }
  };

  const handleUpdateMemberUpi = async (member) => {
    const newUpi = window.prompt(`Enter UPI ID for ${member.name} (leave blank to clear):`, member.upiId || '');
    if (newUpi === null) return;
    try {
      await api.put(`/groups/${groupId}/members/${member._id}`, { upiId: newUpi.trim() });
      showToast('Member UPI ID updated.');
      loadGroup();
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    }
  };

  const handleDeleteSettlement = async (settlement) => {
    if (!window.confirm('Remove this recorded settlement entry?')) return;
    try {
      await api.delete(`/settlements/${settlement._id}`);
      showToast('Settlement entry removed.');
      loadGroup();
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    }
  };

  if (loading) return <LoadingSpinner label="Loading group wallet..." />;

  if (error || !details) {
    return (
      <div className="space-y-4">
        <Link to="/groups" className="btn-secondary inline-flex">
          <ArrowLeft className="h-4 w-4" />
          Back to Groups
        </Link>
        <div className="rounded-2xl border border-rose-200 bg-rose-50 p-6 text-sm text-rose-700">
          {error || 'Group not found.'}
        </div>
      </div>
    );
  }

  const { group, summary, balances, simplifiedSettlements, expenses, settlements } = details;
  const isCreator = group.createdBy === user?.id;

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-emerald-hero rounded-3xl p-6 text-white shadow-card">
        <Link
          to="/groups"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-200 hover:text-white"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to all groups
        </Link>

        <div className="mt-3 flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
          <div>
            <span className="inline-flex rounded-full border border-emerald-400/30 bg-emerald-500/20 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-300">
              {group.category}
            </span>
            <h2 className="mt-2 text-2xl font-extrabold tracking-tight sm:text-3xl">
              {group.name}
            </h2>
            {group.description && (
              <p className="mt-1 max-w-2xl text-sm text-emerald-100/85">{group.description}</p>
            )}
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setShowAddMember(true)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/25 bg-white/10 px-3.5 py-2 text-xs font-semibold text-white hover:bg-white/20"
            >
              <UserPlus className="h-4 w-4" />
              Add Member
            </button>
            <button
              type="button"
              onClick={() => {
                setEditingExpense(null);
                setShowExpenseModal(true);
              }}
              className="btn-primary py-2 text-xs"
            >
              <Plus className="h-4 w-4" />
              Add Expense
            </button>
            <button
              type="button"
              onClick={() => setShowEditGroup(true)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/25 bg-white/10 px-3 py-2 text-xs font-semibold text-white hover:bg-white/20"
              title="Edit group"
            >
              <Pencil className="h-3.5 w-3.5" />
            </button>
            {isCreator && (
              <button
                type="button"
                onClick={handleDeleteGroup}
                className="inline-flex items-center gap-1.5 rounded-xl border border-rose-300/40 bg-rose-500/20 px-3 py-2 text-xs font-semibold text-rose-100 hover:bg-rose-500/35"
                title="Delete group"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Summary Strip */}
        <div className="mt-6 grid gap-3 sm:grid-cols-3">
          <div className="rounded-2xl border border-white/15 bg-white/10 p-3.5 backdrop-blur-sm">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-emerald-200">
              Total Group Spend
            </p>
            <p className="mt-1 text-xl font-extrabold">{formatCurrency(summary.totalSpent)}</p>
          </div>
          <div className="rounded-2xl border border-white/15 bg-white/10 p-3.5 backdrop-blur-sm">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-emerald-200">
              Your Net Balance
            </p>
            <p
              className={`mt-1 text-xl font-extrabold ${
                summary.myBalance > 0.01
                  ? 'text-emerald-300'
                  : summary.myBalance < -0.01
                    ? 'text-rose-300'
                    : 'text-white'
              }`}
            >
              {summary.myBalance > 0.01 ? '+' : ''}
              {formatCurrency(summary.myBalance)}
            </p>
          </div>
          <div className="rounded-2xl border border-white/15 bg-white/10 p-3.5 backdrop-blur-sm">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-emerald-200">
              Simplified Transfers Needed
            </p>
            <p className="mt-1 text-xl font-extrabold">
              {simplifiedSettlements.length} transaction
              {simplifiedSettlements.length === 1 ? '' : 's'}
            </p>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-slate-200/80 pb-3">
        {[
          { key: 'expenses', label: `Expenses (${expenses.length})`, icon: Receipt },
          {
            key: 'settlements',
            label: `Settlements & Balances (${simplifiedSettlements.length})`,
            icon: ArrowLeftRight,
          },
          { key: 'members', label: `Members (${group.members.length})`, icon: Users },
        ].map(({ key, label, icon: Icon }) => (
          <button
            key={key}
            type="button"
            onClick={() => setActiveTab(key)}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition ${
              activeTab === key
                ? 'bg-navy-900 text-white shadow-sm'
                : 'border border-slate-200/80 bg-white text-slate-600 hover:bg-emerald-50'
            }`}
          >
            <Icon className="h-4 w-4" />
            {label}
          </button>
        ))}
      </div>

      {/* Expenses Tab */}
      {activeTab === 'expenses' && (
        <div className="card overflow-hidden">
          {expenses.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[700px] text-left text-sm">
                <thead className="bg-emerald-50/70 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-5 py-3.5">Title &amp; Date</th>
                    <th className="px-4 py-3.5">Category</th>
                    <th className="px-4 py-3.5">Paid By</th>
                    <th className="px-4 py-3.5">Split Details</th>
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
                        <span
                          className={`inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                            CATEGORY_BADGE_CLASSES[exp.category] || CATEGORY_BADGE_CLASSES.Other
                          }`}
                        >
                          {exp.category}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 font-medium text-slate-700">
                        {exp.paidBy.memberName}
                      </td>
                      <td className="px-4 py-3.5">
                        <span className="inline-flex rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-semibold uppercase text-slate-600">
                          {exp.splitType}
                        </span>
                        <p className="mt-1 text-xs text-slate-500">
                          {exp.splits
                            .map(
                              (s) =>
                                `${s.memberName.split(' ')[0]}: ${formatCurrency(s.shareAmount)}`
                            )
                            .join(', ')}
                        </p>
                      </td>
                      <td className="px-4 py-3.5 text-right font-extrabold text-navy-900">
                        {formatCurrency(exp.amount)}
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingExpense(exp);
                              setShowExpenseModal(true);
                            }}
                            className="rounded-lg border border-emerald-200 p-1.5 text-brandBlue-700 hover:bg-emerald-50"
                            title="Edit expense"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteExpense(exp)}
                            className="rounded-lg border border-rose-200 p-1.5 text-rose-600 hover:bg-rose-50"
                            title="Delete expense"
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
          ) : (
            <div className="p-6">
              <EmptyState
                icon={Receipt}
                title="No expenses in this group yet"
                description="Add an expense to automatically calculate member net balances and simplified settlements."
                action={
                  <button
                    type="button"
                    onClick={() => {
                      setEditingExpense(null);
                      setShowExpenseModal(true);
                    }}
                    className="btn-primary"
                  >
                    <Plus className="h-4 w-4" />
                    Add First Expense
                  </button>
                }
              />
            </div>
          )}
        </div>
      )}

      {/* Settlements & Balances Tab */}
      {activeTab === 'settlements' && (
        <div className="space-y-6">
          <div className="flex items-start gap-2.5 rounded-2xl border border-amber-300 bg-amber-50 px-4 py-3 text-xs text-amber-900">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
            <p>
              <strong>Important:</strong> Automatic UPI payment verification is not implemented.
              Generated UPI links only open your UPI app with prefilled details; confirm transactions
              manually before marking them settled.
            </p>
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            {/* Simplified Plan */}
            <div className="card p-5">
              <h3 className="text-base font-bold text-navy-900">
                Greedy Simplified Settlement Plan
              </h3>
              <p className="mt-0.5 text-xs text-slate-500">
                Minimum number of transactions needed to settle everyone to zero.
              </p>

              <div className="mt-4 space-y-3">
                {simplifiedSettlements.length > 0 ? (
                  simplifiedSettlements.map((txn, idx) => (
                    <div
                      key={`${txn.from.memberId}-${txn.to.memberId}-${idx}`}
                      className="flex flex-col justify-between gap-3 rounded-xl border border-slate-200/80 bg-gradient-to-r from-blue-50/60 to-white p-4 sm:flex-row sm:items-center"
                    >
                      <div>
                        <p className="text-sm font-bold text-navy-900">
                          {txn.from.name} <span className="text-brandBlue-600">→</span> {txn.to.name}
                        </p>
                        <p className="mt-0.5 text-xs text-slate-500">
                          {txn.to.upiId ? `Payee UPI: ${txn.to.upiId}` : 'No UPI ID saved for payee'}
                        </p>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="text-base font-extrabold text-emerald-700">
                          {formatCurrency(txn.amount)}
                        </span>
                        <button
                          type="button"
                          onClick={() => setSelectedTxn(txn)}
                          className="btn-blue px-3 py-1.5 text-xs"
                        >
                          <IndianRupee className="h-3.5 w-3.5" />
                          UPI / Settle
                        </button>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm font-semibold text-emerald-800">
                    <CheckCircle2 className="h-5 w-5" />
                    All member balances are completely settled!
                  </div>
                )}
              </div>
            </div>

            {/* Individual Net Balances */}
            <div className="card p-5">
              <h3 className="text-base font-bold text-navy-900">Individual Net Balances</h3>
              <p className="mt-0.5 text-xs text-slate-500">
                Positive (+) means to receive; negative (-) means owed.
              </p>

              <div className="mt-4 divide-y divide-slate-100">
                {balances.map((b) => (
                  <div key={b.memberId} className="flex items-center justify-between gap-3 py-3">
                    <div className="flex items-center gap-3">
                      <div className="flex h-9 w-9 items-center justify-center rounded-full bg-navy-900 text-xs font-bold text-white">
                        {getInitials(b.name)}
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-navy-900">{b.name}</p>
                        <p className="text-[11px] text-slate-500">
                          Paid {formatCurrency(b.totalPaid)} • Share {formatCurrency(b.totalShare)}
                        </p>
                      </div>
                    </div>
                    <span
                      className={`text-sm font-extrabold ${
                        b.netBalance > 0.01
                          ? 'text-emerald-600'
                          : b.netBalance < -0.01
                            ? 'text-rose-600'
                            : 'text-slate-500'
                      }`}
                    >
                      {b.netBalance > 0.01 ? '+' : ''}
                      {formatCurrency(b.netBalance)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Recorded Manual Settlements History */}
          {settlements.length > 0 && (
            <div className="card overflow-hidden">
              <div className="border-b border-slate-200/80 bg-emerald-50/60 px-5 py-3.5">
                <h3 className="text-sm font-bold text-navy-900">
                  Recorded Settlement History (Manually Confirmed / Unverified)
                </h3>
              </div>
              <div className="divide-y divide-slate-100">
                {settlements.map((s) => (
                  <div
                    key={s._id}
                    className="flex flex-wrap items-center justify-between gap-3 px-5 py-3 text-sm"
                  >
                    <div>
                      <p className="font-semibold text-navy-900">
                        {s.fromMember.memberName} → {s.toMember.memberName}
                      </p>
                      <p className="text-xs text-slate-500">
                        {formatDate(s.settledAt)} • {s.method.replace('_', ' ')} • Unverified
                        {s.note ? ` • ${s.note}` : ''}
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="font-bold text-emerald-700">{formatCurrency(s.amount)}</span>
                      <button
                        type="button"
                        onClick={() => handleDeleteSettlement(s)}
                        className="rounded-lg p-1.5 text-rose-500 hover:bg-rose-50"
                        title="Undo settlement record"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Members Tab */}
      {activeTab === 'members' && (
        <div className="card overflow-hidden">
          <div className="flex items-center justify-between border-b border-slate-200/80 bg-emerald-50/60 px-5 py-4">
            <div>
              <h3 className="text-base font-bold text-navy-900">Group Members</h3>
              <p className="text-xs text-slate-500">Add UPI IDs so members can receive settlement links.</p>
            </div>
            <button type="button" onClick={() => setShowAddMember(true)} className="btn-primary py-2 text-xs">
              <UserPlus className="h-4 w-4" />
              Add Member
            </button>
          </div>
          <div className="divide-y divide-slate-100">
            {group.members.map((m) => (
              <div key={m._id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-navy-900 to-brandBlue-700 text-xs font-bold text-white">
                    {getInitials(m.name)}
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-bold text-navy-900">{m.name}</p>
                      {m.role === 'admin' && (
                        <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-semibold text-brandBlue-700">
                          Admin
                        </span>
                      )}
                      {m.userId && (
                        <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
                          Registered
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-500">
                      {m.email || 'No email'} • UPI: {m.upiId || 'Not added'}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleUpdateMemberUpi(m)}
                    className="btn-secondary px-3 py-1.5 text-xs"
                  >
                    Edit UPI
                  </button>
                  {m.role !== 'admin' && (
                    <button
                      type="button"
                      onClick={() => handleRemoveMember(m)}
                      className="btn-danger px-2.5 py-1.5 text-xs"
                      title="Remove member"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Modals */}
      <GroupModal
        isOpen={showEditGroup}
        onClose={() => setShowEditGroup(false)}
        group={group}
        onSaved={loadGroup}
      />

      <AddMemberModal
        isOpen={showAddMember}
        onClose={() => setShowAddMember(false)}
        groupId={groupId}
        onAdded={loadGroup}
      />

      <ExpenseModal
        isOpen={showExpenseModal}
        onClose={() => {
          setShowExpenseModal(false);
          setEditingExpense(null);
        }}
        groups={[group]}
        defaultGroupId={groupId}
        expense={editingExpense}
        onSaved={loadGroup}
      />

      <UpiPayModal
        isOpen={Boolean(selectedTxn)}
        onClose={() => setSelectedTxn(null)}
        transaction={selectedTxn}
        groupId={groupId}
        groupName={group.name}
        onSettled={loadGroup}
      />
    </div>
  );
}
