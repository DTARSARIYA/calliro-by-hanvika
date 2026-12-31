import { useEffect, useState } from 'react';
import { useParams } from '@/compat/navigation';
import Link from '@/compat/link';
import { Gem } from 'lucide-react';
import { Header } from '@/components/layout/Header';
import { Footer } from '@/components/layout/Footer';
import { Container } from '@/components/ui/Container';
import { AdminOrderDetailSkeleton } from '@/components/ui/Skeletons';
import { OrderTimeline } from '@/components/orders/OrderTimeline';
import { apiFetch, resolveMediaUrl } from '@/lib/api';
import { formatInrFromPaise } from '@/lib/format';
import { getOrderStageBadge } from '@/lib/orderStage';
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
  items: Array<{
    id: number;
    sku: string;
    title: string;
    productSlug?: string | null;
    imageUrl?: string | null;
    metalPurity?: string | null;
    ringSize?: string | null;
    quantity: number;
    lineTotalPaise: number;
  }>;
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
                {(() => {
                  const stage = getOrderStageBadge(order.status);
                  return (
                    <span
                      className={`inline-flex items-center rounded-full border px-3 py-1 text-[11px] font-semibold capitalize tracking-[0.04em] ${stage.className}`}
                    >
                      {stage.label}
                    </span>
                  );
                })()}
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
                  {order.items.map((i) => {
                    const imgSrc = resolveMediaUrl(i.imageUrl);
                    return (
                      <li key={i.id} className="flex items-center justify-between gap-3 py-3">
                        <div className="flex min-w-0 items-center gap-3">
                          <div className="h-14 w-14 shrink-0 overflow-hidden rounded-[8px] border border-hairline bg-[var(--color-surface-soft)]">
                            {imgSrc ? (
                              <img src={imgSrc} alt={i.title} className="h-full w-full object-cover" />
                            ) : (
                              <div className="flex h-full w-full items-center justify-center text-[#003049]/40">
                                <Gem className="h-5 w-5 stroke-[1.2]" />
                              </div>
                            )}
                          </div>
                          <div className="min-w-0">
                            {i.productSlug ? (
                              <Link href={`/products/${i.productSlug}`} className="font-medium text-ink hover:underline">
                                {i.title}
                              </Link>
                            ) : (
                              <p className="font-medium text-ink">{i.title}</p>
                            )}
                            <p className="text-[11px] text-stone">
                              {i.metalPurity ? `${i.metalPurity} • ` : ''}
                              {i.ringSize ? `Size ${i.ringSize} • ` : ''}
                              {i.sku} • Qty {i.quantity}
                            </p>
                          </div>
                        </div>
                        <span className="tabular-nums shrink-0 font-semibold text-ink">
                          {formatInrFromPaise(i.lineTotalPaise)}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              </div>
              <div className="border-t border-hairline pt-4 text-xs">
                <h2 className="mb-3 font-display text-xl text-ink">Status History</h2>
                <ul className="space-y-2.5">
                  {order.statusHistory.map((h, idx) => {
                    const evStage = getOrderStageBadge(h.status);
                    return (
                      <li key={idx} className="flex flex-wrap items-center justify-between gap-2 text-stone">
                        <span className="flex flex-wrap items-center gap-2">
                          <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[10px] font-semibold capitalize ${evStage.className}`}>
                            {evStage.label}
                          </span>
                          <span className="text-ink">{h.note || `Moved to ${evStage.label}`}</span>
                        </span>
                        <span className="tabular-nums">{new Date(h.createdAt).toLocaleString('en-IN')}</span>
                      </li>
                    );
                  })}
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
