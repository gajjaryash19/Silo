import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  ArrowUpRight,
  BarChart3,
  FileText,
  LayoutDashboard,
  LayoutGrid,
  LifeBuoy,
  LogOut,
  Menu,
  MessageSquareQuote,
  Package,
  Percent,
  RotateCcw,
  Settings,
  ShoppingBag,
  Tag,
  Tags,
  Users,
  Warehouse,
  X,
} from 'lucide-react';
import { api } from '@/services/apiClient';
import { EASE_DRAWER, EASE_OUT, SPRING_PAGE } from '@/utils/animations';
import { useAuth } from '@/contexts/AuthContext';
import { useLenisContext } from '@/contexts/SmoothScrollContext';
import { useTransitionNavigate } from '@/contexts/RouteTransitionContext';
import { useToast } from '@/contexts/ToastContext';
import { BrandMark } from '@/components/ui/BrandMark';

const NAV_ITEMS = [
  { to: '/admin', label: 'Overview', icon: LayoutDashboard, end: true, permission: 'dashboard.view' },
  { to: '/admin/products', label: 'Products', icon: Package, permission: 'products.manage' },
  { to: '/admin/inventory', label: 'Inventory', icon: Warehouse, badgeKey: 'low_stock_count', permission: 'inventory.manage' },
  { to: '/admin/orders', label: 'Orders', icon: ShoppingBag, permission: 'orders.manage' },
  { to: '/admin/returns', label: 'Returns', icon: RotateCcw, badgeKey: 'pending_returns', permission: 'returns.manage' },
  { to: '/admin/promotions', label: 'Promotions', icon: Tag, permission: 'promotions.manage' },
  { to: '/admin/emi', label: 'EMI Plans', icon: Percent, permission: 'emi.manage' },
  { to: '/admin/gst', label: 'GST & Invoices', icon: FileText, permission: 'gst.manage' },
  { to: '/admin/support', label: 'Support & Warranty', icon: LifeBuoy, permission: 'support.manage' },
  { to: '/admin/reports', label: 'Reports & CSV', icon: BarChart3, permission: 'reports.export' },
  { to: '/admin/users', label: 'Users & Staff', icon: Users, permission: 'users.view' },
  { to: '/admin/brands', label: 'Brands', icon: Tags, permission: 'brands.manage' },
  { to: '/admin/categories', label: 'Categories', icon: LayoutGrid, permission: 'categories.manage' },
  { to: '/admin/reviews', label: 'Reviews', icon: MessageSquareQuote, badgeKey: 'pending_reviews', permission: 'reviews.moderate' },
  { to: '/admin/settings', label: 'Settings & RBAC', icon: Settings, permission: 'settings.manage' },
];

const FOCUSABLE_SELECTOR = [
  'a[href]',
  'button:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
].join(', ');

function buildBreadcrumbs(pathname) {
  const rest = pathname.replace(/^\/admin\/?/, '');
  if (!rest) return [{ label: 'Overview' }];
  const parts = rest.split('/').filter(Boolean);
  if (parts[0] === 'products') {
    if (parts[1] === 'new') return [{ label: 'Products', to: '/admin/products' }, { label: 'New product' }];
    if (parts[2] === 'edit') return [{ label: 'Products', to: '/admin/products' }, { label: `Edit #${parts[1]}` }];
    return [{ label: 'Products' }];
  }
  if (parts[0] === 'orders') {
    if (parts[1]) return [{ label: 'Orders', to: '/admin/orders' }, { label: `Order #${parts[1]}` }];
    return [{ label: 'Orders' }];
  }
  if (parts[0] === 'users') {
    if (parts[1]) return [{ label: 'Users', to: '/admin/users' }, { label: `User #${parts[1]}` }];
    return [{ label: 'Users' }];
  }
  const map = {
    inventory: 'Inventory',
    returns: 'Returns',
    promotions: 'Promotions',
    emi: 'EMI Plans',
    gst: 'GST & Invoices',
    support: 'Support & Warranty',
    reports: 'Reports & CSV',
    brands: 'Brands',
    categories: 'Categories',
    reviews: 'Reviews',
    settings: 'Settings & RBAC',
  };
  return [{ label: map[parts[0]] || parts[0] }];
}

export function AdminLayout() {
  const { user, roleName, hasPermission, logout } = useAuth();
  const { lockScroll } = useLenisContext();
  const { showToast } = useToast();
  const navigate = useTransitionNavigate();
  const location = useLocation();
  const reduceMotion = useReducedMotion();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [badges, setBadges] = useState({ pending_returns: 0, pending_reviews: 0, low_stock_count: 0 });
  const drawerRef = useRef(null);
  const triggerRef = useRef(null);

  const visibleNavItems = useMemo(
    () => NAV_ITEMS.filter((item) => !item.permission || hasPermission(item.permission)),
    [hasPermission]
  );

  useEffect(() => {
    if (!hasPermission('dashboard.view')) return undefined;
    let active = true;
    api
      .get('/api/admin/dashboard.php')
      .then((res) => {
        if (!active || !res?.stats) return;
        setBadges({
          pending_returns: Number(res.stats.pending_returns) || 0,
          pending_reviews: Number(res.stats.pending_reviews) || 0,
          low_stock_count: Number(res.stats.low_stock_count) || 0,
        });
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [location.pathname, hasPermission]);

  useEffect(() => {
    setSidebarOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!sidebarOpen) return undefined;
    triggerRef.current = document.activeElement;
    const release = lockScroll();
    const raf = requestAnimationFrame(() => {
      const first = drawerRef.current?.querySelector(FOCUSABLE_SELECTOR);
      first?.focus();
    });
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        setSidebarOpen(false);
        return;
      }
      if (e.key !== 'Tab' || !drawerRef.current) return;
      const focusables = Array.from(drawerRef.current.querySelectorAll(FOCUSABLE_SELECTOR)).filter(
        (el) => el.offsetParent !== null
      );
      if (focusables.length === 0) return;
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (e.shiftKey) {
        if (document.activeElement === first || !drawerRef.current.contains(document.activeElement)) {
          e.preventDefault();
          last.focus();
        }
      } else if (document.activeElement === last || !drawerRef.current.contains(document.activeElement)) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => {
      cancelAnimationFrame(raf);
      document.removeEventListener('keydown', onKeyDown);
      release();
      const prev = triggerRef.current;
      if (prev && typeof prev.focus === 'function' && document.body.contains(prev)) prev.focus();
    };
  }, [sidebarOpen, lockScroll]);

  const crumbs = useMemo(() => buildBreadcrumbs(location.pathname), [location.pathname]);

  const handleLogout = async () => {
    await logout();
    showToast('Signed out', 'info');
    navigate('/');
  };

  const renderNav = (onClick) => (
    <nav className="flex-1 space-y-0.5 px-3 py-4" aria-label="Admin sections">
      {visibleNavItems.map(({ to, label, icon: Icon, end, badgeKey }) => {
        const count = badgeKey ? badges[badgeKey] : 0;
        return (
          <NavLink
            key={to}
            to={to}
            end={end}
            onClick={onClick}
            className={({ isActive }) =>
              `flex min-h-11 items-center justify-between gap-2 rounded-control px-3 text-[14px] font-medium transition-colors ${
                isActive
                  ? 'bg-brand-soft text-brand'
                  : 'text-ink-muted hover:bg-surface-sunk hover:text-ink'
              }`
            }
          >
            <span className="flex items-center gap-3">
              <Icon className="h-4.5 w-4.5" strokeWidth={1.75} />
              {label}
            </span>
            {count > 0 && (
              <span className="tabular-nums rounded-full bg-warn-soft px-2 py-0.5 text-[11px] font-semibold text-warn">
                {count}
              </span>
            )}
          </NavLink>
        );
      })}
    </nav>
  );

  return (
    <div className="flex min-h-screen bg-canvas text-ink">
      <aside className="hidden w-60 shrink-0 flex-col border-r border-line bg-surface lg:flex">
        <div className="flex h-16 items-center gap-2.5 border-b border-line px-5">
          <Link to="/admin" className="brand-mark-trigger flex min-h-11 items-center gap-2.5 text-ink">
            <BrandMark className="h-5 w-5" />
            <span className="text-[15px] font-semibold tracking-[-0.02em]">Admin</span>
          </Link>
        </div>
        {renderNav()}
        <div className="space-y-0.5 border-t border-line p-3">
          <Link
            to="/"
            className="flex min-h-11 items-center justify-between rounded-control px-3 text-[14px] font-medium text-ink-muted hover:bg-surface-sunk hover:text-ink"
          >
            <span>View storefront</span>
            <ArrowUpRight className="h-4 w-4" />
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className="flex min-h-11 w-full items-center gap-3 rounded-control px-3 text-[14px] font-medium text-danger hover:bg-danger-soft"
          >
            <LogOut className="h-4.5 w-4.5" />
            Sign out
          </button>
        </div>
      </aside>

      <AnimatePresence>
        {sidebarOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0, transition: { duration: 0.16, ease: EASE_OUT } }}
              transition={{ duration: 0.2, ease: EASE_OUT }}
              onClick={() => setSidebarOpen(false)}
              className="fixed inset-0 z-40 bg-obsidian/45 lg:hidden"
            />
            <motion.aside
              ref={drawerRef}
              role="dialog"
              aria-modal="true"
              aria-label="Admin navigation"
              data-lenis-prevent
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%', transition: { duration: 0.2, ease: EASE_OUT } }}
              transition={{ duration: 0.26, ease: EASE_DRAWER }}
              className="fixed inset-y-0 left-0 z-50 flex w-65 flex-col bg-surface shadow-(--shadow-float) lg:hidden"
            >
              <div className="flex h-16 items-center justify-between border-b border-line px-5">
                <div className="flex items-center gap-2 text-ink">
                  <BrandMark className="h-5 w-5" />
                  <span className="text-[15px] font-semibold">Admin</span>
                </div>
                <button
                  type="button"
                  onClick={() => setSidebarOpen(false)}
                  aria-label="Close admin menu"
                  className="btn-press -mr-2 flex h-11 w-11 items-center justify-center rounded-full text-ink-muted hover:bg-surface-sunk hover:text-ink"
                >
                  <X className="h-4.5 w-4.5" />
                </button>
              </div>
              {renderNav(() => setSidebarOpen(false))}
              <div className="space-y-0.5 border-t border-line p-3">
                <Link
                  to="/"
                  onClick={() => setSidebarOpen(false)}
                  className="flex min-h-11 items-center justify-between rounded-control px-3 text-[14px] font-medium text-ink-muted hover:bg-surface-sunk"
                >
                  <span>View storefront</span>
                  <ArrowUpRight className="h-4 w-4" />
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="flex min-h-11 w-full items-center gap-3 rounded-control px-3 text-[14px] font-medium text-danger hover:bg-danger-soft"
                >
                  <LogOut className="h-4.5 w-4.5" />
                  Sign out
                </button>
              </div>
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="glass-chrome sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-line px-4 sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-2">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open admin menu"
              className="btn-press flex h-11 w-11 shrink-0 items-center justify-center rounded-control text-ink hover:bg-surface-sunk lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            <nav aria-label="Breadcrumb" className="flex min-w-0 items-center gap-2 text-[14px] text-ink-muted">
              <Link to="/admin" className="hidden font-medium hover:text-ink sm:inline">
                Admin
              </Link>
              {crumbs.map((c, idx) => (
                <span key={`${c.label}-${idx}`} className="flex min-w-0 items-center gap-2">
                  <span className="hidden sm:inline">/</span>
                  {c.to && idx < crumbs.length - 1 ? (
                    <Link to={c.to} className="truncate font-medium hover:text-ink">
                      {c.label}
                    </Link>
                  ) : (
                    <span className="truncate font-semibold text-ink">{c.label}</span>
                  )}
                </span>
              ))}
            </nav>
          </div>

          <div className="flex shrink-0 items-center gap-3">
            <span className="hidden rounded-full bg-surface-sunk px-2.5 py-1 text-[12px] font-medium text-ink-muted md:inline-flex">
              {roleName}
            </span>
            <Link
              to="/"
              className="hidden min-h-11 items-center gap-1 rounded-control px-3 text-[13px] font-medium text-ink-muted hover:bg-surface-sunk hover:text-ink sm:inline-flex"
            >
              Storefront <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
            <div
              title={user?.full_name || 'Admin'}
              className="flex h-9 w-9 items-center justify-center rounded-full bg-obsidian text-[13px] font-semibold text-white"
            >
              {(user?.full_name || 'A').slice(0, 1).toUpperCase()}
            </div>
          </div>
        </header>

        <main data-route-scene className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 lg:px-8">
          <motion.div
            key={location.pathname}
            initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 12, scale: 0.996 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={reduceMotion ? { duration: 0.14 } : SPRING_PAGE}
          >
            <Outlet />
          </motion.div>
        </main>
      </div>
    </div>
  );
}
