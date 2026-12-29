import { useEffect, useState } from 'react';
import { Download } from 'lucide-react';
import { api } from '@/services/apiClient';
import { formatINR } from '@/utils/format';
import { useToast } from '@/contexts/ToastContext';
import { LoadingState } from '@/components/ui/LoadingSpinner';

const EXPORTS = [
  { key: 'orders', label: 'Orders CSV' },
  { key: 'inventory', label: 'Inventory & SKUs CSV' },
  { key: 'customers', label: 'Customers CSV' },
  { key: 'invoices', label: 'GST Invoices CSV' },
];

export function AdminReportsPage() {
  const { showToast } = useToast();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/api/admin/reports.php')
      .then((res) => setData(res))
      .catch((err) => showToast(err.message, 'error'))
      .finally(() => setLoading(false));
  }, [showToast]);

  if (loading) return <LoadingState label="Loading analytics..." />;
  const s = data?.summary || {};
  const byStatus = data?.orders_by_status || [];
  const topProducts = data?.top_products || [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-[24px] font-semibold tracking-tight text-ink">Reports &amp; Exports</h1>
        <p className="text-[14px] text-ink-muted">Sales performance, customer metrics, and CSV downloads.</p>
      </div>

      {/* Exports */}
      <div className="flex flex-wrap gap-2.5">
        {EXPORTS.map((ex) => (
          <a
            key={ex.key}
            href={`/api/admin/reports.php?export=${ex.key}`}
            className="btn-press inline-flex min-h-11 items-center gap-2 rounded-full border border-line-strong bg-surface px-4 text-[13.5px] font-medium text-ink hover:bg-surface-sunk"
          >
            <Download className="h-4 w-4 text-brand" aria-hidden="true" />
            {ex.label}
          </a>
        ))}
      </div>

      <dl className="grid grid-cols-2 divide-y divide-line overflow-hidden rounded-control border border-line bg-surface sm:grid-cols-4 sm:divide-x sm:divide-y-0">
        {[
          { label: 'Net revenue', value: formatINR(s.net_revenue ?? 0) },
          { label: 'Avg order value', value: formatINR(s.avg_order_value ?? 0) },
          { label: 'Customers', value: s.total_customers ?? 0 },
          { label: 'Verified emails', value: s.verified_emails ?? 0 },
        ].map((k) => (
          <div key={k.label} className="px-5 py-4">
            <dt className="text-[12px] font-medium text-ink-muted">{k.label}</dt>
            <dd className="mt-1 text-[20px] font-semibold text-ink tabular-nums">{k.value}</dd>
          </div>
        ))}
      </dl>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section className="rounded-control border border-line bg-surface">
          <h2 className="border-b border-line px-5 py-4 text-[16px] font-semibold text-ink">Orders by status</h2>
          <table className="w-full text-left text-[14px]">
            <tbody className="divide-y divide-line">
              {byStatus.length === 0 ? (
                <tr><td className="p-6 text-center text-ink-muted">No orders yet.</td></tr>
              ) : byStatus.map((r) => (
                <tr key={r.status}>
                  <td className="px-5 py-3 font-medium text-ink">{r.status}</td>
                  <td className="px-4 py-3 text-right tabular-nums text-ink-muted">{r.order_count}</td>
                  <td className="px-5 py-3 text-right font-semibold tabular-nums">{formatINR(r.total_amount)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        <section className="rounded-control border border-line bg-surface">
          <h2 className="border-b border-line px-5 py-4 text-[16px] font-semibold text-ink">Top products by revenue</h2>
          <table className="w-full text-left text-[14px]">
            <tbody className="divide-y divide-line">
              {topProducts.length === 0 ? (
                <tr><td className="p-6 text-center text-ink-muted">No sales data yet.</td></tr>
              ) : topProducts.map((p) => (
                <tr key={p.product_id}>
                  <td className="px-5 py-3">
                    <p className="font-medium text-ink">{p.product_name}</p>
                    <p className="text-[12px] text-ink-muted">{p.brand_name}</p>
                  </td>
                  <td className="px-4 py-3 text-right tabular-nums text-ink-muted">{p.units_sold} sold</td>
                  <td className="px-5 py-3 text-right font-semibold tabular-nums">{formatINR(p.revenue)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      </div>
    </div>
  );
}
