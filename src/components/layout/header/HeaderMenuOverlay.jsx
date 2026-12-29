import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowUpRight,
  Heart,
  Lock,
  LogOut,
  Package,
  RotateCcw,
  ShieldCheck,
  User,
} from 'lucide-react';
import { EASE_DRAWER, EASE_OUT, SPRING_GLASS_BOUNCE, SPRING_GLASS_CARD } from '@/utils/animations';
import { MENU_FIGURES, PRIMARY_NAV } from '@/components/layout/header/headerHelpers';

export function HeaderMenuOverlay({
  menuOpen,
  menuRef,
  menuOrigin,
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

  return (
    <>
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
                {/* Col 1–7: Structured Hairline Page Directory */}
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
                    <ul className="menu-primary-list" onMouseLeave={() => setHoveredNav('home')}>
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
                              onClick={onClose}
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
                                  <ArrowUpRight className="h-4 w-4" strokeWidth={1.9} aria-hidden="true" />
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

                {/* Col 8–12: Hairline Stage + Account Pills */}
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
                              onClick={onClose}
                              className="btn-press inline-flex min-h-11 items-center gap-2 rounded-full bg-brand px-4 text-[14px] font-semibold text-white hover:bg-brand-hover"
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
                              className="btn-press inline-flex min-h-11 items-center gap-2 rounded-full border border-line-strong bg-surface px-4 text-[14px] font-medium text-ink hover:bg-surface-sunk"
                            >
                              <Icon className="h-4 w-4 text-ink-muted" aria-hidden="true" />
                              {label}
                            </Link>
                          ))}
                          <button
                            type="button"
                            onClick={onLogout}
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
                            onClick={onClose}
                            className="btn-press inline-flex min-h-11 items-center justify-center rounded-full bg-ink px-5 text-[14px] font-semibold text-white hover:bg-ink-hover"
                          >
                            Sign in
                          </Link>
                          <Link
                            to="/register"
                            onClick={onClose}
                            className="btn-press inline-flex min-h-11 items-center justify-center rounded-full border border-line-strong bg-surface px-5 text-[14px] font-medium text-ink hover:bg-surface-sunk"
                          >
                            Create account
                          </Link>
                          <Link
                            to="/forgot-password"
                            onClick={onClose}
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
                        onClick={onClose}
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
    </>
  );
}
