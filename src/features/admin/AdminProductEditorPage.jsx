import { useEffect, useMemo, useState } from 'react';
import { useParams } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  ArrowLeft,
  Eye,
  FileText,
  Images,
  Layers,
  ListChecks,
  Upload,
} from 'lucide-react';
import { api } from '@/services/apiClient';
import { SPRING_GLASS_BOUNCE, SPRING_GLASS_CARD } from '@/utils/animations';
import { useToast } from '@/contexts/ToastContext';
import { useAdminWorkspace } from '@/features/admin/AdminWorkspaceContext';
import { Modal } from '@/components/ui/Modal';
import { ConfirmModal } from '@/components/ui/ConfirmDialog';
import { ProductCard } from '@/components/ui/ProductCard';
import { ProductDetailsTab } from '@/features/admin/components/product-editor/ProductDetailsTab';
import { ProductSpecsTab } from '@/features/admin/components/product-editor/ProductSpecsTab';
import { ProductVariantsTab } from '@/features/admin/components/product-editor/ProductVariantsTab';
import { ProductGalleryTab } from '@/features/admin/components/product-editor/ProductGalleryTab';

const SPRING_SETTLE = { type: 'spring', stiffness: 320, damping: 32, mass: 0.85 };

const EDITOR_TABS = [
  { id: 'details', label: 'Details', icon: FileText },
  { id: 'specs', label: 'Specifications', icon: ListChecks },
  { id: 'variants', label: 'Variants', icon: Layers, editOnly: true },
  { id: 'gallery', label: 'Gallery', icon: Images, editOnly: true },
];

export function AdminProductFormPage({ productId }) {
  const params = useParams();
  const id = productId !== undefined ? productId : params.id;
  const isEdit = Boolean(id);
  const ws = useAdminWorkspace();
  const { showToast } = useToast();
  const reduceMotion = useReducedMotion();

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

  const initPreviewUrl = useMemo(() => {
    if (!initVariant.files?.[0]) return '';
    return URL.createObjectURL(initVariant.files[0]);
  }, [initVariant.files]);

  useEffect(() => {
    return () => {
      if (initPreviewUrl) URL.revokeObjectURL(initPreviewUrl);
    };
  }, [initPreviewUrl]);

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
      ws?.refreshBadges?.();
      if (!isEdit && res.product_id) {
        ws?.openProductEditor(res.product_id);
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
      ws?.refreshBadges?.();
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
      ws?.refreshBadges?.();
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
    const thumb = isEdit
      ? images.find((i) => i.is_thumbnail)?.image_src || images[0]?.image_src || ''
      : initPreviewUrl;
    const totalStock = isEdit
      ? variants.reduce((sum, v) => sum + (Number(v.stock_quantity) || 0), 0)
      : Number(initVariant.stock) || 0;
    return {
      product_id: id || 0,
      product_name: productName || 'Device title',
      brand_name: brandName || 'Brand',
      image_src: thumb,
      starting_price: prices.length ? Math.min(...prices) : 0,
      max_price: prices.length ? Math.max(...prices) : 0,
      total_stock: totalStock,
      review_count: 0,
      avg_rating: 0,
    };
  }, [brands, brandId, isEdit, variants, initVariant.price, initVariant.stock, images, initPreviewUrl, id, productName]);

  const isLastVariantOfColor = useMemo(() => {
    if (!deleteVariantTarget) return false;
    return (
      variants.filter(
        (v) => String(v.color || '').toLowerCase() === String(deleteVariantTarget.color || '').toLowerCase()
      ).length === 1
    );
  }, [deleteVariantTarget, variants]);

  const visibleTabs = useMemo(
    () => EDITOR_TABS.filter((t) => !t.editOnly || isEdit),
    [isEdit]
  );

  if (loading) {
    return (
      <div className="space-y-5" aria-busy="true" aria-label="Loading product editor">
        <div className="h-9 w-36 animate-pulse rounded-full bg-black/[0.06]" />
        <div className="h-8 w-56 animate-pulse rounded-xl bg-black/[0.06]" />
        <div className="grid grid-cols-1 gap-5 xl:grid-cols-[1fr_320px]">
          <div className="h-96 animate-pulse rounded-[26px] bg-black/[0.05]" />
          <div className="hidden h-80 animate-pulse rounded-[26px] bg-black/[0.04] xl:block" />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Studio Header */}
      <motion.div
        initial={reduceMotion ? false : { opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={SPRING_SETTLE}
        className="flex flex-wrap items-end justify-between gap-4"
      >
        <div>
          <motion.button
            type="button"
            onClick={() => ws?.openSection('products')}
            whileTap={reduceMotion ? undefined : { scale: 0.94 }}
            className="liquid-pill inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-full px-3.5 text-[12.5px] font-medium text-ink transition-colors hover:bg-white"
          >
            <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.9} aria-hidden="true" />
            <span>Back to products</span>
          </motion.button>
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <h1 className="font-display text-[32px] font-semibold leading-none tracking-[-0.038em] text-ink">
              {isEdit ? productName || `Edit #${id}` : 'Add product'}
            </h1>
            <AnimatePresence>
              {dirty && (
                <motion.span
                  initial={reduceMotion ? false : { opacity: 0, scale: 0.85 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={reduceMotion ? false : { opacity: 0, scale: 0.85 }}
                  transition={SPRING_GLASS_BOUNCE}
                  className="inline-flex items-center gap-1.5 rounded-full bg-warn-soft px-3 py-1 text-[11.5px] font-semibold text-warn"
                >
                  <span className="h-1.5 w-1.5 rounded-full bg-warn" aria-hidden="true" />
                  Unsaved changes
                </motion.span>
              )}
            </AnimatePresence>
          </div>
          <p className="mt-1.5 text-[14px] text-ink-muted">
            {isEdit
              ? 'Update device details, specifications, SKU pricing, and color gallery.'
              : 'Create a catalog listing with its initial SKU and live showroom preview.'}
          </p>
        </div>
      </motion.div>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[1fr_320px]">
        <div className="space-y-4">
          {/* Segmented Liquid Glass Editor Tabs */}
          <div
            role="tablist"
            aria-label="Product editor sections"
            className="no-scrollbar inline-flex max-w-full gap-1 overflow-x-auto rounded-full border border-black/[0.06] bg-surface p-1 shadow-[0_10px_28px_-22px_rgba(0,0,0,0.2)]"
          >
            {visibleTabs.map((tab) => {
              const active = activeTab === tab.id;
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setActiveTab(tab.id)}
                  className={`relative flex min-h-9.5 shrink-0 cursor-pointer items-center gap-2 whitespace-nowrap rounded-full px-4 text-[13px] font-medium transition-colors ${
                    active ? 'text-white' : 'text-ink-muted hover:text-ink'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="product-editor-tab"
                      transition={reduceMotion ? { duration: 0.14 } : SPRING_GLASS_BOUNCE}
                      aria-hidden="true"
                      className="absolute inset-0 rounded-full bg-black shadow-sm"
                    />
                  )}
                  <Icon className="relative z-10 h-3.5 w-3.5" strokeWidth={1.85} aria-hidden="true" />
                  <span className="relative z-10">{tab.label}</span>
                  {tab.id === 'variants' && variants.length > 0 && (
                    <span
                      className={`relative z-10 rounded-full px-1.5 py-0.5 text-[10px] font-semibold leading-none tabular-nums ${
                        active ? 'bg-white/20 text-white' : 'bg-black/[0.06] text-ink-muted'
                      }`}
                    >
                      {variants.length}
                    </span>
                  )}
                  {tab.id === 'gallery' && images.length > 0 && (
                    <span
                      className={`relative z-10 rounded-full px-1.5 py-0.5 text-[10px] font-semibold leading-none tabular-nums ${
                        active ? 'bg-white/20 text-white' : 'bg-black/[0.06] text-ink-muted'
                      }`}
                    >
                      {images.length}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Sculpted White Studio Form Card */}
          <motion.div
            initial={reduceMotion ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={SPRING_GLASS_CARD}
            className="rounded-[26px] border border-black/[0.06] bg-surface p-5 shadow-[0_20px_50px_-36px_rgba(0,0,0,0.18)] sm:p-7"
          >
            <AnimatePresence mode="wait" initial={false}>
              {(activeTab === 'details' || activeTab === 'specs') && (
                <motion.form
                  key={activeTab}
                  onSubmit={handleSaveProduct}
                  initial={reduceMotion ? false : { opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={reduceMotion ? false : { opacity: 0, y: -6, transition: { duration: 0.1 } }}
                  transition={SPRING_SETTLE}
                  className="space-y-6"
                >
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

                  <div className="flex flex-wrap items-center justify-between gap-3 border-t border-black/[0.06] pt-5">
                    <button
                      type="button"
                      onClick={() => ws?.openSection('products')}
                      className="btn-press inline-flex min-h-10.5 cursor-pointer items-center rounded-full bg-canvas px-4 text-[13.5px] font-medium text-ink-muted hover:bg-surface-sunk hover:text-ink"
                    >
                      Cancel
                    </button>
                    <motion.button
                      type="submit"
                      disabled={saving}
                      whileTap={reduceMotion ? undefined : { scale: 0.96 }}
                      className="btn-press inline-flex min-h-11 cursor-pointer items-center justify-center rounded-full bg-brand px-6 text-[14px] font-semibold text-white transition-colors hover:bg-brand-hover disabled:opacity-60"
                    >
                      {saving ? 'Saving...' : isEdit ? 'Save changes' : 'Publish product'}
                    </motion.button>
                  </div>
                </motion.form>
              )}

              {isEdit && activeTab === 'variants' && (
                <motion.div
                  key="variants"
                  initial={reduceMotion ? false : { opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={reduceMotion ? false : { opacity: 0, y: -6, transition: { duration: 0.1 } }}
                  transition={SPRING_SETTLE}
                >
                  <ProductVariantsTab
                    variants={variants}
                    onAdd={() => openVariantModal('add')}
                    onEdit={(v) => openVariantModal('edit', v)}
                    onDelete={(v) => setDeleteVariantTarget(v)}
                  />
                </motion.div>
              )}

              {isEdit && activeTab === 'gallery' && (
                <motion.div
                  key="gallery"
                  initial={reduceMotion ? false : { opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={reduceMotion ? false : { opacity: 0, y: -6, transition: { duration: 0.1 } }}
                  transition={SPRING_SETTLE}
                >
                  <ProductGalleryTab
                    variants={variants}
                    images={images}
                    onUploadForVariant={handleUploadGalleryForVariant}
                    onSetThumbnail={handleSetThumbnail}
                    onDeleteImage={(img) => setDeleteImageTarget(img)}
                    uploading={uploadingGallery}
                  />
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        </div>

        {/* Sticky Live Storefront Preview */}
        <aside className="h-fit xl:sticky xl:top-6">
          <motion.div
            initial={reduceMotion ? false : { opacity: 0, x: 12 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ ...SPRING_SETTLE, delay: 0.1 }}
            className="rounded-[26px] border border-black/[0.06] bg-surface p-5 shadow-[0_20px_50px_-36px_rgba(0,0,0,0.18)]"
          >
            <div className="mb-4 flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-ink">
                <Eye className="h-3.5 w-3.5 text-ink-muted" aria-hidden="true" />
                Live preview
              </span>
              <span className="rounded-full bg-canvas px-2.5 py-0.5 text-[11px] font-medium text-ink-muted">
                {status}
              </span>
            </div>
            <ProductCard product={previewProduct} preview />
            <p className="mt-3 text-center text-[11.5px] text-ink-subtle">
              Reflects title, brand, pricing, and image as you type.
            </p>
          </motion.div>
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
              <label className="mb-1 block text-[12.5px] font-medium text-ink-muted">Color</label>
              <input
                type="text"
                required
                value={vColor}
                onChange={(e) => setVColor(e.target.value)}
                placeholder="e.g. Titanium Black"
                className="h-11 w-full rounded-2xl border border-black/10 bg-canvas px-3.5 text-[14px] focus:border-brand focus:bg-white focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-[12.5px] font-medium text-ink-muted">SKU (auto if blank)</label>
              <input
                type="text"
                value={vSku}
                onChange={(e) => setVSku(e.target.value.toUpperCase())}
                placeholder="SILO-SKU-001"
                className="h-11 w-full rounded-2xl border border-black/10 bg-canvas px-3.5 font-mono text-[13px] focus:border-brand focus:bg-white focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-[12.5px] font-medium text-ink-muted">Low-stock alert (&le;)</label>
              <input
                type="number"
                min={0}
                value={vThreshold}
                onChange={(e) => setVThreshold(e.target.value)}
                className="h-11 w-full rounded-2xl border border-black/10 bg-canvas px-3.5 text-[14px] tabular-nums focus:border-brand focus:bg-white focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-[12.5px] font-medium text-ink-muted">RAM (GB)</label>
              <input
                type="number"
                value={vRam}
                onChange={(e) => setVRam(e.target.value)}
                className="h-11 w-full rounded-2xl border border-black/10 bg-canvas px-3.5 text-[14px] tabular-nums focus:border-brand focus:bg-white focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-[12.5px] font-medium text-ink-muted">Storage (GB)</label>
              <input
                type="number"
                value={vStorage}
                onChange={(e) => setVStorage(e.target.value)}
                className="h-11 w-full rounded-2xl border border-black/10 bg-canvas px-3.5 text-[14px] tabular-nums focus:border-brand focus:bg-white focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-[12.5px] font-medium text-ink-muted">Selling price (₹)</label>
              <input
                type="number"
                step="0.01"
                required
                value={vPrice}
                onChange={(e) => setVPrice(e.target.value)}
                className="h-11 w-full rounded-2xl border border-black/10 bg-canvas px-3.5 text-[14px] tabular-nums focus:border-brand focus:bg-white focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-[12.5px] font-medium text-ink-muted">MRP (₹, optional)</label>
              <input
                type="number"
                step="0.01"
                value={vMrp}
                onChange={(e) => setVMrp(e.target.value)}
                placeholder=">= selling price"
                className="h-11 w-full rounded-2xl border border-black/10 bg-canvas px-3.5 text-[14px] tabular-nums focus:border-brand focus:bg-white focus:outline-none"
              />
            </div>
            <div className="col-span-2">
              <label className="mb-1 block text-[12.5px] font-medium text-ink-muted">Physical stock</label>
              <input
                type="number"
                min={0}
                required
                value={vStock}
                onChange={(e) => setVStock(e.target.value)}
                className="h-11 w-full rounded-2xl border border-black/10 bg-canvas px-3.5 text-[14px] tabular-nums focus:border-brand focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          <label className="flex min-h-12 cursor-pointer items-center justify-center gap-2 rounded-2xl border border-dashed border-black/15 bg-canvas px-4 text-[13px] font-medium text-ink-muted transition-colors hover:border-brand/40 hover:text-ink">
            <Upload className="h-4 w-4" aria-hidden="true" />
            {vFiles.length ? `${vFiles.length} image(s) selected` : 'Upload JPG / PNG / WEBP for this color'}
            <input
              type="file"
              multiple
              accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
              onChange={(e) => setVFiles(e.target.files)}
              className="hidden"
            />
          </label>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setVariantModal(null)}
              className="btn-press min-h-10.5 cursor-pointer rounded-full bg-canvas px-4 text-[13.5px] font-medium text-ink hover:bg-surface-sunk"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={savingVariant}
              className="btn-press min-h-10.5 cursor-pointer rounded-full bg-brand px-5 text-[13.5px] font-semibold text-white hover:bg-brand-hover disabled:opacity-60"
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
