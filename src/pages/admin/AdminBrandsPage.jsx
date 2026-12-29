import { useEffect, useState } from 'react';
import { Plus, Pencil, Trash2, Upload } from 'lucide-react';
import { api } from '../../lib/api';
import { useToast } from '../../context/ToastContext';
import { LoadingState } from '../../components/ui/LoadingState';
import { Modal } from '../../components/ui/Modal';

export function AdminBrandsPage() {
  const { showToast } = useToast();
  const [brands, setBrands] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(null);
  const [name, setName] = useState('');
  const [logoFile, setLogoFile] = useState(null);
  const [saving, setSaving] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const res = await api.get('/api/admin/brands.php');
      setBrands(res.brands || []);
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

  const openModal = (mode, brand = null) => {
    setName(brand?.brand_name || '');
    setLogoFile(null);
    setModal({ mode, brand });
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const fd = new FormData();
      fd.append('action', modal.mode);
      if (modal.mode === 'edit') fd.append('brand_id', String(modal.brand.brand_id));
      fd.append('brand_name', name.trim());
      if (logoFile) fd.append('brand_logo', logoFile);
      const res = await api.postForm('/api/admin/brands.php', fd);
      showToast(res.message, 'success');
      setModal(null);
      load();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (brand) => {
    if (!window.confirm(`Delete brand "${brand.brand_name}"?`)) return;
    try {
      const res = await api.post('/api/admin/brands.php', { action: 'delete', brand_id: brand.brand_id });
      showToast(res.message, 'info');
      setBrands((prev) => prev.filter((b) => b.brand_id !== brand.brand_id));
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Brands</h1>
          <p className="text-sm text-slate-500">Manage device manufacturers and logos.</p>
        </div>
        <button
          type="button"
          onClick={() => openModal('add')}
          className="inline-flex items-center gap-2 rounded-full bg-brand px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-hover"
        >
          <Plus className="h-4 w-4" /> Add Brand
        </button>
      </div>

      <div className="rounded-2xl border border-slate-200/80 bg-white p-5">
        {loading ? (
          <LoadingState label="Loading brands..." />
        ) : brands.length === 0 ? (
          <p className="py-10 text-center text-sm text-slate-500">No brands yet.</p>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {brands.map((b) => (
              <div
                key={b.brand_id}
                className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200/80 p-4"
              >
                <div className="flex items-center gap-3">
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-slate-50 p-1.5">
                    {b.logo_src ? (
                      <img src={b.logo_src} alt={b.brand_name} className="h-full w-full object-contain" />
                    ) : (
                      <span className="text-lg font-bold text-brand">{b.brand_name.slice(0, 1)}</span>
                    )}
                  </div>
                  <div>
                    <p className="font-semibold text-slate-900">{b.brand_name}</p>
                    <p className="text-xs text-slate-500">{b.product_count} products</p>
                  </div>
                </div>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => openModal('edit', b)}
                    className="flex h-8 w-8 items-center justify-center rounded-full text-slate-500 hover:bg-slate-100 hover:text-brand"
                  >
                    <Pencil className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(b)}
                    className="flex h-8 w-8 items-center justify-center rounded-full text-slate-500 hover:bg-red-50 hover:text-red-600"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <Modal open={Boolean(modal)} onClose={() => setModal(null)} title={modal?.mode === 'edit' ? 'Edit Brand' : 'Add Brand'}>
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Brand Name</label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm"
            />
          </div>
          <label className="flex h-12 cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-slate-300 bg-slate-50 text-xs font-medium text-slate-600">
            <Upload className="h-4 w-4" />
            {logoFile ? logoFile.name : 'Upload logo (optional)'}
            <input type="file" accept="image/*" onChange={(e) => setLogoFile(e.target.files?.[0] || null)} className="hidden" />
          </label>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setModal(null)} className="rounded-full border border-slate-200 px-4 py-2 text-sm">
              Cancel
            </button>
            <button type="submit" disabled={saving} className="rounded-full bg-brand px-5 py-2 text-sm font-semibold text-white">
              {saving ? 'Saving...' : 'Save Brand'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
