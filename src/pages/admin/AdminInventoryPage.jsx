import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { AlertTriangle, History, RefreshCw, Search, SlidersHorizontal } from 'lucide-react';
import { api } from '../../lib/api';
import { formatDate, formatINR, formatVariantLabel } from '../../lib/format';
import { useToast } from '../../context/ToastContext';
import { Modal } from '../../components/ui/Modal';
import { SkeletonTableRows } from '../../components/ui/SkeletonCard';

const FILTERS = [
  { key: 'all', label: 'All SKUs' },
  { key: 'low_stock', label: 'Low stock' },
  { key: 'out_of_stock', label: 'Out of stock' },
  { key: 'reserved', label: 'Reserved' },
];

export function AdminInventoryPage() {
  const { showToast } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();
  const initialFilter = searchParams.get('filter') || 'all';

  const [tab, setTab] = useState('stock');
  const [filter, setFilter] = useState(initialFilter);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [variants, setVariants] = useState([]);
  const [movements, setMovements] = useState([]);
  const [summary, setSummary] = useState({
    total_skus: 0,
    low_stock_count: 0,
    out_of_stock_count: 0,
    reserved_units: 0,
  });

  const [sweeping, setSweeping] = useState(false);
  const [adjustTarget, setAdjustTarget] = useState(null);
  const [adjMode, setAdjMode] = useState('delta');
  const [adjValue, setAdjValue] = useState('0');
  const [adjType, setAdjType] = useState('restock');
  const [adjThreshold, setAdjThreshold] = useState('5');
  const [adjNote, setAdjNote] = useState('');
  const [savingAdj, setSavingAdj] = useState(false);

  const load = async (q = search, f = filter) => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (q.trim()) params.set('search', q.trim());
      if (f && f !== 'all') params.set('filter', f);
      const res = await api.get(`/api/admin/inventory.php?${params.toString()}`);
      setVariants(res.variants || []);
      setSummary(res.summary || summary);
      setMovements(res.movements || []);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => load(search, filter), 220);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search, filter]);

  const handleFilterChange = (next) => {
    setFilter(next);
    if (next === 'all') {
      searchParams.delete('filter');
    } else {
      searchParams.set('filter', next);
    }
    setSearchParams(searchParams, { replace: true });
  };

  const openAdjust = (variant) => {
    setAdjustTarget(variant);
    setAdjMode('delta');
    setAdjValue('10');
    setAdjType('restock');
    setAdjThreshold(String(variant.low_stock_threshold ?? 5));
    setAdjNote('');
  };

  const handleSubmitAdjust = async (e) => {
    e.preventDefault();
    if (!adjustTarget) return;
    setSavingAdj(true);
    try {
      await api.post('/api/admin/inventory.php', {
        action: 'adjust',
        variant_id: adjustTarget.variant_id,
        mode: adjMode,
        value: Number(adjValue),
        movement_type: adjType,
        low_stock_threshold: adjThreshold === '' ? '' : Number(adjThreshold),
        note: adjNote.trim(),
      });
      showToast('Inventory updated', 'success');
      setAdjustTarget(null);
      load(search, filter);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSavingAdj(false);
    }
  };

  const handleSweepExpired = async () => {
    setSweeping(true);
    try {
      const res = await api.post('/api/admin/inventory.php', { action: 'release_expired' });
      showToast(res.message || 'Expired holds checked', 'info');
      load(search, filter);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSweeping(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-[24px] font-semibold tracking-tight text-ink">Inventory</h1>
          <p className="text-[14px] text-ink-muted">
            SKU stock levels, active checkout reservations, low-stock alerts, and movement ledger.
          </p>
        </div>

        <button
          type="button"
          disabled={sweeping}
          onClick={handleSweepExpired}
          className="btn-press inline-flex min-h-11 items-center gap-2 rounded-full border border-line-strong bg-surface px-4 text-[13.5px] font-medium text-ink hover:bg-surface-sunk disabled:opacity-50"
        >
          <RefreshCw className={`h-4 w-4 ${sweeping ? 'animate-spin' : ''}`} aria-hidden="true" />
          Release expired holds
        </button>
      </div>

      {/* KPI Summary Strip */}
      <dl className="grid grid-cols-2 divide-y divide-line overflow-hidden rounded-control border border-line bg-surface sm:grid-cols-4 sm:divide-x sm:divide-y-0">
        {[
          { label: 'Total SKUs', value: summary.total_skus, tone: 'text-ink' },
          {
            label: 'Low stock alerts',
            value: summary.low_stock_count,
            tone: summary.low_stock_count > 0 ? 'text-warn' : 'text-ink',
          },
          {
            label: 'Out of stock',
            value: summary.out_of_stock_count,
            tone: summary.out_of_stock_count > 0 ? 'text-danger' : 'text-ink',
          },
          {
            label: 'Reserved units',
            value: summary.reserved_units,
            tone: summary.reserved_units > 0 ? 'text-brand' : 'text-ink',
          },
        ].map((k) => (
          <div key={k.label} className="px-5 py-4">
            <dt className="text-[12px] font-medium text-ink-muted">{k.label}</dt>
            <dd className={`mt-1 text-[22px] font-semibold tabular-nums ${k.tone}`}>
              {Number(k.value).toLocaleString('en-IN')}
            </dd>
          </div>
        ))}
      </dl>

      {/* View Switcher */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setTab('stock')}
          className={`inline-flex min-h-10 items-center gap-2 rounded-full px-4 text-[13px] font-medium ${
            tab === 'stock' ? 'bg-ink text-white' : 'bg-surface text-ink-muted hover:text-ink'
          }`}
        >
          <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" /> Stock levels
        </button>
        <button
          type="button"
          onClick={() => setTab('movements')}
          className={`inline-flex min-h-10 items-center gap-2 rounded-full px-4 text-[13px] font-medium ${
            tab === 'movements' ? 'bg-ink text-white' : 'bg-surface text-ink-muted hover:text-ink'
          }`}
        >
          <History className="h-3.5 w-3.5" aria-hidden="true" /> Movement ledger
        </button>
      </div>

      {tab === 'stock' ? (
        <div className="rounded-control border border-line bg-surface">
          <div className="flex flex-col gap-3 border-b border-line p-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex flex-wrap gap-1.5">
              {FILTERS.map((f) => (
                <button
                  key={f.key}
                  type="button"
                  onClick={() => handleFilterChange(f.key)}
                  className={`min-h-10 rounded-full px-3.5 text-[13px] font-medium transition-colors ${
                    filter === f.key ? 'bg-ink text-white' : 'bg-canvas text-ink-muted hover:text-ink'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>

            <div className="relative w-full lg:w-64">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search product, SKU, color..."
                aria-label="Search inventory"
                className="h-11 w-full rounded-[4px] border border-line-strong bg-surface pl-9 pr-3 text-[14px] focus:border-brand focus:outline-none"
              />
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-[14px]">
              <thead className="bg-surface-sunk text-[12px] font-medium text-ink-muted">
                <tr>
                  <th className="px-5 py-3">SKU / Product</th>
                  <th className="px-4 py-3">Variant</th>
                  <th className="px-4 py-3 text-right">Selling / MRP</th>
                  <th className="px-4 py-3 text-right">Available</th>
                  <th className="px-4 py-3 text-right">Reserved</th>
                  <th className="px-4 py-3 text-right">Alert at</th>
                  <th className="px-5 py-3 text-right">Adjust</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {loading ? (
                  <SkeletonTableRows rows={6} cols={7} />
                ) : variants.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-5 py-12 text-center text-[14px] text-ink-muted">
                      No SKUs match this filter.
                    </td>
                  </tr>
                ) : (
                  variants.map((v) => (
                    <tr key={v.variant_id} className="hover:bg-canvas/70">
                      <td className="px-5 py-3">
                        <Link
                          to={`/admin/products/${v.product_id}/edit`}
                          className="font-semibold text-ink hover:text-brand"
                        >
                          {v.product_name}
                        </Link>
                        <p className="font-mono text-[11.5px] text-ink-muted">{v.sku || `VAR-${v.variant_id}`}</p>
                      </td>
                      <td className="px-4 py-3 text-ink-muted">{formatVariantLabel(v)}</td>
                      <td className="px-4 py-3 text-right tabular-nums">
                        <div className="font-semibold text-ink">{formatINR(v.price)}</div>
                        {v.discount_percent > 0 && v.mrp && (
                          <div className="text-[11.5px] text-ink-muted">
                            <span className="line-through">{formatINR(v.mrp)}</span>{' '}
                            <span className="font-medium text-ok">{v.discount_percent}% off</span>
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums">
                        <span
                          className={`inline-flex items-center gap-1 font-semibold ${
                            v.is_out_of_stock
                              ? 'text-danger'
                              : v.is_low_stock
                                ? 'text-warn'
                                : 'text-ink'
                          }`}
                        >
                          {(v.is_low_stock || v.is_out_of_stock) && (
                            <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                          )}
                          {v.available_quantity}
                        </span>
                        <span className="block text-[11.5px] text-ink-subtle">
                          of {v.stock_quantity} total
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums text-ink-muted">
                        {v.reserved_quantity > 0 ? (
                          <span className="font-semibold text-brand">{v.reserved_quantity}</span>
                        ) : (
                          '0'
                        )}
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums text-ink-muted">
                        &le; {v.low_stock_threshold}
                      </td>
                      <td className="px-5 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => openAdjust(v)}
                          className="btn-press inline-flex min-h-10 items-center rounded-full border border-line-strong bg-surface px-3.5 text-[13px] font-medium text-ink hover:bg-surface-sunk"
                        >
                          Adjust
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="rounded-control border border-line bg-surface">
          <div className="border-b border-line px-5 py-4">
            <h2 className="text-[16px] font-semibold text-ink">Recent stock movements</h2>
          </div>
          {movements.length === 0 ? (
            <p className="p-8 text-center text-[14px] text-ink-muted">No stock movements logged yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-[13.5px]">
                <thead className="bg-surface-sunk text-[12px] font-medium text-ink-muted">
                  <tr>
                    <th className="px-5 py-3">Time</th>
                    <th className="px-4 py-3">SKU / Product</th>
                    <th className="px-4 py-3">Type</th>
                    <th className="px-4 py-3 text-right">Delta</th>
                    <th className="px-4 py-3 text-right">Balance</th>
                    <th className="px-4 py-3">Actor</th>
                    <th className="px-5 py-3">Note</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {movements.map((m) => (
                    <tr key={m.movement_id}>
                      <td className="px-5 py-3 text-ink-muted tabular-nums">
                        {formatDate(m.created_at, true)}
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-medium text-ink">{m.product_name}</p>
                        <p className="font-mono text-[11.5px] text-ink-muted">{m.sku}</p>
                      </td>
                      <td className="px-4 py-3">
                        <span className="rounded-full bg-surface-sunk px-2.5 py-0.5 text-[12px] font-medium capitalize text-ink">
                          {m.movement_type}
                        </span>
                      </td>
                      <td
                        className={`px-4 py-3 text-right font-semibold tabular-nums ${
                          m.quantity_delta > 0
                            ? 'text-ok'
                            : m.quantity_delta < 0
                              ? 'text-danger'
                              : 'text-ink-muted'
                        }`}
                      >
                        {m.quantity_delta > 0 ? `+${m.quantity_delta}` : m.quantity_delta}
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums text-ink-muted">
                        {m.stock_before} &rarr; <strong className="text-ink">{m.stock_after}</strong>
                      </td>
                      <td className="px-4 py-3 text-ink-muted">{m.actor_name}</td>
                      <td className="px-5 py-3 text-ink-muted">{m.note || '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      <Modal
        open={Boolean(adjustTarget)}
        onClose={() => setAdjustTarget(null)}
        title={`Adjust stock — ${adjustTarget?.sku || ''}`}
      >
        {adjustTarget && (
          <form onSubmit={handleSubmitAdjust} className="space-y-4">
            <div className="rounded-control bg-canvas p-3 text-[13px] text-ink-muted">
              <strong className="text-ink">{adjustTarget.product_name}</strong> ({formatVariantLabel(adjustTarget)})
              <div className="mt-1 tabular-nums">
                Physical: <strong className="text-ink">{adjustTarget.stock_quantity}</strong> &middot; Reserved:{' '}
                <strong className="text-brand">{adjustTarget.reserved_quantity}</strong> &middot; Available:{' '}
                <strong className="text-ink">{adjustTarget.available_quantity}</strong>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="adj-mode" className="mb-1 block text-[13px] font-medium text-ink">
                  Mode
                </label>
                <select
                  id="adj-mode"
                  value={adjMode}
                  onChange={(e) => setAdjMode(e.target.value)}
                  className="h-11 w-full rounded-[4px] border border-line-strong bg-surface px-3 text-[14px]"
                >
                  <option value="delta">Add / Subtract (+/-)</option>
                  <option value="set">Set exact count</option>
                </select>
              </div>
              <div>
                <label htmlFor="adj-value" className="mb-1 block text-[13px] font-medium text-ink">
                  {adjMode === 'delta' ? 'Change qty' : 'New total'}
                </label>
                <input
                  id="adj-value"
                  type="number"
                  required
                  value={adjValue}
                  onChange={(e) => setAdjValue(e.target.value)}
                  className="h-11 w-full rounded-[4px] border border-line-strong bg-surface px-3 text-[14px] tabular-nums"
                />
              </div>
              <div>
                <label htmlFor="adj-type" className="mb-1 block text-[13px] font-medium text-ink">
                  Reason
                </label>
                <select
                  id="adj-type"
                  value={adjType}
                  onChange={(e) => setAdjType(e.target.value)}
                  className="h-11 w-full rounded-[4px] border border-line-strong bg-surface px-3 text-[14px]"
                >
                  <option value="restock">Restock</option>
                  <option value="adjustment">Manual adjustment</option>
                  <option value="return">Return received</option>
                </select>
              </div>
              <div>
                <label htmlFor="adj-threshold" className="mb-1 block text-[13px] font-medium text-ink">
                  Low-stock alert (&le;)
                </label>
                <input
                  id="adj-threshold"
                  type="number"
                  min={0}
                  value={adjThreshold}
                  onChange={(e) => setAdjThreshold(e.target.value)}
                  className="h-11 w-full rounded-[4px] border border-line-strong bg-surface px-3 text-[14px] tabular-nums"
                />
              </div>
            </div>

            <div>
              <label htmlFor="adj-note" className="mb-1 block text-[13px] font-medium text-ink">
                Note (optional)
              </label>
              <input
                id="adj-note"
                placeholder="Supplier batch, recount note..."
                value={adjNote}
                onChange={(e) => setAdjNote(e.target.value)}
                className="h-11 w-full rounded-[4px] border border-line-strong bg-surface px-3 text-[14px]"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setAdjustTarget(null)}
                className="min-h-11 rounded-full border border-line-strong px-4 text-[14px] font-medium text-ink"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingAdj}
                className="btn-press min-h-11 rounded-full bg-ink px-5 text-[14px] font-semibold text-white disabled:opacity-50"
              >
                {savingAdj ? 'Saving...' : 'Save stock'}
              </button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}
