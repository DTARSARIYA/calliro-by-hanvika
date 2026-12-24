import { useEffect, useState } from 'react';
import { AdminShell } from '@/components/admin/AdminShell';
import { Badge } from '@/components/ui/Badge';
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

export default function AdminDashboardPage() {
  const { token } = useAdminAuth();
  const [data, setData] = useState<DashboardData | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!token) return;
    apiFetch<DashboardData>('/admin/dashboard', {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((res) => setData(res.data))
      .catch((err) => setError(err instanceof Error ? err.message : 'Unable to load dashboard.'));
  }, [token]);

  return (
    <AdminShell title="Dashboard Overview">
      {error && <p className="mb-4 text-xs text-crimson">{error}</p>}
      {!data ? (
        <p className="text-sm text-stone">Loading live database metrics…</p>
      ) : (
        <div className="space-y-6">
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <div className="rounded-sm border border-hairline bg-surface p-5">
              <p className="text-[10px] uppercase tracking-[0.14em] text-stone">Verified Revenue</p>
              <p className="tabular-nums mt-2 font-display text-3xl text-ink">
                {formatInrFromPaise(data.kpis.verifiedRevenuePaise)}
              </p>
            </div>
            <div className="rounded-sm border border-hairline bg-surface p-5">
              <p className="text-[10px] uppercase tracking-[0.14em] text-stone">Total / Pending Orders</p>
              <p className="tabular-nums mt-2 font-display text-3xl text-ink">
                {data.kpis.totalOrders} / {data.kpis.pendingOrders}
              </p>
            </div>
            <div className="rounded-sm border border-hairline bg-surface p-5">
              <p className="text-[10px] uppercase tracking-[0.14em] text-stone">Customers</p>
              <p className="tabular-nums mt-2 font-display text-3xl text-ink">
                {data.kpis.totalCustomers}
              </p>
            </div>
            <div className="rounded-sm border border-hairline bg-surface p-5">
              <p className="text-[10px] uppercase tracking-[0.14em] text-stone">Products (Demo)</p>
              <p className="tabular-nums mt-2 font-display text-3xl text-ink">
                {data.kpis.totalProducts}{' '}
                <span className="text-base text-amber">({data.kpis.demoProducts})</span>
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <section className="rounded-sm border border-hairline bg-surface p-5">
              <h2 className="mb-3 font-display text-2xl text-ink">Recent Orders</h2>
              {data.recentOrders.length === 0 ? (
                <p className="text-xs text-stone">No orders placed yet.</p>
              ) : (
                <ul className="divide-y divide-hairline text-xs">
                  {data.recentOrders.map((o) => (
                    <li key={o.orderNumber} className="flex items-center justify-between py-2.5">
                      <span className="font-medium text-ink">{o.orderNumber}</span>
                      <Badge tone="gold">{o.status}</Badge>
                      <span className="tabular-nums">{formatInrFromPaise(o.totalPaise)}</span>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section className="rounded-sm border border-hairline bg-surface p-5">
              <h2 className="mb-3 font-display text-2xl text-ink">Low-Stock Variants (≤ 3)</h2>
              <ul className="divide-y divide-hairline text-xs">
                {data.lowStock.map((s) => (
                  <li key={s.sku} className="flex items-center justify-between gap-2 py-2.5">
                    <div className="min-w-0">
                      <p className="truncate font-medium text-ink">{s.productName}</p>
                      <p className="text-stone">{s.sku} • {s.metalPurity}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      {s.isDemo && <Badge tone="amber">DEMO</Badge>}
                      <Badge tone="crimson">{s.stockQty} left</Badge>
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          </div>
        </div>
      )}
    </AdminShell>
  );
}
