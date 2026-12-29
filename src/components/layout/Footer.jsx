import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { BrandMark } from '../ui/BrandMark';

export function Footer() {
  const { isAuthenticated, logout } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    showToast('Signed out', 'info');
    navigate('/');
  };

  return (
    <footer data-header-dark className="no-print bg-obsidian text-white">
      <div className="wrap py-16 lg:py-20">
        <div className="grid grid-cols-1 gap-10 sm:grid-cols-2 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-5">
            <div className="flex items-center gap-2.5 text-white">
              <BrandMark className="h-5 w-5" />
              <span className="font-display text-[16px] font-semibold tracking-[-0.025em]">
                The Mobile Store
              </span>
            </div>
            <p className="max-w-[38ch] text-[14px] leading-relaxed text-white/70">
              Authorized smartphones, smartwatches, and accessories shipped insured across India with
              official manufacturer warranty.
            </p>
          </div>

          <div className="lg:col-span-2">
            <h4 className="mb-2 text-[13px] font-medium text-white/55">Shop</h4>
            <ul className="text-[14px] text-white/85">
              <li>
                <Link to="/products" className="inline-flex min-h-[44px] items-center transition-colors hover:text-white">
                  All devices
                </Link>
              </li>
              <li>
                <Link to="/products?category=phones" className="inline-flex min-h-[44px] items-center transition-colors hover:text-white">
                  Phones
                </Link>
              </li>
              <li>
                <Link to="/products?category=watches" className="inline-flex min-h-[44px] items-center transition-colors hover:text-white">
                  Watches &amp; Accessories
                </Link>
              </li>
            </ul>
          </div>

          <div className="lg:col-span-3">
            <h4 className="mb-2 text-[13px] font-medium text-white/55">Customer care</h4>
            <ul className="text-[14px] text-white/85">
              <li>
                <Link to="/policies#returns" className="inline-flex min-h-[44px] items-center transition-colors hover:text-white">
                  7-day replacement &amp; returns
                </Link>
              </li>
              <li>
                <Link to="/policies#privacy" className="inline-flex min-h-[44px] items-center transition-colors hover:text-white">
                  Privacy policy
                </Link>
              </li>
              <li>
                <Link to="/policies#terms" className="inline-flex min-h-[44px] items-center transition-colors hover:text-white">
                  Terms of service
                </Link>
              </li>
              <li>
                <Link to="/cart" className="inline-flex min-h-[44px] items-center transition-colors hover:text-white">
                  Shopping bag
                </Link>
              </li>
            </ul>
          </div>

          <div className="lg:col-span-2">
            <h4 className="mb-2 text-[13px] font-medium text-white/55">Account</h4>
            <ul className="text-[14px] text-white/85">
              {isAuthenticated ? (
                <>
                  <li>
                    <Link to="/profile" className="inline-flex min-h-[44px] items-center transition-colors hover:text-white">
                      Profile
                    </Link>
                  </li>
                  <li>
                    <Link to="/profile?tab=orders" className="inline-flex min-h-[44px] items-center transition-colors hover:text-white">
                      Orders
                    </Link>
                  </li>
                  <li>
                    <Link to="/profile?tab=returns" className="inline-flex min-h-[44px] items-center transition-colors hover:text-white">
                      Returns
                    </Link>
                  </li>
                  <li>
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="inline-flex min-h-[44px] items-center transition-colors hover:text-white"
                    >
                      Sign out
                    </button>
                  </li>
                </>
              ) : (
                <>
                  <li>
                    <Link to="/login" className="inline-flex min-h-[44px] items-center transition-colors hover:text-white">
                      Sign in
                    </Link>
                  </li>
                  <li>
                    <Link to="/register" className="inline-flex min-h-[44px] items-center transition-colors hover:text-white">
                      Create account
                    </Link>
                  </li>
                </>
              )}
            </ul>
          </div>
        </div>

        <hr className="my-10 border-white/10" />

        <div className="flex flex-col gap-3 text-[12px] text-white/60 sm:flex-row sm:items-center sm:justify-between">
          <p>&copy; {new Date().getFullYear()} The Mobile Store. All rights reserved.</p>
          <p>
            Product names, logos, and hardware photography belong to their respective manufacturers.
          </p>
        </div>
      </div>
    </footer>
  );
}
