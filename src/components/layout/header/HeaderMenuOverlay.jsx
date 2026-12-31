import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowUpRight,
  FileText,
  Heart,
  Lock,
  LogOut,
  Package,
  RotateCcw,
  ShieldCheck,
  User,
} from 'lucide-react';
import { MENU_FIGURES, MENU_TOOLS, PRIMARY_NAV } from '@/components/layout/header/headerHelpers';

// Pure GPU-composited curtain curves (Apple Fluid Interfaces / Silk architectural settle — zero bounce, zero clip-path)
const CURTAIN_EASE_OPEN = [0.19, 1, 0.22, 1];
const CURTAIN_EASE_CLOSE = [0.32, 0.72, 0, 1];

export function HeaderMenuOverlay({
  menuOpen,
  menuRef,
  isDesktop = true,
  hoveredNav,
  setHoveredNav,
  isNavActive,
  cartCount,
  isAuthenticated,
  isAdmin,
  isStaff,
  roleName,
  user,
  reduceMotion,
  onClose,
  onLogout,
}) {
  const activeFigure = MENU_FIGURES[hoveredNav] || MENU_FIGURES.home;
  const ActiveHairline = activeFigure.Component;

  const hiddenSheetY = isDesktop ? '-100%' : '100%';
  const contentExitY = isDesktop ? -10 : 12;

  return (
    <>
      {/* Soft neutral dim veil behind the descending/rising curtain */}
      <AnimatePresence>
        {menuOpen && (
          <motion.div
            key="fullscreen-menu-scrim"
            data-surface-sample-ignore
            aria-hidden="true"
            initial={{ opacity: 0 }}
            animate={{
              opacity: 1,
              transition: { duration: reduceMotion ? 0.14 : 0.36, ease: CURTAIN_EASE_OPEN },
            }}
            exit={{
              opacity: 0,
              transition: { duration: reduceMotion ? 0.14 : 0.3, ease: CURTAIN_EASE_CLOSE },
            }}
            onClick={onClose}
            className="no-print fixed inset-0 z-125 bg-black/22"
          />
        )}
      </AnimatePresence>

      {/* Origin-aware GPU-composited full-screen menu sheet */}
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
            style={{ willChange: reduceMotion ? 'opacity' : 'transform' }}
            initial={
              reduceMotion
                ? { opacity: 0 }
                : { y: hiddenSheetY }
            }
            animate={
              reduceMotion
                ? { opacity: 1, transition: { duration: 0.16, ease: 'easeOut' } }
                : {
                    y: '0%',
                    transition: { duration: 0.56, ease: CURTAIN_EASE_OPEN },
                  }
            }
            exit={
              reduceMotion
                ? { opacity: 0, transition: { duration: 0.14, ease: 'easeOut' } }
                : {
                    y: hiddenSheetY,
                    transition: { duration: 0.42, delay: 0.05, ease: CURTAIN_EASE_CLOSE },
                  }
            }
            className="liquid-menu-surface no-print no-scrollbar fixed inset-0 z-130 flex flex-col overflow-y-auto text-ink shadow-[0_24px_60px_-20px_rgba(8,8,10,0.22)] outline-none sm:justify-between sm:pt-19"
          >
            {/* Inner editorial canvas — fades/lifts softly as one calm unit on close */}
            <motion.div
              initial={reduceMotion ? false : { opacity: 0 }}
              animate={{
                opacity: 1,
                transition: { duration: reduceMotion ? 0.12 : 0.28, delay: reduceMotion ? 0 : 0.06, ease: 'easeOut' },
              }}
              exit={
                reduceMotion
                  ? { opacity: 0, transition: { duration: 0.1 } }
                  : {
                      opacity: 0,
                      y: contentExitY,
                      transition: { duration: 0.2, ease: CURTAIN_EASE_CLOSE },
                    }
              }
              className="wrap flex flex-1 flex-col justify-between gap-6 pb-6 pt-5 sm:justify-center sm:gap-0 sm:pb-6 sm:pt-4 lg:py-6"
            >
              <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12 lg:items-center lg:gap-12">
                {/* Left: Baseline-masked editorial directory */}
                <div className="lg:col-span-7">
                  <div className="border-t border-black/10">
                    <ul className="menu-primary-list" onMouseLeave={() => setHoveredNav('home')}>
                      {PRIMARY_NAV.map((item, idx) => {
                        const active = isNavActive(item.match);
                        const isCartRow = item.match === 'cart';
                        return (
                          <li
                            key={item.to}
                            className="relative border-b border-black/10"
                          >
                            <Link
                              to={item.to}
                              onClick={onClose}
                              onMouseEnter={() => setHoveredNav(item.match)}
                              onFocus={() => setHoveredNav(item.match)}
                              aria-current={active ? 'page' : undefined}
                              className="menu-primary-row group flex min-h-13 items-center justify-between gap-4 py-2 transition-opacity duration-200 ease-out sm:min-h-16 sm:gap-5 sm:py-2.5 lg:min-h-17.5"
                            >
                              <div className="min-w-0">
                                <span className="block overflow-hidden pb-[0.1em] -mb-[0.1em]">
                                  <motion.span
                                    initial={reduceMotion ? false : { y: '108%' }}
                                    animate={{
                                      y: '0%',
                                      transition: {
                                        duration: 0.52,
                                        delay: 0.1 + idx * 0.036,
                                        ease: CURTAIN_EASE_OPEN,
                                      },
                                    }}
                                    className={`menu-primary-title font-display inline-flex items-center gap-2.5 text-[clamp(1.45rem,3.1vw,2.75rem)] font-semibold leading-[1.06] tracking-[-0.032em] transition-[color,transform] duration-200 ease-out sm:gap-3 ${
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
                                  </motion.span>
                                </span>
                                <motion.p
                                  initial={reduceMotion ? false : { opacity: 0, y: 6 }}
                                  animate={{
                                    opacity: 1,
                                    y: 0,
                                    transition: {
                                      duration: 0.36,
                                      delay: 0.18 + idx * 0.032,
                                      ease: CURTAIN_EASE_OPEN,
                                    },
                                  }}
                                  className="mt-0.5 text-[12px] font-medium text-ink-muted sm:mt-1 sm:text-[13.5px]"
                                >
                                  {item.desc}
                                </motion.p>
                              </div>

                              <div className="flex shrink-0 items-center gap-3">
                                {isCartRow && cartCount > 0 && (
                                  <span className="tabular-nums rounded-full bg-brand px-2.5 py-1 text-[12px] font-semibold leading-none text-white">
                                    {cartCount}
                                  </span>
                                )}
                                <span className="menu-primary-circle flex h-10 w-10 items-center justify-center rounded-full border border-black/10 bg-surface text-ink transition-[background-color,border-color,color,transform] duration-200 ease-out sm:h-11 sm:w-11">
                                  <ArrowUpRight className="h-4 w-4" strokeWidth={1.85} aria-hidden="true" />
                                </span>
                              </div>
                            </Link>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                </div>

                {/* Right: Quiet hairline stage + Tools + Account */}
                <motion.aside
                  initial={reduceMotion ? false : { opacity: 0, y: 14 }}
                  animate={{
                    opacity: 1,
                    y: 0,
                    transition: { duration: 0.48, delay: 0.18, ease: CURTAIN_EASE_OPEN },
                  }}
                  className="lg:col-span-5"
                >
                  <div className="hidden items-center justify-center sm:flex sm:min-h-40 lg:min-h-56 xl:min-h-64">
                    <AnimatePresence mode="wait">
                      <motion.div
                        key={hoveredNav}
                        initial={reduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.97 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={reduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.985 }}
                        transition={{ duration: reduceMotion ? 0.12 : 0.2, ease: CURTAIN_EASE_OPEN }}
                        className="flex w-full items-center justify-center"
                      >
                        {activeFigure.kind === 'custom' ? (
                          <ActiveHairline
                            className="hairline-on-canvas w-44 max-w-full sm:w-52 lg:w-68 xl:w-82"
                            isActive={!reduceMotion}
                          />
                        ) : (
                          <ActiveHairline
                            className="hairline-on-canvas w-44 max-w-full sm:w-52 lg:w-68 xl:w-82"
                            intensity={activeFigure.intensity}
                            play={!reduceMotion}
                            label={activeFigure.label}
                          />
                        )}
                      </motion.div>
                    </AnimatePresence>
                  </div>

                  <div className="space-y-4 border-t border-black/10 pt-4 sm:mt-4">
                    <div className="flex flex-wrap items-center gap-1.5 border-b border-black/10 pb-4">
                      {MENU_TOOLS.map((tool) => (
                        <Link
                          key={tool.to}
                          to={tool.to}
                          onClick={onClose}
                          className="btn-press inline-flex min-h-9 items-center rounded-full bg-surface-sunk px-3.5 text-[13px] font-medium text-ink transition-colors hover:bg-ink hover:text-white"
                        >
                          {tool.label}
                        </Link>
                      ))}
                    </div>

                    {isAuthenticated ? (
                      <div>
                        <div className="mb-3">
                          <p className="text-[15.5px] font-semibold text-ink">{user?.full_name}</p>
                          <p className="truncate text-[13px] text-ink-muted">{user?.email}</p>
                        </div>

                        <div className="flex flex-wrap gap-2">
                          {(isStaff || isAdmin) && (
                            <Link
                              to="/admin"
                              onClick={onClose}
                              className="btn-press inline-flex min-h-10 items-center gap-2 rounded-full bg-brand px-4 text-[13.5px] font-semibold text-white hover:bg-brand-hover"
                            >
                              <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                              {isAdmin ? 'Admin panel' : roleName || 'Staff panel'}
                            </Link>
                          )}
                          {[
                            { to: '/profile', label: 'Profile', icon: User },
                            { to: '/profile?tab=orders', label: 'Orders', icon: Package },
                            { to: '/profile?tab=returns', label: 'Returns', icon: RotateCcw },
                            { to: '/profile?tab=wishlist', label: 'Wishlist', icon: Heart },
                            { to: '/profile?tab=security', label: 'Password', icon: Lock },
                          ].map(({ to, label, icon: Icon }) => (
                            <Link
                              key={to}
                              to={to}
                              onClick={onClose}
                              className="btn-press inline-flex min-h-10 items-center gap-2 rounded-full border border-line-strong bg-surface px-3.5 text-[13.5px] font-medium text-ink hover:bg-surface-sunk"
                            >
                              <Icon className="h-3.5 w-3.5 text-ink-muted" aria-hidden="true" />
                              {label}
                            </Link>
                          ))}
                          <button
                            type="button"
                            onClick={onLogout}
                            className="btn-press inline-flex min-h-10 items-center gap-2 rounded-full border border-danger/30 bg-surface px-3.5 text-[13.5px] font-medium text-danger hover:bg-danger-soft"
                          >
                            <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                            Sign out
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div>
                        <p className="mb-3 text-[14px] font-medium text-ink-muted">
                          Manage orders, returns, and saved devices.
                        </p>
                        <div className="flex flex-wrap gap-2">
                          <Link
                            to="/login"
                            onClick={onClose}
                            className="btn-press inline-flex min-h-10 items-center justify-center rounded-full bg-ink px-5 text-[14px] font-semibold text-white hover:bg-ink-hover"
                          >
                            Sign in
                          </Link>
                          <Link
                            to="/register"
                            onClick={onClose}
                            className="btn-press inline-flex min-h-10 items-center justify-center rounded-full border border-line-strong bg-surface px-5 text-[14px] font-medium text-ink hover:bg-surface-sunk"
                          >
                            Create account
                          </Link>
                          <Link
                            to="/forgot-password"
                            onClick={onClose}
                            className="btn-press inline-flex min-h-10 items-center justify-center rounded-full border border-line-strong bg-surface px-4 text-[14px] font-medium text-ink hover:bg-surface-sunk"
                          >
                            Reset password
                          </Link>
                        </div>
                      </div>
                    )}
                  </div>
                </motion.aside>
              </div>
            </motion.div>

            {/* Always-visible bottom utility rail inside the menu (Policies & returns front and center) */}
            <motion.div
              initial={reduceMotion ? false : { opacity: 0 }}
              animate={{
                opacity: 1,
                transition: { duration: reduceMotion ? 0.12 : 0.34, delay: reduceMotion ? 0 : 0.22, ease: 'easeOut' },
              }}
              exit={
                reduceMotion
                  ? { opacity: 0, transition: { duration: 0.1 } }
                  : { opacity: 0, transition: { duration: 0.16, ease: CURTAIN_EASE_CLOSE } }
              }
              className="shrink-0 border-t border-black/10 bg-canvas pb-24 sm:pb-0"
            >
              <div className="wrap flex flex-wrap items-center justify-between gap-3 py-4">
                <div className="flex flex-wrap items-center gap-2.5">
                  <Link
                    to="/policies"
                    onClick={onClose}
                    className="btn-press inline-flex min-h-10 items-center gap-2 rounded-full border border-black/16 bg-surface px-4 text-[13.5px] font-semibold text-ink transition-colors hover:bg-ink hover:text-white"
                  >
                    <FileText className="h-3.5 w-3.5" strokeWidth={1.9} aria-hidden="true" />
                    <span>Policies &amp; returns</span>
                  </Link>
                  <Link
                    to="/faq"
                    onClick={onClose}
                    className="btn-press inline-flex min-h-10 items-center rounded-full px-3.5 text-[13.5px] font-medium text-ink-muted transition-colors hover:bg-surface-sunk hover:text-ink"
                  >
                    FAQ
                  </Link>
                  <Link
                    to="/contact"
                    onClick={onClose}
                    className="btn-press inline-flex min-h-10 items-center rounded-full px-3.5 text-[13.5px] font-medium text-ink-muted transition-colors hover:bg-surface-sunk hover:text-ink"
                  >
                    Contact
                  </Link>
                </div>

                <span className="text-[12.5px] font-medium text-ink-muted">
                  Free insured delivery from ₹1,999
                </span>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
