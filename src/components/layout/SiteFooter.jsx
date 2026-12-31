import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { useCraftSpec } from '@/contexts/CraftSpecContext';
import { useTransitionNavigate } from '@/contexts/RouteTransitionContext';
import { useToast } from '@/contexts/ToastContext';
import { BrandMark } from '@/components/ui/BrandMark';
import { FooterCart } from '@/components/layout/SiteFooterCartArt';

const SHOP_LINKS = [
  { label: 'All devices', to: '/products', cartGroup: null },
  { label: 'Smartphones', to: '/products?category=smartphones', cartGroup: 'phones' },
  { label: 'Laptops', to: '/products?category=laptops', cartGroup: 'laptops' },
  { label: 'Tablets', to: '/products?category=tablets', cartGroup: null },
  { label: 'Smartwatches', to: '/products?category=smartwatches', cartGroup: null },
  { label: 'Audio', to: '/products?category=earbuds-and-headphones', cartGroup: 'audio' },
  { label: 'Accessories', to: '/products?category=smart-tags-and-trackers', cartGroup: 'chargers' },
];

const TOOL_LINKS = [
  { label: 'Compare', to: '/compare' },
  { label: 'EMI plans', to: '/emi' },
  { label: 'IMEI checker', to: '/imei-checker' },
  { label: 'Track order', to: '/track-order' },
];

const SUPPORT_LINKS = [
  { label: 'Contact', to: '/contact' },
  { label: 'FAQ', to: '/faq' },
  { label: 'About Silo', to: '/about' },
  { label: 'Returns policy', to: '/policies#returns' },
];

const LEGAL_LINKS = [
  { label: 'Privacy policy', to: '/policies#privacy' },
  { label: 'Terms of service', to: '/policies#terms' },
];

const LINK_CLASS =
  'inline-flex min-h-11 min-w-11 items-center py-2 leading-[1.3] text-white/75 transition-[color,transform] duration-200 ease-out hover:text-white lg:min-h-9 lg:min-w-0 lg:py-1.5 lg:whitespace-nowrap';

function FooterHeading({ children }) {
  return (
    <h2 className="mb-2.5 text-[12px] font-semibold tracking-[0.01em] text-white/65 lg:mb-3.5">
      {children}
    </h2>
  );
}

export function Footer() {
  const { isAuthenticated, logout } = useAuth();
  const { openDrawer } = useCraftSpec();
  const { showToast } = useToast();
  const navigate = useTransitionNavigate();
  const [cartGroup, setCartGroup] = useState(null);

  const handleLogout = async () => {
    await logout();
    showToast('Signed out', 'info');
    navigate('/');
  };

  return (
    <footer
      data-header-dark
      className="no-print relative flex flex-col justify-between overflow-x-clip border-t border-white/10 bg-obsidian text-white"
    >
      <div className="wrap flex flex-1 flex-col justify-between pt-12 pb-24 sm:pt-14 sm:pb-10 lg:min-h-[100dvh] lg:pt-24 lg:pb-10">
        {/* Top rail — mobile shows Silo mark; desktop avoids duplicating the floating header pill */}
        <div className="flex flex-col gap-3 border-b border-white/10 pb-6 sm:flex-row sm:items-end sm:justify-between">
          <Link
            to="/"
            className="brand-mark-trigger inline-flex min-h-11 w-fit items-center gap-2.5 text-white sm:hidden"
          >
            <BrandMark className="h-6 w-6" />
            <span className="font-display text-[20px] font-semibold tracking-[-0.03em]">
              Silo
            </span>
          </Link>
          <p className="hidden max-w-[46ch] text-[14px] leading-relaxed text-white/70 sm:block">
            Portfolio demo storefront featuring smartphones, laptops, tablets, watches, audio, and
            accessories. Checkout and GST invoices are simulated.
          </p>
          <p className="max-w-[44ch] text-[14px] leading-relaxed text-white/60 sm:text-right sm:text-[13px]">
            React 19 · Core PHP 8.5 · PostgreSQL (42 tables)
          </p>
        </div>

        {/* Centerpiece stage: 2 balanced link columns on left + centered moving cart + 2 balanced columns on right */}
        <div className="my-auto grid grid-cols-1 gap-y-9 py-9 md:gap-y-10 lg:grid-cols-[minmax(0,1fr)_minmax(320px,400px)_minmax(0,1fr)] lg:items-start lg:gap-x-6 lg:py-10 xl:grid-cols-[minmax(0,1fr)_minmax(440px,560px)_minmax(0,1fr)] xl:gap-x-10">
          {/* Center moving fulfillment cart on deep near-true-black obsidian stage */}
          <div className="relative isolate flex flex-col items-center lg:order-2 lg:self-center">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-[-8%] top-1/2 -z-10 h-[84%] -translate-y-1/2 rounded-full bg-[radial-gradient(ellipse_at_center,rgba(255,255,255,0.055)_0%,rgba(255,255,255,0.015)_44%,transparent_72%)]"
            />
            <div className="w-full max-w-[420px] lg:max-w-full">
              <FooterCart activeGroup={cartGroup} onActiveGroupChange={setCartGroup} />
            </div>
          </div>

          {/* Left flank — Shop (exact site order) + Tools, flush to left edge and top-aligned with right flank */}
          <div className="grid grid-cols-2 items-start gap-x-6 gap-y-7 text-[14px] lg:order-1 lg:flex lg:justify-start lg:gap-x-10 lg:pt-2 xl:gap-x-16">
            <nav aria-label="Shop categories">
              <FooterHeading>Shop</FooterHeading>
              <ul className="space-y-0.5 leading-[1.35]">
                {SHOP_LINKS.map((link) => {
                  const isLit = link.cartGroup && cartGroup === link.cartGroup;
                  return (
                    <li key={link.label}>
                      <Link
                        to={link.to}
                        onMouseEnter={() => {
                          if (link.cartGroup) setCartGroup(link.cartGroup);
                        }}
                        onMouseLeave={() => {
                          if (link.cartGroup) setCartGroup(null);
                        }}
                        onFocus={() => {
                          if (link.cartGroup) setCartGroup(link.cartGroup);
                        }}
                        onBlur={() => {
                          if (link.cartGroup) setCartGroup(null);
                        }}
                        className={`${LINK_CLASS} ${isLit ? 'translate-x-1 text-white' : ''}`}
                      >
                        {link.label}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </nav>

            <nav aria-label="Shopping tools">
              <FooterHeading>Tools</FooterHeading>
              <ul className="space-y-0.5 leading-[1.35]">
                {TOOL_LINKS.map((link) => (
                  <li key={link.label}>
                    <Link to={link.to} className={LINK_CLASS}>
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          </div>

          {/* Right flank — Support + Account, mirrored to right edge while keeping crisp left-aligned type */}
          <div className="grid grid-cols-2 items-start gap-x-6 gap-y-7 text-[14px] lg:order-3 lg:flex lg:justify-end lg:gap-x-10 lg:pt-2 xl:gap-x-16">
            <nav aria-label="Customer support">
              <FooterHeading>Support</FooterHeading>
              <ul className="space-y-0.5 leading-[1.35]">
                {SUPPORT_LINKS.map((link) => (
                  <li key={link.label}>
                    <Link to={link.to} className={LINK_CLASS}>
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>

            <nav aria-label="Account">
              <FooterHeading>Account</FooterHeading>
              <ul className="space-y-0.5 leading-[1.35]">
                {isAuthenticated ? (
                  <>
                    <li>
                      <Link to="/profile" className={LINK_CLASS}>
                        Profile
                      </Link>
                    </li>
                    <li>
                      <Link to="/profile?tab=orders" className={LINK_CLASS}>
                        Orders
                      </Link>
                    </li>
                    <li>
                      <Link to="/profile?tab=returns" className={LINK_CLASS}>
                        Returns
                      </Link>
                    </li>
                    <li>
                      <Link to="/cart" className={LINK_CLASS}>
                        Shopping bag
                      </Link>
                    </li>
                    <li>
                      <button
                        type="button"
                        onClick={handleLogout}
                        className={LINK_CLASS}
                      >
                        Sign out
                      </button>
                    </li>
                  </>
                ) : (
                  <>
                    <li>
                      <Link to="/cart" className={LINK_CLASS}>
                        Shopping bag
                      </Link>
                    </li>
                    <li>
                      <Link to="/login" className={LINK_CLASS}>
                        Sign in
                      </Link>
                    </li>
                    <li>
                      <Link to="/register" className={LINK_CLASS}>
                        Create account
                      </Link>
                    </li>
                  </>
                )}
              </ul>
            </nav>
          </div>
        </div>

        {/* Monumental architectural wordmark framing the curtain footer */}
        <p
          aria-hidden="true"
          className="pointer-events-none select-none overflow-hidden pb-3 text-center font-display text-[clamp(4rem,18vw,14rem)] font-semibold leading-[0.82] tracking-[-0.06em] text-white/[0.06]"
        >
          SILO
        </p>

        {/* Bottom legal rail — quiet legal links separated from shopping/support columns, clear of BackToTop */}
        <div className="flex flex-col gap-3 border-t border-white/10 pt-6 pr-16 text-[12px] leading-5 text-white/60 sm:pr-20 lg:flex-row lg:items-center lg:justify-between lg:gap-6">
          <div className="flex flex-col gap-2 sm:flex-row sm:flex-nowrap sm:items-center sm:gap-5">
            <p className="whitespace-nowrap text-white/65">
              &copy; {new Date().getFullYear()} Silo. All rights reserved.
            </p>
            <span aria-hidden="true" className="hidden h-3 w-px shrink-0 bg-white/20 sm:block" />
            <nav aria-label="Legal" className="flex flex-wrap items-center gap-x-5 gap-y-2">
              {LEGAL_LINKS.map((link) => (
                <Link
                  key={link.label}
                  to={link.to}
                  className="inline-flex min-h-11 items-center whitespace-nowrap text-white/65 transition-colors duration-200 hover:text-white lg:min-h-8"
                >
                  {link.label}
                </Link>
              ))}
              <button
                type="button"
                onClick={openDrawer}
                className="inline-flex min-h-11 items-center whitespace-nowrap rounded-full border border-white/18 px-3.5 text-[12px] font-medium text-white/85 transition-colors hover:border-white/40 hover:text-white lg:min-h-8"
              >
                Craft spec
              </button>
            </nav>
          </div>
          <p className="text-white/60 lg:text-right">
            Product names, logos, and imagery belong to their respective manufacturers.
          </p>
        </div>
      </div>
    </footer>
  );
}
