import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { FileText, Plus, Trash2 } from 'lucide-react';
import { api } from '@/services/apiClient';
import { formatDate, formatINR } from '@/utils/format';
import { useToast } from '@/contexts/ToastContext';

const GSTIN_REGEX = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/;

export function GstInvoicesPanel() {
  const { showToast } = useToast();
  const [profiles, setProfiles] = useState([]);
  const [invoices, setInvoices] = useState([]);
  const [states, setStates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    gstin: '',
    business_name: '',
    registered_address: '',
    state_code: '',
    is_default: true,
  });

  const load = async () => {
    setLoading(true);
    try {
      const res = await api.get('/api/gst.php');
      setProfiles(res.profiles || []);
      setInvoices(res.invoices || []);
      setStates(res.states || []);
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

  const handleSave = async (e) => {
    e.preventDefault();
    const gstin = form.gstin.trim().toUpperCase();
    if (!GSTIN_REGEX.test(gstin)) {
      showToast('Enter a valid 15-character GSTIN.', 'warning');
      return;
    }
    setSaving(true);
    try {
      await api.post('/api/gst.php', {
        action: 'save',
        ...form,
        gstin,
      });
      showToast('GST profile saved', 'success');
      setShowForm(false);
      setForm({ gstin: '', business_name: '', registered_address: '', state_code: '', is_default: false });
      load();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    try {
      await api.post('/api/gst.php', { action: 'delete', gst_detail_id: id });
      showToast('GST profile removed', 'info');
      load();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  if (loading) {
    return <p className="py-10 text-center text-[14px] text-ink-muted">Loading GST details &amp; invoices...</p>;
  }

  return (
    <div className="space-y-8">
      {/* Saved GSTIN profiles */}
      <div>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-[20px] font-semibold tracking-[-0.02em] text-ink">Saved GST details</h2>
            <p className="mt-0.5 text-[13.5px] text-ink-muted">
              Reuse business entity details at checkout. Actual ITC eligibility depends on applicable GST rules.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowForm((v) => !v)}
            className="btn-press inline-flex min-h-10 items-center gap-1.5 rounded-full bg-obsidian px-4 text-[13px] font-semibold text-white hover:bg-ink-hover"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            {showForm ? 'Cancel' : 'Add GSTIN'}
          </button>
        </div>

        {showForm && (
          <form onSubmit={handleSave} className="mt-4 space-y-4 rounded-[20px] bg-canvas p-5 ring-1 ring-black/[0.05]">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-[12.5px] font-medium text-ink">GSTIN</label>
                <input
                  required
                  maxLength={15}
                  value={form.gstin}
                  onChange={(e) => {
                    const v = e.target.value.toUpperCase();
                    setForm((s) => ({
                      ...s,
                      gstin: v,
                      state_code: v.length >= 2 && /^\d{2}/.test(v) ? v.slice(0, 2) : s.state_code,
                    }));
                  }}
                  placeholder="24ABCDE1234F1Z5"
                  className="h-11 w-full rounded-[10px] border border-line-strong bg-surface px-3 font-mono text-[13.5px]"
                />
              </div>
              <div>
                <label className="mb-1 block text-[12.5px] font-medium text-ink">Business name</label>
                <input
                  required
                  value={form.business_name}
                  onChange={(e) => setForm((s) => ({ ...s, business_name: e.target.value }))}
                  className="h-11 w-full rounded-[10px] border border-line-strong bg-surface px-3 text-[14px]"
                />
              </div>
              <div>
                <label className="mb-1 block text-[12.5px] font-medium text-ink">State</label>
                <select
                  value={form.state_code}
                  onChange={(e) => setForm((s) => ({ ...s, state_code: e.target.value }))}
                  className="h-11 w-full rounded-[10px] border border-line-strong bg-surface px-3 text-[14px]"
                >
                  <option value="">Auto from GSTIN</option>
                  {states.map((st) => (
                    <option key={st.code} value={st.code}>
                      {st.name} ({st.code})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-[12.5px] font-medium text-ink">Registered address</label>
                <input
                  required
                  value={form.registered_address}
                  onChange={(e) => setForm((s) => ({ ...s, registered_address: e.target.value }))}
                  className="h-11 w-full rounded-[10px] border border-line-strong bg-surface px-3 text-[14px]"
                />
              </div>
            </div>
            <button
              type="submit"
              disabled={saving}
              className="btn-press min-h-10 rounded-full bg-brand px-5 text-[13px] font-semibold text-white disabled:opacity-50"
            >
              {saving ? 'Saving...' : 'Save GST profile'}
            </button>
          </form>
        )}

        {profiles.length === 0 ? (
          <p className="mt-4 rounded-[18px] bg-canvas px-5 py-6 text-[13.5px] text-ink-muted">
            No saved business GSTIN profiles yet.
          </p>
        ) : (
          <ul className="mt-4 divide-y divide-line rounded-[18px] bg-canvas px-5 ring-1 ring-black/[0.05]">
            {profiles.map((p) => (
              <li key={p.gst_detail_id} className="flex flex-wrap items-center justify-between gap-3 py-4">
                <div className="min-w-0">
                  <p className="font-semibold text-ink">{p.business_name}</p>
                  <p className="font-mono text-[12.5px] text-ink-muted">
                    {p.gstin} {p.state_name ? `· ${p.state_name}` : ''}
                  </p>
                  <p className="text-[12.5px] text-ink-muted">{p.registered_address}</p>
                </div>
                <button
                  type="button"
                  onClick={() => handleDelete(p.gst_detail_id)}
                  aria-label={`Remove ${p.gstin}`}
                  className="inline-flex h-10 w-10 items-center justify-center rounded-full text-ink-muted hover:bg-danger-soft hover:text-danger"
                >
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Invoice history */}
      <div>
        <h3 className="text-[18px] font-semibold tracking-[-0.02em] text-ink">GST invoice history</h3>
        {invoices.length === 0 ? (
          <p className="mt-3 rounded-[18px] bg-canvas px-5 py-6 text-[13.5px] text-ink-muted">
            Invoices generated on orders appear here for download and printing.
          </p>
        ) : (
          <div className="mt-3 overflow-x-auto rounded-[18px] bg-canvas ring-1 ring-black/[0.05]">
            <table className="w-full text-left text-[13.5px]">
              <thead className="border-b border-line text-[12px] font-medium text-ink-muted">
                <tr>
                  <th className="px-4 py-3">Invoice</th>
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3">Tax type</th>
                  <th className="px-4 py-3 text-right">Total</th>
                  <th className="px-4 py-3 text-right">Download</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {invoices.map((inv) => (
                  <tr key={inv.invoice_id}>
                    <td className="px-4 py-3">
                      <p className="font-mono text-[12.5px] font-semibold text-ink">{inv.invoice_number}</p>
                      <p className="text-[11.5px] text-ink-muted">Order #{inv.order_id}</p>
                    </td>
                    <td className="px-4 py-3 text-ink-muted tabular-nums">{formatDate(inv.invoice_date)}</td>
                    <td className="px-4 py-3 text-ink-muted">
                      {inv.tax_type === 'intra_state' ? 'CGST + SGST' : 'IGST'}
                    </td>
                    <td className="px-4 py-3 text-right font-semibold tabular-nums">
                      {formatINR(inv.total_amount)}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Link
                        to={`/orders/${inv.order_id}/invoice`}
                        className="inline-flex h-9 items-center gap-1 rounded-full bg-surface px-3 text-[12.5px] font-medium text-brand ring-1 ring-black/[0.06] hover:bg-brand-soft"
                      >
                        <FileText className="h-3.5 w-3.5" aria-hidden="true" /> Invoice
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
