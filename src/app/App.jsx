import { Suspense, lazy } from 'react';
import { Route, Routes } from 'react-router-dom';
import { MotionConfig } from 'motion/react';
import { LenisProvider } from '@/contexts/SmoothScrollContext';
import { MiniCartProvider } from '@/contexts/MiniCartContext';
import { AnimatedRedirect, RouteTransitionProvider } from '@/contexts/RouteTransitionContext';
import { SPRING_GLASS_BOUNCE } from '@/utils/animations';
import { StoreLayout } from '@/components/layout/StoreLayout';
import { ProtectedRoute, AdminRoute } from '@/app/RouteGuards';
import { LoadingState } from '@/components/ui/LoadingSpinner';
import { HomePage } from '@/features/home/HomePage';

const AdminLayout = lazy(() =>
  import('@/components/layout/AdminLayout').then((m) => ({ default: m.AdminLayout }))
);
const ProductsPage = lazy(() =>
  import('@/features/catalog/CatalogPage').then((m) => ({ default: m.ProductsPage }))
);
const ProductDetailPage = lazy(() =>
  import('@/features/catalog/ProductDetailPage').then((m) => ({ default: m.ProductDetailPage }))
);
const EmiInfoPage = lazy(() =>
  import('@/features/services/EmiPlannerPage').then((m) => ({ default: m.EmiInfoPage }))
);
const ImeiCheckerPage = lazy(() =>
  import('@/features/services/DeviceWarrantyCheckerPage').then((m) => ({ default: m.ImeiCheckerPage }))
);
const ComparePage = lazy(() =>
  import('@/features/catalog/ProductComparisonPage').then((m) => ({ default: m.ComparePage }))
);
const TrackOrderPage = lazy(() =>
  import('@/features/services/OrderTrackingPage').then((m) => ({ default: m.TrackOrderPage }))
);
const ContactPage = lazy(() =>
  import('@/features/info/ContactPage').then((m) => ({ default: m.ContactPage }))
);
const AboutPage = lazy(() =>
  import('@/features/info/AboutPage').then((m) => ({ default: m.AboutPage }))
);
const FaqPage = lazy(() =>
  import('@/features/info/FaqPage').then((m) => ({ default: m.FaqPage }))
);
const PolicyPage = lazy(() =>
  import('@/features/info/PoliciesPage').then((m) => ({ default: m.PolicyPage }))
);
const CartPage = lazy(() =>
  import('@/features/checkout/CartPage').then((m) => ({ default: m.CartPage }))
);
const CheckoutPage = lazy(() =>
  import('@/features/checkout/CheckoutPage').then((m) => ({ default: m.CheckoutPage }))
);
const OrderSuccessPage = lazy(() =>
  import('@/features/checkout/OrderConfirmationPage').then((m) => ({ default: m.OrderSuccessPage }))
);
const InvoicePage = lazy(() =>
  import('@/features/checkout/TaxInvoicePage').then((m) => ({ default: m.InvoicePage }))
);
const LoginPage = lazy(() =>
  import('@/features/auth/LoginPage').then((m) => ({ default: m.LoginPage }))
);
const RegisterPage = lazy(() =>
  import('@/features/auth/RegisterPage').then((m) => ({ default: m.RegisterPage }))
);
const ForgotPasswordPage = lazy(() =>
  import('@/features/auth/ForgotPasswordPage').then((m) => ({ default: m.ForgotPasswordPage }))
);
const ResetPasswordPage = lazy(() =>
  import('@/features/auth/ResetPasswordPage').then((m) => ({ default: m.ResetPasswordPage }))
);
const ProfilePage = lazy(() =>
  import('@/features/account/AccountProfilePage').then((m) => ({ default: m.ProfilePage }))
);

const AdminDashboardPage = lazy(() =>
  import('@/features/admin/AdminDashboardPage').then((m) => ({ default: m.AdminDashboardPage }))
);
const AdminProductsPage = lazy(() =>
  import('@/features/admin/AdminProductsPage').then((m) => ({ default: m.AdminProductsPage }))
);
const AdminInventoryPage = lazy(() =>
  import('@/features/admin/AdminInventoryPage').then((m) => ({ default: m.AdminInventoryPage }))
);
const AdminProductFormPage = lazy(() =>
  import('@/features/admin/AdminProductEditorPage').then((m) => ({ default: m.AdminProductFormPage }))
);
const AdminOrdersPage = lazy(() =>
  import('@/features/admin/AdminOrdersPage').then((m) => ({ default: m.AdminOrdersPage }))
);
const AdminOrderDetailPage = lazy(() =>
  import('@/features/admin/AdminOrderDetailPage').then((m) => ({ default: m.AdminOrderDetailPage }))
);
const AdminReturnsPage = lazy(() =>
  import('@/features/admin/AdminReturnsPage').then((m) => ({ default: m.AdminReturnsPage }))
);
const AdminUsersPage = lazy(() =>
  import('@/features/admin/AdminUsersPage').then((m) => ({ default: m.AdminUsersPage }))
);
const AdminUserDetailPage = lazy(() =>
  import('@/features/admin/AdminUserDetailPage').then((m) => ({ default: m.AdminUserDetailPage }))
);
const AdminBrandsPage = lazy(() =>
  import('@/features/admin/AdminBrandsPage').then((m) => ({ default: m.AdminBrandsPage }))
);
const AdminCategoriesPage = lazy(() =>
  import('@/features/admin/AdminCategoriesPage').then((m) => ({ default: m.AdminCategoriesPage }))
);
const AdminReviewsPage = lazy(() =>
  import('@/features/admin/AdminReviewsPage').then((m) => ({ default: m.AdminReviewsPage }))
);
const AdminSettingsPage = lazy(() =>
  import('@/features/admin/AdminSettingsPage').then((m) => ({ default: m.AdminSettingsPage }))
);
const AdminPromotionsPage = lazy(() =>
  import('@/features/admin/AdminPromotionsPage').then((m) => ({ default: m.AdminPromotionsPage }))
);
const AdminEmiPage = lazy(() =>
  import('@/features/admin/AdminEmiPlansPage').then((m) => ({ default: m.AdminEmiPage }))
);
const AdminGstInvoicesPage = lazy(() =>
  import('@/features/admin/AdminGstInvoicesPage').then((m) => ({ default: m.AdminGstInvoicesPage }))
);
const AdminSupportPage = lazy(() =>
  import('@/features/admin/AdminSupportWarrantyPage').then((m) => ({ default: m.AdminSupportPage }))
);
const AdminReportsPage = lazy(() =>
  import('@/features/admin/AdminReportsPage').then((m) => ({ default: m.AdminReportsPage }))
);

export default function App() {
  return (
    <MotionConfig reducedMotion="user" transition={SPRING_GLASS_BOUNCE}>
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

              {/* Primary homepage hub (Full Navbar + moving-cart Footer) */}
              <Route element={<StoreLayout showHeader showFooter />}>
                <Route index element={<HomePage />} />
              </Route>

              {/* Focused catalog & product showroom (Own Back button — no Navbar, no Footer) */}
              <Route element={<StoreLayout showHeader={false} showFooter={false} allowMiniCart />}>
                <Route path="/products" element={<ProductsPage />} />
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
