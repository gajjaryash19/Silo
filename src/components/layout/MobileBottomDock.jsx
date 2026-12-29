import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { Home, LayoutGrid, Search, ShoppingBag, X } from 'lucide-react';
import {
  EASE_OUT,
  SPRING_DOCK_CLOSE,
  SPRING_DOCK_EXPAND,
  SPRING_DOCK_ORB,
  SPRING_ICON_MORPH,
  SPRING_LIQUID_POP,
  SPRING_TAB,
  gsap,
  useGSAP,
} from '@/utils/animations';

function MorphingDockMenuBars({ open, reduceMotion }) {
  const spring = reduceMotion ? { duration: 0.12 } : SPRING_ICON_MORPH;
  return (
    <span className="relative block h-4 w-4" aria-hidden="true">
      <motion.span
        animate={open ? { y: 0, rotate: 45, scaleX: 0.9375 } : { y: -2.75, rotate: 0, scaleX: 1 }}
        transition={spring}
        style={{ top: '50%', left: '50%', x: '-50%', marginTop: '-0.75px' }}
        className="absolute block h-[1.6px] w-4 rounded-full bg-current"
      />
      <motion.span
        animate={open ? { y: 0, rotate: -45, scaleX: 0.9375 } : { y: 2.75, rotate: 0, scaleX: 1 }}
        transition={spring}
        style={{ top: '50%', left: '50%', x: '-50%', marginTop: '-0.75px' }}
        className="absolute block h-[1.6px] w-4 rounded-full bg-current"
      />
    </span>
  );
}

function MorphingDockSearchIcon({ open, reduceMotion }) {
  const spring = reduceMotion ? { duration: 0.12 } : SPRING_ICON_MORPH;
  return (
    <span className="relative flex h-4.75 w-4.75 items-center justify-center" aria-hidden="true">
      <motion.span
        animate={
          open
            ? { opacity: 0, scale: 0.45, rotate: -75 }
            : { opacity: 1, scale: 1, rotate: 0 }
        }
        transition={spring}
        className="absolute inset-0 flex items-center justify-center"
      >
        <Search className="h-4.75 w-4.75" strokeWidth={1.9} />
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
        <X className="h-4.75 w-4.75" strokeWidth={2.05} />
      </motion.span>
    </span>
  );
}

export function MobileDock({
  pathname,
  cartCount,
  openCart,
  menuOpen,
  toggleMenu,
  menuBtnRef,
  searchOpen,
  searchInstant,
  toggleSearch,
  closeSearch,
  searchTriggerRef,
  mobileSearchPanelRef,
  mobileSearchInputRef,
  query,
  setQuery,
  handleSearchSubmit,
  renderSearchResults,
  reduceMotion,
  dockTone,
  onRegisterToneRefs,
}) {
  const rootRef = useRef(null);
  const dockPillRef = useRef(null);
  const homeBtnRef = useRef(null);
  const catalogBtnRef = useRef(null);
  const bagBtnRef = useRef(null);
  const searchOrbRef = useRef(null);
  const sheenRef = useRef(null);
  const [orbTravelPx, setOrbTravelPx] = useState(280);
  const [keyboardInset, setKeyboardInset] = useState(0);

  useEffect(() => {
    onRegisterToneRefs?.({
      dockPill: dockPillRef.current,
      home: homeBtnRef.current,
      catalog: catalogBtnRef.current,
      bag: bagBtnRef.current,
      menu: menuBtnRef.current,
      searchOrb: searchOrbRef.current,
    });
  }, [onRegisterToneRefs, menuBtnRef]);

  // Measure horizontal travel distance from right Search orb to left detached Search icon orb
  useEffect(() => {
    const measure = () => {
      if (!rootRef.current) return;
      const w = rootRef.current.getBoundingClientRect().width;
      // inner width minus left padding (12) minus right padding (12) minus orb (52)
      setOrbTravelPx(Math.max(180, w - 76));
    };
    measure();
    window.addEventListener('resize', measure, { passive: true });
    return () => window.removeEventListener('resize', measure);
  }, []);

  // Track mobile virtual keyboard height so the bottom-anchored search dock & results stay visible
  useEffect(() => {
    if (typeof window === 'undefined' || !window.visualViewport || !searchOpen) {
      setKeyboardInset(0);
      return undefined;
    }
    const vv = window.visualViewport;
    const sync = () => {
      const inset = Math.max(0, Math.round(window.innerHeight - vv.height - vv.offsetTop));
      setKeyboardInset(inset > 80 ? inset : 0);
    };
    sync();
    vv.addEventListener('resize', sync, { passive: true });
    vv.addEventListener('scroll', sync, { passive: true });
    return () => {
      vv.removeEventListener('resize', sync);
      vv.removeEventListener('scroll', sync);
    };
  }, [searchOpen]);

  // GSAP mount entrance + liquid specular sheen pulse when tapping search
  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        gsap.fromTo(
          '[data-dock-enter]',
          { y: 22, scale: 0.94, autoAlpha: 0 },
          {
            y: 0,
            scale: 1,
            autoAlpha: 1,
            duration: 0.52,
            stagger: 0.06,
            ease: 'back.out(1.45)',
            clearProps: 'transform,opacity,visibility',
          }
        );
      });
      mm.add('(prefers-reduced-motion: reduce)', () => {
        gsap.set('[data-dock-enter]', { clearProps: 'transform,opacity,visibility' });
      });
      return () => mm.revert();
    },
    { scope: rootRef }
  );

  useGSAP(
    () => {
      if (!searchOpen || reduceMotion || !sheenRef.current) return;
      gsap.fromTo(
        sheenRef.current,
        { autoAlpha: 0.85, scale: 0.72 },
        { autoAlpha: 0, scale: 1.55, duration: 0.55, ease: 'power3.out', overwrite: 'auto' }
      );
    },
    { scope: rootRef, dependencies: [searchOpen, reduceMotion] }
  );

  const isHome = pathname === '/';
  const isCatalog = pathname.startsWith('/products');
  const instantSearch = searchInstant || reduceMotion;

  const pillDark = dockTone.dockPill && !menuOpen;
  const searchOrbDark = dockTone.searchOrb && !menuOpen;
  const homeDark = dockTone.home && !menuOpen;
  const catalogDark = dockTone.catalog && !menuOpen;
  const bagDark = dockTone.bag && !menuOpen;
  const menuCircleDark = dockTone.menu && !menuOpen;

  const bottomStyle = {
    bottom: 'max(12px, env(safe-area-inset-bottom))',
    transform: keyboardInset > 0 ? `translate3d(0, -${keyboardInset}px, 0)` : 'translate3d(0, 0, 0)',
  };

  return (
    <div
      ref={rootRef}
      data-surface-sample-ignore
      style={bottomStyle}
      className="no-print pointer-events-none fixed inset-x-0 z-150 px-3 transition-transform duration-200 ease-out sm:hidden"
    >
      {/* Mobile Bottom-Anchored Liquid Glass Results Sheet (rises ABOVE the dock, zero page blur!) */}
      <AnimatePresence>
        {searchOpen && query.trim().length > 0 && (
          <motion.div
            key="mobile-dock-results"
            initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 14, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={
              reduceMotion
                ? { opacity: 0, transition: { duration: 0.12 } }
                : { opacity: 0, y: 10, scale: 0.97, transition: { duration: 0.18, ease: EASE_OUT } }
            }
            transition={reduceMotion ? { duration: 0.14 } : SPRING_LIQUID_POP}
            data-lenis-prevent
            style={{
              maxHeight:
                keyboardInset > 0
                  ? `calc(100dvh - ${keyboardInset + 96}px)`
                  : 'calc(100dvh - 110px)',
            }}
            className={`liquid-glass-panel origin-bottom pointer-events-auto mb-2.5 overflow-y-auto rounded-3xl p-3`}
          >
            {renderSearchResults()}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Dock Row — Resting: [ Dock Pill ]  ( Search ) | Expanded: ( Search ) [ Input Capsule ] ( × ) */}
      <div
        ref={mobileSearchPanelRef}
        role={searchOpen ? 'dialog' : undefined}
        aria-modal={searchOpen ? true : undefined}
        aria-label={searchOpen ? 'Search catalog' : undefined}
        className="relative flex h-14 w-full items-center gap-2.5"
      >
        {/* Dock Pill (Home, Catalog, Bag, Menu) — shrinks/fades smoothly when Search expands OR glass dissolves when Menu opens */}
        <motion.nav
          ref={dockPillRef}
          aria-label="Mobile navigation"
          data-dock-enter
          animate={{
            opacity: searchOpen ? 0 : 1,
            scale: searchOpen ? 0.88 : 1,
            x: searchOpen ? -16 : 0,
          }}
          transition={
            reduceMotion
              ? { duration: 0.12 }
              : searchOpen
                ? SPRING_DOCK_CLOSE
                : SPRING_DOCK_EXPAND
          }
          className={`relative flex h-14 flex-1 items-center justify-between rounded-full p-1 ${
            searchOpen ? 'pointer-events-none' : 'pointer-events-auto'
          }`}
        >
          {/* Adaptive Liquid Glass shell (sibling so backdrop-filter never clips children) */}
          <motion.div
            aria-hidden="true"
            animate={{
              opacity: menuOpen ? 0 : 1,
              scale: menuOpen ? 0.92 : 1,
            }}
            transition={reduceMotion ? { duration: 0.12 } : SPRING_DOCK_CLOSE}
            className={`${
              pillDark ? 'liquid-pill-dark' : 'liquid-pill'
            } pointer-events-none absolute inset-0 rounded-full transition-[background-color,border-color,box-shadow] duration-220 ease-out`}
          />

          {/* Slot 1: Home */}
          <Link
            ref={homeBtnRef}
            to="/"
            onClick={() => setQuery('')}
            tabIndex={menuOpen || searchOpen ? -1 : 0}
            aria-hidden={menuOpen || searchOpen ? true : undefined}
            aria-label="Home"
            aria-current={isHome ? 'page' : undefined}
            className={`btn-press relative z-10 flex h-12 flex-1 items-center justify-center rounded-full transition-[opacity,transform,color] duration-200 ${
              homeDark ? 'text-white' : 'text-ink'
            } ${menuOpen ? 'pointer-events-none scale-75 opacity-0' : 'opacity-100'}`}
          >
            {isHome && (
              <motion.span
                layoutId="mobile-dock-active"
                transition={SPRING_TAB}
                aria-hidden="true"
                className={`absolute inset-1 rounded-full ${
                  homeDark ? 'bg-white/[0.18]' : 'bg-black/[0.08]'
                }`}
              />
            )}
            <Home
              className="relative z-10 h-5 w-5"
              strokeWidth={isHome ? 2.25 : 1.85}
              aria-hidden="true"
            />
          </Link>

          {/* Slot 2: Catalog */}
          <Link
            ref={catalogBtnRef}
            to="/products"
            tabIndex={menuOpen || searchOpen ? -1 : 0}
            aria-hidden={menuOpen || searchOpen ? true : undefined}
            aria-label="All devices"
            aria-current={isCatalog ? 'page' : undefined}
            className={`btn-press relative z-10 flex h-12 flex-1 items-center justify-center rounded-full transition-[opacity,transform,color] duration-200 ${
              catalogDark ? 'text-white' : 'text-ink'
            } ${menuOpen ? 'pointer-events-none scale-75 opacity-0' : 'opacity-100'}`}
          >
            {isCatalog && (
              <motion.span
                layoutId="mobile-dock-active"
                transition={SPRING_TAB}
                aria-hidden="true"
                className={`absolute inset-1 rounded-full ${
                  catalogDark ? 'bg-white/[0.18]' : 'bg-black/[0.08]'
                }`}
              />
            )}
            <LayoutGrid
              className="relative z-10 h-5 w-5"
              strokeWidth={isCatalog ? 2.25 : 1.85}
              aria-hidden="true"
            />
          </Link>

          {/* Slot 3: Bag */}
          <button
            ref={bagBtnRef}
            type="button"
            data-bag-target="dock"
            onClick={() => {
              closeSearch(false);
              openCart();
            }}
            tabIndex={menuOpen || searchOpen ? -1 : 0}
            aria-hidden={menuOpen || searchOpen ? true : undefined}
            aria-label={`Open bag${cartCount > 0 ? `, ${cartCount} items` : ''}`}
            className={`btn-press relative z-10 flex h-12 flex-1 items-center justify-center rounded-full transition-[opacity,transform,color] duration-200 ${
              bagDark ? 'text-white' : 'text-ink'
            } ${menuOpen ? 'pointer-events-none scale-75 opacity-0' : 'opacity-100'}`}
          >
            <ShoppingBag className="h-5 w-5" strokeWidth={1.85} aria-hidden="true" />
            {cartCount > 0 && (
              <span className="tabular-nums absolute right-[calc(50%-19px)] top-2 flex h-4.25 min-w-4.25 items-center justify-center rounded-full bg-brand px-1 text-[10px] font-semibold leading-none text-white">
                {cartCount > 99 ? '99+' : cartCount}
              </span>
            )}
          </button>

          {/* Slot 4: Pinned Menu = ↔ × Morphing Circle (EXACT same cx, cy inside full-screen menu!) */}
          <button
            ref={menuBtnRef}
            type="button"
            onClick={toggleMenu}
            tabIndex={searchOpen ? -1 : 0}
            aria-hidden={searchOpen ? true : undefined}
            aria-label={menuOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={menuOpen}
            className={`btn-press relative z-20 flex h-12 w-12 shrink-0 items-center justify-center rounded-full transition-[background-color,color,transform] duration-200 ${
              menuCircleDark
                ? 'bg-white text-ink hover:bg-canvas'
                : 'bg-ink text-white hover:bg-ink-hover'
            }`}
          >
            <MorphingDockMenuBars open={menuOpen} reduceMotion={reduceMotion} />
          </button>
        </motion.nav>

        {/* Expanded Search Row — Overlaid identically on the 56px dock row: ( 🔍 orb ) [ input capsule ] */}
        <AnimatePresence>
          {searchOpen && (
            <div className="pointer-events-none absolute inset-y-0 left-0 right-16 z-20 flex items-center gap-2">
              {/* Separate Floating Circular Search Icon Orb (bounces out from the right Search slot!) */}
              <motion.button
                key="dock-detached-search-orb"
                type="button"
                onClick={handleSearchSubmit}
                aria-label="Submit search"
                initial={
                  instantSearch
                    ? { opacity: 1, scale: 1, x: 0 }
                    : { opacity: 0.7, scale: 0.82, x: orbTravelPx * 0.72 }
                }
                animate={{ opacity: 1, scale: 1, x: 0 }}
                exit={
                  reduceMotion
                    ? { opacity: 0, transition: { duration: 0.12 } }
                    : {
                        opacity: 0,
                        scale: 0.78,
                        x: orbTravelPx * 0.55,
                        transition: SPRING_DOCK_CLOSE,
                      }
                }
                transition={instantSearch ? { duration: 0 } : SPRING_DOCK_ORB}
                className="liquid-glass-panel btn-press pointer-events-auto flex h-14 w-14 shrink-0 items-center justify-center rounded-full text-ink"
              >
                <Search className="h-4.75 w-4.75" strokeWidth={2} aria-hidden="true" />
              </motion.button>

              {/* Expanding Bouncy Liquid Glass Search Input Capsule */}
              <motion.form
                key="dock-search-capsule"
                onSubmit={handleSearchSubmit}
                role="search"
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
                className="liquid-glass-panel origin-right pointer-events-auto flex h-14 min-w-0 flex-1 items-center gap-2 rounded-full pl-4 pr-2"
              >
                <input
                  ref={mobileSearchInputRef}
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
                      key="mobile-dock-clear"
                      type="button"
                      initial={{ opacity: 0, scale: 0.8 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.8 }}
                      transition={SPRING_ICON_MORPH}
                      onClick={() => {
                        setQuery('');
                        mobileSearchInputRef.current?.focus();
                      }}
                      className="btn-press inline-flex min-h-9 shrink-0 items-center rounded-full bg-black/[0.06] px-2.5 text-[12px] font-medium text-ink-muted hover:bg-black/[0.1] hover:text-ink"
                    >
                      Clear
                    </motion.button>
                  )}
                </AnimatePresence>
              </motion.form>
            </div>
          )}
        </AnimatePresence>

        {/* Separate Right Detached Search ↔ Close (×) Liquid Glass Orb (EXACT same cx, cy!) */}
        <motion.button
          ref={(node) => {
            searchOrbRef.current = node;
            if (typeof searchTriggerRef === 'function') searchTriggerRef(node);
            else if (searchTriggerRef) searchTriggerRef.current = node;
          }}
          type="button"
          data-dock-enter
          onClick={toggleSearch}
          tabIndex={menuOpen ? -1 : 0}
          aria-hidden={menuOpen ? true : undefined}
          aria-label={searchOpen ? 'Close search' : 'Search catalog'}
          aria-expanded={searchOpen}
          whileTap={reduceMotion ? undefined : { scale: 0.9 }}
          animate={{
            opacity: menuOpen ? 0 : 1,
            scale: menuOpen ? 0.72 : 1,
          }}
          transition={reduceMotion ? { duration: 0.12 } : SPRING_DOCK_ORB}
          className={`${
            searchOpen
              ? 'liquid-glass-panel text-ink'
              : searchOrbDark
                ? 'liquid-pill-dark text-white'
                : 'liquid-pill text-ink'
          } relative z-30 flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-full transition-[background-color,border-color,box-shadow,color] duration-220 ease-out ${
            menuOpen ? 'pointer-events-none' : 'pointer-events-auto'
          }`}
        >
          <span
            ref={sheenRef}
            aria-hidden="true"
            className="liquid-orb-sheen pointer-events-none absolute inset-0 rounded-full opacity-0"
          />
          <MorphingDockSearchIcon open={searchOpen} reduceMotion={reduceMotion} />
        </motion.button>
      </div>
    </div>
  );
}
