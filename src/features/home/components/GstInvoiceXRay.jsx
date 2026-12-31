import { useMemo, useState } from 'react';
import { SAMPLE_GST_SPECIMENS, computeGstSplit } from '@/utils/deviceFinishes';
import { formatINR } from '@/utils/format';

const INSPECT_HINTS = {
  hsn: 'Harmonized System Nomenclature classifies the device category on Indian GST invoices.',
  taxable: 'Net value before tax = MRP inclusive price ÷ 1.18 (at an 18% illustrative rate).',
  cgst: 'Central + State GST split evenly (9% + 9%) when seller and buyer share the same state.',
  igst: 'Integrated GST (18%) applies when seller and buyer are in different Indian states.',
  gstin: 'Optional buyer GSTIN printed for business records. Entry alone does not guarantee ITC eligibility.',
  total: 'Taxable value plus total GST equals the exact checkout total shown in INR.',
};

export function GstInvoiceXRay() {
  const [specimenId, setSpecimenId] = useState(SAMPLE_GST_SPECIMENS[0].id);
  const [interState, setInterState] = useState(false);
  const [activeKey, setActiveKey] = useState('taxable');

  const specimen =
    SAMPLE_GST_SPECIMENS.find((item) => item.id === specimenId) || SAMPLE_GST_SPECIMENS[0];
  const split = useMemo(
    () => computeGstSplit(specimen.inclusivePrice, specimen.gstRate, interState),
    [specimen, interState]
  );

  const rowClass = (key) =>
    `flex min-h-11 w-full items-center justify-between gap-4 rounded-control px-3 py-2 text-left text-[13px] transition-colors ${
      activeKey === key
        ? 'bg-brand-soft text-ink ring-1 ring-brand/25'
        : 'text-ink-muted hover:bg-surface-sunk/70 hover:text-ink'
    }`;

  return (
    <div className="rounded-plinth border border-line bg-surface p-5 shadow-(--shadow-card) sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-line pb-4">
        <div>
          <p className="text-[12px] font-medium text-ink-subtle">Interactive tax invoice X-ray</p>
          <h3 className="mt-0.5 font-display text-[18px] font-semibold tracking-[-0.02em] text-ink">
            Sample GST split
          </h3>
        </div>

        <div
          role="group"
          aria-label="Supply state type"
          className="inline-flex rounded-full border border-line bg-surface-sunk p-1"
        >
          <button
            type="button"
            aria-pressed={!interState}
            onClick={() => {
              setInterState(false);
              setActiveKey('cgst');
            }}
            className={`min-h-11 rounded-full px-3.5 text-[12px] font-semibold transition-colors ${
              !interState ? 'bg-surface text-ink shadow-(--shadow-card)' : 'text-ink-muted hover:text-ink'
            }`}
          >
            Intra-state
          </button>
          <button
            type="button"
            aria-pressed={interState}
            onClick={() => {
              setInterState(true);
              setActiveKey('igst');
            }}
            className={`min-h-11 rounded-full px-3.5 text-[12px] font-semibold transition-colors ${
              interState ? 'bg-surface text-ink shadow-(--shadow-card)' : 'text-ink-muted hover:text-ink'
            }`}
          >
            Inter-state
          </button>
        </div>
      </div>

      {/* Specimen picker */}
      <div className="mt-4 flex flex-wrap gap-2" role="group" aria-label="Sample invoice device">
        {SAMPLE_GST_SPECIMENS.map((item) => {
          const active = item.id === specimen.id;
          return (
            <button
              key={item.id}
              type="button"
              aria-pressed={active}
              onClick={() => setSpecimenId(item.id)}
              className={`min-h-11 rounded-full border px-3.5 text-[12px] font-medium transition-colors ${
                active
                  ? 'border-obsidian bg-obsidian text-white'
                  : 'border-line bg-canvas text-ink-muted hover:border-line-strong hover:text-ink'
              }`}
            >
              HSN {item.hsn}
            </button>
          );
        })}
      </div>

      {/* Interactive ledger rows */}
      <div className="mt-4 space-y-1 border-t border-line pt-3">
        <button
          type="button"
          onClick={() => setActiveKey('hsn')}
          onMouseEnter={() => setActiveKey('hsn')}
          onFocus={() => setActiveKey('hsn')}
          className={rowClass('hsn')}
        >
          <span>
            <span className="font-medium text-ink">{specimen.name}</span>
          </span>
          <span className="shrink-0 font-mono text-[12px] text-ink tabular-nums">
            HSN {specimen.hsn}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setActiveKey('gstin')}
          onMouseEnter={() => setActiveKey('gstin')}
          onFocus={() => setActiveKey('gstin')}
          className={rowClass('gstin')}
        >
          <span>Buyer GSTIN (optional)</span>
          <span className="shrink-0 font-mono text-[12px] text-ink-subtle tabular-nums">
            27DEMO0000A1Z5
          </span>
        </button>

        <button
          type="button"
          onClick={() => setActiveKey('taxable')}
          onMouseEnter={() => setActiveKey('taxable')}
          onFocus={() => setActiveKey('taxable')}
          className={rowClass('taxable')}
        >
          <span>Taxable value</span>
          <span className="shrink-0 font-medium text-ink tabular-nums">
            {formatINR(split.taxable)}
          </span>
        </button>

        {!interState ? (
          <>
            <button
              type="button"
              onClick={() => setActiveKey('cgst')}
              onMouseEnter={() => setActiveKey('cgst')}
              onFocus={() => setActiveKey('cgst')}
              className={rowClass('cgst')}
            >
              <span>CGST (9%)</span>
              <span className="shrink-0 font-medium text-ink tabular-nums">
                {formatINR(split.cgst)}
              </span>
            </button>
            <button
              type="button"
              onClick={() => setActiveKey('cgst')}
              onMouseEnter={() => setActiveKey('cgst')}
              onFocus={() => setActiveKey('cgst')}
              className={rowClass('cgst')}
            >
              <span>SGST (9%)</span>
              <span className="shrink-0 font-medium text-ink tabular-nums">
                {formatINR(split.sgst)}
              </span>
            </button>
          </>
        ) : (
          <button
            type="button"
            onClick={() => setActiveKey('igst')}
            onMouseEnter={() => setActiveKey('igst')}
            onFocus={() => setActiveKey('igst')}
            className={rowClass('igst')}
          >
            <span>IGST (18%)</span>
            <span className="shrink-0 font-medium text-ink tabular-nums">
              {formatINR(split.igst)}
            </span>
          </button>
        )}

        <button
          type="button"
          onClick={() => setActiveKey('total')}
          onMouseEnter={() => setActiveKey('total')}
          onFocus={() => setActiveKey('total')}
          className={`${rowClass('total')} border-t border-line font-semibold text-ink`}
        >
          <span>Invoice total (incl. GST)</span>
          <span className="shrink-0 text-[15px] text-ink tabular-nums">
            {formatINR(split.gross)}
          </span>
        </button>
      </div>

      <p className="mt-3 rounded-control bg-surface-sunk px-3.5 py-2.5 text-[12px] leading-relaxed text-ink-muted">
        <span className="font-semibold text-ink">Line check: </span>
        {activeKey === 'hsn' ? `${specimen.hsnDesc}. ${INSPECT_HINTS.hsn}` : INSPECT_HINTS[activeKey]}
      </p>
      <p className="mt-2.5 text-[11px] leading-relaxed text-ink-subtle">
        Demo specimen only. Seller GSTIN and tax splits are illustrative; final ITC eligibility depends
        on your business registration.
      </p>
    </div>
  );
}
