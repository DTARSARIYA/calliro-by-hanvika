import { useCallback, useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowLeft,
  ChevronDown,
  Clock,
  ExternalLink,
  Gem,
  Package,
  Truck,
  XCircle,
} from 'lucide-react';
import Link from '@/compat/link';
import { Header } from '@/components/layout/Header';
import { Footer } from '@/components/layout/Footer';
import { Container } from '@/components/ui/Container';
import { Button } from '@/components/ui/Button';
import { AccountPageSkeleton } from '@/components/ui/Skeletons';
import { OrderTimeline } from '@/components/orders/OrderTimeline';
import { apiFetch, resolveMediaUrl } from '@/lib/api';
import { formatInrFromPaise } from '@/lib/format';
import { getOrderStageBadge } from '@/lib/orderStage';
import { useAuth } from '@/context/AuthContext';

interface OrderItemSummary {
  id: number;
  sku: string;
  title: string;
  productSlug: string | null;
  imageUrl: string | null;
  metalPurity: string | null;
  ringSize: string | null;
  quantity: number;
  lineTotalPaise: number;
}

interface OrderStatusEvent {
  id: number;
  status: string;
  note: string | null;
  createdAt: string;
}

interface OrderSummary {
  id: number;
  orderNumber: string;
  status: string;
  canCancel?: boolean;
  totalPaise: number;
  createdAt: string;
  courierPartner: string | null;
  awbTrackingId: string | null;
  trackingUrl?: string | null;
  estimatedDeliveryDate?: string | null;
  items?: OrderItemSummary[];
  statusHistory?: OrderStatusEvent[];
}

const CANCEL_REASONS = [
  'Changed my mind',
  'Ordered wrong size or variant',
  'Found a different design',
  'Delivery time too long',
];

const CANCELLABLE_STATUSES = new Set([
  'pending_payment',
  'confirmed',
  'crafting',
  'certified',
]);

function formatIst(iso?: string | null): string {
  if (!iso) return '—';
  try {
    return new Date(iso).toLocaleString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      timeZone: 'Asia/Kolkata',
    });
  } catch {
    return String(iso).slice(0, 16);
  }
}

export default function OrdersPage() {
  const { token, customer, loading } = useAuth();
  const [orders, setOrders] = useState<OrderSummary[]>([]);
  const [fetching, setFetching] = useState(false);
  const [filterTab, setFilterTab] = useState<'all' | 'active' | 'delivered' | 'cancelled'>('all');
  const [expandedHistory, setExpandedHistory] = useState<Record<number, boolean>>({});
  const [cancelTarget, setCancelTarget] = useState<OrderSummary | null>(null);
  const [cancelReason, setCancelReason] = useState('');
  const [cancelling, setCancelling] = useState(false);
  const [cancelError, setCancelError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const loadOrders = useCallback(async () => {
    if (!token) return;
    setFetching(true);
    try {
      const res = await apiFetch<OrderSummary[]>('/account/orders', {
        headers: { Authorization: `Bearer ${token}` },
      });
      setOrders(Array.isArray(res.data) ? res.data : []);
    } catch {
      setOrders([]);
    } finally {
      setFetching(false);
    }
  }, [token]);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  useEffect(() => {
    if (!successMsg) return;
    const t = window.setTimeout(() => setSuccessMsg(null), 3000);
    return () => window.clearTimeout(t);
  }, [successMsg]);

  const counts = useMemo(
    () => ({
      all: orders.length,
      active: orders.filter((o) => o.status !== 'delivered' && o.status !== 'cancelled').length,
      delivered: orders.filter((o) => o.status === 'delivered').length,
      cancelled: orders.filter((o) => o.status === 'cancelled').length,
    }),
    [orders]
  );

  const filtered = useMemo(() => {
    if (filterTab === 'active') {
      return orders.filter((o) => o.status !== 'delivered' && o.status !== 'cancelled');
    }
    if (filterTab === 'delivered') return orders.filter((o) => o.status === 'delivered');
    if (filterTab === 'cancelled') return orders.filter((o) => o.status === 'cancelled');
    return orders;
  }, [orders, filterTab]);

  async function handleConfirmCancel() {
    if (!token || !cancelTarget) return;
    setCancelling(true);
    setCancelError(null);
    try {
      await apiFetch(`/account/orders/${encodeURIComponent(cancelTarget.orderNumber)}/cancel`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body: JSON.stringify({ reason: cancelReason.trim() || undefined }),
      });
      const cancelledNum = cancelTarget.orderNumber;
      setCancelTarget(null);
      setCancelReason('');
      setSuccessMsg(`Order ${cancelledNum} cancelled successfully.`);
      await loadOrders();
    } catch (err) {
      setCancelError(err instanceof Error ? err.message : 'Unable to cancel order.');
    } finally {
      setCancelling(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col bg-white">
      <Header />
      <main className="flex-1 py-8 sm:py-12">
        <Container className="max-w-5xl">
          {/* Header Banner */}
          <div className="mb-6 flex flex-col justify-between gap-4 rounded-[18px] border border-[var(--color-hairline)] bg-[var(--color-surface-soft)] p-5 sm:flex-row sm:items-end sm:p-7">
            <div>
              <Link
                href="/account"
                className="mb-3 inline-flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-[0.08em] text-[#003049]/75 transition-colors hover:text-[#003049]"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Back to My Account
              </Link>
              <h1 className="font-display text-3xl font-normal text-ink sm:text-4xl">
                Order History
              </h1>
              <p className="mt-1 text-xs text-stone sm:text-sm">
                View your jewellery pieces, live stage updates from our team, and manage cancellations.
              </p>
            </div>
            {customer && (
              <span className="tabular-nums inline-flex w-fit items-center rounded-full border border-[var(--color-hairline)] bg-white px-4 py-1.5 text-xs font-semibold text-[#003049]">
                {orders.length} {orders.length === 1 ? 'Order' : 'Orders'}
              </span>
            )}
          </div>

          {successMsg && (
            <div className="mb-5 rounded-[12px] border border-[#ABEFC6] bg-[#ECFDF3] px-4 py-3 text-xs font-medium text-[#067647]">
              {successMsg}
            </div>
          )}

          {loading || (fetching && orders.length === 0) ? (
            <AccountPageSkeleton cards={2} />
          ) : !customer ? (
            <div className="rounded-[16px] border border-[var(--color-hairline)] bg-[var(--color-surface-soft)] p-10 text-center">
              <Package className="mx-auto mb-3 h-9 w-9 text-[#003049]/60" />
              <p className="font-display text-2xl text-ink">Sign in to view your orders.</p>
              <Link href="/login?next=/account/orders" className="mt-4 inline-block">
                <Button>Sign In</Button>
              </Link>
            </div>
          ) : orders.length === 0 ? (
            <div className="rounded-[16px] border border-dashed border-[var(--color-hairline)] bg-[var(--color-surface-soft)] px-6 py-14 text-center">
              <Package className="mx-auto mb-3 h-9 w-9 text-[#003049]/45" />
              <h2 className="font-display text-2xl text-ink">You have no orders yet</h2>
              <p className="mx-auto mt-2 max-w-sm text-xs text-stone">
                Explore our lab-grown diamond collections to place your first order.
              </p>
              <Link href="/jewelry" className="mt-5 inline-block">
                <Button>Explore Jewellery</Button>
              </Link>
            </div>
          ) : (
            <div className="space-y-5">
              {/* Filter Tabs */}
              <div className="flex flex-wrap items-center gap-2">
                {(
                  [
                    { id: 'all', label: `All (${counts.all})` },
                    { id: 'active', label: `Active (${counts.active})` },
                    { id: 'delivered', label: `Delivered (${counts.delivered})` },
                    { id: 'cancelled', label: `Cancelled (${counts.cancelled})` },
                  ] as const
                ).map((tab) => {
                  const active = filterTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setFilterTab(tab.id)}
                      className={`inline-flex cursor-pointer items-center rounded-full border px-4 py-1.5 text-xs font-medium transition-colors ${
                        active
                          ? 'border-[#003049] bg-[#003049] text-white'
                          : 'border-[var(--color-hairline)] bg-white text-[#003049] hover:border-[#003049]'
                      }`}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>

              {filtered.length === 0 ? (
                <div className="rounded-[16px] border border-dashed border-[var(--color-hairline)] bg-[var(--color-surface-soft)] px-6 py-12 text-center text-xs text-stone">
                  No orders in this category.
                </div>
              ) : (
                filtered.map((order) => {
                  const stage = getOrderStageBadge(order.status);
                  const canCancel =
                    order.canCancel !== undefined
                      ? order.canCancel
                      : CANCELLABLE_STATUSES.has(order.status);
                  const items = order.items || [];
                  const history = order.statusHistory || [];
                  const isHistoryOpen = expandedHistory[order.id] ?? true;

                  return (
                    <article
                      key={order.id}
                      className="overflow-hidden rounded-[18px] border border-[var(--color-hairline)] bg-white shadow-[0_6px_22px_rgba(0,48,73,0.05)]"
                    >
                      {/* Top Order Header */}
                      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--color-hairline)] bg-[var(--color-surface-soft)]/70 px-5 py-4 sm:px-6">
                        <div className="space-y-0.5">
                          <Link
                            href={`/account/orders/${encodeURIComponent(order.orderNumber)}`}
                            className="text-xs font-semibold uppercase tracking-[0.1em] text-[#003049] hover:underline sm:text-sm"
                          >
                            {order.orderNumber}
                          </Link>
                          <p className="text-[11px] text-stone">
                            Placed on {formatIst(order.createdAt)}
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-3">
                          <span className="tabular-nums text-sm font-semibold text-ink sm:text-base">
                            {formatInrFromPaise(order.totalPaise)}
                          </span>
                          <span
                            className={`inline-flex items-center rounded-full border px-3 py-1 text-[11px] font-semibold capitalize tracking-[0.04em] ${stage.className}`}
                          >
                            {stage.label}
                          </span>
                        </div>
                      </div>

                      <div className="space-y-5 p-5 sm:p-6">
                        {/* Ordered Product Items with Images */}
                        {items.length > 0 && (
                          <div className="divide-y divide-[var(--color-hairline)] rounded-[14px] border border-[var(--color-hairline)]">
                            {items.map((item) => {
                              const imgSrc = resolveMediaUrl(item.imageUrl);
                              const itemHref = item.productSlug ? `/products/${item.productSlug}` : null;
                              return (
                                <div
                                  key={item.id}
                                  className="flex flex-col gap-3 p-3.5 sm:flex-row sm:items-center sm:justify-between sm:p-4"
                                >
                                  <div className="flex min-w-0 items-center gap-3.5">
                                    <div className="h-16 w-16 shrink-0 overflow-hidden rounded-[10px] border border-[var(--color-hairline)] bg-[var(--color-surface-soft)] sm:h-20 sm:w-20">
                                      {imgSrc ? (
                                        <img
                                          src={imgSrc}
                                          alt={item.title}
                                          loading="lazy"
                                          className="h-full w-full object-cover object-center"
                                        />
                                      ) : (
                                        <div className="flex h-full w-full items-center justify-center text-[#003049]/40">
                                          <Gem className="h-6 w-6 stroke-[1.2]" />
                                        </div>
                                      )}
                                    </div>
                                    <div className="min-w-0 space-y-1">
                                      {itemHref ? (
                                        <Link
                                          href={itemHref}
                                          className="line-clamp-2 font-display text-lg leading-snug text-ink hover:text-[#003049] hover:underline"
                                        >
                                          {item.title}
                                        </Link>
                                      ) : (
                                        <p className="line-clamp-2 font-display text-lg leading-snug text-ink">
                                          {item.title}
                                        </p>
                                      )}
                                      <p className="text-[11px] text-stone">
                                        {item.metalPurity ? `${item.metalPurity} • ` : ''}
                                        {item.ringSize ? `Size ${item.ringSize} • ` : ''}
                                        SKU: {item.sku} • Qty {item.quantity}
                                      </p>
                                    </div>
                                  </div>
                                  <p className="tabular-nums shrink-0 self-end text-sm font-semibold text-ink sm:self-center">
                                    {formatInrFromPaise(item.lineTotalPaise)}
                                  </p>
                                </div>
                              );
                            })}
                          </div>
                        )}

                        {/* Visual Stage Progress Bar */}
                        <div className="pt-1">
                          <OrderTimeline status={order.status} />
                        </div>

                        {/* Shipment Tracking Banner */}
                        {order.awbTrackingId && (
                          <div className="flex flex-wrap items-center justify-between gap-2 rounded-[12px] border border-[#B8D8E8] bg-[#EEF6FA] px-4 py-2.5 text-xs text-[#00557A]">
                            <div className="flex items-center gap-2">
                              <Truck className="h-4 w-4 shrink-0" />
                              <span>
                                <strong>{order.courierPartner || 'Courier'}</strong> — Tracking ID:{' '}
                                <span className="font-semibold">{order.awbTrackingId}</span>
                                {order.estimatedDeliveryDate
                                  ? ` • Est. Delivery: ${order.estimatedDeliveryDate}`
                                  : ''}
                              </span>
                            </div>
                            {order.trackingUrl && /^https?:\/\//i.test(order.trackingUrl) && (
                              <a
                                href={order.trackingUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 font-semibold underline underline-offset-4"
                              >
                                Track <ExternalLink className="h-3 w-3" />
                              </a>
                            )}
                          </div>
                        )}

                        {/* Admin Stage Timeline Details */}
                        {history.length > 0 && (
                          <div className="rounded-[14px] border border-[var(--color-hairline)] bg-[var(--color-surface-soft)]/50">
                            <button
                              type="button"
                              onClick={() =>
                                setExpandedHistory((prev) => ({
                                  ...prev,
                                  [order.id]: !isHistoryOpen,
                                }))
                              }
                              className="flex w-full cursor-pointer items-center justify-between px-4 py-3 text-left text-xs font-semibold uppercase tracking-[0.08em] text-[#003049]"
                            >
                              <span className="inline-flex items-center gap-1.5">
                                <Clock className="h-3.5 w-3.5" />
                                Order Timeline Details ({history.length})
                              </span>
                              <ChevronDown
                                className={`h-4 w-4 transition-transform duration-200 ${
                                  isHistoryOpen ? 'rotate-180' : ''
                                }`}
                              />
                            </button>
                            {isHistoryOpen && (
                              <ol className="space-y-3 border-t border-[var(--color-hairline)] px-4 py-3.5">
                                {history.map((h) => {
                                  const evStage = getOrderStageBadge(h.status);
                                  return (
                                    <li
                                      key={h.id}
                                      className="flex flex-col justify-between gap-1 text-xs sm:flex-row sm:items-start sm:gap-4"
                                    >
                                      <div className="flex flex-wrap items-center gap-2">
                                        <span
                                          className={`inline-flex shrink-0 items-center rounded-full border px-2.5 py-0.5 text-[10px] font-semibold capitalize ${evStage.className}`}
                                        >
                                          {evStage.label}
                                        </span>
                                        <span className="text-ink">
                                          {h.note || `Order moved to ${evStage.label}`}
                                        </span>
                                      </div>
                                      <span className="tabular-nums shrink-0 text-[11px] text-stone">
                                        {formatIst(h.createdAt)}
                                      </span>
                                    </li>
                                  );
                                })}
                              </ol>
                            )}
                          </div>
                        )}

                        {/* Card Footer Actions */}
                        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--color-hairline)] pt-4">
                          <Link
                            href={`/account/orders/${encodeURIComponent(order.orderNumber)}`}
                            className="text-xs font-semibold text-[#003049] underline underline-offset-4 transition-opacity hover:opacity-75"
                          >
                            View Full Order Details →
                          </Link>

                          {canCancel && (
                            <button
                              type="button"
                              onClick={() => {
                                setCancelTarget(order);
                                setCancelReason('');
                                setCancelError(null);
                              }}
                              className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#E3C6C9] bg-white px-4 py-1.5 text-xs font-medium text-[#991B1B] transition-colors hover:border-[#991B1B] hover:bg-[#F9EEEE]"
                            >
                              <XCircle className="h-3.5 w-3.5" />
                              Cancel Order
                            </button>
                          )}
                        </div>
                      </div>
                    </article>
                  );
                })
              )}
            </div>
          )}
        </Container>
      </main>
      <Footer />

      {/* Cancel Confirmation Modal */}
      {cancelTarget &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Cancel Order Confirmation"
            className="fixed inset-0 z-[120] flex items-center justify-center bg-black/50 p-4 backdrop-blur-[2px]"
            onClick={() => !cancelling && setCancelTarget(null)}
          >
            <div
              className="w-full max-w-md rounded-[16px] border border-[var(--color-hairline)] bg-white p-6 shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <h2 className="font-display text-2xl font-normal text-ink">
                Cancel Order {cancelTarget.orderNumber}?
              </h2>
              <p className="mt-1.5 text-xs leading-relaxed text-stone">
                Are you sure you want to cancel this order? It will immediately be marked as{' '}
                <strong className="text-[#991B1B]">Cancelled</strong> and our team will be notified.
              </p>

              <div className="mt-4">
                <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.08em] text-[#003049]">
                  Reason (optional)
                </p>
                <div className="mb-2.5 flex flex-wrap gap-1.5">
                  {CANCEL_REASONS.map((r) => (
                    <button
                      key={r}
                      type="button"
                      onClick={() => setCancelReason(r)}
                      className={`cursor-pointer rounded-full border px-3 py-1 text-[11px] transition-colors ${
                        cancelReason === r
                          ? 'border-[#003049] bg-[#003049] text-white'
                          : 'border-[var(--color-hairline)] bg-white text-[#003049] hover:border-[#003049]'
                      }`}
                    >
                      {r}
                    </button>
                  ))}
                </div>
                <textarea
                  rows={2}
                  value={cancelReason}
                  onChange={(e) => setCancelReason(e.target.value)}
                  placeholder="Add any additional details (optional)..."
                  className="w-full rounded-[8px] border border-[var(--color-hairline)] bg-white px-3 py-2 text-xs text-ink focus:border-[#003049] focus:outline-none"
                />
              </div>

              {cancelError && (
                <p className="mt-3 rounded-[8px] border border-[#E3C6C9] bg-[#F9EEEE] px-3 py-2 text-xs text-[#991B1B]">
                  {cancelError}
                </p>
              )}

              <div className="mt-5 flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
                <Button
                  variant="outline"
                  disabled={cancelling}
                  className="w-full cursor-pointer sm:w-auto"
                  onClick={() => setCancelTarget(null)}
                >
                  Keep Order
                </Button>
                <button
                  type="button"
                  disabled={cancelling}
                  onClick={handleConfirmCancel}
                  className="inline-flex h-10 w-full cursor-pointer items-center justify-center rounded-sm bg-[#991B1B] px-5 text-xs font-semibold uppercase tracking-[0.1em] text-white transition-opacity hover:opacity-90 disabled:opacity-60 sm:w-auto"
                >
                  {cancelling ? 'Cancelling…' : 'Confirm Cancel'}
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
