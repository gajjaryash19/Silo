import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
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
import { api } from '@/services/apiClient';
import {
  EASE_DRAWER,
  EASE_OUT,
  SPRING_DOCK_CLOSE,
  SPRING_DOCK_EXPAND,
  SPRING_DOCK_ORB,
  SPRING_GLASS_BOUNCE,
  SPRING_GLASS_CARD,
  SPRING_ICON_MORPH,
  SPRING_LIQUID_CLOSE,
  SPRING_LIQUID_POP,
} from '@/utils/animations';
import { formatINRCompact } from '@/utils/format';
import { useAuth } from '@/contexts/AuthContext';
import { useLenisContext } from '@/contexts/SmoothScrollContext';
import { useMiniCart } from '@/contexts/MiniCartContext';
import { useTransitionNavigate } from '@/contexts/RouteTransitionContext';
import { useToast } from '@/contexts/ToastContext';
import { BrandMark } from '@/components/ui/BrandMark';
import { SmartProductImage } from '@/components/ui/ProductImage';
import { MobileDock } from '@/components/layout/MobileBottomDock';

function parseCssColorLuminance(str) {
  if (!str || str === 'transparent') return null;

  // rgb(r, g, b) / rgba(r, g, b, a) / rgb(r g b / a)
  const rgbMatch = str.match(/rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)(?:[\s,/]+([\d.]+%?))?\s*\)/i);
  if (rgbMatch) {
    let a = 1;
    if (rgbMatch[4] !== undefined) {
      a = rgbMatch[4].endsWith('%') ? parseFloat(rgbMatch[4]) / 100 : parseFloat(rgbMatch[4]);
    }
    if (a < 0.45) return null;
    const [r, g, b] = [rgbMatch[1], rgbMatch[2], rgbMatch[3]].map((v) => {
      const c = Number(v) / 255;
      return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
    });
    const relLum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
    return relLum;
  }

  // oklab(L a b / alpha) or oklch(L C H / alpha) — emitted by Tailwind v4
  const okMatch = str.match(/ok(?:lab|lch)\(\s*([\d.]+)(%?)[^/)]*(?:\/\s*([\d.]+%?))?\s*\)/i);
  if (okMatch) {
    let a = 1;
    if (okMatch[3] !== undefined) {
      a = okMatch[3].endsWith('%') ? parseFloat(okMatch[3]) / 100 : parseFloat(okMatch[3]);
    }
    if (a < 0.45) return null;
    const L = okMatch[2] === '%' ? parseFloat(okMatch[1]) / 100 : parseFloat(okMatch[1]);
    // Convert perceptual L (0..1) approximately to relative luminance (L^3)
    return Math.pow(Math.max(0, Math.min(1, L)), 3);
  }

  return null;
}

function samplePointIsDark(el) {
  if (!el || typeof document === 'undefined' || !document.elementsFromPoint) return false;
  const r = el.getBoundingClientRect();
  if (r.width === 0 || r.height === 0) return false;
  const cx = Math.max(1, Math.min(window.innerWidth - 1, r.left + r.width / 2));
  const cy = Math.max(1, Math.min(window.innerHeight - 1, r.top + r.height / 2));

  const stack = document.elementsFromPoint(cx, cy);
  for (const node of stack) {
    if (!(node instanceof Element)) continue;
    if (node.closest('[data-surface-sample-ignore]')) continue;
    if (node.tagName === 'IMG' || node.tagName === 'SVG' || node.closest('svg')) continue;
    const cs = getComputedStyle(node);
    const lum = parseCssColorLuminance(cs.backgroundColor);
    if (lum !== null) {
      return lum < 0.24;
    }
    if (node.hasAttribute('data-header-dark')) return true;
  }
  return false;
}

const PRIMARY_NAV = [
  { to: '/', label: 'Home', desc: 'Featured showroom', match: 'home' },
  { to: '/products?category=smartphones', label: 'Smartphones', desc: 'Unlocked flagship smartphones', match: 'phones' },
  {
    to: '/products?category=smartwatches',
    label: 'Wearables & Trackers',
    desc: 'Smartwatches, audio, and smart tags',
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
        animate={open ? { y: 0, rotate: 45, scaleX: 0.9375 } : { y: -2.75, rotate: 0, scaleX: 1 }}
        transition={spring}
        style={{ top: '50%', left: '50%', x: '-50%', marginTop: '-0.75px' }}
        className="absolute block h-[1.5px] w-4 rounded-full bg-current"
      />
      <motion.span
        animate={open ? { y: 0, rotate: -45, scaleX: 0.9375 } : { y: 2.75, rotate: 0, scaleX: 1 }}
        transition={spring}
        style={{ top: '50%', left: '50%', x: '-50%', marginTop: '-0.75px' }}
        className="absolute block h-[1.5px] w-4 rounded-full bg-current"
      />
    </span>
  );
}

function MorphingSearchIcon({ open, reduceMotion }) {
  const spring = reduceMotion ? { duration: 0.12 } : SPRING_ICON_MORPH;
  return (
    <span className="relative flex h-4.5 w-4.5 items-center justify-center" aria-hidden="true">
      <motion.span
        animate={
          open
            ? { opacity: 0, scale: 0.45, rotate: -75 }
            : { opacity: 1, scale: 1, rotate: 0 }
        }
        transition={spring}
        className="absolute inset-0 flex items-center justify-center"
      >
        <Search className="h-4.5 w-4.5" strokeWidth={1.85} />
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
        <X className="h-4.5 w-4.5" strokeWidth={2} />
      </motion.span>
    </span>
  );
}

let hasPlayedHeaderIntro = false;

export function Header() {
  const { user, isAuthenticated, isAdmin, isStaff, roleName, cartCount, logout } = useAuth();
  const { openCart } = useMiniCart();
  const { lockScroll } = useLenisContext();
  const { showToast } = useToast();
  const navigate = useTransitionNavigate();
  const location = useLocation();
  const reduceMotion = useReducedMotion();

  const [scrolled, setScrolled] = useState(false);
  const navRef = useRef(null);
  const [desktopTone, setDesktopTone] = useState({
    leftPill: false,
    rightPill: false,
    search: false,
    bag: false,
    menu: false,
  });
  const [dockTone, setDockTone] = useState({
    dockPill: false,
    home: false,
    catalog: false,
    bag: false,
    menu: false,
    searchOrb: false,
  });
  const [menuOpen, setMenuOpen] = useState(false);
  const [hoveredNav, setHoveredNav] = useState('home');
  const [menuOrigin, setMenuOrigin] = useState({ x: 'calc(100% - 74px)', y: '42px', r: 1800 });
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchInstant, setSearchInstant] = useState(false);
  const [desktopOrbTravelPx, setDesktopOrbTravelPx] = useState(400);
  const [isDesktop, setIsDesktop] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 640 : true
  );
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [searching, setSearching] = useState(false);

  const leftPillRef = useRef(null);
  const rightPillRef = useRef(null);
  const desktopSearchBtnRef = useRef(null);
  const desktopSearchSheenRef = useRef(null);
  const desktopMenuPulseRef = useRef(null);
  const desktopBagBtnRef = useRef(null);
  const dockRefsRef = useRef({});
  const searchSlotRef = useRef(null);
  const mobileSearchPanelRef = useRef(null);
  const searchInputRef = useRef(null);
  const mobileSearchInputRef = useRef(null);
  const searchTriggerRef = useRef(null);
  const searchPrevFocusRef = useRef(null);
  const menuRef = useRef(null);
  const menuBtnRef = useRef(null);
  const menuPrevFocusRef = useRef(null);

  const registerDockRefs = useCallback((refs) => {
    dockRefsRef.current = refs;
  }, []);

  useEffect(() => {
    let rafId = 0;
    let trailingTimer = 0;
    let lastRun = 0;
    const SAMPLE_INTERVAL_MS = 64;
    const sameObj = (a, b) => Object.keys(b).every((k) => a[k] === b[k]);

    const updateContrast = () => {
      rafId = 0;
      lastRun = performance.now();
      setScrolled(window.scrollY > 8);
      if (isDesktop) {
        const next = {
          leftPill: samplePointIsDark(leftPillRef.current),
          rightPill: samplePointIsDark(rightPillRef.current),
          search: samplePointIsDark(desktopSearchBtnRef.current),
          bag: samplePointIsDark(desktopBagBtnRef.current),
          menu: samplePointIsDark(menuBtnRef.current),
        };
        setDesktopTone((prev) => (sameObj(prev, next) ? prev : next));
      } else {
        const d = dockRefsRef.current;
        const next = {
          dockPill: samplePointIsDark(d.dockPill),
          home: samplePointIsDark(d.home),
          catalog: samplePointIsDark(d.catalog),
          bag: samplePointIsDark(d.bag),
          menu: samplePointIsDark(d.menu || menuBtnRef.current),
          searchOrb: samplePointIsDark(d.searchOrb),
        };
        setDockTone((prev) => (sameObj(prev, next) ? prev : next));
      }
    };
    const schedule = () => {
      const elapsed = performance.now() - lastRun;
      if (elapsed >= SAMPLE_INTERVAL_MS) {
        if (!rafId) rafId = requestAnimationFrame(updateContrast);
      } else {
        clearTimeout(trailingTimer);
        trailingTimer = setTimeout(() => {
          if (!rafId) rafId = requestAnimationFrame(updateContrast);
        }, SAMPLE_INTERVAL_MS - elapsed);
      }
    };
    updateContrast();
    const settleTimer = setTimeout(updateContrast, 120);
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule, { passive: true });
    const handleHeroReveal = () => {
      schedule();
    };
    window.addEventListener('silo:hero-reveal', handleHeroReveal);
    return () => {
      clearTimeout(settleTimer);
      clearTimeout(trailingTimer);
      if (rafId) cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
      window.removeEventListener('silo:hero-reveal', handleHeroReveal);
    };
  }, [location.pathname, location.search, isDesktop]);

  // Run desktop header opening choreography before first paint on "/" to eliminate 1-frame flash
  useLayoutEffect(() => {
    if (hasPlayedHeaderIntro) return;
    if (!isDesktop || location.pathname !== '/') return;
    hasPlayedHeaderIntro = true;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    const targets = [leftPillRef.current, rightPillRef.current].filter(Boolean);
    targets.forEach((el, i) => {
      el.animate(
        [
          { transform: 'translateY(-14px) scale(0.94)', opacity: 0 },
          { transform: 'translateY(0px) scale(1)', opacity: 1 },
        ],
        {
          duration: 620,
          delay: i * 70,
          easing: 'cubic-bezier(0.14, 0.82, 0.2, 1)',
          fill: 'backwards',
        }
      );
    });
  }, [isDesktop, location.pathname]);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return undefined;
    const mq = window.matchMedia('(min-width: 640px)');
    const sync = () => setIsDesktop(mq.matches);
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  // Measure desktop detached Search orb launch distance (mirrors mobile dock bounce)
  useEffect(() => {
    if (!isDesktop || typeof window === 'undefined') return undefined;
    const measure = () => {
      const capsuleW = Math.min(460, Math.max(220, window.innerWidth - 396));
      setDesktopOrbTravelPx(capsuleW);
    };
    measure();
    window.addEventListener('resize', measure, { passive: true });
    return () => window.removeEventListener('resize', measure);
  }, [isDesktop]);

  // Tactile radial specular sheen burst on desktop search toggle
  useEffect(() => {
    if (!searchOpen || !isDesktop || reduceMotion || searchInstant) return;
    const el = desktopSearchSheenRef.current;
    if (!el || typeof el.animate !== 'function') return;
    el.animate(
      [
        { opacity: 0.85, transform: 'scale(0.68)' },
        { opacity: 0, transform: 'scale(1.65)' },
      ],
      { duration: 540, easing: 'cubic-bezier(0.22, 1, 0.36, 1)', fill: 'forwards' }
    );
  }, [searchOpen, isDesktop, reduceMotion, searchInstant]);

  // Subtle liquid ripple halo on desktop menu open/close trigger
  const didMountMenuRef = useRef(false);
  useEffect(() => {
    if (!didMountMenuRef.current) {
      didMountMenuRef.current = true;
      return;
    }
    if (!isDesktop || reduceMotion) return;
    const el = desktopMenuPulseRef.current;
    if (!el || typeof el.animate !== 'function') return;
    el.animate(
      [
        { opacity: 0.42, transform: 'scale(0.8)' },
        { opacity: 0, transform: 'scale(1.95)' },
      ],
      { duration: 520, easing: 'cubic-bezier(0.22, 1, 0.36, 1)', fill: 'forwards' }
    );
  }, [menuOpen, isDesktop, reduceMotion]);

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
  const leftPillDark = desktopTone.leftPill && !menuOpen;
  const rightPillDark = desktopTone.rightPill && !menuOpen;
  const searchIconDark = desktopTone.search && !menuOpen && !searchOpen;
  const bagIconDark = desktopTone.bag && !menuOpen;
  const menuCircleDark = desktopTone.menu && !menuOpen;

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
              initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{
                duration: 0.24,
                delay: reduceMotion ? 0 : idx * 0.03,
                ease: EASE_OUT,
              }}
            >
              <Link
                to={`/products/${item.product_id}`}
                onClick={() => setSearchOpen(false)}
                className="flex min-h-14.5 items-center gap-3.5 rounded-2xl px-2.5 py-2 transition-colors hover:bg-black/[0.05]"
              >
                <div className="relative flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-control bg-surface ring-1 ring-black/[0.06]">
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
          className="btn-press inline-flex min-h-11 items-center gap-1.5 text-[13px] font-semibold text-brand hover:underline"
        >
          View all results for &ldquo;{query.trim()}&rdquo;
          <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={() => closeSearch(true)}
          className="btn-press inline-flex min-h-11 items-center rounded-full px-3 text-[13px] font-medium text-ink-muted hover:bg-black/[0.05] hover:text-ink"
        >
          Close
        </button>
      </div>
    </>
  );

  return (
    <>
      {/* Zero-background progressive top-edge blur veil (desktop only — mobile uses floating bottom dock) */}
      {isDesktop && (
        <div
          aria-hidden="true"
          data-surface-sample-ignore
          className={`header-blur-veil no-print pointer-events-none fixed inset-x-0 top-0 z-40 h-21 ${
            scrolled ? 'opacity-100' : 'opacity-0'
          }`}
        />
      )}

      {/* Skip link */}
      <a
        href="#main-content"
        className="sr-only fixed left-4 top-3 z-240 rounded-full bg-brand px-4 py-2.5 text-[14px] font-semibold text-white focus:not-sr-only"
      >
        Skip to main content
      </a>

      {/* Search dimming scrim (zero page blur — page stays crisp while search capsule keeps Liquid Glass frost) */}
      <AnimatePresence>
        {searchOpen && (
          <motion.div
            key="search-scrim"
            data-surface-sample-ignore
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, transition: { duration: 0.2, ease: EASE_OUT } }}
            transition={{ duration: instantSearch ? 0 : 0.24, ease: EASE_OUT }}
            onClick={() => closeSearch(true)}
            className="no-print fixed inset-0 z-105 bg-black/10"
          />
        )}
      </AnimatePresence>

      {/* Fluid Full-Screen Liquid Glass Menu — depth scrim + asymmetric iris expanding from exact Menu button center */}
      <AnimatePresence>
        {menuOpen && (
          <motion.div
            key="fullscreen-menu-scrim"
            data-surface-sample-ignore
            aria-hidden="true"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, transition: { duration: reduceMotion ? 0.14 : 0.28, ease: EASE_OUT } }}
            transition={{ duration: reduceMotion ? 0.14 : 0.32, ease: EASE_OUT }}
            className="no-print pointer-events-none fixed inset-0 z-125 bg-black/14"
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {menuOpen && (
          <motion.div
            key="fullscreen-menu"
            ref={menuRef}
            data-surface-sample-ignore
            role="dialog"
            aria-modal="true"
            aria-label="Full screen menu"
            tabIndex={-1}
            data-lenis-prevent
            initial={
              reduceMotion
                ? { opacity: 0 }
                : { clipPath: `circle(22px at ${menuOrigin.x} ${menuOrigin.y})`, opacity: 1 }
            }
            animate={
              reduceMotion
                ? { opacity: 1 }
                : { clipPath: `circle(${menuOrigin.r}px at ${menuOrigin.x} ${menuOrigin.y})`, opacity: 1 }
            }
            exit={
              reduceMotion
                ? { opacity: 0, transition: { duration: 0.14, ease: EASE_OUT } }
                : {
                    clipPath: `circle(22px at ${menuOrigin.x} ${menuOrigin.y})`,
                    opacity: [1, 1, 0],
                    transition: {
                      clipPath: { duration: 0.38, ease: [0.52, 0.04, 0.78, 0.22] },
                      opacity: { duration: 0.38, times: [0, 0.74, 1], ease: 'linear' },
                    },
                  }
            }
            transition={
              reduceMotion
                ? { duration: 0.16, ease: EASE_OUT }
                : {
                    clipPath: { duration: 0.56, ease: [0.32, 0.72, 0, 1] },
                    opacity: { duration: 0.18, ease: EASE_OUT },
                  }
            }
            className="liquid-menu-surface no-print no-scrollbar fixed inset-0 z-130 flex flex-col overflow-hidden pb-20 pt-5 text-ink outline-none sm:pb-0 sm:pt-20"
          >
            {/* Inner stage gently scales & settles into focus on open, pulls gently back into iris on close */}
            <motion.div
              initial={reduceMotion ? false : { scale: 1.032 }}
              animate={{ scale: 1 }}
              exit={
                reduceMotion
                  ? undefined
                  : { scale: 0.96, transition: { duration: 0.3, ease: [0.4, 0, 0.8, 0.2] } }
              }
              transition={reduceMotion ? { duration: 0 } : SPRING_GLASS_CARD}
              className="wrap flex flex-1 flex-col justify-between py-3 sm:justify-center sm:py-6 lg:py-8"
            >
              <div className="grid grid-cols-1 items-start gap-4 sm:gap-7 lg:grid-cols-12 lg:items-center lg:gap-12">
                {/* Col 1–7: Structured Hairline Page Directory with masked rise + animated divider rules */}
                <div className="lg:col-span-7">
                  <div className="relative">
                    <motion.span
                      aria-hidden="true"
                      initial={reduceMotion ? { scaleX: 1 } : { scaleX: 0 }}
                      animate={{ scaleX: 1 }}
                      exit={reduceMotion ? { opacity: 0 } : { scaleX: 0, transition: { duration: 0.18, ease: EASE_OUT } }}
                      transition={{ duration: reduceMotion ? 0.1 : 0.42, delay: reduceMotion ? 0 : 0.04, ease: [0.22, 1, 0.36, 1] }}
                      className="pointer-events-none absolute inset-x-0 top-0 h-px origin-left bg-black/10"
                    />
                    <ul
                      className="menu-primary-list"
                      onMouseLeave={() => setHoveredNav('home')}
                    >
                      {PRIMARY_NAV.map((item, idx) => {
                        const active = isNavActive(item.match);
                        const isCartRow = item.match === 'cart';
                        const reverseDelay = (PRIMARY_NAV.length - 1 - idx) * 0.022;
                        return (
                          <motion.li
                            key={item.to}
                            className="relative"
                            initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={
                              reduceMotion
                                ? { opacity: 0, transition: { duration: 0.1 } }
                                : {
                                    opacity: 0,
                                    y: -10,
                                    transition: { duration: 0.18, delay: reverseDelay, ease: EASE_OUT },
                                  }
                            }
                            transition={
                              reduceMotion
                                ? { duration: 0.14 }
                                : {
                                    y: { ...SPRING_GLASS_CARD, delay: 0.06 + idx * 0.045 },
                                    opacity: { duration: 0.28, delay: 0.06 + idx * 0.045, ease: EASE_OUT },
                                  }
                            }
                          >
                            <Link
                              to={item.to}
                              onClick={() => setMenuOpen(false)}
                              onMouseEnter={() => setHoveredNav(item.match)}
                              onFocus={() => setHoveredNav(item.match)}
                              aria-current={active ? 'page' : undefined}
                              className="menu-primary-row group flex min-h-14.5 items-center justify-between gap-4 py-2.5 transition-opacity duration-200 ease-out sm:min-h-19 sm:gap-5 sm:py-3.5 lg:min-h-21 lg:py-4"
                            >
                              <div className="min-w-0">
                                <span
                                  className={`menu-primary-title font-display inline-flex items-center gap-2.5 text-[clamp(1.35rem,3.4vw,3.05rem)] font-semibold leading-[1.06] tracking-[-0.03em] transition-[color,transform] duration-200 ease-out sm:gap-3 ${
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
                                <motion.span
                                  initial={reduceMotion ? false : { scale: 0.72, opacity: 0 }}
                                  animate={{ scale: 1, opacity: 1 }}
                                  exit={
                                    reduceMotion
                                      ? undefined
                                      : { scale: 0.76, opacity: 0, transition: { duration: 0.14, ease: EASE_OUT } }
                                  }
                                  transition={
                                    reduceMotion
                                      ? { duration: 0 }
                                      : { ...SPRING_GLASS_BOUNCE, delay: 0.12 + idx * 0.045 }
                                  }
                                  className="menu-primary-circle flex h-11 w-11 items-center justify-center rounded-full border border-black/10 bg-surface text-ink transition-[background-color,border-color,color,transform] duration-200 ease-out"
                                >
                                  <ArrowUpRight
                                    className="h-4 w-4"
                                    strokeWidth={1.9}
                                    aria-hidden="true"
                                  />
                                </motion.span>
                              </div>
                            </Link>
                            <motion.span
                              aria-hidden="true"
                              initial={reduceMotion ? { scaleX: 1 } : { scaleX: 0 }}
                              animate={{ scaleX: 1 }}
                              exit={
                                reduceMotion
                                  ? { opacity: 0 }
                                  : { scaleX: 0, transition: { duration: 0.18, delay: reverseDelay, ease: EASE_OUT } }
                              }
                              transition={{
                                duration: reduceMotion ? 0.1 : 0.44,
                                delay: reduceMotion ? 0 : 0.1 + idx * 0.045,
                                ease: [0.22, 1, 0.36, 1],
                              }}
                              className="pointer-events-none absolute inset-x-0 bottom-0 h-px origin-left bg-black/10"
                            />
                          </motion.li>
                        );
                      })}
                    </ul>
                  </div>
                </div>

                {/* Col 8–12: Open Profile Column (no card box) — Animated Hairline Figure + Pill-Shaped Options */}
                <motion.aside
                  initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 18, scale: 0.94 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={
                    reduceMotion
                      ? { opacity: 0, transition: { duration: 0.12 } }
                      : {
                          opacity: 0,
                          y: -8,
                          scale: 0.94,
                          transition: { duration: 0.2, ease: EASE_DRAWER },
                        }
                  }
                  transition={
                    reduceMotion
                      ? { duration: 0.14 }
                      : {
                          scale: { ...SPRING_GLASS_BOUNCE, delay: 0.14 },
                          y: { ...SPRING_GLASS_CARD, delay: 0.14 },
                          opacity: { duration: 0.28, delay: 0.14, ease: EASE_OUT },
                        }
                  }
                  className="lg:col-span-5"
                >
                  {/* Open Animated Hairline Stage reacting to hovered nav row */}
                  <div className="flex min-h-30 items-center justify-center sm:min-h-52.5 lg:min-h-75 xl:min-h-87.5">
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
                          className="hairline-on-canvas w-40 max-w-full sm:w-64 lg:w-90 xl:w-110"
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
                          {(isStaff || isAdmin) && (
                            <Link
                              to="/admin"
                              onClick={() => setMenuOpen(false)}
                              className="btn-press inline-flex min-h-11 items-center gap-2 rounded-full bg-brand px-4 text-[14px] font-semibold text-white hover:bg-brand-hover"
                            >
                              <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                              {isAdmin ? 'Admin panel' : roleName || 'Staff panel'}
                            </Link>
                          )}
                          <Link
                            to="/profile"
                            onClick={() => setMenuOpen(false)}
                            className="btn-press inline-flex min-h-11 items-center gap-2 rounded-full border border-line-strong bg-surface px-4 text-[14px] font-medium text-ink hover:bg-surface-sunk"
                          >
                            <User className="h-4 w-4 text-ink-muted" aria-hidden="true" />
                            Profile
                          </Link>
                          <Link
                            to="/profile?tab=orders"
                            onClick={() => setMenuOpen(false)}
                            className="btn-press inline-flex min-h-11 items-center gap-2 rounded-full border border-line-strong bg-surface px-4 text-[14px] font-medium text-ink hover:bg-surface-sunk"
                          >
                            <Package className="h-4 w-4 text-ink-muted" aria-hidden="true" />
                            Orders
                          </Link>
                          <Link
                            to="/profile?tab=returns"
                            onClick={() => setMenuOpen(false)}
                            className="btn-press inline-flex min-h-11 items-center gap-2 rounded-full border border-line-strong bg-surface px-4 text-[14px] font-medium text-ink hover:bg-surface-sunk"
                          >
                            <RotateCcw className="h-4 w-4 text-ink-muted" aria-hidden="true" />
                            Returns
                          </Link>
                          <Link
                            to="/profile?tab=wishlist"
                            onClick={() => setMenuOpen(false)}
                            className="btn-press inline-flex min-h-11 items-center gap-2 rounded-full border border-line-strong bg-surface px-4 text-[14px] font-medium text-ink hover:bg-surface-sunk"
                          >
                            <Heart className="h-4 w-4 text-ink-muted" aria-hidden="true" />
                            Wishlist
                          </Link>
                          <Link
                            to="/profile?tab=security"
                            onClick={() => setMenuOpen(false)}
                            className="btn-press inline-flex min-h-11 items-center gap-2 rounded-full border border-line-strong bg-surface px-4 text-[14px] font-medium text-ink hover:bg-surface-sunk"
                          >
                            <Lock className="h-4 w-4 text-ink-muted" aria-hidden="true" />
                            Password
                          </Link>
                          <button
                            type="button"
                            onClick={handleLogout}
                            className="btn-press inline-flex min-h-11 items-center gap-2 rounded-full bg-danger-soft px-4 text-[14px] font-medium text-danger hover:bg-danger/15"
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
                            className="btn-press inline-flex min-h-11 items-center justify-center rounded-full bg-ink px-5 text-[14px] font-semibold text-white hover:bg-ink-hover"
                          >
                            Sign in
                          </Link>
                          <Link
                            to="/register"
                            onClick={() => setMenuOpen(false)}
                            className="btn-press inline-flex min-h-11 items-center justify-center rounded-full border border-line-strong bg-surface px-5 text-[14px] font-medium text-ink hover:bg-surface-sunk"
                          >
                            Create account
                          </Link>
                          <Link
                            to="/forgot-password"
                            onClick={() => setMenuOpen(false)}
                            className="btn-press inline-flex min-h-11 items-center justify-center rounded-full border border-line-strong bg-surface px-4 text-[14px] font-medium text-ink hover:bg-surface-sunk"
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
                        className="btn-press inline-flex min-h-11 items-center rounded-full border border-line-strong bg-surface px-4 text-[13px] font-medium text-ink hover:bg-surface-sunk"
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
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Desktop (>=640px) Floating Two-Pill Header — hidden on mobile in favor of Liquid Glass bottom dock */}
      {isDesktop && (
        <header
          data-surface-sample-ignore
          className="no-print pointer-events-none fixed inset-x-0 top-0 z-150"
        >
          <nav
            ref={navRef}
            aria-label="Main navigation"
            className="wrap flex items-center justify-between gap-3 pt-4"
          >
            {/* Left Separate Pill — Silo Logo (compact capsule proportioned to 4-letter mark) */}
            <Link
              ref={leftPillRef}
              to="/"
              onClick={() => {
                setMenuOpen(false);
                setSearchOpen(false);
              }}
              className={`${
                leftPillDark ? 'liquid-pill-dark text-white' : 'liquid-pill text-ink'
              } brand-mark-trigger btn-press pointer-events-auto flex h-13 shrink-0 items-center gap-2 rounded-full px-4.5 transition-[background-color,color,border-color,box-shadow,opacity,transform] duration-250 ease-out`}
            >
              <BrandMark className="h-5 w-5" />
              <span className="font-display text-[15.5px] font-semibold tracking-[-0.03em] whitespace-nowrap">
                Silo
              </span>
            </Link>

            {/* Right Separate Pill — Search, Bag, Menu (outer glass shell is a sibling so blur never traps panels!) */}
            <div
              ref={rightPillRef}
              className="pointer-events-auto relative flex h-13 shrink-0 items-center gap-1 rounded-full p-1"
            >
              <motion.div
                aria-hidden="true"
                animate={{
                  opacity: menuOpen ? 0 : 1,
                  scale: menuOpen ? 0.92 : 1,
                }}
                transition={reduceMotion ? { duration: 0.12 } : SPRING_LIQUID_CLOSE}
                className={`${
                  rightPillDark ? 'liquid-pill-dark' : 'liquid-pill'
                } pointer-events-none absolute inset-0 rounded-full transition-[background-color,border-color,box-shadow] duration-250 ease-out`}
              />

              {/* Slot 1: Search Trigger ↔ Bouncy Desktop Liquid Glass Search (detached orb + unrolling capsule, matching mobile dock) */}
              <div
                ref={searchSlotRef}
                role={searchOpen ? 'dialog' : undefined}
                aria-modal={searchOpen ? true : undefined}
                aria-label={searchOpen ? 'Search catalog' : undefined}
                className="relative z-10 flex h-11 w-11 items-center justify-center"
              >
                <AnimatePresence>
                  {searchOpen && (
                    <div
                      key="desktop-search-row"
                      className="pointer-events-none absolute -right-1 -top-1 flex h-13 items-center gap-2"
                    >
                      {/* Detached Bouncy Circular Search Orb (rockets out from the Search trigger center!) */}
                      <motion.button
                        key="desktop-detached-search-orb"
                        type="button"
                        onClick={handleSearchSubmit}
                        aria-label="Submit search"
                        whileTap={reduceMotion ? undefined : { scale: 0.9 }}
                        initial={
                          instantSearch
                            ? { opacity: 1, scale: 1, x: 0 }
                            : { opacity: 0.72, scale: 0.78, x: desktopOrbTravelPx * 0.72 }
                        }
                        animate={{ opacity: 1, scale: 1, x: 0 }}
                        exit={
                          reduceMotion
                            ? { opacity: 0, transition: { duration: 0.12 } }
                            : {
                                opacity: 0,
                                scale: 0.78,
                                x: desktopOrbTravelPx * 0.56,
                                transition: SPRING_DOCK_CLOSE,
                              }
                        }
                        transition={instantSearch ? { duration: 0 } : SPRING_DOCK_ORB}
                        className="liquid-glass-panel btn-press pointer-events-auto flex h-13 w-13 shrink-0 items-center justify-center rounded-full text-ink"
                      >
                        <Search className="h-4.5 w-4.5" strokeWidth={2} aria-hidden="true" />
                      </motion.button>

                      {/* Expanding Bouncy Liquid Glass Search Input Capsule */}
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
                                opacity: 0.45,
                                scale: 0.9,
                                clipPath: 'inset(0% 0% 0% 82% round 9999px)',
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
                                scale: 0.92,
                                clipPath: 'inset(0% 0% 0% 82% round 9999px)',
                                transition: SPRING_DOCK_CLOSE,
                              }
                        }
                        transition={instantSearch ? { duration: 0 } : SPRING_DOCK_EXPAND}
                        className="liquid-glass-panel origin-right pointer-events-auto flex h-13 w-[min(460px,calc(100vw-396px))] items-center gap-2 rounded-full pl-5 pr-13"
                      >
                        <form
                          onSubmit={handleSearchSubmit}
                          role="search"
                          className="flex h-full min-w-0 flex-1 items-center gap-2"
                        >
                          <input
                            ref={searchInputRef}
                            type="search"
                            value={query}
                            onChange={(e) => setQuery(e.target.value)}
                            placeholder="Search devices..."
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
                                className="btn-press inline-flex min-h-8 shrink-0 items-center rounded-full bg-black/[0.06] px-2.5 text-[12px] font-medium text-ink-muted hover:bg-black/[0.1] hover:text-ink"
                              >
                                Clear
                              </motion.button>
                            )}
                          </AnimatePresence>
                        </form>
                      </motion.div>
                    </div>
                  )}
                </AnimatePresence>

                <AnimatePresence>
                  {searchOpen && query.trim().length > 0 && (
                    <motion.div
                      key="desktop-search-results"
                      initial={
                        reduceMotion ? { opacity: 0 } : { opacity: 0, y: -14, scale: 0.93 }
                      }
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={
                        reduceMotion
                          ? { opacity: 0, transition: { duration: 0.12 } }
                          : {
                              opacity: 0,
                              y: -8,
                              scale: 0.96,
                              transition: { duration: 0.18, ease: EASE_OUT },
                            }
                      }
                      transition={reduceMotion ? { duration: 0.14 } : SPRING_LIQUID_POP}
                      data-lenis-prevent
                      className="liquid-glass-panel origin-top-right absolute -right-1 top-14.5 max-h-[calc(100dvh-96px)] w-[min(460px,calc(100vw-396px))] overflow-y-auto rounded-3xl p-3"
                    >
                      {renderSearchResults()}
                    </motion.div>
                  )}
                </AnimatePresence>

                <motion.button
                  ref={(node) => {
                    desktopSearchBtnRef.current = node;
                    searchTriggerRef.current = node;
                  }}
                  type="button"
                  onClick={toggleSearch}
                  whileTap={reduceMotion ? undefined : { scale: 0.88 }}
                  transition={SPRING_DOCK_ORB}
                  tabIndex={menuOpen ? -1 : 0}
                  aria-hidden={menuOpen ? true : undefined}
                  aria-label={searchOpen ? 'Close search' : 'Search catalog'}
                  aria-expanded={searchOpen}
                  className={`relative z-20 flex h-11 w-11 items-center justify-center overflow-hidden rounded-full transition-[opacity,background-color,color] duration-200 ${
                    searchIconDark
                      ? 'text-white hover:bg-white/[0.14]'
                      : 'text-ink hover:bg-black/[0.06]'
                  } ${menuOpen ? 'pointer-events-none scale-75 opacity-0' : 'opacity-100'}`}
                >
                  <span
                    ref={desktopSearchSheenRef}
                    aria-hidden="true"
                    className="liquid-orb-sheen pointer-events-none absolute inset-0 rounded-full opacity-0"
                  />
                  <MorphingSearchIcon open={searchOpen} reduceMotion={reduceMotion} />
                </motion.button>
              </div>

              {/* Slot 2: Bag Trigger (navigates to full-page /cart with animated shutter) */}
              <button
                ref={desktopBagBtnRef}
                type="button"
                data-bag-target="header"
                onClick={() => {
                  setSearchOpen(false);
                  setMenuOpen(false);
                  navigate('/cart');
                }}
                tabIndex={menuOpen ? -1 : 0}
                aria-hidden={menuOpen ? true : undefined}
                aria-label={`Open bag${cartCount > 0 ? `, ${cartCount} items` : ''}`}
                className={`btn-press relative z-10 flex h-11 w-11 items-center justify-center rounded-full transition-[opacity,transform,background-color,color] duration-200 ${
                  bagIconDark
                    ? 'text-white hover:bg-white/[0.14]'
                    : 'text-ink hover:bg-black/[0.06]'
                } ${menuOpen ? 'pointer-events-none scale-75 opacity-0' : 'opacity-100'}`}
              >
                <ShoppingBag className="h-4.5 w-4.5" strokeWidth={1.85} />
                {cartCount > 0 && (
                  <span className="tabular-nums absolute right-1 top-1 flex h-4.25 min-w-4.25 items-center justify-center rounded-full bg-brand px-1 text-[10px] font-semibold leading-none text-white">
                    {cartCount > 99 ? '99+' : cartCount}
                  </span>
                )}
              </button>

              {/* Slot 3: Pinned Menu = ↔ × Morphing Circle with subtle liquid pulse halo */}
              <div className="relative z-20 flex h-11 w-11 items-center justify-center">
                <span
                  ref={desktopMenuPulseRef}
                  aria-hidden="true"
                  className={`pointer-events-none absolute inset-0 rounded-full opacity-0 ${
                    menuCircleDark ? 'bg-white' : 'bg-ink'
                  }`}
                />
                <motion.button
                  ref={menuBtnRef}
                  type="button"
                  onClick={toggleMenu}
                  whileTap={reduceMotion ? undefined : { scale: 0.88 }}
                  transition={SPRING_DOCK_ORB}
                  aria-label={menuOpen ? 'Close menu' : 'Open menu'}
                  aria-expanded={menuOpen}
                  className={`relative z-10 flex h-11 w-11 items-center justify-center rounded-full transition-[opacity,background-color,color] duration-200 ${
                    menuCircleDark
                      ? 'bg-white text-ink hover:bg-canvas'
                      : 'bg-ink text-white hover:bg-ink-hover'
                  }`}
                >
                  <MorphingMenuBars open={menuOpen} reduceMotion={reduceMotion} />
                </motion.button>
              </div>
            </div>
          </nav>
        </header>
      )}

      {/* Mobile (<640px) Apple Liquid Glass Bottom Dock + Separate Bouncy Search Orb */}
      {!isDesktop && (
        <MobileDock
          pathname={location.pathname}
          cartCount={cartCount}
          openCart={() => navigate('/cart')}
          menuOpen={menuOpen}
          toggleMenu={toggleMenu}
          menuBtnRef={menuBtnRef}
          searchOpen={searchOpen}
          searchInstant={searchInstant}
          toggleSearch={toggleSearch}
          closeSearch={closeSearch}
          searchTriggerRef={searchTriggerRef}
          mobileSearchPanelRef={mobileSearchPanelRef}
          mobileSearchInputRef={mobileSearchInputRef}
          query={query}
          setQuery={setQuery}
          handleSearchSubmit={handleSearchSubmit}
          renderSearchResults={renderSearchResults}
          reduceMotion={reduceMotion}
          dockTone={dockTone}
          onRegisterToneRefs={registerDockRefs}
        />
      )}
    </>
  );
}
