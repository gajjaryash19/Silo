import { createContext, useContext } from 'react';

export const AdminWorkspaceContext = createContext(null);

export const ADMIN_SECTION_KEYS = new Set([
  'overview',
  'products',
  'inventory',
  'orders',
  'returns',
  'promotions',
  'emi',
  'gst',
  'support',
  'reports',
  'users',
  'brands',
  'categories',
  'reviews',
  'settings',
]);

export function parseAdminLocation(pathname = '/admin', search = '') {
  const rest = pathname.replace(/^\/admin\/?/, '');
  const parts = rest.split('/').filter(Boolean);
  const sp = new URLSearchParams(search || '');

  if (parts.length === 0) {
    return { section: 'overview', params: {} };
  }
  if (parts[0] === 'products') {
    if (parts[1] === 'new') return { section: 'product-new', params: {} };
    if (parts[1] && parts[2] === 'edit') return { section: 'product-edit', params: { id: parts[1] } };
    return { section: 'products', params: {} };
  }
  if (parts[0] === 'orders') {
    if (parts[1]) return { section: 'order-detail', params: { id: parts[1] } };
    return { section: 'orders', params: {} };
  }
  if (parts[0] === 'users') {
    if (parts[1]) return { section: 'user-detail', params: { id: parts[1] } };
    return { section: 'users', params: {} };
  }
  if (parts[0] === 'inventory') {
    const filter = sp.get('filter');
    return { section: 'inventory', params: filter ? { filter } : {} };
  }
  if (ADMIN_SECTION_KEYS.has(parts[0])) {
    return { section: parts[0], params: {} };
  }
  return { section: 'overview', params: {} };
}

export function buildAdminUrl(section, params = {}) {
  switch (section) {
    case 'overview':
      return '/admin';
    case 'product-new':
      return '/admin/products/new';
    case 'product-edit':
      return `/admin/products/${encodeURIComponent(params.id || '')}/edit`;
    case 'order-detail':
      return `/admin/orders/${encodeURIComponent(params.id || '')}`;
    case 'user-detail':
      return `/admin/users/${encodeURIComponent(params.id || '')}`;
    case 'inventory':
      return params.filter && params.filter !== 'all'
        ? `/admin/inventory?filter=${encodeURIComponent(params.filter)}`
        : '/admin/inventory';
    default:
      return ADMIN_SECTION_KEYS.has(section) ? `/admin/${section}` : '/admin';
  }
}

export function getParentNavSection(section) {
  if (section === 'product-new' || section === 'product-edit') return 'products';
  if (section === 'order-detail') return 'orders';
  if (section === 'user-detail') return 'users';
  return section;
}

export function useAdminWorkspace() {
  return useContext(AdminWorkspaceContext);
}
