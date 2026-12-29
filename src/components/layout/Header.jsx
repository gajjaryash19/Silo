import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  ArrowUpRight,
  Heart,
  Lock,
  LogOut,
  Package,
  RotateCcw,
  Search,
  ShieldCheck,
  ShoppingBag,
  Smartphone,
  User,
  X,
} from 'lucide-react';
import { Basket, Hub, Phone, Riffle, Terrain } from '@lucasmarkes/hairline/react';
import { api } from '../../lib/api';
import {
  EASE_DRAWER,
  EASE_OUT,
  SPRING_ICON_MORPH,
  SPRING_LIQUID,
  SPRING_LIQUID_CLOSE,
  SPRING_LIQUID_POP,
} from '../../lib/animations';
import { formatINRCompact } from '../../lib/format';
import { useAuth } from '../../context/AuthContext';
import { useLenisContext } from '../../context/LenisContext';
import { useMiniCart } from '../../context/MiniCartContext';
import { useToast } from '../../context/ToastContext';
import { BrandMark } from '../ui/BrandMark';
import { SmartProductImage } from '../ui/SmartProductImage';

const PRIMARY_NAV = [
  { to: '/', label: 'Home', desc: 'Featured showroom', match: 'home' },
  { to: '/products?category=phones', label: 'Phones', desc: 'Unlocked flagship smartphones', match: 'phones' },
  {
    to: '/products?category=watches',
    label: 'Watches & Accessories',
    desc: 'Wearables, audio, and charging',
    match: 'watches',
  },
  { to: '/products', label: 'All devices', desc: 'Full catalog with filters', match: 'all' },
  { to: '/cart', label: 'Shopping bag', desc: 'Review items and checkout', match: 'cart' },
];

const MENU_FIGURES = {
  home: { Component: Terrain, intensity: 0.65, label: 'Interactive architectural pillar field' },
  phones: { Component: Phone, intensity: 0.85, label: 'Smartphone internal architecture' },
  watches: { Component: Hub, intensity: 0.65, label: 'Connected wearables and accessories hub' },
  all: { Component: Riffle, intensity: 0.6, label: 'Interactive device catalog cards' },
  cart: { Component: Basket, intensity: 0.65, label: 'Interactive shopping basket' },
};

const FOCUSABLE_SELECTOR = [
  'a[href]',
  'button:not([disabled]):not([tabindex="-1"])',
  'input:not([disabled]):not([tabindex="-1"])',
  '[tabindex]:not([tabindex="-1"])',
].join(', ');

function measureMenuOrigin(el) {
  if (!el || typeof window === 'undefined') {
    return { x: 'calc(100% - 74px)', y: '42px', r: 1800 };
  }
  const rect = el.getBoundingClientRect();
  const cx = rect.left + rect.width / 2;
  const cy = rect.top + rect.height / 2;
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const maxDist = Math.max(
    Math.hypot(cx, cy),
    Math.hypot(vw - cx, cy),
    Math.hypot(cx, vh - cy),
    Math.hypot(vw - cx, vh - cy)
  );
  return { x: `${cx.toFixed(1)}px`, y: `${cy.toFixed(1)}px`, r: Math.ceil(maxDist) + 24 };
}

function MorphingMenuBars({ open, reduceMotion }) {
  const spring = reduceMotion ? { duration: 0.12 } : SPRING_ICON_MORPH;
  return (
    <span className="relative block h-4 w-4" aria-hidden="true">
      <motion.span
        animate={open ? { y: 0, rotate: 45, width: 15 } : { y: -2.75, rotate: 0, width: 16 }}
        transition={spring}
        style={{ top: '50%', left: '50%', x: '-50%', marginTop: '-0.75px' }}
        className="absolute block h-[1.5px] rounded-full bg-current"
      />
      <motion.span
        animate={open ? { y: 0, rotate: -45, width: 15 } : { y: 2.75, rotate: 0, width: 16 }}
        transition={spring}
        style={{ top: '50%', left: '50%', x: '-50%', marginTop: '-0.75px' }}
        className="absolute block h-[1.5px] rounded-full bg-current"
      />
    </span>
  );
}

function MorphingSearchIcon({ open, reduceMotion }) {
  const spring = reduceMotion ? { duration: 0.12 } : SPRING_ICON_MORPH;
  return (
    <span className="relative flex h-[18px] w-[18px] items-center justify-center" aria-hidden="true">
      <motion.span
        animate={
          open
            ? { opacity: 0, scale: 0.45, rotate: -75 }
            : { opacity: 1, scale: 1, rotate: 0 }
        }
        transition={spring}
        className="absolute inset-0 flex items-center justify-center"
      >
        <Search className="h-[18px] w-[18px]" strokeWidth={1.85} />
      </motion.span>
      <motion.span
        animate={
          open
            ? { opacity: 1, scale: 1, rotate: 0 }
            : { opacity: 0, scale: 0.45, rotate: 75 }
        }
        transition={spring}
        className="absolute inset-0 flex items-center justify-center"
      >
        <X className="h-[18px] w-[18px]" strokeWidth={2} />
      </motion.span>
    </span>
  );
}

export function Header() {
  const { user, isAuthenticated, isAdmin, cartCount, logout } = useAuth();
  const { openCart } = useMiniCart();
  const { lockScroll } = useLenisContext();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const reduceMotion = useReducedMotion();

  const [scrolled, setScrolled] = useState(false);
  const [leftDark, setLeftDark] = useState(false);
  const [rightDark, setRightDark] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [hoveredNav, setHoveredNav] = useState('home');
  const [menuOrigin, setMenuOrigin] = useState({ x: 'calc(100% - 74px)', y: '42px', r: 1800 });
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchInstant, setSearchInstant] = useState(false);
  const [isDesktop, setIsDesktop] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 640 : true
  );
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [searching, setSearching] = useState(false);

  const leftPillRef = useRef(null);
  const rightPillRef = useRef(null);
  const searchSlotRef = useRef(null);
  const mobileSearchPanelRef = useRef(null);
  const searchInputRef = useRef(null);
  const mobileSearchInputRef = useRef(null);
  const searchTriggerRef = useRef(null);
  const searchPrevFocusRef = useRef(null);
  const menuRef = useRef(null);
  const menuBtnRef = useRef(null);
  const menuPrevFocusRef = useRef(null);

  useEffect(() => {
    let rafId = 0;
    const isOverDark = (el, darkRects) => {
      if (!el) return false;
      const r = el.getBoundingClientRect();
      if (r.width === 0 || r.height === 0) return false;
      const cx = r.left + r.width / 2;
      const cy = r.top + r.height / 2;
      return darkRects.some(
        (dr) => cx >= dr.left && cx <= dr.right && cy >= dr.top && cy <= dr.bottom
      );
    };
    const updateContrast = () => {
      rafId = 0;
      setScrolled(window.scrollY > 8);
      const darkEls = document.querySelectorAll('[data-header-dark]');
      const darkRects = [];
      darkEls.forEach((node) => {
        const dr = node.getBoundingClientRect();
        if (dr.width > 0 && dr.height > 0 && dr.bottom > 0 && dr.top < 120) {
          darkRects.push(dr);
        }
      });
      setLeftDark(isOverDark(leftPillRef.current, darkRects));
      setRightDark(isOverDark(rightPillRef.current, darkRects));
    };
    const schedule = () => {
      if (!rafId) rafId = requestAnimationFrame(updateContrast);
    };
    updateContrast();
    // Re-check once lazy route content finishes mounting
    const settleTimer = setTimeout(updateContrast, 80);
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule, { passive: true });
    return () => {
      clearTimeout(settleTimer);
      if (rafId) cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
    };
  }, [location.pathname, location.search]);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return undefined;
    const mq = window.matchMedia('(min-width: 640px)');
    const sync = () => setIsDesktop(mq.matches);
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  const restoreSearchFocus = useCallback(() => {
    const prev = searchPrevFocusRef.current;
    searchPrevFocusRef.current = null;
    if (prev && prev !== document.body && typeof prev.focus === 'function' && document.body.contains(prev)) {
      prev.focus();
    } else {
      searchTriggerRef.current?.focus();
    }
  }, []);

  const closeSearch = useCallback(
    (restoreFocus = true) => {
      setSearchOpen(false);
      if (restoreFocus) {
        requestAnimationFrame(() => restoreSearchFocus());
      }
    },
    [restoreSearchFocus]
  );

  const toggleMenu = useCallback(() => {
    if (menuOpen) {
      setMenuOpen(false);
      return;
    }
    setSearchOpen(false);
    setMenuOrigin(measureMenuOrigin(menuBtnRef.current));
    setMenuOpen(true);
  }, [menuOpen]);

  const toggleSearch = useCallback(() => {
    if (searchOpen) {
      closeSearch(true);
      return;
    }
    setSearchInstant(false);
    setMenuOpen(false);
    setSearchOpen(true);
  }, [searchOpen, closeSearch]);

  // Close overlays on route change
  useEffect(() => {
    setMenuOpen(false);
    setSearchOpen(false);
  }, [location.pathname, location.search]);

  // Global keyboard shortcuts: Cmd/Ctrl+K or / opens search instantly (0ms per /animate gate)
  useEffect(() => {
    const onKeyDown = (e) => {
      const target = e.target;
      const isEditable =
        target.tagName === 'INPUT' ||
        target.tagName === 'TEXTAREA' ||
        target.tagName === 'SELECT' ||
        target.isContentEditable;

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchInstant(true);
        setMenuOpen(false);
        setSearchOpen(true);
        return;
      }
      if (e.key === '/' && !isEditable && !e.metaKey && !e.ctrlKey && !e.altKey) {
        e.preventDefault();
        setSearchInstant(true);
        setMenuOpen(false);
        setSearchOpen(true);
        return;
      }
      if (e.key === 'Escape' && searchOpen) {
        closeSearch(true);
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [searchOpen, closeSearch]);

  // Search focus + scroll lock + Tab trap (desktop inline capsule OR mobile full-width overlay)
  useEffect(() => {
    if (!searchOpen) return undefined;
    searchPrevFocusRef.current = document.activeElement;
    const releaseScroll = lockScroll();
    const raf = requestAnimationFrame(() => {
      if (isDesktop) {
        searchInputRef.current?.focus();
      } else {
        mobileSearchInputRef.current?.focus();
      }
    });

    const onKeyDown = (e) => {
      if (e.key !== 'Tab') return;
      const container = isDesktop ? searchSlotRef.current : mobileSearchPanelRef.current;
      if (!container) return;
      const focusables = Array.from(container.querySelectorAll(FOCUSABLE_SELECTOR)).filter(
        (el) => el.offsetParent !== null
      );
      if (focusables.length === 0) {
        e.preventDefault();
        return;
      }
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (e.shiftKey) {
        if (document.activeElement === first || !container.contains(document.activeElement)) {
          e.preventDefault();
          last.focus();
        }
      } else if (document.activeElement === last || !container.contains(document.activeElement)) {
        e.preventDefault();
        first.focus();
      }
    };

    document.addEventListener('keydown', onKeyDown);
    return () => {
      cancelAnimationFrame(raf);
      document.removeEventListener('keydown', onKeyDown);
      releaseScroll();
    };
  }, [searchOpen, lockScroll, isDesktop]);

  // Full-screen menu scroll lock + Tab trap (includes pinned persistent Menu/Close button!)
  useEffect(() => {
    if (!menuOpen) return undefined;
    menuPrevFocusRef.current = document.activeElement;
    const releaseScroll = lockScroll();

    const raf = requestAnimationFrame(() => {
      menuBtnRef.current?.focus();
    });

    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        setMenuOpen(false);
        return;
      }
      if (e.key !== 'Tab' || !menuRef.current) return;
      const inner = Array.from(menuRef.current.querySelectorAll(FOCUSABLE_SELECTOR)).filter(
        (el) => el.offsetParent !== null
      );
      const focusables = menuBtnRef.current ? [menuBtnRef.current, ...inner] : inner;
      if (focusables.length === 0) {
        e.preventDefault();
        return;
      }
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (e.shiftKey) {
        if (document.activeElement === first || !focusables.includes(document.activeElement)) {
          e.preventDefault();
          last.focus();
        }
      } else if (document.activeElement === last || !focusables.includes(document.activeElement)) {
        e.preventDefault();
        first.focus();
      }
    };

    document.addEventListener('keydown', onKeyDown);
    return () => {
      cancelAnimationFrame(raf);
      document.removeEventListener('keydown', onKeyDown);
      releaseScroll();
      const prev = menuPrevFocusRef.current;
      if (prev && typeof prev.focus === 'function' && document.body.contains(prev)) {
        prev.focus();
      }
    };
  }, [menuOpen, lockScroll]);

  // Debounced live search
  useEffect(() => {
    if (!searchOpen) return undefined;
    const trimmed = query.trim();
    if (!trimmed) {
      setResults([]);
      setSearching(false);
      return undefined;
    }
    setSearching(true);
    let cancelled = false;
    const timer = setTimeout(async () => {
      try {
        const res = await api.get(`/api/products.php?search=${encodeURIComponent(trimmed)}`);
        if (!cancelled) {
          setResults((res.products || []).slice(0, 5));
        }
      } catch {
        if (!cancelled) setResults([]);
      } finally {
        if (!cancelled) setSearching(false);
      }
    }, 180);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [query, searchOpen]);

  const handleSearchSubmit = useCallback(
    (e) => {
      e.preventDefault();
      const trimmed = query.trim();
      setSearchOpen(false);
      navigate(trimmed ? `/products?search=${encodeURIComponent(trimmed)}` : '/products');
    },
    [query, navigate]
  );

  const handleLogout = async () => {
    setMenuOpen(false);
    await logout();
    showToast('Signed out', 'info');
    navigate('/');
  };

  const params = new URLSearchParams(location.search);
  const currentCat = (params.get('category') || '').toLowerCase();
  const isNavActive = (match) => {
    if (match === 'home') return location.pathname === '/';
    if (match === 'cart') return location.pathname === '/cart';
    if (location.pathname !== '/products') return false;
    if (match === 'all') return !currentCat;
    return currentCat === match;
  };

  const activeFigure = MENU_FIGURES[hoveredNav] || MENU_FIGURES.home;
  const ActiveHairline = activeFigure.Component;

  const instantSearch = searchInstant || reduceMotion;
  const leftPillDark = leftDark && !menuOpen;
  const rightPillDark = rightDark && !menuOpen;
  const searchIconDark = rightPillDark && !searchOpen;

  const renderSearchResults = () => (
    <>
      {searching ? (
        <p className="px-3 py-4 text-[13px] text-ink-muted">Searching catalog...</p>
      ) : results.length === 0 ? (
        <p className="px-3 py-4 text-[14px] text-ink-muted">
          No matches for &ldquo;{query.trim()}&rdquo;. Press Enter to browse all devices.
        </p>
      ) : (
        <ul className="space-y-1">
          {results.map((item, idx) => (
            <motion.li
              key={item.product_id}
              initial={
                reduceMotion ? { opacity: 0 } : { opacity: 0, y: 6, filter: 'blur(3px)' }
              }
              animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
              transition={{
                duration: 0.24,
                delay: reduceMotion ? 0 : idx * 0.03,
                ease: EASE_OUT,
              }}
            >
              <Link
                to={`/products/${item.product_id}`}
                onClick={() => setSearchOpen(false)}
                className="flex min-h-[58px] items-center gap-3.5 rounded-[16px] px-2.5 py-2 transition-colors hover:bg-black/[0.05]"
              >
                <div className="relative flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-[10px] bg-surface ring-1 ring-black/[0.06]">
                  {item.image_src ? (
                    <SmartProductImage
                      src={item.image_src}
                      alt={item.product_name}
                      paddingClass="p-1"
                    />
                  ) : (
                    <Smartphone className="h-5 w-5 text-ink-muted" />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[14px] font-semibold text-ink">
                    {item.product_name}
                  </p>
                  <p className="text-[12px] text-ink-muted">{item.brand_name}</p>
                </div>
                <span className="shrink-0 text-[14px] font-semibold text-ink tabular-nums">
                  {formatINRCompact(item.starting_price)}
                </span>
              </Link>
            </motion.li>
          ))}
        </ul>
      )}

      <div className="mt-2 flex items-center justify-between border-t border-black/[0.08] px-2 pt-2">
        <button
          type="button"
          onClick={handleSearchSubmit}
          className="btn-press inline-flex min-h-[44px] items-center gap-1.5 text-[13px] font-semibold text-brand hover:underline"
        >
          View all results for &ldquo;{query.trim()}&rdquo;
          <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={() => closeSearch(true)}
          className="btn-press inline-flex min-h-[44px] items-center rounded-full px-3 text-[13px] font-medium text-ink-muted hover:bg-black/[0.05] hover:text-ink"
        >
          Close
        </button>
      </div>
    </>
  );

  return (
    <>
      {/* Zero-background progressive top-edge blur veil (activates on scroll so split seams stay razor-sharp at top) */}
      <div
        aria-hidden="true"
        className={`header-blur-veil no-print pointer-events-none fixed inset-x-0 top-0 z-40 h-[84px] ${
          scrolled ? 'opacity-100' : 'opacity-0'
        }`}
      />

      {/* Skip link */}
      <a
        href="#main-content"
        className="sr-only fixed left-4 top-3 z-[240] rounded-full bg-brand px-4 py-2.5 text-[14px] font-semibold text-white focus:not-sr-only"
      >
        Skip to main content
      </a>

      {/* Search dimming scrim (zero page blur — page stays crisp while search capsule keeps Liquid Glass frost) */}
      <AnimatePresence>
        {searchOpen && (
          <motion.div
            key="search-scrim"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, transition: { duration: 0.2, ease: EASE_OUT } }}
            transition={{ duration: instantSearch ? 0 : 0.24, ease: EASE_OUT }}
            onClick={() => closeSearch(true)}
            className="no-print fixed inset-0 z-[105] bg-black/10"
          />
        )}
      </AnimatePresence>

      {/* Fluid Full-Screen Liquid Glass Menu (iris expands directly from exact Menu button center!) */}
      <AnimatePresence>
        {menuOpen && (
          <motion.div
            key="fullscreen-menu"
            ref={menuRef}
            role="dialog"
            aria-modal="true"
            aria-label="Full screen menu"
            tabIndex={-1}
            data-lenis-prevent
            initial={
              reduceMotion
                ? { opacity: 0 }
                : { clipPath: `circle(22px at ${menuOrigin.x} ${menuOrigin.y})`, opacity: 0.9 }
            }
            animate={
              reduceMotion
                ? { opacity: 1 }
                : { clipPath: `circle(${menuOrigin.r}px at ${menuOrigin.x} ${menuOrigin.y})`, opacity: 1 }
            }
            exit={
              reduceMotion
                ? { opacity: 0, transition: { duration: 0.16, ease: EASE_OUT } }
                : {
                    clipPath: `circle(22px at ${menuOrigin.x} ${menuOrigin.y})`,
                    opacity: [1, 1, 0],
                    transition: {
                      clipPath: { duration: 0.44, ease: EASE_DRAWER },
                      opacity: { duration: 0.44, times: [0, 0.78, 1], ease: 'linear' },
                    },
                  }
            }
            transition={
              reduceMotion
                ? { duration: 0.18, ease: EASE_OUT }
                : {
                    clipPath: { duration: 0.62, ease: [0.22, 1, 0.36, 1] },
                    opacity: { duration: 0.22, ease: EASE_OUT },
                  }
            }
            className="liquid-menu-surface no-print no-scrollbar fixed inset-0 z-130 flex flex-col overflow-hidden pt-[72px] text-ink outline-none sm:pt-20"
          >
            {/* Editorial Menu Body — Fits cleanly in 100dvh with zero scroll */}
            <div className="wrap flex flex-1 flex-col justify-between py-3 sm:justify-center sm:py-6 lg:py-8">
              <div className="grid grid-cols-1 items-start gap-4 sm:gap-7 lg:grid-cols-12 lg:items-center lg:gap-12">
                {/* Col 1–7: Structured Hairline Page Directory */}
                <div className="lg:col-span-7">
                  <ul
                    className="menu-primary-list divide-y divide-black/10 border-y border-black/10"
                    onMouseLeave={() => setHoveredNav('home')}
                  >
                    {PRIMARY_NAV.map((item, idx) => {
                      const active = isNavActive(item.match);
                      const isCartRow = item.match === 'cart';
                      return (
                        <motion.li
                          key={item.to}
                          initial={
                            reduceMotion
                              ? { opacity: 0 }
                              : { opacity: 0, y: 16, filter: 'blur(4px)' }
                          }
                          animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
                          exit={
                            reduceMotion
                              ? { opacity: 0, transition: { duration: 0.1 } }
                              : { opacity: 0, y: -8, transition: { duration: 0.16, ease: EASE_OUT } }
                          }
                          transition={{
                            duration: reduceMotion ? 0.16 : 0.42,
                            delay: reduceMotion ? 0 : 0.06 + idx * 0.04,
                            ease: EASE_OUT,
                          }}
                        >
                          <Link
                            to={item.to}
                            onClick={() => setMenuOpen(false)}
                            onMouseEnter={() => setHoveredNav(item.match)}
                            onFocus={() => setHoveredNav(item.match)}
                            aria-current={active ? 'page' : undefined}
                            className="menu-primary-row group flex min-h-[58px] items-center justify-between gap-4 py-2.5 transition-opacity duration-200 ease-[var(--ease-out)] sm:min-h-[76px] sm:gap-5 sm:py-3.5 lg:min-h-[84px] lg:py-4"
                          >
                            <div className="min-w-0">
                              <span
                                className={`menu-primary-title font-display inline-flex items-center gap-2.5 text-[clamp(1.35rem,3.4vw,3.05rem)] font-semibold leading-[1.06] tracking-[-0.03em] transition-[color,transform] duration-200 ease-[var(--ease-out)] sm:gap-3 ${
                                  active ? 'text-brand' : 'text-ink'
                                }`}
                              >
                                {item.label}
                                {active && (
                                  <span
                                    aria-hidden="true"
                                    className="h-2 w-2 shrink-0 rounded-full bg-brand sm:h-2.5 sm:w-2.5"
                                  />
                                )}
                              </span>
                              <p className="mt-0.5 text-[12px] font-medium text-ink-muted sm:mt-1 sm:text-[14px]">
                                {item.desc}
                              </p>
                            </div>

                            <div className="flex shrink-0 items-center gap-3">
                              {isCartRow && cartCount > 0 && (
                                <span className="tabular-nums rounded-full bg-brand px-2.5 py-1 text-[12px] font-semibold leading-none text-white">
                                  {cartCount}
                                </span>
                              )}
                              <span className="menu-primary-circle flex h-11 w-11 items-center justify-center rounded-full border border-black/10 bg-surface text-ink transition-[background-color,border-color,color,transform] duration-200 ease-[var(--ease-out)]">
                                <ArrowUpRight
                                  className="h-4 w-4"
                                  strokeWidth={1.9}
                                  aria-hidden="true"
                                />
                              </span>
                            </div>
                          </Link>
                        </motion.li>
                      );
                    })}
                  </ul>
                </div>

                {/* Col 8–12: Open Profile Column (no card box) — Animated Hairline Figure + Pill-Shaped Options */}
                <motion.aside
                  initial={
                    reduceMotion ? { opacity: 0 } : { opacity: 0, y: 14 }
                  }
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, transition: { duration: 0.14, ease: EASE_OUT } }}
                  transition={{
                    duration: reduceMotion ? 0.16 : 0.42,
                    delay: reduceMotion ? 0 : 0.18,
                    ease: EASE_OUT,
                  }}
                  className="lg:col-span-5"
                >
                  {/* Open Animated Hairline Stage reacting to hovered nav row */}
                  <div className="flex min-h-[120px] items-center justify-center sm:min-h-[210px] lg:min-h-[300px] xl:min-h-[350px]">
                    <AnimatePresence mode="wait">
                      <motion.div
                        key={hoveredNav}
                        initial={reduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.94 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={reduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.96 }}
                        transition={{ duration: reduceMotion ? 0.12 : 0.22, ease: EASE_OUT }}
                        className="flex w-full items-center justify-center"
                      >
                        <ActiveHairline
                          className="hairline-on-canvas w-40 max-w-full sm:w-64 lg:w-[360px] xl:w-[440px]"
                          intensity={activeFigure.intensity}
                          play={!reduceMotion}
                          label={activeFigure.label}
                        />
                      </motion.div>
                    </AnimatePresence>
                  </div>

                  {/* Account / Profile Options — ALL in clean pill shape directly on menu surface */}
                  <div className="mt-3 border-t border-black/10 pt-4 sm:mt-5 sm:pt-5 lg:mt-6 lg:pt-6">
                    {isAuthenticated ? (
                      <>
                        <div className="mb-4">
                          <p className="text-[16px] font-semibold text-ink">{user?.full_name}</p>
                          <p className="truncate text-[13px] text-ink-muted">{user?.email}</p>
                        </div>

                        <div className="flex flex-wrap gap-2">
                          {isAdmin && (
                            <Link
                              to="/admin"
                              onClick={() => setMenuOpen(false)}
                              className="btn-press inline-flex min-h-[44px] items-center gap-2 rounded-full bg-brand px-4 text-[14px] font-semibold text-white hover:bg-brand-hover"
                            >
                              <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                              Admin panel
                            </Link>
                          )}
                          <Link
                            to="/profile"
                            onClick={() => setMenuOpen(false)}
                            className="btn-press inline-flex min-h-[44px] items-center gap-2 rounded-full border border-line-strong bg-surface px-4 text-[14px] font-medium text-ink hover:bg-surface-sunk"
                          >
                            <User className="h-4 w-4 text-ink-muted" aria-hidden="true" />
                            Profile
                          </Link>
                          <Link
                            to="/profile?tab=orders"
                            onClick={() => setMenuOpen(false)}
                            className="btn-press inline-flex min-h-[44px] items-center gap-2 rounded-full border border-line-strong bg-surface px-4 text-[14px] font-medium text-ink hover:bg-surface-sunk"
                          >
                            <Package className="h-4 w-4 text-ink-muted" aria-hidden="true" />
                            Orders
                          </Link>
                          <Link
                            to="/profile?tab=returns"
                            onClick={() => setMenuOpen(false)}
                            className="btn-press inline-flex min-h-[44px] items-center gap-2 rounded-full border border-line-strong bg-surface px-4 text-[14px] font-medium text-ink hover:bg-surface-sunk"
                          >
                            <RotateCcw className="h-4 w-4 text-ink-muted" aria-hidden="true" />
                            Returns
                          </Link>
                          <Link
                            to="/profile?tab=wishlist"
                            onClick={() => setMenuOpen(false)}
                            className="btn-press inline-flex min-h-[44px] items-center gap-2 rounded-full border border-line-strong bg-surface px-4 text-[14px] font-medium text-ink hover:bg-surface-sunk"
                          >
                            <Heart className="h-4 w-4 text-ink-muted" aria-hidden="true" />
                            Wishlist
                          </Link>
                          <Link
                            to="/profile?tab=security"
                            onClick={() => setMenuOpen(false)}
                            className="btn-press inline-flex min-h-[44px] items-center gap-2 rounded-full border border-line-strong bg-surface px-4 text-[14px] font-medium text-ink hover:bg-surface-sunk"
                          >
                            <Lock className="h-4 w-4 text-ink-muted" aria-hidden="true" />
                            Password
                          </Link>
                          <button
                            type="button"
                            onClick={handleLogout}
                            className="btn-press inline-flex min-h-[44px] items-center gap-2 rounded-full bg-danger-soft px-4 text-[14px] font-medium text-danger hover:bg-danger/15"
                          >
                            <LogOut className="h-4 w-4" aria-hidden="true" />
                            Sign out
                          </button>
                        </div>
                      </>
                    ) : (
                      <>
                        <p className="mb-4 text-[14px] font-medium text-ink-muted">
                          Manage orders, returns, and saved devices.
                        </p>
                        <div className="flex flex-wrap gap-2">
                          <Link
                            to="/login"
                            onClick={() => setMenuOpen(false)}
                            className="btn-press inline-flex min-h-[44px] items-center justify-center rounded-full bg-ink px-5 text-[14px] font-semibold text-white hover:bg-ink-hover"
                          >
                            Sign in
                          </Link>
                          <Link
                            to="/register"
                            onClick={() => setMenuOpen(false)}
                            className="btn-press inline-flex min-h-[44px] items-center justify-center rounded-full border border-line-strong bg-surface px-5 text-[14px] font-medium text-ink hover:bg-surface-sunk"
                          >
                            Create account
                          </Link>
                          <Link
                            to="/forgot-password"
                            onClick={() => setMenuOpen(false)}
                            className="btn-press inline-flex min-h-[44px] items-center justify-center rounded-full border border-line-strong bg-surface px-4 text-[14px] font-medium text-ink hover:bg-surface-sunk"
                          >
                            Reset password
                          </Link>
                        </div>
                      </>
                    )}

                    <div className="mt-4 flex flex-wrap items-center justify-between gap-2.5 border-t border-line pt-4 sm:mt-5 sm:pt-5">
                      <Link
                        to="/policies"
                        onClick={() => setMenuOpen(false)}
                        className="btn-press inline-flex min-h-[44px] items-center rounded-full border border-line-strong bg-surface px-4 text-[13px] font-medium text-ink hover:bg-surface-sunk"
                      >
                        Policies &amp; returns
                      </Link>
                      <span className="text-[12px] font-medium text-ink-muted">
                        Free insured delivery from ₹1,999
                      </span>
                    </div>
                  </div>
                </motion.aside>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Single Persistent Floating Two-Pill Header (Menu/× and desktop Search/× NEVER jump position!) */}
      <header className="no-print pointer-events-none fixed inset-x-0 top-0 z-[150]">
        <nav
          aria-label="Main navigation"
          className="wrap flex items-center justify-between gap-3 pt-3.5 sm:pt-4"
        >
          {/* Left Separate Pill — Logo (adaptive transparent Liquid Glass over light & dark) */}
          <Link
            ref={leftPillRef}
            to="/"
            onClick={() => {
              setMenuOpen(false);
              setSearchOpen(false);
            }}
            tabIndex={!isDesktop && searchOpen ? -1 : 0}
            className={`${
              leftPillDark ? 'liquid-pill-dark text-white' : 'liquid-pill text-ink'
            } btn-press pointer-events-auto flex h-[52px] shrink-0 items-center gap-2.5 rounded-full px-4 transition-[background-color,color,border-color,box-shadow,opacity,transform] duration-250 ease-[var(--ease-out)] sm:px-5 ${
              !isDesktop && searchOpen ? 'pointer-events-none scale-95 opacity-0' : 'opacity-100'
            }`}
          >
            <BrandMark className="h-[20px] w-[20px]" />
            <span className="font-display text-[15px] font-semibold tracking-[-0.025em] whitespace-nowrap">
              The Mobile Store
            </span>
          </Link>

          {/* Right Separate Pill — Search, Bag, Menu (outer glass shell is a sibling so blur never traps panels!) */}
          <div
            ref={rightPillRef}
            className="pointer-events-auto relative flex h-[52px] shrink-0 items-center gap-1 rounded-full p-1"
          >
            {/* Dissolves gracefully into Menu circle when menuOpen OR adapts cleanly over dark sections */}
            <motion.div
              aria-hidden="true"
              animate={{
                opacity: menuOpen || (!isDesktop && searchOpen) ? 0 : 1,
                scale: menuOpen || (!isDesktop && searchOpen) ? 0.92 : 1,
              }}
              transition={reduceMotion ? { duration: 0.12 } : SPRING_LIQUID_CLOSE}
              className={`${
                rightPillDark ? 'liquid-pill-dark' : 'liquid-pill'
              } pointer-events-none absolute inset-0 rounded-full transition-[background-color,border-color,box-shadow] duration-250 ease-[var(--ease-out)]`}
            />

            {/* Slot 1: Search Trigger ↔ Expanding Desktop Liquid Glass Search Capsule (EXACT same cx, cy!) */}
            <div
              ref={isDesktop ? searchSlotRef : undefined}
              role={isDesktop && searchOpen ? 'dialog' : undefined}
              aria-modal={isDesktop && searchOpen ? true : undefined}
              aria-label={isDesktop && searchOpen ? 'Search catalog' : undefined}
              className="relative z-10 flex h-11 w-11 items-center justify-center"
            >
              {/* Desktop Expanding Liquid Glass Capsule pouring leftward from exact Search button slot */}
              <AnimatePresence>
                {isDesktop && searchOpen && (
                  <motion.div
                    key="desktop-search-shell"
                    initial={
                      instantSearch
                        ? {
                            opacity: 1,
                            scale: 1,
                            clipPath: 'inset(0% 0% 0% 0% round 9999px)',
                          }
                        : {
                            opacity: 0.4,
                            scale: 0.94,
                            clipPath: 'inset(0% 0% 0% calc(100% - 44px) round 9999px)',
                          }
                    }
                    animate={{
                      opacity: 1,
                      scale: 1,
                      clipPath: 'inset(0% 0% 0% 0% round 9999px)',
                    }}
                    exit={
                      reduceMotion
                        ? { opacity: 0, transition: { duration: 0.12 } }
                        : {
                            opacity: 0,
                            scale: 0.95,
                            clipPath: 'inset(0% 0% 0% calc(100% - 44px) round 9999px)',
                            transition: SPRING_LIQUID_CLOSE,
                          }
                    }
                    transition={instantSearch ? { duration: 0 } : SPRING_LIQUID}
                    className="liquid-glass-panel origin-right absolute -right-1 -top-1 flex h-[52px] w-[min(520px,calc(100vw-380px))] items-center gap-2 rounded-full pl-4 pr-[52px]"
                  >
                    <form
                      onSubmit={handleSearchSubmit}
                      role="search"
                      className="flex h-full min-w-0 flex-1 items-center gap-2.5"
                    >
                      <Search className="h-[17px] w-[17px] shrink-0 text-ink-muted" strokeWidth={1.85} />
                      <input
                        ref={searchInputRef}
                        type="search"
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                        placeholder="Search phones, watches, or brands..."
                        aria-label="Search catalog"
                        className="h-full min-w-0 flex-1 bg-transparent text-[15px] text-ink placeholder:text-ink-subtle focus:outline-none [&::-webkit-search-cancel-button]:hidden [&::-webkit-search-decoration]:hidden"
                      />
                      <AnimatePresence>
                        {query.trim().length > 0 && (
                          <motion.button
                            key="desktop-clear"
                            type="button"
                            initial={{ opacity: 0, scale: 0.8 }}
                            animate={{ opacity: 1, scale: 1 }}
                            exit={{ opacity: 0, scale: 0.8 }}
                            transition={SPRING_ICON_MORPH}
                            onClick={() => {
                              setQuery('');
                              searchInputRef.current?.focus();
                            }}
                            className="btn-press inline-flex min-h-[32px] shrink-0 items-center rounded-full bg-black/[0.06] px-2.5 text-[12px] font-medium text-ink-muted hover:bg-black/[0.1] hover:text-ink"
                          >
                            Clear
                          </motion.button>
                        )}
                      </AnimatePresence>
                    </form>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Desktop Detached Liquid Glass Results Sheet */}
              <AnimatePresence>
                {isDesktop && searchOpen && query.trim().length > 0 && (
                  <motion.div
                    key="desktop-search-results"
                    initial={
                      reduceMotion ? { opacity: 0 } : { opacity: 0, y: -12, scale: 0.96 }
                    }
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={
                      reduceMotion
                        ? { opacity: 0, transition: { duration: 0.12 } }
                        : {
                            opacity: 0,
                            y: -8,
                            scale: 0.97,
                            transition: { duration: 0.18, ease: EASE_OUT },
                          }
                    }
                    transition={reduceMotion ? { duration: 0.14 } : SPRING_LIQUID_POP}
                    data-lenis-prevent
                    className="liquid-glass-panel origin-top-right absolute -right-1 top-[58px] max-h-[calc(100dvh-96px)] w-[min(520px,calc(100vw-380px))] overflow-y-auto rounded-[24px] p-3"
                  >
                    {renderSearchResults()}
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Pinned Search ↔ × Morphing Button (EXACT same cx, cy on desktop!) */}
              <button
                ref={searchTriggerRef}
                type="button"
                onClick={toggleSearch}
                tabIndex={menuOpen || (!isDesktop && searchOpen) ? -1 : 0}
                aria-hidden={menuOpen || (!isDesktop && searchOpen) ? true : undefined}
                aria-label={searchOpen ? 'Close search' : 'Search catalog'}
                aria-expanded={searchOpen}
                className={`btn-press relative z-20 flex h-11 w-11 items-center justify-center rounded-full transition-[opacity,transform,background-color,color] duration-200 ${
                  searchIconDark
                    ? 'text-white hover:bg-white/[0.14]'
                    : 'text-ink hover:bg-black/[0.06]'
                } ${
                  menuOpen || (!isDesktop && searchOpen)
                    ? 'pointer-events-none scale-75 opacity-0'
                    : 'opacity-100'
                }`}
              >
                <MorphingSearchIcon open={isDesktop && searchOpen} reduceMotion={reduceMotion} />
              </button>
            </div>

            {/* Slot 2: Bag Trigger */}
            <button
              type="button"
              onClick={() => {
                setSearchOpen(false);
                setMenuOpen(false);
                openCart();
              }}
              tabIndex={menuOpen || (!isDesktop && searchOpen) ? -1 : 0}
              aria-hidden={menuOpen || (!isDesktop && searchOpen) ? true : undefined}
              aria-label={`Open bag${cartCount > 0 ? `, ${cartCount} items` : ''}`}
              className={`btn-press relative z-10 flex h-11 w-11 items-center justify-center rounded-full transition-[opacity,transform,background-color,color] duration-200 ${
                rightPillDark
                  ? 'text-white hover:bg-white/[0.14]'
                  : 'text-ink hover:bg-black/[0.06]'
              } ${
                menuOpen || (!isDesktop && searchOpen)
                  ? 'pointer-events-none scale-75 opacity-0'
                  : 'opacity-100'
              }`}
            >
              <ShoppingBag className="h-[18px] w-[18px]" strokeWidth={1.85} />
              {cartCount > 0 && (
                <span className="tabular-nums absolute right-1 top-1 flex h-[17px] min-w-[17px] items-center justify-center rounded-full bg-brand px-1 text-[10px] font-semibold leading-none text-white">
                  {cartCount > 99 ? '99+' : cartCount}
                </span>
              )}
            </button>

            {/* Slot 3: Pinned Menu = ↔ × Morphing Circle (EXACT same px coordinate on ALL viewports!) */}
            <button
              ref={menuBtnRef}
              type="button"
              onClick={toggleMenu}
              tabIndex={!isDesktop && searchOpen ? -1 : 0}
              aria-hidden={!isDesktop && searchOpen ? true : undefined}
              aria-label={menuOpen ? 'Close menu' : 'Open menu'}
              aria-expanded={menuOpen}
              className={`btn-press relative z-20 flex h-11 w-11 items-center justify-center rounded-full transition-[opacity,transform,background-color,color] duration-200 ${
                rightPillDark
                  ? 'bg-white text-ink hover:bg-canvas'
                  : 'bg-ink text-white hover:bg-ink-hover'
              } ${
                !isDesktop && searchOpen ? 'pointer-events-none scale-75 opacity-0' : 'opacity-100'
              }`}
            >
              <MorphingMenuBars open={menuOpen} reduceMotion={reduceMotion} />
            </button>
          </div>
        </nav>
      </header>

      {/* Mobile (<640px) Full-Width Bouncy Liquid Glass Search Overlay (outside header to prevent any clipping) */}
      <AnimatePresence>
        {!isDesktop && searchOpen && (
          <div className="no-print pointer-events-none fixed inset-x-0 top-0 z-[160]">
            <div className="wrap flex justify-end pt-3.5">
              <div
                ref={mobileSearchPanelRef}
                role="dialog"
                aria-modal="true"
                aria-label="Search catalog"
                tabIndex={-1}
                data-lenis-prevent
                className="pointer-events-auto flex max-h-[calc(100dvh-28px)] w-full flex-col outline-none"
              >
                <motion.form
                  key="mobile-search-capsule"
                  onSubmit={handleSearchSubmit}
                  role="search"
                  initial={
                    instantSearch
                      ? { opacity: 1, scale: 1, clipPath: 'inset(0% 0% 0% 0% round 9999px)' }
                      : {
                          opacity: 0.5,
                          scale: 0.92,
                          clipPath: 'inset(0% 0% 0% calc(100% - 52px) round 9999px)',
                        }
                  }
                  animate={{
                    opacity: 1,
                    scale: 1,
                    clipPath: 'inset(0% 0% 0% 0% round 9999px)',
                  }}
                  exit={
                    reduceMotion
                      ? { opacity: 0, transition: { duration: 0.12 } }
                      : {
                          opacity: 0,
                          scale: 0.94,
                          clipPath: 'inset(0% 0% 0% calc(100% - 52px) round 9999px)',
                          transition: SPRING_LIQUID_CLOSE,
                        }
                  }
                  transition={instantSearch ? { duration: 0 } : SPRING_LIQUID}
                  className="liquid-glass-panel origin-right flex h-[52px] shrink-0 items-center gap-2 rounded-full pl-4 pr-1"
                >
                  <Search className="h-[18px] w-[18px] shrink-0 text-ink-muted" strokeWidth={1.85} />
                  <input
                    ref={mobileSearchInputRef}
                    type="search"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Search phones, watches, brands..."
                    aria-label="Search catalog"
                    className="h-full min-w-0 flex-1 bg-transparent text-[15px] text-ink placeholder:text-ink-subtle focus:outline-none [&::-webkit-search-cancel-button]:hidden [&::-webkit-search-decoration]:hidden"
                  />
                  {query.trim().length > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        setQuery('');
                        mobileSearchInputRef.current?.focus();
                      }}
                      className="btn-press inline-flex min-h-[36px] shrink-0 items-center rounded-full bg-black/[0.06] px-2.5 text-[12px] font-medium text-ink-muted"
                    >
                      Clear
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => closeSearch(true)}
                    aria-label="Close search"
                    className="btn-press flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-ink hover:bg-black/[0.07]"
                  >
                    <MorphingSearchIcon open reduceMotion={reduceMotion} />
                  </button>
                </motion.form>

                <AnimatePresence>
                  {query.trim().length > 0 && (
                    <motion.div
                      key="mobile-search-results"
                      initial={
                        reduceMotion ? { opacity: 0 } : { opacity: 0, y: -10, scale: 0.96 }
                      }
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={
                        reduceMotion
                          ? { opacity: 0, transition: { duration: 0.12 } }
                          : {
                              opacity: 0,
                              y: -8,
                              scale: 0.97,
                              transition: { duration: 0.16, ease: EASE_OUT },
                            }
                      }
                      transition={reduceMotion ? { duration: 0.14 } : SPRING_LIQUID_POP}
                      data-lenis-prevent
                      className="liquid-glass-panel origin-top mt-2.5 overflow-y-auto rounded-[24px] p-3"
                    >
                      {renderSearchResults()}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
