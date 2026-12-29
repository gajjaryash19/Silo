import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { CreditCard, Info, Percent, ShieldCheck } from 'lucide-react';
import { api } from '@/services/apiClient';
import { formatINR, formatINRCompact } from '@/utils/format';

const QUICK_AMOUNTS = [15000, 35000, 69900, 99900, 149900];

export function EmiInfoPage() {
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

  const handleAmtChange = (val) => {
    setAmount(val);
    if (Number(val) > 0) {
      searchParams.set('amount', String(Math.round(Number(val))));
      setSearchParams(searchParams, { replace: true });
    }
  };

  return (
    <div className="bg-canvas py-12 lg:py-16">
      <div className="wrap space-y-10">
        <header className="max-w-2xl">
          <p className="text-[13px] font-medium text-brand">Transparent instalment planner</p>
          <h1 className="mt-2 font-display text-[clamp(2rem,4vw,3.1rem)] font-semibold leading-[1.06] tracking-[-0.035em] text-ink">
            EMI &amp; No-Cost EMI plans
          </h1>
          <p className="mt-3 text-[15px] leading-relaxed text-ink-muted">
            Compare exact monthly instalments, annual interest rates, processing fees, and total payable
            amounts across supported banks before placing an order.
          </p>
        </header>

        {/* Controls */}
        <section className="rounded-plinth bg-surface p-6 sm:p-7">
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-end">
            <div className="lg:col-span-5">
              <label htmlFor="emi-amount" className="mb-1.5 block text-[13px] font-medium text-ink">
                Purchase amount (₹)
              </label>
              <input
                id="emi-amount"
                type="number"
                min={1000}
                step={500}
                value={amount}
                onChange={(e) => handleAmtChange(e.target.value)}
                className="h-12 w-full rounded-[4px] border border-line-strong bg-surface px-4 text-[18px] font-semibold text-ink tabular-nums focus:border-brand focus:outline-none"
              />
              <div className="mt-2.5 flex flex-wrap gap-1.5">
                {QUICK_AMOUNTS.map((a) => (
                  <button
                    key={a}
                    type="button"
                    onClick={() => handleAmtChange(a)}
                    className={`rounded-full border px-3 py-1 text-[12px] font-medium tabular-nums ${
                      Number(amount) === a
                        ? 'border-ink bg-ink text-white'
                        : 'border-line-strong bg-canvas text-ink-muted hover:text-ink'
                    }`}
                  >
                    {formatINRCompact(a)}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3 lg:col-span-7 lg:justify-end">
              {[
                { key: 'all', label: 'All cards' },
                { key: 'credit_card', label: 'Credit card EMI' },
                { key: 'debit_card', label: 'Debit card EMI' },
              ].map((t) => (
                <button
                  key={t.key}
                  type="button"
                  onClick={() => setTypeFilter(t.key)}
                  className={`min-h-10 rounded-full px-4 text-[13px] font-medium ${
                    typeFilter === t.key ? 'bg-ink text-white' : 'bg-canvas text-ink-muted hover:text-ink'
                  }`}
                >
                  {t.label}
                </button>
              ))}
              <label className="inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-full border border-line-strong bg-surface px-4 text-[13px] font-medium text-ink">
                <input
                  type="checkbox"
                  checked={noCostOnly}
                  onChange={(e) => setNoCostOnly(e.target.checked)}
                  className="h-4 w-4 accent-brand"
                />
                No-cost only
              </label>
            </div>
          </div>
        </section>

        {/* Plans table */}
        <section className="overflow-hidden rounded-plinth bg-surface">
          <div className="border-b border-line px-6 py-4">
            <h2 className="text-[17px] font-semibold text-ink">
              Eligible plans for {formatINRCompact(amount)}
            </h2>
          </div>

          {loading ? (
            <p className="p-10 text-center text-[14px] text-ink-muted">Calculating plans...</p>
          ) : filtered.length === 0 ? (
            <p className="p-10 text-center text-[14px] text-ink-muted">
              No EMI plans match this amount and filter. Try an amount of ₹5,000 or higher.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-[14px]">
                <thead className="bg-surface-sunk text-[12px] font-medium text-ink-muted">
                  <tr>
                    <th className="px-6 py-3">Bank / Provider</th>
                    <th className="px-4 py-3">Type</th>
                    <th className="px-4 py-3 text-center">Tenure</th>
                    <th className="px-4 py-3 text-right">Monthly EMI</th>
                    <th className="px-4 py-3 text-right">Interest</th>
                    <th className="px-4 py-3 text-right">Processing fee</th>
                    <th className="px-6 py-3 text-right">Total payable</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {filtered.map((p) => (
                    <tr key={p.plan_id} className="hover:bg-canvas/70">
                      <td className="px-6 py-4">
                        <p className="font-semibold text-ink">{p.provider_name}</p>
                        {p.is_no_cost && (
                          <span className="mt-1 inline-flex rounded-full bg-ok-soft px-2 py-0.5 text-[11px] font-semibold text-ok">
                            No-cost EMI
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-4 text-ink-muted capitalize">
                        {p.provider_type.replace('_', ' ')}
                      </td>
                      <td className="px-4 py-4 text-center font-medium tabular-nums">
                        {p.tenure_months} mo
                      </td>
                      <td className="px-4 py-4 text-right font-semibold text-ink tabular-nums">
                        {formatINR(p.monthly_emi)}
                      </td>
                      <td className="px-4 py-4 text-right tabular-nums">
                        {p.is_no_cost ? (
                          <span className="font-medium text-ok">₹0 (0%)</span>
                        ) : (
                          <span>
                            {formatINR(p.total_interest)}
                            <span className="block text-[11.5px] text-ink-muted">
                              {p.annual_interest_rate}% p.a.
                            </span>
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-4 text-right tabular-nums text-ink-muted">
                        {formatINR(p.processing_fee)}
                      </td>
                      <td className="px-6 py-4 text-right font-semibold text-ink tabular-nums">
                        {formatINR(p.total_payable)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Transparency notes */}
        <section className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {[
            {
              icon: Percent,
              title: 'No-Cost EMI explained',
              body: 'Interest charged by the bank is offset as an instant discount in eligible promotions. Processing fees and GST on bank charges may still apply.',
            },
            {
              icon: CreditCard,
              title: 'Credit vs. Debit EMI',
              body: 'Credit card EMI is available across major Indian banks. Debit card EMI requires pre-approved eligibility with your issuing bank.',
            },
            {
              icon: ShieldCheck,
              title: 'Sandbox calculator notice',
              body: 'Rates shown here come from the Silo EMI configuration managed in Admin. Final bank terms apply once a live payment gateway is connected.',
            },
          ].map(({ icon: Icon, title, body }) => (
            <div key={title} className="rounded-plinth bg-surface p-6">
              <Icon className="h-5 w-5 text-brand" aria-hidden="true" />
              <h3 className="mt-3 text-[15px] font-semibold text-ink">{title}</h3>
              <p className="mt-1.5 text-[13.5px] leading-relaxed text-ink-muted">{body}</p>
            </div>
          ))}
        </section>

        <div className="flex flex-wrap items-center justify-between gap-4 rounded-plinth border border-line bg-surface p-6">
          <div className="flex items-start gap-2.5 text-[13.5px] text-ink-muted">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-brand" aria-hidden="true" />
            <span>Ready to shop? Pick a device to see eligible plans right on the product page and at checkout.</span>
          </div>
          <Link
            to="/products"
            className="btn-press inline-flex min-h-11 items-center rounded-full bg-ink px-6 text-[14px] font-semibold text-white hover:bg-ink-hover"
          >
            Browse devices
          </Link>
        </div>
      </div>
    </div>
  );
}
