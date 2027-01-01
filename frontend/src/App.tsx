import { Suspense, lazy, useEffect } from 'react';
import { BrowserRouter, Navigate, Outlet, Route, Routes, useLocation, useParams } from 'react-router-dom';
import { AuthProvider } from '@/context/AuthContext';
import { WishlistProvider } from '@/context/WishlistContext';
import { CartProvider } from '@/context/CartContext';
import { AdminAuthProvider } from '@/context/AdminAuthContext';
import { CmsBootstrapProvider } from '@/context/CmsBootstrapContext';
import { Preloader } from '@/components/ui/Preloader';
import { PageTransition } from '@/components/ui/PageTransition';
import { ErrorBoundary } from '@/components/ui/ErrorBoundary';
import { ThemePreviewInspector } from '@/components/editor/ThemePreviewInspector';
import { TextOverridesApplier } from '@/components/editor/TextOverridesApplier';
import { CalliroConcierge } from '@/components/chat/CalliroConcierge';

// Keep core storefront landing route eager for fastest initial paint
import HomePage from '@/app/page';

// Route-level code splitting for secondary storefront pages
const AllJewelryPage = lazy(() => import('@/app/jewelry/page'));
const CategoryPage = lazy(() => import('@/app/jewelry/[category]/page'));
const SearchPage = lazy(() => import('@/app/search/page'));
const ProductDetailPage = lazy(() => import('@/app/products/[slug]/page'));
const LoginPage = lazy(() => import('@/app/login/page'));
const CartPage = lazy(() => import('@/app/cart/page'));
const CheckoutPage = lazy(() => import('@/app/checkout/page'));
const TrackOrderPage = lazy(() => import('@/app/track-order/page'));
const AboutPage = lazy(() => import('@/app/about/page'));
const ContactPage = lazy(() => import('@/app/contact/page'));
const FaqsPage = lazy(() => import('@/app/faqs/page'));
const PolicyPage = lazy(() => import('@/app/policies/[slug]/page'));
const CmsPublicPage = lazy(() => import('@/app/pages/[slug]/page'));
const AppointmentsPage = lazy(() => import('@/app/appointments/page'));
const CustomRingBuilderPage = lazy(() => import('@/app/custom-ring-builder/page'));
const ComparePage = lazy(() => import('@/app/compare/page'));
const StyleQuizPage = lazy(() => import('@/app/style-quiz/page'));
const StyleGuideIndexPage = lazy(() => import('@/app/style-guide/page'));
const StyleGuideArticlePage = lazy(() => import('@/app/style-guide/[slug]/page'));
const VirtualTryOnPage = lazy(() => import('@/app/virtual-try-on/page'));
const TypographyPreviewPage = lazy(() => import('@/app/typography-preview/page'));
const NotFound = lazy(() => import('@/app/not-found'));

// Customer account routes
const AccountPage = lazy(() => import('@/app/account/page'));
const AccountProfilePage = lazy(() => import('@/app/account/profile/page'));
const AccountAppointmentsPage = lazy(() => import('@/app/account/appointments/page'));
const AddressesPage = lazy(() => import('@/app/account/addresses/page'));
const WishlistPage = lazy(() => import('@/app/account/wishlist/page'));
const OrdersPage = lazy(() => import('@/app/account/orders/page'));
const OrderDetailPage = lazy(() => import('@/app/account/orders/[orderNumber]/page'));
const CertificateVaultPage = lazy(() => import('@/app/account/certificates/page'));

// Admin CMS & Operations routes (heavy; never downloaded by storefront shoppers)
const AdminLoginPage = lazy(() => import('@/app/admin/login/page'));
const AdminDashboardPage = lazy(() => import('@/app/admin/page'));
const AdminProductsPage = lazy(() => import('@/app/admin/products/page'));
const AdminNewProductPage = lazy(() => import('@/app/admin/products/new/page'));
const AdminProductEditPage = lazy(() => import('@/app/admin/products/[id]/page'));
const AdminCategoriesPage = lazy(() => import('@/app/admin/categories/page'));
const AdminDiamondsPage = lazy(() => import('@/app/admin/diamonds/page'));
const AdminPricingPage = lazy(() => import('@/app/admin/pricing/page'));
const AdminOrdersPage = lazy(() => import('@/app/admin/orders/page'));
const AdminOrderDetailPage = lazy(() => import('@/app/admin/orders/[id]/page'));
const AdminCustomersPage = lazy(() => import('@/app/admin/customers/page'));
const AdminCouponsPage = lazy(() => import('@/app/admin/coupons/page'));
const AdminCmsPage = lazy(() => import('@/app/admin/cms/page'));
const AdminReportsPage = lazy(() => import('@/app/admin/reports/page'));
const AdminSettingsPage = lazy(() => import('@/app/admin/settings/page'));
const AdminAppointmentsPage = lazy(() => import('@/app/admin/appointments/page'));
const AdminCustomRingsPage = lazy(() => import('@/app/admin/custom-rings/page'));
const AdminAuditLogsPage = lazy(() => import('@/app/admin/audit-logs/page'));
const AdminThemePage = lazy(() => import('@/app/admin/theme/page'));
const AdminLooksPage = lazy(() => import('@/app/admin/looks/page'));
const AdminPagesCmsPage = lazy(() => import('@/app/admin/pages/page'));
const AdminNewPage = lazy(() => import('@/app/admin/pages/new/page'));
const AdminEditPage = lazy(() => import('@/app/admin/pages/[id]/page'));
const AdminBlogCmsPage = lazy(() => import('@/app/admin/blog/page'));
const AdminNewBlogPage = lazy(() => import('@/app/admin/blog/new/page'));
const AdminEditBlogPage = lazy(() => import('@/app/admin/blog/[id]/page'));
const AdminNavigationPage = lazy(() => import('@/app/admin/navigation/page'));
const AdminMediaLibraryPage = lazy(() => import('@/app/admin/media/page'));
const AdminReviewsFaqsPage = lazy(() => import('@/app/admin/reviews-faqs/page'));
const AdminInventoryPage = lazy(() => import('@/app/admin/inventory/page'));
const AdminConciergeLogsPage = lazy(() => import('@/app/admin/concierge/page'));

function RouteLoadingFallback() {
  return (
    <div className="flex min-h-[50vh] items-center justify-center bg-white">
      <div className="h-8 w-8 animate-spin rounded-full border-2 border-[#5C4142]/20 border-t-[#5C4142]" />
    </div>
  );
}

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

function CategoryAliasRedirect() {
  const { category } = useParams<{ category: string }>();
  return <Navigate to={`/jewelry/${category || ''}`} replace />;
}

function AdminProviderOutlet() {
  return (
    <ErrorBoundary scope="admin" fallbackTitle="Admin panel error">
      <AdminAuthProvider>
        <Suspense fallback={<RouteLoadingFallback />}>
          <Outlet />
        </Suspense>
      </AdminAuthProvider>
    </ErrorBoundary>
  );
}

export default function App() {
  return (
    <ErrorBoundary scope="app">
      <BrowserRouter>
        <ScrollToTop />
        <Preloader />
        <CmsBootstrapProvider>
        <AuthProvider>
          <WishlistProvider>
          <CartProvider>
            <PageTransition>
            <Suspense fallback={<RouteLoadingFallback />}>
            <Routes>
            {/* Public Storefront */}
            <Route path="/" element={<HomePage />} />
            <Route path="/jewelry" element={<AllJewelryPage />} />
            <Route path="/jewelry/:category" element={<CategoryPage />} />
            <Route path="/search" element={<SearchPage />} />
            <Route path="/products/:slug" element={<ProductDetailPage />} />
            <Route path="/product/:categoryId/:productId/:slug" element={<ProductDetailPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/cart" element={<CartPage />} />
            <Route path="/checkout" element={<CheckoutPage />} />
            <Route path="/track-order" element={<TrackOrderPage />} />
            <Route path="/about" element={<AboutPage />} />
            <Route path="/contact" element={<ContactPage />} />
            <Route path="/faqs" element={<FaqsPage />} />
            <Route path="/policies/:slug" element={<PolicyPage />} />
            <Route path="/pages/:slug" element={<CmsPublicPage />} />

            {/* Phase 2 & Phase 3 */}
            <Route path="/appointments" element={<AppointmentsPage />} />
            <Route path="/custom-ring-builder" element={<CustomRingBuilderPage />} />
            <Route path="/compare" element={<ComparePage />} />
            <Route path="/style-quiz" element={<StyleQuizPage />} />
            <Route path="/style-guide" element={<StyleGuideIndexPage />} />
            <Route path="/style-guide/:slug" element={<StyleGuideArticlePage />} />
            <Route path="/blog" element={<Navigate to="/style-guide" replace />} />
            <Route path="/virtual-try-on" element={<VirtualTryOnPage />} />
            <Route path="/typography-preview" element={<TypographyPreviewPage />} />

            {/* Customer Account */}
            <Route path="/account" element={<AccountPage />} />
            <Route path="/account/profile" element={<AccountProfilePage />} />
            <Route path="/account/appointments" element={<AccountAppointmentsPage />} />
            <Route path="/account/addresses" element={<AddressesPage />} />
            <Route path="/account/wishlist" element={<WishlistPage />} />
            <Route path="/account/orders" element={<OrdersPage />} />
            <Route path="/account/orders/:orderNumber" element={<OrderDetailPage />} />
            <Route path="/account/certificates" element={<CertificateVaultPage />} />

            {/* Admin Panel */}
            <Route path="/admin" element={<AdminProviderOutlet />}>
              <Route path="login" element={<AdminLoginPage />} />
              <Route index element={<AdminDashboardPage />} />
              <Route path="products" element={<AdminProductsPage />} />
              <Route path="products/new" element={<AdminNewProductPage />} />
              <Route path="products/:id" element={<AdminProductEditPage />} />
              <Route path="categories" element={<AdminCategoriesPage />} />
              <Route path="diamonds" element={<AdminDiamondsPage />} />
              <Route path="pricing" element={<AdminPricingPage />} />
              <Route path="orders" element={<AdminOrdersPage />} />
              <Route path="orders/:id" element={<AdminOrderDetailPage />} />
              <Route path="customers" element={<AdminCustomersPage />} />
              <Route path="coupons" element={<AdminCouponsPage />} />
              <Route path="cms" element={<AdminCmsPage />} />
              <Route path="reports" element={<AdminReportsPage />} />
              <Route path="settings" element={<AdminSettingsPage />} />
              <Route path="appointments" element={<AdminAppointmentsPage />} />
              <Route path="custom-rings" element={<AdminCustomRingsPage />} />
              <Route path="audit-logs" element={<AdminAuditLogsPage />} />
              <Route path="theme" element={<AdminThemePage />} />
              <Route path="looks" element={<AdminLooksPage />} />
              <Route path="pages" element={<AdminPagesCmsPage />} />
              <Route path="pages/new" element={<AdminNewPage />} />
              <Route path="pages/:id" element={<AdminEditPage />} />
              <Route path="blog" element={<AdminBlogCmsPage />} />
              <Route path="blog/new" element={<AdminNewBlogPage />} />
              <Route path="blog/:id" element={<AdminEditBlogPage />} />
              <Route path="navigation" element={<AdminNavigationPage />} />
              <Route path="media" element={<AdminMediaLibraryPage />} />
              <Route path="reviews-faqs" element={<AdminReviewsFaqsPage />} />
              <Route path="inventory" element={<AdminInventoryPage />} />
              <Route path="concierge" element={<AdminConciergeLogsPage />} />
            </Route>

            {/* Route Aliases (prevent 404s from British/alternate CMS links) */}
            <Route path="/jewellery" element={<Navigate to="/jewelry" replace />} />
            <Route path="/jewellery/:category" element={<CategoryAliasRedirect />} />
            <Route path="/book-appointment" element={<Navigate to="/appointments" replace />} />
            <Route path="/custom-ring" element={<Navigate to="/custom-ring-builder" replace />} />
            <Route path="/certificates" element={<Navigate to="/account/certificates" replace />} />

            {/* 404 Fallback */}
            <Route path="*" element={<NotFound />} />
          </Routes>
            </Suspense>
          </PageTransition>
          <ThemePreviewInspector />
          <TextOverridesApplier />
          <CalliroConcierge />
        </CartProvider>
        </WishlistProvider>
      </AuthProvider>
      </CmsBootstrapProvider>
    </BrowserRouter>
    </ErrorBoundary>
  );
}
