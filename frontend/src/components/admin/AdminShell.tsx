import { useState } from 'react';
import Link from '@/compat/link';
import { usePathname, useRouter } from '@/compat/navigation';
import {
  Calendar,
  FileBarChart2,
  Gem,
  IndianRupee,
  LayoutDashboard,
  LayoutTemplate,
  LogOut,
  Menu,
  Package,
  PenTool,
  Settings,
  ShieldAlert,
  ShoppingCart,
  Tag,
  Users,
  X,
} from 'lucide-react';
import { useAdminAuth } from '@/context/AdminAuthContext';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { BrandLogo } from '@/components/ui/BrandLogo';

const NAV_ITEMS = [
  { label: 'Dashboard', href: '/admin', icon: LayoutDashboard, roles: ['super_admin', 'catalog_manager', 'order_manager', 'support'] },
  { label: 'Products & Catalog', href: '/admin/products', icon: Package, roles: ['super_admin', 'catalog_manager', 'order_manager', 'support'] },
  { label: 'Categories', href: '/admin/categories', icon: LayoutTemplate, roles: ['super_admin', 'catalog_manager'] },
  { label: 'Diamonds', href: '/admin/diamonds', icon: Gem, roles: ['super_admin', 'catalog_manager', 'order_manager', 'support'] },
  { label: 'Pricing & GST', href: '/admin/pricing', icon: IndianRupee, roles: ['super_admin'] },
  { label: 'Orders & Tracking', href: '/admin/orders', icon: ShoppingCart, roles: ['super_admin', 'order_manager', 'support'] },
  { label: 'Appointments', href: '/admin/appointments', icon: Calendar, roles: ['super_admin', 'order_manager', 'support'] },
  { label: 'Custom Rings', href: '/admin/custom-rings', icon: PenTool, roles: ['super_admin', 'catalog_manager', 'order_manager', 'support'] },
  { label: 'Customers', href: '/admin/customers', icon: Users, roles: ['super_admin', 'order_manager', 'support'] },
  { label: 'Coupons', href: '/admin/coupons', icon: Tag, roles: ['super_admin'] },
  { label: 'Homepage CMS', href: '/admin/cms', icon: LayoutTemplate, roles: ['super_admin', 'catalog_manager'] },
  { label: 'Reports & GST', href: '/admin/reports', icon: FileBarChart2, roles: ['super_admin', 'order_manager'] },
  { label: 'Store Settings', href: '/admin/settings', icon: Settings, roles: ['super_admin'] },
  { label: 'Audit Logs', href: '/admin/audit-logs', icon: ShieldAlert, roles: ['super_admin'] },
];

export function AdminShell({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  const { admin, loading, logout } = useAdminAuth();
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-ivory text-sm text-stone">
        Loading Calliro Admin…
      </div>
    );
  }

  if (!admin) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-ivory px-4 text-center">
        <p className="font-display text-3xl text-ink">Admin Sign-In Required</p>
        <p className="mt-2 text-xs text-stone">
          Authenticate with an authorized Calliro India admin role.
        </p>
        <Link href="/admin/login" className="mt-5">
          <Button>Go to Admin Login</Button>
        </Link>
      </div>
    );
  }

  const allowedNav = NAV_ITEMS.filter((i) => i.roles.includes(admin.role));

  const sidebarContent = (
    <>
      <div className="border-b border-ivory/15 px-6 py-5">
        <BrandLogo href="/admin" tone="ivory" size="sm" />
        <p className="mt-1.5 text-[10px] uppercase tracking-[0.16em] text-ivory/60">
          India Admin Panel
        </p>
      </div>
      <nav className="flex-1 space-y-1 overflow-y-auto p-4">
        {allowedNav.map((item) => {
          const Icon = item.icon;
          const active = pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setMobileOpen(false)}
              className={`flex items-center gap-3 rounded-sm px-3 py-2.5 text-xs font-medium transition-colors ${
                active ? 'bg-ivory text-heritage' : 'text-ivory/80 hover:bg-ivory/10 hover:text-ivory'
              }`}
            >
              <Icon className="h-4 w-4" />
              {item.label}
            </Link>
          );
        })}
      </nav>
      <div className="border-t border-ivory/15 p-4 text-xs">
        <p className="truncate font-medium">{admin.name}</p>
        <p className="mt-0.5 text-[10px] uppercase tracking-[0.12em] text-ivory/60">
          {admin.role.replace('_', ' ')}
        </p>
        <button
          type="button"
          onClick={() => {
            logout();
            router.push('/admin/login');
          }}
          className="mt-3 flex items-center gap-2 text-[11px] uppercase tracking-[0.1em] text-ivory/80 hover:text-ivory"
        >
          <LogOut className="h-3.5 w-3.5" /> Sign Out
        </button>
      </div>
    </>
  );

  return (
    <div className="flex min-h-screen bg-ivory">
      <aside className="hidden w-64 shrink-0 flex-col border-r border-hairline bg-heritage text-ivory md:flex">
        {sidebarContent}
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex md:hidden">
          <div className="anim-backdrop flex-1 bg-ink/40" onClick={() => setMobileOpen(false)} />
          <aside className="anim-drawer-right relative flex w-64 flex-col bg-heritage text-ivory shadow-xl">
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              aria-label="Close admin menu"
              className="absolute right-4 top-5 text-ivory"
            >
              <X className="h-5 w-5" />
            </button>
            {sidebarContent}
          </aside>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-16 items-center justify-between gap-3 border-b border-hairline bg-surface px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open admin menu"
              className="text-ink md:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            <h1 className="font-display text-xl font-medium text-ink sm:text-2xl">{title}</h1>
          </div>
          <div className="flex items-center gap-3">
            <Badge tone="gold">{admin.role.replace('_', ' ')}</Badge>
            <Link href="/" className="hidden text-xs text-stone hover:text-ink sm:inline">
              View Storefront →
            </Link>
          </div>
        </header>
        <main className="flex-1 p-4 sm:p-6">{children}</main>
      </div>
    </div>
  );
}
