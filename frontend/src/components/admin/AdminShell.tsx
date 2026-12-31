import { useEffect, useState } from 'react';
import Link from '@/compat/link';
import { usePathname, useRouter } from '@/compat/navigation';
import {
  BarChart3,
  Bell,
  Boxes,
  Calendar,
  Compass,
  ExternalLink,
  FileText,
  FolderOpen,
  Gem,
  Home,
  Image as ImageIcon,
  IndianRupee,
  Layers,
  LayoutTemplate,
  LogOut,
  Menu,
  MessageSquare,
  Package,
  Paintbrush,
  PenTool,
  Search,
  Settings,
  ShieldAlert,
  ShoppingBag,
  Tag,
  Users,
  X,
} from 'lucide-react';
import { useAdminAuth } from '@/context/AdminAuthContext';
import { apiFetch } from '@/lib/api';
import { Button } from '@/components/ui/Button';
import { BrandLogo } from '@/components/ui/BrandLogo';

interface NavEntry {
  label: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  roles: string[];
}

interface NavGroup {
  heading?: string;
  items: NavEntry[];
}

const ALL_ROLES = ['super_admin', 'catalog_manager', 'order_manager', 'support'];

const NAV_GROUPS: NavGroup[] = [
  {
    items: [
      { label: 'Home', href: '/admin', icon: Home, roles: ALL_ROLES },
      { label: 'Orders', href: '/admin/orders', icon: ShoppingBag, roles: ['super_admin', 'order_manager', 'support'] },
      { label: 'Products', href: '/admin/products', icon: Package, roles: ALL_ROLES },
      { label: 'Collections', href: '/admin/categories', icon: FolderOpen, roles: ['super_admin', 'catalog_manager'] },
      { label: 'Inventory', href: '/admin/inventory', icon: Boxes, roles: ALL_ROLES },
      { label: 'Customers', href: '/admin/customers', icon: Users, roles: ['super_admin', 'order_manager', 'support'] },
      { label: 'Discounts', href: '/admin/coupons', icon: Tag, roles: ['super_admin'] },
      { label: 'Diamonds', href: '/admin/diamonds', icon: Gem, roles: ALL_ROLES },
      { label: 'Pricing & GST', href: '/admin/pricing', icon: IndianRupee, roles: ['super_admin'] },
      { label: 'Analytics', href: '/admin/reports', icon: BarChart3, roles: ['super_admin', 'order_manager'] },
    ],
  },
  {
    heading: 'Calliro Services',
    items: [
      { label: 'Video Appointments', href: '/admin/appointments', icon: Calendar, roles: ['super_admin', 'order_manager', 'support'] },
      { label: 'Custom Studio', href: '/admin/custom-rings', icon: PenTool, roles: ALL_ROLES },
      { label: 'Reviews & FAQs', href: '/admin/reviews-faqs', icon: MessageSquare, roles: ['super_admin', 'catalog_manager'] },
    ],
  },
  {
    heading: 'Online Store (CMS)',
    items: [
      { label: 'Theme Customizer', href: '/admin/theme', icon: Paintbrush, roles: ['super_admin', 'catalog_manager'] },
      { label: 'Curated Looks', href: '/admin/looks', icon: Layers, roles: ['super_admin', 'catalog_manager'] },
      { label: 'Pages', href: '/admin/pages', icon: FileText, roles: ['super_admin', 'catalog_manager'] },
      { label: 'Style Guide / Blog', href: '/admin/blog', icon: LayoutTemplate, roles: ['super_admin', 'catalog_manager'] },
      { label: 'Navigation Menus', href: '/admin/navigation', icon: Compass, roles: ['super_admin', 'catalog_manager'] },
      { label: 'Media Files', href: '/admin/media', icon: ImageIcon, roles: ['super_admin', 'catalog_manager'] },
    ],
  },
];

const BOTTOM_ITEMS: NavEntry[] = [
  { label: 'Settings', href: '/admin/settings', icon: Settings, roles: ['super_admin'] },
  { label: 'Audit Logs', href: '/admin/audit-logs', icon: ShieldAlert, roles: ['super_admin'] },
];

interface SearchResults {
  products: Array<{ id: number; name: string; slug: string; status: string }>;
  orders: Array<{ id: number; orderNumber: string; status: string }>;
  customers: Array<{ id: number; fullName: string | null; email: string | null }>;
  pages: Array<{ id: number; title: string; slug: string; status: string }>;
  posts: Array<{ id: number; title: string; slug: string; status: string }>;
}

interface NotificationPayload {
  total: number;
  items: Array<{ key: string; label: string; count: number; href: string }>;
}

export function AdminShell({
  title,
  actions,
  sidebarCollapsed = false,
  noPadding = false,
  children,
}: {
  title: string;
  actions?: React.ReactNode;
  sidebarCollapsed?: boolean;
  noPadding?: boolean;
  children: React.ReactNode;
}) {
  const { admin, token, loading, logout } = useAdminAuth();
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<SearchResults | null>(null);
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifs, setNotifs] = useState<NotificationPayload | null>(null);

  // Prevent background scrolling while the mobile/overlay drawer is open
  useEffect(() => {
    if (!mobileOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [mobileOpen]);

  // Ctrl+K / Cmd+K global command search
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      } else if (e.key === 'Escape') {
        setSearchOpen(false);
        setNotifOpen(false);
        setMobileOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => {
    if (!token || !searchOpen) return;
    const t = window.setTimeout(() => {
      apiFetch<SearchResults>(`/admin/search?q=${encodeURIComponent(searchQuery)}`, {
        headers: { Authorization: `Bearer ${token}` },
      })
        .then((res) => setSearchResults(res.data))
        .catch(() => setSearchResults(null));
    }, 180);
    return () => window.clearTimeout(t);
  }, [token, searchOpen, searchQuery]);

  useEffect(() => {
    if (!token) return;
    apiFetch<NotificationPayload>('/admin/notifications', {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((res) => setNotifs(res.data))
      .catch(() => setNotifs(null));
  }, [token, pathname]);

  if (loading) {
    return (
      <div
        role="status"
        aria-busy="true"
        className="flex min-h-screen flex-col items-center justify-center gap-3 bg-[var(--color-secondary)] font-sans text-[13px] text-[var(--color-primary-muted)]"
      >
        <div className="font-display text-2xl text-[var(--color-primary)]">Calliro</div>
        <div className="h-[1.5px] w-32 overflow-hidden bg-[var(--color-primary-subtle)]">
          <div className="calliro-preloader-bar h-full w-full bg-[var(--color-primary)]" />
        </div>
        <span className="sr-only">Loading Calliro Admin…</span>
      </div>
    );
  }

  if (!admin) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#F1F1F1] px-4 text-center">
        <p className="font-display text-3xl text-[#1A1A1A]">Admin Sign-In Required</p>
        <p className="mt-2 font-sans text-[13px] text-[#616161]">
          Sign in with an authorized Calliro by Hanvika admin account.
        </p>
        <Link href="/admin/login" className="mt-5">
          <Button>Go to Admin Login</Button>
        </Link>
      </div>
    );
  }

  const renderNavLink = (item: NavEntry) => {
    const Icon = item.icon;
    const active =
      item.href === '/admin'
        ? pathname === '/admin'
        : pathname === item.href || pathname.startsWith(`${item.href}/`);
    return (
      <Link
        key={item.href}
        href={item.href}
        onClick={() => setMobileOpen(false)}
        className={`flex items-center gap-2 rounded-lg px-2.5 py-1 font-sans text-[12.5px] font-medium transition-colors ${
          active
            ? 'bg-white text-[#1A1A1A] shadow-[0_1px_2px_rgba(0,0,0,0.06)]'
            : 'text-[#4A4A4A] hover:bg-[#E3E3E3]/65 hover:text-[#1A1A1A]'
        }`}
      >
        <Icon className={`h-4 w-4 shrink-0 ${active ? 'text-[#1A1A1A]' : 'text-[#616161]'}`} />
        <span className="truncate">{item.label}</span>
      </Link>
    );
  };

  const sidebarContent = (
    <div className="flex h-full flex-col bg-[#EBEBEB]">
      <div className="flex h-14 items-center justify-between border-b border-[#DCDCDC] px-4">
        <BrandLogo href="/admin" tone="heritage" size="sm" />
      </div>

      <nav className="no-scrollbar flex-1 space-y-2.5 overflow-y-auto px-2.5 py-2">
        {NAV_GROUPS.map((group, idx) => {
          const visible = group.items.filter((i) => i.roles.includes(admin.role));
          if (visible.length === 0) return null;
          return (
            <div key={idx} className="space-y-0.5">
              {group.heading && (
                <p className="px-2.5 pb-1 font-sans text-[10.5px] font-semibold uppercase tracking-[0.06em] text-[#616161]">
                  {group.heading}
                </p>
              )}
              {visible.map(renderNavLink)}
            </div>
          );
        })}
      </nav>

      <div className="space-y-0.5 border-t border-[#DCDCDC] p-3">
        {BOTTOM_ITEMS.filter((i) => i.roles.includes(admin.role)).map(renderNavLink)}
        <a
          href="/"
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center gap-2.5 rounded-lg px-2.5 py-1.5 font-sans text-[13px] font-medium text-[#4A4A4A] transition-colors hover:bg-[#E3E3E3]/65 hover:text-[#1A1A1A]"
        >
          <ExternalLink className="h-4 w-4 shrink-0 text-[#616161]" />
          <span>View Storefront</span>
        </a>
        <div className="mt-2 rounded-lg border border-[#DCDCDC] bg-white/70 px-3 py-2">
          <p className="truncate font-sans text-[12px] font-semibold text-[#1A1A1A]">{admin.name}</p>
          <div className="mt-1 flex items-center justify-between">
            <span className="font-sans text-[10px] uppercase tracking-[0.06em] text-[#616161]">
              {admin.role.replace('_', ' ')}
            </span>
            <button
              type="button"
              onClick={() => {
                logout();
                router.push('/admin/login');
              }}
              className="inline-flex cursor-pointer items-center gap-1 font-sans text-[11px] font-medium text-[#616161] hover:text-[#C5283D]"
            >
              <LogOut className="h-3 w-3" /> Sign Out
            </button>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen overflow-x-clip bg-[#F1F1F1] font-sans text-[#1A1A1A] print:bg-white">
      {/* Desktop Collapsible Sidebar (Expanded 240px on lg+, 60px Icon Rail when collapsed) */}
      {sidebarCollapsed ? (
        <aside className="hidden w-[60px] shrink-0 flex-col border-r border-[#DCDCDC] bg-[#EBEBEB] print:hidden lg:sticky lg:top-0 lg:flex lg:h-screen">
          <div className="flex h-14 items-center justify-center border-b border-[#DCDCDC]">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              title="Expand navigation menu"
              aria-label="Expand navigation menu"
              className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg text-[#4A4A4A] hover:bg-[#DCDCDC] hover:text-[#1A1A1A]"
            >
              <Menu className="h-5 w-5" />
            </button>
          </div>
          <nav className="no-scrollbar flex-1 space-y-1 overflow-y-auto px-2 py-2.5">
            {NAV_GROUPS.flatMap((g) => g.items)
              .filter((i) => i.roles.includes(admin.role))
              .map((item) => {
                const Icon = item.icon;
                const active =
                  item.href === '/admin'
                    ? pathname === '/admin'
                    : pathname === item.href || pathname.startsWith(`${item.href}/`);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    title={item.label}
                    aria-label={item.label}
                    className={`flex h-9 w-full items-center justify-center rounded-lg transition-colors ${
                      active
                        ? 'bg-white text-[#1A1A1A] shadow-[0_1px_2px_rgba(0,0,0,0.08)]'
                        : 'text-[#5A5A5A] hover:bg-[#DCDCDC]/80 hover:text-[#1A1A1A]'
                    }`}
                  >
                    <Icon className="h-[19px] w-[19px]" />
                  </Link>
                );
              })}
          </nav>
          <div className="space-y-1 border-t border-[#DCDCDC] p-2">
            {BOTTOM_ITEMS.filter((i) => i.roles.includes(admin.role)).map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  title={item.label}
                  aria-label={item.label}
                  className="flex h-9 w-full items-center justify-center rounded-lg text-[#5A5A5A] hover:bg-[#DCDCDC]/80 hover:text-[#1A1A1A]"
                >
                  <Icon className="h-[19px] w-[19px]" />
                </Link>
              );
            })}
            <a
              href="/"
              target="_blank"
              rel="noopener noreferrer"
              title="View Storefront"
              aria-label="View Storefront"
              className="flex h-9 w-full items-center justify-center rounded-lg text-[#5A5A5A] hover:bg-[#DCDCDC]/80 hover:text-[#1A1A1A]"
            >
              <ExternalLink className="h-[18px] w-[18px]" />
            </a>
          </div>
        </aside>
      ) : (
        <aside className="hidden w-[240px] shrink-0 border-r border-[#DCDCDC] print:hidden lg:sticky lg:top-0 lg:flex lg:h-screen lg:flex-col">
          {sidebarContent}
        </aside>
      )}

      {/* Slide-in Drawer (Mobile/Tablet < lg + Desktop Icon-Rail Overlay) */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-50 flex print:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Admin navigation"
        >
          <aside
            className="relative flex h-full w-[264px] max-w-[85vw] flex-col border-r border-[#DCDCDC] shadow-2xl"
            style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
          >
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              aria-label="Close menu"
              className="absolute right-3 top-3.5 z-10 cursor-pointer rounded-lg p-1.5 text-[#4A4A4A] hover:bg-[#DCDCDC]"
            >
              <X className="h-5 w-5" />
            </button>
            {sidebarContent}
          </aside>
          <div className="anim-backdrop flex-1 bg-black/40" onClick={() => setMobileOpen(false)} />
        </div>
      )}

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Sticky Top Bar */}
        <header
          className="sticky top-0 z-20 flex min-h-14 flex-wrap items-center justify-between gap-2 border-b border-[#E3E3E3] bg-[#1A1A1A] px-4 py-2 text-white print:hidden sm:flex-nowrap sm:gap-3 sm:px-6 sm:py-0"
          style={{ paddingTop: 'max(0.5rem, env(safe-area-inset-top))' }}
        >
          <div className="flex min-w-0 flex-1 items-center sm:flex-initial">
            <h1 className="truncate font-sans text-[15px] font-semibold text-white">
              {title}
            </h1>
          </div>

          <button
            type="button"
            onClick={() => setSearchOpen(true)}
            className="hidden min-w-0 w-full max-w-md cursor-pointer items-center justify-between rounded-lg border border-white/15 bg-[#303030] px-3 py-1.5 text-[12px] text-white/75 transition-colors hover:border-white/30 hover:text-white md:flex"
          >
            <span className="flex min-w-0 items-center gap-2 truncate">
              <Search className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">Search products, orders, pages…</span>
            </span>
            <kbd className="ml-2 shrink-0 rounded border border-white/20 px-1.5 py-0.5 text-[10px] text-white/70">
              Ctrl K
            </kbd>
          </button>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            {actions && (
              <div className="flex flex-wrap items-center justify-end gap-1.5 sm:flex-nowrap sm:gap-2">
                {actions}
              </div>
            )}
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label="Search"
              className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg text-white/80 hover:bg-white/10 md:hidden"
            >
              <Search className="h-4 w-4" />
            </button>
            <div className="relative">
              <button
                type="button"
                onClick={() => setNotifOpen((p) => !p)}
                aria-label="Notifications"
                className="relative flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg text-white/85 hover:bg-white/10"
              >
                <Bell className="h-4 w-4" />
                {notifs && notifs.total > 0 && (
                  <span className="tabular-nums absolute right-0 top-0 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#C5283D] px-1 text-[9px] font-bold text-white">
                    {notifs.total > 99 ? '99+' : notifs.total}
                  </span>
                )}
              </button>
              {notifOpen && (
                <div className="fixed left-3 right-3 top-16 z-40 rounded-xl border border-[#E3E3E3] bg-white p-2 text-[#1A1A1A] shadow-xl sm:absolute sm:left-auto sm:right-0 sm:top-10 sm:w-72">
                  <p className="px-3 py-1.5 text-[12px] font-semibold">Pending Actions</p>
                  <div className="max-h-64 divide-y divide-[#F1F1F1] overflow-y-auto">
                    {(notifs?.items || []).map((n) => (
                      <Link
                        key={n.key}
                        href={n.href}
                        onClick={() => setNotifOpen(false)}
                        className="flex items-center justify-between gap-2 px-3 py-2 text-[12px] hover:bg-[#F6F6F7]"
                      >
                        <span className="min-w-0 truncate text-[#4A4A4A]">{n.label}</span>
                        <span className="tabular-nums shrink-0 rounded-full bg-[#F1F1F1] px-2 py-0.5 font-semibold text-[#1A1A1A]">
                          {n.count}
                        </span>
                      </Link>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        <main
          className={`min-w-0 flex-1 ${
            noPadding
              ? 'p-0'
              : 'p-3.5 pb-[calc(5.25rem+env(safe-area-inset-bottom))] print:p-0 sm:p-5 sm:pb-[calc(5.25rem+env(safe-area-inset-bottom))] lg:p-6 lg:pb-6'
          }`}
        >
          {children}
        </main>
      </div>

      {/* Native-Style Mobile Bottom Navigation (hidden on lg+ and noPadding Theme Editor) */}
      {!noPadding && (
        <nav
          aria-label="Mobile admin navigation"
          className="fixed bottom-0 left-0 right-0 z-30 border-t border-[#DCDCDC] bg-white/95 backdrop-blur-md print:hidden lg:hidden"
          style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
        >
          <div className="flex h-16 items-stretch justify-around">
            {([
              { label: 'Home', href: '/admin', icon: Home, roles: ALL_ROLES },
              { label: 'Products', href: '/admin/products', icon: Package, roles: ALL_ROLES },
              { label: 'Orders', href: '/admin/orders', icon: ShoppingBag, roles: ['super_admin', 'order_manager', 'support'] },
              { label: 'Customers', href: '/admin/customers', icon: Users, roles: ['super_admin', 'order_manager', 'support'] },
            ] as const)
              .filter((t) => (t.roles as readonly string[]).includes(admin.role))
              .map((tab) => {
                const Icon = tab.icon;
                const active =
                  tab.href === '/admin'
                    ? pathname === '/admin'
                    : pathname === tab.href || pathname.startsWith(`${tab.href}/`);
                return (
                  <Link
                    key={tab.href}
                    href={tab.href}
                    className={`flex flex-1 flex-col items-center justify-center gap-0.5 text-[10.5px] font-medium transition-colors active:scale-95 ${
                      active ? 'text-[#003049]' : 'text-[#616161]'
                    }`}
                  >
                    <span
                      className={`flex h-7 w-11 items-center justify-center rounded-full transition-colors ${
                        active ? 'bg-[#003049]/10' : ''
                      }`}
                    >
                      <Icon className={`h-[19px] w-[19px] ${active ? 'stroke-[2.2]' : 'stroke-[1.75]'}`} />
                    </span>
                    <span className="truncate">{tab.label}</span>
                  </Link>
                );
              })}
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open all admin modules"
              className={`flex flex-1 cursor-pointer flex-col items-center justify-center gap-0.5 text-[10.5px] font-medium transition-colors active:scale-95 ${
                mobileOpen ? 'text-[#003049]' : 'text-[#616161]'
              }`}
            >
              <span
                className={`flex h-7 w-11 items-center justify-center rounded-full transition-colors ${
                  mobileOpen ? 'bg-[#003049]/10' : ''
                }`}
              >
                <Menu className="h-[19px] w-[19px] stroke-[1.85]" />
              </span>
              <span>More</span>
            </button>
          </div>
        </nav>
      )}

      {/* Global Ctrl+K Command Search Modal */}
      {searchOpen && (
        <div
          className="fixed inset-0 z-50 flex items-start justify-center bg-black/45 px-3 pt-8 sm:px-4 sm:pt-20"
          onClick={() => setSearchOpen(false)}
        >
          <div
            className="flex max-h-[85vh] w-full max-w-lg flex-col overflow-hidden rounded-xl border border-[#E3E3E3] bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-2 border-b border-[#EFEFEF] px-4 py-3">
              <Search className="h-4 w-4 text-[#616161]" />
              <input
                autoFocus
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Jump to products, orders, customers, pages…"
                className="flex-1 text-[14px] text-[#1A1A1A] focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setSearchOpen(false)}
                className="rounded border border-[#E3E3E3] px-1.5 py-0.5 text-[10px] text-[#616161]"
              >
                ESC
              </button>
            </div>
            <div className="no-scrollbar max-h-80 overflow-y-auto p-2 text-[13px]">
              {searchResults?.products && searchResults.products.length > 0 && (
                <div className="mb-2">
                  <p className="px-2 py-1 text-[10.5px] font-semibold uppercase tracking-[0.06em] text-[#616161]">
                    Products
                  </p>
                  {searchResults.products.map((p) => (
                    <Link
                      key={p.id}
                      href={`/admin/products/${p.id}`}
                      onClick={() => setSearchOpen(false)}
                      className="flex items-center justify-between rounded-lg px-2.5 py-1.5 hover:bg-[#F1F1F1]"
                    >
                      <span className="font-medium text-[#1A1A1A]">{p.name}</span>
                      <span className="text-[11px] text-[#616161]">{p.status}</span>
                    </Link>
                  ))}
                </div>
              )}
              {searchResults?.pages && searchResults.pages.length > 0 && (
                <div className="mb-2">
                  <p className="px-2 py-1 text-[10.5px] font-semibold uppercase tracking-[0.06em] text-[#616161]">
                    CMS Pages
                  </p>
                  {searchResults.pages.map((p) => (
                    <Link
                      key={p.id}
                      href="/admin/pages"
                      onClick={() => setSearchOpen(false)}
                      className="flex items-center justify-between rounded-lg px-2.5 py-1.5 hover:bg-[#F1F1F1]"
                    >
                      <span>{p.title}</span>
                      <span className="text-[11px] text-[#616161]">/{p.slug}</span>
                    </Link>
                  ))}
                </div>
              )}
              {searchResults?.orders && searchResults.orders.length > 0 && (
                <div className="mb-2">
                  <p className="px-2 py-1 text-[10.5px] font-semibold uppercase tracking-[0.06em] text-[#616161]">
                    Orders
                  </p>
                  {searchResults.orders.map((o) => (
                    <Link
                      key={o.id}
                      href="/admin/orders"
                      onClick={() => setSearchOpen(false)}
                      className="flex items-center justify-between rounded-lg px-2.5 py-1.5 hover:bg-[#F1F1F1]"
                    >
                      <span className="tabular-nums font-medium">{o.orderNumber}</span>
                      <span className="text-[11px] text-[#616161]">{o.status}</span>
                    </Link>
                  ))}
                </div>
              )}
              <div className="border-t border-[#EFEFEF] pt-2">
                <p className="px-2 py-1 text-[10.5px] font-semibold uppercase tracking-[0.06em] text-[#616161]">
                  Quick Jump
                </p>
                <div className="grid grid-cols-2 gap-1">
                  {[
                    { label: 'Theme Customizer', href: '/admin/theme' },
                    { label: 'Curated Looks', href: '/admin/looks' },
                    { label: 'Media Library', href: '/admin/media' },
                    { label: 'Inventory', href: '/admin/inventory' },
                  ].map((q) => (
                    <Link
                      key={q.href}
                      href={q.href}
                      onClick={() => setSearchOpen(false)}
                      className="rounded-lg px-2.5 py-1.5 text-[12px] text-[#4A4A4A] hover:bg-[#F1F1F1] hover:text-[#1A1A1A]"
                    >
                      {q.label}
                    </Link>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
