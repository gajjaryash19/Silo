import { useEffect, useState } from 'react';
import { api } from '../../lib/api';
import { formatDate, formatINR } from '../../lib/format';
import { useToast } from '../../context/ToastContext';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { SkeletonTableRows } from '../../components/ui/SkeletonCard';
import { Modal } from '../../components/ui/Modal';
import { ConfirmModal } from '../../components/ui/ConfirmModal';

const STATUSES = ['all', 'Requested', 'Approved', 'Processing', 'Completed', 'Rejected', 'Cancelled'];
const TERMINAL_STATES = ['Completed', 'Rejected'];

export function AdminReturnsPage() {
  const { showToast } = useToast();
  const [returns, setReturns] = useState([]);
  const [filter, setFilter] = useState('all');
  const [loading, setLoading] = useState(true);

  const [selected, setSelected] = useState(null);
  const [newStatus, setNewStatus] = useState('Approved');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);

  const load = async (s = filter) => {
    setLoading(true);
    try {
      const qs = s !== 'all' ? `?status=${encodeURIComponent(s)}` : '';
      const res = await api.get(`/api/admin/returns.php${qs}`);
      setReturns(res.returns || []);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load(filter);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filter]);

  const openModal = (ret) => {
    setSelected(ret);
    setNewStatus(ret.status === 'Requested' ? 'Approved' : ret.status);
    setNotes(ret.admin_notes || '');
  };

  const executeSave = async () => {
    if (!selected) return;
    setSaving(true);
    try {
      await api.post('/api/admin/returns.php', {
        return_id: selected.return_id,
        status: newStatus,
        admin_notes: notes,
      });
      showToast('Return updated', 'success');
      setConfirmOpen(false);
      setSelected(null);
      load(filter);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveSubmit = (e) => {
    e.preventDefault();
    if (TERMINAL_STATES.includes(newStatus)) {
      setConfirmOpen(true);
      return;
    }
    executeSave();
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-[24px] font-semibold tracking-[-0.025em] text-ink">Returns</h1>
        <p className="text-[14px] text-ink-muted">Approve, process, or reject customer return claims.</p>
      </div>

      <div className="rounded-[10px] border border-line bg-surface">
        <div className="no-scrollbar flex gap-1.5 overflow-x-auto border-b border-line p-4">
          {STATUSES.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setFilter(s)}
              className={`min-h-[44px] shrink-0 whitespace-nowrap rounded-full px-4 text-[13px] font-medium transition-colors ${
                filter === s ? 'bg-ink text-white' : 'bg-canvas text-ink-muted hover:text-ink'
              }`}
            >
              {s === 'all' ? 'All' : s}
            </button>
          ))}
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-[14px]">
            <thead className="bg-surface-sunk text-[12px] font-medium text-ink-muted">
              <tr>
                <th className="px-5 py-3">Return / Order</th>
                <th className="px-4 py-3">Customer</th>
                <th className="px-4 py-3">Reason</th>
                <th className="px-4 py-3 text-right">Amount</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-5 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {loading ? (
                <SkeletonTableRows rows={4} cols={6} />
              ) : returns.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-5 py-12 text-center text-[14px] text-ink-muted">
                    No return requests found.
                  </td>
                </tr>
              ) : (
                returns.map((r) => (
                  <tr key={r.return_id} className="hover:bg-canvas/70">
                    <td className="px-5 py-3 tabular-nums">
                      <p className="font-semibold text-ink">#{r.return_id}</p>
                      <p className="text-[12px] text-ink-muted">Order #{r.order_id}</p>
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-medium text-ink">{r.user_name}</p>
                      <p className="text-[12px] text-ink-muted tabular-nums">{formatDate(r.created_at)}</p>
                    </td>
                    <td className="max-w-xs px-4 py-3 text-ink-muted">
                      <p className="truncate font-medium text-ink">{r.reason}</p>
                      {r.comments && <p className="truncate text-[12px]">{r.comments}</p>}
                    </td>
                    <td className="px-4 py-3 text-right font-semibold text-ink tabular-nums">
                      {formatINR(r.total_amount)}
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={r.status} />
                    </td>
                    <td className="px-5 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => openModal(r)}
                        className="btn-press inline-flex min-h-[44px] items-center rounded-[10px] border border-line-strong bg-surface px-4 text-[13px] font-medium text-ink hover:bg-surface-sunk"
                      >
                        Manage
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <Modal
        open={Boolean(selected) && !confirmOpen}
        onClose={() => setSelected(null)}
        title={`Return #${selected?.return_id} (Order #${selected?.order_id})`}
        maxWidth="max-w-xl"
      >
        {selected && (
          <form onSubmit={handleSaveSubmit} className="space-y-4">
            <div className="rounded-[10px] bg-canvas p-4 text-[13px] text-ink-muted">
              <p>
                <strong className="text-ink">Reason:</strong> {selected.reason}
              </p>
              {selected.comments && (
                <p className="mt-1">
                  <strong className="text-ink">Customer note:</strong> {selected.comments}
                </p>
              )}
            </div>

            {['Completed', 'Rejected', 'Cancelled'].includes(selected.status) ? (
              <p className="text-[14px] text-ink-muted">
                This return request is <strong className="text-ink">{selected.status}</strong> and
                locked.
              </p>
            ) : (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="ar-status" className="mb-1.5 block text-[13px] font-medium text-ink">
                    Status
                  </label>
                  <select
                    id="ar-status"
                    value={newStatus}
                    onChange={(e) => setNewStatus(e.target.value)}
                    className="h-11 w-full rounded-[4px] border border-line-strong bg-surface px-3 text-[14px] text-ink"
                  >
                    {['Requested', 'Approved', 'Processing', 'Completed', 'Rejected'].map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="sm:col-span-2">
                  <label htmlFor="ar-notes" className="mb-1.5 block text-[13px] font-medium text-ink">
                    Store notes
                  </label>
                  <textarea
                    id="ar-notes"
                    rows={3}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    className="w-full rounded-[4px] border border-line-strong bg-surface p-3 text-[14px] text-ink"
                  />
                </div>
                <div className="flex justify-end gap-2.5 sm:col-span-2">
                  <button
                    type="button"
                    onClick={() => setSelected(null)}
                    className="btn-press min-h-[44px] rounded-[10px] border border-line-strong px-4 text-[14px] font-medium text-ink"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    className="btn-press min-h-[44px] rounded-[10px] bg-brand px-5 text-[14px] font-semibold text-white disabled:opacity-60"
                  >
                    {saving ? 'Saving...' : 'Update return'}
                  </button>
                </div>
              </div>
            )}
          </form>
        )}
      </Modal>

      <ConfirmModal
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        onConfirm={executeSave}
        title={`Mark return #${selected?.return_id} as ${newStatus}?`}
        description={
          newStatus === 'Completed'
            ? 'Finalizes the return, updates the order status to Returned, and marks the payment as Refunded.'
            : 'Rejecting closes this return request permanently.'
        }
        confirmLabel={`Confirm ${newStatus}`}
        tone="danger"
        busy={saving}
      />
    </div>
  );
}
