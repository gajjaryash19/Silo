import { useEffect, useState } from 'react';
import { api } from '../../lib/api';
import { formatDate, formatINR } from '../../lib/format';
import { useToast } from '../../context/ToastContext';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { LoadingState } from '../../components/ui/LoadingState';
import { Modal } from '../../components/ui/Modal';

const STATUSES = ['all', 'Requested', 'Approved', 'Processing', 'Completed', 'Rejected', 'Cancelled'];

export function AdminReturnsPage() {
  const { showToast } = useToast();
  const [returns, setReturns] = useState([]);
  const [filter, setFilter] = useState('all');
  const [loading, setLoading] = useState(true);

  const [selected, setSelected] = useState(null);
  const [newStatus, setNewStatus] = useState('Approved');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);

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

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await api.post('/api/admin/returns.php', {
        return_id: selected.return_id,
        status: newStatus,
        admin_notes: notes,
      });
      showToast(res.message, 'success');
      setSelected(null);
      load(filter);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Returns</h1>
          <p className="text-sm text-slate-500">Approve, process, or decline customer return claims.</p>
        </div>
        <select
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm font-medium text-slate-700"
        >
          {STATUSES.map((s) => (
            <option key={s} value={s}>{s === 'all' ? 'All Statuses' : s}</option>
          ))}
        </select>
      </div>

      <div className="rounded-2xl border border-slate-200/80 bg-white p-5">
        {loading ? (
          <LoadingState label="Loading return requests..." />
        ) : returns.length === 0 ? (
          <p className="py-12 text-center text-sm text-slate-500">No return requests found.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-100 text-xs font-semibold uppercase tracking-wider text-slate-400">
                  <th className="py-3 pr-4">Return / Order</th>
                  <th className="py-3 pr-4">Customer</th>
                  <th className="py-3 pr-4">Reason</th>
                  <th className="py-3 pr-4">Amount</th>
                  <th className="py-3 pr-4">Status</th>
                  <th className="py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {returns.map((r) => (
                  <tr key={r.return_id} className="hover:bg-slate-50/70">
                    <td className="py-3 pr-4">
                      <p className="font-semibold text-slate-900">#{r.return_id}</p>
                      <p className="text-xs text-slate-500">Order #{r.order_id}</p>
                    </td>
                    <td className="py-3 pr-4">
                      <p className="font-medium text-slate-900">{r.user_name}</p>
                      <p className="text-xs text-slate-500">{formatDate(r.created_at)}</p>
                    </td>
                    <td className="max-w-xs py-3 pr-4 text-slate-600">{r.reason}</td>
                    <td className="py-3 pr-4 font-semibold text-slate-900">{formatINR(r.total_amount)}</td>
                    <td className="py-3 pr-4"><StatusBadge status={r.status} /></td>
                    <td className="py-3 text-right">
                      <button
                        type="button"
                        onClick={() => openModal(r)}
                        className="rounded-full border border-slate-200 px-3.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                      >
                        Manage
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Modal
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={`Return #${selected?.return_id} (Order #${selected?.order_id})`}
      >
        {selected && (
          <form onSubmit={handleSave} className="space-y-4">
            <div className="rounded-xl bg-slate-50 p-3.5 text-xs text-slate-700">
              <p><strong>Reason:</strong> {selected.reason}</p>
              {selected.comments && <p className="mt-1"><strong>Customer note:</strong> {selected.comments}</p>}
            </div>

            {['Completed', 'Rejected', 'Cancelled'].includes(selected.status) ? (
              <p className="text-sm text-slate-600">
                This return request is <strong>{selected.status}</strong> and locked.
              </p>
            ) : (
              <>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">Status</label>
                  <select
                    value={newStatus}
                    onChange={(e) => setNewStatus(e.target.value)}
                    className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm"
                  >
                    {['Requested', 'Approved', 'Processing', 'Completed', 'Rejected'].map((st) => (
                      <option key={st} value={st}>{st}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">Admin Notes</label>
                  <textarea
                    rows={3}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm"
                  />
                </div>
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setSelected(null)}
                    className="rounded-full border border-slate-200 px-4 py-2 text-sm"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    className="rounded-full bg-brand px-5 py-2 text-sm font-semibold text-white disabled:opacity-60"
                  >
                    {saving ? 'Saving...' : 'Update Return'}
                  </button>
                </div>
              </>
            )}
          </form>
        )}
      </Modal>
    </div>
  );
}
