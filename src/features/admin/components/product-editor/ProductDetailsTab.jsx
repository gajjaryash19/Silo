import { useEffect, useMemo } from 'react';
import { Upload, X } from 'lucide-react';

export function ProductDetailsTab({
  isEdit,
  productName,
  setProductName,
  brandId,
  setBrandId,
  categoryId,
  setCategoryId,
  status,
  setStatus,
  description,
  setDescription,
  brands,
  categories,
  initVariant,
  setInitVariant,
  onDirty,
}) {
  const filePreviews = useMemo(
    () =>
      (initVariant.files || []).map((file) => ({
        file,
        url: URL.createObjectURL(file),
      })),
    [initVariant.files]
  );

  useEffect(() => {
    return () => {
      filePreviews.forEach((p) => URL.revokeObjectURL(p.url));
    };
  }, [filePreviews]);

  const inputCls =
    'h-11 w-full rounded-2xl border border-black/10 bg-canvas px-4 text-[14px] text-ink placeholder:text-ink-subtle transition-[background-color,border-color,box-shadow] focus:border-brand focus:bg-white focus:outline-none focus:ring-3 focus:ring-brand/12';

  return (
    <div className="space-y-6">
      {/* Core Listing Info */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="sm:col-span-3">
          <label htmlFor="pf-name" className="mb-1.5 block text-[13px] font-medium text-ink-muted">
            Product name
          </label>
          <input
            id="pf-name"
            type="text"
            required
            placeholder="e.g. iPhone 17 Pro"
            value={productName}
            onChange={(e) => {
              setProductName(e.target.value);
              onDirty();
            }}
            className={inputCls}
          />
        </div>

        <div>
          <label htmlFor="pf-brand" className="mb-1.5 block text-[13px] font-medium text-ink-muted">
            Brand
          </label>
          <select
            id="pf-brand"
            value={brandId}
            onChange={(e) => {
              setBrandId(e.target.value);
              onDirty();
            }}
            className={inputCls}
          >
            <option value="">Select brand</option>
            {brands.map((b) => (
              <option key={b.brand_id} value={b.brand_id}>
                {b.brand_name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="pf-cat" className="mb-1.5 block text-[13px] font-medium text-ink-muted">
            Category
          </label>
          <select
            id="pf-cat"
            value={categoryId}
            onChange={(e) => {
              setCategoryId(e.target.value);
              onDirty();
            }}
            className={inputCls}
          >
            <option value="">Select category</option>
            {categories.map((c) => (
              <option key={c.category_id} value={c.category_id}>
                {c.category_name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="pf-status" className="mb-1.5 block text-[13px] font-medium text-ink-muted">
            Status
          </label>
          <select
            id="pf-status"
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              onDirty();
            }}
            className={inputCls}
          >
            <option value="Active">Active</option>
            <option value="Inactive">Inactive</option>
            <option value="Out of Stock">Out of Stock</option>
          </select>
        </div>

        <div className="sm:col-span-3">
          <label htmlFor="pf-desc" className="mb-1.5 block text-[13px] font-medium text-ink-muted">
            Description
          </label>
          <textarea
            id="pf-desc"
            rows={4}
            placeholder="Highlight finish, display, chipset, camera system, and box contents..."
            value={description}
            onChange={(e) => {
              setDescription(e.target.value);
              onDirty();
            }}
            className="w-full rounded-2xl border border-black/10 bg-canvas p-4 text-[14px] text-ink placeholder:text-ink-subtle transition-[background-color,border-color,box-shadow] focus:border-brand focus:bg-white focus:outline-none focus:ring-3 focus:ring-brand/12"
          />
        </div>
      </div>

      {/* Initial SKU & Media Card (Add mode only) */}
      {!isEdit && (
        <div className="rounded-plinth border border-black/[0.06] bg-canvas/55 p-5">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <div>
              <h3 className="font-display text-[16px] font-semibold tracking-[-0.02em] text-ink">
                Initial variant <span className="text-[13px] font-normal text-ink-muted">(optional)</span>
              </h3>
              <p className="mt-0.5 text-[13px] text-ink-muted">
                Seed the first SKU and product photos (JPG, PNG, or WEBP, max 5 MB each).
              </p>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="sm:col-span-2">
              <label htmlFor="iv-color" className="mb-1 block text-[12px] font-medium text-ink-muted">
                Finish / Color
              </label>
              <input
                id="iv-color"
                type="text"
                value={initVariant.color}
                onChange={(e) => {
                  setInitVariant((v) => ({ ...v, color: e.target.value }));
                  onDirty();
                }}
                placeholder="e.g. Obsidian Black"
                className="h-10.5 w-full rounded-2xl border border-black/10 bg-white px-3.5 text-[14px] text-ink placeholder:text-ink-subtle focus:border-brand focus:outline-none focus:ring-3 focus:ring-brand/12"
              />
            </div>

            <div>
              <label htmlFor="iv-ram" className="mb-1 block text-[12px] font-medium text-ink-muted">
                RAM (GB)
              </label>
              <input
                id="iv-ram"
                type="number"
                value={initVariant.ram}
                onChange={(e) => {
                  setInitVariant((v) => ({ ...v, ram: e.target.value }));
                  onDirty();
                }}
                placeholder="12"
                className="h-10.5 w-full rounded-2xl border border-black/10 bg-white px-3.5 text-[14px] text-ink tabular-nums placeholder:text-ink-subtle focus:border-brand focus:outline-none focus:ring-3 focus:ring-brand/12"
              />
            </div>

            <div>
              <label htmlFor="iv-storage" className="mb-1 block text-[12px] font-medium text-ink-muted">
                Storage (GB)
              </label>
              <input
                id="iv-storage"
                type="number"
                value={initVariant.storage}
                onChange={(e) => {
                  setInitVariant((v) => ({ ...v, storage: e.target.value }));
                  onDirty();
                }}
                placeholder="256"
                className="h-10.5 w-full rounded-2xl border border-black/10 bg-white px-3.5 text-[14px] text-ink tabular-nums placeholder:text-ink-subtle focus:border-brand focus:outline-none focus:ring-3 focus:ring-brand/12"
              />
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="iv-price" className="mb-1 block text-[12px] font-medium text-ink-muted">
                Selling price (₹)
              </label>
              <input
                id="iv-price"
                type="number"
                step="0.01"
                value={initVariant.price}
                onChange={(e) => {
                  setInitVariant((v) => ({ ...v, price: e.target.value }));
                  onDirty();
                }}
                placeholder="129900"
                className="h-10.5 w-full rounded-2xl border border-black/10 bg-white px-3.5 text-[14px] text-ink tabular-nums placeholder:text-ink-subtle focus:border-brand focus:outline-none focus:ring-3 focus:ring-brand/12"
              />
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="iv-stock" className="mb-1 block text-[12px] font-medium text-ink-muted">
                Opening stock
              </label>
              <input
                id="iv-stock"
                type="number"
                min={0}
                value={initVariant.stock}
                onChange={(e) => {
                  setInitVariant((v) => ({ ...v, stock: e.target.value }));
                  onDirty();
                }}
                placeholder="10"
                className="h-10.5 w-full rounded-2xl border border-black/10 bg-white px-3.5 text-[14px] text-ink tabular-nums placeholder:text-ink-subtle focus:border-brand focus:outline-none focus:ring-3 focus:ring-brand/12"
              />
            </div>
          </div>

          <label className="mt-4 flex min-h-14 cursor-pointer flex-col items-center justify-center gap-1 rounded-2xl border border-dashed border-black/15 bg-white px-4 py-3 text-center transition-colors hover:border-brand/50 hover:bg-brand-soft/20">
            <span className="inline-flex items-center gap-2 text-[13px] font-medium text-ink">
              <Upload className="h-4 w-4 text-ink-muted" aria-hidden="true" />
              {initVariant.files.length
                ? `${initVariant.files.length} image(s) attached`
                : 'Click to upload JPG, PNG, or WEBP photos'}
            </span>
            <span className="text-[12px] text-ink-subtle">
              First image becomes the live showroom preview thumbnail
            </span>
            <input
              type="file"
              multiple
              accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
              onChange={(e) => {
                setInitVariant((v) => ({ ...v, files: Array.from(e.target.files || []) }));
                onDirty();
              }}
              className="hidden"
            />
          </label>

          {filePreviews.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-2.5">
              {filePreviews.map((p, idx) => (
                <div
                  key={`${p.file.name}-${idx}`}
                  className="group relative h-16 w-16 overflow-hidden rounded-2xl border border-black/[0.08] bg-white p-1"
                >
                  <img src={p.url} alt="" className="h-full w-full object-contain" />
                  <button
                    type="button"
                    aria-label={`Remove ${p.file.name}`}
                    onClick={() => {
                      setInitVariant((v) => ({
                        ...v,
                        files: v.files.filter((_, i) => i !== idx),
                      }));
                      onDirty();
                    }}
                    className="absolute right-1 top-1 flex h-5 w-5 cursor-pointer items-center justify-center rounded-full bg-black text-white opacity-0 transition-opacity group-hover:opacity-100"
                  >
                    <X className="h-3 w-3" aria-hidden="true" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
