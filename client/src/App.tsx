import { lazy, Suspense } from 'react'
import { BrowserRouter, Link, Navigate, Route, Routes, useLocation, useParams } from 'react-router-dom'
import { Toaster } from 'sonner'
import { StoreProvider } from '@/providers/store'
import { AuthProvider, useAuth } from '@/providers/auth'
import { CartProvider } from '@/providers/cart'
import { StoreLayout } from '@/components/layout/StoreLayout'
import { AccountLayout } from '@/components/layout/AccountLayout'
import { AdminLayout } from '@/components/layout/AdminLayout'
import { CustomCursor } from '@/components/layout/CustomCursor'
import { Button } from '@/components/ui/button'
import { Spinner } from '@/components/ui/data'
import { SeasonalLoader } from '@/seasonal/SeasonalLoader'

import { HomePage } from '@/pages/Home'
import { ShopPage } from '@/pages/Shop'
import { ProductPage } from '@/pages/Product'
import { CartPage } from '@/pages/Cart'
import { CheckoutPage } from '@/pages/Checkout'
import { OrderConfirmationPage } from '@/pages/OrderConfirmation'
import { PaymentPage } from '@/pages/Payment'
import { LoginPage } from '@/pages/auth/Login'
import { RegisterPage } from '@/pages/auth/Register'
import { ForgotPasswordPage, ResetPasswordPage } from '@/pages/auth/Password'
import { VerifyEmailPage } from '@/pages/auth/VerifyEmail'
import { SupportPage } from '@/pages/Support'
import { FaqPage } from '@/pages/Faq'
import { ContactPage } from '@/pages/Contact'
import { PoliciesPage } from '@/pages/Policies'
import { NotFoundPage } from '@/pages/NotFound'
import { AccountOverviewPage } from '@/pages/account/Overview'
import { AccountOrdersPage } from '@/pages/account/Orders'
import { AccountOrderDetailPage } from '@/pages/account/OrderDetail'
import { AccountDeliveriesPage } from '@/pages/account/Deliveries'
import { AccountLicenseKeysPage } from '@/pages/account/LicenseKeys'
import { AccountWishlistPage } from '@/pages/account/Wishlist'
import { AccountReviewsPage } from '@/pages/account/Reviews'
import { AccountSupportPage } from '@/pages/account/Support'
import { AccountTicketDetailPage } from '@/pages/account/TicketDetail'
import { AccountSettingsPage } from '@/pages/account/Settings'
// The admin panel is only loaded for administrators, keeping the storefront bundle lean.
const AdminLoginPage = lazy(() => import('@/pages/admin/Login').then((m) => ({ default: m.AdminLoginPage })))
const AdminDashboardPage = lazy(() => import('@/pages/admin/Dashboard').then((m) => ({ default: m.AdminDashboardPage })))
const AdminProductsPage = lazy(() => import('@/pages/admin/Products').then((m) => ({ default: m.AdminProductsPage })))
const AdminProductEditorPage = lazy(() => import('@/pages/admin/ProductEditor').then((m) => ({ default: m.AdminProductEditorPage })))
const AdminCategoriesPage = lazy(() => import('@/pages/admin/Categories').then((m) => ({ default: m.AdminCategoriesPage })))
const AdminInventoryPage = lazy(() => import('@/pages/admin/Inventory').then((m) => ({ default: m.AdminInventoryPage })))
const AdminOrdersPage = lazy(() => import('@/pages/admin/Orders').then((m) => ({ default: m.AdminOrdersPage })))
const AdminOrderDetailPage = lazy(() => import('@/pages/admin/OrderDetail').then((m) => ({ default: m.AdminOrderDetailPage })))
const AdminReviewsPage = lazy(() => import('@/pages/admin/Reviews').then((m) => ({ default: m.AdminReviewsPage })))
const AdminFaqsPage = lazy(() => import('@/pages/admin/Faqs').then((m) => ({ default: m.AdminFaqsPage })))
const AdminCouponsPage = lazy(() => import('@/pages/admin/Coupons').then((m) => ({ default: m.AdminCouponsPage })))
const AdminCustomersPage = lazy(() => import('@/pages/admin/Customers').then((m) => ({ default: m.AdminCustomersPage })))
const AdminCustomerDetailPage = lazy(() => import('@/pages/admin/CustomerDetail').then((m) => ({ default: m.AdminCustomerDetailPage })))
const AdminSupportPage = lazy(() => import('@/pages/admin/Support').then((m) => ({ default: m.AdminSupportPage })))
const AdminTicketDetailPage = lazy(() => import('@/pages/admin/TicketDetail').then((m) => ({ default: m.AdminTicketDetailPage })))
const AdminSettingsPage = lazy(() => import('@/pages/admin/Settings').then((m) => ({ default: m.AdminSettingsPage })))
const AdminPaymentGatewaysPage = lazy(() =>
  import('@/pages/admin/PaymentGateways').then((m) => ({ default: m.AdminPaymentGatewaysPage })),
)
const AdminPaymentsPage = lazy(() => import('@/pages/admin/Payments').then((m) => ({ default: m.AdminPaymentsPage })))
const AdminAnalyticsPage = lazy(() => import('@/pages/admin/Analytics').then((m) => ({ default: m.AdminAnalyticsPage })))
const AdminAuditPage = lazy(() => import('@/pages/admin/Audit').then((m) => ({ default: m.AdminAuditPage })))


function RequireAuth({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth()
  const location = useLocation()

  if (loading) {
    return (
      <div className="container flex min-h-[50vh] items-center justify-center gap-2 text-sm text-ink-muted">
        <Spinner /> Loading your account…
      </div>
    )
  }

  if (!user) {
    return (
      <div className="container flex min-h-[50vh] flex-col items-center justify-center gap-3 text-center">
        <h1 className="font-display text-2xl font-semibold tracking-tight">Sign in to continue</h1>
        <p className="max-w-sm text-sm text-ink-muted">Your orders, deliveries and tickets live in your account.</p>
        <div className="flex gap-2">
          <Button asChild>
            <Link to="/login" state={{ from: location.pathname }}>
              Sign in
            </Link>
          </Button>
          <Button asChild variant="outline">
            <Link to="/register">Create account</Link>
          </Button>
        </div>
      </div>
    )
  }

  return <>{children}</>
}

function CategoryPage() {
  const { slug = '' } = useParams()
  return <ShopPage key={slug} categorySlug={slug} />
}

function PageFallback() {
  return <SeasonalLoader />
}

export function App() {
  return (
    <StoreProvider>
      <AuthProvider>
        <CartProvider>
          <BrowserRouter>
            <Suspense fallback={<PageFallback />}>
            <Routes>
              <Route element={<StoreLayout />}>
                <Route index element={<HomePage />} />
                <Route path="shop" element={<ShopPage />} />
                <Route path="category/:slug" element={<CategoryPage />} />
                <Route path="product/:slug" element={<ProductPage />} />
                <Route path="cart" element={<CartPage />} />
                <Route path="checkout" element={<CheckoutPage />} />
                <Route path="order/:orderNumber" element={<OrderConfirmationPage />} />
                <Route path="pay/:orderNumber" element={<PaymentPage />} />
                <Route path="login" element={<LoginPage />} />
                <Route path="register" element={<RegisterPage />} />
                <Route path="forgot-password" element={<ForgotPasswordPage />} />
                <Route path="reset-password" element={<ResetPasswordPage />} />
                <Route path="verify-email" element={<VerifyEmailPage />} />
                <Route path="support" element={<SupportPage />} />
                <Route path="faq" element={<FaqPage />} />
                <Route path="contact" element={<ContactPage />} />
                <Route path="policies/:doc" element={<PoliciesPage />} />

                <Route
                  path="account"
                  element={
                    <RequireAuth>
                      <AccountLayout />
                    </RequireAuth>
                  }
                >
                  <Route index element={<AccountOverviewPage />} />
                  <Route path="orders" element={<AccountOrdersPage />} />
                  <Route path="orders/:orderNumber" element={<AccountOrderDetailPage />} />
                  <Route path="deliveries" element={<AccountDeliveriesPage />} />
                  <Route path="license-keys" element={<AccountLicenseKeysPage />} />
                  <Route path="wishlist" element={<AccountWishlistPage />} />
                  <Route path="reviews" element={<AccountReviewsPage />} />
                  <Route path="support" element={<AccountSupportPage />} />
                  <Route path="support/:ticketNumber" element={<AccountTicketDetailPage />} />
                  <Route path="settings" element={<AccountSettingsPage />} />
                </Route>

                <Route path="*" element={<NotFoundPage />} />
              </Route>

              <Route path="/admin/login" element={<AdminLoginPage />} />

              
              <Route path="/admin" element={<AdminLayout />}>
                <Route index element={<AdminDashboardPage />} />
                <Route path="analytics" element={<AdminAnalyticsPage />} />
                <Route path="products" element={<AdminProductsPage />} />
                <Route path="products/new" element={<AdminProductEditorPage />} />
                <Route path="products/:id" element={<AdminProductEditorPage />} />
                <Route path="categories" element={<AdminCategoriesPage />} />
                <Route path="inventory" element={<AdminInventoryPage />} />
                <Route path="orders" element={<AdminOrdersPage />} />
                <Route path="orders/:id" element={<AdminOrderDetailPage />} />
                <Route path="reviews" element={<AdminReviewsPage />} />
                <Route path="faqs" element={<AdminFaqsPage />} />
                <Route path="coupons" element={<AdminCouponsPage />} />
                <Route path="customers" element={<AdminCustomersPage />} />
                <Route path="customers/:id" element={<AdminCustomerDetailPage />} />
                <Route path="support" element={<AdminSupportPage />} />
                <Route path="support/:id" element={<AdminTicketDetailPage />} />
                <Route path="settings" element={<AdminSettingsPage />} />
                <Route path="settings/payment-gateways" element={<AdminPaymentGatewaysPage />} />
                <Route path="payments" element={<AdminPaymentsPage />} />
                <Route path="audit" element={<AdminAuditPage />} />
                <Route path="*" element={<Navigate to="/admin" replace />} />
              </Route>
            </Routes>
            </Suspense>

            <CustomCursor />
            <Toaster position="top-right" richColors closeButton toastOptions={{ duration: 4000 }} />
          </BrowserRouter>
        </CartProvider>
      </AuthProvider>
    </StoreProvider>
  )
}
