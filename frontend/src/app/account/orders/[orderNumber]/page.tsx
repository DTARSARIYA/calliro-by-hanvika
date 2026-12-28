import { useEffect, useState } from 'react';
import { useParams } from '@/compat/navigation';
import Link from '@/compat/link';
import { Header } from '@/components/layout/Header';
import { Footer } from '@/components/layout/Footer';
import { Container } from '@/components/ui/Container';
import { Badge } from '@/components/ui/Badge';
import { AdminOrderDetailSkeleton } from '@/components/ui/Skeletons';
import { OrderTimeline } from '@/components/orders/OrderTimeline';
import { apiFetch } from '@/lib/api';
import { formatInrFromPaise } from '@/lib/format';
import { useAuth } from '@/context/AuthContext';

interface OrderDetail {
  orderNumber: string;
  status: string;
  totalPaise?: number;
  totals: {
    metalSubtotalPaise: number;
    diamondSubtotalPaise: number;
    makingSubtotalPaise: number;
    discountPaise: number;
    cgstPaise: number;
    sgstPaise: number;
    igstPaise: number;
    totalPaise: number;
  };
  gstin: string | null;
  items: Array<{ id: number; sku: string; title: string; quantity: number; lineTotalPaise: number }>;
  statusHistory: Array<{ status: string; note: string | null; createdAt: string }>;
  shipment: { courierPartner: string | null; awbTrackingId: string | null } | null;
}

export default function OrderDetailPage() {
  const params = useParams<{ orderNumber: string }>();
  const { token, customer, loading } = useAuth();
  const [order, setOrder] = useState<OrderDetail | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!token || !params?.orderNumber) return;
    apiFetch<OrderDetail>(`/account/orders/${encodeURIComponent(params.orderNumber)}`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((res) => setOrder(res.data))
      .catch((err) => setError(err instanceof Error ? err.message : 'Order not found.'));
  }, [token, params?.orderNumber]);

  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <main className="flex-1 py-12">
        <Container className="max-w-4xl">
          <Link href="/account/orders" className="mb-4 inline-block text-xs text-stone hover:text-ink">
            ← Back to Orders
          </Link>
          {loading ? (
            <AdminOrderDetailSkeleton />
          ) : !customer ? (
            <p className="text-sm text-stone">Please sign in to view order details.</p>
          ) : error ? (
            <p className="text-sm text-crimson">{error}</p>
          ) : !order ? (
            <AdminOrderDetailSkeleton />
          ) : (
            <div className="space-y-6 rounded-sm border border-hairline bg-surface p-6 sm:p-8">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h1 className="font-display text-3xl text-ink">{order.orderNumber}</h1>
                <Badge tone="gold">{order.status.replace('_', ' ')}</Badge>
              </div>
              <OrderTimeline status={order.status} />
              {order.shipment?.awbTrackingId && (
                <p className="text-xs text-stone">
                  Tracking ID ({order.shipment.courierPartner || 'Courier'}):{' '}
                  <span className="font-medium text-ink">{order.shipment.awbTrackingId}</span>
                </p>
              )}
              <div className="border-t border-hairline pt-4">
                <h2 className="mb-3 font-display text-xl text-ink">Items</h2>
                <ul className="divide-y divide-hairline text-xs">
                  {order.items.map((i) => (
                    <li key={i.id} className="flex justify-between py-2">
                      <span>{i.title} × {i.quantity} ({i.sku})</span>
                      <span className="tabular-nums">{formatInrFromPaise(i.lineTotalPaise)}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="border-t border-hairline pt-4 text-xs">
                <h2 className="mb-2 font-display text-xl text-ink">Status History</h2>
                <ul className="space-y-2">
                  {order.statusHistory.map((h, idx) => (
                    <li key={idx} className="flex flex-wrap justify-between gap-2 text-stone">
                      <span><strong className="uppercase text-ink">{h.status}</strong> — {h.note}</span>
                      <span>{new Date(h.createdAt).toLocaleString('en-IN')}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          )}
        </Container>
      </main>
      <Footer />
    </div>
  );
}
