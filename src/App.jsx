import { Suspense, lazy } from 'react';
import { Route, Routes } from 'react-router-dom';
import { MotionConfig } from 'motion/react';
import { LenisProvider } from './context/LenisContext';
import { MiniCartProvider } from './context/MiniCartContext';
import { AnimatedRedirect, RouteTransitionProvider } from './context/RouteTransitionContext';
import { StoreLayout } from './components/layout/StoreLayout';
import { ProtectedRoute, AdminRoute } from './components/auth/RouteGuards';
import { LoadingState } from './components/ui/LoadingState';
import { HomePage } from './pages/HomePage';

const AdminLayout = lazy(() =>
  import('./components/layout/AdminLayout').then((m) => ({ default: m.AdminLayout }))
);
const ProductsPage = lazy(() =>
  import('./pages/ProductsPage').then((m) => ({ default: m.ProductsPage }))
);
const ProductDetailPage = lazy(() =>
  import('./pages/ProductDetailPage').then((m) => ({ default: m.ProductDetailPage }))
);
const EmiInfoPage = lazy(() =>
  import('./pages/EmiInfoPage').then((m) => ({ default: m.EmiInfoPage }))
);
const ImeiCheckerPage = lazy(() =>
  import('./pages/ImeiCheckerPage').then((m) => ({ default: m.ImeiCheckerPage }))
);
const ComparePage = lazy(() =>
  import('./pages/ComparePage').then((m) => ({ default: m.ComparePage }))
);
const TrackOrderPage = lazy(() =>
  import('./pages/TrackOrderPage').then((m) => ({ default: m.TrackOrderPage }))
);
const ContactPage = lazy(() =>
  import('./pages/ContactPage').then((m) => ({ default: m.ContactPage }))
);
const AboutPage = lazy(() =>
  import('./pages/AboutPage').then((m) => ({ default: m.AboutPage }))
);
const FaqPage = lazy(() =>
  import('./pages/FaqPage').then((m) => ({ default: m.FaqPage }))
);
const PolicyPage = lazy(() =>
  import('./pages/PolicyPage').then((m) => ({ default: m.PolicyPage }))
);
const CartPage = lazy(() =>
  import('./pages/CartPage').then((m) => ({ default: m.CartPage }))
);
const CheckoutPage = lazy(() =>
  import('./pages/CheckoutPage').then((m) => ({ default: m.CheckoutPage }))
);
const OrderSuccessPage = lazy(() =>
  import('./pages/OrderSuccessPage').then((m) => ({ default: m.OrderSuccessPage }))
);
const InvoicePage = lazy(() =>
  import('./pages/InvoicePage').then((m) => ({ default: m.InvoicePage }))
);
const LoginPage = lazy(() =>
  import('./pages/auth/LoginPage').then((m) => ({ default: m.LoginPage }))
);
const RegisterPage = lazy(() =>
  import('./pages/auth/RegisterPage').then((m) => ({ default: m.RegisterPage }))
);
const ForgotPasswordPage = lazy(() =>
  import('./pages/auth/ForgotPasswordPage').then((m) => ({ default: m.ForgotPasswordPage }))
);
const ResetPasswordPage = lazy(() =>
  import('./pages/auth/ResetPasswordPage').then((m) => ({ default: m.ResetPasswordPage }))
);
const ProfilePage = lazy(() =>
  import('./pages/user/ProfilePage').then((m) => ({ default: m.ProfilePage }))
);

const AdminDashboardPage = lazy(() =>
  import('./pages/admin/AdminDashboardPage').then((m) => ({ default: m.AdminDashboardPage }))
);
const AdminProductsPage = lazy(() =>
  import('./pages/admin/AdminProductsPage').then((m) => ({ default: m.AdminProductsPage }))
);
const AdminInventoryPage = lazy(() =>
  import('./pages/admin/AdminInventoryPage').then((m) => ({ default: m.AdminInventoryPage }))
);
const AdminProductFormPage = lazy(() =>
  import('./pages/admin/AdminProductFormPage').then((m) => ({ default: m.AdminProductFormPage }))
);
const AdminOrdersPage = lazy(() =>
  import('./pages/admin/AdminOrdersPage').then((m) => ({ default: m.AdminOrdersPage }))
);
const AdminOrderDetailPage = lazy(() =>
  import('./pages/admin/AdminOrderDetailPage').then((m) => ({ default: m.AdminOrderDetailPage }))
);
const AdminReturnsPage = lazy(() =>
  import('./pages/admin/AdminReturnsPage').then((m) => ({ default: m.AdminReturnsPage }))
);
const AdminUsersPage = lazy(() =>
  import('./pages/admin/AdminUsersPage').then((m) => ({ default: m.AdminUsersPage }))
);
const AdminUserDetailPage = lazy(() =>
  import('./pages/admin/AdminUserDetailPage').then((m) => ({ default: m.AdminUserDetailPage }))
);
const AdminBrandsPage = lazy(() =>
  import('./pages/admin/AdminBrandsPage').then((m) => ({ default: m.AdminBrandsPage }))
);
const AdminCategoriesPage = lazy(() =>
  import('./pages/admin/AdminCategoriesPage').then((m) => ({ default: m.AdminCategoriesPage }))
);
const AdminReviewsPage = lazy(() =>
  import('./pages/admin/AdminReviewsPage').then((m) => ({ default: m.AdminReviewsPage }))
);
const AdminSettingsPage = lazy(() =>
  import('./pages/admin/AdminSettingsPage').then((m) => ({ default: m.AdminSettingsPage }))
);
const AdminPromotionsPage = lazy(() =>
  import('./pages/admin/AdminPromotionsPage').then((m) => ({ default: m.AdminPromotionsPage }))
);
const AdminEmiPage = lazy(() =>
  import('./pages/admin/AdminEmiPage').then((m) => ({ default: m.AdminEmiPage }))
);
const AdminGstInvoicesPage = lazy(() =>
  import('./pages/admin/AdminGstInvoicesPage').then((m) => ({ default: m.AdminGstInvoicesPage }))
);
const AdminSupportPage = lazy(() =>
  import('./pages/admin/AdminSupportPage').then((m) => ({ default: m.AdminSupportPage }))
);
const AdminReportsPage = lazy(() =>
  import('./pages/admin/AdminReportsPage').then((m) => ({ default: m.AdminReportsPage }))
);

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <LenisProvider>
        <MiniCartProvider>
          <RouteTransitionProvider>
            <Suspense fallback={<LoadingState label="Loading..." />}>
              <Routes>
              {/* Print-ready standalone invoice */}
              <Route
                path="/orders/:orderId/invoice"
                element={
                  <ProtectedRoute>
                    <InvoicePage />
                  </ProtectedRoute>
                }
              />

              {/* Distraction-free focus checkout */}
              <Route
                path="/checkout"
                element={
                  <ProtectedRoute>
                    <CheckoutPage />
                  </ProtectedRoute>
                }
              />

              {/* Primary browsing hubs (Full Navbar + moving-cart Footer) */}
              <Route element={<StoreLayout showHeader showFooter />}>
                <Route index element={<HomePage />} />
                <Route path="/products" element={<ProductsPage />} />
              </Route>

              {/* Inner storefront pages (Back button bar + Footer) */}
              <Route element={<StoreLayout showHeader={false} showBackBar backFallback="/products" showFooter allowMiniCart />}>
                <Route path="/products/:id" element={<ProductDetailPage />} />
              </Route>

              <Route element={<StoreLayout showHeader={false} showBackBar backFallback="/" showFooter />}>
                <Route path="/emi" element={<EmiInfoPage />} />
                <Route path="/imei-checker" element={<ImeiCheckerPage />} />
                <Route path="/compare" element={<ComparePage />} />
                <Route path="/track-order" element={<TrackOrderPage />} />
                <Route path="/contact" element={<ContactPage />} />
                <Route path="/about" element={<AboutPage />} />
                <Route path="/faq" element={<FaqPage />} />
                <Route path="/policies" element={<PolicyPage />} />
              </Route>

              {/* Focused account & bag (Back button bar only — no Navbar, no Footer) */}
              <Route element={<StoreLayout showHeader={false} showBackBar backFallback="/" showFooter={false} allowMiniCart />}>
                <Route
                  path="/cart"
                  element={
                    <ProtectedRoute>
                      <CartPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/profile"
                  element={
                    <ProtectedRoute>
                      <ProfilePage />
                    </ProtectedRoute>
                  }
                />
              </Route>

              {/* Distraction-free focus flows (no Navbar, no Footer) */}
              <Route element={<StoreLayout showHeader={false} showFooter={false} />}>
                <Route path="/login" element={<LoginPage />} />
                <Route path="/register" element={<RegisterPage />} />
                <Route path="/forgot-password" element={<ForgotPasswordPage />} />
                <Route path="/reset-password" element={<ResetPasswordPage />} />
                <Route
                  path="/checkout/success/:orderId"
                  element={
                    <ProtectedRoute>
                      <OrderSuccessPage />
                    </ProtectedRoute>
                  }
                />
              </Route>

              {/* Admin & Staff Operations Suite */}
              <Route
                path="/admin"
                element={
                  <AdminRoute permission="admin.access">
                    <AdminLayout />
                  </AdminRoute>
                }
              >
                <Route
                  index
                  element={
                    <AdminRoute permission="dashboard.view">
                      <AdminDashboardPage />
                    </AdminRoute>
                  }
                />
                <Route
                  path="products"
                  element={
                    <AdminRoute permission="products.manage">
                      <AdminProductsPage />
                    </AdminRoute>
                  }
                />
                <Route
                  path="products/new"
                  element={
                    <AdminRoute permission="products.manage">
                      <AdminProductFormPage />
                    </AdminRoute>
                  }
                />
                <Route
                  path="products/:id/edit"
                  element={
                    <AdminRoute permission="products.manage">
                      <AdminProductFormPage />
                    </AdminRoute>
                  }
                />
                <Route
                  path="inventory"
                  element={
                    <AdminRoute permission="inventory.manage">
                      <AdminInventoryPage />
                    </AdminRoute>
                  }
                />
                <Route
                  path="orders"
                  element={
                    <AdminRoute permission="orders.manage">
                      <AdminOrdersPage />
                    </AdminRoute>
                  }
                />
                <Route
                  path="orders/:id"
                  element={
                    <AdminRoute permission="orders.manage">
                      <AdminOrderDetailPage />
                    </AdminRoute>
                  }
                />
                <Route
                  path="returns"
                  element={
                    <AdminRoute permission="returns.manage">
                      <AdminReturnsPage />
                    </AdminRoute>
                  }
                />
                <Route
                  path="users"
                  element={
                    <AdminRoute permission="users.view">
                      <AdminUsersPage />
                    </AdminRoute>
                  }
                />
                <Route
                  path="users/:id"
                  element={
                    <AdminRoute permission="users.view">
                      <AdminUserDetailPage />
                    </AdminRoute>
                  }
                />
                <Route
                  path="brands"
                  element={
                    <AdminRoute permission="brands.manage">
                      <AdminBrandsPage />
                    </AdminRoute>
                  }
                />
                <Route
                  path="categories"
                  element={
                    <AdminRoute permission="categories.manage">
                      <AdminCategoriesPage />
                    </AdminRoute>
                  }
                />
                <Route
                  path="reviews"
                  element={
                    <AdminRoute permission="reviews.moderate">
                      <AdminReviewsPage />
                    </AdminRoute>
                  }
                />
                <Route
                  path="promotions"
                  element={
                    <AdminRoute permission="promotions.manage">
                      <AdminPromotionsPage />
                    </AdminRoute>
                  }
                />
                <Route
                  path="emi"
                  element={
                    <AdminRoute permission="emi.manage">
                      <AdminEmiPage />
                    </AdminRoute>
                  }
                />
                <Route
                  path="gst"
                  element={
                    <AdminRoute permission="gst.manage">
                      <AdminGstInvoicesPage />
                    </AdminRoute>
                  }
                />
                <Route
                  path="support"
                  element={
                    <AdminRoute permission="support.manage">
                      <AdminSupportPage />
                    </AdminRoute>
                  }
                />
                <Route
                  path="reports"
                  element={
                    <AdminRoute permission="reports.export">
                      <AdminReportsPage />
                    </AdminRoute>
                  }
                />
                <Route
                  path="settings"
                  element={
                    <AdminRoute permission="settings.manage">
                      <AdminSettingsPage />
                    </AdminRoute>
                  }
                />
              </Route>

              <Route path="*" element={<AnimatedRedirect to="/" replace />} />
            </Routes>
            </Suspense>
          </RouteTransitionProvider>
        </MiniCartProvider>
      </LenisProvider>
    </MotionConfig>
  );
}
