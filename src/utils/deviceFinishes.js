import { resolveColorHex } from '@/components/ui/ColorSwatch';

/**
 * Blend a subtle hardware-finish tint into a neutral plinth surface (<= 8% chroma on light,
 * <= 14% tint on obsidian) so the UI chrome remains calm monochrome while reacting to real SKUs.
 */
export function getPlinthTint(colorName = '', { dark = false } = {}) {
  const hex = resolveColorHex(colorName);
  if (!hex) return dark ? 'rgba(255, 255, 255, 0.04)' : 'var(--color-surface)';
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  if (!Number.isFinite(r) || !Number.isFinite(g) || !Number.isFinite(b)) {
    return dark ? 'rgba(255, 255, 255, 0.04)' : 'var(--color-surface)';
  }
  return dark
    ? `rgba(${r}, ${g}, ${b}, 0.16)`
    : `color-mix(in srgb, ${hex} 8.5%, var(--color-surface) 91.5%)`;
}

export function getFinishGlow(colorName = '', { dark = false } = {}) {
  const hex = resolveColorHex(colorName);
  if (!hex) return 'transparent';
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  if (!Number.isFinite(r) || !Number.isFinite(g) || !Number.isFinite(b)) return 'transparent';
  return dark
    ? `radial-gradient(ellipse 68% 60% at 50% 52%, rgba(${r}, ${g}, ${b}, 0.30) 0%, transparent 72%)`
    : `radial-gradient(ellipse 64% 58% at 50% 54%, rgba(${r}, ${g}, ${b}, 0.16) 0%, transparent 72%)`;
}

/**
 * Verified display diagonal inches extracted verbatim from api/database/seed_data.php.
 * Chassis H x W mm are NOT stored for most SKUs in PostgreSQL, so the comparator strictly
 * states "Approx. relative scale from display diagonal" and never fabricates mm values.
 */
export const VERIFIED_DISPLAY_DIAGONALS = {
  'iphone 18 pro': 6.3,
  'iphone 18 pro max': 6.9,
  'iphone air': 6.5,
  'iphone 17': 6.3,
  'macbook air 13-inch (m5)': 13.6,
  'macbook pro 14-inch (m5 pro)': 14.2,
  'ipad pro 13-inch (m5)': 13.0,
  'apple watch series 12': 1.9,
  'apple watch ultra 4': 1.93,
  'samsung galaxy s26 ultra': 6.88,
  'samsung galaxy s26': 6.3,
  'samsung galaxy z fold 8': 7.6,
  'samsung galaxy z flip 8': 6.9,
  'samsung galaxy book 6 (16-inch)': 16.0,
  'samsung galaxy watch 9': 1.47,
  'samsung galaxy watch ultra 2': 1.52,
  'samsung galaxy tab s11 ultra': 14.6,
  'google pixel 11': 6.3,
  'google pixel 11 pro': 6.3,
  'google pixel 11 pro fold': 8.0,
  'google pixel tablet': 10.95,
};

export function getDisplayDiagonalInches(product) {
  const fromSpec = String(product?.specifications?.Display || '');
  const match = fromSpec.match(/(\d+(?:\.\d+)?)\s*[- ]?inch/i);
  if (match) {
    const parsed = Number.parseFloat(match[1]);
    if (Number.isFinite(parsed) && parsed > 0) return parsed;
  }
  const key = String(product?.product_name || '').toLowerCase().trim();
  return VERIFIED_DISPLAY_DIAGONALS[key] ?? null;
}

/**
 * Strip duplicate brand prefix for crisp compact labels inside benches/selectors.
 */
export function shortModelName(product) {
  if (!product?.product_name) return '';
  if (!product?.brand_name) return product.product_name;
  return String(product.product_name).replace(
    new RegExp(`^${product.brand_name}\\s+`, 'i'),
    ''
  );
}

/**
 * Standard Luhn check for 15-digit IMEI format validation (offline format check,
 * not a carrier blacklist or manufacturer activation lookup).
 */
export function validateLuhnImei(raw = '') {
  const digits = String(raw).replace(/[\s-]+/g, '');
  if (!/^\d{15}$/.test(digits)) {
    return {
      ok: false,
      digits,
      reason: digits.length === 0 ? 'empty' : `Enter 15 digits (${digits.length}/15 entered).`,
    };
  }
  let sum = 0;
  for (let i = 0; i < 15; i += 1) {
    let d = Number(digits[14 - i]);
    if (i % 2 === 1) {
      d *= 2;
      if (d > 9) d -= 9;
    }
    sum += d;
  }
  const valid = sum % 10 === 0;
  return {
    ok: valid,
    digits,
    reason: valid
      ? 'Luhn check digit passes. Verify activation directly with the manufacturer.'
      : 'Check digit failed. Double-check the 15-digit number on the box or *#06#.',
  };
}

/**
 * Illustrative reducing-balance EMI calculation with explicit Principal, Interest,
 * Processing Fee, and 18% GST on interest & fee. Matches common Indian bank disclosure format.
 */
export function computeEmiBreakdown({
  principal = 0,
  tenureMonths = 12,
  annualRatePct = 0,
  processingFeeFlat = 0,
} = {}) {
  const p = Math.max(0, Number(principal) || 0);
  const n = Math.max(1, Number(tenureMonths) || 1);
  const r = Math.max(0, Number(annualRatePct) || 0) / 12 / 100;
  const fee = Math.max(0, Number(processingFeeFlat) || 0);

  let emi = p / n;
  let totalInterest = 0;
  if (r > 0) {
    const factor = (1 + r) ** n;
    emi = (p * r * factor) / (factor - 1);
    totalInterest = Math.max(0, emi * n - p);
  }
  const gstOnFinance = (totalInterest + fee) * 0.18;
  const totalPayable = p + totalInterest + fee + gstOnFinance;

  return {
    principal: p,
    tenureMonths: n,
    annualRatePct: Number(annualRatePct) || 0,
    monthlyInstalment: Math.round(emi),
    interest: Math.round(totalInterest),
    fee: Math.round(fee),
    gstOnFinance: Math.round(gstOnFinance),
    totalPayable: Math.round(totalPayable),
    shares: {
      principal: totalPayable > 0 ? p / totalPayable : 1,
      interest: totalPayable > 0 ? totalInterest / totalPayable : 0,
      fee: totalPayable > 0 ? fee / totalPayable : 0,
      gst: totalPayable > 0 ? gstOnFinance / totalPayable : 0,
    },
  };
}

/**
 * Sample demo tax-invoice rows mapped to HSN codes for the interactive GST X-Ray specimen.
 * All figures are illustrative for portfolio demonstration.
 */
export const SAMPLE_GST_SPECIMENS = [
  {
    id: 'phone',
    name: 'iPhone 18 Pro · 256GB',
    hsn: '8517',
    hsnDesc: 'Smartphones & cellular apparatus',
    inclusivePrice: 164900,
    gstRate: 0.18,
  },
  {
    id: 'laptop',
    name: 'MacBook Air 13-inch (M5) · 512GB',
    hsn: '8471',
    hsnDesc: 'Portable automatic data processing machines',
    inclusivePrice: 119900,
    gstRate: 0.18,
  },
  {
    id: 'audio',
    name: 'AirPods Pro 3',
    hsn: '8518',
    hsnDesc: 'Wireless earphones & acoustic hardware',
    inclusivePrice: 25900,
    gstRate: 0.18,
  },
];

export function computeGstSplit(inclusiveAmount = 0, gstRate = 0.18, interState = false) {
  const gross = Math.max(0, Number(inclusiveAmount) || 0);
  const taxable = gross / (1 + gstRate);
  const totalTax = gross - taxable;
  return {
    gross,
    taxable,
    totalTax,
    cgst: interState ? 0 : totalTax / 2,
    sgst: interState ? 0 : totalTax / 2,
    igst: interState ? totalTax : 0,
    gstRatePct: Math.round(gstRate * 100),
  };
}
