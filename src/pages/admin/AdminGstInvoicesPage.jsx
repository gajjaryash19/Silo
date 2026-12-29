import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { FileText, RefreshCw } from 'lucide-react';
import { api } from '../../lib/api';
import { formatDate, formatINR } from '../../lib/format';
import { useToast } from '../../context/ToastContext';
import { SkeletonTableRows } from '../../components/ui/SkeletonCard';

export function AdminGstInvoicesPage() {
  const { showToast } = useToast();
  const [invoices, setInvoices] = useState([]);
  const [summary, setSummary] = useState({});
  const [uninvoicedIds, setUninvoicedIds] = useState([]);
  const [gstConfig, setGstConfig] = useState(null);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);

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

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-[24px] font-semibold tracking-tight text-ink">GST &amp; Invoices</h1>
          <p className="text-[14px] text-ink-muted">
            Tax invoice ledger with CGST/SGST and IGST breakdown.
          </p>
        </div>
        {uninvoicedIds.length > 0 && (
          <button
            type="button"
            disabled={generating}
            onClick={handleGenerateMissing}
            className="btn-press inline-flex min-h-11 items-center gap-2 rounded-full bg-ink px-5 text-[14px] font-semibold text-white disabled:opacity-50"
          >
            <RefreshCw className={`h-4 w-4 ${generating ? 'animate-spin' : ''}`} />
            Generate {uninvoicedIds.length} missing invoice(s)
          </button>
        )}
      </div>

      {gstConfig && !gstConfig.seller_gstin && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-control border border-warn/35 bg-warn-soft px-4 py-3 text-[13.5px] text-ink">
          <span>Seller GSTIN &amp; registered state are not configured yet. Configure them to enable accurate intra-state CGST/SGST splits.</span>
          <Link to="/admin/settings" className="font-semibold text-brand hover:underline">
            Open Settings
          </Link>
        </div>
      )}

      <dl className="grid grid-cols-2 divide-y divide-line overflow-hidden rounded-control border border-line bg-surface sm:grid-cols-5 sm:divide-x sm:divide-y-0">
        {[
          { label: 'Invoices', value: summary.invoice_count ?? 0, isMoney: false },
          { label: 'Taxable', value: summary.total_taxable ?? 0, isMoney: true },
          { label: 'CGST', value: summary.total_cgst ?? 0, isMoney: true },
          { label: 'SGST', value: summary.total_sgst ?? 0, isMoney: true },
          { label: 'IGST', value: summary.total_igst ?? 0, isMoney: true },
        ].map((k) => (
          <div key={k.label} className="px-4 py-4">
            <dt className="text-[12px] font-medium text-ink-muted">{k.label}</dt>
            <dd className="mt-1 text-[18px] font-semibold text-ink tabular-nums">
              {k.isMoney ? formatINR(k.value) : k.value}
            </dd>
          </div>
        ))}
      </dl>

      <div className="overflow-hidden rounded-control border border-line bg-surface">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-[13.5px]">
            <thead className="bg-surface-sunk text-[12px] font-medium text-ink-muted">
              <tr>
                <th className="px-5 py-3">Invoice</th>
                <th className="px-4 py-3">Buyer / GSTIN</th>
                <th className="px-4 py-3">Type</th>
                <th className="px-4 py-3 text-right">Taxable</th>
                <th className="px-4 py-3 text-right">Tax</th>
                <th className="px-4 py-3 text-right">Total</th>
                <th className="px-5 py-3 text-right">View</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {loading ? (
                <SkeletonTableRows rows={4} cols={7} />
              ) : invoices.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-5 py-12 text-center text-ink-muted">
                    No GST invoices generated yet.
                  </td>
                </tr>
              ) : (
                invoices.map((inv) => {
                  const tax = inv.tax_type === 'intra_state' ? inv.cgst_amount + inv.sgst_amount : inv.igst_amount;
                  return (
                    <tr key={inv.invoice_id} className="hover:bg-canvas/70">
                      <td className="px-5 py-3">
                        <p className="font-mono text-[12.5px] font-semibold text-ink">{inv.invoice_number}</p>
                        <p className="text-[11.5px] text-ink-muted tabular-nums">
                          Order #{inv.order_id} · {formatDate(inv.invoice_date)}
                        </p>
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-medium text-ink">{inv.buyer_business_name || inv.buyer_name}</p>
                        <p className="font-mono text-[11.5px] text-ink-muted">
                          {inv.buyer_gstin || 'Consumer (B2C)'}
                        </p>
                      </td>
                      <td className="px-4 py-3 text-[12px] text-ink-muted">
                        {inv.tax_type === 'intra_state' ? 'CGST + SGST' : 'IGST'}
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums">{formatINR(inv.taxable_amount)}</td>
                      <td className="px-4 py-3 text-right tabular-nums">{formatINR(tax)}</td>
                      <td className="px-4 py-3 text-right font-semibold tabular-nums">{formatINR(inv.total_amount)}</td>
                      <td className="px-5 py-3 text-right">
                        <Link
                          to={`/orders/${inv.order_id}/invoice`}
                          className="inline-flex h-10 items-center gap-1 rounded-full px-3 text-[12.5px] font-medium text-brand hover:bg-brand-soft"
                        >
                          <FileText className="h-3.5 w-3.5" /> PDF
                        </Link>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
