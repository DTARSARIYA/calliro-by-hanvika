import { useEffect, useState } from 'react';
import Link from '@/compat/link';
import { Header } from '@/components/layout/Header';
import { Footer } from '@/components/layout/Footer';
import { Container } from '@/components/ui/Container';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { AccountPageSkeleton } from '@/components/ui/Skeletons';
import { OrderTimeline } from '@/components/orders/OrderTimeline';
import { apiFetch } from '@/lib/api';
import { formatInrFromPaise } from '@/lib/format';
import { useAuth } from '@/context/AuthContext';

interface OrderSummary {
  id: number;
  orderNumber: string;
  status: string;
  totalPaise: number;
  createdAt: string;
  courierPartner: string | null;
  awbTrackingId: string | null;
}

export default function OrdersPage() {
  const { token, customer, loading } = useAuth();
  const [orders, setOrders] = useState<OrderSummary[]>([]);

  useEffect(() => {
    if (!token) return;
    apiFetch<OrderSummary[]>('/account/orders', {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((res) => setOrders(res.data))
      .catch(() => setOrders([]));
  }, [token]);

  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <main className="flex-1 py-12">
        <Container className="max-w-4xl">
          <h1 className="mb-6 font-display text-4xl font-medium text-ink">Order History</h1>
          {loading ? (
            <AccountPageSkeleton cards={2} />
          ) : !customer ? (
            <div className="rounded-sm border border-hairline bg-surface p-10 text-center">
              <p className="font-display text-2xl text-ink">Sign in to view your orders.</p>
              <Link href="/login" className="mt-4 inline-block"><Button>Sign In</Button></Link>
            </div>
          ) : orders.length === 0 ? (
            <div className="rounded-sm border border-dashed border-hairline bg-surface p-10 text-center text-sm text-stone">
              You have no orders yet.
            </div>
          ) : (
            <div className="space-y-6">
              {orders.map((order) => (
                <div key={order.id} className="space-y-4 rounded-sm border border-hairline bg-surface p-6">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-[0.12em] text-ink">
                        {order.orderNumber}
                      </p>
                      <p className="text-xs text-stone">
                        {new Date(order.createdAt).toLocaleDateString('en-IN')}
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="tabular-nums text-sm font-semibold text-ink">
                        {formatInrFromPaise(order.totalPaise)}
                      </span>
                      <Badge tone="gold">{order.status.replace('_', ' ')}</Badge>
                    </div>
                  </div>
                  <OrderTimeline status={order.status} />
                  {order.awbTrackingId && (
                    <p className="text-xs text-stone">
                      Tracking ID ({order.courierPartner || 'Courier'}):{' '}
                      <span className="font-medium text-ink">{order.awbTrackingId}</span>
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}
        </Container>
      </main>
      <Footer />
    </div>
  );
}
