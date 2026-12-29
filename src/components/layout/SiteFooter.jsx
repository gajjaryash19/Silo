import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { useTransitionNavigate } from '@/contexts/RouteTransitionContext';
import { useToast } from '@/contexts/ToastContext';
import { BrandMark } from '@/components/ui/BrandMark';
import { FooterCart } from '@/components/layout/SiteFooterCartArt';

const SHOP_LINKS = [
  { label: 'All devices', to: '/products', cartGroup: null },
  { label: 'Smartphones', to: '/products?category=smartphones', cartGroup: 'phones' },
  { label: 'Smartwatches', to: '/products?category=smartwatches', cartGroup: null },
  { label: 'Tablets', to: '/products?category=tablets', cartGroup: null },
  { label: 'Laptops', to: '/products?category=laptops', cartGroup: 'laptops' },
  { label: 'Smart Tags and Trackers', to: '/products?category=smart-tags-and-trackers', cartGroup: 'chargers' },
  { label: 'Earbuds and Headphones', to: '/products?category=earbuds-and-headphones', cartGroup: null },
  { label: 'EMI & No-Cost EMI', to: '/emi', cartGroup: null },
  { label: 'Compare devices', to: '/compare', cartGroup: null },
];

export function Footer() {
  const { isAuthenticated, logout } = useAuth();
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
      className="no-print relative flex min-h-svh flex-col justify-between overflow-x-clip rounded-t-[32px] bg-obsidian text-white shadow-[0_-24px_60px_-28px_rgba(0,0,0,0.3)] lg:rounded-t-[40px]"
    >
      <div className="wrap flex flex-1 flex-col justify-between pt-20 pb-28 sm:pt-24 sm:pb-10 lg:pt-24 lg:pb-10">
        {/* Top rail — mobile shows Silo mark; desktop avoids duplicating the persistent floating header pill */}
        <div className="flex flex-col gap-3 border-b border-white/10 pb-6 sm:flex-row sm:items-end sm:justify-between">
          <Link
            to="/"
            className="brand-mark-trigger inline-flex w-fit items-center gap-2.5 text-white sm:hidden"
          >
            <BrandMark className="h-6 w-6" />
            <span className="font-display text-[20px] font-semibold tracking-[-0.03em]">
              Silo
            </span>
          </Link>
          <p className="hidden max-w-[46ch] text-[14px] leading-relaxed text-white/70 sm:block">
            Authorized smartphones, watches, audio, laptops, tablets, and essentials shipped
            insured across India with official warranty.
          </p>
          <p className="max-w-[44ch] text-[13.5px] leading-relaxed text-white/60 sm:text-right sm:text-[13px]">
            Factory-sealed hardware with itemized GST invoices
          </p>
        </div>

        {/* Full-page centerpiece: Left links + Center architectural cart with boxes + Right links */}
        <div className="my-auto grid grid-cols-1 items-center gap-12 py-12 sm:grid-cols-2 sm:gap-y-10 lg:grid-cols-12 lg:gap-8 lg:py-10">
          {/* Center Cart appears first on mobile for immediate impact, centered col 4..9 on desktop */}
          <div className="order-1 flex flex-col items-center sm:col-span-2 lg:order-2 lg:col-span-6">
            <FooterCart activeGroup={cartGroup} onActiveGroupChange={setCartGroup} />
          </div>

          {/* Left column — Shop categories (hovering Laptops / Smartphones / Accessories lifts matching boxes inside cart!) */}
          <nav
            aria-label="Shop categories"
            className="order-2 lg:order-1 lg:col-span-3"
          >
            <h2 className="mb-2.5 text-[13px] font-medium leading-[1.3] text-white/55">Shop</h2>
            <ul className="space-y-1 text-[14.5px] leading-[1.35] text-white/85">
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
                      className={`inline-flex items-center py-1.5 leading-[1.3] transition-[color,transform] duration-200 ease-out hover:text-white sm:py-1 ${
                        isLit ? 'translate-x-1 text-white' : ''
                      }`}
                    >
                      {link.label}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>

          {/* Right column — Customer care & Account (mirrored right-alignment on desktop) */}
          <div className="order-3 space-y-6 lg:order-3 lg:col-span-3 lg:text-right">
            <nav aria-label="Customer care">
              <h2 className="mb-2.5 text-[13px] font-medium leading-[1.3] text-white/55">Customer care</h2>
              <ul className="space-y-1 text-[14.5px] leading-[1.35] text-white/85">
                <li>
                  <Link
                    to="/imei-checker"
                    className="inline-flex items-center py-1.5 leading-[1.3] transition-colors hover:text-white sm:py-1"
                  >
                    IMEI &amp; Warranty Checker
                  </Link>
                </li>
                <li>
                  <Link
                    to="/track-order"
                    className="inline-flex items-center py-1.5 leading-[1.3] transition-colors hover:text-white sm:py-1"
                  >
                    Track order
                  </Link>
                </li>
                <li>
                  <Link
                    to="/contact"
                    className="inline-flex items-center py-1.5 leading-[1.3] transition-colors hover:text-white sm:py-1"
                  >
                    Contact support
                  </Link>
                </li>
                <li>
                  <Link
                    to="/faq"
                    className="inline-flex items-center py-1.5 leading-[1.3] transition-colors hover:text-white sm:py-1"
                  >
                    FAQ
                  </Link>
                </li>
                <li>
                  <Link
                    to="/about"
                    className="inline-flex items-center py-1.5 leading-[1.3] transition-colors hover:text-white sm:py-1"
                  >
                    About Silo
                  </Link>
                </li>
                <li>
                  <Link
                    to="/policies#returns"
                    className="inline-flex items-center py-1.5 leading-[1.3] transition-colors hover:text-white sm:py-1"
                  >
                    7-day replacement and returns
                  </Link>
                </li>
                <li>
                  <Link
                    to="/policies#privacy"
                    className="inline-flex items-center py-1.5 leading-[1.3] transition-colors hover:text-white sm:py-1"
                  >
                    Privacy policy
                  </Link>
                </li>
                <li>
                  <Link
                    to="/policies#terms"
                    className="inline-flex items-center py-1.5 leading-[1.3] transition-colors hover:text-white sm:py-1"
                  >
                    Terms of service
                  </Link>
                </li>
                <li>
                  <Link
                    to="/cart"
                    className="inline-flex items-center py-1.5 leading-[1.3] transition-colors hover:text-white sm:py-1"
                  >
                    Shopping bag
                  </Link>
                </li>
              </ul>
            </nav>

            <nav aria-label="Account">
              <h2 className="mb-2.5 text-[13px] font-medium leading-[1.3] text-white/55">Account</h2>
              <ul className="space-y-1 text-[14.5px] leading-[1.35] text-white/85">
                {isAuthenticated ? (
                  <>
                    <li>
                      <Link
                        to="/profile"
                        className="inline-flex items-center py-1.5 leading-[1.3] transition-colors hover:text-white sm:py-1"
                      >
                        Profile
                      </Link>
                    </li>
                    <li>
                      <Link
                        to="/profile?tab=orders"
                        className="inline-flex items-center py-1.5 leading-[1.3] transition-colors hover:text-white sm:py-1"
                      >
                        Orders
                      </Link>
                    </li>
                    <li>
                      <Link
                        to="/profile?tab=returns"
                        className="inline-flex items-center py-1.5 leading-[1.3] transition-colors hover:text-white sm:py-1"
                      >
                        Returns
                      </Link>
                    </li>
                    <li>
                      <button
                        type="button"
                        onClick={handleLogout}
                        className="inline-flex items-center py-1.5 leading-[1.3] transition-colors hover:text-white sm:py-1"
                      >
                        Sign out
                      </button>
                    </li>
                  </>
                ) : (
                  <>
                    <li>
                      <Link
                        to="/login"
                        className="inline-flex items-center py-1.5 leading-[1.3] transition-colors hover:text-white sm:py-1"
                      >
                        Sign in
                      </Link>
                    </li>
                    <li>
                      <Link
                        to="/register"
                        className="inline-flex items-center py-1.5 leading-[1.3] transition-colors hover:text-white sm:py-1"
                      >
                        Create account
                      </Link>
                    </li>
                  </>
                )}
              </ul>
            </nav>
          </div>
        </div>

        {/* Bottom legal baseline (right padding clears floating BackToTop button on all viewports) */}
        <div className="flex flex-col gap-3 border-t border-white/10 pt-6 pr-14 text-[12.5px] text-white/60 sm:flex-row sm:items-center sm:justify-between lg:pr-16">
          <p>&copy; {new Date().getFullYear()} Silo. All rights reserved.</p>
          <p>
            Product names, logos, and hardware photography belong to their respective manufacturers.
          </p>
        </div>
      </div>
    </footer>
  );
}
