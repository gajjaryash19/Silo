import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, useReducedMotion } from 'motion/react';
import { ArrowUpRight } from 'lucide-react';
import { SPRING_GLASS_BOUNCE } from '../../lib/animations';
import { formatINRCompact } from '../../lib/format';
import { DraftingGridBg, SplitTextReveal } from '../ui/LiquidBits';
import { SmartProductImage } from '../ui/SmartProductImage';

const TENURES = [3, 6, 9, 12];
const TRADE_IN_STEPS = [0, 5000, 10000, 15000];

function renderLargeBrandLogo(brand) {
  const n = String(brand.brand_name || '').toLowerCase();
  if (!brand.logo_src) {
    return (
      <span className="font-display text-[32px] font-semibold tracking-tight text-white">
        {brand.brand_name}
      </span>
    );
  }
  if (n.includes('samsung')) {
    // Samsung.webp has tall transparent padding around a wide wordmark (~20.4% opaque height)
    return (
      <div className="flex h-16 items-center overflow-hidden">
        <img
          src={brand.logo_src}
          alt={brand.brand_name}
          loading="lazy"
          className="h-24 w-auto max-w-none object-contain brightness-0 invert"
        />
      </div>
    );
  }
  if (n.includes('apple')) {
    return (
      <div className="flex h-16 items-center">
        <img
          src={brand.logo_src}
          alt={brand.brand_name}
          loading="lazy"
          className="h-12 w-auto object-contain brightness-0 invert"
        />
      </div>
    );
  }
  // Google keeps its real multicolor mark, elevated on a crisp white circular badge for maximum presence
  return (
    <div className="flex h-14 w-14 items-center justify-center rounded-full bg-white shadow-sm">
      <img
        src={brand.logo_src}
        alt={brand.brand_name}
        loading="lazy"
        className="h-8 w-8 object-contain"
      />
    </div>
  );
}

/**
 * Bold 3-card authorized manufacturer showcase (replacing the tiny-logo ledger) +
 * interactive monthly EMI & trade-in estimator wired to real catalog phone prices.
 */
export function BrandShowcases({ brands = [], catalog = [] }) {
  const reduceMotion = useReducedMotion();
  const [tenure, setTenure] = useState(12);
  const [tradeIn, setTradeIn] = useState(10000);

  const cards = useMemo(() => {
    return brands.map((b) => {
      const nameLower = String(b.brand_name || '').toLowerCase();
      const matching = catalog.filter(
        (p) => String(p.brand_name || '').toLowerCase() === nameLower
      );
      const prices = matching
        .map((p) => Number(p.starting_price))
        .filter((n) => Number.isFinite(n) && n > 0);
      const minPrice = prices.length > 0 ? Math.min(...prices) : null;
      const maxPrice = prices.length > 0 ? Math.max(...prices) : null;
      const cats = [...new Set(matching.map((p) => p.category_name).filter(Boolean))];
      const samples = matching.filter((p) => p.image_src).slice(0, 3);
      return {
        ...b,
        count: b.product_count ?? matching.length,
        minPrice,
        maxPrice,
        cats,
        samples,
      };
    });
  }, [brands, catalog]);

  const phones = useMemo(() => {
    return catalog
      .filter((p) => String(p.category_name || '').toLowerCase().includes('phone') && p.starting_price > 0)
      .sort((a, b) => Number(b.starting_price) - Number(a.starting_price))
      .slice(0, 6);
  }, [catalog]);

  const [selectedPhoneId, setSelectedPhoneId] = useState(null);
  const activePhone =
    phones.find((p) => p.product_id === selectedPhoneId) || phones[0] || null;
  const basePrice = Number(activePhone?.starting_price || 139999);
  const netPayable = Math.max(0, basePrice - tradeIn);
  const monthlyEmi = Math.round(netPayable / tenure);

  return (
    <section
      data-header-dark
      aria-label="Authorized brands and EMI estimator"
      className="relative overflow-x-clip rounded-[36px] bg-obsidian py-16 text-white md:py-24 lg:rounded-[44px]"
    >
      <DraftingGridBg tone="dark" />
      <div className="wrap relative z-10">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <SplitTextReveal
              text="Authorized manufacturers"
              className="font-display text-[clamp(2.1rem,4vw,3.4rem)] font-semibold leading-[1.03] tracking-[-0.035em] text-white"
            />
            <p className="mt-2.5 max-w-[46ch] text-[15px] leading-relaxed text-white/65">
              Factory-sealed inventory sourced directly from Apple, Google, and Samsung India
              distributors with GST invoice and official warranty.
            </p>
          </div>
          <Link
            to="/products"
            className="inline-flex min-h-11 w-fit items-center gap-1 border-b border-white/60 text-[14.5px] font-medium text-white hover:border-white"
          >
            Browse full catalog
          </Link>
        </div>

        {/* 3 bold equal-height brand showcase posters */}
        <div className="mt-10 grid grid-cols-1 gap-5 lg:grid-cols-3">
          {cards.map((brand) => (
            <div
              key={brand.brand_id}
              className="flex flex-col justify-between rounded-[28px] border border-white/12 bg-white/[0.04] p-7"
            >
              <div>
                <div className="flex items-start justify-between gap-4">
                  <div className="min-h-16 flex items-center">{renderLargeBrandLogo(brand)}</div>
                  <span className="shrink-0 rounded-full border border-white/15 bg-white/[0.06] px-3 py-1 text-[12.5px] font-medium text-white/80 tabular-nums">
                    {brand.count} devices
                  </span>
                </div>

                <h3 className="mt-5 font-display text-[26px] font-semibold tracking-[-0.03em] text-white">
                  {brand.brand_name}
                </h3>
                {brand.minPrice && brand.maxPrice && (
                  <p className="mt-1 text-[13.5px] font-medium text-white/60 tabular-nums">
                    {formatINRCompact(brand.minPrice)} – {formatINRCompact(brand.maxPrice)}
                  </p>
                )}

                {brand.cats.length > 0 && (
                  <div className="mt-4 flex flex-wrap gap-1.5">
                    {brand.cats.map((c) => (
                      <span
                        key={c}
                        className="rounded-full bg-white/[0.08] px-2.5 py-1 text-[11.5px] font-medium text-white/75"
                      >
                        {c}
                      </span>
                    ))}
                  </div>
                )}

                {/* Live hardware triptych */}
                {brand.samples.length > 0 && (
                  <div className="mt-6 grid grid-cols-3 gap-2.5">
                    {brand.samples.map((p) => (
                      <Link
                        key={p.product_id}
                        to={`/products/${p.product_id}`}
                        aria-label={p.product_name}
                        className="relative aspect-square overflow-hidden rounded-[16px] bg-surface p-1.5"
                      >
                        <SmartProductImage src={p.image_src} alt={p.product_name} paddingClass="p-1.5" />
                      </Link>
                    ))}
                  </div>
                )}
              </div>

              <Link
                to={`/products?brand=${encodeURIComponent(brand.brand_name)}`}
                className="btn-press mt-7 inline-flex min-h-11 w-full items-center justify-center gap-1.5 rounded-full bg-white px-5 text-[14px] font-semibold text-obsidian transition-colors hover:bg-canvas"
              >
                <span>Shop {brand.brand_name}</span>
                <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          ))}
        </div>

        {/* Interactive Monthly EMI & Exchange Estimator */}
        {activePhone && (
          <div className="mt-10 rounded-[30px] bg-surface p-6 text-ink sm:p-8 lg:p-10">
            <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-center">
              <div className="lg:col-span-7">
                <p className="text-[13px] font-medium text-ink-muted">
                  Interactive EMI &amp; exchange estimator
                </p>
                <h3 className="mt-1.5 font-display text-[clamp(1.45rem,2.4vw,2rem)] font-semibold tracking-[-0.03em] text-ink">
                  Plan your monthly upgrade
                </h3>

                {/* Real phone selector */}
                <div className="mt-5">
                  <label htmlFor="emi-device-select" className="block text-[12.5px] font-medium text-ink-muted">
                    Select flagship
                  </label>
                  <select
                    id="emi-device-select"
                    value={activePhone.product_id}
                    onChange={(e) => setSelectedPhoneId(Number(e.target.value))}
                    className="mt-1.5 h-11 w-full max-w-sm rounded-full border border-line-strong bg-canvas px-4 text-[14px] font-medium text-ink"
                  >
                    {phones.map((p) => (
                      <option key={p.product_id} value={p.product_id}>
                        {p.product_name} ({formatINRCompact(p.starting_price)})
                      </option>
                    ))}
                  </select>
                </div>

                {/* Tenure + Exchange toggles */}
                <div className="mt-5 flex flex-col gap-5 sm:flex-row sm:items-end">
                  <div>
                    <p className="text-[12.5px] font-medium text-ink-muted">No-cost tenure</p>
                    <div
                      role="radiogroup"
                      aria-label="EMI tenure months"
                      className="mt-1.5 inline-flex items-center gap-1 rounded-full border border-black/[0.08] bg-canvas p-1"
                    >
                      {TENURES.map((m) => {
                        const active = tenure === m;
                        return (
                          <button
                            key={m}
                            type="button"
                            role="radio"
                            aria-checked={active}
                            onClick={() => setTenure(m)}
                            className={`btn-press relative inline-flex min-h-9 items-center rounded-full px-3.5 text-[13px] font-medium tabular-nums transition-colors ${
                              active ? 'text-white' : 'text-ink-muted hover:text-ink'
                            }`}
                          >
                            {active && (
                              <motion.span
                                layoutId="emi-tenure-pill"
                                transition={reduceMotion ? { duration: 0.1 } : SPRING_GLASS_BOUNCE}
                                aria-hidden="true"
                                className="absolute inset-0 rounded-full bg-obsidian"
                              />
                            )}
                            <span className="relative z-10">{m}m</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <p className="text-[12.5px] font-medium text-ink-muted">Indicative trade-in</p>
                    <div
                      role="radiogroup"
                      aria-label="Trade-in estimate"
                      className="mt-1.5 inline-flex items-center gap-1 rounded-full border border-black/[0.08] bg-canvas p-1"
                    >
                      {TRADE_IN_STEPS.map((amt) => {
                        const active = tradeIn === amt;
                        return (
                          <button
                            key={amt}
                            type="button"
                            role="radio"
                            aria-checked={active}
                            onClick={() => setTradeIn(amt)}
                            className={`btn-press relative inline-flex min-h-9 items-center rounded-full px-3 text-[12.5px] font-medium tabular-nums transition-colors ${
                              active ? 'text-white' : 'text-ink-muted hover:text-ink'
                            }`}
                          >
                            {active && (
                              <motion.span
                                layoutId="emi-tradein-pill"
                                transition={reduceMotion ? { duration: 0.1 } : SPRING_GLASS_BOUNCE}
                                aria-hidden="true"
                                className="absolute inset-0 rounded-full bg-brand"
                              />
                            )}
                            <span className="relative z-10">
                              {amt === 0 ? 'None' : `₹${amt / 1000}k`}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>

              {/* Right computed monthly readout */}
              <div className="flex flex-col justify-between rounded-[24px] bg-canvas p-6 lg:col-span-5">
                <div>
                  <p className="text-[12.5px] font-medium text-ink-muted">
                    Estimated monthly payment
                  </p>
                  <p className="mt-1 font-display text-[clamp(2.4rem,4.4vw,3.5rem)] font-semibold leading-none tracking-[-0.04em] text-ink tabular-nums">
                    {formatINRCompact(monthlyEmi)}
                    <span className="ml-1 text-[16px] font-medium text-ink-muted">/mo</span>
                  </p>
                  <p className="mt-2.5 text-[13px] text-ink-muted tabular-nums">
                    {formatINRCompact(netPayable)} net over {tenure} months ({formatINRCompact(basePrice)}
                    {tradeIn > 0 ? ` − ${formatINRCompact(tradeIn)} exchange` : ''}).
                  </p>
                </div>

                <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-black/10 pt-4">
                  <span className="text-[11.5px] text-ink-subtle">
                    Indicative. Confirmed at checkout.
                  </span>
                  <Link
                    to={`/products/${activePhone.product_id}`}
                    className="btn-press inline-flex min-h-10 items-center gap-1.5 rounded-full bg-brand px-5 text-[13.5px] font-semibold text-white hover:bg-brand-hover"
                  >
                    <span>Configure</span>
                    <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
