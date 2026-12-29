import { useEffect, useState } from 'react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { api } from '../../lib/api';
import { formatINR } from '../../lib/format';
import { useToast } from '../../context/ToastContext';
import { Modal } from '../../components/ui/Modal';
import { ConfirmModal } from '../../components/ui/ConfirmModal';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { SkeletonTableRows } from '../../components/ui/SkeletonCard';

const EMPTY_FORM = {
  coupon_id: 0,
  code: '',
  title: '',
  description: '',
  discount_type: 'percent',
  discount_value: '10',
  min_order_amount: '0',
  max_discount_amount: '',
  usage_limit: '',
  per_user_limit: '1',
  expires_at: '',
  is_active: true,
};

export function AdminPromotionsPage() {
  const { showToast } = useToast();
  const [coupons, setCoupons] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const load = async () => {
    setLoading(true);
    try {
      const res = await api.get('/api/admin/promotions.php');
      setCoupons(res.coupons || []);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const openEdit = (c) => {
    setForm({
      coupon_id: c.coupon_id,
      code: c.code,
      title: c.title,
      description: c.description || '',
      discount_type: c.discount_type,
      discount_value: String(c.discount_value),
      min_order_amount: String(c.min_order_amount),
      max_discount_amount: c.max_discount_amount !== null ? String(c.max_discount_amount) : '',
      usage_limit: c.usage_limit !== null ? String(c.usage_limit) : '',
      per_user_limit: String(c.per_user_limit),
      expires_at: c.expires_at ? c.expires_at.slice(0, 10) : '',
      is_active: Boolean(c.is_active),
    });
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.post('/api/admin/promotions.php', {
        action: 'save',
        ...form,
      });
      showToast('Coupon saved', 'success');
      setModalOpen(false);
      load();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await api.post('/api/admin/promotions.php', {
        action: 'delete',
        coupon_id: deleteTarget.coupon_id,
      });
      showToast('Coupon deleted', 'info');
      setDeleteTarget(null);
      load();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-[24px] font-semibold tracking-tight text-ink">Promotions &amp; Coupons</h1>
          <p className="text-[14px] text-ink-muted">Manage discount codes, redemption limits, and minimums.</p>
        </div>
        <button
          type="button"
          onClick={() => {
            setForm(EMPTY_FORM);
            setModalOpen(true);
          }}
          className="btn-press inline-flex min-h-11 items-center gap-2 rounded-full bg-ink px-5 text-[14px] font-semibold text-white hover:bg-ink-hover"
        >
          <Plus className="h-4 w-4" /> New coupon
        </button>
      </div>

      <div className="overflow-hidden rounded-control border border-line bg-surface">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-[14px]">
            <thead className="bg-surface-sunk text-[12px] font-medium text-ink-muted">
              <tr>
                <th className="px-5 py-3">Code</th>
                <th className="px-4 py-3">Discount</th>
                <th className="px-4 py-3 text-right">Min order</th>
                <th className="px-4 py-3 text-right">Used</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-5 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {loading ? (
                <SkeletonTableRows rows={4} cols={6} />
              ) : coupons.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-5 py-12 text-center text-ink-muted">
                    No coupons created yet.
                  </td>
                </tr>
              ) : (
                coupons.map((c) => (
                  <tr key={c.coupon_id} className="hover:bg-canvas/70">
                    <td className="px-5 py-3">
                      <p className="font-mono font-semibold text-ink">{c.code}</p>
                      <p className="text-[12px] text-ink-muted">{c.title}</p>
                    </td>
                    <td className="px-4 py-3 tabular-nums">
                      {c.discount_type === 'percent' ? `${c.discount_value}%` : formatINR(c.discount_value)}
                      {c.max_discount_amount ? ` (max ${formatINR(c.max_discount_amount)})` : ''}
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums">{formatINR(c.min_order_amount)}</td>
                    <td className="px-4 py-3 text-right tabular-nums">
                      {c.used_count} / {c.usage_limit ?? '∞'}
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={c.is_active ? 'Active' : 'Inactive'} />
                    </td>
                    <td className="px-5 py-3 text-right">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openEdit(c)}
                          aria-label={`Edit ${c.code}`}
                          className="inline-flex h-11 w-11 items-center justify-center rounded-full text-ink-muted hover:bg-surface-sunk hover:text-brand"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(c)}
                          aria-label={`Delete ${c.code}`}
                          className="inline-flex h-11 w-11 items-center justify-center rounded-full text-ink-muted hover:bg-danger-soft hover:text-danger"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={form.coupon_id ? 'Edit coupon' : 'Create coupon'}>
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-[13px] font-medium text-ink">Code</label>
              <input
                required
                value={form.code}
                onChange={(e) => setForm((f) => ({ ...f, code: e.target.value.toUpperCase() }))}
                placeholder="SILO10"
                className="h-11 w-full rounded-[4px] border border-line-strong px-3 font-mono text-[13.5px]"
              />
            </div>
            <div>
              <label className="mb-1 block text-[13px] font-medium text-ink">Type</label>
              <select
                value={form.discount_type}
                onChange={(e) => setForm((f) => ({ ...f, discount_type: e.target.value }))}
                className="h-11 w-full rounded-[4px] border border-line-strong px-3 text-[14px]"
              >
                <option value="percent">Percentage (%)</option>
                <option value="fixed">Flat amount (₹)</option>
              </select>
            </div>
            <div className="col-span-2">
              <label className="mb-1 block text-[13px] font-medium text-ink">Title</label>
              <input
                required
                value={form.title}
                onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
                className="h-11 w-full rounded-[4px] border border-line-strong px-3 text-[14px]"
              />
            </div>
            <div>
              <label className="mb-1 block text-[13px] font-medium text-ink">
                Value ({form.discount_type === 'percent' ? '%' : '₹'})
              </label>
              <input
                type="number"
                step="0.01"
                required
                value={form.discount_value}
                onChange={(e) => setForm((f) => ({ ...f, discount_value: e.target.value }))}
                className="h-11 w-full rounded-[4px] border border-line-strong px-3 text-[14px] tabular-nums"
              />
            </div>
            <div>
              <label className="mb-1 block text-[13px] font-medium text-ink">Max discount (₹)</label>
              <input
                type="number"
                value={form.max_discount_amount}
                onChange={(e) => setForm((f) => ({ ...f, max_discount_amount: e.target.value }))}
                placeholder="Optional"
                className="h-11 w-full rounded-[4px] border border-line-strong px-3 text-[14px] tabular-nums"
              />
            </div>
            <div>
              <label className="mb-1 block text-[13px] font-medium text-ink">Min order (₹)</label>
              <input
                type="number"
                value={form.min_order_amount}
                onChange={(e) => setForm((f) => ({ ...f, min_order_amount: e.target.value }))}
                className="h-11 w-full rounded-[4px] border border-line-strong px-3 text-[14px] tabular-nums"
              />
            </div>
            <div>
              <label className="mb-1 block text-[13px] font-medium text-ink">Total limit</label>
              <input
                type="number"
                value={form.usage_limit}
                onChange={(e) => setForm((f) => ({ ...f, usage_limit: e.target.value }))}
                placeholder="Unlimited"
                className="h-11 w-full rounded-[4px] border border-line-strong px-3 text-[14px] tabular-nums"
              />
            </div>
            <div>
              <label className="mb-1 block text-[13px] font-medium text-ink">Per-user limit</label>
              <input
                type="number"
                min={1}
                value={form.per_user_limit}
                onChange={(e) => setForm((f) => ({ ...f, per_user_limit: e.target.value }))}
                className="h-11 w-full rounded-[4px] border border-line-strong px-3 text-[14px] tabular-nums"
              />
            </div>
            <div>
              <label className="mb-1 block text-[13px] font-medium text-ink">Expires on</label>
              <input
                type="date"
                value={form.expires_at}
                onChange={(e) => setForm((f) => ({ ...f, expires_at: e.target.value }))}
                className="h-11 w-full rounded-[4px] border border-line-strong px-3 text-[14px]"
              />
            </div>
          </div>
          <label className="inline-flex items-center gap-2 text-[14px] text-ink">
            <input
              type="checkbox"
              checked={form.is_active}
              onChange={(e) => setForm((f) => ({ ...f, is_active: e.target.checked }))}
              className="h-4 w-4 accent-brand"
            />
            Active
          </label>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="min-h-11 rounded-full border border-line-strong px-4 text-[14px]">
              Cancel
            </button>
            <button type="submit" disabled={saving} className="btn-press min-h-11 rounded-full bg-ink px-5 text-[14px] font-semibold text-white disabled:opacity-50">
              {saving ? 'Saving...' : 'Save coupon'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title={`Delete coupon ${deleteTarget?.code}?`}
        description="Existing order records retain their discount amounts."
        confirmLabel="Delete"
        tone="danger"
      />
    </div>
  );
}
