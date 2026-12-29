import { Plus } from 'lucide-react';
import { formatINR } from '../../../lib/format';

export function ProductVariantsTab({ variants, onAdd, onEdit, onDelete }) {
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-[13px] text-ink-muted">
          Renaming a color updates all gallery images matching the previous color name.
        </p>
        <button
          type="button"
          onClick={onAdd}
          className="btn-press inline-flex min-h-11 items-center gap-1.5 rounded-full bg-brand px-4 text-[13px] font-semibold text-white hover:bg-brand-hover"
        >
          <Plus className="h-4 w-4" /> Add variant
        </button>
      </div>

      {variants.length === 0 ? (
        <p className="rounded-control bg-canvas py-10 text-center text-[14px] text-ink-muted">
          No variants yet. Add at least one SKU so this product appears in the catalog.
        </p>
      ) : (
        <div className="overflow-x-auto rounded-control border border-line">
          <table className="w-full text-left text-[14px]">
            <thead className="bg-surface-sunk text-[12px] font-medium text-ink-muted">
              <tr>
                <th className="px-4 py-3">SKU / Color</th>
                <th className="px-4 py-3">RAM</th>
                <th className="px-4 py-3">Storage</th>
                <th className="px-4 py-3 text-right">Price / MRP</th>
                <th className="px-4 py-3 text-right">Available / Total</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line bg-surface">
              {variants.map((v) => {
                const avail = Number(v.stock_quantity) || 0;
                const physical = v.physical_stock !== undefined ? Number(v.physical_stock) : avail;
                const reserved = Number(v.reserved_quantity) || 0;
                const threshold = Number(v.low_stock_threshold ?? 5);
                return (
                  <tr key={v.variant_id}>
                    <td className="px-4 py-3">
                      <p className="font-medium text-ink">{v.color}</p>
                      <p className="font-mono text-[11.5px] text-ink-muted">{v.sku || `VAR-${v.variant_id}`}</p>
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
                      className={`px-4 py-3 text-right font-medium tabular-nums ${
                        avail === 0 ? 'text-danger' : avail <= threshold ? 'text-warn' : 'text-ink'
                      }`}
                    >
                      <span>{avail}</span>
                      <span className="block text-[11.5px] font-normal text-ink-subtle">
                        {physical} total{reserved > 0 ? `, ${reserved} held` : ''}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => onEdit(v)}
                          className="inline-flex min-h-11 items-center rounded-lg px-2.5 text-[13px] font-semibold text-brand hover:bg-brand-soft"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => onDelete(v)}
                          className="inline-flex min-h-11 items-center rounded-lg px-2.5 text-[13px] font-semibold text-danger hover:bg-danger-soft"
                        >
                          Delete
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
