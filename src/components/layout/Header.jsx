import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  ArrowUpRight,
  LogOut,
  Search,
  ShieldCheck,
  ShoppingBag,
  Smartphone,
  User,
  X,
} from 'lucide-react';
import { api } from '../../lib/api';
import {
  EASE_DRAWER,
  EASE_OUT,
  SPRING_LIQUID,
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
  { to: '/', label: 'Home', match: 'home' },
  { to: '/products?category=phones', label: 'Phones', match: 'phones' },
  { to: '/products?category=watches', label: 'Watches & Accessories', match: 'watches' },
  { to: '/products', label: 'All devices', match: 'all' },
];

const FOCUSABLE_SELECTOR = [
  'a[href]',
  'button:not([disabled])',
  'input:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
].join(', ');

export function Header() {
  const { user, isAuthenticated, isAdmin, cartCount, logout } = useAuth();
  const { openCart } = useMiniCart();
  const { lockScroll } = useLenisContext();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const reduceMotion = useReducedMotion();

  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchInstant, setSearchInstant] = useState(false);
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [searching, setSearching] = useState(false);

  const searchPanelRef = useRef(null);
  const searchInputRef = useRef(null);
  const searchTriggerRef = useRef(null);
  const searchPrevFocusRef = useRef(null);
  const menuRef = useRef(null);
  const menuTriggerRef = useRef(null);
  const menuCloseBtnRef = useRef(null);

  const restoreSearchFocus = useCallback(() => {
    const prev = searchPrevFocusRef.current;
    searchPrevFocusRef.current = null;
    if (prev && prev !== document.body && typeof prev.focus === 'function' && document.body.contains(prev)) {
      prev.focus();
    } else {
      searchTriggerRef.current?.focus();
    }
  }, []);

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
        setSearchOpen(false);
        restoreSearchFocus();
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [searchOpen, restoreSearchFocus]);

  // Search focus + scroll lock + Tab trap
  useEffect(() => {
    if (!searchOpen) return undefined;
    searchPrevFocusRef.current = document.activeElement;
    const releaseScroll = lockScroll();
    const raf = requestAnimationFrame(() => searchInputRef.current?.focus());

    const onKeyDown = (e) => {
      if (e.key !== 'Tab' || !searchPanelRef.current) return;
      const focusables = Array.from(
        searchPanelRef.current.querySelectorAll(FOCUSABLE_SELECTOR)
      ).filter((el) => el.offsetParent !== null);
      if (focusables.length === 0) {
        e.preventDefault();
        return;
      }
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (e.shiftKey) {
        if (document.activeElement === first || !searchPanelRef.current.contains(document.activeElement)) {
          e.preventDefault();
          last.focus();
        }
      } else if (document.activeElement === last || !searchPanelRef.current.contains(document.activeElement)) {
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
  }, [searchOpen, lockScroll]);

  // Full-screen menu focus + scroll lock + Tab trap
  useEffect(() => {
    if (!menuOpen) return undefined;
    menuTriggerRef.current = document.activeElement;
    const releaseScroll = lockScroll();

    const raf = requestAnimationFrame(() => {
      if (menuCloseBtnRef.current) {
        menuCloseBtnRef.current.focus();
      } else {
        menuRef.current?.focus();
      }
    });

    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        setMenuOpen(false);
        return;
      }
      if (e.key !== 'Tab' || !menuRef.current) return;
      const focusables = Array.from(menuRef.current.querySelectorAll(FOCUSABLE_SELECTOR)).filter(
        (el) => el.offsetParent !== null
      );
      if (focusables.length === 0) {
        e.preventDefault();
        return;
      }
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (e.shiftKey) {
        if (document.activeElement === first || !menuRef.current.contains(document.activeElement)) {
          e.preventDefault();
          last.focus();
        }
      } else if (document.activeElement === last || !menuRef.current.contains(document.activeElement)) {
        e.preventDefault();
        first.focus();
      }
    };

    document.addEventListener('keydown', onKeyDown);
    return () => {
      cancelAnimationFrame(raf);
      document.removeEventListener('keydown', onKeyDown);
      releaseScroll();
      const prev = menuTriggerRef.current;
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
    if (location.pathname !== '/products') return false;
    if (match === 'all') return !currentCat;
    return currentCat === match;
  };

  const instantSearch = searchInstant || reduceMotion;

  return (
    <>
      {/* Zero-background progressive top-edge blur veil (sibling so fixed overlays are never clipped) */}
      <div
        aria-hidden="true"
        className="header-blur-veil no-print pointer-events-none fixed inset-x-0 top-0 z-40 h-[84px]"
      />

      {/* Skip link */}
      <a
        href="#main-content"
        className="sr-only fixed left-4 top-3 z-[240] rounded-full bg-brand px-4 py-2.5 text-[14px] font-semibold text-white focus:not-sr-only"
      >
        Skip to main content
      </a>

      {/* Floating Two-Pill Transparent Header (no background bar) */}
      <header className="no-print pointer-events-none fixed inset-x-0 top-0 z-50">
        <nav
          aria-label="Main navigation"
          className="wrap flex items-center justify-between gap-3 pt-3.5 sm:pt-4"
        >
          {/* Left Separate Pill — Logo */}
          <Link
            to="/"
            className="liquid-pill btn-press pointer-events-auto flex h-[52px] shrink-0 items-center gap-2.5 rounded-full px-4 text-ink transition-opacity duration-200 sm:px-5"
          >
            <BrandMark className="h-[20px] w-[20px]" />
            <span className="font-display text-[15px] font-semibold tracking-[-0.025em] whitespace-nowrap">
              The Mobile Store
            </span>
          </Link>

          {/* Right Separate Pill — Search, Bag, Full-Screen Menu */}
          <div
            className={`liquid-pill pointer-events-auto flex h-[52px] shrink-0 items-center gap-0.5 rounded-full p-1 transition-opacity duration-150 ${
              searchOpen ? 'pointer-events-none opacity-0' : 'opacity-100'
            }`}
          >
            <button
              ref={searchTriggerRef}
              type="button"
              onClick={() => {
                setSearchInstant(false);
                setMenuOpen(false);
                setSearchOpen(true);
              }}
              aria-label="Search catalog"
              aria-expanded={searchOpen}
              className="btn-press flex h-11 w-11 items-center justify-center rounded-full text-ink hover:bg-black/[0.06]"
            >
              <Search className="h-[18px] w-[18px]" strokeWidth={1.85} />
            </button>

            <button
              type="button"
              onClick={openCart}
              aria-label={`Open bag${cartCount > 0 ? `, ${cartCount} items` : ''}`}
              className="btn-press relative flex h-11 w-11 items-center justify-center rounded-full text-ink hover:bg-black/[0.06]"
            >
              <ShoppingBag className="h-[18px] w-[18px]" strokeWidth={1.85} />
              {cartCount > 0 && (
                <span className="tabular-nums absolute right-1 top-1 flex h-[17px] min-w-[17px] items-center justify-center rounded-full bg-brand px-1 text-[10px] font-semibold leading-none text-white">
                  {cartCount > 99 ? '99+' : cartCount}
                </span>
              )}
            </button>

            <button
              ref={menuTriggerRef}
              type="button"
              onClick={() => setMenuOpen(true)}
              aria-label="Open menu"
              aria-expanded={menuOpen}
              className="btn-press flex h-11 items-center gap-2 rounded-full bg-ink px-3.5 text-white hover:bg-ink-hover sm:px-4"
            >
              <span className="flex h-3 w-4 flex-col justify-between" aria-hidden="true">
                <span className="block h-[1.5px] w-full rounded-full bg-current" />
                <span className="block h-[1.5px] w-full rounded-full bg-current" />
              </span>
              <span className="hidden text-[13px] font-semibold tracking-[-0.01em] sm:inline">
                Menu
              </span>
            </button>
          </div>
        </nav>
      </header>

      {/* Bouncy Liquid Glass Expanding Search Bar (outside header so backdrop-filter never clips fixed layers) */}
      <AnimatePresence>
        {searchOpen && (
          <>
            <motion.div
              key="search-scrim"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0, transition: { duration: 0.16, ease: EASE_OUT } }}
              transition={{ duration: instantSearch ? 0 : 0.22, ease: EASE_OUT }}
              onClick={() => {
                setSearchOpen(false);
                restoreSearchFocus();
              }}
              className="no-print fixed inset-0 z-[105] bg-black/18 backdrop-blur-[6px]"
            />

            <div className="no-print pointer-events-none fixed inset-x-0 top-0 z-[110]">
              <div className="wrap flex justify-end pt-3.5 sm:pt-4">
                <div
                  ref={searchPanelRef}
                  role="dialog"
                  aria-modal="true"
                  aria-label="Search catalog"
                  tabIndex={-1}
                  data-lenis-prevent
                  className="pointer-events-auto flex max-h-[calc(100dvh-28px)] w-full flex-col outline-none sm:w-[560px]"
                >
                  {/* Expanding Liquid Glass Capsule (GPU clip-path + elastic spring scale; zero text stretch) */}
                  <motion.form
                    key="search-capsule"
                    onSubmit={handleSearchSubmit}
                    role="search"
                    initial={
                      instantSearch
                        ? { opacity: 1, scale: 1, clipPath: 'inset(0% 0% 0% 0% round 9999px)' }
                        : {
                            opacity: 0.55,
                            scale: 0.9,
                            clipPath: 'inset(0% 0% 0% 72% round 9999px)',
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
                            scale: 0.93,
                            clipPath: 'inset(0% 0% 0% 72% round 9999px)',
                            transition: { duration: 0.2, ease: EASE_OUT },
                          }
                    }
                    transition={instantSearch ? { duration: 0 } : SPRING_LIQUID}
                    className="liquid-glass-panel origin-right flex h-[52px] shrink-0 items-center gap-2 rounded-full pl-4 pr-1"
                  >
                    <Search className="h-[18px] w-[18px] shrink-0 text-ink-muted" strokeWidth={1.85} />
                    <input
                      ref={searchInputRef}
                      type="search"
                      value={query}
                      onChange={(e) => setQuery(e.target.value)}
                      placeholder="Search phones, watches, or brands..."
                      aria-label="Search catalog"
                      className="h-full min-w-0 flex-1 bg-transparent text-[15px] text-ink placeholder:text-ink-subtle focus:outline-none [&::-webkit-search-cancel-button]:hidden [&::-webkit-search-decoration]:hidden"
                    />
                    <span className="hidden rounded-full border border-black/[0.08] bg-black/[0.04] px-2 py-0.5 text-[11px] font-medium text-ink-muted sm:inline-flex">
                      Esc
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        if (query.trim().length > 0) {
                          setQuery('');
                          searchInputRef.current?.focus();
                        } else {
                          setSearchOpen(false);
                          restoreSearchFocus();
                        }
                      }}
                      aria-label={query.trim().length > 0 ? 'Clear search' : 'Close search'}
                      className="btn-press flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-ink hover:bg-black/[0.07]"
                    >
                      <span
                        className="t-icon-swap h-[18px] w-[18px]"
                        data-state={query.trim().length > 0 ? 'b' : 'a'}
                      >
                        <span className="t-icon" data-icon="a">
                          <X className="h-[18px] w-[18px]" strokeWidth={1.9} />
                        </span>
                        <span className="t-icon" data-icon="b">
                          <X className="h-[16px] w-[16px] text-brand" strokeWidth={2.2} />
                        </span>
                      </span>
                    </button>
                  </motion.form>

                  {/* Detached Liquid Glass Results Sheet */}
                  <AnimatePresence>
                    {query.trim().length > 0 && (
                      <motion.div
                        key="search-results"
                        initial={
                          reduceMotion
                            ? { opacity: 0 }
                            : { opacity: 0, y: -10, scale: 0.96 }
                        }
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={
                          reduceMotion
                            ? { opacity: 0, transition: { duration: 0.12 } }
                            : {
                                opacity: 0,
                                y: -6,
                                scale: 0.97,
                                transition: { duration: 0.16, ease: EASE_OUT },
                              }
                        }
                        transition={reduceMotion ? { duration: 0.14 } : SPRING_LIQUID_POP}
                        className="liquid-glass-panel origin-top mt-2.5 overflow-y-auto rounded-[24px] p-3"
                        data-lenis-prevent
                      >
                        {searching ? (
                          <p className="px-3 py-4 text-[13px] text-ink-muted">Searching catalog...</p>
                        ) : results.length === 0 ? (
                          <p className="px-3 py-4 text-[14px] text-ink-muted">
                            No matches for &ldquo;{query.trim()}&rdquo;. Press Enter to browse all
                            devices.
                          </p>
                        ) : (
                          <ul className="space-y-1">
                            {results.map((item, idx) => (
                              <motion.li
                                key={item.product_id}
                                initial={
                                  reduceMotion
                                    ? { opacity: 0 }
                                    : { opacity: 0, y: 6, filter: 'blur(2px)' }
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
                            onClick={() => {
                              setSearchOpen(false);
                              restoreSearchFocus();
                            }}
                            className="btn-press inline-flex min-h-[44px] items-center rounded-full px-3 text-[13px] font-medium text-ink-muted hover:bg-black/[0.05] hover:text-ink"
                          >
                            Close
                          </button>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </div>
            </div>
          </>
        )}
      </AnimatePresence>

      {/* Fluid Full-Screen Liquid Glass Menu (iris expansion from top-right pill) */}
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
                : { clipPath: 'circle(24px at calc(100% - 56px) 42px)', opacity: 0.9 }
            }
            animate={
              reduceMotion
                ? { opacity: 1 }
                : { clipPath: 'circle(155% at calc(100% - 56px) 42px)', opacity: 1 }
            }
            exit={
              reduceMotion
                ? { opacity: 0, transition: { duration: 0.16, ease: EASE_OUT } }
                : {
                    clipPath: 'circle(24px at calc(100% - 56px) 42px)',
                    opacity: 0.15,
                    transition: { duration: 0.34, ease: EASE_OUT },
                  }
            }
            transition={
              reduceMotion
                ? { duration: 0.18, ease: EASE_OUT }
                : { duration: 0.56, ease: EASE_DRAWER }
            }
            className="liquid-menu-surface no-print fixed inset-0 z-[140] flex flex-col overflow-y-auto text-ink outline-none"
          >
            {/* Top Bar — matches resting floating pills pixel-for-pixel */}
            <div className="wrap flex shrink-0 items-center justify-between pt-3.5 sm:pt-4">
              <Link
                to="/"
                onClick={() => setMenuOpen(false)}
                className="liquid-pill btn-press flex h-[52px] items-center gap-2.5 rounded-full px-4 text-ink sm:px-5"
              >
                <BrandMark className="h-[20px] w-[20px]" />
                <span className="font-display text-[15px] font-semibold tracking-[-0.025em]">
                  The Mobile Store
                </span>
              </Link>

              <button
                ref={menuCloseBtnRef}
                type="button"
                onClick={() => setMenuOpen(false)}
                aria-label="Close menu"
                className="btn-press flex h-[52px] w-[52px] items-center justify-center rounded-full bg-ink text-white hover:bg-ink-hover"
              >
                <X className="h-5 w-5" strokeWidth={1.9} />
              </button>
            </div>

            {/* Editorial Menu Body */}
            <div className="wrap flex flex-1 flex-col justify-center py-10 sm:py-14">
              <div className="grid grid-cols-1 items-start gap-12 lg:grid-cols-12 lg:items-end lg:gap-16">
                {/* Col 1–7: Primary Navigation */}
                <ul className="menu-primary-list space-y-1 sm:space-y-2 lg:col-span-7">
                  {PRIMARY_NAV.map((item, idx) => {
                    const active = isNavActive(item.match);
                    return (
                      <motion.li
                        key={item.to}
                        initial={
                          reduceMotion
                            ? { opacity: 0 }
                            : { opacity: 0, y: 16, filter: 'blur(4px)' }
                        }
                        animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
                        exit={{ opacity: 0, transition: { duration: 0.14, ease: EASE_OUT } }}
                        transition={{
                          duration: reduceMotion ? 0.16 : 0.42,
                          delay: reduceMotion ? 0 : 0.08 + idx * 0.045,
                          ease: EASE_OUT,
                        }}
                      >
                        <Link
                          to={item.to}
                          onClick={() => setMenuOpen(false)}
                          aria-current={active ? 'page' : undefined}
                          className={`menu-primary-link font-display inline-flex min-h-[56px] items-center gap-4 text-[clamp(2rem,4.8vw,4rem)] font-semibold leading-[1.08] tracking-[-0.03em] transition-[color,opacity,transform] duration-200 ease-[var(--ease-out)] ${
                            active ? 'text-brand' : 'text-ink'
                          }`}
                        >
                          <span>{item.label}</span>
                          {active && (
                            <span
                              aria-hidden="true"
                              className="h-2.5 w-2.5 rounded-full bg-brand"
                            />
                          )}
                        </Link>
                      </motion.li>
                    );
                  })}

                  <motion.li
                    initial={
                      reduceMotion
                        ? { opacity: 0 }
                        : { opacity: 0, y: 16, filter: 'blur(4px)' }
                    }
                    animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
                    exit={{ opacity: 0, transition: { duration: 0.14, ease: EASE_OUT } }}
                    transition={{
                      duration: reduceMotion ? 0.16 : 0.42,
                      delay: reduceMotion ? 0 : 0.08 + PRIMARY_NAV.length * 0.045,
                      ease: EASE_OUT,
                    }}
                  >
                    <Link
                      to="/cart"
                      onClick={() => setMenuOpen(false)}
                      className="menu-primary-link font-display inline-flex min-h-[56px] items-center gap-4 text-[clamp(2rem,4.8vw,4rem)] font-semibold leading-[1.08] tracking-[-0.03em] text-ink transition-[color,opacity,transform] duration-200 ease-[var(--ease-out)]"
                    >
                      <span>Shopping bag</span>
                      {cartCount > 0 && (
                        <span className="tabular-nums rounded-full bg-brand px-3 py-1 font-sans text-[14px] font-semibold tracking-normal text-white">
                          {cartCount}
                        </span>
                      )}
                    </Link>
                  </motion.li>
                </ul>

                {/* Col 8–12: Account & Store Info */}
                <motion.div
                  initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, transition: { duration: 0.14, ease: EASE_OUT } }}
                  transition={{
                    duration: reduceMotion ? 0.16 : 0.38,
                    delay: reduceMotion ? 0 : 0.22,
                    ease: EASE_OUT,
                  }}
                  className="border-t border-black/[0.12] pt-8 lg:col-span-5"
                >
                  {isAuthenticated ? (
                    <div>
                      <p className="text-[16px] font-semibold text-ink">{user?.full_name}</p>
                      <p className="mt-0.5 text-[14px] text-ink-muted">{user?.email}</p>

                      <div className="mt-6 grid grid-cols-2 gap-1">
                        {isAdmin && (
                          <Link
                            to="/admin"
                            onClick={() => setMenuOpen(false)}
                            className="col-span-2 flex min-h-[44px] items-center gap-2 rounded-[12px] bg-brand-soft px-3.5 text-[14px] font-semibold text-brand hover:bg-brand/15"
                          >
                            <ShieldCheck className="h-4 w-4" />
                            Admin panel
                          </Link>
                        )}
                        <Link
                          to="/profile"
                          onClick={() => setMenuOpen(false)}
                          className="flex min-h-[44px] items-center gap-2 rounded-[12px] px-3 text-[15px] font-medium text-ink hover:bg-black/[0.05]"
                        >
                          <User className="h-4 w-4 text-ink-muted" />
                          Profile
                        </Link>
                        <Link
                          to="/profile?tab=orders"
                          onClick={() => setMenuOpen(false)}
                          className="flex min-h-[44px] items-center rounded-[12px] px-3 text-[15px] font-medium text-ink hover:bg-black/[0.05]"
                        >
                          Orders
                        </Link>
                        <Link
                          to="/profile?tab=returns"
                          onClick={() => setMenuOpen(false)}
                          className="flex min-h-[44px] items-center rounded-[12px] px-3 text-[15px] font-medium text-ink hover:bg-black/[0.05]"
                        >
                          Returns
                        </Link>
                        <Link
                          to="/profile?tab=wishlist"
                          onClick={() => setMenuOpen(false)}
                          className="flex min-h-[44px] items-center rounded-[12px] px-3 text-[15px] font-medium text-ink hover:bg-black/[0.05]"
                        >
                          Wishlist
                        </Link>
                      </div>

                      <button
                        type="button"
                        onClick={handleLogout}
                        className="btn-press mt-4 inline-flex min-h-[44px] items-center gap-2 rounded-full px-3 text-[14px] font-medium text-danger hover:bg-danger-soft"
                      >
                        <LogOut className="h-4 w-4" />
                        Sign out
                      </button>
                    </div>
                  ) : (
                    <div>
                      <p className="text-[15px] font-medium text-ink-muted">
                        Track orders, manage returns, and save your favorite configurations.
                      </p>
                      <div className="mt-5 flex flex-wrap gap-3">
                        <Link
                          to="/login"
                          onClick={() => setMenuOpen(false)}
                          className="btn-press inline-flex min-h-[48px] items-center justify-center rounded-full bg-ink px-7 text-[15px] font-semibold text-white hover:bg-ink-hover"
                        >
                          Sign in
                        </Link>
                        <Link
                          to="/register"
                          onClick={() => setMenuOpen(false)}
                          className="btn-press inline-flex min-h-[48px] items-center justify-center rounded-full border border-line-strong bg-surface px-7 text-[15px] font-medium text-ink hover:bg-surface-sunk"
                        >
                          Create account
                        </Link>
                      </div>
                    </div>
                  )}

                  <div className="mt-10 flex flex-wrap items-center justify-between gap-4 border-t border-black/[0.1] pt-5 text-[13px] text-ink-muted">
                    <Link
                      to="/policies"
                      onClick={() => setMenuOpen(false)}
                      className="inline-flex min-h-[44px] items-center font-medium text-ink"
                    >
                      <span className="link-underline link-underline-visible">Policies &amp; returns</span>
                    </Link>
                    <span>Free insured delivery from ₹1,999</span>
                  </div>
                </motion.div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
