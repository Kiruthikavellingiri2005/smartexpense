import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Users, ArrowRight, Receipt, FolderKanban } from 'lucide-react';
import api, { getErrorMessage } from '../api/client';
import { formatCurrency } from '../utils/format';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';
import GroupModal from '../components/GroupModal';
import { ScrollReveal } from '../components/MotionPrimitives';

export default function GroupsPage() {
  const [groups, setGroups] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showModal, setShowModal] = useState(false);

  const loadGroups = useCallback(async () => {
    setError('');
    try {
      const { data } = await api.get('/groups');
      setGroups(data.groups || []);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadGroups();
  }, [loadGroups]);

  if (loading) return <LoadingSpinner label="Loading groups..." />;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-card">
        <div>
          <h2 className="text-lg font-bold text-navy-900">Your Groups</h2>
          <p className="text-sm text-slate-500">
            Create shared wallets for trips, office teams, flatmates, or events.
          </p>
        </div>
        <button type="button" onClick={() => setShowModal(true)} className="btn-primary">
          <Plus className="h-4 w-4" />
          Create Group
        </button>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      {groups.length > 0 ? (
        <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
          {groups.map((group, idx) => (
            <ScrollReveal key={group._id} delay={idx * 0.05}>
              <Link
                to={`/groups/${group._id}`}
                className="card-lift group flex h-full flex-col justify-between p-6"
              >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <span className="inline-flex rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-brandBlue-700">
                    {group.category}
                  </span>
                  <span className="flex items-center gap-1 text-xs font-medium text-slate-500">
                    <Users className="h-3.5 w-3.5" />
                    {group.memberCount} member{group.memberCount === 1 ? '' : 's'}
                  </span>
                </div>

                <h3 className="mt-3 text-lg font-bold text-navy-900 group-hover:text-brandBlue-600">
                  {group.name}
                </h3>
                <p className="mt-1 line-clamp-2 text-xs text-slate-500">
                  {group.description || 'Shared expense group'}
                </p>
              </div>

              <div className="mt-5 grid grid-cols-2 gap-3 rounded-xl border border-slate-200/80 bg-emerald-50/40 p-3">
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                    Total Spend
                  </p>
                  <p className="mt-0.5 text-sm font-extrabold text-navy-900">
                    {formatCurrency(group.totalSpent)}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                    Your Balance
                  </p>
                  <p
                    className={`mt-0.5 text-sm font-extrabold ${
                      group.myBalance > 0.01
                        ? 'text-emerald-600'
                        : group.myBalance < -0.01
                          ? 'text-rose-600'
                          : 'text-slate-600'
                    }`}
                  >
                    {group.myBalance > 0.01 ? '+' : ''}
                    {formatCurrency(group.myBalance)}
                  </p>
                </div>
              </div>

              <div className="mt-4 flex items-center justify-between text-xs font-semibold text-slate-500">
                <span className="flex items-center gap-1">
                  <Receipt className="h-3.5 w-3.5" />
                  {group.expenseCount} expense{group.expenseCount === 1 ? '' : 's'}
                </span>
                <span className="inline-flex items-center gap-1 text-emerald-700 transition group-hover:translate-x-0.5">
                  Open wallet <ArrowRight className="h-3.5 w-3.5" />
                </span>
              </div>
              </Link>
            </ScrollReveal>
          ))}
        </div>
      ) : (
        <EmptyState
          icon={FolderKanban}
          title="No groups created yet"
          description="Start by creating a group wallet. You can invite teammates by email or add members directly."
          action={
            <button type="button" onClick={() => setShowModal(true)} className="btn-primary">
              <Plus className="h-4 w-4" />
              Create First Group
            </button>
          }
        />
      )}

      <GroupModal
        isOpen={showModal}
        onClose={() => setShowModal(false)}
        onSaved={loadGroups}
      />
    </div>
  );
}
