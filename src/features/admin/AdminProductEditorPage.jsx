import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Upload } from 'lucide-react';
import { api } from '@/services/apiClient';
import { useToast } from '@/contexts/ToastContext';
import { useTransitionNavigate } from '@/contexts/RouteTransitionContext';
import { LoadingState } from '@/components/ui/LoadingSpinner';
import { Modal } from '@/components/ui/Modal';
import { ConfirmModal } from '@/components/ui/ConfirmDialog';
import { ProductCard } from '@/components/ui/ProductCard';
import { ProductDetailsTab } from '@/features/admin/components/product-editor/ProductDetailsTab';
import { ProductSpecsTab } from '@/features/admin/components/product-editor/ProductSpecsTab';
import { ProductVariantsTab } from '@/features/admin/components/product-editor/ProductVariantsTab';
import { ProductGalleryTab } from '@/features/admin/components/product-editor/ProductGalleryTab';

const EDITOR_TABS = [
  { id: 'details', label: 'Details' },
  { id: 'specs', label: 'Specs' },
  { id: 'variants', label: 'Variants', editOnly: true },
  { id: 'gallery', label: 'Gallery', editOnly: true },
];

export function AdminProductFormPage() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useTransitionNavigate();
  const { showToast } = useToast();

  const [activeTab, setActiveTab] = useState('details');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [brands, setBrands] = useState([]);
  const [categories, setCategories] = useState([]);

  const [productName, setProductName] = useState('');
  const [description, setDescription] = useState('');
  const [brandId, setBrandId] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [status, setStatus] = useState('Active');
  const [specs, setSpecs] = useState([{ key: '', value: '' }]);

  const [initVariant, setInitVariant] = useState({
    color: '',
    ram: '',
    storage: '',
    price: '',
    stock: '0',
    files: [],
  });

  const [variants, setVariants] = useState([]);
  const [images, setImages] = useState([]);

  const [variantModal, setVariantModal] = useState(null);
  const [vColor, setVColor] = useState('');
  const [vSku, setVSku] = useState('');
  const [vRam, setVRam] = useState('');
  const [vStorage, setVStorage] = useState('');
  const [vMrp, setVMrp] = useState('');
  const [vPrice, setVPrice] = useState('');
  const [vStock, setVStock] = useState('0');
  const [vThreshold, setVThreshold] = useState('5');
  const [vFiles, setVFiles] = useState([]);
  const [savingVariant, setSavingVariant] = useState(false);
  const [uploadingGallery, setUploadingGallery] = useState(false);

  const [deleteVariantTarget, setDeleteVariantTarget] = useState(null);
  const [deleteImageTarget, setDeleteImageTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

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
        setSpecs(
          specEntries.length
            ? specEntries.map(([key, value]) => ({ key, value: String(value) }))
            : [{ key: '', value: '' }]
        );
        setVariants(p.variants || []);
        setImages(p.images || []);
      }
      setDirty(false);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  const refreshProductAssets = async () => {
    if (!isEdit) return;
    try {
      const pRes = await api.get(`/api/admin/products.php?id=${encodeURIComponent(id)}`);
      const p = pRes.product;
      setVariants(p.variants || []);
      setImages(p.images || []);
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  useEffect(() => {
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  // Warn before closing tab with unsaved changes
  useEffect(() => {
    if (!dirty) return undefined;
    const onBeforeUnload = (e) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => window.removeEventListener('beforeunload', onBeforeUnload);
  }, [dirty]);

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

      if (!isEdit && initVariant.color.trim() && Number(initVariant.price) > 0) {
        fd.append('color', initVariant.color.trim());
        fd.append('ram_gb', initVariant.ram || '0');
        fd.append('storage_gb', initVariant.storage || '0');
        fd.append('price', initVariant.price);
        fd.append('stock_quantity', initVariant.stock || '0');
        initVariant.files.forEach((file) => fd.append('variant_images[]', file));
      }

      const res = await api.postForm('/api/admin/products.php', fd);
      setDirty(false);
      showToast(isEdit ? 'Changes saved' : 'Product published', 'success');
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
    setVSku(variant?.sku || '');
    setVRam(variant?.ram_gb ? String(variant.ram_gb) : '');
    setVStorage(variant?.storage_gb ? String(variant.storage_gb) : '');
    setVMrp(variant?.mrp ? String(variant.mrp) : '');
    setVPrice(variant?.price ? String(variant.price) : '');
    setVStock(
      variant?.physical_stock !== undefined
        ? String(variant.physical_stock)
        : variant?.stock_quantity !== undefined
          ? String(variant.stock_quantity)
          : '0'
    );
    setVThreshold(variant?.low_stock_threshold !== undefined ? String(variant.low_stock_threshold) : '5');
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
      fd.append('sku', vSku.trim());
      fd.append('ram_gb', vRam || '0');
      fd.append('storage_gb', vStorage || '0');
      fd.append('mrp', vMrp);
      fd.append('price', vPrice);
      fd.append('stock_quantity', vStock || '0');
      fd.append('low_stock_threshold', vThreshold || '5');
      Array.from(vFiles).forEach((file) => fd.append('variant_images[]', file));

      await api.postForm('/api/admin/products.php', fd);
      showToast(variantModal.mode === 'edit' ? 'Variant saved' : 'Variant added', 'success');
      setVariantModal(null);
      refreshProductAssets();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSavingVariant(false);
    }
  };

  const handleUploadGalleryForVariant = async (variant, files) => {
    setUploadingGallery(true);
    try {
      const fd = new FormData();
      fd.append('action', 'edit_variant');
      fd.append('product_id', id);
      fd.append('variant_id', String(variant.variant_id));
      fd.append('color', variant.color);
      fd.append('sku', variant.sku || '');
      fd.append('ram_gb', String(variant.ram_gb || 0));
      fd.append('storage_gb', String(variant.storage_gb || 0));
      fd.append('mrp', variant.mrp ? String(variant.mrp) : '');
      fd.append('price', String(variant.price));
      fd.append('stock_quantity', String(variant.physical_stock ?? variant.stock_quantity));
      fd.append('low_stock_threshold', String(variant.low_stock_threshold ?? 5));
      files.forEach((f) => fd.append('variant_images[]', f));
      await api.postForm('/api/admin/products.php', fd);
      showToast('Images uploaded', 'success');
      refreshProductAssets();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setUploadingGallery(false);
    }
  };

  const handleConfirmDeleteVariant = async () => {
    if (!deleteVariantTarget) return;
    setDeleting(true);
    try {
      await api.post('/api/admin/products.php', {
        action: 'delete_variant',
        product_id: Number(id),
        variant_id: deleteVariantTarget.variant_id,
      });
      showToast('Variant deleted', 'info');
      setDeleteVariantTarget(null);
      refreshProductAssets();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setDeleting(false);
    }
  };

  const handleSetThumbnail = async (imageId) => {
    try {
      await api.post('/api/admin/products.php', {
        action: 'set_thumbnail',
        image_id: imageId,
      });
      showToast('Thumbnail updated', 'success');
      refreshProductAssets();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleConfirmDeleteImage = async () => {
    if (!deleteImageTarget) return;
    setDeleting(true);
    try {
      await api.post('/api/admin/products.php', {
        action: 'delete_image',
        image_id: deleteImageTarget.image_id,
      });
      showToast('Image deleted', 'info');
      setDeleteImageTarget(null);
      refreshProductAssets();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setDeleting(false);
    }
  };

  const previewProduct = useMemo(() => {
    const brandName = brands.find((b) => String(b.brand_id) === String(brandId))?.brand_name || '';
    const prices = isEdit
      ? variants.map((v) => Number(v.price) || 0).filter((p) => p > 0)
      : [Number(initVariant.price) || 0].filter((p) => p > 0);
    const thumb = images.find((i) => i.is_thumbnail)?.image_src || images[0]?.image_src || '';
    const totalStock = isEdit
      ? variants.reduce((sum, v) => sum + (Number(v.stock_quantity) || 0), 0)
      : Number(initVariant.stock) || 0;
    return {
      product_id: id || 0,
      product_name: productName || 'Device title',
      brand_name: brandName,
      image_src: thumb,
      starting_price: prices.length ? Math.min(...prices) : 0,
      max_price: prices.length ? Math.max(...prices) : 0,
      total_stock: totalStock,
      review_count: 0,
      avg_rating: 0,
    };
  }, [brands, brandId, isEdit, variants, initVariant.price, initVariant.stock, images, id, productName]);

  const isLastVariantOfColor = useMemo(() => {
    if (!deleteVariantTarget) return false;
    return (
      variants.filter(
        (v) => String(v.color || '').toLowerCase() === String(deleteVariantTarget.color || '').toLowerCase()
      ).length === 1
    );
  }, [deleteVariantTarget, variants]);

  if (loading) return <LoadingState label="Loading product editor..." />;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <Link
            to="/admin/products"
            className="inline-flex min-h-11 items-center gap-1.5 text-[13px] font-medium text-ink-muted hover:text-ink"
          >
            <ArrowLeft className="h-4 w-4" /> Back to products
          </Link>
          <h1 className="mt-1 text-[24px] font-semibold tracking-tight text-ink">
            {isEdit ? productName || `Edit #${id}` : 'New product'}
          </h1>
          {dirty && (
            <p className="mt-0.5 text-[12px] font-medium text-warn">Unsaved changes</p>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[1fr_300px]">
        <div className="space-y-5">
          {/* Tabs */}
          <div className="no-scrollbar flex gap-1 overflow-x-auto border-b border-line">
            {EDITOR_TABS.filter((t) => !t.editOnly || isEdit).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`min-h-11 shrink-0 border-b-2 px-4 text-[14px] font-medium transition-colors ${
                  activeTab === tab.id
                    ? 'border-brand text-brand'
                    : 'border-transparent text-ink-muted hover:text-ink'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="rounded-control border border-line bg-surface p-6">
            {(activeTab === 'details' || activeTab === 'specs') && (
              <form onSubmit={handleSaveProduct} className="space-y-6">
                {activeTab === 'details' && (
                  <ProductDetailsTab
                    isEdit={isEdit}
                    productName={productName}
                    setProductName={setProductName}
                    brandId={brandId}
                    setBrandId={setBrandId}
                    categoryId={categoryId}
                    setCategoryId={setCategoryId}
                    status={status}
                    setStatus={setStatus}
                    description={description}
                    setDescription={setDescription}
                    brands={brands}
                    categories={categories}
                    initVariant={initVariant}
                    setInitVariant={setInitVariant}
                    onDirty={() => setDirty(true)}
                  />
                )}

                {activeTab === 'specs' && (
                  <ProductSpecsTab specs={specs} setSpecs={setSpecs} onDirty={() => setDirty(true)} />
                )}

                <div className="flex justify-end border-t border-line pt-5">
                  <button
                    type="submit"
                    disabled={saving}
                    className="btn-press inline-flex min-h-11 items-center justify-center rounded-full bg-brand px-6 text-[14px] font-semibold text-white hover:bg-brand-hover disabled:opacity-60"
                  >
                    {saving ? 'Saving...' : isEdit ? 'Save changes' : 'Publish product'}
                  </button>
                </div>
              </form>
            )}

            {isEdit && activeTab === 'variants' && (
              <ProductVariantsTab
                variants={variants}
                onAdd={() => openVariantModal('add')}
                onEdit={(v) => openVariantModal('edit', v)}
                onDelete={(v) => setDeleteVariantTarget(v)}
              />
            )}

            {isEdit && activeTab === 'gallery' && (
              <ProductGalleryTab
                variants={variants}
                images={images}
                onUploadForVariant={handleUploadGalleryForVariant}
                onSetThumbnail={handleSetThumbnail}
                onDeleteImage={(img) => setDeleteImageTarget(img)}
                uploading={uploadingGallery}
              />
            )}
          </div>
        </div>

        {/* Sticky Live Storefront Preview */}
        <aside className="hidden h-fit xl:sticky xl:top-24 xl:block">
          <div className="rounded-control border border-line bg-surface p-5">
            <p className="mb-4 text-[13px] font-semibold text-ink">Storefront preview</p>
            <ProductCard product={previewProduct} preview />
          </div>
        </aside>
      </div>

      {/* Variant Modal */}
      <Modal
        open={Boolean(variantModal)}
        onClose={() => setVariantModal(null)}
        title={variantModal?.mode === 'edit' ? 'Edit variant' : 'Add variant'}
      >
        <form onSubmit={handleSaveVariant} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div className="col-span-2">
              <label className="mb-1 block text-[13px] font-medium text-ink">Color</label>
              <input
                type="text"
                required
                value={vColor}
                onChange={(e) => setVColor(e.target.value)}
                className="h-11 w-full rounded-[4px] border border-line-strong bg-surface px-3 text-[14px]"
              />
            </div>
            <div>
              <label className="mb-1 block text-[13px] font-medium text-ink">SKU (auto if blank)</label>
              <input
                type="text"
                value={vSku}
                onChange={(e) => setVSku(e.target.value.toUpperCase())}
                placeholder="SILO-SKU-001"
                className="h-11 w-full rounded-[4px] border border-line-strong bg-surface px-3 font-mono text-[13.5px]"
              />
            </div>
            <div>
              <label className="mb-1 block text-[13px] font-medium text-ink">Low-stock alert (&le;)</label>
              <input
                type="number"
                min={0}
                value={vThreshold}
                onChange={(e) => setVThreshold(e.target.value)}
                className="tabular-nums h-11 w-full rounded-[4px] border border-line-strong bg-surface px-3 text-[14px]"
              />
            </div>
            <div>
              <label className="mb-1 block text-[13px] font-medium text-ink">RAM (GB)</label>
              <input
                type="number"
                value={vRam}
                onChange={(e) => setVRam(e.target.value)}
                className="tabular-nums h-11 w-full rounded-[4px] border border-line-strong bg-surface px-3 text-[14px]"
              />
            </div>
            <div>
              <label className="mb-1 block text-[13px] font-medium text-ink">Storage (GB)</label>
              <input
                type="number"
                value={vStorage}
                onChange={(e) => setVStorage(e.target.value)}
                className="tabular-nums h-11 w-full rounded-[4px] border border-line-strong bg-surface px-3 text-[14px]"
              />
            </div>
            <div>
              <label className="mb-1 block text-[13px] font-medium text-ink">Selling price (₹)</label>
              <input
                type="number"
                step="0.01"
                required
                value={vPrice}
                onChange={(e) => setVPrice(e.target.value)}
                className="tabular-nums h-11 w-full rounded-[4px] border border-line-strong bg-surface px-3 text-[14px]"
              />
            </div>
            <div>
              <label className="mb-1 block text-[13px] font-medium text-ink">MRP (₹, optional)</label>
              <input
                type="number"
                step="0.01"
                value={vMrp}
                onChange={(e) => setVMrp(e.target.value)}
                placeholder=">= selling price"
                className="tabular-nums h-11 w-full rounded-[4px] border border-line-strong bg-surface px-3 text-[14px]"
              />
            </div>
            <div className="col-span-2">
              <label className="mb-1 block text-[13px] font-medium text-ink">Physical stock</label>
              <input
                type="number"
                min={0}
                required
                value={vStock}
                onChange={(e) => setVStock(e.target.value)}
                className="tabular-nums h-11 w-full rounded-[4px] border border-line-strong bg-surface px-3 text-[14px]"
              />
            </div>
          </div>

          <label className="flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-[4px] border border-dashed border-line-strong bg-canvas px-3 text-[13px] font-medium text-ink-muted hover:text-ink">
            <Upload className="h-4 w-4" />
            {vFiles.length ? `${vFiles.length} image(s) selected` : 'Upload JPG / PNG / WEBP for this color'}
            <input
              type="file"
              multiple
              accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
              onChange={(e) => setVFiles(e.target.files)}
              className="hidden"
            />
          </label>

          <div className="flex justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => setVariantModal(null)}
              className="btn-press min-h-11 rounded-control border border-line-strong px-4 text-[14px] font-medium text-ink"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={savingVariant}
              className="btn-press min-h-11 rounded-control bg-brand px-5 text-[14px] font-semibold text-white disabled:opacity-60"
            >
              {savingVariant ? 'Saving...' : 'Save variant'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmModal
        open={Boolean(deleteVariantTarget)}
        onClose={() => setDeleteVariantTarget(null)}
        onConfirm={handleConfirmDeleteVariant}
        title={`Delete ${deleteVariantTarget?.color || ''} variant?`}
        description={
          isLastVariantOfColor
            ? `This is the last variant in "${deleteVariantTarget?.color}". Deleting it also deletes all gallery images for that color.`
            : 'This SKU will be permanently removed from the product.'
        }
        confirmLabel="Delete variant"
        tone="danger"
        busy={deleting}
      />

      <ConfirmModal
        open={Boolean(deleteImageTarget)}
        onClose={() => setDeleteImageTarget(null)}
        onConfirm={handleConfirmDeleteImage}
        title="Delete gallery image?"
        description="This image file will be permanently removed."
        confirmLabel="Delete image"
        tone="danger"
        busy={deleting}
      />
    </div>
  );
}
