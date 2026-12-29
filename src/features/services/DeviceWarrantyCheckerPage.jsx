import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  CheckCircle2,
  ExternalLink,
  Info,
  Search,
  ShieldCheck,
  Smartphone,
} from 'lucide-react';
import { api } from '@/services/apiClient';
import { formatDate } from '@/utils/format';
import { StatusBadge } from '@/components/ui/StatusBadge';

const MODES = [
  { id: 'auto', label: 'Auto-detect' },
  { id: 'imei', label: 'IMEI (15 digits)' },
  { id: 'serial', label: 'Serial number' },
];

export function ImeiCheckerPage() {
  const [mode, setMode] = useState('auto');
  const [identifier, setIdentifier] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);
  const [resources, setResources] = useState([]);

  useEffect(() => {
    api
      .get('/api/device-check.php')
      .then((res) => setResources(res.manufacturer_resources || []))
      .catch(() => {});
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setResult(null);
    if (!identifier.trim()) {
      setError('Enter an IMEI or serial number to check.');
      return;
    }
    setBusy(true);
    try {
      const res = await api.post('/api/device-check.php', {
        identifier: identifier.trim(),
        type: mode,
      });
      setResult(res);
      if (res.manufacturer_resources) setResources(res.manufacturer_resources);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="bg-canvas py-12 lg:py-16">
      <div className="wrap max-w-4xl space-y-10">
        <header className="max-w-2xl">
          <p className="inline-flex items-center gap-1.5 text-[13px] font-medium text-brand">
            <ShieldCheck className="h-4 w-4" aria-hidden="true" />
            Device &amp; Warranty Verification
          </p>
          <h1 className="mt-2 font-display text-[clamp(2rem,4vw,3rem)] font-semibold leading-[1.06] tracking-[-0.035em] text-ink">
            IMEI &amp; Serial Number Checker
          </h1>
          <p className="mt-3 text-[15px] leading-relaxed text-ink-muted">
            Validate IMEI checksum format, look up devices registered by Silo, inspect warranty
            coverage, or jump directly to official manufacturer verification portals.
          </p>
        </header>

        {/* Lookup Card */}
        <section className="rounded-plinth bg-surface p-6 sm:p-8">
          <div className="mb-4 flex flex-wrap gap-1.5">
            {MODES.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setMode(m.id)}
                className={`min-h-10 rounded-full px-4 text-[13px] font-medium transition-colors ${
                  mode === m.id ? 'bg-ink text-white' : 'bg-canvas text-ink-muted hover:text-ink'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>

          <form onSubmit={handleSubmit} className="flex flex-col gap-3 sm:flex-row">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4.5 w-4.5 -translate-y-1/2 text-ink-muted" />
              <input
                type="text"
                aria-label="IMEI or serial number"
                value={identifier}
                onChange={(e) => {
                  setIdentifier(e.target.value);
                  if (error) setError('');
                }}
                placeholder={
                  mode === 'imei'
                    ? 'Enter 15-digit IMEI (dial *#06#)'
                    : mode === 'serial'
                      ? 'Enter serial number (e.g. C02X1234ABCD)'
                      : 'Enter 15-digit IMEI or serial number'
                }
                className="h-12 w-full rounded-full border border-line-strong bg-surface pl-10 pr-4 font-mono text-[14px] text-ink focus:border-brand focus:outline-none"
              />
            </div>
            <button
              type="submit"
              disabled={busy}
              className="btn-press min-h-12 shrink-0 rounded-full bg-brand px-7 text-[14.5px] font-semibold text-white hover:bg-brand-hover disabled:opacity-60"
            >
              {busy ? 'Checking...' : 'Check device'}
            </button>
          </form>

          {error && (
            <div role="alert" className="mt-4 flex items-center gap-2 rounded-control bg-danger-soft px-4 py-3 text-[13.5px] text-danger">
              <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
              {error}
            </div>
          )}

          <p className="mt-4 flex items-start gap-2 text-[12.5px] text-ink-muted">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-ink-subtle" aria-hidden="true" />
            <span>
              <strong>Important:</strong> IMEIs identify cellular devices (smartphones, cellular tablets,
              and LTE smartwatches). Wi-Fi tablets, laptops, earbuds, headphones, and smart tags use
              serial numbers.
            </span>
          </p>
        </section>

        {/* Results */}
        {result && (
          <section className="rounded-plinth bg-surface p-6 sm:p-8">
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-line pb-5">
              <div>
                <p className="text-[12px] font-medium uppercase tracking-wider text-ink-muted">
                  {result.identifier_type === 'imei' ? 'IMEI Lookup' : 'Serial Lookup'}
                </p>
                <p className="mt-1 font-mono text-[20px] font-semibold text-ink tabular-nums">
                  {result.identifier_value}
                </p>
              </div>
              {result.found ? (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-ok-soft px-3.5 py-1.5 text-[13px] font-semibold text-ok">
                  <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                  Verified in Silo Registry
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-warn-soft px-3.5 py-1.5 text-[13px] font-semibold text-warn">
                  <AlertCircle className="h-4 w-4" aria-hidden="true" />
                  Not found in Silo Registry
                </span>
              )}
            </div>

            {result.identifier_type === 'imei' && (
              <dl className="mt-5 grid grid-cols-1 gap-4 rounded-xl bg-canvas p-4 text-[13.5px] sm:grid-cols-3">
                <div>
                  <dt className="text-[12px] text-ink-muted">Luhn checksum</dt>
                  <dd className={`mt-0.5 font-semibold ${result.luhn_valid ? 'text-ok' : 'text-danger'}`}>
                    {result.luhn_valid ? 'Valid IMEI format' : 'Invalid checksum digit'}
                  </dd>
                </div>
                <div>
                  <dt className="text-[12px] text-ink-muted">TAC (first 8 digits)</dt>
                  <dd className="mt-0.5 font-mono font-semibold text-ink">{result.tac_code}</dd>
                </div>
                <div>
                  <dt className="text-[12px] text-ink-muted">Source</dt>
                  <dd className="mt-0.5 font-medium text-ink">
                    {result.found ? 'Silo sold-device registry' : 'Local format check only'}
                  </dd>
                </div>
              </dl>
            )}

            {result.found && result.device ? (
              <div className="mt-6 space-y-6">
                <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
                  <div className="space-y-2 text-[14px]">
                    <h2 className="flex items-center gap-2 text-[16px] font-semibold text-ink">
                      <Smartphone className="h-4.5 w-4.5 text-brand" aria-hidden="true" />
                      Device details
                    </h2>
                    <p><span className="text-ink-muted">Brand:</span> <strong>{result.device.brand_name}</strong></p>
                    <p><span className="text-ink-muted">Model:</span> <strong>{result.device.model_name}</strong></p>
                    {result.device.model_number && (
                      <p><span className="text-ink-muted">Model no.:</span> <span className="font-mono">{result.device.model_number}</span></p>
                    )}
                    <p><span className="text-ink-muted">Manufacturer:</span> {result.device.manufacturer}</p>
                    <p><span className="text-ink-muted">Condition:</span> <StatusBadge status={result.device.condition} /></p>
                    {result.device.purchase_date && (
                      <p><span className="text-ink-muted">Purchase date:</span> {formatDate(result.device.purchase_date)}</p>
                    )}
                  </div>

                  {result.device.warranty && (
                    <div className="space-y-2 rounded-xl bg-canvas p-5 text-[14px]">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="text-[15px] font-semibold text-ink">Warranty coverage</h3>
                        <StatusBadge status={result.device.warranty.status} />
                      </div>
                      <p className="text-ink-muted">
                        Provider: <strong className="text-ink">{result.device.warranty.warranty_provider}</strong> ({result.device.warranty.warranty_type})
                      </p>
                      {result.device.warranty.warranty_start_date && (
                        <p className="text-ink-muted">
                          Start: <span className="tabular-nums text-ink">{formatDate(result.device.warranty.warranty_start_date)}</span>
                        </p>
                      )}
                      {result.device.warranty.warranty_expiry_date && (
                        <p className="text-ink-muted">
                          Expiry: <span className="tabular-nums text-ink">{formatDate(result.device.warranty.warranty_expiry_date)}</span>
                          {result.device.warranty.days_remaining !== null && result.device.warranty.days_remaining >= 0 && (
                            <span className="ml-1.5 text-[12px] text-ok">
                              ({result.device.warranty.days_remaining} days left)
                            </span>
                          )}
                        </p>
                      )}
                      {result.device.warranty.coverage_summary && (
                        <p className="pt-1 text-[13px] text-ink-muted">{result.device.warranty.coverage_summary}</p>
                      )}
                      {result.device.warranty.support_url && (
                        <a
                          href={result.device.warranty.support_url}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 pt-1 text-[13px] font-semibold text-brand hover:underline"
                        >
                          Manufacturer support <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                        </a>
                      )}
                    </div>
                  )}
                </div>

                {result.device.product_id && (
                  <Link
                    to={`/products/${result.device.product_id}`}
                    className="inline-flex min-h-10 items-center gap-1.5 rounded-full border border-line-strong px-4 text-[13px] font-medium text-ink hover:bg-surface-sunk"
                  >
                    View product page
                  </Link>
                )}
              </div>
            ) : (
              <p className="mt-5 text-[14px] leading-relaxed text-ink-muted">{result.note}</p>
            )}
          </section>
        )}

        {/* Official manufacturer guidance */}
        <section className="space-y-4">
          <h2 className="text-[20px] font-semibold tracking-tight text-ink">
            Official manufacturer warranty portals
          </h2>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {resources.map((r) => (
              <article key={r.brand} className="flex flex-col rounded-plinth bg-surface p-6">
                <h3 className="text-[16px] font-semibold text-ink">{r.brand}</h3>
                <p className="mt-2 text-[12.5px] font-medium text-ink-muted">{r.identifiers}</p>
                <p className="mt-2 flex-1 text-[13px] leading-relaxed text-ink-muted">{r.instructions}</p>
                <a
                  href={r.url}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-4 inline-flex items-center gap-1.5 text-[13px] font-semibold text-brand hover:underline"
                >
                  Check {r.brand} coverage
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
              </article>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
