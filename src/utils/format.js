export function formatINR(amount, { decimals = 2 } = {}) {
  const value = Number(amount) || 0;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(value);
}

export function formatINRCompact(amount) {
  const value = Number(amount) || 0;
  const hasFraction = Math.abs(value - Math.round(value)) >= 0.005;
  return formatINR(value, { decimals: hasFraction ? 2 : 0 });
}

export function formatDate(dateString, includeTime = false) {
  if (!dateString) return '—';
  const d = new Date(dateString);
  if (Number.isNaN(d.getTime())) return dateString;
  const options = includeTime
    ? { month: 'short', day: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }
    : { month: 'short', day: '2-digit', year: 'numeric' };
  return d.toLocaleDateString('en-IN', options);
}

export function getStatusTone(status) {
  const st = String(status || '').toLowerCase().trim();
  if (['delivered', 'approved', 'accepted', 'completed', 'active', 'admin'].includes(st)) {
    return 'success';
  }
  if (['product manager', 'order & support staff'].includes(st)) {
    return 'info';
  }
  if (['pending', 'requested', 'out of stock'].includes(st)) {
    return st === 'out of stock' ? 'error' : 'warning';
  }
  if (['declined', 'cancelled', 'rejected', 'inactive', 'deactivated', 'refunded'].includes(st)) {
    return 'error';
  }
  return 'info';
}

export function formatVariantLabel(item) {
  const parts = [];
  if (item.color) parts.push(item.color);
  const spec = [];
  if (item.ram_gb) spec.push(`${item.ram_gb}GB`);
  if (item.storage_gb) spec.push(`${item.storage_gb}GB`);
  if (spec.length) parts.push(spec.join(' / '));
  return parts.join(', ') || 'Standard';
}

export function formatPaymentMethod(method) {
  const map = {
    cod: 'Cash on Delivery',
    card: 'Credit / Debit Card',
    upi: 'UPI',
  };
  return map[String(method || '').toLowerCase()] || method || '—';
}

export function getInitials(name = '') {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export const FREE_SHIPPING_THRESHOLD = 1999;
export const FLAT_SHIPPING_FEE = 150;
