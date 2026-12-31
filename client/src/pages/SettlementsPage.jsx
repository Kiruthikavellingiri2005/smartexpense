import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, CheckCircle2, IndianRupee, ArrowRight, Trash2 } from 'lucide-react';
import api, { getErrorMessage } from '../api/client';
import { formatCurrency, formatDate } from '../utils/format';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';
import UpiPayModal from '../components/UpiPayModal';
import { useToast } from '../components/Toast';

export default function SettlementsPage() {
  const { showToast } = useToast();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedItem, setSelectedItem] = useState(null);

  const loadSettlements = useCallback(async () => {
    setError('');
    try {
      const res = await api.get('/settlements');
      setData(res.data);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSettlements();
  }, [loadSettlements]);

  const handleDeleteHistory = async (record) => {
    if (!window.confirm('Remove this manual settlement record?')) return;
    try {
      await api.delete(`/settlements/${record._id}`);
      showToast('Settlement record removed.');
      loadSettlements();
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    }
  };

  if (loading) return <LoadingSpinner label="Computing greedy simplified settlements..." />;

  const plans = data?.plans || [];
  const history = data?.history || [];

  return (
    <div className="space-y-6">
      {/* Clear Disclaimer Banner */}
      <div className="flex items-start gap-3 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900">
        <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
        <div>
          <p className="font-bold">UPI Payment Verification Disclaimer</p>
          <p className="mt-0.5 text-xs leading-relaxed">
            {data?.verificationNotice ||
              'Automatic UPI payment verification is not implemented. Links only open your UPI app with prefilled payee details. Record settlements only after verifying manually.'}
          </p>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      {plans.length > 0 ? (
        <div className="space-y-5">
          {plans.map((plan) => (
            <div key={plan.groupId} className="card overflow-hidden">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200/80 bg-gradient-to-r from-blue-50/80 to-white px-5 py-4">
                <div>
                  <Link
                    to={`/groups/${plan.groupId}`}
                    className="text-base font-bold text-navy-900 hover:text-brandBlue-600"
                  >
                    {plan.groupName}
                  </Link>
                  <p className="text-xs text-slate-500">
                    {plan.category} • {plan.memberCount} members • {plan.transactions.length}{' '}
                    simplified transfer{plan.transactions.length === 1 ? '' : 's'}
                  </p>
                </div>
                <Link
                  to={`/groups/${plan.groupId}`}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-brandBlue-600 hover:underline"
                >
                  Open group <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>

              <div className="p-5">
                {plan.transactions.length > 0 ? (
                  <div className="grid gap-3 md:grid-cols-2">
                    {plan.transactions.map((txn, idx) => (
                      <div
                        key={`${txn.from.memberId}-${txn.to.memberId}-${idx}`}
                        className="flex flex-col justify-between gap-3 rounded-xl border border-slate-200/80 bg-gradient-to-br from-blue-50/40 to-white p-4 sm:flex-row sm:items-center"
                      >
                        <div>
                          <p className="text-sm font-bold text-navy-900">
                            {txn.from.name} <span className="text-brandBlue-600">→</span>{' '}
                            {txn.to.name}
                          </p>
                          <p className="mt-0.5 text-xs text-slate-500">
                            {txn.to.upiId ? `UPI: ${txn.to.upiId}` : 'Payee UPI ID not set'}
                          </p>
                        </div>
                        <div className="flex items-center gap-3">
                          <span className="text-base font-extrabold text-emerald-700">
                            {formatCurrency(txn.amount)}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              setSelectedItem({
                                txn,
                                groupId: plan.groupId,
                                groupName: plan.groupName,
                              })
                            }
                            className="btn-blue px-3 py-1.5 text-xs"
                          >
                            <IndianRupee className="h-3.5 w-3.5" />
                            Pay / Settle
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50/70 px-4 py-3 text-sm font-semibold text-emerald-800">
                    <CheckCircle2 className="h-4 w-4" />
                    No pending transfers — all members in this group are settled.
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <EmptyState
          icon={CheckCircle2}
          title="No groups yet"
          description="Create a group and record shared expenses to generate simplified settlement plans."
        />
      )}

      {/* Recorded History */}
      {history.length > 0 && (
        <div className="card overflow-hidden">
          <div className="border-b border-slate-200/80 bg-emerald-50/60 px-5 py-4">
            <h3 className="text-base font-bold text-navy-900">
              Recorded Settlement History (Unverified / Manual)
            </h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[600px] text-left text-sm">
              <thead className="bg-slate-50/70 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-5 py-3">Date</th>
                  <th className="px-4 py-3">Group</th>
                  <th className="px-4 py-3">Transfer</th>
                  <th className="px-4 py-3">Method &amp; Status</th>
                  <th className="px-4 py-3 text-right">Amount</th>
                  <th className="px-5 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {history.map((h) => (
                  <tr key={h._id}>
                    <td className="px-5 py-3 text-slate-600">{formatDate(h.settledAt)}</td>
                    <td className="px-4 py-3 font-medium text-navy-900">{h.groupName}</td>
                    <td className="px-4 py-3 text-slate-700">
                      {h.fromMember.memberName} → {h.toMember.memberName}
                    </td>
                    <td className="px-4 py-3">
                      <span className="inline-flex rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800">
                        Manual • Unverified
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right font-bold text-emerald-700">
                      {formatCurrency(h.amount)}
                    </td>
                    <td className="px-5 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => handleDeleteHistory(h)}
                        className="rounded-lg p-1.5 text-rose-500 hover:bg-rose-50"
                        title="Undo"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <UpiPayModal
        isOpen={Boolean(selectedItem)}
        onClose={() => setSelectedItem(null)}
        transaction={selectedItem?.txn}
        groupId={selectedItem?.groupId}
        groupName={selectedItem?.groupName}
        onSettled={loadSettlements}
      />
    </div>
  );
}
