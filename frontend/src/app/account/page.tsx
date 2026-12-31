import { useState } from 'react';
import { createPortal } from 'react-dom';
import Link from '@/compat/link';
import { Header } from '@/components/layout/Header';
import { Footer } from '@/components/layout/Footer';
import { Container } from '@/components/ui/Container';
import { Button } from '@/components/ui/Button';
import { AccountPageSkeleton } from '@/components/ui/Skeletons';
import { TemplateRenderer } from '@/components/theme/TemplateRenderer';
import { useThemeTemplate } from '@/lib/useThemeTemplate';
import { useAuth } from '@/context/AuthContext';

export default function AccountPage() {
  const { customer, loading, logout } = useAuth();
  const [confirmSignOut, setConfirmSignOut] = useState(false);
  const { sections: templateSections } = useThemeTemplate('account');
  const mainSection =
    templateSections.find((s) => s.id === 'account-dashboard' || s.type === 'rich_text') || null;

  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <main className="flex-1 py-12">
        <Container
          className="max-w-4xl"
          data-section-id={mainSection?.id || 'account-dashboard'}
          data-section-type={mainSection?.type || 'rich_text'}
          data-section-label={mainSection?.label || 'Account Dashboard'}
          style={
            mainSection?.style?.backgroundColor
              ? { backgroundColor: mainSection.style.backgroundColor }
              : undefined
          }
        >
          {loading ? (
            <AccountPageSkeleton cards={4} />
          ) : !customer ? (
            <div className="rounded-sm border border-hairline bg-surface p-10 text-center">
              <h1
                style={
                  mainSection?.style?.headingColor
                    ? { color: mainSection.style.headingColor }
                    : undefined
                }
                className="font-display text-3xl text-ink"
              >
                {mainSection?.heading || 'Sign in to view your account'}
              </h1>
              <p className="mt-2 text-xs text-stone">
                {mainSection?.body ||
                  'Manage addresses, saved wishlist, digital certificates, and order tracking.'}
              </p>
              <Link href="/login" className="mt-5 inline-block">
                <Button>{mainSection?.ctaLabel || 'Sign In'}</Button>
              </Link>
            </div>
          ) : (
            <div className="space-y-8">
              <div className="flex flex-col justify-between gap-4 border-b border-hairline pb-5 sm:flex-row sm:items-end">
                <div>
                  {mainSection?.eyebrow && (
                    <p className="mb-1 text-[11px] font-medium uppercase tracking-[0.1em] text-champagne-dark">
                      {mainSection.eyebrow}
                    </p>
                  )}
                  <h1
                    style={
                      mainSection?.style?.headingColor
                        ? { color: mainSection.style.headingColor }
                        : undefined
                    }
                    className="font-display text-4xl font-medium text-ink"
                  >
                    {mainSection?.heading || 'My Account'}
                  </h1>
                  <p className="mt-1 text-xs text-stone">{customer.email || customer.phone}</p>
                </div>
                <Button variant="outline" onClick={() => setConfirmSignOut(true)}>Sign Out</Button>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <Link href="/account/orders" className="rounded-sm border border-hairline bg-surface p-5 hover:border-champagne">
                  <p className="font-display text-2xl text-ink">Orders</p>
                  <p className="mt-1 text-xs text-stone">History &amp; tracking timeline</p>
                </Link>
                <Link href="/account/addresses" className="rounded-sm border border-hairline bg-surface p-5 hover:border-champagne">
                  <p className="font-display text-2xl text-ink">Addresses</p>
                  <p className="mt-1 text-xs text-stone">Saved Indian addresses</p>
                </Link>
                <Link href="/account/wishlist" className="rounded-sm border border-hairline bg-surface p-5 hover:border-champagne">
                  <p className="font-display text-2xl text-ink">Wishlist</p>
                  <p className="mt-1 text-xs text-stone">Saved lab-grown pieces</p>
                </Link>
                <Link href="/account/certificates" className="rounded-sm border border-hairline bg-surface p-5 hover:border-champagne">
                  <p className="font-display text-2xl text-ink">Certificate Vault</p>
                  <p className="mt-1 text-xs text-stone">QR ownership &amp; PDFs</p>
                </Link>
              </div>
            </div>
          )}
        </Container>
        <TemplateRenderer
          sections={templateSections}
          excludeTypes={mainSection ? ['rich_text'] : []}
        />
      </main>
      <Footer />
      {confirmSignOut &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Confirm Sign Out"
            className="fixed inset-0 z-[120] flex items-center justify-center bg-black/50 p-4 backdrop-blur-[2px]"
            onClick={() => setConfirmSignOut(false)}
          >
            <div
              className="w-full max-w-sm rounded-[8px] border border-hairline bg-white p-6 text-center shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <h2 className="font-display text-2xl font-normal text-ink">
                Are You Sure Want to Sign Out ?
              </h2>
              <div className="mt-6 flex items-center justify-center gap-3">
                <Button
                  variant="outline"
                  className="flex-1 cursor-pointer"
                  onClick={() => setConfirmSignOut(false)}
                >
                  Cancel
                </Button>
                <Button
                  variant="primary"
                  className="flex-1 cursor-pointer"
                  onClick={() => {
                    setConfirmSignOut(false);
                    logout();
                  }}
                >
                  Sign Out
                </Button>
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
