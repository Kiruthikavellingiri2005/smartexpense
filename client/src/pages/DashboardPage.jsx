import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  Wallet,
  CreditCard,
  ArrowDownLeft,
  ArrowUpRight,
  Plus,
  Users,
  Receipt,
  ArrowRight,
  IndianRupee,
} from 'lucide-react';
import api, { getErrorMessage } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { formatCurrency, formatDate } from '../utils/format';
import { CATEGORY_BADGE_CLASSES } from '../utils/constants';
import StatCard from '../components/StatCard';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';
import GroupModal from '../components/GroupModal';
import ExpenseModal from '../components/ExpenseModal';
import UpiPayModal from '../components/UpiPayModal';

export default function DashboardPage() {
  const { user } = useAuth();
  const [summary, setSummary] = useState(null);
  const [groups, setGroups] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showGroupModal, setShowGroupModal] = useState(false);
  const [showExpenseModal, setShowExpenseModal] = useState(false);
  const [selectedTxn, setSelectedTxn] = useState(null);

  const loadData = useCallback(async () => {
    setError('');
    try {
      const [dashRes, grpRes] = await Promise.all([api.get('/dashboard'), api.get('/groups')]);
      setSummary(dashRes.data);
      setGroups(grpRes.data.groups || []);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  if (loading) return <LoadingSpinner label="Calculating your wallet balances..." />;

  const stats = summary?.stats || {
    totalGroupExpenses: 0,
    totalAmountPaid: 0,
    amountOwed: 0,
    amountToReceive: 0,
    netPosition: 0,
    groupCount: 0,
    expenseCount: 0,
  };

  return (
    <div className="space-y-6">
      {/* Welcome Blue Banner */}
      <div className="bg-blue-banner relative overflow-hidden rounded-3xl p-6 text-white shadow-card sm:p-7">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-emerald-300">
              Financial Snapshot
            </p>
            <h2 className="mt-1.5 text-2xl font-extrabold tracking-tight sm:text-3xl">
              Hello, {user?.name?.split(' ')[0] || 'there'}
            </h2>
            <p className="mt-1 text-sm text-blue-100/85">
              You have <strong>{stats.groupCount}</strong> active group
              {stats.groupCount === 1 ? '' : 's'} and <strong>{stats.expenseCount}</strong> recorded
              expense{stats.expenseCount === 1 ? '' : 's'}. Net position:{' '}
              <span
                className={`font-bold ${
                  stats.netPosition >= 0 ? 'text-emerald-300' : 'text-rose-300'
                }`}
              >
                {stats.netPosition >= 0 ? '+' : ''}
                {formatCurrency(stats.netPosition)}
              </span>
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={() => setShowGroupModal(true)}
              className="inline-flex items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-4 py-2.5 text-sm font-semibold text-white backdrop-blur-sm transition hover:bg-white/20"
            >
              <Users className="h-4 w-4" />
              New Group
            </button>
            <button
              type="button"
              onClick={() => {
                if (groups.length === 0) {
                  setShowGroupModal(true);
                } else {
                  setShowExpenseModal(true);
                }
              }}
              className="btn-primary"
            >
              <Plus className="h-4 w-4" />
              Add Expense
            </button>
          </div>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      {/* 4 Core KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Total Group Expenses"
          value={formatCurrency(stats.totalGroupExpenses)}
          subtitle={`Across ${stats.groupCount} group${stats.groupCount === 1 ? '' : 's'}`}
          icon={Wallet}
          tone="navy"
        />
        <StatCard
          title="Total Amount Paid"
          value={formatCurrency(stats.totalAmountPaid)}
          subtitle="Expenses you paid upfront"
          icon={CreditCard}
          tone="blue"
        />
        <StatCard
          title="Amount To Receive"
          value={formatCurrency(stats.amountToReceive)}
          subtitle="Owed to you by members"
          icon={ArrowDownLeft}
          tone="emerald"
        />
        <StatCard
          title="Amount Owed"
          value={formatCurrency(stats.amountOwed)}
          subtitle="Your pending share to pay"
          icon={ArrowUpRight}
          tone="rose"
        />
      </div>

      {/* Main Content Grid */}
      <div className="grid gap-6 lg:grid-cols-3">
        {/* Recent Transactions */}
        <div className="card lg:col-span-2 overflow-hidden">
          <div className="flex items-center justify-between border-b border-blue-100 bg-gradient-to-r from-blue-50/70 to-white px-5 py-4">
            <div>
              <h3 className="text-base font-bold text-navy-900">Recent Transactions</h3>
              <p className="text-xs text-slate-500">Latest expenses recorded across your groups</p>
            </div>
            <Link
              to="/expenses"
              className="inline-flex items-center gap-1 text-xs font-semibold text-brandBlue-600 hover:underline"
            >
              View all <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {summary?.recentTransactions?.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[540px] text-left text-sm">
                <thead className="bg-slate-50/80 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-5 py-3">Expense</th>
                    <th className="px-4 py-3">Group</th>
                    <th className="px-4 py-3">Category</th>
                    <th className="px-4 py-3">Paid By</th>
                    <th className="px-5 py-3 text-right">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-blue-50">
                  {summary.recentTransactions.map((txn) => (
                    <tr key={txn._id} className="transition hover:bg-blue-50/40">
                      <td className="px-5 py-3.5">
                        <Link
                          to={`/groups/${txn.groupId}`}
                          className="font-semibold text-navy-900 hover:text-brandBlue-600"
                        >
                          {txn.title}
                        </Link>
                        <p className="text-xs text-slate-500">
                          {formatDate(txn.date)} • {txn.splitType} ({txn.participantCount})
                        </p>
                      </td>
                      <td className="px-4 py-3.5 text-slate-600">{txn.groupName}</td>
                      <td className="px-4 py-3.5">
                        <span
                          className={`inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                            CATEGORY_BADGE_CLASSES[txn.category] || CATEGORY_BADGE_CLASSES.Other
                          }`}
                        >
                          {txn.category}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 text-slate-600">{txn.paidBy?.memberName}</td>
                      <td className="px-5 py-3.5 text-right font-bold text-navy-900">
                        {formatCurrency(txn.amount)}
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
                title="No transactions yet"
                description="Create a group and add your first shared expense to see balances and recent activity."
                action={
                  <button
                    type="button"
                    onClick={() =>
                      groups.length === 0 ? setShowGroupModal(true) : setShowExpenseModal(true)
                    }
                    className="btn-primary"
                  >
                    <Plus className="h-4 w-4" />
                    {groups.length === 0 ? 'Create Your First Group' : 'Add First Expense'}
                  </button>
                }
              />
            </div>
          )}
        </div>

        {/* Pending Simplified Settlements */}
        <div className="card flex flex-col overflow-hidden">
          <div className="flex items-center justify-between border-b border-blue-100 bg-gradient-to-r from-blue-50/70 to-white px-5 py-4">
            <div>
              <h3 className="text-base font-bold text-navy-900">Simplified Settlements</h3>
              <p className="text-xs text-slate-500">Minimum transfers involving you</p>
            </div>
            <Link
              to="/settlements"
              className="text-xs font-semibold text-brandBlue-600 hover:underline"
            >
              See all
            </Link>
          </div>

          <div className="flex-1 p-4">
            {summary?.pendingSettlements?.length > 0 ? (
              <div className="space-y-3">
                {summary.pendingSettlements.map((txn, idx) => (
                  <div
                    key={`${txn.groupId}-${txn.from.memberId}-${txn.to.memberId}-${idx}`}
                    className="rounded-xl border border-blue-100 bg-gradient-to-br from-blue-50/40 to-white p-3.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="truncate text-xs font-semibold uppercase tracking-wide text-slate-500">
                          {txn.groupName}
                        </p>
                        <p className="mt-1 text-sm font-bold text-navy-900">
                          {txn.direction === 'pay'
                            ? `Pay ${txn.to.name}`
                            : `${txn.from.name} pays you`}
                        </p>
                      </div>
                      <span
                        className={`shrink-0 text-sm font-extrabold ${
                          txn.direction === 'pay' ? 'text-rose-600' : 'text-emerald-600'
                        }`}
                      >
                        {formatCurrency(txn.amount)}
                      </span>
                    </div>
                    <div className="mt-3 flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => setSelectedTxn(txn)}
                        className={
                          txn.direction === 'pay'
                            ? 'btn-blue w-full py-1.5 text-xs'
                            : 'btn-secondary w-full py-1.5 text-xs'
                        }
                      >
                        <IndianRupee className="h-3.5 w-3.5" />
                        {txn.direction === 'pay' ? 'UPI Pay / Settle' : 'View / Record Received'}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="flex h-full flex-col items-center justify-center rounded-xl border border-dashed border-emerald-200 bg-emerald-50/40 px-4 py-8 text-center">
                <p className="text-sm font-bold text-emerald-800">All settled up!</p>
                <p className="mt-1 text-xs text-emerald-700/80">
                  You have no pending transfers across your groups right now.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Modals */}
      <GroupModal
        isOpen={showGroupModal}
        onClose={() => setShowGroupModal(false)}
        onSaved={loadData}
      />

      <ExpenseModal
        isOpen={showExpenseModal}
        onClose={() => setShowExpenseModal(false)}
        groups={groups}
        onSaved={loadData}
      />

      <UpiPayModal
        isOpen={Boolean(selectedTxn)}
        onClose={() => setSelectedTxn(null)}
        transaction={selectedTxn}
        groupId={selectedTxn?.groupId}
        groupName={selectedTxn?.groupName}
        onSettled={loadData}
      />
    </div>
  );
}
