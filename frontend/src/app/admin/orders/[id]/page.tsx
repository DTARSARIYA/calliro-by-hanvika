import { useCallback, useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import Link from '@/compat/link';
import { AdminOrderDetailSkeleton } from '@/components/ui/Skeletons';
import {
  CheckCircle2,
  Copy,
  Gem,
  Mail,
  MessageCircle,
  Phone,
  Printer,
  Truck,
} from 'lucide-react';
import { AdminShell } from '@/components/admin/AdminShell';
import {
  ConfirmDialog,
  PolarisButton,
  PolarisCard,
  StatusPill,
} from '@/components/admin/AdminPrimitives';
import { apiFetch } from '@/lib/api';
import { formatInrFromPaise } from '@/lib/format';
import { useAdminAuth } from '@/context/AdminAuthContext';

interface OrderDetail {
  id: number;
  orderNumber: string;
  status: string;
  currency: string;
  gstin: string | null;
  companyName: string | null;
  couponCode: string | null;
  metalSubtotalPaise: number;
  diamondSubtotalPaise: number;
  makingSubtotalPaise: number;
  discountPaise: number;
  shippingPaise: number;
  taxableAmountPaise: number;
  cgstPaise: number;
  sgstPaise: number;
  igstPaise: number;
  totalPaise: number;
  createdAt: string;
  customer: {
    id: number | null;
    name: string;
    email: string | null;
    phone: string | null;
    orderCount: number;
  };
  shippingAddress: {
    recipientName?: string;
    phone?: string;
    line1?: string;
    line2?: string;
    city?: string;
    state?: string;
    pincode?: string;
  } | null;
  items: Array<{
    id: number;
    productId: number | null;
    sku: string;
    title: string;
    metalPurity: string | null;
    ringSize: string | null;
    quantity: number;
    lineTotalPaise: number;
    productSlug: string | null;
    imageUrl: string | null;
  }>;
  payment: {
    provider: string;
    referenceId: string;
    paymentId: string | null;
    amountPaise: number;
    status: string;
  } | null;
  shipment: {
    courierPartner: string;
    awbTrackingId: string;
    trackingUrl: string | null;
    shippedAt: string | null;
  } | null;
  timeline: Array<{
    id: number;
    status: string;
    note: string;
    createdAt: string;
    adminName: string | null;
  }>;
}

const STAGES = ['confirmed', 'crafting', 'certified', 'shipped', 'delivered'] as const;

function humanPayment(s?: string | null) {
  const v = (s || 'pending').toLowerCase();
  if (v === 'captured' || v === 'paid') return 'Paid';
  if (v === 'failed') return 'Failed';
  if (v === 'refunded') return 'Refunded';
  return 'Pending';
}

function humanMethod(p?: string | null) {
  const v = (p || '').toLowerCase();
  if (v === 'cod') return 'Cash on Delivery (COD)';
  if (v === 'test_online') return 'Test Online Payment';
  if (v === 'razorpay') return 'Razorpay';
  return p || '—';
}

function humanStage(s: string) {
  return s.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
}

export default function AdminOrderDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { token, admin } = useAdminAuth();
  const canWrite = admin?.role === 'super_admin' || admin?.role === 'order_manager';

  const [order, setOrder] = useState<OrderDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  // Stage form
  const [nextStatus, setNextStatus] = useState('confirmed');
  const [certRef, setCertRef] = useState('');
  const [stageErr, setStageErr] = useState<string | null>(null);
  const [savingStage, setSavingStage] = useState(false);

  // Shipment form (prefilled from DB!)
  const [courier, setCourier] = useState('BlueDart');
  const [awb, setAwb] = useState('');
  const [trackingUrl, setTrackingUrl] = useState('');
  const [shipErr, setShipErr] = useState<string | null>(null);
  const [savingShip, setSavingShip] = useState(false);

  // Notes form
  const [noteText, setNoteText] = useState('');
  const [postingNote, setPostingNote] = useState(false);

  // Print mode & confirmation dialog
  const [printMode, setPrintMode] = useState<'invoice' | 'slip'>('invoice');
  const [confirmAction, setConfirmAction] = useState<null | 'cancel' | 'refund'>(null);

  const load = useCallback(async () => {
    if (!token || !id) return;
    setLoading(true);
    try {
      const res = await apiFetch<OrderDetail>(`/admin/orders/${id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const o = res.data;
      setOrder(o);
      setNextStatus(o.status === 'cancelled' ? 'cancelled' : o.status);
      if (o.shipment) {
        setCourier(o.shipment.courierPartner || 'BlueDart');
        setAwb(o.shipment.awbTrackingId || '');
        setTrackingUrl(o.shipment.trackingUrl || '');
      }
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Unable to load order.');
    } finally {
      setLoading(false);
    }
  }, [token, id]);

  useEffect(() => {
    load();
  }, [load]);

  function notify(text: string) {
    setToast(text);
    window.setTimeout(() => setToast(null), 2800);
  }

  async function handleUpdateStage(e: React.FormEvent) {
    e.preventDefault();
    if (!token || !order) return;
    setStageErr(null);
    if (nextStatus === 'certified' && !certRef.trim()) {
      setStageErr('Enter a verified Certificate Reference ID before moving to Certified.');
      return;
    }
    setSavingStage(true);
    try {
      await apiFetch(`/admin/orders/${order.id}/status`, {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          status: nextStatus,
          certificateReference: certRef.trim() || undefined,
        }),
      });
      setCertRef('');
      notify(`Order updated to ${humanStage(nextStatus)}.`);
      await load();
    } catch (e2) {
      setStageErr(e2 instanceof Error ? e2.message : 'Unable to update stage.');
    } finally {
      setSavingStage(false);
    }
  }

  async function handleSaveTracking(e: React.FormEvent) {
    e.preventDefault();
    if (!token || !order) return;
    setShipErr(null);
    if (!courier.trim()) {
      setShipErr('Select or enter a courier partner.');
      return;
    }
    if (!awb.trim()) {
      setShipErr('Enter the AWB tracking number.');
      return;
    }
    setSavingShip(true);
    try {
      await apiFetch(`/admin/orders/${order.id}/shipment`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          courierPartner: courier.trim(),
          awbTrackingId: awb.trim(),
          trackingUrl: trackingUrl.trim() || null,
        }),
      });
      notify('Tracking details saved.');
      await load();
    } catch (e2) {
      setShipErr(e2 instanceof Error ? e2.message : 'Unable to save tracking details.');
    } finally {
      setSavingShip(false);
    }
  }

  async function handleMarkPaid() {
    if (!token || !order) return;
    await apiFetch(`/admin/orders/${order.id}/payment`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify({ status: 'captured', note: 'Payment marked as Paid by admin.' }),
    });
    notify('Payment marked as Paid.');
    await load();
  }

  async function handleConfirmDestructive() {
    if (!token || !order || !confirmAction) return;
    if (confirmAction === 'cancel') {
      await apiFetch(`/admin/orders/${order.id}/status`, {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${token}` },
        body: JSON.stringify({ status: 'cancelled', note: 'Order cancelled by admin.' }),
      });
      notify('Order cancelled.');
    } else {
      await apiFetch(`/admin/orders/${order.id}/payment`, {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${token}` },
        body: JSON.stringify({ status: 'refunded', note: 'Payment marked as Refunded by admin.' }),
      });
      notify('Order marked as Refunded.');
    }
    setConfirmAction(null);
    await load();
  }

  async function handlePostNote(e: React.FormEvent) {
    e.preventDefault();
    if (!token || !order || !noteText.trim()) return;
    setPostingNote(true);
    try {
      await apiFetch(`/admin/orders/${order.id}/notes`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body: JSON.stringify({ note: noteText.trim() }),
      });
      setNoteText('');
      notify('Staff note added.');
      await load();
    } finally {
      setPostingNote(false);
    }
  }

  function triggerPrint(mode: 'invoice' | 'slip') {
    setPrintMode(mode);
    window.setTimeout(() => window.print(), 80);
  }

  const payLabel = humanPayment(order?.payment?.status);
  const currentStageIdx = order ? STAGES.indexOf(order.status as (typeof STAGES)[number]) : -1;
  const totalGst = order ? (order.cgstPaise || 0) + (order.sgstPaise || 0) + (order.igstPaise || 0) : 0;

  return (
    <AdminShell
      title={order ? order.orderNumber : 'Order Details'}
      actions={
        order && (
          <div className="flex flex-wrap items-center gap-1.5 print:hidden">
            {canWrite && payLabel === 'Pending' && (
              <PolarisButton size="sm" onClick={handleMarkPaid}>
                <CheckCircle2 className="h-3.5 w-3.5" /> Mark as Paid
              </PolarisButton>
            )}
            <PolarisButton size="sm" variant="secondary" onClick={() => triggerPrint('invoice')}>
              <Printer className="h-3.5 w-3.5" /> Invoice
            </PolarisButton>
            <PolarisButton size="sm" variant="secondary" onClick={() => triggerPrint('slip')}>
              Packing Slip
            </PolarisButton>
            {canWrite && order.status !== 'cancelled' && (
              <PolarisButton size="sm" variant="destructive" onClick={() => setConfirmAction('cancel')}>
                Cancel
              </PolarisButton>
            )}
          </div>
        )
      }
    >
      {toast && (
        <div className="mb-4 rounded-lg border border-[#0C5132]/20 bg-[#CDFEE1] px-4 py-2 text-[12.5px] font-medium text-[#0C5132] print:hidden">
          {toast}
        </div>
      )}
      {err && (
        <div className="mb-4 rounded-lg bg-[#FEE8EB] px-4 py-2 text-[12.5px] text-[#8E1F2E]">{err}</div>
      )}

      {loading || !order ? (
        <AdminOrderDetailSkeleton />
      ) : (
        <div className="space-y-5">
          {/* Sub-header */}
          <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
            <div className="flex flex-wrap items-center gap-2.5">
              <Link href="/admin/orders" className="text-[12.5px] font-medium text-[#616161] hover:text-[#1A1A1A]">
                ← Orders
              </Link>
              <span className="text-[#D4D4D4]">/</span>
              <span className="tabular-nums font-semibold text-[#1A1A1A]">{order.orderNumber}</span>
              <StatusPill status={payLabel.toLowerCase()} label={payLabel} />
              <StatusPill status={order.status} label={humanStage(order.status)} />
            </div>
            <p className="text-[12px] text-[#616161]">
              Placed {new Date(order.createdAt).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })} IST
            </p>
          </div>

          {/* Print Heading */}
          <div className="hidden border-b border-[#1A1A1A] pb-3 print:block">
            <h1 className="text-[20px] font-semibold text-[#1A1A1A]">
              Calliro by Hanvika — {printMode === 'invoice' ? 'Tax Invoice' : 'Packing Slip'}
            </h1>
            <p className="text-[12px] text-[#4A4A4A]">
              Order #{order.orderNumber} • {new Date(order.createdAt).toLocaleDateString('en-IN')}
            </p>
          </div>

          {/* 2-COLUMN LAYOUT */}
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1.85fr)_minmax(0,1fr)]">
            {/* LEFT COLUMN */}
            <div className="space-y-5">
              {/* Items & Price Breakdown */}
              <PolarisCard title={`Order Items (${order.items.length})`} padding={false}>
                <div className="divide-y divide-[#F1F1F1]">
                  {order.items.map((item) => (
                    <div key={item.id} className="flex items-start justify-between gap-3 px-5 py-3.5">
                      <div className="flex items-start gap-3">
                        <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-[#E3E3E3] bg-[#F7F5F2]">
                          {item.imageUrl ? (
                            <img src={item.imageUrl} alt={item.title} className="h-full w-full object-cover" />
                          ) : (
                            <Gem className="h-5 w-5 text-[#8A8A8A]" />
                          )}
                        </div>
                        <div className="min-w-0 text-[12.5px]">
                          <p className="font-medium text-[#1A1A1A]">{item.title}</p>
                          <p className="tabular-nums text-[11px] text-[#616161]">
                            SKU: {item.sku}
                            {item.metalPurity ? ` • ${item.metalPurity}` : ''}
                            {item.ringSize ? ` • Size ${item.ringSize}` : ''}
                          </p>
                          <p className="mt-0.5 text-[11px] text-[#616161]">Qty: {item.quantity}</p>
                        </div>
                      </div>
                      {!(printMode === 'slip' && typeof window !== 'undefined') && (
                        <p className="tabular-nums shrink-0 text-[13px] font-semibold text-[#1A1A1A]">
                          {formatInrFromPaise(item.lineTotalPaise)}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
                <dl className="space-y-1.5 border-t border-[#EFEFEF] bg-[#FAFAFA] px-5 py-4 text-[12.5px] print:bg-white">
                  <div className="flex justify-between">
                    <dt className="text-[#616161]">Taxable Value</dt>
                    <dd className="tabular-nums text-[#1A1A1A]">{formatInrFromPaise(order.taxableAmountPaise)}</dd>
                  </div>
                  {order.discountPaise > 0 && (
                    <div className="flex justify-between">
                      <dt className="text-[#616161]">Discount {order.couponCode ? `(${order.couponCode})` : ''}</dt>
                      <dd className="tabular-nums text-[#0C5132]">-{formatInrFromPaise(order.discountPaise)}</dd>
                    </div>
                  )}
                  <div className="flex justify-between">
                    <dt className="text-[#616161]">GST</dt>
                    <dd className="tabular-nums text-[#1A1A1A]">{formatInrFromPaise(totalGst)}</dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-[#616161]">Insured Shipping</dt>
                    <dd className="tabular-nums text-[#1A1A1A]">
                      {order.shippingPaise === 0 ? 'FREE' : formatInrFromPaise(order.shippingPaise)}
                    </dd>
                  </div>
                  <div className="flex justify-between border-t border-[#E3E3E3] pt-2 text-[14px] font-semibold">
                    <dt className="text-[#1A1A1A]">Total (INR)</dt>
                    <dd className="tabular-nums text-[#1A1A1A]">{formatInrFromPaise(order.totalPaise)}</dd>
                  </div>
                </dl>
              </PolarisCard>

              {/* Jewellery Stage Stepper */}
              <PolarisCard title="Jewellery Stage & Fulfilment" className="print:hidden">
                <div className="mb-4 flex items-center gap-1 overflow-x-auto pb-1">
                  {STAGES.map((st, idx) => {
                    const reached = currentStageIdx >= idx && order.status !== 'cancelled';
                    return (
                      <div key={st} className="flex flex-1 items-center gap-1 min-w-[72px]">
                        <span
                          className={`rounded-full px-2.5 py-1 text-center text-[10.5px] font-medium whitespace-nowrap ${
                            reached ? 'bg-[#1A1A1A] text-white' : 'bg-[#EBEBEB] text-[#616161]'
                          }`}
                        >
                          {humanStage(st)}
                        </span>
                        {idx < STAGES.length - 1 && <span className={`h-px flex-1 ${reached ? 'bg-[#1A1A1A]' : 'bg-[#DCDCDC]'}`} />}
                      </div>
                    );
                  })}
                </div>

                {canWrite && (
                  <form noValidate onSubmit={handleUpdateStage} className="space-y-3">
                    {stageErr && (
                      <div className="rounded-lg bg-[#FEE8EB] px-3 py-2 text-[12px] text-[#8E1F2E]">{stageErr}</div>
                    )}
                    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                      <select
                        value={nextStatus}
                        onChange={(e) => { setNextStatus(e.target.value); setStageErr(null); }}
                        className="rounded-lg border border-[#D4D4D4] bg-white px-3 py-2 text-[12.5px]"
                      >
                        <option value="confirmed">Confirmed</option>
                        <option value="crafting">Crafting</option>
                        <option value="certified">Certified</option>
                        <option value="shipped">Shipped</option>
                        <option value="delivered">Delivered</option>
                        <option value="cancelled">Cancelled</option>
                      </select>
                      {nextStatus === 'certified' && (
                        <input
                          value={certRef}
                          onChange={(e) => { setCertRef(e.target.value); setStageErr(null); }}
                          placeholder="Certificate Ref ID (required)"
                          className="rounded-lg border border-[#D4D4D4] px-3 py-2 text-[12.5px]"
                        />
                      )}
                      <PolarisButton type="submit" disabled={savingStage}>
                        {savingStage ? 'Updating…' : 'Update Stage'}
                      </PolarisButton>
                    </div>
                  </form>
                )}
              </PolarisCard>

              {/* Shipment & Tracking (Prefilled!) */}
              <PolarisCard title="Shipment & Tracking" className="print:hidden">
                <form noValidate onSubmit={handleSaveTracking} className="space-y-3">
                  {shipErr && (
                    <div className="rounded-lg bg-[#FEE8EB] px-3 py-2 text-[12px] text-[#8E1F2E]">{shipErr}</div>
                  )}
                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    <label className="block text-[12px]">
                      <span className="mb-1 block font-medium text-[#303030]">Courier Partner</span>
                      <select value={courier} onChange={(e) => setCourier(e.target.value)} className="w-full rounded-lg border border-[#D4D4D4] bg-white px-3 py-2">
                        <option value="BlueDart">BlueDart</option>
                        <option value="Delhivery">Delhivery</option>
                        <option value="Shiprocket">Shiprocket</option>
                        <option value="DTDC">DTDC</option>
                        <option value="Sequel Logistics">Sequel Logistics</option>
                      </select>
                    </label>
                    <label className="block text-[12px]">
                      <span className="mb-1 block font-medium text-[#303030]">AWB Tracking ID</span>
                      <input
                        value={awb}
                        onChange={(e) => { setAwb(e.target.value); setShipErr(null); }}
                        placeholder="e.g. 1056787"
                        className="tabular-nums w-full rounded-lg border border-[#D4D4D4] px-3 py-2"
                      />
                    </label>
                    <label className="block text-[12px] sm:col-span-2">
                      <span className="mb-1 block font-medium text-[#303030]">Tracking Link (Optional)</span>
                      <input
                        value={trackingUrl}
                        onChange={(e) => setTrackingUrl(e.target.value)}
                        placeholder="https://..."
                        className="w-full rounded-lg border border-[#D4D4D4] px-3 py-2"
                      />
                    </label>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <PolarisButton type="submit" disabled={savingShip}>
                      <Truck className="h-3.5 w-3.5" /> {savingShip ? 'Saving…' : 'Save Tracking'}
                    </PolarisButton>
                    {awb && (
                      <PolarisButton
                        variant="secondary"
                        onClick={() => {
                          navigator.clipboard?.writeText(trackingUrl || awb);
                          notify('Tracking info copied.');
                        }}
                      >
                        <Copy className="h-3.5 w-3.5" /> Copy Tracking
                      </PolarisButton>
                    )}
                  </div>
                </form>
              </PolarisCard>

              {/* Timeline & Staff Notes */}
              <PolarisCard title="Order Timeline & Staff Notes" className="print:hidden">
                <form onSubmit={handlePostNote} className="mb-4 flex gap-2">
                  <input
                    value={noteText}
                    onChange={(e) => setNoteText(e.target.value)}
                    placeholder="Add an internal note (e.g. resizing requested, gift note confirmed)…"
                    className="flex-1 rounded-lg border border-[#D4D4D4] px-3 py-2 text-[12.5px]"
                  />
                  <PolarisButton type="submit" variant="secondary" disabled={postingNote || !noteText.trim()}>
                    Post Note
                  </PolarisButton>
                </form>
                <div className="divide-y divide-[#F1F1F1] text-[12.5px]">
                  {order.timeline.map((ev) => (
                    <div key={ev.id} className="py-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-medium text-[#1A1A1A]">{ev.note}</span>
                        <span className="whitespace-nowrap text-[11px] text-[#8A8A8A]">
                          {new Date(ev.createdAt).toLocaleString('en-IN', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Kolkata' })}
                        </span>
                      </div>
                      <p className="text-[11px] text-[#616161]">
                        {humanStage(ev.status)}{ev.adminName ? ` • by ${ev.adminName}` : ''}
                      </p>
                    </div>
                  ))}
                </div>
              </PolarisCard>
            </div>

            {/* RIGHT COLUMN */}
            <div className="space-y-5">
              <PolarisCard title="Customer">
                <div className="space-y-2 text-[12.5px]">
                  <p className="font-semibold text-[#1A1A1A]">{order.customer.name}</p>
                  <p className="text-[11.5px] text-[#616161]">{order.customer.orderCount} order{order.customer.orderCount === 1 ? '' : 's'} placed</p>
                  {order.customer.email && (
                    <a href={`mailto:${order.customer.email}`} className="flex items-center gap-2 text-[#4A4A4A] hover:underline">
                      <Mail className="h-3.5 w-3.5" /> {order.customer.email}
                    </a>
                  )}
                  {order.customer.phone && (
                    <div className="flex flex-wrap gap-3 pt-1">
                      <a href={`tel:${order.customer.phone}`} className="inline-flex items-center gap-1.5 text-[#4A4A4A] hover:underline">
                        <Phone className="h-3.5 w-3.5" /> {order.customer.phone}
                      </a>
                      <a
                        href={`https://wa.me/91${order.customer.phone.replace(/\D/g, '').slice(-10)}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-[#0C5132] hover:underline"
                      >
                        <MessageCircle className="h-3.5 w-3.5" /> WhatsApp
                      </a>
                    </div>
                  )}
                </div>
              </PolarisCard>

              <PolarisCard
                title="Shipping Address"
                action={
                  order.shippingAddress && (
                    <button
                      type="button"
                      onClick={() => {
                        const a = order.shippingAddress!;
                        navigator.clipboard?.writeText(
                          [a.recipientName, a.line1, a.line2, `${a.city}, ${a.state} - ${a.pincode}`, a.phone]
                            .filter(Boolean)
                            .join('\n')
                        );
                        notify('Address copied.');
                      }}
                      className="cursor-pointer text-[11px] font-medium text-[#616161] hover:text-[#1A1A1A] print:hidden"
                    >
                      Copy
                    </button>
                  )
                }
              >
                {order.shippingAddress ? (
                  <div className="space-y-0.5 text-[12.5px] leading-relaxed text-[#303030]">
                    <p className="font-medium text-[#1A1A1A]">{order.shippingAddress.recipientName}</p>
                    <p>{order.shippingAddress.line1}</p>
                    {order.shippingAddress.line2 && <p>{order.shippingAddress.line2}</p>}
                    <p>
                      {order.shippingAddress.city}, {order.shippingAddress.state} — {order.shippingAddress.pincode}
                    </p>
                    {order.shippingAddress.phone && <p className="tabular-nums text-[#616161]">Phone: {order.shippingAddress.phone}</p>}
                  </div>
                ) : (
                  <p className="text-[12.5px] text-[#616161]">No shipping address stored.</p>
                )}
              </PolarisCard>

              <PolarisCard title="GSTIN / Tax Invoice">
                {order.gstin ? (
                  <div className="text-[12.5px]">
                    <p className="tabular-nums font-medium text-[#1A1A1A]">{order.gstin}</p>
                    {order.companyName && <p className="text-[#616161]">{order.companyName}</p>}
                  </div>
                ) : (
                  <p className="text-[12.5px] text-[#616161]">Standard B2C invoice</p>
                )}
              </PolarisCard>

              <PolarisCard title="Payment Summary">
                <div className="space-y-2 text-[12.5px]">
                  <div className="flex items-center justify-between">
                    <span className="text-[#616161]">Method</span>
                    <span className="font-medium text-[#1A1A1A]">{humanMethod(order.payment?.provider)}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-[#616161]">Status</span>
                    <StatusPill status={payLabel.toLowerCase()} label={payLabel} />
                  </div>
                  {order.payment?.referenceId && (
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[#616161]">Ref ID</span>
                      <span className="tabular-nums truncate text-[11px] text-[#303030]">{order.payment.referenceId}</span>
                    </div>
                  )}
                  <div className="flex items-center justify-between border-t border-[#EFEFEF] pt-2 font-semibold">
                    <span>{payLabel === 'Paid' ? 'Paid' : 'Balance Due'}</span>
                    <span className="tabular-nums">{formatInrFromPaise(order.totalPaise)}</span>
                  </div>
                  {canWrite && payLabel === 'Paid' && (
                    <button
                      type="button"
                      onClick={() => setConfirmAction('refund')}
                      className="mt-1 cursor-pointer text-[11.5px] font-medium text-[#8E1F2E] hover:underline print:hidden"
                    >
                      Mark as Refunded
                    </button>
                  )}
                </div>
              </PolarisCard>
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={confirmAction !== null}
        title={confirmAction === 'cancel' ? 'Cancel this order?' : 'Mark payment as refunded?'}
        description={
          confirmAction === 'cancel'
            ? 'This moves the order to Cancelled and records the action in the order timeline.'
            : 'Marks the payment status as Refunded in the database and logs an audit note.'
        }
        confirmLabel={confirmAction === 'cancel' ? 'Cancel Order' : 'Mark Refunded'}
        onCancel={() => setConfirmAction(null)}
        onConfirm={handleConfirmDestructive}
      />
    </AdminShell>
  );
}
