import { useState } from 'react';
import { AlertTriangle, Copy, Check, ExternalLink, CheckCircle2 } from 'lucide-react';
import Modal from './Modal';
import { formatCurrency } from '../utils/format';
import api, { getErrorMessage } from '../api/client';
import { useToast } from './Toast';

export default function UpiPayModal({ isOpen, onClose, transaction, groupId, groupName, onSettled }) {
  const { showToast } = useToast();
  const [copiedField, setCopiedField] = useState('');
  const [recording, setRecording] = useState(false);
  const [note, setNote] = useState('');
  const [method, setMethod] = useState('upi_manual');

  if (!transaction) return null;

  const { from, to, amount, upiLink } = transaction;

  const handleCopy = async (text, field) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedField(field);
      showToast(`${field} copied to clipboard`);
      setTimeout(() => setCopiedField(''), 2000);
    } catch {
      showToast('Could not copy automatically. Please select and copy manually.', 'error');
    }
  };

  const handleRecordSettlement = async () => {
    setRecording(true);
    try {
      await api.post('/settlements', {
        groupId,
        fromMemberId: from.memberId,
        toMemberId: to.memberId,
        amount,
        method,
        note: note.trim() || `Manual settlement for ${groupName || 'group'}`,
      });
      showToast('Settlement recorded manually (unverified).');
      setNote('');
      onSettled();
      onClose();
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    } finally {
      setRecording(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="UPI Payment & Manual Settlement"
      subtitle={groupName ? `Group: ${groupName}` : 'Settle balance directly via UPI'}
    >
      <div className="space-y-4">
        {/* Summary Card */}
        <div className="rounded-2xl border border-emerald-200 bg-gradient-to-br from-navy-900 to-brandBlue-700 p-5 text-white">
          <p className="text-xs font-medium uppercase tracking-wider text-emerald-200">
            Recommended Transfer
          </p>
          <p className="mt-2 text-lg font-bold">
            {from.name} <span className="text-emerald-300">→</span> {to.name}
          </p>
          <p className="mt-1 text-3xl font-extrabold text-emerald-300">
            {formatCurrency(amount)}
          </p>
        </div>

        {/* Clear Verification Disclaimer */}
        <div className="flex items-start gap-2.5 rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-3 text-xs text-amber-900">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
          <div>
            <p className="font-bold">Payment verification is not implemented</p>
            <p className="mt-0.5 leading-relaxed">
              This app only generates a UPI payment link to open your UPI app (GPay, PhonePe, Paytm, etc.).
              It cannot automatically confirm whether the transaction succeeded. Record the settlement below
              only after verifying payment manually in your bank or UPI app.
            </p>
          </div>
        </div>

        {/* UPI Details */}
        {to.upiId && upiLink ? (
          <div className="space-y-3 rounded-xl border border-slate-200/80 bg-emerald-50/50 p-4">
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  Payee UPI ID
                </p>
                <p className="truncate text-sm font-bold text-navy-900">{to.upiId}</p>
              </div>
              <button
                type="button"
                onClick={() => handleCopy(to.upiId, 'UPI ID')}
                className="btn-secondary px-3 py-1.5 text-xs"
              >
                {copiedField === 'UPI ID' ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                Copy ID
              </button>
            </div>

            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                Generated UPI Deep Link
              </p>
              <div className="mt-1 flex items-center gap-2">
                <input
                  readOnly
                  value={upiLink}
                  className="input-field bg-white font-mono text-[11px]"
                />
                <button
                  type="button"
                  onClick={() => handleCopy(upiLink, 'UPI Link')}
                  className="btn-secondary shrink-0 px-3 py-2 text-xs"
                >
                  {copiedField === 'UPI Link' ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                </button>
              </div>
            </div>

            <a
              href={upiLink}
              className="btn-blue w-full"
            >
              <ExternalLink className="h-4 w-4" />
              Open in UPI App ({formatCurrency(amount)})
            </a>
          </div>
        ) : (
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-600">
            <strong className="text-navy-900">{to.name}</strong> has not added a UPI ID yet.
            Add their UPI ID in the group Members tab or ask them to update their Profile so a UPI link can be generated.
          </div>
        )}

        {/* Manual Settlement Recording */}
        <div className="space-y-3 border-t border-slate-200/80 pt-4">
          <p className="text-xs font-bold uppercase tracking-wider text-navy-900">
            Already Paid? Record Manually
          </p>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="label-text" htmlFor="settle-method">
                Payment Method
              </label>
              <select
                id="settle-method"
                className="input-field"
                value={method}
                onChange={(e) => setMethod(e.target.value)}
              >
                <option value="upi_manual">UPI (unverified)</option>
                <option value="cash">Cash</option>
                <option value="bank_transfer">Bank Transfer</option>
                <option value="other">Other</option>
              </select>
            </div>
            <div>
              <label className="label-text" htmlFor="settle-note">
                Reference / Note
              </label>
              <input
                id="settle-note"
                type="text"
                className="input-field"
                placeholder="e.g., UTR / Paid in GPay"
                value={note}
                onChange={(e) => setNote(e.target.value)}
              />
            </div>
          </div>

          <button
            type="button"
            onClick={handleRecordSettlement}
            disabled={recording}
            className="btn-primary w-full"
          >
            <CheckCircle2 className="h-4 w-4" />
            {recording ? 'Recording...' : 'Mark as Settled (Manual / Unverified)'}
          </button>
        </div>
      </div>
    </Modal>
  );
}
