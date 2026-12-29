import { useEffect, useState } from 'react';
import { Check, Shield, Save } from 'lucide-react';
import { api } from '@/services/apiClient';
import { formatDate } from '@/utils/format';
import { useToast } from '@/contexts/ToastContext';
import { LoadingState } from '@/components/ui/LoadingSpinner';

const TABS = [
  { id: 'gst', label: 'GST & Billing' },
  { id: 'store', label: 'Store Identity' },
  { id: 'shipping', label: 'Shipping & Returns' },
  { id: 'roles', label: 'Roles & Permissions' },
  { id: 'logs', label: 'Activity Log' },
];

export function AdminSettingsPage() {
  const { showToast } = useToast();
  const [tab, setTab] = useState('gst');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [storeForm, setStoreForm] = useState({
    store_name: 'Silo',
    tagline: '',
    support_email: '',
    support_phone: '',
    registered_address: '',
  });
  const [gstForm, setGstForm] = useState({
    legal_entity_name: '',
    seller_gstin: '',
    registered_state: '',
    registered_state_code: '',
    default_gst_rate: 18,
    invoice_prefix: 'SILO',
    prices_include_gst: true,
    gst_enabled: true,
  });
  const [shippingForm, setShippingForm] = useState({
    free_shipping_threshold: 1999,
    flat_shipping_fee: 150,
    return_window_days: 7,
  });

  const [roles, setRoles] = useState([]);
  const [permissions, setPermissions] = useState([]);
  const [logs, setLogs] = useState([]);

  useEffect(() => {
    let active = true;
    Promise.all([
      api.get('/api/admin/settings.php'),
      api.get('/api/admin/roles.php?include_logs=1'),
    ])
      .then(([settingsRes, rolesRes]) => {
        if (!active) return;
        const s = settingsRes.settings || {};
        if (s.store_identity?.setting_value) {
          setStoreForm((prev) => ({ ...prev, ...s.store_identity.setting_value }));
        }
        if (s.gst_config?.setting_value) {
          setGstForm((prev) => ({ ...prev, ...s.gst_config.setting_value }));
        }
        if (s.shipping_config?.setting_value) {
          setShippingForm((prev) => ({ ...prev, ...s.shipping_config.setting_value }));
        }
        setRoles(rolesRes.roles || []);
        setPermissions(rolesRes.permissions || []);
        setLogs(rolesRes.activity_logs || []);
      })
      .catch((err) => {
        if (active) showToast(err.message, 'error');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [showToast]);

  const saveSetting = async (key, value) => {
    setSaving(true);
    try {
      await api.post('/api/admin/settings.php', {
        setting_key: key,
        setting_value: value,
      });
      showToast('Settings saved', 'success');
      const rolesRes = await api.get('/api/admin/roles.php?include_logs=1').catch(() => null);
      if (rolesRes?.activity_logs) setLogs(rolesRes.activity_logs);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <LoadingState label="Loading settings..." />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-[24px] font-semibold tracking-tight text-ink">Settings &amp; RBAC</h1>
        <p className="text-[14px] text-ink-muted">
          Configure store identity, GST billing defaults, shipping thresholds, and inspect role permissions.
        </p>
      </div>

      <div className="flex flex-wrap gap-1.5 border-b border-line pb-3">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`min-h-10 rounded-full px-4 text-[13px] font-medium transition-colors ${
              tab === t.id ? 'bg-ink text-white' : 'bg-surface text-ink-muted hover:text-ink'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'gst' && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            saveSetting('gst_config', gstForm);
          }}
          className="max-w-2xl space-y-5 rounded-control border border-line bg-surface p-6"
        >
          <div>
            <h2 className="text-[17px] font-semibold text-ink">Seller GST configuration</h2>
            <p className="mt-1 text-[13px] text-ink-muted">
              Used for CGST/SGST (intra-state) vs. IGST (inter-state) invoice generation. Leave legal entity
              fields blank until finalized.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label htmlFor="gst-legal" className="mb-1.5 block text-[13px] font-medium text-ink">
                Legal entity name
              </label>
              <input
                id="gst-legal"
                placeholder="Leave blank until finalized"
                value={gstForm.legal_entity_name}
                onChange={(e) => setGstForm((s) => ({ ...s, legal_entity_name: e.target.value }))}
                className="h-11 w-full rounded-[4px] border border-line-strong bg-surface px-3 text-[14px] focus:border-brand focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="gst-gstin" className="mb-1.5 block text-[13px] font-medium text-ink">
                Seller GSTIN (15 characters)
              </label>
              <input
                id="gst-gstin"
                placeholder="e.g. 24ABCDE1234F1Z5"
                value={gstForm.seller_gstin}
                onChange={(e) => setGstForm((s) => ({ ...s, seller_gstin: e.target.value.toUpperCase() }))}
                className="h-11 w-full rounded-[4px] border border-line-strong bg-surface px-3 font-mono text-[13.5px] focus:border-brand focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="gst-prefix" className="mb-1.5 block text-[13px] font-medium text-ink">
                Invoice prefix
              </label>
              <input
                id="gst-prefix"
                value={gstForm.invoice_prefix}
                onChange={(e) => setGstForm((s) => ({ ...s, invoice_prefix: e.target.value.toUpperCase() }))}
                className="h-11 w-full rounded-[4px] border border-line-strong bg-surface px-3 font-mono text-[13.5px] focus:border-brand focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="gst-state" className="mb-1.5 block text-[13px] font-medium text-ink">
                Registered state
              </label>
              <input
                id="gst-state"
                placeholder="e.g. Gujarat"
                value={gstForm.registered_state}
                onChange={(e) => setGstForm((s) => ({ ...s, registered_state: e.target.value }))}
                className="h-11 w-full rounded-[4px] border border-line-strong bg-surface px-3 text-[14px] focus:border-brand focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="gst-code" className="mb-1.5 block text-[13px] font-medium text-ink">
                GST state code (2 digits)
              </label>
              <input
                id="gst-code"
                maxLength={2}
                placeholder="e.g. 24"
                value={gstForm.registered_state_code}
                onChange={(e) => setGstForm((s) => ({ ...s, registered_state_code: e.target.value }))}
                className="h-11 w-full rounded-[4px] border border-line-strong bg-surface px-3 text-[14px] tabular-nums focus:border-brand focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="gst-rate" className="mb-1.5 block text-[13px] font-medium text-ink">
                Default GST rate (%)
              </label>
              <input
                id="gst-rate"
                type="number"
                min={0}
                max={28}
                step="0.5"
                value={gstForm.default_gst_rate}
                onChange={(e) => setGstForm((s) => ({ ...s, default_gst_rate: Number(e.target.value) }))}
                className="h-11 w-full rounded-[4px] border border-line-strong bg-surface px-3 text-[14px] tabular-nums focus:border-brand focus:outline-none"
              />
            </div>

            <div className="flex flex-col justify-center gap-2 pt-2">
              <label className="inline-flex items-center gap-2 text-[14px] text-ink">
                <input
                  type="checkbox"
                  checked={Boolean(gstForm.gst_enabled)}
                  onChange={(e) => setGstForm((s) => ({ ...s, gst_enabled: e.target.checked }))}
                  className="h-4 w-4 accent-brand"
                />
                Enable GST invoicing
              </label>
              <label className="inline-flex items-center gap-2 text-[14px] text-ink">
                <input
                  type="checkbox"
                  checked={Boolean(gstForm.prices_include_gst)}
                  onChange={(e) => setGstForm((s) => ({ ...s, prices_include_gst: e.target.checked }))}
                  className="h-4 w-4 accent-brand"
                />
                Catalog prices include GST
              </label>
            </div>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="btn-press inline-flex min-h-11 items-center gap-2 rounded-full bg-ink px-5 text-[14px] font-semibold text-white hover:bg-ink-hover disabled:opacity-50"
          >
            <Save className="h-4 w-4" />
            {saving ? 'Saving...' : 'Save GST settings'}
          </button>
        </form>
      )}

      {tab === 'store' && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            saveSetting('store_identity', storeForm);
          }}
          className="max-w-2xl space-y-4 rounded-control border border-line bg-surface p-6"
        >
          <h2 className="text-[17px] font-semibold text-ink">Store identity</h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="store-name" className="mb-1.5 block text-[13px] font-medium text-ink">
                Store name
              </label>
              <input
                id="store-name"
                value={storeForm.store_name}
                onChange={(e) => setStoreForm((s) => ({ ...s, store_name: e.target.value }))}
                className="h-11 w-full rounded-[4px] border border-line-strong bg-surface px-3 text-[14px] focus:border-brand focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="store-phone" className="mb-1.5 block text-[13px] font-medium text-ink">
                Support phone
              </label>
              <input
                id="store-phone"
                value={storeForm.support_phone}
                onChange={(e) => setStoreForm((s) => ({ ...s, support_phone: e.target.value }))}
                className="h-11 w-full rounded-[4px] border border-line-strong bg-surface px-3 text-[14px] focus:border-brand focus:outline-none"
              />
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="store-email" className="mb-1.5 block text-[13px] font-medium text-ink">
                Support email
              </label>
              <input
                id="store-email"
                type="email"
                value={storeForm.support_email}
                onChange={(e) => setStoreForm((s) => ({ ...s, support_email: e.target.value }))}
                className="h-11 w-full rounded-[4px] border border-line-strong bg-surface px-3 text-[14px] focus:border-brand focus:outline-none"
              />
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="store-tagline" className="mb-1.5 block text-[13px] font-medium text-ink">
                Tagline
              </label>
              <input
                id="store-tagline"
                value={storeForm.tagline}
                onChange={(e) => setStoreForm((s) => ({ ...s, tagline: e.target.value }))}
                className="h-11 w-full rounded-[4px] border border-line-strong bg-surface px-3 text-[14px] focus:border-brand focus:outline-none"
              />
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="store-addr" className="mb-1.5 block text-[13px] font-medium text-ink">
                Registered business address
              </label>
              <textarea
                id="store-addr"
                rows={3}
                value={storeForm.registered_address}
                onChange={(e) => setStoreForm((s) => ({ ...s, registered_address: e.target.value }))}
                className="w-full rounded-[4px] border border-line-strong bg-surface p-3 text-[14px] focus:border-brand focus:outline-none"
              />
            </div>
          </div>
          <button
            type="submit"
            disabled={saving}
            className="btn-press inline-flex min-h-11 items-center gap-2 rounded-full bg-ink px-5 text-[14px] font-semibold text-white hover:bg-ink-hover disabled:opacity-50"
          >
            <Save className="h-4 w-4" />
            {saving ? 'Saving...' : 'Save store identity'}
          </button>
        </form>
      )}

      {tab === 'shipping' && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            saveSetting('shipping_config', shippingForm);
          }}
          className="max-w-xl space-y-4 rounded-control border border-line bg-surface p-6"
        >
          <h2 className="text-[17px] font-semibold text-ink">Shipping &amp; returns</h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label htmlFor="ship-free" className="mb-1.5 block text-[13px] font-medium text-ink">
                Free shipping (INR)
              </label>
              <input
                id="ship-free"
                type="number"
                min={0}
                value={shippingForm.free_shipping_threshold}
                onChange={(e) =>
                  setShippingForm((s) => ({ ...s, free_shipping_threshold: Number(e.target.value) }))
                }
                className="h-11 w-full rounded-[4px] border border-line-strong bg-surface px-3 text-[14px] tabular-nums focus:border-brand focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="ship-fee" className="mb-1.5 block text-[13px] font-medium text-ink">
                Flat fee (INR)
              </label>
              <input
                id="ship-fee"
                type="number"
                min={0}
                value={shippingForm.flat_shipping_fee}
                onChange={(e) =>
                  setShippingForm((s) => ({ ...s, flat_shipping_fee: Number(e.target.value) }))
                }
                className="h-11 w-full rounded-[4px] border border-line-strong bg-surface px-3 text-[14px] tabular-nums focus:border-brand focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="ship-return" className="mb-1.5 block text-[13px] font-medium text-ink">
                Return window (days)
              </label>
              <input
                id="ship-return"
                type="number"
                min={0}
                max={90}
                value={shippingForm.return_window_days}
                onChange={(e) =>
                  setShippingForm((s) => ({ ...s, return_window_days: Number(e.target.value) }))
                }
                className="h-11 w-full rounded-[4px] border border-line-strong bg-surface px-3 text-[14px] tabular-nums focus:border-brand focus:outline-none"
              />
            </div>
          </div>
          <button
            type="submit"
            disabled={saving}
            className="btn-press inline-flex min-h-11 items-center gap-2 rounded-full bg-ink px-5 text-[14px] font-semibold text-white hover:bg-ink-hover disabled:opacity-50"
          >
            <Save className="h-4 w-4" />
            {saving ? 'Saving...' : 'Save shipping config'}
          </button>
        </form>
      )}

      {tab === 'roles' && (
        <div className="rounded-control border border-line bg-surface">
          <div className="flex items-center gap-2 border-b border-line px-5 py-4">
            <Shield className="h-4.5 w-4.5 text-brand" aria-hidden="true" />
            <h2 className="text-[16px] font-semibold text-ink">Role-Based Access Control matrix</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-[13.5px]">
              <thead className="bg-surface-sunk text-[12px] font-medium text-ink-muted">
                <tr>
                  <th className="px-5 py-3">Permission</th>
                  {roles.map((r) => (
                    <th key={r.role_key} className="px-3 py-3 text-center">
                      <div>{r.role_name}</div>
                      <div className="text-[11px] font-normal text-ink-subtle tabular-nums">
                        {r.user_count} users
                      </div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {permissions.map((p) => (
                  <tr key={p.permission_key}>
                    <td className="px-5 py-3">
                      <p className="font-mono text-[12.5px] font-medium text-ink">{p.permission_key}</p>
                      <p className="text-[12px] text-ink-muted">{p.description}</p>
                    </td>
                    {roles.map((r) => {
                      const has = r.role_key === 'admin' || r.permissions.includes(p.permission_key);
                      return (
                        <td key={r.role_key} className="px-3 py-3 text-center">
                          {has ? (
                            <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-ok-soft text-ok">
                              <Check className="h-3.5 w-3.5" aria-hidden="true" />
                            </span>
                          ) : (
                            <span className="text-ink-subtle">—</span>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'logs' && (
        <div className="rounded-control border border-line bg-surface">
          <div className="border-b border-line px-5 py-4">
            <h2 className="text-[16px] font-semibold text-ink">Recent staff &amp; admin activity</h2>
          </div>
          {logs.length === 0 ? (
            <p className="p-8 text-center text-[14px] text-ink-muted">No activity recorded yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-[13.5px]">
                <thead className="bg-surface-sunk text-[12px] font-medium text-ink-muted">
                  <tr>
                    <th className="px-5 py-3">Time</th>
                    <th className="px-4 py-3">Actor</th>
                    <th className="px-4 py-3">Action</th>
                    <th className="px-4 py-3">Entity</th>
                    <th className="px-5 py-3">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {logs.map((l) => (
                    <tr key={l.log_id}>
                      <td className="px-5 py-3 text-ink-muted tabular-nums">
                        {formatDate(l.created_at, true)}
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-medium text-ink">{l.actor_name}</p>
                        {l.actor_email && <p className="text-[12px] text-ink-muted">{l.actor_email}</p>}
                      </td>
                      <td className="px-4 py-3 font-mono text-[12.5px] text-ink">{l.action}</td>
                      <td className="px-4 py-3 text-ink-muted">
                        {l.entity_type}
                        {l.entity_id ? ` #${l.entity_id}` : ''}
                      </td>
                      <td className="px-5 py-3 font-mono text-[12px] text-ink-muted">
                        {Object.keys(l.metadata || {}).length ? JSON.stringify(l.metadata) : '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
