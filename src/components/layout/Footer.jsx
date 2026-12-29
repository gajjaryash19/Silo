import { Link } from 'react-router-dom';
import { Globe, Share2, Camera } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

export function Footer() {
  const { isAuthenticated, logout } = useAuth();

  return (
    <footer className="no-print mt-20 border-t border-slate-200/80 bg-slate-50">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 sm:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-4">
            <div className="flex items-center gap-2.5">
              <img
                src="/media/logo/logo.png"
                alt="The Mobile Store Logo"
                className="h-8 w-8 rounded-lg object-contain"
              />
              <span className="text-base font-semibold text-slate-900">The Mobile Store</span>
            </div>
            <p className="text-sm leading-relaxed text-slate-500">
              Your premier destination for the latest flagship smartphones, smartwatches, and mobile
              accessories. Cutting-edge technology with seamless design.
            </p>
            <div className="flex items-center gap-2">
              {[
                { label: 'Website', icon: Globe },
                { label: 'Share', icon: Share2 },
                { label: 'Instagram', icon: Camera },
              ].map(({ label, icon: Icon }) => (
                <a
                  key={label}
                  href="#"
                  onClick={(e) => e.preventDefault()}
                  aria-label={label}
                  className="flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-500 transition hover:border-brand hover:text-brand"
                >
                  <Icon className="h-4 w-4" />
                </a>
              ))}
            </div>
          </div>

          <div>
            <h4 className="mb-4 text-xs font-semibold uppercase tracking-wider text-slate-900">
              Shop
            </h4>
            <ul className="space-y-2.5 text-sm text-slate-500">
              <li>
                <Link to="/products" className="transition hover:text-brand">
                  All Products
                </Link>
              </li>
              <li>
                <Link to="/products?category=phones" className="transition hover:text-brand">
                  Smartphones
                </Link>
              </li>
              <li>
                <Link to="/products?category=watches" className="transition hover:text-brand">
                  Watches &amp; Accessories
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="mb-4 text-xs font-semibold uppercase tracking-wider text-slate-900">
              Services
            </h4>
            <ul className="space-y-2.5 text-sm text-slate-500">
              <li>
                <Link to="/cart" className="transition hover:text-brand">
                  Shopping Cart
                </Link>
              </li>
              <li>
                <Link to="/checkout" className="transition hover:text-brand">
                  Checkout
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="mb-4 text-xs font-semibold uppercase tracking-wider text-slate-900">
              Account
            </h4>
            <ul className="space-y-2.5 text-sm text-slate-500">
              {isAuthenticated ? (
                <>
                  <li>
                    <Link to="/profile" className="transition hover:text-brand">
                      My Profile
                    </Link>
                  </li>
                  <li>
                    <Link to="/profile?tab=orders" className="transition hover:text-brand">
                      My Orders
                    </Link>
                  </li>
                  <li>
                    <button
                      type="button"
                      onClick={logout}
                      className="transition hover:text-red-600"
                    >
                      Sign Out
                    </button>
                  </li>
                </>
              ) : (
                <>
                  <li>
                    <Link to="/login" className="transition hover:text-brand">
                      Sign In
                    </Link>
                  </li>
                  <li>
                    <Link to="/register" className="transition hover:text-brand">
                      Register
                    </Link>
                  </li>
                </>
              )}
            </ul>
          </div>
        </div>

        <hr className="my-10 border-slate-200/80" />

        <div className="flex flex-col items-center justify-between gap-4 text-xs text-slate-500 sm:flex-row">
          <p>&copy; {new Date().getFullYear()} The Mobile Store. All rights reserved.</p>
          <div className="flex items-center gap-6">
            <a href="#" onClick={(e) => e.preventDefault()} className="hover:text-slate-900">
              Privacy Policy
            </a>
            <a href="#" onClick={(e) => e.preventDefault()} className="hover:text-slate-900">
              Terms of Service
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
