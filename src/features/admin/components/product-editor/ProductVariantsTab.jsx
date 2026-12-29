import { Pencil, Plus, Trash2 } from 'lucide-react';
import { formatINR } from '@/utils/format';

export function ProductVariantsTab({ variants, onAdd, onEdit, onDelete }) {
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="font-display text-[16px] font-semibold tracking-[-0.02em] text-ink">
            SKU variants
          </h3>
          <p className="mt-0.5 text-[12.5px] text-ink-muted">
            Renaming a color updates every gallery image attached to that finish.
          </p>
        </div>
        <button
          type="button"
          onClick={onAdd}
          className="btn-press inline-flex min-h-9.5 cursor-pointer items-center gap-1.5 rounded-full bg-brand px-4 text-[12.5px] font-semibold text-white hover:bg-brand-hover"
        >
          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          Add variant
        </button>
      </div>

      {variants.length === 0 ? (
        <p className="rounded-2xl bg-canvas py-12 text-center text-[13.5px] text-ink-muted">
          No variants yet. Add at least one SKU so this product appears in the catalog.
        </p>
      ) : (
        <div className="overflow-x-auto rounded-[20px] border border-black/[0.06]">
          <table className="w-full text-left text-[13.5px]">
            <thead className="bg-canvas/75 text-[12px] font-medium text-ink-muted">
              <tr>
                <th className="px-4 py-3">SKU / Finish</th>
                <th className="px-4 py-3">RAM</th>
                <th className="px-4 py-3">Storage</th>
                <th className="px-4 py-3 text-right">Price / MRP</th>
                <th className="px-4 py-3 text-right">Available</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-black/[0.05] bg-surface">
              {variants.map((v) => {
                const avail = Number(v.stock_quantity) || 0;
                const physical = v.physical_stock !== undefined ? Number(v.physical_stock) : avail;
                const reserved = Number(v.reserved_quantity) || 0;
                const threshold = Number(v.low_stock_threshold ?? 5);
                return (
                  <tr key={v.variant_id} className="hover:bg-canvas/60">
                    <td className="px-4 py-3">
                      <p className="font-semibold text-ink">{v.color}</p>
                      <span className="mt-0.5 inline-flex rounded-full bg-canvas px-2 py-0.5 font-mono text-[10.5px] text-ink-muted">
                        {v.sku || `VAR-${v.variant_id}`}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-ink-muted tabular-nums">
                      {v.ram_gb ? `${v.ram_gb} GB` : '—'}
                    </td>
                    <td className="px-4 py-3 text-ink-muted tabular-nums">
                      {v.storage_gb ? `${v.storage_gb} GB` : '—'}
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums">
                      <span className="font-semibold text-ink">{formatINR(v.price)}</span>
                      {v.discount_percent > 0 && v.mrp && (
                        <span className="block text-[11.5px] text-ink-muted">
                          <span className="line-through">{formatINR(v.mrp)}</span>{' '}
                          <span className="font-medium text-ok">{v.discount_percent}% off</span>
                        </span>
                      )}
                    </td>
                    <td
                      className={`px-4 py-3 text-right font-semibold tabular-nums ${
                        avail === 0 ? 'text-danger' : avail <= threshold ? 'text-warn' : 'text-ink'
                      }`}
                    >
                      <span>{avail}</span>
                      <span className="block text-[11.5px] font-normal text-ink-subtle">
                        {physical} total{reserved > 0 ? `, ${reserved} held` : ''}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => onEdit(v)}
                          aria-label={`Edit ${v.color}`}
                          className="inline-flex h-8.5 w-8.5 cursor-pointer items-center justify-center rounded-full bg-canvas text-ink-muted hover:bg-black hover:text-white"
                        >
                          <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDelete(v)}
                          aria-label={`Delete ${v.color}`}
                          className="inline-flex h-8.5 w-8.5 cursor-pointer items-center justify-center rounded-full bg-canvas text-ink-muted hover:bg-danger-soft hover:text-danger"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
