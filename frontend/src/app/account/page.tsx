import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowRight,
  Calendar,
  Heart,
  LogOut,
  MapPin,
  Package,
  ShieldCheck,
  UserCog,
  Video,
  type LucideIcon,
} from 'lucide-react';
import Link from '@/compat/link';
import { Header } from '@/components/layout/Header';
import { Footer } from '@/components/layout/Footer';
import { Container } from '@/components/ui/Container';
import { Button } from '@/components/ui/Button';
import { AccountPageSkeleton } from '@/components/ui/Skeletons';
import { TemplateRenderer } from '@/components/theme/TemplateRenderer';
import { useThemeTemplate } from '@/lib/useThemeTemplate';
import { useDocumentMeta } from '@/lib/useDocumentMeta';
import { useAuth } from '@/context/AuthContext';
import { useWishlist } from '@/context/WishlistContext';
import { apiFetch } from '@/lib/api';

interface DashboardCardDef {
  id: string;
  title: string;
  subtitle: string;
  href: string;
  icon: string;
  countKey?: 'orders' | 'appointments' | 'wishlist' | 'addresses';
}

const DEFAULT_DASHBOARD_CARDS: DashboardCardDef[] = [
  {
    id: 'card-orders',
    title: 'Orders',
    subtitle: 'History & live tracking timeline',
    href: '/account/orders',
    icon: 'package',
    countKey: 'orders',
  },
  {
    id: 'card-appointments',
    title: 'Appointments',
    subtitle: 'Video calls, store visits & responses',
    href: '/account/appointments',
    icon: 'calendar',
    countKey: 'appointments',
  },
  {
    id: 'card-wishlist',
    title: 'Wishlist',
    subtitle: 'Saved lab-grown diamond pieces',
    href: '/account/wishlist',
    icon: 'heart',
    countKey: 'wishlist',
  },
  {
    id: 'card-addresses',
    title: 'Addresses',
    subtitle: 'Saved Indian delivery addresses',
    href: '/account/addresses',
    icon: 'map_pin',
    countKey: 'addresses',
  },
  {
    id: 'card-certificates',
    title: 'Certificate Vault',
    subtitle: 'IGI / SGL reports & QR ownership',
    href: '/account/certificates',
    icon: 'shield',
  },
  {
    id: 'card-concierge',
    title: 'Book Consultation',
    subtitle: 'Request a video call or store visit',
    href: '/appointments',
    icon: 'video',
  },
];

const ICON_MAP: Record<string, LucideIcon> = {
  package: Package,
  calendar: Calendar,
  heart: Heart,
  map_pin: MapPin,
  shield: ShieldCheck,
  user_cog: UserCog,
  video: Video,
};

function getInitials(name?: string | null, email?: string | null): string {
  const source = (name || email || 'C').trim();
  const parts = source.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return source.slice(0, 2).toUpperCase();
}

export default function AccountPage() {
  const { token, customer, loading, logout } = useAuth();
  const { items: wishlistItems } = useWishlist();
  const [confirmSignOut, setConfirmSignOut] = useState(false);
  const [stats, setStats] = useState<{
    orders: number | null;
    appointments: number | null;
    addresses: number | null;
  }>({ orders: null, appointments: null, addresses: null });

  const { sections: templateSections, seo } = useThemeTemplate('account');
  const mainSection =
    templateSections.find(
      (s) =>
        s.id === 'account-banner' ||
        s.id === 'account-dashboard' ||
        s.type === 'rich_text'
    ) || null;

  useDocumentMeta(
    seo?.metaTitle || 'My Account | Calliro by Hanvika',
    seo?.metaDescription ||
      'Manage your orders, appointments, saved wishlist, addresses, and certificates.'
  );

  useEffect(() => {
    if (!token) {
      setStats({ orders: null, appointments: null, addresses: null });
      return;
    }
    let cancelled = false;
    const headers = { Authorization: `Bearer ${token}` };

    Promise.allSettled([
      apiFetch<unknown[]>('/account/orders', { headers }),
      apiFetch<unknown[]>('/account/appointments', { headers }),
      apiFetch<unknown[]>('/account/addresses', { headers }),
    ]).then(([ordersRes, aptsRes, addrRes]) => {
      if (cancelled) return;
      setStats({
        orders:
          ordersRes.status === 'fulfilled' && Array.isArray(ordersRes.value.data)
            ? ordersRes.value.data.length
            : null,
        appointments:
          aptsRes.status === 'fulfilled' && Array.isArray(aptsRes.value.data)
            ? aptsRes.value.data.length
            : null,
        addresses:
          addrRes.status === 'fulfilled' && Array.isArray(addrRes.value.data)
            ? addrRes.value.data.length
            : null,
      });
    });

    return () => {
      cancelled = true;
    };
  }, [token]);

  const cards = useMemo<DashboardCardDef[]>(() => {
    const blocks = mainSection?.blocks;
    if (Array.isArray(blocks) && blocks.length > 0) {
      const visibleBlocks = blocks.filter(
        (b) => b.visible !== false && b.id !== 'card-profile'
      );
      if (visibleBlocks.length > 0) {
        return visibleBlocks.map((b) => {
          const fallback = DEFAULT_DASHBOARD_CARDS.find((d) => d.id === b.id);
          const s = (b.settings || {}) as Record<string, unknown>;
          const href = String(s.href || fallback?.href || '/account');
          const countKey: DashboardCardDef['countKey'] = href.includes('/orders')
            ? 'orders'
            : href.includes('/account/appointments')
              ? 'appointments'
              : href.includes('/wishlist')
                ? 'wishlist'
                : href.includes('/addresses')
                  ? 'addresses'
                  : fallback?.countKey;
          return {
            id: b.id,
            title: String(s.title || b.label || fallback?.title || 'Section'),
            subtitle: String(s.subtitle || fallback?.subtitle || ''),
            href,
            icon: String(s.icon || fallback?.icon || 'package'),
            countKey,
          };
        });
      }
    }
    return DEFAULT_DASHBOARD_CARDS;
  }, [mainSection]);

  const liveCounts = {
    orders: stats.orders,
    appointments: stats.appointments,
    wishlist: customer ? wishlistItems.length : null,
    addresses: stats.addresses,
  };

  const bannerBg = mainSection?.style?.backgroundColor || undefined;
  const headingColor = mainSection?.style?.headingColor || undefined;

  return (
    <div className="flex min-h-screen flex-col bg-white">
      <Header />
      <main className="flex-1 py-8 sm:py-12 lg:py-14">
        <Container
          className="max-w-6xl"
          data-section-id={mainSection?.id || 'account-banner'}
          data-section-type={mainSection?.type || 'rich_text'}
          data-section-label={mainSection?.label || 'Account Dashboard'}
        >
          {loading ? (
            <AccountPageSkeleton cards={6} />
          ) : !customer ? (
            <div
              style={bannerBg ? { backgroundColor: bannerBg } : undefined}
              className="mx-auto max-w-xl rounded-[18px] border border-[var(--color-hairline)] bg-[var(--color-surface-soft)] px-6 py-12 text-center shadow-[0_8px_28px_rgba(0,48,73,0.06)] sm:px-10 sm:py-14"
            >
              <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-champagne-dark">
                {mainSection?.eyebrow || 'Calliro Private Client'}
              </p>
              <h1
                style={headingColor ? { color: headingColor } : undefined}
                className="font-display text-3xl font-normal text-ink sm:text-4xl"
              >
                {mainSection?.heading || 'Sign in to view your account'}
              </h1>
              <p className="mx-auto mt-3 max-w-md text-xs leading-relaxed text-stone sm:text-sm">
                {mainSection?.body ||
                  'Track orders, view appointment responses, manage saved wishlist, addresses, and digital certificates.'}
              </p>
              <Link href="/login?next=/account" className="mt-6 inline-block">
                <Button className="px-8">{mainSection?.ctaLabel || 'Sign In'}</Button>
              </Link>
            </div>
          ) : (
            <div className="space-y-6 sm:space-y-8">
              {/* Hero Welcome Card */}
              <section
                style={bannerBg ? { backgroundColor: bannerBg } : undefined}
                className="relative overflow-hidden rounded-[20px] border border-[var(--color-hairline)] bg-[var(--color-surface-soft)] p-5 shadow-[0_8px_30px_rgba(0,48,73,0.06)] sm:p-8"
              >
                <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
                  <div className="flex items-start gap-4 sm:items-center sm:gap-5">
                    <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-[#003049] font-display text-xl font-medium tracking-wider text-white shadow-sm sm:h-16 sm:w-16 sm:text-2xl">
                      {getInitials(customer.fullName, customer.email)}
                    </div>
                    <div className="min-w-0">
                      <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-champagne-dark">
                        {mainSection?.eyebrow || 'Calliro Private Client'}
                      </p>
                      <h1
                        style={headingColor ? { color: headingColor } : undefined}
                        className="mt-0.5 truncate font-display text-2xl font-normal text-ink sm:text-4xl"
                      >
                        {mainSection?.heading || 'My Account'}
                      </h1>
                      <p className="mt-1 truncate text-xs text-stone sm:text-sm">
                        {customer.fullName ? `${customer.fullName} • ` : ''}
                        {customer.email || customer.phone}
                      </p>
                      {mainSection?.body && (
                        <p className="mt-2 max-w-xl text-xs leading-relaxed text-ink/75">
                          {mainSection.body}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
                    <Link href="/account/profile" className="inline-flex">
                      <Button className="w-full cursor-pointer justify-center whitespace-nowrap sm:w-auto">
                        <UserCog className="mr-1.5 h-3.5 w-3.5" />
                        Update Profile
                      </Button>
                    </Link>
                    <Button
                      variant="outline"
                      className="w-full cursor-pointer justify-center whitespace-nowrap sm:w-auto"
                      onClick={() => setConfirmSignOut(true)}
                    >
                      <LogOut className="mr-1.5 h-3.5 w-3.5" />
                      Sign Out
                    </Button>
                  </div>
                </div>

                {/* Live Quick Stats Bar */}
                <div className="mt-6 grid grid-cols-2 gap-3 border-t border-[var(--color-hairline)] pt-5 sm:grid-cols-4 sm:gap-4">
                  {[
                    { label: 'Orders', value: liveCounts.orders, href: '/account/orders' },
                    { label: 'Appointments', value: liveCounts.appointments, href: '/account/appointments' },
                    { label: 'Wishlist', value: liveCounts.wishlist, href: '/account/wishlist' },
                    { label: 'Addresses', value: liveCounts.addresses, href: '/account/addresses' },
                  ].map((item) => (
                    <Link
                      key={item.label}
                      href={item.href}
                      className="group rounded-[12px] border border-[var(--color-hairline)] bg-white/85 px-4 py-3 transition-colors hover:border-[#003049]/40 hover:bg-white"
                    >
                      <p className="tabular-nums font-display text-2xl font-medium text-[#003049]">
                        {item.value === null ? '—' : item.value}
                      </p>
                      <p className="mt-0.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-stone group-hover:text-[#003049]">
                        {item.label}
                      </p>
                    </Link>
                  ))}
                </div>
              </section>

              {/* Dashboard Action Cards Grid */}
              <section aria-label="Account Sections">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 lg:gap-5">
                  {cards.map((card) => {
                    const Icon = ICON_MAP[card.icon] || Package;
                    const countVal = card.countKey ? liveCounts[card.countKey] : null;
                    return (
                      <Link
                        key={card.id}
                        href={card.href}
                        data-block-id={card.id}
                        data-block-label={card.title}
                        className="group flex h-full flex-col justify-between rounded-[18px] border border-[var(--color-hairline)] bg-white p-5 shadow-[0_6px_22px_rgba(0,48,73,0.05)] transition-[transform,border-color,box-shadow] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-[2px] hover:border-[#003049]/35 hover:shadow-[0_14px_32px_rgba(0,48,73,0.09)] sm:p-6"
                      >
                        <div>
                          <div className="flex items-start justify-between gap-3">
                            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[12px] bg-[var(--color-surface-soft)] text-[#003049] transition-colors duration-300 group-hover:bg-[#003049] group-hover:text-white">
                              <Icon className="h-5 w-5 stroke-[1.6]" />
                            </div>
                            {countVal !== null && (
                              <span className="tabular-nums inline-flex items-center rounded-full border border-[var(--color-hairline)] bg-[var(--color-surface-soft)] px-2.5 py-0.5 text-[11px] font-semibold text-[#003049]">
                                {countVal}
                              </span>
                            )}
                          </div>
                          <h2 className="mt-4 font-display text-2xl font-normal text-ink transition-colors group-hover:text-[#003049]">
                            {card.title}
                          </h2>
                          {card.subtitle && (
                            <p className="mt-1 text-xs leading-relaxed text-stone">
                              {card.subtitle}
                            </p>
                          )}
                        </div>
                        <div className="mt-5 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.1em] text-[#003049]">
                          <span>Open</span>
                          <ArrowRight className="h-3.5 w-3.5 transition-transform duration-300 group-hover:translate-x-1" />
                        </div>
                      </Link>
                    );
                  })}
                </div>
              </section>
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
              className="w-full max-w-sm rounded-[14px] border border-hairline bg-white p-6 text-center shadow-2xl"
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
