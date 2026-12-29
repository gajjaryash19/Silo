import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import {
  Search,
  Home,
  Smartphone,
  Watch,
  ShoppingCart,
  UserCircle2,
  ShieldCheck,
  User,
  LogOut,
  Menu,
  X,
  Store,
  UserPlus,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { motionEase } from '../../lib/animations';

export function Header() {
  const { user, isAuthenticated, isAdmin, cartCount, logout } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [query, setQuery] = useState(searchParams.get('search') || '');
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const dropdownRef = useRef(null);

  useEffect(() => {
    setQuery(searchParams.get('search') || '');
  }, [searchParams]);

  useEffect(() => {
    const onDocClick = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  const handleSearch = (e) => {
    e.preventDefault();
    const trimmed = query.trim();
    setDrawerOpen(false);
    navigate(trimmed ? `/products?search=${encodeURIComponent(trimmed)}` : '/products');
  };

  const handleLogout = async () => {
    setDropdownOpen(false);
    setDrawerOpen(false);
    await logout();
    showToast('Signed out successfully.', 'info');
    navigate('/');
  };

  return (
    <header className="no-print sticky top-0 z-50 border-b border-slate-200/70 bg-white/85 backdrop-blur-md">
      <a
        href="#main-content"
        className="sr-only fixed left-3 top-3 z-[200] rounded-lg bg-brand px-4 py-2 text-sm font-medium text-white focus:not-sr-only"
      >
        Skip to main content
      </a>

      <nav className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <Link to="/" className="flex shrink-0 items-center gap-2.5">
          <img
            src="/media/logo/logo.png"
            alt="The Mobile Store Logo"
            className="h-8 w-8 rounded-lg object-contain"
          />
          <span className="text-[17px] font-semibold tracking-tight text-slate-900">
            The Mobile Store
          </span>
        </Link>

        <div className="flex items-center gap-2 sm:gap-3">
          <form
            onSubmit={handleSearch}
            role="search"
            className="relative hidden items-center md:flex"
          >
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search devices..."
              aria-label="Search products"
              className="h-9 w-52 rounded-full border border-slate-200 bg-slate-50 pl-4 pr-9 text-sm text-slate-900 placeholder:text-slate-400 transition focus:w-64 focus:border-brand focus:bg-white focus:outline-none"
            />
            <button
              type="submit"
              aria-label="Submit search"
              className="absolute right-1.5 flex h-7 w-7 items-center justify-center rounded-full text-slate-500 transition hover:bg-slate-200/70 hover:text-brand"
            >
              <Search className="h-4 w-4" />
            </button>
          </form>

          <ul className="hidden items-center gap-1 lg:flex">
            <li>
              <Link
                to="/"
                title="Home"
                aria-label="Home"
                className="flex h-9 w-9 items-center justify-center rounded-full text-slate-600 transition hover:bg-slate-100 hover:text-brand"
              >
                <Home className="h-[19px] w-[19px]" />
              </Link>
            </li>
            <li>
              <Link
                to="/products?category=phones"
                title="Smartphones"
                aria-label="Smartphones"
                className="flex h-9 w-9 items-center justify-center rounded-full text-slate-600 transition hover:bg-slate-100 hover:text-brand"
              >
                <Smartphone className="h-[19px] w-[19px]" />
              </Link>
            </li>
            <li>
              <Link
                to="/products?category=watches"
                title="Watches & Accessories"
                aria-label="Watches and Accessories"
                className="flex h-9 w-9 items-center justify-center rounded-full text-slate-600 transition hover:bg-slate-100 hover:text-brand"
              >
                <Watch className="h-[19px] w-[19px]" />
              </Link>
            </li>
          </ul>

          <Link
            to="/cart"
            title="Shopping Cart"
            aria-label="View shopping cart"
            className="relative flex h-9 w-9 items-center justify-center rounded-full text-slate-700 transition hover:bg-slate-100 hover:text-brand"
          >
            <ShoppingCart className="h-[19px] w-[19px]" />
            {cartCount > 0 && (
              <span className="absolute -right-0.5 -top-0.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-brand px-1 text-[10px] font-semibold text-white">
                {cartCount > 99 ? '99+' : cartCount}
              </span>
            )}
          </Link>

          {isAuthenticated ? (
            <div className="relative hidden sm:block" ref={dropdownRef}>
              <button
                type="button"
                onClick={() => setDropdownOpen((o) => !o)}
                aria-label="Account menu"
                aria-expanded={dropdownOpen}
                className="flex h-9 w-9 items-center justify-center rounded-full text-slate-700 transition hover:bg-slate-100 hover:text-brand"
              >
                <UserCircle2 className="h-5 w-5" />
              </button>

              <AnimatePresence>
                {dropdownOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 8, scale: 0.96 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 6, scale: 0.96 }}
                    transition={{ duration: 0.16, ease: motionEase }}
                    className="absolute right-0 mt-2 w-60 overflow-hidden rounded-2xl border border-slate-200 bg-white p-1.5 shadow-xl"
                  >
                    <div className="px-3 py-2.5">
                      <p className="truncate text-sm font-semibold text-slate-900">
                        {user?.full_name}
                      </p>
                      <p className="truncate text-xs text-slate-500">{user?.email}</p>
                    </div>
                    <hr className="my-1 border-slate-100" />
                    {isAdmin && (
                      <>
                        <Link
                          to="/admin"
                          onClick={() => setDropdownOpen(false)}
                          className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 hover:text-brand"
                        >
                          <ShieldCheck className="h-4 w-4 text-brand" />
                          Admin Panel
                        </Link>
                        <hr className="my-1 border-slate-100" />
                      </>
                    )}
                    <Link
                      to="/profile"
                      onClick={() => setDropdownOpen(false)}
                      className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 hover:text-brand"
                    >
                      <User className="h-4 w-4" />
                      My Profile
                    </Link>
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium text-red-600 transition hover:bg-red-50"
                    >
                      <LogOut className="h-4 w-4" />
                      Sign Out
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          ) : (
            <Link
              to="/login"
              title="Sign In"
              aria-label="Sign In"
              className="hidden h-9 items-center gap-1.5 rounded-full bg-brand px-4 text-sm font-medium text-white transition hover:bg-brand-hover sm:inline-flex"
            >
              <UserCircle2 className="h-4 w-4" />
              Sign In
            </Link>
          )}

          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            aria-label="Open menu"
            className="flex h-9 w-9 items-center justify-center rounded-full text-slate-700 transition hover:bg-slate-100 lg:hidden"
          >
            <Menu className="h-5 w-5" />
          </button>
        </div>
      </nav>

      <AnimatePresence>
        {drawerOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setDrawerOpen(false)}
              className="fixed inset-0 z-[90] bg-slate-900/40 backdrop-blur-xs lg:hidden"
            />
            <motion.aside
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ duration: 0.28, ease: motionEase }}
              className="fixed inset-y-0 right-0 z-[100] flex w-80 max-w-[85vw] flex-col bg-white shadow-2xl lg:hidden"
            >
              <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
                <div className="flex items-center gap-2">
                  <img src="/media/logo/logo.png" alt="Logo" className="h-7 w-7 rounded-md" />
                  <span className="font-semibold text-slate-900">The Mobile Store</span>
                </div>
                <button
                  type="button"
                  onClick={() => setDrawerOpen(false)}
                  aria-label="Close menu"
                  className="flex h-8 w-8 items-center justify-center rounded-full text-slate-500 hover:bg-slate-100"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-5">
                <form onSubmit={handleSearch} className="relative mb-5">
                  <input
                    type="text"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Search products..."
                    className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50 pl-3.5 pr-10 text-sm focus:border-brand focus:bg-white focus:outline-none"
                  />
                  <button
                    type="submit"
                    aria-label="Search"
                    className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-slate-500"
                  >
                    <Search className="h-4 w-4" />
                  </button>
                </form>

                <ul className="space-y-1">
                  {[
                    { to: '/', label: 'Home', icon: Home },
                    { to: '/products', label: 'All Products', icon: Store },
                    { to: '/products?category=phones', label: 'Smartphones', icon: Smartphone },
                    { to: '/products?category=watches', label: 'Watches & Accessories', icon: Watch },
                    { to: '/cart', label: `Shopping Cart${cartCount ? ` (${cartCount})` : ''}`, icon: ShoppingCart },
                  ].map(({ to, label, icon: Icon }) => (
                    <li key={to}>
                      <Link
                        to={to}
                        onClick={() => setDrawerOpen(false)}
                        className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 hover:text-brand"
                      >
                        <Icon className="h-4 w-4" />
                        {label}
                      </Link>
                    </li>
                  ))}

                  <hr className="my-3 border-slate-100" />

                  {isAuthenticated ? (
                    <>
                      <li>
                        <Link
                          to="/profile"
                          onClick={() => setDrawerOpen(false)}
                          className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 hover:text-brand"
                        >
                          <User className="h-4 w-4" />
                          My Profile
                        </Link>
                      </li>
                      {isAdmin && (
                        <li>
                          <Link
                            to="/admin"
                            onClick={() => setDrawerOpen(false)}
                            className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-brand hover:bg-brand-soft/60"
                          >
                            <ShieldCheck className="h-4 w-4" />
                            Admin Panel
                          </Link>
                        </li>
                      )}
                      <li>
                        <button
                          type="button"
                          onClick={handleLogout}
                          className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-red-600 hover:bg-red-50"
                        >
                          <LogOut className="h-4 w-4" />
                          Sign Out
                        </button>
                      </li>
                    </>
                  ) : (
                    <>
                      <li>
                        <Link
                          to="/login"
                          onClick={() => setDrawerOpen(false)}
                          className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
                        >
                          <UserCircle2 className="h-4 w-4" />
                          Sign In
                        </Link>
                      </li>
                      <li>
                        <Link
                          to="/register"
                          onClick={() => setDrawerOpen(false)}
                          className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-brand hover:bg-brand-soft/60"
                        >
                          <UserPlus className="h-4 w-4" />
                          Register
                        </Link>
                      </li>
                    </>
                  )}
                </ul>
              </div>
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </header>
  );
}
