import { useEffect } from 'react';
import { BrowserRouter, Navigate, Outlet, Route, Routes, useLocation, useParams } from 'react-router-dom';
import { AuthProvider } from '@/context/AuthContext';
import { WishlistProvider } from '@/context/WishlistContext';
import { CartProvider } from '@/context/CartContext';
import { AdminAuthProvider } from '@/context/AdminAuthContext';
import { CmsBootstrapProvider } from '@/context/CmsBootstrapContext';
import { Preloader } from '@/components/ui/Preloader';
import { PageTransition } from '@/components/ui/PageTransition';
import { ThemePreviewInspector } from '@/components/editor/ThemePreviewInspector';
import { TextOverridesApplier } from '@/components/editor/TextOverridesApplier';

import HomePage from '@/app/page';
import AllJewelryPage from '@/app/jewelry/page';
import CategoryPage from '@/app/jewelry/[category]/page';
import SearchPage from '@/app/search/page';
import ProductDetailPage from '@/app/products/[slug]/page';
import LoginPage from '@/app/login/page';
import CartPage from '@/app/cart/page';
import CheckoutPage from '@/app/checkout/page';
import TrackOrderPage from '@/app/track-order/page';
import AboutPage from '@/app/about/page';
import ContactPage from '@/app/contact/page';
import FaqsPage from '@/app/faqs/page';
import PolicyPage from '@/app/policies/[slug]/page';
import CmsPublicPage from '@/app/pages/[slug]/page';
import AppointmentsPage from '@/app/appointments/page';
import CustomRingBuilderPage from '@/app/custom-ring-builder/page';
import ComparePage from '@/app/compare/page';
import StyleQuizPage from '@/app/style-quiz/page';
import StyleGuideIndexPage from '@/app/style-guide/page';
import StyleGuideArticlePage from '@/app/style-guide/[slug]/page';
import VirtualTryOnPage from '@/app/virtual-try-on/page';
import TypographyPreviewPage from '@/app/typography-preview/page';
import NotFound from '@/app/not-found';

import AccountPage from '@/app/account/page';
import AddressesPage from '@/app/account/addresses/page';
import WishlistPage from '@/app/account/wishlist/page';
import OrdersPage from '@/app/account/orders/page';
import OrderDetailPage from '@/app/account/orders/[orderNumber]/page';
import CertificateVaultPage from '@/app/account/certificates/page';

import AdminLoginPage from '@/app/admin/login/page';
import AdminDashboardPage from '@/app/admin/page';
import AdminProductsPage from '@/app/admin/products/page';
import AdminNewProductPage from '@/app/admin/products/new/page';
import AdminProductEditPage from '@/app/admin/products/[id]/page';
import AdminCategoriesPage from '@/app/admin/categories/page';
import AdminDiamondsPage from '@/app/admin/diamonds/page';
import AdminPricingPage from '@/app/admin/pricing/page';
import AdminOrdersPage from '@/app/admin/orders/page';
import AdminOrderDetailPage from '@/app/admin/orders/[id]/page';
import AdminCustomersPage from '@/app/admin/customers/page';
import AdminCouponsPage from '@/app/admin/coupons/page';
import AdminCmsPage from '@/app/admin/cms/page';
import AdminReportsPage from '@/app/admin/reports/page';
import AdminSettingsPage from '@/app/admin/settings/page';
import AdminAppointmentsPage from '@/app/admin/appointments/page';
import AdminCustomRingsPage from '@/app/admin/custom-rings/page';
import AdminAuditLogsPage from '@/app/admin/audit-logs/page';
import AdminThemePage from '@/app/admin/theme/page';
import AdminLooksPage from '@/app/admin/looks/page';
import AdminPagesCmsPage from '@/app/admin/pages/page';
import AdminNewPage from '@/app/admin/pages/new/page';
import AdminEditPage from '@/app/admin/pages/[id]/page';
import AdminBlogCmsPage from '@/app/admin/blog/page';
import AdminNewBlogPage from '@/app/admin/blog/new/page';
import AdminEditBlogPage from '@/app/admin/blog/[id]/page';
import AdminNavigationPage from '@/app/admin/navigation/page';
import AdminMediaLibraryPage from '@/app/admin/media/page';
import AdminReviewsFaqsPage from '@/app/admin/reviews-faqs/page';
import AdminInventoryPage from '@/app/admin/inventory/page';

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
    <AdminAuthProvider>
      <Outlet />
    </AdminAuthProvider>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <ScrollToTop />
      <Preloader />
      <CmsBootstrapProvider>
      <AuthProvider>
        <WishlistProvider>
        <CartProvider>
          <PageTransition>
          <Routes>
            {/* Public Storefront */}
            <Route path="/" element={<HomePage />} />
            <Route path="/jewelry" element={<AllJewelryPage />} />
            <Route path="/jewelry/:category" element={<CategoryPage />} />
            <Route path="/search" element={<SearchPage />} />
            <Route path="/products/:slug" element={<ProductDetailPage />} />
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
          </PageTransition>
          <ThemePreviewInspector />
          <TextOverridesApplier />
        </CartProvider>
        </WishlistProvider>
      </AuthProvider>
      </CmsBootstrapProvider>
    </BrowserRouter>
  );
}
