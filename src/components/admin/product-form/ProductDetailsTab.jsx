import { Upload } from 'lucide-react';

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
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label htmlFor="pf-name" className="mb-1.5 block text-[13px] font-medium text-ink">
            Product name
          </label>
          <input
            id="pf-name"
            type="text"
            required
            value={productName}
            onChange={(e) => {
              setProductName(e.target.value);
              onDirty();
            }}
            className="h-11 w-full rounded-[4px] border border-line-strong bg-surface px-3.5 text-[14px] text-ink focus:border-brand focus:outline-none"
          />
        </div>

        <div>
          <label htmlFor="pf-brand" className="mb-1.5 block text-[13px] font-medium text-ink">
            Brand
          </label>
          <select
            id="pf-brand"
            value={brandId}
            onChange={(e) => {
              setBrandId(e.target.value);
              onDirty();
            }}
            className="h-11 w-full rounded-[4px] border border-line-strong bg-surface px-3 text-[14px] text-ink focus:border-brand focus:outline-none"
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
          <label htmlFor="pf-cat" className="mb-1.5 block text-[13px] font-medium text-ink">
            Category
          </label>
          <select
            id="pf-cat"
            value={categoryId}
            onChange={(e) => {
              setCategoryId(e.target.value);
              onDirty();
            }}
            className="h-11 w-full rounded-[4px] border border-line-strong bg-surface px-3 text-[14px] text-ink focus:border-brand focus:outline-none"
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
          <label htmlFor="pf-status" className="mb-1.5 block text-[13px] font-medium text-ink">
            Status
          </label>
          <select
            id="pf-status"
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              onDirty();
            }}
            className="h-11 w-full rounded-[4px] border border-line-strong bg-surface px-3 text-[14px] text-ink focus:border-brand focus:outline-none"
          >
            <option value="Active">Active</option>
            <option value="Inactive">Inactive</option>
            <option value="Out of Stock">Out of Stock</option>
          </select>
        </div>

        <div className="sm:col-span-2">
          <label htmlFor="pf-desc" className="mb-1.5 block text-[13px] font-medium text-ink">
            Description
          </label>
          <textarea
            id="pf-desc"
            rows={4}
            value={description}
            onChange={(e) => {
              setDescription(e.target.value);
              onDirty();
            }}
            className="w-full rounded-[4px] border border-line-strong bg-surface p-3.5 text-[14px] text-ink focus:border-brand focus:outline-none"
          />
        </div>
      </div>

      {!isEdit && (
        <div className="border-t border-line pt-6">
          <h3 className="text-[15px] font-semibold text-ink">Initial variant (optional)</h3>
          <p className="mt-1 text-[13px] text-ink-muted">
            Add the first SKU and product images (JPG, PNG, or WEBP, max 5 MB each).
          </p>
          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
            <input
              type="text"
              value={initVariant.color}
              onChange={(e) => {
                setInitVariant((v) => ({ ...v, color: e.target.value }));
                onDirty();
              }}
              placeholder="Color (e.g. Obsidian)"
              className="h-11 rounded-[4px] border border-line-strong bg-surface px-3 text-[14px] sm:col-span-2"
            />
            <input
              type="number"
              value={initVariant.ram}
              onChange={(e) => {
                setInitVariant((v) => ({ ...v, ram: e.target.value }));
                onDirty();
              }}
              placeholder="RAM (GB)"
              className="tabular-nums h-11 rounded-[4px] border border-line-strong bg-surface px-3 text-[14px]"
            />
            <input
              type="number"
              value={initVariant.storage}
              onChange={(e) => {
                setInitVariant((v) => ({ ...v, storage: e.target.value }));
                onDirty();
              }}
              placeholder="Storage (GB)"
              className="tabular-nums h-11 rounded-[4px] border border-line-strong bg-surface px-3 text-[14px]"
            />
            <input
              type="number"
              step="0.01"
              value={initVariant.price}
              onChange={(e) => {
                setInitVariant((v) => ({ ...v, price: e.target.value }));
                onDirty();
              }}
              placeholder="Price (₹)"
              className="tabular-nums h-11 rounded-[4px] border border-line-strong bg-surface px-3 text-[14px]"
            />
            <input
              type="number"
              value={initVariant.stock}
              onChange={(e) => {
                setInitVariant((v) => ({ ...v, stock: e.target.value }));
                onDirty();
              }}
              placeholder="Stock"
              className="tabular-nums h-11 rounded-[4px] border border-line-strong bg-surface px-3 text-[14px]"
            />
            <label className="flex min-h-[44px] cursor-pointer items-center justify-center gap-2 rounded-[4px] border border-dashed border-line-strong bg-canvas px-3 text-[13px] text-ink-muted hover:text-ink sm:col-span-2 lg:col-span-4">
              <Upload className="h-4 w-4" />
              {initVariant.files.length
                ? `${initVariant.files.length} file(s) selected`
                : 'Select JPG / PNG / WEBP images'}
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
          </div>
        </div>
      )}
    </div>
  );
}
