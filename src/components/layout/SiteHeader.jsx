import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { Search, ShoppingBag } from 'lucide-react';
import { api } from '@/services/apiClient';
import {
  EASE_OUT,
  SPRING_DOCK_CLOSE,
  SPRING_DOCK_EXPAND,
  SPRING_DOCK_ORB,
  SPRING_ICON_MORPH,
  SPRING_LIQUID_CLOSE,
  SPRING_LIQUID_POP,
} from '@/utils/animations';
import { useAuth } from '@/contexts/AuthContext';
import { useCraftSpec } from '@/contexts/CraftSpecContext';
import { useLenisContext } from '@/contexts/SmoothScrollContext';
import { useTransitionNavigate } from '@/contexts/RouteTransitionContext';
import { useToast } from '@/contexts/ToastContext';
import { BrandMark } from '@/components/ui/BrandMark';
import { MobileDock } from '@/components/layout/MobileBottomDock';
import {
  FOCUSABLE_SELECTOR,
  measureElementSamplePoint,
  samplePointIsDark,
} from '@/components/layout/header/headerHelpers';
import { MorphingMenuBars, MorphingSearchIcon } from '@/components/layout/header/HeaderIcons';
import { HeaderSearchResults, QUICK_COMMANDS } from '@/components/layout/header/HeaderSearchResults';
import { HeaderMenuOverlay } from '@/components/layout/header/HeaderMenuOverlay';

let hasPlayedHeaderIntro = false;

export function Header() {
  const { user, isAuthenticated, isAdmin, isStaff, roleName, cartCount, logout } = useAuth();
  const { openDrawer } = useCraftSpec();
  const { lockScroll } = useLenisContext();
  const { showToast } = useToast();
  const navigate = useTransitionNavigate();
  const location = useLocation();
  const reduceMotion = useReducedMotion();

  const [scrolled, setScrolled] = useState(false);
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
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchInstant, setSearchInstant] = useState(false);
  const [desktopOrbTravelPx, setDesktopOrbTravelPx] = useState(400);
  const [isDesktop, setIsDesktop] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 640 : true
  );
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [searching, setSearching] = useState(false);
  const [cmdActiveIndex, setCmdActiveIndex] = useState(0);

  const navRef = useRef(null);
  const leftPillRef = useRef(null);
  const rightPillRef = useRef(null);
  const desktopSearchBtnRef = useRef(null);
  const desktopSearchSheenRef = useRef(null);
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
    let lastScrolled = window.scrollY > 8;
    const SAMPLE_INTERVAL_MS = 64;
    const sameObj = (a, b) => Object.keys(b).every((k) => a[k] === b[k]);
    let cachedPoints = null;

    const refreshPoints = () => {
      if (isDesktop) {
        cachedPoints = {
          leftPill: measureElementSamplePoint(leftPillRef.current),
          rightPill: measureElementSamplePoint(rightPillRef.current),
          search: measureElementSamplePoint(desktopSearchBtnRef.current),
          bag: measureElementSamplePoint(desktopBagBtnRef.current),
          menu: measureElementSamplePoint(menuBtnRef.current),
        };
      } else {
        const d = dockRefsRef.current;
        cachedPoints = {
          dockPill: measureElementSamplePoint(d.dockPill),
          home: measureElementSamplePoint(d.home),
          catalog: measureElementSamplePoint(d.catalog),
          bag: measureElementSamplePoint(d.bag),
          menu: measureElementSamplePoint(d.menu || menuBtnRef.current),
          searchOrb: measureElementSamplePoint(d.searchOrb),
        };
      }
    };

    const updateContrast = (remeasure = false) => {
      rafId = 0;
      lastRun = performance.now();
      const nextScrolled = window.scrollY > 8;
      if (nextScrolled !== lastScrolled) {
        lastScrolled = nextScrolled;
        setScrolled(nextScrolled);
      }
      if (remeasure || !cachedPoints) {
        refreshPoints();
      }
      if (isDesktop) {
        const leftDark = samplePointIsDark(leftPillRef.current, cachedPoints?.leftPill);
        const rightDark = samplePointIsDark(rightPillRef.current, cachedPoints?.rightPill);
        const next =
          !remeasure && leftDark === rightDark
            ? {
                leftPill: leftDark,
                rightPill: rightDark,
                search: rightDark,
                bag: rightDark,
                menu: rightDark,
              }
            : {
                leftPill: leftDark,
                rightPill: rightDark,
                search: samplePointIsDark(desktopSearchBtnRef.current, cachedPoints?.search),
                bag: samplePointIsDark(desktopBagBtnRef.current, cachedPoints?.bag),
                menu: samplePointIsDark(menuBtnRef.current, cachedPoints?.menu),
              };
        setDesktopTone((prev) => (sameObj(prev, next) ? prev : next));
      } else {
        const d = dockRefsRef.current;
        const next = {
          dockPill: samplePointIsDark(d.dockPill, cachedPoints?.dockPill),
          home: samplePointIsDark(d.home, cachedPoints?.home),
          catalog: samplePointIsDark(d.catalog, cachedPoints?.catalog),
          bag: samplePointIsDark(d.bag, cachedPoints?.bag),
          menu: samplePointIsDark(d.menu || menuBtnRef.current, cachedPoints?.menu),
          searchOrb: samplePointIsDark(d.searchOrb, cachedPoints?.searchOrb),
        };
        setDockTone((prev) => (sameObj(prev, next) ? prev : next));
      }
    };
    const schedule = () => {
      const elapsed = performance.now() - lastRun;
      if (elapsed >= SAMPLE_INTERVAL_MS) {
        if (!rafId) rafId = requestAnimationFrame(() => updateContrast(false));
      } else {
        clearTimeout(trailingTimer);
        trailingTimer = setTimeout(() => {
          if (!rafId) rafId = requestAnimationFrame(() => updateContrast(false));
        }, SAMPLE_INTERVAL_MS - elapsed);
      }
    };
    const scheduleRemeasure = () => {
      cachedPoints = null;
      if (!rafId) rafId = requestAnimationFrame(() => updateContrast(true));
    };
    setScrolled(lastScrolled);
    updateContrast(true);
    const settleTimer = setTimeout(() => updateContrast(true), 120);
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', scheduleRemeasure, { passive: true });
    window.addEventListener('silo:hero-reveal', scheduleRemeasure);
    return () => {
      clearTimeout(settleTimer);
      clearTimeout(trailingTimer);
      if (rafId) cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', scheduleRemeasure);
      window.removeEventListener('silo:hero-reveal', scheduleRemeasure);
    };
  }, [location.pathname, location.search, isDesktop]);

  useLayoutEffect(() => {
    if (hasPlayedHeaderIntro || !isDesktop || location.pathname !== '/') return;
    hasPlayedHeaderIntro = true;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    [leftPillRef.current, rightPillRef.current].filter(Boolean).forEach((el, i) => {
      el.animate(
        [
          { transform: 'translateY(-14px) scale(0.94)', opacity: 0 },
          { transform: 'translateY(0px) scale(1)', opacity: 1 },
        ],
        { duration: 620, delay: i * 70, easing: 'cubic-bezier(0.14, 0.82, 0.2, 1)', fill: 'backwards' }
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

  useEffect(() => {
    if (!isDesktop || typeof window === 'undefined') return undefined;
    const measure = () => setDesktopOrbTravelPx(Math.min(460, Math.max(220, window.innerWidth - 396)));
    measure();
    window.addEventListener('resize', measure, { passive: true });
    return () => window.removeEventListener('resize', measure);
  }, [isDesktop]);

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
      if (restoreFocus) requestAnimationFrame(() => restoreSearchFocus());
    },
    [restoreSearchFocus]
  );

  const toggleMenu = useCallback(() => {
    if (menuOpen) {
      setMenuOpen(false);
      return;
    }
    setSearchOpen(false);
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

  useEffect(() => {
    setMenuOpen(false);
    setSearchOpen(false);
  }, [location.pathname, location.search]);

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
      if (e.key === 'Escape' && searchOpen) closeSearch(true);
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [searchOpen, closeSearch]);

  useEffect(() => {
    if (!searchOpen) return undefined;
    searchPrevFocusRef.current = document.activeElement;
    const releaseScroll = lockScroll();
    const raf = requestAnimationFrame(() => {
      if (isDesktop) searchInputRef.current?.focus();
      else mobileSearchInputRef.current?.focus();
    });
    const onKeyDown = (e) => {
      if (e.key !== 'Tab') return;
      const container = isDesktop ? searchSlotRef.current : mobileSearchPanelRef.current;
      if (!container) return;
      const focusables = Array.from(container.querySelectorAll(FOCUSABLE_SELECTOR)).filter(
        (el) => el.offsetParent !== null
      );
      if (focusables.length === 0) return e.preventDefault();
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (e.shiftKey && (document.activeElement === first || !container.contains(document.activeElement))) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && (document.activeElement === last || !container.contains(document.activeElement))) {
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

  useEffect(() => {
    if (!menuOpen) return undefined;
    menuPrevFocusRef.current = document.activeElement;
    const releaseScroll = lockScroll();
    const raf = requestAnimationFrame(() => menuBtnRef.current?.focus());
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
      if (focusables.length === 0) return e.preventDefault();
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (e.shiftKey && (document.activeElement === first || !focusables.includes(document.activeElement))) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && (document.activeElement === last || !focusables.includes(document.activeElement))) {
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
      if (prev && typeof prev.focus === 'function' && document.body.contains(prev)) prev.focus();
    };
  }, [menuOpen, lockScroll]);

  useEffect(() => {
    if (!searchOpen) return undefined;
    const trimmed = query.trim();
    setCmdActiveIndex(0);
    if (!trimmed) {
      setResults([]);
      setSearching(false);
      return undefined;
    }
    setSearching(true);
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const res = await api.get(`/api/products.php?search=${encodeURIComponent(trimmed)}`, {
          signal: controller.signal,
        });
        setResults((res.products || []).slice(0, 5));
      } catch (err) {
        if (err?.name !== 'AbortError') setResults([]);
      } finally {
        if (!controller.signal.aborted) setSearching(false);
      }
    }, 180);
    return () => {
      controller.abort();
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

  const currentCat = (new URLSearchParams(location.search).get('category') || '').toLowerCase();
  const isNavActive = (match) => {
    if (match === 'home') return location.pathname === '/';
    if (match === 'cart') return location.pathname === '/cart';
    if (location.pathname !== '/products') return false;
    return match === 'all' ? !currentCat : currentCat === match;
  };

  const instantSearch = searchInstant || reduceMotion;
  const leftPillDark = desktopTone.leftPill && !menuOpen;
  const rightPillDark = desktopTone.rightPill && !menuOpen;
  const searchIconDark = desktopTone.search && !menuOpen && !searchOpen;
  const bagIconDark = desktopTone.bag && !menuOpen;
  const menuCircleDark = desktopTone.menu && !menuOpen;

  const handleCommand = useCallback(
    (cmd) => {
      setSearchOpen(false);
      if (cmd.action === 'craft-spec') {
        openDrawer();
      } else if (cmd.to) {
        navigate(cmd.to);
      }
    },
    [openDrawer, navigate]
  );

  const handlePaletteKeyDown = useCallback(
    (e) => {
      const items = query.trim() ? results : QUICK_COMMANDS;
      if (items.length === 0) return;
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setCmdActiveIndex((prev) => (prev + 1) % items.length);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setCmdActiveIndex((prev) => (prev - 1 + items.length) % items.length);
      } else if (e.key === 'Enter' && cmdActiveIndex >= 0 && items[cmdActiveIndex]) {
        const picked = items[cmdActiveIndex];
        if (!query.trim()) {
          e.preventDefault();
          handleCommand(picked);
        } else if (picked?.product_id) {
          e.preventDefault();
          setSearchOpen(false);
          navigate(`/products/${picked.product_id}`);
        }
      }
    },
    [query, results, cmdActiveIndex, handleCommand, navigate]
  );

  const renderSearchResults = () => (
    <HeaderSearchResults
      searching={searching}
      results={results}
      query={query}
      reduceMotion={reduceMotion}
      activeIndex={cmdActiveIndex}
      onSelectResult={() => setSearchOpen(false)}
      onSubmit={handleSearchSubmit}
      onCommand={handleCommand}
      onClose={() => closeSearch(true)}
    />
  );

  return (
    <>
      {isDesktop && (
        <div
          aria-hidden="true"
          data-surface-sample-ignore
          className={`header-blur-veil no-print pointer-events-none fixed inset-x-0 top-0 z-40 h-21 ${
            scrolled ? 'opacity-100' : 'opacity-0'
          }`}
        />
      )}

      <a
        href="#main-content"
        className="sr-only fixed left-4 top-3 z-240 rounded-full bg-brand px-4 py-2.5 text-[14px] font-semibold text-white focus:not-sr-only"
      >
        Skip to main content
      </a>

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
            className="no-print fixed inset-0 z-105 bg-black/18 backdrop-blur-[4px]"
          />
        )}
      </AnimatePresence>

      <HeaderMenuOverlay
        menuOpen={menuOpen}
        menuRef={menuRef}
        isDesktop={isDesktop}
        hoveredNav={hoveredNav}
        setHoveredNav={setHoveredNav}
        isNavActive={isNavActive}
        cartCount={cartCount}
        isAuthenticated={isAuthenticated}
        isAdmin={isAdmin}
        isStaff={isStaff}
        roleName={roleName}
        user={user}
        reduceMotion={reduceMotion}
        onClose={() => setMenuOpen(false)}
        onLogout={handleLogout}
      />

      {isDesktop && (
        <header data-surface-sample-ignore className="no-print pointer-events-none fixed inset-x-0 top-0 z-150">
          <nav ref={navRef} aria-label="Main navigation" className="wrap flex items-center justify-between gap-3 pt-4">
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
              <span className="font-display text-[15px] font-semibold tracking-[-0.03em] whitespace-nowrap">Silo</span>
            </Link>

            <div
              ref={rightPillRef}
              className="pointer-events-auto relative flex h-13 shrink-0 items-center gap-1 rounded-full p-1"
            >
              <motion.div
                aria-hidden="true"
                animate={{ opacity: menuOpen ? 0 : 1, scale: menuOpen ? 0.92 : 1 }}
                transition={reduceMotion ? { duration: 0.12 } : SPRING_LIQUID_CLOSE}
                className={`${
                  rightPillDark ? 'liquid-pill-dark' : 'liquid-pill'
                } pointer-events-none absolute inset-0 rounded-full transition-[background-color,border-color,box-shadow] duration-250 ease-out`}
              />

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
                      <motion.button
                        key="desktop-detached-search-orb"
                        type="button"
                        onClick={handleSearchSubmit}
                        aria-label="Submit search"
                        whileTap={reduceMotion ? undefined : { scale: 0.9 }}
                        initial={instantSearch ? { opacity: 1, scale: 1, x: 0 } : { opacity: 0.72, scale: 0.78, x: desktopOrbTravelPx * 0.72 }}
                        animate={{ opacity: 1, scale: 1, x: 0 }}
                        exit={
                          reduceMotion
                            ? { opacity: 0, transition: { duration: 0.12 } }
                            : { opacity: 0, scale: 0.78, x: desktopOrbTravelPx * 0.56, transition: SPRING_DOCK_CLOSE }
                        }
                        transition={instantSearch ? { duration: 0 } : SPRING_DOCK_ORB}
                        className="liquid-glass-panel btn-press pointer-events-auto flex h-13 w-13 shrink-0 items-center justify-center rounded-full text-ink"
                      >
                        <Search className="h-4.5 w-4.5" strokeWidth={2} aria-hidden="true" />
                      </motion.button>

                      <motion.div
                        key="desktop-search-shell"
                        initial={
                          instantSearch
                            ? { opacity: 1, scale: 1, clipPath: 'inset(0% 0% 0% 0% round 9999px)' }
                            : { opacity: 0.45, scale: 0.9, clipPath: 'inset(0% 0% 0% 82% round 9999px)' }
                        }
                        animate={{ opacity: 1, scale: 1, clipPath: 'inset(0% 0% 0% 0% round 9999px)' }}
                        exit={
                          reduceMotion
                            ? { opacity: 0, transition: { duration: 0.12 } }
                            : { opacity: 0, scale: 0.92, clipPath: 'inset(0% 0% 0% 82% round 9999px)', transition: SPRING_DOCK_CLOSE }
                        }
                        transition={instantSearch ? { duration: 0 } : SPRING_DOCK_EXPAND}
                        className="liquid-glass-panel origin-right pointer-events-auto flex h-13 w-[min(460px,calc(100vw-396px))] items-center gap-2 rounded-full pl-5 pr-13"
                      >
                        <form onSubmit={handleSearchSubmit} role="search" className="flex h-full min-w-0 flex-1 items-center gap-2">
                          <input
                            ref={searchInputRef}
                            type="search"
                            value={query}
                            onChange={(e) => setQuery(e.target.value)}
                            onKeyDown={handlePaletteKeyDown}
                            placeholder="Search devices or jump to tools..."
                            aria-label="Search catalog or run command"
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
                  {searchOpen && (
                    <motion.div
                      key="desktop-search-results"
                      initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -14, scale: 0.93 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={
                        reduceMotion
                          ? { opacity: 0, transition: { duration: 0.12 } }
                          : { opacity: 0, y: -8, scale: 0.96, transition: { duration: 0.18, ease: EASE_OUT } }
                      }
                      transition={reduceMotion ? { duration: 0.14 } : SPRING_LIQUID_POP}
                      data-lenis-prevent
                      className="liquid-glass-panel origin-top-right absolute -right-1 top-14.5 max-h-[calc(100dvh-96px)] w-[min(520px,calc(100vw-336px))] overflow-y-auto rounded-3xl p-3"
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
                    searchIconDark ? 'text-white hover:bg-white/[0.14]' : 'text-ink hover:bg-black/[0.06]'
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
                  bagIconDark ? 'text-white hover:bg-white/[0.14]' : 'text-ink hover:bg-black/[0.06]'
                } ${menuOpen ? 'pointer-events-none scale-75 opacity-0' : 'opacity-100'}`}
              >
                <ShoppingBag className="h-4.5 w-4.5" strokeWidth={1.85} />
                {cartCount > 0 && (
                  <span className="tabular-nums absolute right-1 top-1 flex h-4.25 min-w-4.25 items-center justify-center rounded-full bg-brand px-1 text-[10px] font-semibold leading-none text-white">
                    {cartCount > 99 ? '99+' : cartCount}
                  </span>
                )}
              </button>

              <div className="relative z-20 flex h-11 w-11 items-center justify-center">
                <motion.button
                  ref={menuBtnRef}
                  type="button"
                  onClick={toggleMenu}
                  whileTap={reduceMotion ? undefined : { scale: 0.88 }}
                  transition={SPRING_DOCK_ORB}
                  aria-label={menuOpen ? 'Close menu' : 'Open menu'}
                  aria-expanded={menuOpen}
                  className={`relative z-10 flex h-11 w-11 items-center justify-center rounded-full transition-[opacity,background-color,color] duration-200 ${
                    menuCircleDark ? 'bg-white text-ink hover:bg-canvas' : 'bg-ink text-white hover:bg-ink-hover'
                  }`}
                >
                  <MorphingMenuBars open={menuOpen} reduceMotion={reduceMotion} />
                </motion.button>
              </div>
            </div>
          </nav>
        </header>
      )}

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
