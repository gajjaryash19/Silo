export const EMI_MONTHS = [3, 6, 9, 12];

function normalizeColor(value = '') {
  return String(value || '').trim().toLowerCase();
}

function baseColorName(value = '') {
  return normalizeColor(value).replace(/\s*\([^)]*\)\s*/g, ' ').replace(/\s+/g, ' ').trim();
}

export function findImagesForColor(images = [], color = '') {
  if (!Array.isArray(images) || images.length === 0) return [];
  const target = normalizeColor(color);
  if (!target) return images;
  const exact = images.filter((img) => normalizeColor(img.color) === target);
  if (exact.length > 0) return exact;
  const baseTarget = baseColorName(color);
  if (baseTarget) {
    const byBase = images.filter((img) => baseColorName(img.color) === baseTarget);
    if (byBase.length > 0) return byBase;
  }
  return images;
}
