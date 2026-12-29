import { Plus, Trash2 } from 'lucide-react';

const PRESET_KEYS = ['Display', 'Chipset', 'RAM', 'Storage', 'Battery', 'Camera', 'OS'];

export function ProductSpecsTab({ specs, setSpecs, onDirty }) {
  const addPreset = (key) => {
    if (specs.some((s) => s.key.toLowerCase() === key.toLowerCase())) return;
    setSpecs((prev) => {
      const cleaned = prev.filter((s) => s.key.trim() || s.value.trim());
      return [...cleaned, { key, value: '' }];
    });
    onDirty();
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-[13px] text-ink-muted">
          Quick-insert common device attributes or add custom rows.
        </p>
        <button
          type="button"
          onClick={() => {
            setSpecs((prev) => [...prev, { key: '', value: '' }]);
            onDirty();
          }}
          className="btn-press inline-flex min-h-[44px] items-center gap-1.5 rounded-[10px] border border-line-strong bg-surface px-3.5 text-[13px] font-medium text-ink hover:bg-surface-sunk"
        >
          <Plus className="h-4 w-4" /> Add row
        </button>
      </div>

      <div className="flex flex-wrap gap-2">
        {PRESET_KEYS.map((preset) => (
          <button
            key={preset}
            type="button"
            onClick={() => addPreset(preset)}
            className="btn-press min-h-[44px] rounded-full border border-line-strong bg-canvas px-3.5 text-[12px] font-medium text-ink-muted hover:text-ink"
          >
            + {preset}
          </button>
        ))}
      </div>

      <div className="space-y-2.5">
        {specs.map((spec, idx) => (
          <div key={idx} className="flex gap-2">
            <input
              type="text"
              value={spec.key}
              onChange={(e) => {
                const v = e.target.value;
                setSpecs((prev) => prev.map((s, i) => (i === idx ? { ...s, key: v } : s)));
                onDirty();
              }}
              placeholder="e.g. Display"
              aria-label={`Specification key ${idx + 1}`}
              className="h-11 w-1/3 rounded-[4px] border border-line-strong bg-surface px-3 text-[14px] focus:border-brand focus:outline-none"
            />
            <input
              type="text"
              value={spec.value}
              onChange={(e) => {
                const v = e.target.value;
                setSpecs((prev) => prev.map((s, i) => (i === idx ? { ...s, value: v } : s)));
                onDirty();
              }}
              placeholder="e.g. 6.7-inch LTPO OLED"
              aria-label={`Specification value ${idx + 1}`}
              className="h-11 flex-1 rounded-[4px] border border-line-strong bg-surface px-3 text-[14px] focus:border-brand focus:outline-none"
            />
            <button
              type="button"
              onClick={() => {
                setSpecs((prev) => prev.filter((_, i) => i !== idx));
                onDirty();
              }}
              aria-label={`Remove specification ${idx + 1}`}
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[4px] text-ink-muted hover:bg-danger-soft hover:text-danger"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
