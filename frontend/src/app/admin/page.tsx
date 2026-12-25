import { useEffect, useState } from 'react';
import { ArrowRight, Calendar, Package, PenTool, ShoppingBag, Sparkles } from 'lucide-react';
import Link from '@/compat/link';
import { AdminShell } from '@/components/admin/AdminShell';
import {
  PolarisButton,
  PolarisCard,
  StatusPill,
} from '@/components/admin/AdminPrimitives';
import { apiFetch } from '@/lib/api';
import { formatInrFromPaise } from '@/lib/format';
import { useAdminAuth } from '@/context/AdminAuthContext';

interface DashboardData {
  kpis: {
    totalOrders: number;
    pendingOrders: number;
    verifiedRevenuePaise: number;
    totalCustomers: number;
    totalProducts: number;
    demoProducts: number;
    pendingSettings: number;
  };
  recentOrders: Array<{
    orderNumber: string;
    status: string;
    totalPaise: number;
    createdAt: string;
  }>;
  lowStock: Array<{
    sku: string;
    metalPurity: string;
    stockQty: number;
    productName: string;
    isDemo: boolean;
  }>;
}

interface NotifSummary {
  total: number;
  items: Array<{ key: string; label: string; count: number; href: string }>;
}

export default function AdminDashboardPage() {
  const { token } = useAdminAuth();
  const [data, setData] = useState<DashboardData | null>(null);
  const [notifs, setNotifs] = useState<NotifSummary | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!token) return;
    Promise.all([
      apiFetch<DashboardData>('/admin/dashboard', { headers: { Authorization: `Bearer ${token}` } }),
      apiFetch<NotifSummary>('/admin/notifications', { headers: { Authorization: `Bearer ${token}` } }),
    ])
      .then(([dRes, nRes]) => {
        setData(dRes.data);
        setNotifs(nRes.data);
      })
      .catch((err) => setError(err instanceof Error ? err.message : 'Unable to load dashboard.'));
  }, [token]);

  const aovPaise =
    data && data.kpis.totalOrders > 0
      ? Math.round(data.kpis.verifiedRevenuePaise / data.kpis.totalOrders)
      : 0;

  return (
    <AdminShell
      title="Home"
      actions={
        <Link href="/admin/products">
          <PolarisButton size="sm">Manage Products</PolarisButton>
        </Link>
      }
    >
      {error && (
        <div className="mb-4 rounded-lg bg-[#FEE8EB] px-4 py-2 text-[12.5px] text-[#8E1F2E]">
          {error}
        </div>
      )}

      {!data ? (
        <div className="py-16 text-center text-[13px] text-[#616161]">Loading live store metrics…</div>
      ) : (
        <div className="space-y-5">
          {/* Actionable Pending Strip */}
          {notifs && (
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              {notifs.items.map((item) => (
                <Link
                  key={item.key}
                  href={item.href}
                  className="flex items-center justify-between rounded-xl border border-[#E3E3E3] bg-white px-4 py-3 transition-colors hover:border-[#BDBDBD] hover:bg-[#FAFAFA]"
                >
                  <div>
                    <p className="tabular-nums text-[20px] font-semibold text-[#1A1A1A]">
                      {item.count}
                    </p>
                    <p className="text-[11.5px] text-[#616161]">{item.label}</p>
                  </div>
                  <ArrowRight className="h-4 w-4 text-[#8A8A8A]" />
                </Link>
              ))}
            </div>
          )}

          {/* Core INR KPIs (Real DB Data Only) */}
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <PolarisCard>
              <p className="text-[12px] font-medium text-[#616161]">Verified Sales (INR)</p>
              <p className="tabular-nums mt-1.5 text-[24px] font-semibold text-[#1A1A1A]">
                {formatInrFromPaise(data.kpis.verifiedRevenuePaise)}
              </p>
              <p className="mt-1 text-[11px] text-[#8A8A8A]">Captured payments only</p>
            </PolarisCard>
            <PolarisCard>
              <p className="text-[12px] font-medium text-[#616161]">Orders</p>
              <p className="tabular-nums mt-1.5 text-[24px] font-semibold text-[#1A1A1A]">
                {data.kpis.totalOrders}
              </p>
              <p className="mt-1 text-[11px] text-[#616161]">{data.kpis.pendingOrders} awaiting action</p>
            </PolarisCard>
            <PolarisCard>
              <p className="text-[12px] font-medium text-[#616161]">Average Order Value</p>
              <p className="tabular-nums mt-1.5 text-[24px] font-semibold text-[#1A1A1A]">
                {formatInrFromPaise(aovPaise)}
              </p>
              <p className="mt-1 text-[11px] text-[#8A8A8A]">Real orders average</p>
            </PolarisCard>
            <PolarisCard>
              <p className="text-[12px] font-medium text-[#616161]">Catalog Products</p>
              <p className="tabular-nums mt-1.5 text-[24px] font-semibold text-[#1A1A1A]">
                {data.kpis.totalProducts}
              </p>
              <p className="mt-1 text-[11px] text-[#616161]">{data.kpis.totalCustomers} customers registered</p>
            </PolarisCard>
          </div>

          {/* Quick CMS Launchpad */}
          <PolarisCard title="Online Store (CMS) Shortcuts">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
              {[
                { label: 'Theme Customizer', href: '/admin/theme', icon: Sparkles },
                { label: 'Curated Looks', href: '/admin/looks', icon: PenTool },
                { label: 'Inventory', href: '/admin/inventory', icon: Package },
                { label: 'Orders', href: '/admin/orders', icon: ShoppingBag },
                { label: 'Appointments', href: '/admin/appointments', icon: Calendar },
              ].map((s) => {
                const Icon = s.icon;
                return (
                  <Link
                    key={s.href}
                    href={s.href}
                    className="flex items-center gap-2.5 rounded-lg border border-[#E3E3E3] bg-[#FAFAFA] px-3 py-2.5 text-[12.5px] font-medium text-[#1A1A1A] transition-colors hover:border-[#1A1A1A] hover:bg-white"
                  >
                    <Icon className="h-4 w-4 text-[#616161]" />
                    <span className="truncate">{s.label}</span>
                  </Link>
                );
              })}
            </div>
          </PolarisCard>

          {/* Recent Orders & Low Stock */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <PolarisCard
              title="Recent Orders"
              padding={false}
              action={<Link href="/admin/orders" className="text-[12px] font-medium text-[#1A1A1A] hover:underline">View all</Link>}
            >
              {data.recentOrders.length === 0 ? (
                <p className="p-6 text-center text-[13px] text-[#616161]">
                  No orders placed yet. Zero simulated revenue is displayed.
                </p>
              ) : (
                <ul className="divide-y divide-[#F1F1F1] text-[13px]">
                  {data.recentOrders.map((o) => (
                    <li key={o.orderNumber} className="flex items-center justify-between gap-2 px-5 py-3">
                      <span className="tabular-nums font-medium text-[#1A1A1A]">{o.orderNumber}</span>
                      <StatusPill status={o.status} />
                      <span className="tabular-nums text-[#303030]">{formatInrFromPaise(o.totalPaise)}</span>
                    </li>
                  ))}
                </ul>
              )}
            </PolarisCard>

            <PolarisCard
              title="Low-Stock Attention (≤ 3)"
              padding={false}
              action={<Link href="/admin/inventory" className="text-[12px] font-medium text-[#1A1A1A] hover:underline">Manage stock</Link>}
            >
              {data.lowStock.length === 0 ? (
                <p className="p-6 text-center text-[13px] text-[#616161]">
                  All active SKUs have healthy stock levels.
                </p>
              ) : (
                <ul className="divide-y divide-[#F1F1F1] text-[12.5px]">
                  {data.lowStock.map((s) => (
                    <li key={s.sku} className="flex items-center justify-between gap-2 px-5 py-3">
                      <div className="min-w-0">
                        <p className="truncate font-medium text-[#1A1A1A]">{s.productName}</p>
                        <p className="tabular-nums text-[11px] text-[#616161]">{s.sku} • {s.metalPurity}</p>
                      </div>
                      <StatusPill status={s.stockQty <= 0 ? 'sold_out' : 'pending'} label={`${s.stockQty} left`} />
                    </li>
                  ))}
                </ul>
              )}
            </PolarisCard>
          </div>
        </div>
      )}
    </AdminShell>
  );
}
