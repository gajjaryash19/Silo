import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  ArrowUpRight,
  Check,
  CreditCard,
  Info,
  Percent,
  ShieldCheck,
} from 'lucide-react';
import { api } from '@/services/apiClient';
import { EASE_OUT, SPRING_GLASS_BOUNCE, SPRING_GLASS_CARD } from '@/utils/animations';
import { formatINR, formatINRCompact } from '@/utils/format';

const QUICK_AMOUNTS = [15000, 35000, 69900, 99900, 149900];
const CARD_TYPES = [
  { key: 'all', label: 'All cards' },
  { key: 'credit_card', label: 'Credit card' },
  { key: 'debit_card', label: 'Debit card' },
];

export function EmiInfoPage() {
  const reduceMotion = useReducedMotion();
  const [searchParams, setSearchParams] = useSearchParams();
  const initialAmt = Number(searchParams.get('amount')) || 69900;
  const [amount, setAmount] = useState(initialAmt);
  const [noCostOnly, setNoCostOnly] = useState(false);
  const [typeFilter, setTypeFilter] = useState('all');
  const [plans, setPlans] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const validAmt = Math.max(0, Number(amount) || 0);
    if (validAmt <= 0) {
      setPlans([]);
      setLoading(false);
      return undefined;
    }
    let active = true;
    setLoading(true);
    const timer = window.setTimeout(() => {
      api
        .get(`/api/emi.php?amount=${encodeURIComponent(validAmt)}`)
        .then((res) => {
          if (active) setPlans(res.plans || []);
        })
        .catch(() => {
          if (active) setPlans([]);
        })
        .finally(() => {
          if (active) setLoading(false);
        });
    }, 180);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [amount]);

  const filtered = useMemo(
    () =>
      plans.filter((p) => {
        if (noCostOnly && !p.is_no_cost) return false;
        if (typeFilter !== 'all' && p.provider_type !== typeFilter) return false;
        return true;
      }),
    [plans, noCostOnly, typeFilter]
  );

  const summary = useMemo(() => {
    if (filtered.length === 0) return null;
    const lowestMonthly = [...filtered].sort(
      (a, b) => Number(a.monthly_emi) - Number(b.monthly_emi)
    )[0];
    const noCostCount = filtered.filter((p) => p.is_no_cost).length;
    const tenures = filtered.map((p) => Number(p.tenure_months)).filter(Boolean);
    const principal = Math.max(0, Number(amount) || 0);
    const interest = lowestMonthly.is_no_cost ? 0 : Math.max(0, Number(lowestMonthly.total_interest) || 0);
    const fee = Math.max(0, Number(lowestMonthly.processing_fee) || 0);
    const sumTotal = Math.max(1, principal + interest + fee);

    return {
      lowestMonthly,
      noCostCount,
      minTenure: Math.min(...tenures),
      maxTenure: Math.max(...tenures),
      principalPct: Math.round((principal / sumTotal) * 100),
      interestPct: Math.round((interest / sumTotal) * 100),
      feePct: Math.max(0, 100 - Math.round((principal / sumTotal) * 100) - Math.round((interest / sumTotal) * 100)),
    };
  }, [filtered, amount]);

  const handleAmtChange = (val) => {
    setAmount(val);
    const num = Number(val);
    if (num > 0) {
      const next = new URLSearchParams(searchParams);
      next.set('amount', String(Math.round(num)));
      setSearchParams(next, { replace: true });
    }
  };

  const sliderVal = Math.min(300000, Math.max(5000, Number(amount) || 5000));

  return (
    <div className="bg-canvas py-10 sm:py-14 lg:py-16">
      <div className="wrap space-y-8 sm:space-y-10">
        {/* Editorial Header */}
        <header className="max-w-2xl">
          <p className="text-[12.5px] font-medium tracking-[0.02em] text-ink-subtle">
            Transparent instalment planner
          </p>
          <h1 className="mt-2 font-display text-[clamp(2.25rem,4.6vw,3.6rem)] font-semibold leading-[1.03] tracking-[-0.04em] text-ink">
            EMI &amp; No-Cost EMI
          </h1>
          <p className="mt-3 max-w-[56ch] text-[15px] leading-relaxed text-ink-muted">
            Preview exact monthly instalments, annual interest rates, processing fees, and total payable amounts across supported banks before checkout.
          </p>
        </header>

        {/* Monolithic Obsidian Calculator Stage */}
        <section className="relative overflow-hidden rounded-[28px] bg-obsidian p-6 text-white shadow-[0_28px_72px_-36px_rgba(0,0,0,0.45)] sm:p-8 lg:p-10">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-[radial-gradient(circle,rgba(255,255,255,0.09)_0%,transparent_68%)]"
          />

          <div className="relative grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-center lg:gap-10">
            {/* Left — Hero Amount Input + Slider + Presets */}
            <div className="lg:col-span-7">
              <label
                htmlFor="emi-amount"
                className="text-[11.5px] font-medium uppercase tracking-[0.12em] text-white/50"
              >
                Purchase amount
              </label>

              <div className="mt-2 flex items-baseline gap-2 border-b border-white/20 pb-3 focus-within:border-white/60 transition-colors">
                <span className="font-display text-[clamp(2rem,4vw,3rem)] font-medium text-white/45">
                  ₹
                </span>
                <input
                  id="emi-amount"
                  type="number"
                  min={1000}
                  step={500}
                  value={amount}
                  onChange={(e) => handleAmtChange(e.target.value)}
                  className="w-full bg-transparent font-display text-[clamp(2.4rem,4.8vw,3.8rem)] font-semibold leading-none tracking-[-0.035em] text-white tabular-nums placeholder:text-white/25 focus:outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
                />
              </div>

              {/* Clean range slider */}
              <div className="mt-5">
                <input
                  type="range"
                  min={5000}
                  max={300000}
                  step={500}
                  value={sliderVal}
                  aria-label="Adjust purchase amount"
                  onChange={(e) => handleAmtChange(e.target.value)}
                  className="h-1.5 w-full cursor-pointer appearance-none rounded-full bg-white/15 accent-white"
                />
                <div className="mt-2 flex justify-between text-[11.5px] text-white/45 tabular-nums">
                  <span>₹5,000</span>
                  <span>₹1,50,000</span>
                  <span>₹3,00,000</span>
                </div>
              </div>

              <div className="mt-5 flex flex-wrap gap-2">
                {QUICK_AMOUNTS.map((a) => {
                  const active = Number(amount) === a;
                  return (
                    <motion.button
                      key={a}
                      type="button"
                      whileTap={reduceMotion ? undefined : { scale: 0.94 }}
                      onClick={() => handleAmtChange(a)}
                      className={`btn-press min-h-9 rounded-full border px-3.5 text-[12.5px] font-medium tabular-nums transition-colors ${
                        active
                          ? 'border-white bg-white text-ink'
                          : 'border-white/15 bg-white/[0.06] text-white/75 hover:border-white/30 hover:text-white'
                      }`}
                    >
                      {formatINRCompact(a)}
                    </motion.button>
                  );
                })}
              </div>
            </div>

            {/* Right — Live Snapshot Card */}
            <div className="lg:col-span-5">
              <div className="rounded-[22px] border border-white/15 bg-white/[0.06] p-6 backdrop-blur-md">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-[11.5px] font-medium uppercase tracking-[0.12em] text-white/50">
                    Lowest monthly plan
                  </p>
                  {summary?.lowestMonthly?.is_no_cost && (
                    <span className="rounded-full bg-emerald-400/15 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-300">
                      No-cost
                    </span>
                  )}
                </div>

                {summary ? (
                  <>
                    <p className="mt-3 font-display text-[clamp(2rem,3.6vw,2.85rem)] font-semibold leading-none tracking-[-0.03em] text-white tabular-nums">
                      {formatINR(summary.lowestMonthly.monthly_emi)}
                      <span className="ml-1.5 text-[14px] font-normal text-white/50">/ mo</span>
                    </p>
                    <p className="mt-2 text-[13px] text-white/65">
                      {summary.lowestMonthly.provider_name} · {summary.lowestMonthly.tenure_months} months
                    </p>

                    {/* Cost composition bar */}
                    <div className="mt-6">
                      <div className="flex h-2 w-full overflow-hidden rounded-full bg-white/10">
                        <motion.div
                          initial={false}
                          animate={{ width: `${summary.principalPct}%` }}
                          transition={reduceMotion ? { duration: 0.1 } : SPRING_GLASS_CARD}
                          className="h-full bg-white"
                        />
                        {summary.interestPct > 0 && (
                          <motion.div
                            initial={false}
                            animate={{ width: `${summary.interestPct}%` }}
                            transition={reduceMotion ? { duration: 0.1 } : SPRING_GLASS_CARD}
                            className="h-full bg-brand"
                          />
                        )}
                        {summary.feePct > 0 && (
                          <motion.div
                            initial={false}
                            animate={{ width: `${summary.feePct}%` }}
                            transition={reduceMotion ? { duration: 0.1 } : SPRING_GLASS_CARD}
                            className="h-full bg-white/35"
                          />
                        )}
                      </div>
                      <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-[11.5px] text-white/60 tabular-nums">
                        <span className="inline-flex items-center gap-1.5">
                          <span className="h-2 w-2 rounded-full bg-white" aria-hidden="true" />
                          Principal {summary.principalPct}%
                        </span>
                        {summary.interestPct > 0 && (
                          <span className="inline-flex items-center gap-1.5">
                            <span className="h-2 w-2 rounded-full bg-brand" aria-hidden="true" />
                            Interest {summary.interestPct}%
                          </span>
                        )}
                        {summary.feePct > 0 && (
                          <span className="inline-flex items-center gap-1.5">
                            <span className="h-2 w-2 rounded-full bg-white/35" aria-hidden="true" />
                            Fee {summary.feePct}%
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="mt-6 grid grid-cols-2 gap-3 border-t border-white/10 pt-4 text-[12.5px]">
                      <div>
                        <p className="text-white/45">Tenure range</p>
                        <p className="mt-0.5 font-semibold text-white tabular-nums">
                          {summary.minTenure === summary.maxTenure
                            ? `${summary.minTenure} mo`
                            : `${summary.minTenure}–${summary.maxTenure} mo`}
                        </p>
                      </div>
                      <div>
                        <p className="text-white/45">No-cost options</p>
                        <p className="mt-0.5 font-semibold text-white tabular-nums">
                          {summary.noCostCount} of {filtered.length} plans
                        </p>
                      </div>
                    </div>
                  </>
                ) : (
                  <p className="mt-4 text-[14px] text-white/60">
                    {loading ? 'Calculating eligible plans...' : 'Adjust amount or filters to view monthly instalments.'}
                  </p>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* Filter Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div
            role="tablist"
            aria-label="Card type filter"
            className="inline-flex flex-wrap items-center rounded-full border border-black/[0.08] bg-surface p-1 shadow-[0_8px_24px_-16px_rgba(0,0,0,0.16)]"
          >
            {CARD_TYPES.map((t) => {
              const active = typeFilter === t.key;
              return (
                <button
                  key={t.key}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setTypeFilter(t.key)}
                  className={`btn-press relative inline-flex min-h-9.5 items-center rounded-full px-4 text-[13px] font-medium transition-colors ${
                    active ? 'text-white' : 'text-ink-muted hover:text-ink'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="emi-type-pill"
                      transition={reduceMotion ? { duration: 0.1 } : SPRING_GLASS_BOUNCE}
                      className="absolute inset-0 rounded-full bg-ink"
                    />
                  )}
                  <span className="relative z-10">{t.label}</span>
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              role="switch"
              aria-checked={noCostOnly}
              onClick={() => setNoCostOnly((prev) => !prev)}
              className={`btn-press inline-flex min-h-10 items-center gap-2 rounded-full border px-4 text-[13px] font-medium transition-colors ${
                noCostOnly
                  ? 'border-ok/30 bg-ok-soft text-ok'
                  : 'border-black/10 bg-surface text-ink hover:border-black/25'
              }`}
            >
              <span
                className={`flex h-4 w-4 items-center justify-center rounded-full transition-colors ${
                  noCostOnly ? 'bg-ok text-white' : 'border border-black/20'
                }`}
              >
                {noCostOnly && <Check className="h-2.5 w-2.5" strokeWidth={3} aria-hidden="true" />}
              </span>
              No-cost only
            </button>
            <span className="text-[13px] text-ink-subtle tabular-nums">
              {filtered.length} plan{filtered.length === 1 ? '' : 's'}
            </span>
          </div>
        </div>

        {/* Plans List */}
        <section className="overflow-hidden rounded-[28px] border border-black/[0.06] bg-surface shadow-[0_18px_48px_-32px_rgba(0,0,0,0.12)]">
          <div className="flex items-center justify-between border-b border-black/[0.08] px-6 py-4">
            <h2 className="text-[16px] font-semibold text-ink">
              Eligible plans for <span className="tabular-nums">{formatINRCompact(amount)}</span>
            </h2>
            <span className="hidden text-[12px] text-ink-subtle sm:inline">
              Exact monthly instalments in INR
            </span>
          </div>

          {loading ? (
            <div className="divide-y divide-black/[0.06] p-6">
              {[0, 1, 2, 3].map((i) => (
                <div key={i} className="h-14 animate-pulse py-3">
                  <div className="h-6 w-full rounded-full bg-canvas" />
                </div>
              ))}
            </div>
          ) : filtered.length === 0 ? (
            <div className="p-12 text-center">
              <p className="text-[15px] font-medium text-ink">No matching EMI plans</p>
              <p className="mt-1.5 text-[13.5px] text-ink-muted">
                Try an amount of ₹5,000 or higher, or turn off the active filter.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto no-scrollbar">
              <table className="w-full min-w-[720px] text-left text-[14px]">
                <thead className="border-b border-black/[0.06] bg-canvas/60 text-[11.5px] font-semibold uppercase tracking-[0.08em] text-ink-subtle">
                  <tr>
                    <th className="px-6 py-3.5">Bank / Provider</th>
                    <th className="px-4 py-3.5">Tenure</th>
                    <th className="px-4 py-3.5 text-right">Monthly EMI</th>
                    <th className="px-4 py-3.5 text-right">Interest</th>
                    <th className="px-4 py-3.5 text-right">Fee</th>
                    <th className="px-6 py-3.5 text-right">Total payable</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-black/[0.06]">
                  <AnimatePresence initial={false}>
                    {filtered.map((p) => {
                      const isLowest = summary?.lowestMonthly?.plan_id === p.plan_id;
                      return (
                        <motion.tr
                          key={p.plan_id}
                          layout="position"
                          initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 8 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={
                            reduceMotion
                              ? { opacity: 0 }
                              : { opacity: 0, transition: { duration: 0.14, ease: EASE_OUT } }
                          }
                          transition={SPRING_GLASS_CARD}
                          className="transition-colors hover:bg-canvas/65"
                        >
                          <td className="px-6 py-4">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-semibold text-ink">{p.provider_name}</span>
                              {p.is_no_cost && (
                                <span className="rounded-full bg-ok-soft px-2 py-0.5 text-[11px] font-semibold text-ok">
                                  No-cost
                                </span>
                              )}
                              {isLowest && filtered.length > 1 && (
                                <span className="rounded-full bg-brand-soft px-2 py-0.5 text-[11px] font-semibold text-brand">
                                  Lowest
                                </span>
                              )}
                            </div>
                            <p className="mt-0.5 text-[12px] capitalize text-ink-subtle">
                              {p.provider_type.replace('_', ' ')}
                            </p>
                          </td>
                          <td className="px-4 py-4">
                            <span className="inline-flex rounded-full bg-surface-sunk px-3 py-1 text-[12.5px] font-semibold text-ink tabular-nums">
                              {p.tenure_months} mo
                            </span>
                          </td>
                          <td className="px-4 py-4 text-right">
                            <span className="text-[15.5px] font-semibold tracking-[-0.01em] text-ink tabular-nums">
                              {formatINR(p.monthly_emi)}
                            </span>
                          </td>
                          <td className="px-4 py-4 text-right tabular-nums">
                            {p.is_no_cost ? (
                              <span className="font-semibold text-ok">₹0 (0%)</span>
                            ) : (
                              <div>
                                <span className="font-medium text-ink">{formatINR(p.total_interest)}</span>
                                <span className="block text-[11.5px] text-ink-subtle">
                                  {p.annual_interest_rate}% p.a.
                                </span>
                              </div>
                            )}
                          </td>
                          <td className="px-4 py-4 text-right text-ink-muted tabular-nums">
                            {formatINR(p.processing_fee)}
                          </td>
                          <td className="px-6 py-4 text-right font-semibold text-ink tabular-nums">
                            {formatINR(p.total_payable)}
                          </td>
                        </motion.tr>
                      );
                    })}
                  </AnimatePresence>
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Transparency Notes */}
        <section className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {[
            {
              icon: Percent,
              title: 'No-Cost EMI explained',
              body: 'Bank interest is offset as an instant discount during eligible promotions. Standard processing fees and GST on bank charges may still apply.',
            },
            {
              icon: CreditCard,
              title: 'Credit vs. Debit EMI',
              body: 'Credit card EMI spans major Indian banks. Debit card EMI requires pre-approved eligibility with your issuing bank.',
            },
            {
              icon: ShieldCheck,
              title: 'Calculator estimate notice',
              body: 'Rates come directly from Silo EMI settings managed in Admin. Final bank terms apply when completing payment.',
            },
          ].map(({ icon: Icon, title, body }) => (
            <article
              key={title}
              className="rounded-[24px] border border-black/[0.06] bg-surface p-6"
            >
              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-canvas text-ink">
                <Icon className="h-4.5 w-4.5" strokeWidth={1.85} aria-hidden="true" />
              </span>
              <h3 className="mt-4 text-[15.5px] font-semibold tracking-[-0.015em] text-ink">
                {title}
              </h3>
              <p className="mt-1.5 text-[13.5px] leading-relaxed text-ink-muted">{body}</p>
            </article>
          ))}
        </section>

        {/* Bottom CTA Rail */}
        <div className="flex flex-col items-start justify-between gap-4 rounded-[24px] border border-black/[0.06] bg-surface p-6 sm:flex-row sm:items-center">
          <div className="flex items-start gap-2.5 text-[13.5px] text-ink-muted">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-ink-subtle" aria-hidden="true" />
            <span>
              Pick any device to preview eligible instalments directly on its product page and at checkout.
            </span>
          </div>
          <Link
            to="/products"
            className="btn-press inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-full bg-ink px-6 text-[14px] font-semibold text-white hover:bg-ink-hover"
          >
            Browse devices
            <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </div>
  );
}
