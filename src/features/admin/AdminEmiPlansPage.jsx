import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  Building2,
  CreditCard,
  Pencil,
  Percent,
  Plus,
  Search,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { api } from '@/services/apiClient';
import { formatINR } from '@/utils/format';
import { SPRING_GLASS_BOUNCE, SPRING_GLASS_CARD } from '@/utils/animations';
import { useToast } from '@/contexts/ToastContext';
import { Modal } from '@/components/ui/Modal';
import { ConfirmModal } from '@/components/ui/ConfirmDialog';
import { StatusBadge } from '@/components/ui/StatusBadge';

const SPRING_SETTLE = { type: 'spring', stiffness: 320, damping: 32, mass: 0.85 };
const TENURES = [3, 6, 9, 12, 18, 24];
const OFFER_FILTERS = [
  { key: 'all', label: 'All' },
  { key: 'no_cost', label: 'No-Cost' },
  { key: 'standard', label: 'Standard' },
  { key: 'inactive', label: 'Inactive' },
];

const EMPTY_PLAN = {
  plan_id: 0,
  provider_id: '',
  label: '',
  tenure_months: 6,
  is_no_cost: true,
  annual_interest_rate: '0',
  processing_fee: '199',
  min_order_amount: '10000',
  is_active: true,
};

const EMPTY_PROVIDER = {
  provider_id: 0,
  provider_name: '',
  provider_code: '',
  provider_type: 'credit_card',
  is_active: true,
};

function calcMonthlySample(principal, tenure, annualRate, isNoCost) {
  const n = Number(tenure) || 6;
  if (isNoCost || Number(annualRate) <= 0) return principal / n;
  const r = Number(annualRate) / 12 / 100;
  const pow = Math.pow(1 + r, n);
  return (principal * r * pow) / (pow - 1);
}

export function AdminEmiPage() {
  const { showToast } = useToast();
  const reduceMotion = useReducedMotion();

  const [providers, setProviders] = useState([]);
  const [plans, setPlans] = useState([]);
  const [loading, setLoading] = useState(true);

  const [offerFilter, setOfferFilter] = useState('all');
  const [providerFilter, setProviderFilter] = useState('all');
  const [search, setSearch] = useState('');

  const [planModal, setPlanModal] = useState(false);
  const [planForm, setPlanForm] = useState(EMPTY_PLAN);
  const [savingPlan, setSavingPlan] = useState(false);

  const [providerModal, setProviderModal] = useState(false);
  const [providerForm, setProviderForm] = useState(EMPTY_PROVIDER);
  const [savingProvider, setSavingProvider] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);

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

  const stats = useMemo(() => {
    let active = 0;
    let noCost = 0;
    let standard = 0;
    let inactive = 0;
    for (const p of plans) {
      if (p.is_active) active += 1;
      else inactive += 1;
      if (p.is_no_cost) noCost += 1;
      else standard += 1;
    }
    return { all: plans.length, active, no_cost: noCost, standard, inactive, providers: providers.length };
  }, [plans, providers]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return plans.filter((p) => {
      if (providerFilter !== 'all' && String(p.provider_id) !== providerFilter) return false;
      if (offerFilter === 'no_cost' && !p.is_no_cost) return false;
      if (offerFilter === 'standard' && p.is_no_cost) return false;
      if (offerFilter === 'inactive' && p.is_active) return false;
      if (!q) return true;
      return (
        String(p.provider_name || '').toLowerCase().includes(q) ||
        String(p.label || '').toLowerCase().includes(q) ||
        `${p.tenure_months}m`.includes(q) ||
        `${p.tenure_months} mo`.includes(q)
      );
    });
  }, [plans, providerFilter, offerFilter, search]);

  const openNewPlan = () => {
    setPlanForm({
      ...EMPTY_PLAN,
      provider_id: providers[0]?.provider_id ? String(providers[0].provider_id) : '',
    });
    setPlanModal(true);
  };

  const openEditPlan = (plan) => {
    setPlanForm({
      plan_id: plan.plan_id,
      provider_id: String(plan.provider_id),
      label: plan.label || '',
      tenure_months: Number(plan.tenure_months) || 6,
      is_no_cost: Boolean(plan.is_no_cost),
      annual_interest_rate: String(plan.annual_interest_rate ?? 0),
      processing_fee: String(plan.processing_fee ?? 0),
      min_order_amount: String(plan.min_order_amount ?? 0),
      is_active: Boolean(plan.is_active),
    });
    setPlanModal(true);
  };

  const handleSavePlan = async (e) => {
    e.preventDefault();
    setSavingPlan(true);
    try {
      await api.post('/api/admin/emi.php', {
        action: 'save_plan',
        ...planForm,
      });
      showToast(planForm.plan_id ? 'EMI plan updated' : 'EMI plan created', 'success');
      setPlanModal(false);
      load();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSavingPlan(false);
    }
  };

  const handleSaveProvider = async (e) => {
    e.preventDefault();
    setSavingProvider(true);
    try {
      await api.post('/api/admin/emi.php', {
        action: 'save_provider',
        ...providerForm,
      });
      showToast('Provider saved', 'success');
      setProviderModal(false);
      setProviderForm(EMPTY_PROVIDER);
      load();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSavingProvider(false);
    }
  };

  const handleDeletePlan = async () => {
    if (!deleteTarget) return;
    try {
      await api.post('/api/admin/emi.php', { action: 'delete_plan', plan_id: deleteTarget.plan_id });
      showToast('Plan removed', 'info');
      setDeleteTarget(null);
      load();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const samplePrincipal = Math.max(50000, Number(planForm.min_order_amount) || 50000);
  const sampleMonthly = calcMonthlySample(
    samplePrincipal,
    planForm.tenure_months,
    planForm.annual_interest_rate,
    planForm.is_no_cost
  );
  const hasFilters = offerFilter !== 'all' || providerFilter !== 'all' || search.trim().length > 0;

  return (
    <div className="space-y-5">
      {/* Executive Header */}
      <motion.div
        initial={reduceMotion ? false : { opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={SPRING_SETTLE}
        className="flex flex-wrap items-end justify-between gap-4"
      >
        <div>
          <h1 className="font-display text-[32px] font-semibold leading-none tracking-[-0.038em] text-ink">
            EMI Plans
          </h1>
          <p className="mt-1.5 text-[14px] text-ink-muted">
            Manage bank providers, No-Cost offers, tenures, interest rates, and fees.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setProviderForm(EMPTY_PROVIDER);
              setProviderModal(true);
            }}
            className="liquid-pill inline-flex min-h-10.5 cursor-pointer items-center gap-1.5 rounded-full px-4 text-[13px] font-medium text-ink hover:bg-white"
          >
            <Building2 className="h-3.5 w-3.5 text-ink-muted" aria-hidden="true" />
            Add provider
          </button>

          <motion.button
            type="button"
            onClick={openNewPlan}
            disabled={providers.length === 0}
            whileHover={reduceMotion ? undefined : { y: -1, scale: 1.02 }}
            whileTap={reduceMotion ? undefined : { scale: 0.95 }}
            transition={SPRING_GLASS_BOUNCE}
            className="inline-flex min-h-10.5 cursor-pointer items-center gap-1.5 rounded-full bg-brand px-5 text-[13.5px] font-semibold text-white transition-colors hover:bg-brand-hover disabled:opacity-50"
          >
            <Plus className="h-4 w-4" strokeWidth={2.2} aria-hidden="true" />
            New EMI plan
          </motion.button>
        </div>
      </motion.div>

      {/* Summary Bento Strip */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <motion.div
          initial={reduceMotion ? false : { opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={SPRING_SETTLE}
          className="rounded-[24px] bg-black p-5 text-white shadow-[0_22px_52px_-30px_rgba(0,0,0,0.55)]"
        >
          <span className="flex items-center justify-between text-[12px] font-medium text-white/55">
            <span>Active plans</span>
            <Percent className="h-4 w-4 text-white/40" strokeWidth={1.75} aria-hidden="true" />
          </span>
          <p className="mt-3 font-display text-[clamp(1.6rem,2.5vw,2rem)] font-semibold leading-none tracking-[-0.035em] text-white tabular-nums">
            {loading ? '—' : stats.active.toLocaleString('en-IN')}
          </p>
          <p className="mt-2 text-[11.5px] text-white/42 tabular-nums">
            {loading ? 'Loading...' : `${stats.all} configured plans`}
          </p>
        </motion.div>

        {[
          {
            label: 'No-Cost EMI',
            value: stats.no_cost,
            sub: 'Zero-interest offers',
            icon: Sparkles,
            tone: 'text-ok',
            filterKey: 'no_cost',
          },
          {
            label: 'Standard EMI',
            value: stats.standard,
            sub: 'Interest-bearing plans',
            icon: CreditCard,
            tone: 'text-brand',
            filterKey: 'standard',
          },
          {
            label: 'Bank providers',
            value: stats.providers,
            sub: 'Cards & cardless lenders',
            icon: Building2,
            tone: 'text-ink',
            filterKey: 'all',
          },
        ].map((item, idx) => {
          const Icon = item.icon;
          return (
            <motion.button
              key={item.label}
              type="button"
              onClick={() => setOfferFilter((prev) => (prev === item.filterKey ? 'all' : item.filterKey))}
              initial={reduceMotion ? false : { opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              whileHover={reduceMotion ? undefined : { y: -2, scale: 1.01 }}
              whileTap={reduceMotion ? undefined : { scale: 0.975 }}
              transition={{
                opacity: { ...SPRING_SETTLE, delay: 0.05 + idx * 0.045 },
                y: { ...SPRING_SETTLE, delay: 0.05 + idx * 0.045 },
                scale: SPRING_GLASS_BOUNCE,
              }}
              className="flex cursor-pointer flex-col items-start justify-between rounded-[24px] border border-black/[0.06] bg-surface p-5 text-left shadow-[0_14px_34px_-28px_rgba(0,0,0,0.18)] transition-colors hover:border-black/[0.14]"
            >
              <span className="flex w-full items-center justify-between text-[12px] font-medium text-ink-muted">
                <span>{item.label}</span>
                <Icon className="h-4 w-4 text-ink-subtle" strokeWidth={1.75} aria-hidden="true" />
              </span>
              <p className={`mt-3 font-display text-[28px] font-semibold leading-none tracking-[-0.03em] tabular-nums ${item.tone}`}>
                {loading ? '—' : item.value.toLocaleString('en-IN')}
              </p>
              <p className="mt-2 text-[11.5px] text-ink-subtle">{item.sub}</p>
            </motion.button>
          );
        })}
      </div>

      {/* Interactive Provider Filter Chips */}
      {providers.length > 0 && (
        <div className="no-scrollbar flex gap-2 overflow-x-auto pb-0.5 md:flex-wrap">
          <button
            type="button"
            onClick={() => setProviderFilter('all')}
            className={`min-h-9 shrink-0 cursor-pointer rounded-full px-3.5 text-[12.5px] font-medium transition-colors ${
              providerFilter === 'all'
                ? 'bg-black text-white shadow-sm'
                : 'border border-black/[0.06] bg-surface text-ink-muted hover:text-ink'
            }`}
          >
            All providers
          </button>
          {providers.map((p) => {
            const active = providerFilter === String(p.provider_id);
            return (
              <button
                key={p.provider_id}
                type="button"
                onClick={() => setProviderFilter(active ? 'all' : String(p.provider_id))}
                className={`inline-flex min-h-9 shrink-0 cursor-pointer items-center gap-2 rounded-full px-3.5 text-[12.5px] transition-colors ${
                  active
                    ? 'bg-black text-white shadow-sm'
                    : 'border border-black/[0.06] bg-surface text-ink hover:border-black/[0.14]'
                }`}
              >
                <span className="font-semibold">{p.provider_name}</span>
                <span className={`text-[11px] capitalize ${active ? 'text-white/65' : 'text-ink-muted'}`}>
                  {String(p.provider_type || '').replace('_', ' ')}
                </span>
              </button>
            );
          })}
        </div>
      )}

      {/* Plans Ledger */}
      <motion.section
        initial={reduceMotion ? false : { opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ ...SPRING_GLASS_CARD, delay: 0.12 }}
        className="overflow-hidden rounded-[26px] border border-black/[0.06] bg-surface shadow-[0_20px_50px_-36px_rgba(0,0,0,0.18)]"
      >
        <div className="flex flex-col gap-3 border-b border-black/[0.06] p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
          <div className="flex gap-1.5">
            {OFFER_FILTERS.map((f) => {
              const active = offerFilter === f.key;
              const count = stats[f.key] || 0;
              return (
                <button
                  key={f.key}
                  type="button"
                  onClick={() => setOfferFilter(f.key)}
                  className={`relative flex min-h-8.5 shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-full px-3 text-[12px] font-medium transition-colors ${
                    active ? 'text-white' : 'bg-canvas/85 text-ink-muted hover:bg-canvas hover:text-ink'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="emi-offer-pill"
                      transition={reduceMotion ? { duration: 0.14 } : SPRING_GLASS_BOUNCE}
                      aria-hidden="true"
                      className="absolute inset-0 rounded-full bg-black shadow-sm"
                    />
                  )}
                  <span className="relative z-10">{f.label}</span>
                  {(f.key === 'all' || count > 0) && (
                    <span
                      className={`relative z-10 rounded-full px-1.5 py-0.5 text-[10.5px] font-semibold leading-none tabular-nums ${
                        active ? 'bg-white/20 text-white' : 'bg-black/[0.06] text-ink-muted'
                      }`}
                    >
                      {count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          <div className="relative w-full sm:w-64">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-subtle"
              aria-hidden="true"
            />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search provider or label..."
              aria-label="Search EMI plans"
              className="h-10 w-full rounded-full border border-black/[0.08] bg-canvas pl-10 pr-9 text-[13.5px] text-ink placeholder:text-ink-subtle transition-all focus:border-brand focus:bg-white focus:outline-none focus:ring-3 focus:ring-brand/12"
            />
            <AnimatePresence>
              {search && (
                <motion.button
                  type="button"
                  onClick={() => setSearch('')}
                  aria-label="Clear search"
                  initial={reduceMotion ? false : { opacity: 0, scale: 0.7 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={reduceMotion ? false : { opacity: 0, scale: 0.7 }}
                  transition={SPRING_GLASS_BOUNCE}
                  className="absolute right-2 top-1/2 flex h-6 w-6 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full bg-black/[0.08] text-ink-muted hover:bg-black hover:text-white"
                >
                  <X className="h-3 w-3" aria-hidden="true" />
                </motion.button>
              )}
            </AnimatePresence>
          </div>
        </div>

        {loading ? (
          <div className="divide-y divide-black/[0.05] p-5">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="flex items-center justify-between gap-4 py-3.5">
                <div className="space-y-1.5">
                  <div className="h-3.5 w-36 animate-pulse rounded-md bg-black/[0.06]" />
                  <div className="h-3 w-48 animate-pulse rounded-md bg-black/[0.04]" />
                </div>
                <div className="h-6 w-20 animate-pulse rounded-full bg-black/[0.05]" />
              </div>
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-canvas text-ink-subtle">
              <Percent className="h-5.5 w-5.5" strokeWidth={1.7} aria-hidden="true" />
            </span>
            <p className="mt-4 font-display text-[17px] font-semibold text-ink">
              {hasFilters ? 'No matching EMI plans' : 'No EMI plans configured'}
            </p>
            <p className="mt-1 text-[13.5px] text-ink-muted">
              {hasFilters
                ? 'Try clearing your filters or selecting another provider.'
                : 'Add a provider and configure your first monthly installment plan.'}
            </p>
            {hasFilters && (
              <button
                type="button"
                onClick={() => {
                  setOfferFilter('all');
                  setProviderFilter('all');
                  setSearch('');
                }}
                className="btn-press mt-5 inline-flex min-h-10 cursor-pointer items-center rounded-full bg-black px-5 text-[13px] font-semibold text-white hover:bg-ink-hover"
              >
                Show all plans
              </button>
            )}
          </div>
        ) : (
          <>
            {/* Desktop Table */}
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full text-left text-[14px]">
                <thead className="bg-canvas/75 text-[12px] font-medium text-ink-muted">
                  <tr>
                    <th className="px-6 py-3">Provider / Label</th>
                    <th className="px-4 py-3 text-center">Tenure</th>
                    <th className="px-4 py-3">Offer</th>
                    <th className="px-4 py-3 text-right">Interest</th>
                    <th className="px-4 py-3 text-right">Fee</th>
                    <th className="px-4 py-3 text-right">Min order</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-6 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-black/[0.05]">
                  {filtered.map((p, idx) => (
                    <motion.tr
                      key={p.plan_id}
                      initial={reduceMotion ? false : { opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={
                        reduceMotion
                          ? { duration: 0.1 }
                          : { ...SPRING_SETTLE, delay: Math.min(idx * 0.025, 0.2) }
                      }
                      className="group transition-colors hover:bg-canvas/65"
                    >
                      <td className="px-6 py-3.5">
                        <p className="font-semibold text-ink">{p.provider_name}</p>
                        <p className="text-[12.5px] text-ink-muted">{p.label || `${p.tenure_months}M plan`}</p>
                      </td>
                      <td className="px-4 py-3.5 text-center">
                        <span className="inline-flex rounded-full bg-canvas px-2.5 py-0.5 text-[12.5px] font-semibold text-ink tabular-nums group-hover:bg-white">
                          {p.tenure_months} mo
                        </span>
                      </td>
                      <td className="px-4 py-3.5">
                        {p.is_no_cost ? (
                          <span className="inline-flex rounded-full bg-ok-soft px-2.5 py-0.5 text-[12px] font-semibold text-ok">
                            No-Cost
                          </span>
                        ) : (
                          <span className="inline-flex rounded-full bg-canvas px-2.5 py-0.5 text-[12px] font-medium text-ink-muted">
                            Standard
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3.5 text-right font-medium text-ink tabular-nums">
                        {p.annual_interest_rate}%
                      </td>
                      <td className="px-4 py-3.5 text-right text-ink-muted tabular-nums">
                        {formatINR(p.processing_fee)}
                      </td>
                      <td className="px-4 py-3.5 text-right font-medium text-ink tabular-nums">
                        {formatINR(p.min_order_amount)}
                      </td>
                      <td className="px-4 py-3.5">
                        <StatusBadge status={p.is_active ? 'Active' : 'Inactive'} />
                      </td>
                      <td className="px-6 py-3.5 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => openEditPlan(p)}
                            aria-label={`Edit ${p.label || p.provider_name}`}
                            className="inline-flex h-8.5 w-8.5 cursor-pointer items-center justify-center rounded-full bg-canvas text-ink-muted transition-colors hover:bg-black hover:text-white"
                          >
                            <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(p)}
                            aria-label={`Delete ${p.label || p.provider_name}`}
                            className="inline-flex h-8.5 w-8.5 cursor-pointer items-center justify-center rounded-full bg-canvas text-ink-muted transition-colors hover:bg-danger-soft hover:text-danger"
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        </div>
                      </td>
                    </motion.tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile Card Stack */}
            <div className="divide-y divide-black/[0.06] md:hidden">
              {filtered.map((p) => (
                <div key={p.plan_id} className="space-y-2.5 p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="font-semibold text-ink">{p.provider_name}</p>
                      <p className="text-[12.5px] text-ink-muted">{p.label || `${p.tenure_months}M plan`}</p>
                    </div>
                    <StatusBadge status={p.is_active ? 'Active' : 'Inactive'} />
                  </div>
                  <div className="flex items-center justify-between gap-3 text-[12.5px] text-ink-muted tabular-nums">
                    <span>
                      <strong className="text-ink">{p.tenure_months} mo</strong> · {p.annual_interest_rate}% · Min{' '}
                      {formatINR(p.min_order_amount)}
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => openEditPlan(p)}
                        aria-label={`Edit ${p.label || p.provider_name}`}
                        className="flex h-8 w-8 items-center justify-center rounded-full bg-canvas text-ink-muted hover:bg-black hover:text-white"
                      >
                        <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(p)}
                        aria-label={`Delete ${p.label || p.provider_name}`}
                        className="flex h-8 w-8 items-center justify-center rounded-full bg-canvas text-ink-muted hover:bg-danger-soft hover:text-danger"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </motion.section>

      {/* Create / Edit EMI Plan Modal */}
      <Modal
        open={planModal}
        onClose={() => setPlanModal(false)}
        title={planForm.plan_id ? 'Edit EMI plan' : 'Create EMI plan'}
        maxWidth="max-w-lg"
      >
        <form onSubmit={handleSavePlan} className="space-y-4">
          {/* Live Sample Installment Preview */}
          <div className="flex items-center justify-between gap-4 rounded-[20px] bg-black p-4 text-white">
            <div>
              <p className="text-[11.5px] font-medium text-white/55">
                Sample on {formatINR(samplePrincipal)}
              </p>
              <p className="mt-1 font-display text-[22px] font-semibold leading-none tabular-nums">
                {formatINR(sampleMonthly)}
                <span className="text-[13px] font-normal text-white/55"> / mo</span>
              </p>
            </div>
            <span className="rounded-full bg-white px-3 py-1.5 text-[12px] font-semibold text-black">
              {planForm.tenure_months} mo · {planForm.is_no_cost ? 'No-Cost' : `${planForm.annual_interest_rate}%`}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-[12.5px] font-medium text-ink-muted">Provider</label>
              <select
                value={planForm.provider_id}
                onChange={(e) => setPlanForm((f) => ({ ...f, provider_id: e.target.value }))}
                className="h-11 w-full rounded-2xl border border-black/10 bg-canvas px-3.5 text-[14px] focus:border-brand focus:bg-white focus:outline-none"
              >
                {providers.map((p) => (
                  <option key={p.provider_id} value={p.provider_id}>
                    {p.provider_name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-[12.5px] font-medium text-ink-muted">Tenure</label>
              <select
                value={planForm.tenure_months}
                onChange={(e) => setPlanForm((f) => ({ ...f, tenure_months: Number(e.target.value) }))}
                className="h-11 w-full rounded-2xl border border-black/10 bg-canvas px-3.5 text-[14px] focus:border-brand focus:bg-white focus:outline-none"
              >
                {TENURES.map((t) => (
                  <option key={t} value={t}>
                    {t} months
                  </option>
                ))}
              </select>
            </div>
            <div className="col-span-2">
              <label className="mb-1 block text-[12.5px] font-medium text-ink-muted">Display label</label>
              <input
                value={planForm.label}
                onChange={(e) => setPlanForm((f) => ({ ...f, label: e.target.value }))}
                placeholder="HDFC 6M No-Cost EMI"
                className="h-11 w-full rounded-2xl border border-black/10 bg-canvas px-3.5 text-[14px] focus:border-brand focus:bg-white focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-[12.5px] font-medium text-ink-muted">Annual rate (%)</label>
              <input
                type="number"
                step="0.25"
                min="0"
                max="48"
                disabled={planForm.is_no_cost}
                value={planForm.is_no_cost ? '0' : planForm.annual_interest_rate}
                onChange={(e) => setPlanForm((f) => ({ ...f, annual_interest_rate: e.target.value }))}
                className="h-11 w-full rounded-2xl border border-black/10 bg-canvas px-3.5 text-[14px] tabular-nums focus:border-brand focus:bg-white focus:outline-none disabled:opacity-50"
              />
            </div>
            <div>
              <label className="mb-1 block text-[12.5px] font-medium text-ink-muted">Processing fee (₹)</label>
              <input
                type="number"
                min="0"
                value={planForm.processing_fee}
                onChange={(e) => setPlanForm((f) => ({ ...f, processing_fee: e.target.value }))}
                className="h-11 w-full rounded-2xl border border-black/10 bg-canvas px-3.5 text-[14px] tabular-nums focus:border-brand focus:bg-white focus:outline-none"
              />
            </div>
            <div className="col-span-2">
              <label className="mb-1 block text-[12.5px] font-medium text-ink-muted">Minimum order amount (₹)</label>
              <input
                type="number"
                min="0"
                value={planForm.min_order_amount}
                onChange={(e) => setPlanForm((f) => ({ ...f, min_order_amount: e.target.value }))}
                className="h-11 w-full rounded-2xl border border-black/10 bg-canvas px-3.5 text-[14px] tabular-nums focus:border-brand focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <button
              type="button"
              role="switch"
              aria-checked={planForm.is_no_cost}
              onClick={() => setPlanForm((f) => ({ ...f, is_no_cost: !f.is_no_cost }))}
              className="flex cursor-pointer items-center justify-between rounded-2xl bg-canvas px-4 py-2.5 text-left"
            >
              <span className="text-[13px] font-semibold text-ink">No-Cost EMI</span>
              <span
                className={`relative inline-flex h-5.5 w-10 shrink-0 rounded-full p-0.5 transition-colors ${
                  planForm.is_no_cost ? 'bg-black' : 'bg-black/20'
                }`}
              >
                <span
                  className={`h-4.5 w-4.5 rounded-full bg-white shadow-sm transition-transform ${
                    planForm.is_no_cost ? 'translate-x-4.5' : 'translate-x-0'
                  }`}
                />
              </span>
            </button>
            <button
              type="button"
              role="switch"
              aria-checked={planForm.is_active}
              onClick={() => setPlanForm((f) => ({ ...f, is_active: !f.is_active }))}
              className="flex cursor-pointer items-center justify-between rounded-2xl bg-canvas px-4 py-2.5 text-left"
            >
              <span className="text-[13px] font-semibold text-ink">Active</span>
              <span
                className={`relative inline-flex h-5.5 w-10 shrink-0 rounded-full p-0.5 transition-colors ${
                  planForm.is_active ? 'bg-black' : 'bg-black/20'
                }`}
              >
                <span
                  className={`h-4.5 w-4.5 rounded-full bg-white shadow-sm transition-transform ${
                    planForm.is_active ? 'translate-x-4.5' : 'translate-x-0'
                  }`}
                />
              </span>
            </button>
          </div>

          <div className="flex justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={() => setPlanModal(false)}
              className="btn-press min-h-10.5 cursor-pointer rounded-full bg-canvas px-4 text-[13.5px] font-medium text-ink hover:bg-surface-sunk"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={savingPlan}
              className="btn-press min-h-10.5 cursor-pointer rounded-full bg-brand px-5 text-[13.5px] font-semibold text-white hover:bg-brand-hover disabled:opacity-50"
            >
              {savingPlan ? 'Saving...' : 'Save plan'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Add Provider Modal */}
      <Modal
        open={providerModal}
        onClose={() => setProviderModal(false)}
        title="Add EMI provider"
        maxWidth="max-w-md"
      >
        <form onSubmit={handleSaveProvider} className="space-y-4">
          <div>
            <label className="mb-1 block text-[12.5px] font-medium text-ink-muted">Provider name</label>
            <input
              required
              placeholder="e.g. HDFC Bank"
              value={providerForm.provider_name}
              onChange={(e) => setProviderForm((f) => ({ ...f, provider_name: e.target.value }))}
              className="h-11 w-full rounded-2xl border border-black/10 bg-canvas px-3.5 text-[14px] focus:border-brand focus:bg-white focus:outline-none"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-[12.5px] font-medium text-ink-muted">Code</label>
              <input
                required
                placeholder="HDFC_CC"
                value={providerForm.provider_code}
                onChange={(e) =>
                  setProviderForm((f) => ({ ...f, provider_code: e.target.value.toUpperCase() }))
                }
                className="h-11 w-full rounded-2xl border border-black/10 bg-canvas px-3.5 font-mono text-[13px] focus:border-brand focus:bg-white focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-[12.5px] font-medium text-ink-muted">Type</label>
              <select
                value={providerForm.provider_type}
                onChange={(e) => setProviderForm((f) => ({ ...f, provider_type: e.target.value }))}
                className="h-11 w-full rounded-2xl border border-black/10 bg-canvas px-3.5 text-[14px] focus:border-brand focus:bg-white focus:outline-none"
              >
                <option value="credit_card">Credit card</option>
                <option value="debit_card">Debit card</option>
                <option value="cardless">Cardless</option>
              </select>
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={() => setProviderModal(false)}
              className="btn-press min-h-10.5 cursor-pointer rounded-full bg-canvas px-4 text-[13.5px] font-medium text-ink hover:bg-surface-sunk"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={savingProvider}
              className="btn-press min-h-10.5 cursor-pointer rounded-full bg-brand px-5 text-[13.5px] font-semibold text-white hover:bg-brand-hover disabled:opacity-50"
            >
              {savingProvider ? 'Saving...' : 'Add provider'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDeletePlan}
        title={`Remove "${deleteTarget?.label || deleteTarget?.provider_name}"?`}
        description="Customers will no longer see this tenure option during checkout."
        confirmLabel="Remove plan"
        tone="danger"
      />
    </div>
  );
}
