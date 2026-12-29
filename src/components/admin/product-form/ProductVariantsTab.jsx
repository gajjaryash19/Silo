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
          className="btn-press inline-flex min-h-[44px] items-center gap-1.5 rounded-full bg-brand px-4 text-[13px] font-semibold text-white hover:bg-brand-hover"
        >
          <Plus className="h-4 w-4" /> Add variant
        </button>
      </div>

      {variants.length === 0 ? (
        <p className="rounded-[10px] bg-canvas py-10 text-center text-[14px] text-ink-muted">
          No variants yet. Add at least one SKU so this product appears in the catalog.
        </p>
      ) : (
        <div className="overflow-x-auto rounded-[10px] border border-line">
          <table className="w-full text-left text-[14px]">
            <thead className="bg-surface-sunk text-[12px] font-medium text-ink-muted">
              <tr>
                <th className="px-4 py-3">Color</th>
                <th className="px-4 py-3">RAM</th>
                <th className="px-4 py-3">Storage</th>
                <th className="px-4 py-3 text-right">Price</th>
                <th className="px-4 py-3 text-right">Stock</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line bg-surface">
              {variants.map((v) => {
                const stock = Number(v.stock_quantity) || 0;
                return (
                  <tr key={v.variant_id}>
                    <td className="px-4 py-3 font-medium text-ink">{v.color}</td>
                    <td className="px-4 py-3 text-ink-muted tabular-nums">
                      {v.ram_gb ? `${v.ram_gb} GB` : '—'}
                    </td>
                    <td className="px-4 py-3 text-ink-muted tabular-nums">
                      {v.storage_gb ? `${v.storage_gb} GB` : '—'}
                    </td>
                    <td className="px-4 py-3 text-right font-semibold text-ink tabular-nums">
                      {formatINR(v.price)}
                    </td>
                    <td className={`px-4 py-3 text-right font-medium tabular-nums ${stock <= 5 ? (stock === 0 ? 'text-danger' : 'text-warn') : 'text-ink'}`}>
                      {stock}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => onEdit(v)}
                          className="inline-flex min-h-[44px] items-center rounded-[8px] px-2.5 text-[13px] font-semibold text-brand hover:bg-brand-soft"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => onDelete(v)}
                          className="inline-flex min-h-[44px] items-center rounded-[8px] px-2.5 text-[13px] font-semibold text-danger hover:bg-danger-soft"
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
