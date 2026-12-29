export function formatINR(amount) {
  const value = Number(amount) || 0;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value);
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
  if (['pending', 'requested'].includes(st)) {
    return 'warning';
  }
  if (['declined', 'cancelled', 'rejected', 'inactive', 'out of stock'].includes(st)) {
    return 'error';
  }
  return 'info';
}

export function formatVariantLabel(item) {
  const parts = [];
  if (item.color) parts.push(item.color);
  if (item.ram_gb) parts.push(`${item.ram_gb}GB RAM`);
  if (item.storage_gb) parts.push(`${item.storage_gb}GB`);
  return parts.join(' • ') || 'Standard';
}

export function formatPaymentMethod(method) {
  const map = {
    cod: 'Cash on Delivery',
    card: 'Credit / Debit Card',
    upi: 'UPI',
  };
  return map[String(method || '').toLowerCase()] || method || '—';
}
