import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Plus, Trash2, Star, Upload } from 'lucide-react';
import { api } from '../../lib/api';
import { formatINR } from '../../lib/format';
import { useToast } from '../../context/ToastContext';
import { LoadingState } from '../../components/ui/LoadingState';
import { Modal } from '../../components/ui/Modal';

export function AdminProductFormPage() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [brands, setBrands] = useState([]);
  const [categories, setCategories] = useState([]);

  const [productName, setProductName] = useState('');
  const [description, setDescription] = useState('');
  const [brandId, setBrandId] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [status, setStatus] = useState('Active');
  const [specs, setSpecs] = useState([{ key: '', value: '' }]);

  // Initial variant when creating
  const [initColor, setInitColor] = useState('');
  const [initRam, setInitRam] = useState('');
  const [initStorage, setInitStorage] = useState('');
  const [initPrice, setInitPrice] = useState('');
  const [initStock, setInitStock] = useState('0');
  const [initImages, setInitImages] = useState([]);

  // Existing variants & images when editing
  const [variants, setVariants] = useState([]);
  const [images, setImages] = useState([]);
  const [variantModal, setVariantModal] = useState(null); // null | { mode: 'add'|'edit', variant? }
  const [vColor, setVColor] = useState('');
  const [vRam, setVRam] = useState('');
  const [vStorage, setVStorage] = useState('');
  const [vPrice, setVPrice] = useState('');
  const [vStock, setVStock] = useState('0');
  const [vFiles, setVFiles] = useState([]);
  const [savingVariant, setSavingVariant] = useState(false);

  const loadData = async () => {
    setLoading(true);
    try {
      const [bRes, cRes] = await Promise.all([
        api.get('/api/admin/brands.php'),
        api.get('/api/admin/categories.php'),
      ]);
      setBrands(bRes.brands || []);
      setCategories(cRes.categories || []);

      if (isEdit) {
        const pRes = await api.get(`/api/admin/products.php?id=${encodeURIComponent(id)}`);
        const p = pRes.product;
        setProductName(p.product_name || '');
        setDescription(p.description || '');
        setBrandId(p.brand_id ? String(p.brand_id) : '');
        setCategoryId(p.category_id ? String(p.category_id) : '');
        setStatus(p.status || 'Active');
        const specEntries = Object.entries(p.specifications || {});
        setSpecs(specEntries.length ? specEntries.map(([key, value]) => ({ key, value: String(value) })) : [{ key: '', value: '' }]);
        setVariants(p.variants || []);
        setImages(p.images || []);
      }
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const handleSaveProduct = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const fd = new FormData();
      fd.append('action', isEdit ? 'edit' : 'add');
      if (isEdit) fd.append('product_id', id);
      fd.append('product_name', productName);
      fd.append('description', description);
      fd.append('brand_id', brandId);
      fd.append('category_id', categoryId);
      fd.append('status', status);
      specs.forEach(({ key, value }) => {
        if (key.trim() && value.trim()) {
          fd.append('spec_keys[]', key.trim());
          fd.append('spec_values[]', value.trim());
        }
      });

      if (!isEdit && initColor.trim() && Number(initPrice) > 0) {
        fd.append('color', initColor.trim());
        fd.append('ram_gb', initRam || '0');
        fd.append('storage_gb', initStorage || '0');
        fd.append('price', initPrice);
        fd.append('stock_quantity', initStock || '0');
        Array.from(initImages).forEach((file) => fd.append('variant_images[]', file));
      }

      const res = await api.postForm('/api/admin/products.php', fd);
      showToast(res.message, 'success');
      if (!isEdit && res.product_id) {
        navigate(`/admin/products/${res.product_id}/edit`, { replace: true });
      }
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const openVariantModal = (mode, variant = null) => {
    setVColor(variant?.color || '');
    setVRam(variant?.ram_gb ? String(variant.ram_gb) : '');
    setVStorage(variant?.storage_gb ? String(variant.storage_gb) : '');
    setVPrice(variant?.price ? String(variant.price) : '');
    setVStock(variant?.stock_quantity !== undefined ? String(variant.stock_quantity) : '0');
    setVFiles([]);
    setVariantModal({ mode, variant });
  };

  const handleSaveVariant = async (e) => {
    e.preventDefault();
    setSavingVariant(true);
    try {
      const fd = new FormData();
      fd.append('action', variantModal.mode === 'edit' ? 'edit_variant' : 'add_variant');
      fd.append('product_id', id);
      if (variantModal.mode === 'edit') {
        fd.append('variant_id', String(variantModal.variant.variant_id));
      }
      fd.append('color', vColor.trim());
      fd.append('ram_gb', vRam || '0');
      fd.append('storage_gb', vStorage || '0');
      fd.append('price', vPrice);
      fd.append('stock_quantity', vStock || '0');
      Array.from(vFiles).forEach((file) => fd.append('variant_images[]', file));

      const res = await api.postForm('/api/admin/products.php', fd);
      showToast(res.message, 'success');
      setVariantModal(null);
      loadData();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSavingVariant(false);
    }
  };

  const handleDeleteVariant = async (variantId) => {
    if (!window.confirm('Delete this variant?')) return;
    try {
      const res = await api.post('/api/admin/products.php', {
        action: 'delete_variant',
        product_id: Number(id),
        variant_id: variantId,
      });
      showToast(res.message, 'info');
      loadData();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleSetThumbnail = async (imageId) => {
    try {
      const res = await api.post('/api/admin/products.php', {
        action: 'set_thumbnail',
        image_id: imageId,
      });
      showToast(res.message, 'success');
      loadData();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleDeleteImage = async (imageId) => {
    if (!window.confirm('Delete this image?')) return;
    try {
      const res = await api.post('/api/admin/products.php', {
        action: 'delete_image',
        image_id: imageId,
      });
      showToast(res.message, 'info');
      loadData();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  if (loading) return <LoadingState label="Loading product editor..." />;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <Link to="/admin/products" className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-brand">
            <ArrowLeft className="h-3.5 w-3.5" /> Back to Products
          </Link>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">
            {isEdit ? `Edit: ${productName}` : 'Add New Product'}
          </h1>
        </div>
      </div>

      <form onSubmit={handleSaveProduct} className="space-y-6">
        <div className="rounded-2xl border border-slate-200/80 bg-white p-6">
          <h2 className="mb-4 text-lg font-semibold text-slate-900">Product Information</h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-semibold text-slate-700">Product Name</label>
              <input
                type="text"
                required
                value={productName}
                onChange={(e) => setProductName(e.target.value)}
                className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm focus:border-brand focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Brand</label>
              <select
                value={brandId}
                onChange={(e) => setBrandId(e.target.value)}
                className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm focus:border-brand focus:outline-none"
              >
                <option value="">Select Brand</option>
                {brands.map((b) => (
                  <option key={b.brand_id} value={b.brand_id}>{b.brand_name}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Category</label>
              <select
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm focus:border-brand focus:outline-none"
              >
                <option value="">Select Category</option>
                {categories.map((c) => (
                  <option key={c.category_id} value={c.category_id}>{c.category_name}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Status</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm focus:border-brand focus:outline-none"
              >
                <option value="Active">Active</option>
                <option value="Inactive">Inactive</option>
                <option value="Out of Stock">Out of Stock</option>
              </select>
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-semibold text-slate-700">Description</label>
              <textarea
                rows={4}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm focus:border-brand focus:bg-white focus:outline-none"
              />
            </div>
          </div>
        </div>

        {/* Specs */}
        <div className="rounded-2xl border border-slate-200/80 bg-white p-6">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-lg font-semibold text-slate-900">Specifications (JSONB)</h2>
            <button
              type="button"
              onClick={() => setSpecs((prev) => [...prev, { key: '', value: '' }])}
              className="inline-flex items-center gap-1 rounded-full border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <Plus className="h-3.5 w-3.5" /> Add Spec
            </button>
          </div>
          <div className="space-y-2.5">
            {specs.map((spec, idx) => (
              <div key={idx} className="flex gap-2">
                <input
                  type="text"
                  value={spec.key}
                  onChange={(e) =>
                    setSpecs((prev) => prev.map((s, i) => (i === idx ? { ...s, key: e.target.value } : s)))
                  }
                  placeholder="e.g. Display"
                  className="h-10 w-1/3 rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm focus:border-brand focus:bg-white focus:outline-none"
                />
                <input
                  type="text"
                  value={spec.value}
                  onChange={(e) =>
                    setSpecs((prev) => prev.map((s, i) => (i === idx ? { ...s, value: e.target.value } : s)))
                  }
                  placeholder="e.g. 6.7-inch LTPO OLED"
                  className="h-10 flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm focus:border-brand focus:bg-white focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setSpecs((prev) => prev.filter((_, i) => i !== idx))}
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-slate-400 hover:bg-red-50 hover:text-red-600"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        </div>

        {!isEdit && (
          <div className="rounded-2xl border border-slate-200/80 bg-white p-6">
            <h2 className="mb-4 text-lg font-semibold text-slate-900">Initial Variant (Optional)</h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-5">
              <input
                type="text"
                value={initColor}
                onChange={(e) => setInitColor(e.target.value)}
                placeholder="Color (e.g. Obsidian)"
                className="h-10 rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm sm:col-span-2"
              />
              <input
                type="number"
                value={initRam}
                onChange={(e) => setInitRam(e.target.value)}
                placeholder="RAM (GB)"
                className="h-10 rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm"
              />
              <input
                type="number"
                value={initStorage}
                onChange={(e) => setInitStorage(e.target.value)}
                placeholder="Storage (GB)"
                className="h-10 rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm"
              />
              <input
                type="number"
                step="0.01"
                value={initPrice}
                onChange={(e) => setInitPrice(e.target.value)}
                placeholder="Price (₹)"
                className="h-10 rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm"
              />
              <input
                type="number"
                value={initStock}
                onChange={(e) => setInitStock(e.target.value)}
                placeholder="Stock"
                className="h-10 rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm"
              />
              <label className="flex h-10 cursor-pointer items-center gap-2 rounded-xl border border-dashed border-slate-300 bg-slate-50 px-3 text-xs text-slate-600 sm:col-span-4">
                <Upload className="h-4 w-4" />
                {initImages.length ? `${initImages.length} file(s) selected` : 'Upload variant images (PNG/JPG/WEBP)'}
                <input
                  type="file"
                  multiple
                  accept="image/*"
                  onChange={(e) => setInitImages(e.target.files)}
                  className="hidden"
                />
              </label>
            </div>
          </div>
        )}

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="rounded-full bg-brand px-6 py-2.5 text-sm font-semibold text-white hover:bg-brand-hover disabled:opacity-60"
          >
            {saving ? 'Saving...' : isEdit ? 'Save Product Changes' : 'Create Product'}
          </button>
        </div>
      </form>

      {isEdit && (
        <>
          <div className="rounded-2xl border border-slate-200/80 bg-white p-6">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-semibold text-slate-900">Variants</h2>
              <button
                type="button"
                onClick={() => openVariantModal('add')}
                className="inline-flex items-center gap-1.5 rounded-full bg-brand px-4 py-2 text-xs font-semibold text-white hover:bg-brand-hover"
              >
                <Plus className="h-3.5 w-3.5" /> Add Variant
              </button>
            </div>

            {variants.length === 0 ? (
              <p className="py-6 text-center text-sm text-slate-500">No variants added yet.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-100 text-xs font-semibold uppercase tracking-wider text-slate-400">
                      <th className="py-2.5 pr-4">Color</th>
                      <th className="py-2.5 pr-4">RAM</th>
                      <th className="py-2.5 pr-4">Storage</th>
                      <th className="py-2.5 pr-4">Price</th>
                      <th className="py-2.5 pr-4">Stock</th>
                      <th className="py-2.5 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {variants.map((v) => (
                      <tr key={v.variant_id}>
                        <td className="py-3 pr-4 font-medium text-slate-900">{v.color}</td>
                        <td className="py-3 pr-4 text-slate-600">{v.ram_gb ? `${v.ram_gb} GB` : '—'}</td>
                        <td className="py-3 pr-4 text-slate-600">{v.storage_gb ? `${v.storage_gb} GB` : '—'}</td>
                        <td className="py-3 pr-4 font-semibold text-slate-900">{formatINR(v.price)}</td>
                        <td className="py-3 pr-4 text-slate-600">{v.stock_quantity}</td>
                        <td className="py-3 text-right">
                          <button
                            type="button"
                            onClick={() => openVariantModal('edit', v)}
                            className="mr-2 text-xs font-semibold text-brand hover:underline"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteVariant(v.variant_id)}
                            className="text-xs font-semibold text-red-600 hover:underline"
                          >
                            Delete
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <div className="rounded-2xl border border-slate-200/80 bg-white p-6">
            <h2 className="mb-4 text-lg font-semibold text-slate-900">Product Gallery</h2>
            {images.length === 0 ? (
              <p className="py-6 text-center text-sm text-slate-500">No images uploaded yet. Upload images when adding or editing a variant.</p>
            ) : (
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 md:grid-cols-5">
                {images.map((img) => (
                  <div key={img.image_id} className="overflow-hidden rounded-xl border border-slate-200 bg-slate-50">
                    <div className="aspect-square p-2">
                      <img src={img.image_src} alt={img.color} className="h-full w-full object-contain" />
                    </div>
                    <div className="flex items-center justify-between border-t border-slate-200 bg-white px-2 py-1.5 text-xs">
                      <span className="truncate font-medium text-slate-600">{img.color}</span>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => handleSetThumbnail(img.image_id)}
                          title={img.is_thumbnail ? 'Active thumbnail' : 'Set as thumbnail'}
                          className={img.is_thumbnail ? 'text-amber-500' : 'text-slate-300 hover:text-amber-500'}
                        >
                          <Star className={`h-3.5 w-3.5 ${img.is_thumbnail ? 'fill-amber-400' : ''}`} />
                        </button>
                        {!img.is_thumbnail && (
                          <button
                            type="button"
                            onClick={() => handleDeleteImage(img.image_id)}
                            title="Delete image"
                            className="text-slate-400 hover:text-red-600"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </>
      )}

      <Modal
        open={Boolean(variantModal)}
        onClose={() => setVariantModal(null)}
        title={variantModal?.mode === 'edit' ? 'Edit Variant' : 'Add Variant'}
      >
        <form onSubmit={handleSaveVariant} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div className="col-span-2">
              <label className="mb-1 block text-xs font-semibold text-slate-700">Color</label>
              <input
                type="text"
                required
                value={vColor}
                onChange={(e) => setVColor(e.target.value)}
                className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">RAM (GB)</label>
              <input
                type="number"
                value={vRam}
                onChange={(e) => setVRam(e.target.value)}
                className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Storage (GB)</label>
              <input
                type="number"
                value={vStorage}
                onChange={(e) => setVStorage(e.target.value)}
                className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Price (₹)</label>
              <input
                type="number"
                step="0.01"
                required
                value={vPrice}
                onChange={(e) => setVPrice(e.target.value)}
                className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Stock Quantity</label>
              <input
                type="number"
                required
                value={vStock}
                onChange={(e) => setVStock(e.target.value)}
                className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm"
              />
            </div>
          </div>

          <label className="flex h-12 cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-slate-300 bg-slate-50 text-xs font-medium text-slate-600 hover:bg-slate-100">
            <Upload className="h-4 w-4" />
            {vFiles.length ? `${vFiles.length} image(s) selected` : 'Upload images for this color'}
            <input
              type="file"
              multiple
              accept="image/*"
              onChange={(e) => setVFiles(e.target.files)}
              className="hidden"
            />
          </label>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setVariantModal(null)}
              className="rounded-full border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={savingVariant}
              className="rounded-full bg-brand px-5 py-2 text-sm font-semibold text-white hover:bg-brand-hover disabled:opacity-60"
            >
              {savingVariant ? 'Saving...' : 'Save Variant'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
