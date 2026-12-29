import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  ArrowUpRight,
  BarChart3,
  ChevronRight,
  FileText,
  LayoutDashboard,
  LayoutGrid,
  LifeBuoy,
  LogOut,
  Menu,
  MessageSquareQuote,
  Package,
  Percent,
  Plus,
  RefreshCw,
  RotateCcw,
  Settings,
  ShieldAlert,
  ShoppingBag,
  Tag,
  Tags,
  Users,
  Warehouse,
  X,
} from 'lucide-react';
import { api } from '@/services/apiClient';
import {
  EASE_DRAWER,
  EASE_OUT,
  SPRING_GLASS_BOUNCE,
  SPRING_GLASS_CARD,
} from '@/utils/animations';
import { useAuth } from '@/contexts/AuthContext';
import { useLenisContext } from '@/contexts/SmoothScrollContext';
import { useTransitionNavigate } from '@/contexts/RouteTransitionContext';
import { useToast } from '@/contexts/ToastContext';
import { BrandMark } from '@/components/ui/BrandMark';
import {
  AdminWorkspaceContext,
  buildAdminUrl,
  getParentNavSection,
  parseAdminLocation,
} from '@/features/admin/AdminWorkspaceContext';

// Calm-sharp settle spring shared across admin console chrome and module transitions
const SPRING_CONSOLE = { type: 'spring', stiffness: 320, damping: 32, mass: 0.85 };

// All modular admin features live in separate files and are imported into this single page.
const AdminDashboardPage = lazy(() =>
  import('@/features/admin/AdminDashboardPage').then((m) => ({ default: m.AdminDashboardPage }))
);
const AdminProductsPage = lazy(() =>
  import('@/features/admin/AdminProductsPage').then((m) => ({ default: m.AdminProductsPage }))
);
const AdminProductFormPage = lazy(() =>
  import('@/features/admin/AdminProductEditorPage').then((m) => ({ default: m.AdminProductFormPage }))
);
const AdminInventoryPage = lazy(() =>
  import('@/features/admin/AdminInventoryPage').then((m) => ({ default: m.AdminInventoryPage }))
);
const AdminOrdersPage = lazy(() =>
  import('@/features/admin/AdminOrdersPage').then((m) => ({ default: m.AdminOrdersPage }))
);
const AdminOrderDetailPage = lazy(() =>
  import('@/features/admin/AdminOrderDetailPage').then((m) => ({ default: m.AdminOrderDetailPage }))
);
const AdminReturnsPage = lazy(() =>
  import('@/features/admin/AdminReturnsPage').then((m) => ({ default: m.AdminReturnsPage }))
);
const AdminUsersPage = lazy(() =>
  import('@/features/admin/AdminUsersPage').then((m) => ({ default: m.AdminUsersPage }))
);
const AdminUserDetailPage = lazy(() =>
  import('@/features/admin/AdminUserDetailPage').then((m) => ({ default: m.AdminUserDetailPage }))
);
const AdminBrandsPage = lazy(() =>
  import('@/features/admin/AdminBrandsPage').then((m) => ({ default: m.AdminBrandsPage }))
);
const AdminCategoriesPage = lazy(() =>
  import('@/features/admin/AdminCategoriesPage').then((m) => ({ default: m.AdminCategoriesPage }))
);
const AdminReviewsPage = lazy(() =>
  import('@/features/admin/AdminReviewsPage').then((m) => ({ default: m.AdminReviewsPage }))
);
const AdminPromotionsPage = lazy(() =>
  import('@/features/admin/AdminPromotionsPage').then((m) => ({ default: m.AdminPromotionsPage }))
);
const AdminEmiPage = lazy(() =>
  import('@/features/admin/AdminEmiPlansPage').then((m) => ({ default: m.AdminEmiPage }))
);
const AdminGstInvoicesPage = lazy(() =>
  import('@/features/admin/AdminGstInvoicesPage').then((m) => ({ default: m.AdminGstInvoicesPage }))
);
const AdminSupportPage = lazy(() =>
  import('@/features/admin/AdminSupportWarrantyPage').then((m) => ({ default: m.AdminSupportPage }))
);
const AdminReportsPage = lazy(() =>
  import('@/features/admin/AdminReportsPage').then((m) => ({ default: m.AdminReportsPage }))
);
const AdminSettingsPage = lazy(() =>
  import('@/features/admin/AdminSettingsPage').then((m) => ({ default: m.AdminSettingsPage }))
);

const NAV_GROUPS = [
  {
    label: 'Operations',
    items: [
      { id: 'overview', label: 'Overview', icon: LayoutDashboard, permission: 'dashboard.view' },
      { id: 'orders', label: 'Orders', icon: ShoppingBag, permission: 'orders.manage' },
      { id: 'returns', label: 'Returns', icon: RotateCcw, badgeKey: 'pending_returns', permission: 'returns.manage' },
    ],
  },
  {
    label: 'Catalog',
    items: [
      { id: 'products', label: 'Products', icon: Package, permission: 'products.manage' },
      { id: 'inventory', label: 'Inventory', icon: Warehouse, badgeKey: 'low_stock_count', permission: 'inventory.manage' },
      { id: 'brands', label: 'Brands', icon: Tags, permission: 'brands.manage' },
      { id: 'categories', label: 'Categories', icon: LayoutGrid, permission: 'categories.manage' },
    ],
  },
  {
    label: 'Finance & Growth',
    items: [
      { id: 'promotions', label: 'Promotions', icon: Tag, permission: 'promotions.manage' },
      { id: 'emi', label: 'EMI Plans', icon: Percent, permission: 'emi.manage' },
      { id: 'gst', label: 'GST & Invoices', icon: FileText, permission: 'gst.manage' },
      { id: 'reports', label: 'Reports & CSV', icon: BarChart3, permission: 'reports.export' },
    ],
  },
  {
    label: 'Customers',
    items: [
      { id: 'users', label: 'Users & Staff', icon: Users, permission: 'users.view' },
      { id: 'reviews', label: 'Reviews', icon: MessageSquareQuote, badgeKey: 'pending_reviews', permission: 'reviews.moderate' },
      { id: 'support', label: 'Support', icon: LifeBuoy, permission: 'support.manage' },
    ],
  },
  {
    label: 'System',
    items: [
      { id: 'settings', label: 'Settings & RBAC', icon: Settings, permission: 'settings.manage' },
    ],
  },
];

const ALL_NAV_ITEMS = NAV_GROUPS.flatMap((g) => g.items);

const VIEW_PERMISSIONS = {
  overview: 'dashboard.view',
  products: 'products.manage',
  'product-new': 'products.manage',
  'product-edit': 'products.manage',
  inventory: 'inventory.manage',
  orders: 'orders.manage',
  'order-detail': 'orders.manage',
  returns: 'returns.manage',
  users: 'users.view',
  'user-detail': 'users.view',
  brands: 'brands.manage',
  categories: 'categories.manage',
  reviews: 'reviews.moderate',
  promotions: 'promotions.manage',
  emi: 'emi.manage',
  gst: 'gst.manage',
  support: 'support.manage',
  reports: 'reports.export',
  settings: 'settings.manage',
};

const FOCUSABLE_SELECTOR = [
  'a[href]',
  'button:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
].join(', ');

function WorkspaceSkeleton() {
  return (
    <div className="space-y-5" aria-busy="true" aria-label="Loading module">
      <div className="space-y-2">
        <div className="h-7 w-44 animate-pulse rounded-xl bg-black/[0.06]" />
        <div className="h-4 w-72 animate-pulse rounded-lg bg-black/[0.04]" />
      </div>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="h-44 animate-pulse rounded-[24px] bg-black/[0.05] lg:col-span-6" />
        <div className="h-44 animate-pulse rounded-[24px] bg-black/[0.04] lg:col-span-3" />
        <div className="h-44 animate-pulse rounded-[24px] bg-black/[0.04] lg:col-span-3" />
      </div>
      <div className="h-72 animate-pulse rounded-[24px] bg-black/[0.04]" />
    </div>
  );
}

function buildCrumbs(section, params) {
  if (section === 'product-new') {
    return [
      { label: 'Products', section: 'products' },
      { label: 'New product' },
    ];
  }
  if (section === 'product-edit') {
    return [
      { label: 'Products', section: 'products' },
      { label: `Edit #${params.id || ''}` },
    ];
  }
  if (section === 'order-detail') {
    return [
      { label: 'Orders', section: 'orders' },
      { label: `Order #${params.id || ''}` },
    ];
  }
  if (section === 'user-detail') {
    return [
      { label: 'Users & Staff', section: 'users' },
      { label: `Account #${params.id || ''}` },
    ];
  }
  const match = ALL_NAV_ITEMS.find((i) => i.id === section);
  return [{ label: match?.label || 'Overview' }];
}

export function AdminConsolePage() {
  const { user, roleName, hasPermission, logout } = useAuth();
  const { lockScroll } = useLenisContext();
  const { showToast } = useToast();
  const navigate = useTransitionNavigate();
  const location = useLocation();
  const reduceMotion = useReducedMotion();

  const initialParsed = useMemo(
    () => parseAdminLocation(location.pathname, location.search),
    // Initialize once from current URL; internal switches stay inside this single page.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  const visibleGroups = useMemo(
    () =>
      NAV_GROUPS.map((group) => ({
        ...group,
        items: group.items.filter((item) => !item.permission || hasPermission(item.permission)),
      })).filter((g) => g.items.length > 0),
    [hasPermission]
  );

  const visibleFlat = useMemo(() => visibleGroups.flatMap((g) => g.items), [visibleGroups]);

  const fallbackSection = useMemo(() => {
    if (hasPermission('dashboard.view')) return 'overview';
    return visibleFlat[0]?.id || 'overview';
  }, [hasPermission, visibleFlat]);

  const [view, setView] = useState(() => {
    const reqPerm = VIEW_PERMISSIONS[initialParsed.section];
    if (!reqPerm || hasPermission(reqPerm)) return initialParsed;
    return { section: fallbackSection, params: {} };
  });
  const [refreshTick, setRefreshTick] = useState(0);
  const [refreshing, setRefreshing] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [badges, setBadges] = useState({
    pending_returns: 0,
    pending_reviews: 0,
    low_stock_count: 0,
  });

  const drawerRef = useRef(null);
  const triggerRef = useRef(null);
  const mainScrollRef = useRef(null);

  const fetchBadges = useCallback(async () => {
    if (!hasPermission('dashboard.view')) return;
    try {
      const res = await api.get('/api/admin/dashboard.php');
      if (res?.stats) {
        setBadges({
          pending_returns: Number(res.stats.pending_returns) || 0,
          pending_reviews: Number(res.stats.pending_reviews) || 0,
          low_stock_count: Number(res.stats.low_stock_count) || 0,
        });
      }
    } catch {
      // Quietly keep previous counts on background refresh failure.
    }
  }, [hasPermission]);

  useEffect(() => {
    fetchBadges();
  }, [fetchBadges, refreshTick]);

  // Keep view synced if user uses browser Back/Forward across history entries
  useEffect(() => {
    const onPopState = () => {
      if (!window.location.pathname.startsWith('/admin')) return;
      setView(parseAdminLocation(window.location.pathname, window.location.search));
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  // Mobile drawer scroll lock + focus trap
  useEffect(() => {
    if (!sidebarOpen) return undefined;
    triggerRef.current = document.activeElement;
    const release = lockScroll();
    const raf = requestAnimationFrame(() => {
      drawerRef.current?.querySelector(FOCUSABLE_SELECTOR)?.focus();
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

  const openSection = useCallback((section, params = {}) => {
    setView({ section, params });
    setSidebarOpen(false);
    const nextUrl = buildAdminUrl(section, params);
    if (window.location.pathname + window.location.search !== nextUrl) {
      window.history.replaceState(window.history.state, '', nextUrl);
    }
    if (mainScrollRef.current) {
      mainScrollRef.current.scrollTo({ top: 0, behavior: 'auto' });
    } else {
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
  }, []);

  const openOrder = useCallback((id) => openSection('order-detail', { id: String(id) }), [openSection]);
  const openUser = useCallback((id) => openSection('user-detail', { id: String(id) }), [openSection]);
  const openProductEditor = useCallback(
    (id = null) => (id ? openSection('product-edit', { id: String(id) }) : openSection('product-new')),
    [openSection]
  );
  const openInventory = useCallback(
    (filter = 'all') => openSection('inventory', filter && filter !== 'all' ? { filter } : {}),
    [openSection]
  );

  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    setRefreshTick((n) => n + 1);
    await fetchBadges();
    window.setTimeout(() => setRefreshing(false), 480);
  }, [fetchBadges]);

  const handleLogout = async () => {
    await logout();
    showToast('Signed out', 'info');
    navigate('/');
  };

  const contextValue = useMemo(
    () => ({
      activeSection: view.section,
      activeNavId: getParentNavSection(view.section),
      viewParams: view.params,
      refreshTick,
      openSection,
      openOrder,
      openUser,
      openProductEditor,
      openInventory,
      refreshBadges: fetchBadges,
    }),
    [view, refreshTick, openSection, openOrder, openUser, openProductEditor, openInventory, fetchBadges]
  );

  const activeNavId = getParentNavSection(view.section);
  const activeNavMeta = useMemo(
    () => ALL_NAV_ITEMS.find((i) => i.id === activeNavId) || ALL_NAV_ITEMS[0],
    [activeNavId]
  );
  const ActiveNavIcon = activeNavMeta?.icon || LayoutDashboard;
  const crumbs = useMemo(() => buildCrumbs(view.section, view.params), [view]);

  const requiredPerm = VIEW_PERMISSIONS[view.section];
  const denied = requiredPerm && !hasPermission(requiredPerm);

  const renderActiveModule = () => {
    if (denied) {
      return (
        <div className="mx-auto max-w-lg rounded-[26px] border border-black/[0.06] bg-surface p-10 text-center shadow-[0_18px_45px_-30px_rgba(0,0,0,0.14)]">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-warn-soft text-warn">
            <ShieldAlert className="h-6 w-6" aria-hidden="true" />
          </div>
          <h2 className="mt-4 font-display text-[22px] font-semibold tracking-[-0.025em] text-ink">
            Access restricted
          </h2>
          <p className="mt-2 text-[14px] text-ink-muted">
            Your current role (<strong className="text-ink">{roleName}</strong>) cannot open this module.
          </p>
          <button
            type="button"
            onClick={() => openSection(fallbackSection)}
            className="btn-press mt-6 inline-flex min-h-11 items-center rounded-full bg-black px-5 text-[14px] font-semibold text-white hover:bg-ink-hover"
          >
            Back to overview
          </button>
        </div>
      );
    }

    const rKey = `${view.section}-${view.params.id || ''}-${view.params.filter || ''}-${refreshTick}`;

    switch (view.section) {
      case 'overview':
        return <AdminDashboardPage key={rKey} />;
      case 'products':
        return <AdminProductsPage key={rKey} />;
      case 'product-new':
        return <AdminProductFormPage key={rKey} productId={null} />;
      case 'product-edit':
        return <AdminProductFormPage key={rKey} productId={view.params.id} />;
      case 'inventory':
        return <AdminInventoryPage key={rKey} initialFilterProp={view.params.filter || 'all'} />;
      case 'orders':
        return <AdminOrdersPage key={rKey} />;
      case 'order-detail':
        return <AdminOrderDetailPage key={rKey} orderIdProp={view.params.id} />;
      case 'returns':
        return <AdminReturnsPage key={rKey} />;
      case 'users':
        return <AdminUsersPage key={rKey} />;
      case 'user-detail':
        return <AdminUserDetailPage key={rKey} userIdProp={view.params.id} />;
      case 'brands':
        return <AdminBrandsPage key={rKey} />;
      case 'categories':
        return <AdminCategoriesPage key={rKey} />;
      case 'reviews':
        return <AdminReviewsPage key={rKey} />;
      case 'promotions':
        return <AdminPromotionsPage key={rKey} />;
      case 'emi':
        return <AdminEmiPage key={rKey} />;
      case 'gst':
        return <AdminGstInvoicesPage key={rKey} />;
      case 'support':
        return <AdminSupportPage key={rKey} />;
      case 'reports':
        return <AdminReportsPage key={rKey} />;
      case 'settings':
        return <AdminSettingsPage key={rKey} />;
      default:
        return <AdminDashboardPage key={rKey} />;
    }
  };

  let navItemCursor = 0;

  const renderRailContent = (isMobile = false) => (
    <div className="flex h-full flex-col border-r border-white/[0.06]">
      {/* Brand header with quiet live status */}
      <div className="flex h-16 shrink-0 items-center justify-between px-5">
        <motion.button
          type="button"
          onClick={() => openSection(fallbackSection)}
          whileTap={reduceMotion ? undefined : { scale: 0.96 }}
          className="brand-mark-trigger flex cursor-pointer items-center gap-2.5 text-left text-white"
        >
          <BrandMark className="h-5.5 w-5.5" />
          <span className="leading-tight">
            <span className="flex items-center gap-1.5 font-display text-[15px] font-semibold tracking-[-0.025em]">
              <span>Silo</span>
              <span
                aria-label="Console live"
                className="inline-block h-1.5 w-1.5 rounded-full bg-emerald-400"
              />
            </span>
            <span className="block text-[10.5px] font-medium text-white/42">
              Operations Console
            </span>
          </span>
        </motion.button>

        {isMobile && (
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close admin menu"
            className="btn-press flex h-9 w-9 items-center justify-center rounded-full text-white/70 hover:bg-white/10 hover:text-white"
          >
            <X className="h-4.5 w-4.5" />
          </button>
        )}
      </div>

      {/* Grouped nav links with staggered arrival and gliding white capsule */}
      <nav
        data-lenis-prevent
        aria-label="Admin sections"
        className="no-scrollbar flex-1 space-y-3.5 overflow-y-auto px-3 pt-2 pb-3"
      >
        {visibleGroups.map((group) => (
          <div key={group.label}>
            <p className="mb-1.5 px-3 text-[10.5px] font-medium tracking-[0.04em] text-white/36">
              {group.label}
            </p>
            <div className="space-y-0.5">
              {group.items.map(({ id, label, icon: Icon, badgeKey }) => {
                const active = activeNavId === id;
                const count = badgeKey ? badges[badgeKey] : 0;
                const itemDelay = Math.min(navItemCursor++ * 0.022, 0.28);
                return (
                  <motion.button
                    key={id}
                    type="button"
                    onClick={() => openSection(id)}
                    aria-current={active ? 'page' : undefined}
                    initial={reduceMotion || isMobile ? false : { opacity: 0, x: -8 }}
                    animate={{ opacity: 1, x: 0 }}
                    whileTap={reduceMotion ? undefined : { scale: 0.97 }}
                    transition={
                      reduceMotion
                        ? { duration: 0.12 }
                        : { ...SPRING_CONSOLE, delay: itemDelay }
                    }
                    className={`group relative flex min-h-8.5 w-full cursor-pointer items-center justify-between gap-2 rounded-full px-3 py-1.5 text-[13px] font-medium transition-colors duration-200 ${
                      active ? 'text-black' : 'text-white/68 hover:bg-white/[0.07] hover:text-white'
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId={isMobile ? 'admin-nav-pill-mob' : 'admin-nav-pill'}
                        transition={reduceMotion ? { duration: 0.14 } : SPRING_GLASS_BOUNCE}
                        aria-hidden="true"
                        className="absolute inset-0 rounded-full bg-white shadow-[0_6px_18px_-8px_rgba(255,255,255,0.45)]"
                      />
                    )}
                    <span className="relative z-10 flex min-w-0 items-center gap-2.5">
                      <Icon
                        className={`h-3.5 w-3.5 shrink-0 transition-transform duration-200 ${
                          active ? 'scale-105' : 'group-hover:translate-x-[1px]'
                        }`}
                        strokeWidth={1.85}
                        aria-hidden="true"
                      />
                      <span className="truncate">{label}</span>
                    </span>
                    <AnimatePresence mode="wait">
                      {count > 0 && (
                        <motion.span
                          key={`${id}-${count}`}
                          initial={reduceMotion ? false : { scale: 0.72, opacity: 0 }}
                          animate={{ scale: 1, opacity: 1 }}
                          exit={{ scale: 0.75, opacity: 0 }}
                          transition={SPRING_GLASS_BOUNCE}
                          className={`relative z-10 tabular-nums rounded-full px-1.5 py-0.5 text-[10px] font-semibold leading-none ${
                            active
                              ? 'bg-black text-white'
                              : 'bg-amber-400/20 text-amber-300'
                          }`}
                        >
                          {count}
                        </motion.span>
                      )}
                    </AnimatePresence>
                  </motion.button>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* Bottom identity + actions */}
      <div className="shrink-0 border-t border-white/[0.08] p-3">
        <div className="mb-2 flex items-center gap-2.5 rounded-2xl bg-white/[0.05] px-3 py-2.5">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white text-[12px] font-semibold text-black">
            {(user?.full_name || 'A').slice(0, 1).toUpperCase()}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-[12.5px] font-medium leading-tight text-white">
              {user?.full_name || 'Admin'}
            </p>
            <p className="truncate text-[10.5px] leading-tight text-white/46">{roleName}</p>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          <Link
            to="/"
            onClick={() => setSidebarOpen(false)}
            className="flex min-h-8.5 items-center justify-center gap-1 rounded-full border border-white/12 bg-white/[0.04] px-2.5 text-[11.5px] font-medium text-white/82 transition-colors hover:bg-white/[0.11] hover:text-white"
          >
            <span>Store</span>
            <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className="flex min-h-8.5 cursor-pointer items-center justify-center gap-1 rounded-full border border-white/12 bg-white/[0.04] px-2.5 text-[11.5px] font-medium text-rose-300 transition-colors hover:bg-rose-500/20 hover:text-rose-200"
          >
            <LogOut className="h-3 w-3" aria-hidden="true" />
            <span>Sign out</span>
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <AdminWorkspaceContext.Provider value={contextValue}>
      <div className="admin-workspace flex h-svh overflow-hidden bg-canvas text-ink">
        {/* Desktop — Full-Height Docked Pure Black Sidebar */}
        <aside
          data-header-dark
          className="hidden h-full w-[252px] shrink-0 bg-black text-white lg:flex lg:flex-col"
        >
          {renderRailContent(false)}
        </aside>

        {/* Mobile Drawer */}
        <AnimatePresence>
          {sidebarOpen && (
            <>
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0, transition: { duration: 0.16, ease: EASE_OUT } }}
                transition={{ duration: 0.2, ease: EASE_OUT }}
                onClick={() => setSidebarOpen(false)}
                className="fixed inset-0 z-40 bg-black/55 backdrop-blur-[2px] lg:hidden"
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
                className="fixed inset-y-0 left-0 z-50 flex w-[260px] flex-col bg-black text-white shadow-[0_28px_72px_-24px_rgba(0,0,0,0.65)] lg:hidden"
              >
                {renderRailContent(true)}
              </motion.aside>
            </>
          )}
        </AnimatePresence>

        {/* Main Single-Page Stage */}
        <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
          {/* Minimal Floating Chrome — Zero Search Bar */}
          <header className="flex h-16 shrink-0 items-center justify-between gap-3 border-b border-black/[0.05] bg-canvas/85 px-4 backdrop-blur-md sm:px-6 lg:px-8">
            <div className="flex min-w-0 items-center gap-2.5">
              <motion.button
                type="button"
                onClick={() => setSidebarOpen(true)}
                aria-label="Open admin menu"
                whileTap={reduceMotion ? undefined : { scale: 0.92 }}
                className="liquid-pill flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-ink lg:hidden"
              >
                <Menu className="h-4.5 w-4.5" aria-hidden="true" />
              </motion.button>

              <nav aria-label="Breadcrumb" className="liquid-pill flex min-w-0 items-center gap-2 rounded-full px-3.5 py-2 text-[13px]">
                <AnimatePresence mode="wait" initial={false}>
                  <motion.span
                    key={activeNavId}
                    initial={reduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.72, rotate: -10 }}
                    animate={{ opacity: 1, scale: 1, rotate: 0 }}
                    exit={reduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.72, transition: { duration: 0.1 } }}
                    transition={SPRING_GLASS_BOUNCE}
                    className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-black text-white"
                  >
                    <ActiveNavIcon className="h-3 w-3" strokeWidth={2} aria-hidden="true" />
                  </motion.span>
                </AnimatePresence>

                <button
                  type="button"
                  onClick={() => openSection(fallbackSection)}
                  className="hidden cursor-pointer font-medium text-ink-muted transition-colors hover:text-ink sm:inline"
                >
                  Admin
                </button>
                <AnimatePresence mode="wait" initial={false}>
                  <motion.span
                    key={`${view.section}-${view.params.id || ''}`}
                    initial={reduceMotion ? { opacity: 0 } : { opacity: 0, x: 6 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={reduceMotion ? { opacity: 0 } : { opacity: 0, x: -4, transition: { duration: 0.1 } }}
                    transition={SPRING_CONSOLE}
                    className="flex min-w-0 items-center gap-1.5"
                  >
                    {crumbs.map((c, idx) => (
                      <span key={`${c.label}-${idx}`} className="flex min-w-0 items-center gap-1.5">
                        <ChevronRight
                          className={`h-3.5 w-3.5 shrink-0 text-ink-subtle ${idx > 0 ? 'inline' : 'hidden sm:inline'}`}
                          aria-hidden="true"
                        />
                        {c.section && idx < crumbs.length - 1 ? (
                          <button
                            type="button"
                            onClick={() => openSection(c.section)}
                            className="cursor-pointer truncate font-medium text-ink-muted hover:text-ink"
                          >
                            {c.label}
                          </button>
                        ) : (
                          <span className="truncate font-semibold text-ink">{c.label}</span>
                        )}
                      </span>
                    ))}
                  </motion.span>
                </AnimatePresence>
              </nav>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              <AnimatePresence initial={false}>
                {hasPermission('products.manage') &&
                  !['products', 'product-new', 'product-edit'].includes(view.section) && (
                    <motion.button
                      key="admin-hdr-add"
                      type="button"
                      onClick={() => openProductEditor(null)}
                      initial={reduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.9, x: 8 }}
                      animate={{ opacity: 1, scale: 1, x: 0 }}
                      exit={reduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.9, x: 6, transition: { duration: 0.12 } }}
                      whileHover={reduceMotion ? undefined : { y: -1, scale: 1.02 }}
                      whileTap={reduceMotion ? undefined : { scale: 0.94 }}
                      transition={SPRING_GLASS_BOUNCE}
                      className="hidden min-h-10 cursor-pointer items-center gap-1.5 rounded-full bg-brand px-4 text-[13px] font-semibold text-white transition-colors hover:bg-brand-hover md:inline-flex"
                    >
                      <Plus className="h-3.5 w-3.5" strokeWidth={2.2} aria-hidden="true" />
                      <span>Add product</span>
                    </motion.button>
                  )}
              </AnimatePresence>

              <motion.button
                type="button"
                onClick={handleRefresh}
                whileHover={reduceMotion ? undefined : { scale: 1.05 }}
                whileTap={reduceMotion ? undefined : { scale: 0.9 }}
                transition={SPRING_GLASS_BOUNCE}
                aria-label="Refresh current module"
                title="Refresh data"
                className="liquid-pill flex h-10 w-10 cursor-pointer items-center justify-center rounded-full text-ink-muted transition-colors hover:text-ink"
              >
                <motion.span
                  animate={{ rotate: refreshing ? 360 : 0 }}
                  transition={refreshing ? { duration: 0.65, ease: EASE_OUT } : { duration: 0 }}
                  className="inline-flex"
                >
                  <RefreshCw className="h-4 w-4" aria-hidden="true" />
                </motion.span>
              </motion.button>
            </div>
          </header>

          {/* Scrollable Module Canvas */}
          <main
            ref={mainScrollRef}
            data-lenis-prevent
            className="flex-1 overflow-y-auto px-4 pt-5 pb-10 sm:px-6 lg:px-8"
          >
            <div className="mx-auto w-full max-w-[1260px]">
              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={`${view.section}-${view.params.id || ''}`}
                  initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 14, scale: 0.994 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -8, transition: { duration: 0.12, ease: EASE_OUT } }}
                  transition={reduceMotion ? { duration: 0.14 } : SPRING_GLASS_CARD}
                >
                  <Suspense fallback={<WorkspaceSkeleton />}>
                    {renderActiveModule()}
                  </Suspense>
                </motion.div>
              </AnimatePresence>
            </div>
          </main>
        </div>
      </div>
    </AdminWorkspaceContext.Provider>
  );
}
