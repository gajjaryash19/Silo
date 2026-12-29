import { Check, Plus, Trash2 } from 'lucide-react';

const PRESET_KEYS = ['Display', 'Chipset', 'RAM', 'Storage', 'Battery', 'Camera', 'OS', 'Weight'];

export function ProductSpecsTab({ specs, setSpecs, onDirty }) {
  const hasPreset = (key) => specs.some((s) => s.key.toLowerCase() === key.toLowerCase());

  const addPreset = (key) => {
    if (hasPreset(key)) return;
    setSpecs((prev) => {
      const cleaned = prev.filter((s) => s.key.trim() || s.value.trim());
      return [...cleaned, { key, value: '' }];
    });
    onDirty();
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="font-display text-[16px] font-semibold tracking-[-0.02em] text-ink">
            Technical specifications
          </h3>
          <p className="mt-0.5 text-[12.5px] text-ink-muted">
            Insert common device attributes or add custom key/value rows.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setSpecs((prev) => [...prev, { key: '', value: '' }]);
            onDirty();
          }}
          className="btn-press inline-flex min-h-9.5 cursor-pointer items-center gap-1.5 rounded-full bg-black px-4 text-[12.5px] font-semibold text-white hover:bg-ink-hover"
        >
          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          Add row
        </button>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {PRESET_KEYS.map((preset) => {
          const added = hasPreset(preset);
          return (
            <button
              key={preset}
              type="button"
              disabled={added}
              onClick={() => addPreset(preset)}
              className={`btn-press inline-flex min-h-8.5 items-center gap-1 rounded-full px-3 text-[12px] font-medium transition-colors ${
                added
                  ? 'cursor-default bg-ok-soft text-ok'
                  : 'cursor-pointer bg-canvas text-ink-muted hover:bg-black hover:text-white'
              }`}
            >
              {added ? (
                <Check className="h-3 w-3" aria-hidden="true" />
              ) : (
                <Plus className="h-3 w-3" aria-hidden="true" />
              )}
              {preset}
            </button>
          );
        })}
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
              className="h-11 w-1/3 rounded-2xl border border-black/10 bg-canvas px-3.5 text-[14px] text-ink placeholder:text-ink-subtle focus:border-brand focus:bg-white focus:outline-none focus:ring-3 focus:ring-brand/12"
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
              className="h-11 flex-1 rounded-2xl border border-black/10 bg-canvas px-3.5 text-[14px] text-ink placeholder:text-ink-subtle focus:border-brand focus:bg-white focus:outline-none focus:ring-3 focus:ring-brand/12"
            />
            <button
              type="button"
              onClick={() => {
                setSpecs((prev) => prev.filter((_, i) => i !== idx));
                onDirty();
              }}
              aria-label={`Remove specification ${idx + 1}`}
              className="flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-2xl bg-canvas text-ink-muted transition-colors hover:bg-danger-soft hover:text-danger"
            >
              <Trash2 className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
