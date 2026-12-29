import { useEffect, useState } from 'react';
import { Pencil, Plus, Trash2, Upload } from 'lucide-react';
import { api } from '../../lib/api';
import { useToast } from '../../context/ToastContext';
import { LoadingState } from '../../components/ui/LoadingState';
import { Modal } from '../../components/ui/Modal';
import { ConfirmModal } from '../../components/ui/ConfirmModal';

export function AdminBrandsPage() {
  const { showToast } = useToast();
  const [brands, setBrands] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(null);
  const [name, setName] = useState('');
  const [logoFile, setLogoFile] = useState(null);
  const [logoPreview, setLogoPreview] = useState('');
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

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

  useEffect(() => {
    if (!logoFile) {
      setLogoPreview('');
      return undefined;
    }
    const url = URL.createObjectURL(logoFile);
    setLogoPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [logoFile]);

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
      await api.postForm('/api/admin/brands.php', fd);
      showToast(modal.mode === 'edit' ? 'Changes saved' : 'Brand added', 'success');
      setModal(null);
      load();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.post('/api/admin/brands.php', {
        action: 'delete',
        brand_id: deleteTarget.brand_id,
      });
      setBrands((prev) => prev.filter((b) => b.brand_id !== deleteTarget.brand_id));
      showToast('Brand deleted', 'info');
      setDeleteTarget(null);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setDeleting(false);
    }
  };

  const currentLogoSrc = logoPreview || modal?.brand?.logo_src || '';

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-[24px] font-semibold tracking-[-0.025em] text-ink">Brands</h1>
          <p className="text-[14px] text-ink-muted">Manage device manufacturers and logos.</p>
        </div>
        <button
          type="button"
          onClick={() => openModal('add')}
          className="btn-press inline-flex min-h-[44px] items-center gap-2 rounded-full bg-brand px-5 text-[14px] font-semibold text-white hover:bg-brand-hover"
        >
          <Plus className="h-4 w-4" /> Add brand
        </button>
      </div>

      <div className="rounded-[10px] border border-line bg-surface p-5">
        {loading ? (
          <LoadingState label="Loading brands..." />
        ) : brands.length === 0 ? (
          <p className="py-10 text-center text-[14px] text-ink-muted">No brands yet.</p>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {brands.map((b) => (
              <div
                key={b.brand_id}
                className="flex items-center justify-between gap-3 rounded-[10px] border border-line p-4"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[8px] bg-surface-sunk p-1.5">
                    {b.logo_src ? (
                      <img src={b.logo_src} alt={b.brand_name} className="h-full w-full object-contain" />
                    ) : (
                      <span className="text-[17px] font-semibold text-ink">
                        {b.brand_name.slice(0, 1)}
                      </span>
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-ink">{b.brand_name}</p>
                    <p className="text-[12px] text-ink-muted tabular-nums">
                      {b.product_count} product{Number(b.product_count) === 1 ? '' : 's'}
                    </p>
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-1">
                  <button
                    type="button"
                    onClick={() => openModal('edit', b)}
                    aria-label={`Edit ${b.brand_name}`}
                    className="inline-flex h-11 w-11 items-center justify-center rounded-full text-ink-muted hover:bg-surface-sunk hover:text-brand"
                  >
                    <Pencil className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(b)}
                    aria-label={`Delete ${b.brand_name}`}
                    className="inline-flex h-11 w-11 items-center justify-center rounded-full text-ink-muted hover:bg-danger-soft hover:text-danger"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <Modal
        open={Boolean(modal)}
        onClose={() => setModal(null)}
        title={modal?.mode === 'edit' ? 'Edit brand' : 'Add brand'}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label htmlFor="br-name" className="mb-1.5 block text-[13px] font-medium text-ink">
              Brand name
            </label>
            <input
              id="br-name"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="h-11 w-full rounded-[4px] border border-line-strong bg-surface px-3 text-[14px]"
            />
          </div>

          {currentLogoSrc && (
            <div className="flex items-center gap-3 rounded-[8px] bg-canvas p-3">
              <div className="flex h-14 w-14 items-center justify-center rounded-[8px] bg-surface p-2">
                <img src={currentLogoSrc} alt="Logo preview" className="h-full w-full object-contain" />
              </div>
              <p className="text-[12px] text-ink-muted">
                {logoFile ? logoFile.name : 'Current brand logo'}
              </p>
            </div>
          )}

          <label className="flex min-h-[44px] cursor-pointer items-center justify-center gap-2 rounded-[4px] border border-dashed border-line-strong bg-canvas px-3 text-[13px] font-medium text-ink-muted hover:text-ink">
            <Upload className="h-4 w-4" />
            {logoFile ? 'Replace selected logo' : 'Upload logo (JPG, PNG, WEBP, SVG, GIF, AVIF)'}
            <input
              type="file"
              accept="image/*"
              onChange={(e) => setLogoFile(e.target.files?.[0] || null)}
              className="hidden"
            />
          </label>
          <div className="flex justify-end gap-2.5">
            <button
              type="button"
              onClick={() => setModal(null)}
              className="btn-press min-h-[44px] rounded-[10px] border border-line-strong px-4 text-[14px] font-medium text-ink"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="btn-press min-h-[44px] rounded-[10px] bg-brand px-5 text-[14px] font-semibold text-white"
            >
              {saving ? 'Saving...' : 'Save changes'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        title={`Delete "${deleteTarget?.brand_name}"?`}
        description={`Unassigns ${deleteTarget?.product_count ?? 0} product(s) from this brand.`}
        confirmLabel="Delete brand"
        tone="danger"
        busy={deleting}
      />
    </div>
  );
}
