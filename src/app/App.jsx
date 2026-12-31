import { Suspense, lazy } from 'react';
import { Route, Routes } from 'react-router-dom';
import { MotionConfig } from 'motion/react';
import { LenisProvider } from '@/contexts/SmoothScrollContext';
import { MiniCartProvider } from '@/contexts/MiniCartContext';
import { CraftSpecProvider } from '@/contexts/CraftSpecContext';
import { AnimatedRedirect, RouteTransitionProvider } from '@/contexts/RouteTransitionContext';
import { SPRING_SETTLE } from '@/utils/animations';
import { StoreLayout } from '@/components/layout/StoreLayout';
import { ProtectedRoute, AdminRoute } from '@/app/RouteGuards';
import { LoadingState } from '@/components/ui/LoadingSpinner';
import { HomePage } from '@/features/home/HomePage';

const AdminConsolePage = lazy(() =>
  import('@/features/admin/AdminConsolePage').then((m) => ({ default: m.AdminConsolePage }))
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
const AuthPage = lazy(() =>
  import('@/features/auth/AuthPage').then((m) => ({ default: m.AuthPage }))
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

export default function App() {
  return (
    <MotionConfig reducedMotion="user" transition={SPRING_SETTLE}>
      <CraftSpecProvider>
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
                <Route element={<StoreLayout showHeader={false} showFooter={false} />}>
                  <Route path="/products" element={<ProductsPage />} />
                  <Route path="/products/:id" element={<ProductDetailPage />} />
                </Route>

                {/* Focused utility, support & legal pages (floating Back pill + centered Silo — no Navbar, no Footer) */}
                <Route element={<StoreLayout showHeader={false} showBackBar backFallback="/" showFooter={false} />}>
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
                <Route element={<StoreLayout showHeader={false} showBackBar backFallback="/" showFooter={false} />}>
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
                  <Route path="/login" element={<AuthPage />} />
                  <Route path="/register" element={<AuthPage />} />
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

                {/* Unified Single-Page Admin Operations Console (imports all modular admin features) */}
                <Route
                  path="/admin/*"
                  element={
                    <AdminRoute permission="admin.access">
                      <AdminConsolePage />
                    </AdminRoute>
                  }
                />

                <Route path="*" element={<AnimatedRedirect to="/" replace />} />
              </Routes>
            </Suspense>
            </RouteTransitionProvider>
          </MiniCartProvider>
        </LenisProvider>
      </CraftSpecProvider>
    </MotionConfig>
  );
}
