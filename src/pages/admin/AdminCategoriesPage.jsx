import { useEffect, useState } from 'react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { api } from '../../lib/api';
import { useToast } from '../../context/ToastContext';
import { SkeletonTableRows } from '../../components/ui/SkeletonCard';
import { Modal } from '../../components/ui/Modal';
import { ConfirmModal } from '../../components/ui/ConfirmModal';

export function AdminCategoriesPage() {
  const { showToast } = useToast();
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(null);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const res = await api.get('/api/admin/categories.php');
      setCategories(res.categories || []);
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

  const openModal = (mode, cat = null) => {
    setName(cat?.category_name || '');
    setDescription(cat?.description || '');
    setFormError('');
    setModal({ mode, cat });
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setFormError('');
    setSaving(true);
    try {
      const payload = {
        action: modal.mode,
        category_name: name.trim(),
        description: description.trim(),
      };
      if (modal.mode === 'edit') payload.category_id = modal.cat.category_id;
      await api.post('/api/admin/categories.php', payload);
      showToast(modal.mode === 'edit' ? 'Changes saved' : 'Category added', 'success');
      setModal(null);
      load();
    } catch (err) {
      setFormError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.post('/api/admin/categories.php', {
        action: 'delete',
        category_id: deleteTarget.category_id,
      });
      setCategories((prev) => prev.filter((c) => c.category_id !== deleteTarget.category_id));
      showToast('Category deleted', 'info');
      setDeleteTarget(null);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-[24px] font-semibold tracking-[-0.025em] text-ink">Categories</h1>
          <p className="text-[14px] text-ink-muted">Organize devices into storefront categories.</p>
        </div>
        <button
          type="button"
          onClick={() => openModal('add')}
          className="btn-press inline-flex min-h-[44px] items-center gap-2 rounded-full bg-brand px-5 text-[14px] font-semibold text-white hover:bg-brand-hover"
        >
          <Plus className="h-4 w-4" /> Add category
        </button>
      </div>

      <div className="rounded-[10px] border border-line bg-surface overflow-x-auto">
        <table className="w-full text-left text-[14px]">
          <thead className="bg-surface-sunk text-[12px] font-medium text-ink-muted">
            <tr>
              <th className="px-5 py-3">Name</th>
              <th className="px-4 py-3">Description</th>
              <th className="px-4 py-3 text-right">Products</th>
              <th className="px-5 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {loading ? (
              <SkeletonTableRows rows={4} cols={4} />
            ) : categories.length === 0 ? (
              <tr>
                <td colSpan={4} className="px-5 py-12 text-center text-[14px] text-ink-muted">
                  No categories yet.
                </td>
              </tr>
            ) : (
              categories.map((c) => (
                <tr key={c.category_id} className="hover:bg-canvas/70">
                  <td className="px-5 py-3 font-semibold text-ink">{c.category_name}</td>
                  <td className="px-4 py-3 text-ink-muted">{c.description || '—'}</td>
                  <td className="px-4 py-3 text-right text-ink tabular-nums">{c.product_count}</td>
                  <td className="px-5 py-3 text-right">
                    <div className="inline-flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => openModal('edit', c)}
                        aria-label={`Edit ${c.category_name}`}
                        className="inline-flex h-11 w-11 items-center justify-center rounded-full text-ink-muted hover:bg-surface-sunk hover:text-brand"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(c)}
                        aria-label={`Delete ${c.category_name}`}
                        className="inline-flex h-11 w-11 items-center justify-center rounded-full text-ink-muted hover:bg-danger-soft hover:text-danger"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <Modal
        open={Boolean(modal)}
        onClose={() => setModal(null)}
        title={modal?.mode === 'edit' ? 'Edit category' : 'Add category'}
      >
        <form onSubmit={handleSave} className="space-y-4">
          {formError && (
            <p role="alert" className="rounded-[8px] bg-danger-soft px-3.5 py-2.5 text-[13px] font-medium text-danger">
              {formError}
            </p>
          )}
          <div>
            <label htmlFor="cat-name" className="mb-1.5 block text-[13px] font-medium text-ink">
              Category name
            </label>
            <input
              id="cat-name"
              type="text"
              required
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (formError) setFormError('');
              }}
              className="h-11 w-full rounded-[4px] border border-line-strong bg-surface px-3 text-[14px]"
            />
          </div>
          <div>
            <label htmlFor="cat-desc" className="mb-1.5 block text-[13px] font-medium text-ink">
              Description
            </label>
            <textarea
              id="cat-desc"
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full rounded-[4px] border border-line-strong bg-surface p-3 text-[14px]"
            />
          </div>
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
        title={`Delete "${deleteTarget?.category_name}"?`}
        description={`Unassigns ${deleteTarget?.product_count ?? 0} product(s) from this category.`}
        confirmLabel="Delete category"
        tone="danger"
        busy={deleting}
      />
    </div>
  );
}
