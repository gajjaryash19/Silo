import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  AlertTriangle,
  ArrowUpRight,
  Building2,
  FileText,
  Landmark,
  ReceiptIndianRupee,
  RefreshCw,
  Search,
  X,
} from 'lucide-react';
import { api } from '@/services/apiClient';
import { formatDate, formatINR } from '@/utils/format';
import { SPRING_GLASS_BOUNCE, SPRING_GLASS_CARD } from '@/utils/animations';
import { useToast } from '@/contexts/ToastContext';
import { useAdminWorkspace } from '@/features/admin/AdminWorkspaceContext';

const SPRING_SETTLE = { type: 'spring', stiffness: 320, damping: 32, mass: 0.85 };
const FILTERS = [
  { key: 'all', label: 'All' },
  { key: 'b2b', label: 'B2B (GSTIN)' },
  { key: 'b2c', label: 'B2C' },
  { key: 'intra', label: 'CGST + SGST' },
  { key: 'inter', label: 'IGST' },
];

export function AdminGstInvoicesPage() {
  const { showToast } = useToast();
  const ws = useAdminWorkspace();
  const reduceMotion = useReducedMotion();

  const [invoices, setInvoices] = useState([]);
  const [summary, setSummary] = useState({});
  const [uninvoicedIds, setUninvoicedIds] = useState([]);
  const [gstConfig, setGstConfig] = useState(null);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);

  const [filter, setFilter] = useState('all');
  const [search, setSearch] = useState('');

  const load = async () => {
    setLoading(true);
    try {
      const res = await api.get('/api/admin/gst.php');
      setInvoices(res.invoices || []);
      setSummary(res.summary || {});
      setUninvoicedIds(res.uninvoiced_order_ids || []);
      setGstConfig(res.gst_config || null);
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

  const counts = useMemo(() => {
    let b2b = 0;
    let b2c = 0;
    let intra = 0;
    let inter = 0;
    for (const inv of invoices) {
      if (inv.buyer_gstin) b2b += 1;
      else b2c += 1;
      if (inv.tax_type === 'intra_state') intra += 1;
      else inter += 1;
    }
    return { all: invoices.length, b2b, b2c, intra, inter };
  }, [invoices]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return invoices.filter((inv) => {
      if (filter === 'b2b' && !inv.buyer_gstin) return false;
      if (filter === 'b2c' && inv.buyer_gstin) return false;
      if (filter === 'intra' && inv.tax_type !== 'intra_state') return false;
      if (filter === 'inter' && inv.tax_type === 'intra_state') return false;
      if (!q) return true;
      return (
        String(inv.invoice_number || '').toLowerCase().includes(q) ||
        String(inv.order_id).includes(q) ||
        String(inv.buyer_business_name || inv.buyer_name || '').toLowerCase().includes(q) ||
        String(inv.buyer_gstin || '').toLowerCase().includes(q)
      );
    });
  }, [invoices, filter, search]);

  const handleGenerateMissing = async () => {
    setGenerating(true);
    try {
      const res = await api.post('/api/admin/gst.php', { action: 'generate_missing' });
      showToast(res.message || 'Invoices updated', 'success');
      load();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setGenerating(false);
    }
  };

  const hasFilters = filter !== 'all' || search.trim().length > 0;
  const totalBilled =
    summary.total_billed ??
    (Number(summary.total_taxable) || 0) +
      (Number(summary.total_cgst) || 0) +
      (Number(summary.total_sgst) || 0) +
      (Number(summary.total_igst) || 0);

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
            GST &amp; Invoices
          </h1>
          <p className="mt-1.5 text-[14px] text-ink-muted">
            Tax invoice ledger with intra-state CGST/SGST and inter-state IGST splits.
          </p>
        </div>

        {uninvoicedIds.length > 0 && (
          <motion.button
            type="button"
            disabled={generating}
            onClick={handleGenerateMissing}
            whileTap={reduceMotion ? undefined : { scale: 0.95 }}
            className="inline-flex min-h-10.5 cursor-pointer items-center gap-2 rounded-full bg-black px-5 text-[13.5px] font-semibold text-white transition-colors hover:bg-ink-hover disabled:opacity-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${generating ? 'animate-spin' : ''}`} aria-hidden="true" />
            Generate {uninvoicedIds.length} missing
          </motion.button>
        )}
      </motion.div>

      {/* Missing GSTIN Warning Banner */}
      {gstConfig && !gstConfig.seller_gstin && (
        <motion.div
          initial={reduceMotion ? false : { opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex flex-wrap items-center justify-between gap-3 rounded-[22px] border border-warn/30 bg-warn-soft/80 px-5 py-3.5 text-[13.5px] text-ink"
        >
          <span className="flex items-start gap-2.5 sm:items-center">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-warn sm:mt-0" aria-hidden="true" />
            <span>
              Seller GSTIN &amp; registered state are not configured yet. Add them to calculate intra-state CGST/SGST accurately.
            </span>
          </span>
          <button
            type="button"
            onClick={() => ws?.openSection('settings')}
            className="cursor-pointer rounded-full bg-white px-3.5 py-1.5 text-[12.5px] font-semibold text-ink shadow-xs transition-colors hover:bg-black hover:text-white"
          >
            Open Settings
          </button>
        </motion.div>
      )}

      {/* 5-Tile Tax Summary Strip */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        <motion.div
          initial={reduceMotion ? false : { opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={SPRING_SETTLE}
          className="col-span-2 rounded-[24px] bg-black p-5 text-white shadow-[0_22px_52px_-30px_rgba(0,0,0,0.55)] sm:col-span-3 lg:col-span-1"
        >
          <span className="flex items-center justify-between text-[12px] font-medium text-white/55">
            <span>Total billed</span>
            <ReceiptIndianRupee className="h-4 w-4 text-white/40" strokeWidth={1.75} aria-hidden="true" />
          </span>
          <p className="mt-3 font-display text-[22px] font-semibold leading-none tracking-[-0.03em] text-white tabular-nums">
            {loading ? '—' : formatINR(totalBilled)}
          </p>
          <p className="mt-2 text-[11.5px] text-white/42 tabular-nums">
            {loading ? 'Loading...' : `${summary.invoice_count ?? 0} tax invoices`}
          </p>
        </motion.div>

        {[
          { label: 'Taxable value', value: summary.total_taxable ?? 0, icon: Landmark },
          { label: 'CGST', value: summary.total_cgst ?? 0, icon: Building2 },
          { label: 'SGST', value: summary.total_sgst ?? 0, icon: Building2 },
          { label: 'IGST', value: summary.total_igst ?? 0, icon: FileText },
        ].map((k, idx) => {
          const Icon = k.icon;
          return (
            <motion.div
              key={k.label}
              initial={reduceMotion ? false : { opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ ...SPRING_SETTLE, delay: 0.05 + idx * 0.04 }}
              className="flex flex-col justify-between rounded-[24px] border border-black/[0.06] bg-surface p-5 shadow-[0_14px_34px_-28px_rgba(0,0,0,0.18)]"
            >
              <span className="flex items-center justify-between text-[12px] font-medium text-ink-muted">
                <span>{k.label}</span>
                <Icon className="h-4 w-4 text-ink-subtle" strokeWidth={1.75} aria-hidden="true" />
              </span>
              <p className="mt-3 font-display text-[20px] font-semibold leading-none tracking-[-0.025em] text-ink tabular-nums">
                {loading ? '—' : formatINR(k.value)}
              </p>
            </motion.div>
          );
        })}
      </div>

      {/* Invoices Ledger */}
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
              const count = counts[f.key] || 0;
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
                      layoutId="gst-filter-pill"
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

          <div className="relative w-full shrink-0 sm:w-64">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-subtle"
              aria-hidden="true"
            />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Invoice, order, GSTIN..."
              aria-label="Search invoices"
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
                  <div className="h-4 w-36 animate-pulse rounded-md bg-black/[0.06]" />
                  <div className="h-3 w-48 animate-pulse rounded-md bg-black/[0.04]" />
                </div>
                <div className="h-7 w-16 animate-pulse rounded-full bg-black/[0.05]" />
              </div>
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-canvas text-ink-subtle">
              <FileText className="h-5.5 w-5.5" strokeWidth={1.7} aria-hidden="true" />
            </span>
            <p className="mt-4 font-display text-[17px] font-semibold text-ink">
              {hasFilters ? 'No matching invoices' : 'No GST invoices yet'}
            </p>
            <p className="mt-1 text-[13.5px] text-ink-muted">
              {hasFilters
                ? 'Try clearing your search or selecting another tax filter.'
                : 'Invoices are created automatically when orders are fulfilled or batch-generated.'}
            </p>
            {hasFilters && (
              <button
                type="button"
                onClick={() => {
                  setFilter('all');
                  setSearch('');
                }}
                className="btn-press mt-5 inline-flex min-h-10 cursor-pointer items-center rounded-full bg-black px-5 text-[13px] font-semibold text-white hover:bg-ink-hover"
              >
                Show all invoices
              </button>
            )}
          </div>
        ) : (
          <>
            {/* Desktop Table */}
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full text-left text-[13.5px]">
                <thead className="bg-canvas/75 text-[12px] font-medium text-ink-muted">
                  <tr>
                    <th className="px-6 py-3">Invoice</th>
                    <th className="px-4 py-3">Buyer / GSTIN</th>
                    <th className="px-4 py-3">Tax type</th>
                    <th className="px-4 py-3 text-right">Taxable</th>
                    <th className="px-4 py-3 text-right">Tax</th>
                    <th className="px-4 py-3 text-right">Total</th>
                    <th className="px-6 py-3 text-right">Document</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-black/[0.05]">
                  {filtered.map((inv, idx) => {
                    const tax =
                      inv.tax_type === 'intra_state'
                        ? (Number(inv.cgst_amount) || 0) + (Number(inv.sgst_amount) || 0)
                        : Number(inv.igst_amount) || 0;
                    return (
                      <motion.tr
                        key={inv.invoice_id}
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
                          <span className="inline-flex rounded-full bg-canvas px-2.5 py-0.5 font-mono text-[12px] font-semibold text-ink group-hover:bg-white">
                            {inv.invoice_number}
                          </span>
                          <div className="mt-1 flex items-center gap-1.5 text-[11.5px] text-ink-muted tabular-nums">
                            <button
                              type="button"
                              onClick={() => ws?.openOrder(inv.order_id)}
                              className="inline-flex cursor-pointer items-center gap-0.5 font-medium hover:text-brand"
                            >
                              Order #{inv.order_id}
                              <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
                            </button>
                            <span>· {formatDate(inv.invoice_date)}</span>
                          </div>
                        </td>
                        <td className="px-4 py-3.5">
                          <p className="font-medium text-ink">
                            {inv.buyer_business_name || inv.buyer_name}
                          </p>
                          <p className="mt-0.5 font-mono text-[11.5px] text-ink-muted">
                            {inv.buyer_gstin || 'Consumer (B2C)'}
                          </p>
                        </td>
                        <td className="px-4 py-3.5">
                          <span className="inline-flex rounded-full bg-canvas px-2.5 py-0.5 text-[11.5px] font-medium text-ink-muted group-hover:bg-white">
                            {inv.tax_type === 'intra_state' ? 'CGST + SGST' : 'IGST'}
                          </span>
                        </td>
                        <td className="px-4 py-3.5 text-right text-ink-muted tabular-nums">
                          {formatINR(inv.taxable_amount)}
                        </td>
                        <td className="px-4 py-3.5 text-right text-ink-muted tabular-nums">
                          {formatINR(tax)}
                        </td>
                        <td className="px-4 py-3.5 text-right font-semibold text-ink tabular-nums">
                          {formatINR(inv.total_amount)}
                        </td>
                        <td className="px-6 py-3.5 text-right">
                          <Link
                            to={`/orders/${inv.order_id}/invoice`}
                            target="_blank"
                            className="inline-flex min-h-8.5 items-center gap-1.5 rounded-full bg-canvas px-3.5 text-[12px] font-semibold text-ink transition-colors hover:bg-black hover:text-white"
                          >
                            <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                            PDF
                          </Link>
                        </td>
                      </motion.tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile Invoice Cards */}
            <div className="divide-y divide-black/[0.06] md:hidden">
              {filtered.map((inv) => {
                const tax =
                  inv.tax_type === 'intra_state'
                    ? (Number(inv.cgst_amount) || 0) + (Number(inv.sgst_amount) || 0)
                    : Number(inv.igst_amount) || 0;
                return (
                  <div key={inv.invoice_id} className="space-y-2.5 p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="font-mono text-[12.5px] font-semibold text-ink">
                          {inv.invoice_number}
                        </p>
                        <p className="truncate text-[13px] font-medium text-ink">
                          {inv.buyer_business_name || inv.buyer_name}
                        </p>
                        <div className="flex items-center gap-1.5 text-[11.5px] text-ink-muted tabular-nums">
                          <button
                            type="button"
                            onClick={() => ws?.openOrder(inv.order_id)}
                            className="inline-flex cursor-pointer items-center gap-0.5 font-medium hover:text-brand"
                          >
                            Order #{inv.order_id}
                            <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
                          </button>
                          <span>· {formatDate(inv.invoice_date)}</span>
                        </div>
                      </div>
                      <Link
                        to={`/orders/${inv.order_id}/invoice`}
                        target="_blank"
                        className="inline-flex min-h-8 shrink-0 items-center gap-1 rounded-full bg-canvas px-3 text-[12px] font-semibold text-ink hover:bg-black hover:text-white"
                      >
                        <FileText className="h-3 w-3" aria-hidden="true" />
                        PDF
                      </Link>
                    </div>
                    <div className="flex items-center justify-between gap-3 text-[12px] text-ink-muted tabular-nums">
                      <span>
                        {inv.tax_type === 'intra_state' ? 'CGST+SGST' : 'IGST'} · Tax {formatINR(tax)}
                      </span>
                      <span className="font-display text-[14.5px] font-semibold text-ink">
                        {formatINR(inv.total_amount)}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </motion.section>
    </div>
  );
}
