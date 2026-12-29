import { useEffect, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { api } from '../../lib/api';
import { formatINR } from '../../lib/format';
import { useToast } from '../../context/ToastContext';
import { Modal } from '../../components/ui/Modal';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { SkeletonTableRows } from '../../components/ui/SkeletonCard';

const TENURES = [3, 6, 9, 12, 18, 24];

export function AdminEmiPage() {
  const { showToast } = useToast();
  const [providers, setProviders] = useState([]);
  const [plans, setPlans] = useState([]);
  const [loading, setLoading] = useState(true);

  const [planModal, setPlanModal] = useState(false);
  const [planForm, setPlanForm] = useState({
    plan_id: 0,
    provider_id: '',
    label: '',
    tenure_months: 6,
    is_no_cost: true,
    annual_interest_rate: '0',
    processing_fee: '199',
    min_order_amount: '10000',
    is_active: true,
  });

  const load = async () => {
    setLoading(true);
    try {
      const res = await api.get('/api/admin/emi.php');
      setProviders(res.providers || []);
      setPlans(res.plans || []);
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

  const openNewPlan = () => {
    setPlanForm({
      plan_id: 0,
      provider_id: providers[0]?.provider_id ? String(providers[0].provider_id) : '',
      label: '',
      tenure_months: 6,
      is_no_cost: true,
      annual_interest_rate: '0',
      processing_fee: '199',
      min_order_amount: '10000',
      is_active: true,
    });
    setPlanModal(true);
  };

  const handleSavePlan = async (e) => {
    e.preventDefault();
    try {
      await api.post('/api/admin/emi.php', {
        action: 'save_plan',
        ...planForm,
      });
      showToast('EMI plan saved', 'success');
      setPlanModal(false);
      load();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleDeletePlan = async (planId) => {
    try {
      await api.post('/api/admin/emi.php', { action: 'delete_plan', plan_id: planId });
      showToast('Plan removed', 'info');
      load();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-[24px] font-semibold tracking-tight text-ink">EMI Management</h1>
          <p className="text-[14px] text-ink-muted">
            Configure bank providers, No-Cost EMI offers, tenures, interest rates, and processing fees.
          </p>
        </div>
        <button
          type="button"
          onClick={openNewPlan}
          disabled={providers.length === 0}
          className="btn-press inline-flex min-h-11 items-center gap-2 rounded-full bg-ink px-5 text-[14px] font-semibold text-white hover:bg-ink-hover disabled:opacity-50"
        >
          <Plus className="h-4 w-4" /> New EMI plan
        </button>
      </div>

      <div className="flex flex-wrap gap-2">
        {providers.map((p) => (
          <div key={p.provider_id} className="inline-flex items-center gap-2 rounded-full border border-line bg-surface px-4 py-1.5 text-[13px]">
            <strong className="text-ink">{p.provider_name}</strong>
            <span className="text-ink-muted capitalize">{p.provider_type.replace('_', ' ')}</span>
          </div>
        ))}
      </div>

      <div className="overflow-hidden rounded-control border border-line bg-surface">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-[14px]">
            <thead className="bg-surface-sunk text-[12px] font-medium text-ink-muted">
              <tr>
                <th className="px-5 py-3">Provider / Label</th>
                <th className="px-4 py-3 text-center">Tenure</th>
                <th className="px-4 py-3">Offer</th>
                <th className="px-4 py-3 text-right">Interest</th>
                <th className="px-4 py-3 text-right">Fee</th>
                <th className="px-4 py-3 text-right">Min order</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-5 py-3 text-right">Remove</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {loading ? (
                <SkeletonTableRows rows={5} cols={8} />
              ) : (
                plans.map((p) => (
                  <tr key={p.plan_id} className="hover:bg-canvas/70">
                    <td className="px-5 py-3">
                      <p className="font-semibold text-ink">{p.provider_name}</p>
                      <p className="text-[12px] text-ink-muted">{p.label}</p>
                    </td>
                    <td className="px-4 py-3 text-center tabular-nums">{p.tenure_months} mo</td>
                    <td className="px-4 py-3">
                      {p.is_no_cost ? (
                        <span className="rounded-full bg-ok-soft px-2.5 py-0.5 text-[12px] font-semibold text-ok">No-cost</span>
                      ) : (
                        <span className="rounded-full bg-surface-sunk px-2.5 py-0.5 text-[12px] text-ink-muted">Standard</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums">{p.annual_interest_rate}%</td>
                    <td className="px-4 py-3 text-right tabular-nums">{formatINR(p.processing_fee)}</td>
                    <td className="px-4 py-3 text-right tabular-nums">{formatINR(p.min_order_amount)}</td>
                    <td className="px-4 py-3">
                      <StatusBadge status={p.is_active ? 'Active' : 'Inactive'} />
                    </td>
                    <td className="px-5 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => handleDeletePlan(p.plan_id)}
                        aria-label={`Delete ${p.label}`}
                        className="inline-flex h-11 w-11 items-center justify-center rounded-full text-ink-muted hover:bg-danger-soft hover:text-danger"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <Modal open={planModal} onClose={() => setPlanModal(false)} title="Create EMI plan">
        <form onSubmit={handleSavePlan} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-[13px] font-medium text-ink">Provider</label>
              <select
                value={planForm.provider_id}
                onChange={(e) => setPlanForm((f) => ({ ...f, provider_id: e.target.value }))}
                className="h-11 w-full rounded-[4px] border border-line-strong px-3 text-[14px]"
              >
                {providers.map((p) => (
                  <option key={p.provider_id} value={p.provider_id}>
                    {p.provider_name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-[13px] font-medium text-ink">Tenure</label>
              <select
                value={planForm.tenure_months}
                onChange={(e) => setPlanForm((f) => ({ ...f, tenure_months: Number(e.target.value) }))}
                className="h-11 w-full rounded-[4px] border border-line-strong px-3 text-[14px]"
              >
                {TENURES.map((t) => (
                  <option key={t} value={t}>
                    {t} months
                  </option>
                ))}
              </select>
            </div>
            <div className="col-span-2">
              <label className="mb-1 block text-[13px] font-medium text-ink">Display label</label>
              <input
                value={planForm.label}
                onChange={(e) => setPlanForm((f) => ({ ...f, label: e.target.value }))}
                placeholder="HDFC 6M No-Cost EMI"
                className="h-11 w-full rounded-[4px] border border-line-strong px-3 text-[14px]"
              />
            </div>
            <div>
              <label className="mb-1 block text-[13px] font-medium text-ink">Annual rate (%)</label>
              <input
                type="number"
                step="0.25"
                disabled={planForm.is_no_cost}
                value={planForm.is_no_cost ? '0' : planForm.annual_interest_rate}
                onChange={(e) => setPlanForm((f) => ({ ...f, annual_interest_rate: e.target.value }))}
                className="h-11 w-full rounded-[4px] border border-line-strong px-3 text-[14px] tabular-nums disabled:bg-surface-sunk"
              />
            </div>
            <div>
              <label className="mb-1 block text-[13px] font-medium text-ink">Processing fee (₹)</label>
              <input
                type="number"
                value={planForm.processing_fee}
                onChange={(e) => setPlanForm((f) => ({ ...f, processing_fee: e.target.value }))}
                className="h-11 w-full rounded-[4px] border border-line-strong px-3 text-[14px] tabular-nums"
              />
            </div>
            <div className="col-span-2">
              <label className="mb-1 block text-[13px] font-medium text-ink">Minimum order amount (₹)</label>
              <input
                type="number"
                value={planForm.min_order_amount}
                onChange={(e) => setPlanForm((f) => ({ ...f, min_order_amount: e.target.value }))}
                className="h-11 w-full rounded-[4px] border border-line-strong px-3 text-[14px] tabular-nums"
              />
            </div>
          </div>
          <label className="inline-flex items-center gap-2 text-[14px] text-ink">
            <input
              type="checkbox"
              checked={planForm.is_no_cost}
              onChange={(e) => setPlanForm((f) => ({ ...f, is_no_cost: e.target.checked }))}
              className="h-4 w-4 accent-brand"
            />
            No-Cost EMI offer
          </label>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setPlanModal(false)} className="min-h-11 rounded-full border border-line-strong px-4 text-[14px]">
              Cancel
            </button>
            <button type="submit" className="btn-press min-h-11 rounded-full bg-ink px-5 text-[14px] font-semibold text-white">
              Save plan
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
