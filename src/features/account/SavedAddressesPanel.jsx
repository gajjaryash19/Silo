import { useEffect, useState } from 'react';
import { MapPin, Plus, Trash2 } from 'lucide-react';
import { api } from '@/services/apiClient';
import { useToast } from '@/contexts/ToastContext';

const EMPTY = {
  address_id: 0,
  label: 'Home',
  recipient_name: '',
  phone: '',
  address_line: '',
  city: '',
  state_code: '',
  pincode: '',
  is_default: false,
};

export function AddressesPanel() {
  const { showToast } = useToast();
  const [addresses, setAddresses] = useState([]);
  const [states, setStates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(EMPTY);
  const [saving, setSaving] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const res = await api.get('/api/addresses.php');
      setAddresses(res.addresses || []);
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
    setSaving(true);
    try {
      await api.post('/api/addresses.php', { action: 'save', ...form });
      showToast('Address saved', 'success');
      setShowForm(false);
      setForm(EMPTY);
      load();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    try {
      await api.post('/api/addresses.php', { action: 'delete', address_id: id });
      showToast('Address removed', 'info');
      load();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  if (loading) return <p className="py-10 text-center text-[14px] text-ink-muted">Loading addresses...</p>;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-[20px] font-semibold tracking-[-0.02em] text-ink">Saved addresses</h2>
          <p className="mt-0.5 text-[13.5px] text-ink-muted">Manage delivery destinations for faster checkout.</p>
        </div>
        <button
          type="button"
          onClick={() => {
            setForm(EMPTY);
            setShowForm((v) => !v);
          }}
          className="btn-press inline-flex min-h-10 items-center gap-1.5 rounded-full bg-obsidian px-4 text-[13px] font-semibold text-white"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          {showForm ? 'Cancel' : 'Add address'}
        </button>
      </div>

      {showForm && (
        <form onSubmit={handleSave} className="space-y-3 rounded-[20px] bg-canvas p-5 ring-1 ring-black/[0.05]">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <input required placeholder="Label (Home / Office)" value={form.label} onChange={(e) => setForm((f) => ({ ...f, label: e.target.value }))} className="h-11 rounded-[10px] border border-line-strong bg-surface px-3 text-[14px]" />
            <input required placeholder="Recipient name" value={form.recipient_name} onChange={(e) => setForm((f) => ({ ...f, recipient_name: e.target.value }))} className="h-11 rounded-[10px] border border-line-strong bg-surface px-3 text-[14px]" />
            <input required placeholder="Phone number" value={form.phone} onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))} className="h-11 rounded-[10px] border border-line-strong bg-surface px-3 text-[14px] tabular-nums" />
            <input required maxLength={6} placeholder="6-digit PIN code" value={form.pincode} onChange={(e) => setForm((f) => ({ ...f, pincode: e.target.value.replace(/\D/g, '').slice(0, 6) }))} className="h-11 rounded-[10px] border border-line-strong bg-surface px-3 text-[14px] tabular-nums" />
            <input required placeholder="City" value={form.city} onChange={(e) => setForm((f) => ({ ...f, city: e.target.value }))} className="h-11 rounded-[10px] border border-line-strong bg-surface px-3 text-[14px]" />
            <select value={form.state_code} onChange={(e) => setForm((f) => ({ ...f, state_code: e.target.value }))} className="h-11 rounded-[10px] border border-line-strong bg-surface px-3 text-[14px]">
              <option value="">Select state</option>
              {states.map((st) => (
                <option key={st.code} value={st.code}>{st.name} ({st.code})</option>
              ))}
            </select>
            <textarea required rows={2} placeholder="House / flat, building, street, landmark" value={form.address_line} onChange={(e) => setForm((f) => ({ ...f, address_line: e.target.value }))} className="rounded-[10px] border border-line-strong bg-surface p-3 text-[14px] sm:col-span-2" />
          </div>
          <label className="inline-flex items-center gap-2 text-[13.5px] text-ink">
            <input type="checkbox" checked={form.is_default} onChange={(e) => setForm((f) => ({ ...f, is_default: e.target.checked }))} className="h-4 w-4 accent-brand" />
            Set as default address
          </label>
          <div>
            <button type="submit" disabled={saving} className="btn-press min-h-10 rounded-full bg-brand px-5 text-[13px] font-semibold text-white disabled:opacity-50">
              {saving ? 'Saving...' : 'Save address'}
            </button>
          </div>
        </form>
      )}

      {addresses.length === 0 ? (
        <p className="rounded-[18px] bg-canvas px-5 py-6 text-[13.5px] text-ink-muted">No saved addresses yet.</p>
      ) : (
        <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {addresses.map((a) => (
            <li key={a.address_id} className="flex flex-col justify-between rounded-[18px] bg-canvas p-5 ring-1 ring-black/[0.05]">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-ink">
                    <MapPin className="h-4 w-4 text-brand" aria-hidden="true" />
                    {a.label}
                  </span>
                  {a.is_default && <span className="rounded-full bg-ok-soft px-2 py-0.5 text-[11px] font-semibold text-ok">Default</span>}
                </div>
                <p className="mt-2 font-medium text-ink">{a.recipient_name}</p>
                <p className="text-[13px] text-ink-muted">{a.address_line}</p>
                <p className="text-[13px] text-ink-muted tabular-nums">
                  {a.city}{a.state_name ? `, ${a.state_name}` : ''} — {a.pincode}
                </p>
                <p className="mt-1 text-[12.5px] text-ink-muted tabular-nums">{a.phone}</p>
              </div>
              <div className="mt-3 flex justify-end">
                <button type="button" onClick={() => handleDelete(a.address_id)} aria-label={`Delete ${a.label}`} className="inline-flex h-9 w-9 items-center justify-center rounded-full text-ink-muted hover:bg-danger-soft hover:text-danger">
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
