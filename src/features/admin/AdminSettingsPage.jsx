import { useEffect, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import {
  Activity,
  Building2,
  Check,
  ReceiptIndianRupee,
  Save,
  Shield,
  Store,
  Truck,
} from 'lucide-react';
import { api } from '@/services/apiClient';
import { formatDate, formatINR } from '@/utils/format';
import { SPRING_GLASS_BOUNCE, SPRING_GLASS_CARD, SPRING_SETTLE } from '@/utils/animations';
import { useToast } from '@/contexts/ToastContext';


const TABS = [
  { id: 'gst', label: 'GST & Billing', icon: ReceiptIndianRupee },
  { id: 'store', label: 'Store Identity', icon: Store },
  { id: 'shipping', label: 'Shipping & Returns', icon: Truck },
  { id: 'roles', label: 'Roles & Permissions', icon: Shield },
  { id: 'logs', label: 'Activity Log', icon: Activity },
];

function Toggle({ checked, onChange, label, desc }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className="flex w-full cursor-pointer items-center justify-between gap-3 rounded-2xl bg-canvas/80 px-4 py-3 text-left transition-colors hover:bg-canvas"
    >
      <div className="min-w-0">
        <p className="text-[14px] font-medium text-ink">{label}</p>
        {desc && <p className="text-[12px] text-ink-muted">{desc}</p>}
      </div>
      <span
        className={`relative inline-flex h-6 w-11 shrink-0 rounded-full p-0.5 transition-colors ${
          checked ? 'bg-black' : 'bg-black/15'
        }`}
      >
        <motion.span
          layout
          transition={SPRING_GLASS_BOUNCE}
          className={`h-5 w-5 rounded-full bg-white shadow-sm ${checked ? 'ml-auto' : ''}`}
        />
      </span>
    </button>
  );
}

export function AdminSettingsPage() {
  const { showToast } = useToast();
  const reduceMotion = useReducedMotion();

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

  const inputCls =
    'h-11 w-full rounded-xl border border-black/[0.1] bg-canvas px-3.5 text-[14px] text-ink placeholder:text-ink-subtle transition-colors focus:border-brand focus:bg-white focus:outline-none focus:ring-3 focus:ring-brand/12';

  const gstConfigured = Boolean(gstForm.seller_gstin?.trim() && gstForm.registered_state?.trim());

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
            Settings &amp; RBAC
          </h1>
          <p className="mt-1.5 text-[14px] text-ink-muted">
            Store identity, GST billing defaults, shipping thresholds, and access controls.
          </p>
        </div>

        {!loading && (
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[13px] font-semibold ${
              gstConfigured ? 'bg-ok-soft text-ok' : 'bg-warn-soft text-warn'
            }`}
          >
            <span
              className={`h-1.5 w-1.5 rounded-full ${gstConfigured ? 'bg-ok' : 'bg-warn'}`}
              aria-hidden="true"
            />
            {gstConfigured ? 'GST configured' : 'GSTIN incomplete'}
          </span>
        )}
      </motion.div>

      {/* Segmented Tab Rail */}
      <div className="no-scrollbar flex gap-1.5 overflow-x-auto rounded-plinth border border-black/[0.06] bg-surface p-2 shadow-(--shadow-card)">
        {TABS.map((t) => {
          const Icon = t.icon;
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`relative flex min-h-9.5 shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 text-[13px] font-medium transition-colors ${
                active ? 'text-white' : 'text-ink-muted hover:bg-canvas hover:text-ink'
              }`}
            >
              {active && (
                <motion.span
                  layoutId="settings-tab-pill"
                  transition={reduceMotion ? { duration: 0.14 } : SPRING_GLASS_BOUNCE}
                  aria-hidden="true"
                  className="absolute inset-0 rounded-full bg-black shadow-sm"
                />
              )}
              <Icon className="relative z-10 h-3.5 w-3.5" aria-hidden="true" />
              <span className="relative z-10">{t.label}</span>
            </button>
          );
        })}
      </div>

      {loading ? (
        <div className="h-80 animate-pulse rounded-plinth bg-black/[0.04]" aria-busy="true" />
      ) : tab === 'gst' ? (
        <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[1fr_320px]">
          <motion.form
            key="settings-gst"
            initial={reduceMotion ? false : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={SPRING_GLASS_CARD}
            onSubmit={(e) => {
              e.preventDefault();
              saveSetting('gst_config', gstForm);
            }}
            className="space-y-5 rounded-plinth border border-black/[0.06] bg-surface p-5 shadow-(--shadow-card) sm:p-6"
          >
            <div>
              <h2 className="font-display text-[17px] font-semibold tracking-[-0.02em] text-ink">
                Seller GST configuration
              </h2>
              <p className="mt-1 text-[13px] text-ink-muted">
                Drives CGST/SGST (intra-state) vs. IGST (inter-state) invoice splits. Leave legal
                entity fields blank until finalized.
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
                  className={inputCls}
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
                  onChange={(e) =>
                    setGstForm((s) => ({ ...s, seller_gstin: e.target.value.toUpperCase() }))
                  }
                  className={`${inputCls} font-mono`}
                />
              </div>

              <div>
                <label htmlFor="gst-prefix" className="mb-1.5 block text-[13px] font-medium text-ink">
                  Invoice prefix
                </label>
                <input
                  id="gst-prefix"
                  value={gstForm.invoice_prefix}
                  onChange={(e) =>
                    setGstForm((s) => ({ ...s, invoice_prefix: e.target.value.toUpperCase() }))
                  }
                  className={`${inputCls} font-mono`}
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
                  className={inputCls}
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
                  onChange={(e) =>
                    setGstForm((s) => ({ ...s, registered_state_code: e.target.value }))
                  }
                  className={`${inputCls} tabular-nums`}
                />
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="gst-rate" className="mb-1.5 block text-[13px] font-medium text-ink">
                  Default GST rate (%)
                </label>
                <input
                  id="gst-rate"
                  name="default_gst_rate"
                  type="number"
                  min={0}
                  max={28}
                  step="0.5"
                  value={gstForm.default_gst_rate}
                  onChange={(e) =>
                    setGstForm((s) => ({ ...s, default_gst_rate: Number(e.target.value) }))
                  }
                  className={`${inputCls} tabular-nums`}
                />
              </div>

              <div className="space-y-2.5 sm:col-span-2">
                <Toggle
                  checked={Boolean(gstForm.gst_enabled)}
                  onChange={(val) => setGstForm((s) => ({ ...s, gst_enabled: val }))}
                  label="Enable GST invoicing"
                  desc="Automatically issue tax invoice numbers for fulfilled orders."
                />
                <Toggle
                  checked={Boolean(gstForm.prices_include_gst)}
                  onChange={(val) => setGstForm((s) => ({ ...s, prices_include_gst: val }))}
                  label="Catalog prices include GST"
                  desc="Back-calculates taxable value from listed MRP/selling price."
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={saving}
              className="btn-press inline-flex min-h-10.5 cursor-pointer items-center gap-2 rounded-full bg-black px-5 text-[14px] font-semibold text-white hover:bg-ink-hover disabled:opacity-50"
            >
              <Save className="h-4 w-4" aria-hidden="true" />
              {saving ? 'Saving...' : 'Save GST settings'}
            </button>
          </motion.form>

          {/* Live Black Invoice Preview */}
          <motion.aside
            initial={reduceMotion ? false : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ ...SPRING_SETTLE, delay: 0.06 }}
            className="rounded-plinth bg-obsidian p-5 text-white lg:sticky lg:top-6"
          >
            <p className="text-[11px] font-medium tracking-[0.02em] text-white/62">
              Invoice header preview
            </p>
            <p className="mt-3 font-display text-[20px] font-semibold tracking-[-0.025em]">
              {gstForm.legal_entity_name || storeForm.store_name || 'Silo'}
            </p>
            <p className="mt-1 font-mono text-[12px] text-white/75">
              {gstForm.seller_gstin || 'GSTIN NOT SET'}
            </p>
            <div className="mt-5 space-y-2.5 border-t border-white/12 pt-4 text-[13px]">
              <div className="flex justify-between gap-2">
                <span className="text-white/65">Sample #</span>
                <span className="font-mono font-semibold">
                  {(gstForm.invoice_prefix || 'SILO')}/26-27/0001
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-white/65">Origin</span>
                <span className="tabular-nums">
                  {gstForm.registered_state || '—'}
                  {gstForm.registered_state_code ? ` (${gstForm.registered_state_code})` : ''}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-white/65">Tax rate</span>
                <span className="tabular-nums">
                  {gstForm.default_gst_rate}% {gstForm.prices_include_gst ? '(incl.)' : '(excl.)'}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-white/65">Status</span>
                <span>{gstForm.gst_enabled ? 'Enabled' : 'Disabled'}</span>
              </div>
            </div>
          </motion.aside>
        </div>
      ) : tab === 'store' ? (
        <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[1fr_320px]">
          <motion.form
            key="settings-store"
            initial={reduceMotion ? false : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={SPRING_GLASS_CARD}
            onSubmit={(e) => {
              e.preventDefault();
              saveSetting('store_identity', storeForm);
            }}
            className="space-y-4 rounded-plinth border border-black/[0.06] bg-surface p-5 shadow-(--shadow-card) sm:p-6"
          >
            <h2 className="font-display text-[17px] font-semibold tracking-[-0.02em] text-ink">
              Store identity
            </h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="store-name" className="mb-1.5 block text-[13px] font-medium text-ink">
                  Store name
                </label>
                <input
                  id="store-name"
                  value={storeForm.store_name}
                  onChange={(e) => setStoreForm((s) => ({ ...s, store_name: e.target.value }))}
                  className={inputCls}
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
                  className={inputCls}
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
                  className={inputCls}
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
                  className={inputCls}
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
                  onChange={(e) =>
                    setStoreForm((s) => ({ ...s, registered_address: e.target.value }))
                  }
                  className="w-full rounded-xl border border-black/[0.1] bg-canvas p-3.5 text-[14px] text-ink placeholder:text-ink-subtle transition-colors focus:border-brand focus:bg-white focus:outline-none focus:ring-3 focus:ring-brand/12"
                />
              </div>
            </div>
            <button
              type="submit"
              disabled={saving}
              className="btn-press inline-flex min-h-10.5 cursor-pointer items-center gap-2 rounded-full bg-black px-5 text-[14px] font-semibold text-white hover:bg-ink-hover disabled:opacity-50"
            >
              <Save className="h-4 w-4" aria-hidden="true" />
              {saving ? 'Saving...' : 'Save store identity'}
            </button>
          </motion.form>

          <motion.aside
            initial={reduceMotion ? false : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ ...SPRING_SETTLE, delay: 0.06 }}
            className="rounded-plinth bg-obsidian p-5 text-white"
          >
            <Building2 className="h-5 w-5 text-white/65" aria-hidden="true" />
            <p className="mt-4 font-display text-[22px] font-semibold tracking-[-0.03em]">
              {storeForm.store_name || 'Silo'}
            </p>
            <p className="mt-1 text-[13px] text-white/68">
              {storeForm.tagline || 'Store tagline appears on headers and invoices.'}
            </p>
            <div className="mt-5 space-y-1.5 border-t border-white/12 pt-4 text-[12px] text-white/75">
              <p>{storeForm.support_email || 'No support email set'}</p>
              <p className="tabular-nums">{storeForm.support_phone || 'No support phone set'}</p>
              {storeForm.registered_address && (
                <p className="whitespace-pre-line pt-1 text-white/62">
                  {storeForm.registered_address}
                </p>
              )}
            </div>
          </motion.aside>
        </div>
      ) : tab === 'shipping' ? (
        <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[1fr_320px]">
          <motion.form
            key="settings-shipping"
            initial={reduceMotion ? false : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={SPRING_GLASS_CARD}
            onSubmit={(e) => {
              e.preventDefault();
              saveSetting('shipping_config', shippingForm);
            }}
            className="space-y-5 rounded-plinth border border-black/[0.06] bg-surface p-5 shadow-(--shadow-card) sm:p-6"
          >
            <h2 className="font-display text-[17px] font-semibold tracking-[-0.02em] text-ink">
              Shipping &amp; returns
            </h2>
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
                    setShippingForm((s) => ({
                      ...s,
                      free_shipping_threshold: Number(e.target.value),
                    }))
                  }
                  className={`${inputCls} tabular-nums`}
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
                    setShippingForm((s) => ({
                      ...s,
                      flat_shipping_fee: Number(e.target.value),
                    }))
                  }
                  className={`${inputCls} tabular-nums`}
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
                    setShippingForm((s) => ({
                      ...s,
                      return_window_days: Number(e.target.value),
                    }))
                  }
                  className={`${inputCls} tabular-nums`}
                />
              </div>
            </div>
            <button
              type="submit"
              disabled={saving}
              className="btn-press inline-flex min-h-10.5 cursor-pointer items-center gap-2 rounded-full bg-black px-5 text-[14px] font-semibold text-white hover:bg-ink-hover disabled:opacity-50"
            >
              <Save className="h-4 w-4" aria-hidden="true" />
              {saving ? 'Saving...' : 'Save shipping config'}
            </button>
          </motion.form>

          <motion.aside
            initial={reduceMotion ? false : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ ...SPRING_SETTLE, delay: 0.06 }}
            className="rounded-plinth bg-obsidian p-5 text-white"
          >
            <p className="text-[11px] font-medium tracking-[0.02em] text-white/62">
              Policy summary
            </p>
            <p className="mt-3 font-display text-[20px] font-semibold tabular-nums">
              Free over {formatINR(shippingForm.free_shipping_threshold)}
            </p>
            <div className="mt-4 space-y-2 border-t border-white/12 pt-4 text-[13px] text-white/75 tabular-nums">
              <div className="flex justify-between">
                <span className="text-white/65">Below threshold</span>
                <span>{formatINR(shippingForm.flat_shipping_fee)} flat</span>
              </div>
              <div className="flex justify-between">
                <span className="text-white/65">Returns / replace</span>
                <span>{shippingForm.return_window_days} days</span>
              </div>
            </div>
          </motion.aside>
        </div>
      ) : tab === 'roles' ? (
        <motion.section
          key="settings-roles"
          initial={reduceMotion ? false : { opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={SPRING_GLASS_CARD}
          className="overflow-hidden rounded-plinth border border-black/[0.06] bg-surface shadow-(--shadow-card)"
        >
          <div className="flex items-center justify-between border-b border-black/[0.06] px-5 py-4 sm:px-6">
            <div className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-black text-white">
                <Shield className="h-4 w-4" aria-hidden="true" />
              </span>
              <div>
                <h2 className="font-display text-[16px] font-semibold tracking-[-0.02em] text-ink">
                  Role-Based Access Control matrix
                </h2>
                <p className="text-[12px] text-ink-muted">
                  Read-only permission map across active store roles
                </p>
              </div>
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-[14px]">
              <thead className="bg-canvas/75 text-[12px] font-medium text-ink-muted">
                <tr>
                  <th className="px-6 py-3">Permission</th>
                  {roles.map((r) => (
                    <th key={r.role_key} className="px-4 py-3 text-center">
                      <div className="text-ink">{r.role_name}</div>
                      <div className="mt-0.5 text-[11px] font-normal text-ink-subtle tabular-nums">
                        {r.user_count} {r.user_count === 1 ? 'user' : 'users'}
                      </div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-black/[0.05]">
                {permissions.map((p) => (
                  <tr key={p.permission_key} className="transition-colors hover:bg-canvas/55">
                    <td className="px-6 py-3">
                      <span className="inline-flex rounded-full bg-canvas px-2.5 py-0.5 font-mono text-[12px] font-medium text-ink">
                        {p.permission_key}
                      </span>
                      <p className="mt-1 text-[12px] text-ink-muted">{p.description}</p>
                    </td>
                    {roles.map((r) => {
                      const has =
                        r.role_key === 'admin' || (r.permissions || []).includes(p.permission_key);
                      return (
                        <td key={r.role_key} className="px-4 py-3 text-center">
                          {has ? (
                            <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-ok-soft text-ok">
                              <Check className="h-3.5 w-3.5" strokeWidth={2.5} aria-hidden="true" />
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
        </motion.section>
      ) : (
        <motion.section
          key="settings-logs"
          initial={reduceMotion ? false : { opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={SPRING_GLASS_CARD}
          className="overflow-hidden rounded-plinth border border-black/[0.06] bg-surface shadow-(--shadow-card)"
        >
          <div className="flex items-center justify-between border-b border-black/[0.06] px-5 py-4 sm:px-6">
            <h2 className="font-display text-[16px] font-semibold tracking-[-0.02em] text-ink">
              Recent staff &amp; admin activity
            </h2>
            <span className="rounded-full bg-canvas px-2.5 py-0.5 text-[12px] font-semibold text-ink-muted tabular-nums">
              {logs.length} events
            </span>
          </div>
          {logs.length === 0 ? (
            <div className="px-6 py-16 text-center text-[14px] text-ink-muted">
              No activity recorded yet.
            </div>
          ) : (
            <>
              <div className="hidden overflow-x-auto md:block">
                <table className="w-full text-left text-[13px]">
                  <thead className="bg-canvas/75 text-[12px] font-medium text-ink-muted">
                    <tr>
                      <th className="px-6 py-3">Time</th>
                      <th className="px-4 py-3">Actor</th>
                      <th className="px-4 py-3">Action</th>
                      <th className="px-4 py-3">Entity</th>
                      <th className="px-6 py-3">Details</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-black/[0.05]">
                    {logs.map((l) => (
                      <tr key={l.log_id} className="transition-colors hover:bg-canvas/55">
                        <td className="px-6 py-3 text-ink-muted tabular-nums">
                          {formatDate(l.created_at, true)}
                        </td>
                        <td className="px-4 py-3">
                          <p className="font-medium text-ink">{l.actor_name}</p>
                          {l.actor_email && (
                            <p className="text-[12px] text-ink-muted">{l.actor_email}</p>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          <span className="inline-flex rounded-full bg-canvas px-2.5 py-0.5 font-mono text-[12px] font-medium text-ink">
                            {l.action}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-ink-muted tabular-nums">
                          {l.entity_type}
                          {l.entity_id ? ` #${l.entity_id}` : ''}
                        </td>
                        <td className="px-6 py-3 text-[12px] text-ink-muted">
                          {Object.keys(l.metadata || {}).length > 0 ? (
                            <div className="flex flex-wrap gap-1.5">
                              {Object.entries(l.metadata).map(([k, v]) => (
                                <span
                                  key={k}
                                  className="inline-flex items-center gap-1 rounded-[6px] bg-canvas px-2 py-0.5 font-mono text-[11px] text-ink"
                                >
                                  <span className="text-ink-subtle">{k}:</span>
                                  <span>{typeof v === 'object' ? JSON.stringify(v) : String(v)}</span>
                                </span>
                              ))}
                            </div>
                          ) : (
                            '—'
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="divide-y divide-black/[0.06] md:hidden">
                {logs.map((l) => (
                  <div key={l.log_id} className="space-y-1.5 p-4 text-[13px]">
                    <div className="flex items-center justify-between gap-2">
                      <span className="rounded-full bg-canvas px-2 py-0.5 font-mono text-[11px] font-medium text-ink">
                        {l.action}
                      </span>
                      <span className="text-[11px] text-ink-muted tabular-nums">
                        {formatDate(l.created_at, true)}
                      </span>
                    </div>
                    <p className="font-medium text-ink">
                      {l.actor_name}{' '}
                      <span className="font-normal text-ink-muted">
                        · {l.entity_type}
                        {l.entity_id ? ` #${l.entity_id}` : ''}
                      </span>
                    </p>
                  </div>
                ))}
              </div>
            </>
          )}
        </motion.section>
      )}
    </div>
  );
}
