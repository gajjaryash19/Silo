import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  Check,
  Clock,
  Copy,
  PauseCircle,
  Pencil,
  Plus,
  Search,
  Tag,
  Ticket,
  Trash2,
  X,
} from 'lucide-react';
import { api } from '@/services/apiClient';
import { formatDate, formatINR } from '@/utils/format';
import { SPRING_GLASS_BOUNCE, SPRING_GLASS_CARD } from '@/utils/animations';
import { useToast } from '@/contexts/ToastContext';
import { Modal } from '@/components/ui/Modal';
import { ConfirmModal } from '@/components/ui/ConfirmDialog';
import { StatusBadge } from '@/components/ui/StatusBadge';

const SPRING_SETTLE = { type: 'spring', stiffness: 320, damping: 32, mass: 0.85 };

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

const FILTERS = [
  { key: 'all', label: 'All' },
  { key: 'active', label: 'Active' },
  { key: 'inactive', label: 'Inactive' },
  { key: 'expired', label: 'Expired' },
];

function isExpired(coupon) {
  if (!coupon.expires_at) return false;
  const end = new Date(`${coupon.expires_at.slice(0, 10)}T23:59:59`);
  return !Number.isNaN(end.getTime()) && end.getTime() < Date.now();
}

export function AdminPromotionsPage() {
  const { showToast } = useToast();
  const reduceMotion = useReducedMotion();

  const [coupons, setCoupons] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [copiedId, setCopiedId] = useState(null);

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

  const stats = useMemo(() => {
    let active = 0;
    let inactive = 0;
    let expired = 0;
    let redemptions = 0;
    for (const c of coupons) {
      redemptions += Number(c.used_count) || 0;
      if (isExpired(c)) expired += 1;
      else if (c.is_active) active += 1;
      else inactive += 1;
    }
    return { all: coupons.length, active, inactive, expired, redemptions };
  }, [coupons]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return coupons.filter((c) => {
      const exp = isExpired(c);
      if (filter === 'active' && (!c.is_active || exp)) return false;
      if (filter === 'inactive' && (c.is_active || exp)) return false;
      if (filter === 'expired' && !exp) return false;
      if (!q) return true;
      return (
        String(c.code || '').toLowerCase().includes(q) ||
        String(c.title || '').toLowerCase().includes(q) ||
        String(c.description || '').toLowerCase().includes(q)
      );
    });
  }, [coupons, filter, search]);

  const copyCode = (coupon) => {
    navigator.clipboard?.writeText(coupon.code).catch(() => {});
    setCopiedId(coupon.coupon_id);
    showToast(`Copied ${coupon.code}`, 'info');
    window.setTimeout(() => setCopiedId((id) => (id === coupon.coupon_id ? null : id)), 1400);
  };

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
      showToast(form.coupon_id ? 'Coupon updated' : 'Coupon created', 'success');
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

  const hasFilters = filter !== 'all' || search.trim().length > 0;
  const previewDiscount =
    form.discount_type === 'percent'
      ? `${form.discount_value || 0}% OFF`
      : `${formatINR(Number(form.discount_value) || 0)} OFF`;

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
            Promotions
          </h1>
          <p className="mt-1.5 text-[14px] text-ink-muted">
            Create discount codes, configure minimums, and track redemptions.
          </p>
        </div>

        <motion.button
          type="button"
          onClick={() => {
            setForm(EMPTY_FORM);
            setModalOpen(true);
          }}
          whileHover={reduceMotion ? undefined : { y: -1, scale: 1.02 }}
          whileTap={reduceMotion ? undefined : { scale: 0.95 }}
          transition={SPRING_GLASS_BOUNCE}
          className="inline-flex min-h-10.5 cursor-pointer items-center gap-1.5 rounded-full bg-brand px-5 text-[13.5px] font-semibold text-white transition-colors hover:bg-brand-hover"
        >
          <Plus className="h-4 w-4" strokeWidth={2.2} aria-hidden="true" />
          New coupon
        </motion.button>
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
            <span>Active coupons</span>
            <Tag className="h-4 w-4 text-white/40" strokeWidth={1.75} aria-hidden="true" />
          </span>
          <p className="mt-3 font-display text-[clamp(1.6rem,2.5vw,2rem)] font-semibold leading-none tracking-[-0.035em] text-white tabular-nums">
            {loading ? '—' : stats.active.toLocaleString('en-IN')}
          </p>
          <p className="mt-2 text-[11.5px] text-white/42 tabular-nums">
            {loading ? 'Loading...' : `${stats.all} total codes`}
          </p>
        </motion.div>

        {[
          {
            label: 'Total redemptions',
            value: stats.redemptions,
            sub: 'Uses across all orders',
            icon: Ticket,
            tone: 'text-brand',
            filterKey: 'all',
          },
          {
            label: 'Paused',
            value: stats.inactive,
            sub: 'Disabled manually',
            icon: PauseCircle,
            tone: 'text-ink',
            filterKey: 'inactive',
          },
          {
            label: 'Expired',
            value: stats.expired,
            sub: 'Past end date',
            icon: Clock,
            tone: stats.expired > 0 ? 'text-danger' : 'text-ink',
            filterKey: 'expired',
          },
        ].map((item, idx) => {
          const Icon = item.icon;
          return (
            <motion.button
              key={item.label}
              type="button"
              onClick={() => setFilter((prev) => (prev === item.filterKey ? 'all' : item.filterKey))}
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

      {/* Coupons Ledger */}
      <motion.section
        initial={reduceMotion ? false : { opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ ...SPRING_GLASS_CARD, delay: 0.12 }}
        className="overflow-hidden rounded-[26px] border border-black/[0.06] bg-surface shadow-[0_20px_50px_-36px_rgba(0,0,0,0.18)]"
      >
        <div className="flex flex-col gap-3 border-b border-black/[0.06] p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
          <div className="no-scrollbar flex gap-1.5 overflow-x-auto pb-0.5 md:flex-wrap md:overflow-visible">
            {FILTERS.map((f) => {
              const active = filter === f.key;
              const count = stats[f.key] || 0;
              return (
                <button
                  key={f.key}
                  type="button"
                  onClick={() => setFilter(f.key)}
                  className={`relative flex min-h-8.5 shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-full px-3 text-[12px] font-medium transition-colors ${
                    active ? 'text-white' : 'bg-canvas/85 text-ink-muted hover:bg-canvas hover:text-ink'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="promo-filter-pill"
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
              placeholder="Search code or title..."
              aria-label="Search coupons"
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
                  <div className="h-5 w-28 animate-pulse rounded-full bg-black/[0.06]" />
                  <div className="h-3 w-44 animate-pulse rounded-md bg-black/[0.04]" />
                </div>
                <div className="h-6 w-20 animate-pulse rounded-full bg-black/[0.05]" />
              </div>
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-canvas text-ink-subtle">
              <Tag className="h-5.5 w-5.5" strokeWidth={1.7} aria-hidden="true" />
            </span>
            <p className="mt-4 font-display text-[17px] font-semibold text-ink">
              {hasFilters ? 'No matching coupons' : 'No coupons created yet'}
            </p>
            <p className="mt-1 text-[13.5px] text-ink-muted">
              {hasFilters
                ? 'Try clearing your search or switching status pills.'
                : 'Launch your first discount campaign with a custom code.'}
            </p>
            {hasFilters ? (
              <button
                type="button"
                onClick={() => {
                  setFilter('all');
                  setSearch('');
                }}
                className="btn-press mt-5 inline-flex min-h-10 cursor-pointer items-center rounded-full bg-black px-5 text-[13px] font-semibold text-white hover:bg-ink-hover"
              >
                Show all coupons
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setForm(EMPTY_FORM);
                  setModalOpen(true);
                }}
                className="btn-press mt-5 inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-full bg-brand px-5 text-[13px] font-semibold text-white hover:bg-brand-hover"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                New coupon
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
                    <th className="px-6 py-3">Code / Campaign</th>
                    <th className="px-4 py-3">Discount</th>
                    <th className="px-4 py-3 text-right">Min order</th>
                    <th className="px-4 py-3">Redemptions</th>
                    <th className="px-4 py-3">Expires</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-6 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-black/[0.05]">
                  {filtered.map((c, idx) => {
                    const exp = isExpired(c);
                    const pct = c.usage_limit
                      ? Math.min(100, Math.round(((Number(c.used_count) || 0) / c.usage_limit) * 100))
                      : null;
                    return (
                      <motion.tr
                        key={c.coupon_id}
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
                          <button
                            type="button"
                            onClick={() => copyCode(c)}
                            title="Click to copy code"
                            className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-canvas px-2.5 py-1 font-mono text-[12.5px] font-semibold text-ink transition-colors hover:bg-black hover:text-white"
                          >
                            <span>{c.code}</span>
                            {copiedId === c.coupon_id ? (
                              <Check className="h-3 w-3 text-ok" aria-hidden="true" />
                            ) : (
                              <Copy className="h-3 w-3 opacity-50" aria-hidden="true" />
                            )}
                          </button>
                          <p className="mt-1 text-[12.5px] text-ink-muted">{c.title}</p>
                        </td>
                        <td className="px-4 py-3.5 tabular-nums">
                          <p className="font-semibold text-ink">
                            {c.discount_type === 'percent'
                              ? `${c.discount_value}% off`
                              : `${formatINR(c.discount_value)} flat`}
                          </p>
                          {c.max_discount_amount ? (
                            <p className="text-[11.5px] text-ink-muted">
                              Cap {formatINR(c.max_discount_amount)}
                            </p>
                          ) : null}
                        </td>
                        <td className="px-4 py-3.5 text-right font-medium text-ink tabular-nums">
                          {Number(c.min_order_amount) > 0 ? formatINR(c.min_order_amount) : 'None'}
                        </td>
                        <td className="px-4 py-3.5 tabular-nums">
                          <p className="text-[13px] font-medium text-ink">
                            {c.used_count} / {c.usage_limit ?? '∞'}
                          </p>
                          {pct !== null && (
                            <div className="mt-1.5 h-1.5 w-24 overflow-hidden rounded-full bg-canvas">
                              <div
                                style={{ width: `${pct}%` }}
                                className={`h-full rounded-full ${pct >= 90 ? 'bg-danger' : 'bg-black'}`}
                              />
                            </div>
                          )}
                        </td>
                        <td className="px-4 py-3.5 text-[13px] tabular-nums">
                          {c.expires_at ? (
                            <span className={exp ? 'font-medium text-danger' : 'text-ink-muted'}>
                              {formatDate(c.expires_at)}
                            </span>
                          ) : (
                            <span className="text-ink-subtle">No expiry</span>
                          )}
                        </td>
                        <td className="px-4 py-3.5">
                          {exp ? (
                        <span className="inline-flex rounded-full bg-danger-soft px-2.5 py-0.5 text-[12px] font-semibold text-danger">
                          Expired
                        </span>
                      ) : (
                        <StatusBadge status={c.is_active ? 'Active' : 'Inactive'} />
                      )}
                        </td>
                        <td className="px-6 py-3.5 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => openEdit(c)}
                              aria-label={`Edit ${c.code}`}
                              className="inline-flex h-8.5 w-8.5 cursor-pointer items-center justify-center rounded-full bg-canvas text-ink-muted transition-colors hover:bg-black hover:text-white"
                            >
                              <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeleteTarget(c)}
                              aria-label={`Delete ${c.code}`}
                              className="inline-flex h-8.5 w-8.5 cursor-pointer items-center justify-center rounded-full bg-canvas text-ink-muted transition-colors hover:bg-danger-soft hover:text-danger"
                            >
                              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                          </div>
                        </td>
                      </motion.tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile Coupon Cards */}
            <div className="divide-y divide-black/[0.06] md:hidden">
              {filtered.map((c) => {
                const exp = isExpired(c);
                return (
                  <div key={c.coupon_id} className="space-y-2.5 p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <button
                          type="button"
                          onClick={() => copyCode(c)}
                          className="inline-flex items-center gap-1.5 rounded-full bg-canvas px-2.5 py-1 font-mono text-[12.5px] font-semibold text-ink"
                        >
                          {c.code}
                          {copiedId === c.coupon_id ? (
                            <Check className="h-3 w-3 text-ok" aria-hidden="true" />
                          ) : (
                            <Copy className="h-3 w-3 opacity-50" aria-hidden="true" />
                          )}
                        </button>
                        <p className="mt-1 text-[13px] font-medium text-ink">{c.title}</p>
                      </div>
                      {exp ? (
                        <span className="inline-flex rounded-full bg-danger-soft px-2.5 py-0.5 text-[12px] font-semibold text-danger">
                          Expired
                        </span>
                      ) : (
                        <StatusBadge status={c.is_active ? 'Active' : 'Inactive'} />
                      )}
                    </div>
                    <div className="flex items-center justify-between gap-3 text-[12.5px] text-ink-muted tabular-nums">
                      <span>
                        <strong className="text-ink">
                          {c.discount_type === 'percent' ? `${c.discount_value}%` : formatINR(c.discount_value)}
                        </strong>{' '}
                        · Used {c.used_count}/{c.usage_limit ?? '∞'}
                      </span>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openEdit(c)}
                          aria-label={`Edit ${c.code}`}
                          className="flex h-8 w-8 items-center justify-center rounded-full bg-canvas text-ink-muted hover:bg-black hover:text-white"
                        >
                          <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(c)}
                          aria-label={`Delete ${c.code}`}
                          className="flex h-8 w-8 items-center justify-center rounded-full bg-canvas text-ink-muted hover:bg-danger-soft hover:text-danger"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </motion.section>

      {/* Create / Edit Coupon Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={form.coupon_id ? 'Edit coupon' : 'Create coupon'}
        maxWidth="max-w-lg"
      >
        <form onSubmit={handleSave} className="space-y-4">
          {/* Live Ticket Preview */}
          <div className="flex items-center justify-between gap-4 rounded-[20px] bg-black p-4 text-white">
            <div className="min-w-0">
              <p className="font-mono text-[16px] font-semibold tracking-[0.06em]">
                {form.code.trim() || 'SILO10'}
              </p>
              <p className="mt-0.5 truncate text-[12px] text-white/55">
                {form.title.trim() || 'Campaign title'}
                {Number(form.min_order_amount) > 0
                  ? ` · Min ${formatINR(Number(form.min_order_amount))}`
                  : ''}
              </p>
            </div>
            <span className="shrink-0 rounded-full bg-white px-3 py-1.5 font-display text-[13px] font-semibold text-black tabular-nums">
              {previewDiscount}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-[12.5px] font-medium text-ink-muted">Code</label>
              <input
                required
                value={form.code}
                onChange={(e) => setForm((f) => ({ ...f, code: e.target.value.toUpperCase() }))}
                placeholder="SILO10"
                className="h-11 w-full rounded-2xl border border-black/10 bg-canvas px-3.5 font-mono text-[13.5px] focus:border-brand focus:bg-white focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-[12.5px] font-medium text-ink-muted">Type</label>
              <select
                value={form.discount_type}
                onChange={(e) => setForm((f) => ({ ...f, discount_type: e.target.value }))}
                className="h-11 w-full rounded-2xl border border-black/10 bg-canvas px-3.5 text-[14px] focus:border-brand focus:bg-white focus:outline-none"
              >
                <option value="percent">Percentage (%)</option>
                <option value="fixed">Flat amount (₹)</option>
              </select>
            </div>
            <div className="col-span-2">
              <label className="mb-1 block text-[12.5px] font-medium text-ink-muted">Title</label>
              <input
                required
                value={form.title}
                onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
                placeholder="e.g. Festive flagship offer"
                className="h-11 w-full rounded-2xl border border-black/10 bg-canvas px-3.5 text-[14px] focus:border-brand focus:bg-white focus:outline-none"
              />
            </div>
            <div className="col-span-2">
              <label className="mb-1 block text-[12.5px] font-medium text-ink-muted">
                Description <span className="font-normal text-ink-subtle">(optional)</span>
              </label>
              <input
                value={form.description}
                onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                placeholder="Short eligibility note for checkout"
                className="h-11 w-full rounded-2xl border border-black/10 bg-canvas px-3.5 text-[14px] focus:border-brand focus:bg-white focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-[12.5px] font-medium text-ink-muted">
                Value ({form.discount_type === 'percent' ? '% max 90' : '₹'})
              </label>
              <input
                type="number"
                step="0.01"
                min="0.01"
                max={form.discount_type === 'percent' ? 90 : undefined}
                required
                value={form.discount_value}
                onChange={(e) => setForm((f) => ({ ...f, discount_value: e.target.value }))}
                className="h-11 w-full rounded-2xl border border-black/10 bg-canvas px-3.5 text-[14px] tabular-nums focus:border-brand focus:bg-white focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-[12.5px] font-medium text-ink-muted">Max discount (₹)</label>
              <input
                type="number"
                value={form.max_discount_amount}
                onChange={(e) => setForm((f) => ({ ...f, max_discount_amount: e.target.value }))}
                placeholder="Optional"
                className="h-11 w-full rounded-2xl border border-black/10 bg-canvas px-3.5 text-[14px] tabular-nums focus:border-brand focus:bg-white focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-[12.5px] font-medium text-ink-muted">Min order (₹)</label>
              <input
                type="number"
                min="0"
                value={form.min_order_amount}
                onChange={(e) => setForm((f) => ({ ...f, min_order_amount: e.target.value }))}
                className="h-11 w-full rounded-2xl border border-black/10 bg-canvas px-3.5 text-[14px] tabular-nums focus:border-brand focus:bg-white focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-[12.5px] font-medium text-ink-muted">Total limit</label>
              <input
                type="number"
                min="1"
                value={form.usage_limit}
                onChange={(e) => setForm((f) => ({ ...f, usage_limit: e.target.value }))}
                placeholder="Unlimited"
                className="h-11 w-full rounded-2xl border border-black/10 bg-canvas px-3.5 text-[14px] tabular-nums focus:border-brand focus:bg-white focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-[12.5px] font-medium text-ink-muted">Per-user limit</label>
              <input
                type="number"
                min={1}
                value={form.per_user_limit}
                onChange={(e) => setForm((f) => ({ ...f, per_user_limit: e.target.value }))}
                className="h-11 w-full rounded-2xl border border-black/10 bg-canvas px-3.5 text-[14px] tabular-nums focus:border-brand focus:bg-white focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-[12.5px] font-medium text-ink-muted">Expires on</label>
              <input
                type="date"
                value={form.expires_at}
                onChange={(e) => setForm((f) => ({ ...f, expires_at: e.target.value }))}
                className="h-11 w-full rounded-2xl border border-black/10 bg-canvas px-3.5 text-[14px] focus:border-brand focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          <button
            type="button"
            role="switch"
            aria-checked={form.is_active}
            onClick={() => setForm((f) => ({ ...f, is_active: !f.is_active }))}
            className="flex w-full cursor-pointer items-center justify-between rounded-2xl bg-canvas px-4 py-3 text-left"
          >
            <div>
              <p className="text-[13.5px] font-semibold text-ink">Coupon active</p>
              <p className="text-[12px] text-ink-muted">Allow customers to apply this code at checkout.</p>
            </div>
            <span
              className={`relative inline-flex h-6 w-11 shrink-0 rounded-full p-0.5 transition-colors ${
                form.is_active ? 'bg-black' : 'bg-black/20'
              }`}
            >
              <span
                className={`h-5 w-5 rounded-full bg-white shadow-sm transition-transform ${
                  form.is_active ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </span>
          </button>

          <div className="flex justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="btn-press min-h-10.5 cursor-pointer rounded-full bg-canvas px-4 text-[13.5px] font-medium text-ink hover:bg-surface-sunk"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="btn-press min-h-10.5 cursor-pointer rounded-full bg-brand px-5 text-[13.5px] font-semibold text-white hover:bg-brand-hover disabled:opacity-50"
            >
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
