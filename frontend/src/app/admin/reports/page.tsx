import { useEffect, useMemo, useState } from 'react';
import Link from '@/compat/link';
import { Download, Printer, Search } from 'lucide-react';
import { AdminShell } from '@/components/admin/AdminShell';
import { DashboardSkeleton } from '@/components/ui/Skeletons';
import { PolarisButton, PolarisCard, StatusPill } from '@/components/admin/AdminPrimitives';
import { apiFetch } from '@/lib/api';
import { formatInrFromPaise } from '@/lib/format';
import { useAdminAuth } from '@/context/AdminAuthContext';

interface ReportOrderRow {
  orderNumber: string;
  status: string;
  paymentStatus: string;
  paymentProvider?: string;
  customerName?: string | null;
  taxableAmountPaise: number;
  cgstPaise: number;
  sgstPaise: number;
  igstPaise: number;
  totalPaise: number;
  gstin: string | null;
  createdAt: string;
}

interface SummaryData {
  generatedAt: string;
  currency: string;
  orders: ReportOrderRow[];
}

function humanPaymentLabel(status: string): string {
  const s = status.toLowerCase();
  if (s === 'captured' || s === 'paid') return 'Paid';
  if (s === 'pending' || s === 'created' || s === 'authorized') return 'Pending';
  if (s === 'failed') return 'Failed';
  if (s === 'refunded') return 'Refunded';
  return status.charAt(0).toUpperCase() + status.slice(1);
}

function humanOrderStatus(status: string): string {
  const s = status.toLowerCase().replace(/_/g, ' ');
  return s.replace(/\b\w/g, (c) => c.toUpperCase());
}

function humanMethodLabel(provider?: string): string {
  const p = (provider || '').toLowerCase();
  if (p === 'cod') return 'COD';
  if (p === 'test_online') return 'Test Online';
  if (p === 'razorpay') return 'Razorpay';
  return provider || '—';
}

function formatShortIstDate(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      timeZone: 'Asia/Kolkata',
    });
  } catch {
    return iso.slice(0, 10);
  }
}

function isWithinDateRange(iso: string, range: string): boolean {
  if (range === 'all') return true;
  const d = new Date(iso).getTime();
  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  if (range === 'today') return d >= startOfToday;
  if (range === '7d') return d >= Date.now() - 7 * 86400000;
  if (range === '30d') return d >= Date.now() - 30 * 86400000;
  if (range === 'month') {
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1).getTime();
    return d >= startOfMonth;
  }
  return true;
}

export default function AdminReportsPage() {
  const { token, admin } = useAdminAuth();
  const [data, setData] = useState<SummaryData | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [dateRange, setDateRange] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [paymentFilter, setPaymentFilter] = useState('all');
  const [search, setSearch] = useState('');

  const allowed = admin?.role === 'super_admin' || admin?.role === 'order_manager';

  useEffect(() => {
    if (!token || !allowed) return;
    apiFetch<SummaryData>('/admin/reports/sales/summary', {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((res) => setData(res.data))
      .catch((err) => setError(err instanceof Error ? err.message : 'Unable to load reports.'));
  }, [token, allowed]);

  const filteredOrders = useMemo(() => {
    if (!data) return [];
    const q = search.trim().toLowerCase();
    return data.orders.filter((o) => {
      if (!isWithinDateRange(o.createdAt, dateRange)) return false;
      if (statusFilter !== 'all' && o.status.toLowerCase() !== statusFilter) return false;
      const payLabel = humanPaymentLabel(o.paymentStatus).toLowerCase();
      if (paymentFilter !== 'all' && payLabel !== paymentFilter) return false;
      if (q) {
        const matchOrder = o.orderNumber.toLowerCase().includes(q);
        const matchCust = (o.customerName || 'guest').toLowerCase().includes(q);
        if (!matchOrder && !matchCust) return false;
      }
      return true;
    });
  }, [data, dateRange, statusFilter, paymentFilter, search]);

  const kpis = useMemo(() => {
    const out = {
      paid: { count: 0, totalPaise: 0, gstPaise: 0 },
      pending: { count: 0, totalPaise: 0 },
      failed: { count: 0, totalPaise: 0 },
      cancelled: { count: 0, totalPaise: 0 },
      sumTaxable: 0,
      sumGst: 0,
      sumTotal: 0,
    };
    for (const o of filteredOrders) {
      const gst = (o.cgstPaise || 0) + (o.sgstPaise || 0) + (o.igstPaise || 0);
      out.sumTaxable += o.taxableAmountPaise || 0;
      out.sumGst += gst;
      out.sumTotal += o.totalPaise || 0;

      const pay = humanPaymentLabel(o.paymentStatus);
      if (o.status === 'cancelled') {
        out.cancelled.count++;
        out.cancelled.totalPaise += o.totalPaise;
      } else if (pay === 'Paid') {
        out.paid.count++;
        out.paid.totalPaise += o.totalPaise;
        out.paid.gstPaise += gst;
      } else if (pay === 'Failed') {
        out.failed.count++;
        out.failed.totalPaise += o.totalPaise;
      } else {
        out.pending.count++;
        out.pending.totalPaise += o.totalPaise;
      }
    }
    return out;
  }, [filteredOrders]);

  function exportFilteredCsv() {
    const header = [
      'Order #',
      'Date (IST)',
      'Customer',
      'Payment Method',
      'Order Status',
      'Payment Status',
      'Taxable (INR)',
      'GST (INR)',
      'Total (INR)',
    ];
    const lines = filteredOrders.map((o) => {
      const gst = (o.cgstPaise || 0) + (o.sgstPaise || 0) + (o.igstPaise || 0);
      return [
        o.orderNumber,
        `"${formatShortIstDate(o.createdAt)}"`,
        `"${(o.customerName || 'Guest').replace(/"/g, '""')}"`,
        humanMethodLabel(o.paymentProvider),
        humanOrderStatus(o.status),
        humanPaymentLabel(o.paymentStatus),
        ((o.taxableAmountPaise || 0) / 100).toFixed(2),
        (gst / 100).toFixed(2),
        ((o.totalPaise || 0) / 100).toFixed(2),
      ].join(',');
    });
    const csv = [header.join(','), ...lines].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'calliro_india_sales_gst_report.csv';
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <AdminShell
      title="Sales, GST & Order Reports"
      actions={
        allowed &&
        data && (
          <div className="flex items-center gap-2 print:hidden">
            <PolarisButton size="sm" variant="secondary" onClick={exportFilteredCsv}>
              <Download className="h-3.5 w-3.5" /> Export CSV
            </PolarisButton>
            <PolarisButton size="sm" onClick={() => window.print()}>
              <Printer className="h-3.5 w-3.5" /> Print / Save PDF
            </PolarisButton>
          </div>
        )
      }
    >
      {!allowed ? (
        <PolarisCard>
          <p className="text-[13px] text-[#8E1F2E]">Restricted to super_admin and order_manager roles.</p>
        </PolarisCard>
      ) : error ? (
        <PolarisCard>
          <p className="text-[13px] text-[#8E1F2E]">{error}</p>
        </PolarisCard>
      ) : !data ? (
        <DashboardSkeleton />
      ) : (
        <div className="space-y-5">
          {/* Print Header */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="hidden print:block">
              <h1 className="font-sans text-[20px] font-semibold text-[#1A1A1A]">
                Calliro by Hanvika — Sales &amp; GST Report
              </h1>
            </div>
            <p className="font-sans text-[12px] text-[#616161]">
              Generated {new Date(data.generatedAt).toLocaleString('en-IN')} • Currency: INR (₹)
            </p>
          </div>

          {/* 4 Equal-Height Sans-Serif Tabular KPI Cards */}
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <PolarisCard className="flex flex-col justify-between">
              <p className="font-sans text-[11px] font-semibold uppercase tracking-[0.06em] text-[#616161]">
                Paid Orders
              </p>
              <p className="tabular-nums mt-2 font-sans text-[26px] font-semibold leading-none text-[#0C5132]">
                {formatInrFromPaise(kpis.paid.totalPaise)}
              </p>
              <p className="tabular-nums mt-2.5 font-sans text-[11.5px] text-[#616161]">
                {kpis.paid.count} {kpis.paid.count === 1 ? 'order' : 'orders'} • GST {formatInrFromPaise(kpis.paid.gstPaise)}
              </p>
            </PolarisCard>

            <PolarisCard className="flex flex-col justify-between">
              <p className="font-sans text-[11px] font-semibold uppercase tracking-[0.06em] text-[#616161]">
                Pending Payment
              </p>
              <p className="tabular-nums mt-2 font-sans text-[26px] font-semibold leading-none text-[#6E4900]">
                {formatInrFromPaise(kpis.pending.totalPaise)}
              </p>
              <p className="tabular-nums mt-2.5 font-sans text-[11.5px] text-[#616161]">
                {kpis.pending.count} {kpis.pending.count === 1 ? 'order' : 'orders'}
              </p>
            </PolarisCard>

            <PolarisCard className="flex flex-col justify-between">
              <p className="font-sans text-[11px] font-semibold uppercase tracking-[0.06em] text-[#616161]">
                Failed
              </p>
              <p className="tabular-nums mt-2 font-sans text-[26px] font-semibold leading-none text-[#8E1F2E]">
                {formatInrFromPaise(kpis.failed.totalPaise)}
              </p>
              <p className="tabular-nums mt-2.5 font-sans text-[11.5px] text-[#616161]">
                {kpis.failed.count} {kpis.failed.count === 1 ? 'order' : 'orders'}
              </p>
            </PolarisCard>

            <PolarisCard className="flex flex-col justify-between">
              <p className="font-sans text-[11px] font-semibold uppercase tracking-[0.06em] text-[#616161]">
                Cancelled
              </p>
              <p className="tabular-nums mt-2 font-sans text-[26px] font-semibold leading-none text-[#4A4A4A]">
                {formatInrFromPaise(kpis.cancelled.totalPaise)}
              </p>
              <p className="tabular-nums mt-2.5 font-sans text-[11.5px] text-[#616161]">
                {kpis.cancelled.count} {kpis.cancelled.count === 1 ? 'order' : 'orders'}
              </p>
            </PolarisCard>
          </div>

          {/* Orders / Revenue Table with Filter Toolbar */}
          <PolarisCard padding={false}>
            <div className="flex flex-col gap-2 border-b border-[#EFEFEF] px-3.5 py-3 print:hidden sm:flex-row sm:flex-wrap sm:items-center sm:px-4">
              <div className="relative min-w-0 flex-1 sm:min-w-[200px]">
                <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#8A8A8A]" />
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search order # or customer…"
                  className="w-full rounded-lg border border-[#D4D4D4] py-1.5 pl-8 pr-3 text-[12.5px] focus:border-[#1A1A1A] focus:outline-none"
                />
              </div>
              <div className="grid grid-cols-1 gap-2 sm:flex sm:flex-wrap sm:items-center">
              <select value={dateRange} onChange={(e) => setDateRange(e.target.value)} className="w-full rounded-lg border border-[#D4D4D4] bg-white px-2.5 py-1.5 text-[12.5px] sm:w-auto">
                <option value="all">All Time</option>
                <option value="today">Today</option>
                <option value="7d">Last 7 Days</option>
                <option value="30d">Last 30 Days</option>
                <option value="month">This Month</option>
              </select>
              <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="w-full rounded-lg border border-[#D4D4D4] bg-white px-2.5 py-1.5 text-[12.5px] sm:w-auto">
                <option value="all">All Statuses</option>
                <option value="confirmed">Confirmed</option>
                <option value="shipped">Shipped</option>
                <option value="delivered">Delivered</option>
                <option value="cancelled">Cancelled</option>
              </select>
              <select value={paymentFilter} onChange={(e) => setPaymentFilter(e.target.value)} className="w-full rounded-lg border border-[#D4D4D4] bg-white px-2.5 py-1.5 text-[12.5px] sm:w-auto">
                <option value="all">All Payments</option>
                <option value="paid">Paid</option>
                <option value="pending">Pending</option>
                <option value="failed">Failed</option>
                <option value="refunded">Refunded</option>
              </select>
              </div>
            </div>

            {/* Mobile Native-App Report Cards */}
            <div className="divide-y divide-[#EFEFEF] md:hidden">
              {filteredOrders.length === 0 ? (
                <div className="px-4 py-10 text-center text-[13px] text-[#616161]">
                  No order records match your current filters.
                </div>
              ) : (
                <>
                  {filteredOrders.map((o) => {
                    const gst = (o.cgstPaise || 0) + (o.sgstPaise || 0) + (o.igstPaise || 0);
                    const payLabel = humanPaymentLabel(o.paymentStatus);
                    return (
                      <div key={o.orderNumber} className="space-y-2 p-4">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <Link href="/admin/orders" className="tabular-nums text-[13.5px] font-semibold text-[#1A1A1A]">
                              {o.orderNumber}
                            </Link>
                            <p className="text-[12px] text-[#4A4A4A]">{o.customerName || 'Guest'}</p>
                            <p className="text-[11px] text-[#616161]">
                              {formatShortIstDate(o.createdAt)} · {humanMethodLabel(o.paymentProvider)}
                            </p>
                          </div>
                          <p className="tabular-nums shrink-0 text-[14px] font-semibold text-[#1A1A1A]">
                            {formatInrFromPaise(o.totalPaise)}
                          </p>
                        </div>
                        <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5 text-[11px] text-[#616161]">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <StatusPill status={o.status} label={humanOrderStatus(o.status)} />
                            <StatusPill status={payLabel.toLowerCase()} label={payLabel} />
                          </div>
                          <span className="tabular-nums">
                            Taxable {formatInrFromPaise(o.taxableAmountPaise)} · GST {formatInrFromPaise(gst)}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                  <div className="space-y-1 bg-[#FAFAFA] p-4 text-[12px]">
                    <p className="font-semibold uppercase tracking-[0.04em] text-[#4A4A4A]">
                      Totals ({filteredOrders.length} {filteredOrders.length === 1 ? 'order' : 'orders'})
                    </p>
                    <div className="flex justify-between text-[#616161]">
                      <span>Taxable</span>
                      <span className="tabular-nums font-medium text-[#1A1A1A]">{formatInrFromPaise(kpis.sumTaxable)}</span>
                    </div>
                    <div className="flex justify-between text-[#616161]">
                      <span>GST</span>
                      <span className="tabular-nums font-medium text-[#1A1A1A]">{formatInrFromPaise(kpis.sumGst)}</span>
                    </div>
                    <div className="flex justify-between border-t border-[#E3E3E3] pt-1 font-semibold text-[#1A1A1A]">
                      <span>Total (INR)</span>
                      <span className="tabular-nums">{formatInrFromPaise(kpis.sumTotal)}</span>
                    </div>
                  </div>
                </>
              )}
            </div>

            {/* Desktop Table */}
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full min-w-[820px] text-left text-[12.5px]">
                <thead className="border-b border-[#EFEFEF] bg-[#FAFAFA] text-[10.5px] font-semibold uppercase tracking-[0.05em] text-[#616161]">
                  <tr>
                    <th className="px-4 py-2.5">Order #</th>
                    <th className="px-3 py-2.5">Date</th>
                    <th className="px-3 py-2.5">Customer</th>
                    <th className="px-3 py-2.5">Method</th>
                    <th className="px-3 py-2.5">Status</th>
                    <th className="px-3 py-2.5">Payment</th>
                    <th className="px-3 py-2.5 text-right">Taxable</th>
                    <th className="px-3 py-2.5 text-right">GST</th>
                    <th className="px-4 py-2.5 text-right">Total (INR)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F1F1F1]">
                  {filteredOrders.length === 0 ? (
                    <tr>
                      <td colSpan={9} className="px-4 py-10 text-center text-[#616161]">
                        No order records match your current filters.
                      </td>
                    </tr>
                  ) : (
                    filteredOrders.map((o) => {
                      const gst = (o.cgstPaise || 0) + (o.sgstPaise || 0) + (o.igstPaise || 0);
                      const payLabel = humanPaymentLabel(o.paymentStatus);
                      return (
                        <tr
                          key={o.orderNumber}
                          className="transition-colors [@media(hover:hover)_and_(pointer:fine)]:hover:bg-[#FAFAFA]"
                        >
                          <td className="tabular-nums px-4 py-3 font-medium text-[#1A1A1A]">
                            <Link href="/admin/orders" className="hover:underline">
                              {o.orderNumber}
                            </Link>
                          </td>
                          <td className="px-3 py-3 text-[#616161]">{formatShortIstDate(o.createdAt)}</td>
                          <td className="px-3 py-3 text-[#303030]">{o.customerName || 'Guest'}</td>
                          <td className="px-3 py-3 text-[#4A4A4A]">{humanMethodLabel(o.paymentProvider)}</td>
                          <td className="px-3 py-3">
                            <StatusPill status={o.status} label={humanOrderStatus(o.status)} />
                          </td>
                          <td className="px-3 py-3">
                            <StatusPill status={payLabel.toLowerCase()} label={payLabel} />
                          </td>
                          <td className="tabular-nums px-3 py-3 text-right text-[#303030]">
                            {formatInrFromPaise(o.taxableAmountPaise)}
                          </td>
                          <td className="tabular-nums px-3 py-3 text-right text-[#303030]">
                            {formatInrFromPaise(gst)}
                          </td>
                          <td className="tabular-nums px-4 py-3 text-right font-semibold text-[#1A1A1A]">
                            {formatInrFromPaise(o.totalPaise)}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
                {filteredOrders.length > 0 && (
                  <tfoot className="border-t-2 border-[#E3E3E3] bg-[#FAFAFA] font-semibold text-[#1A1A1A]">
                    <tr>
                      <td colSpan={6} className="px-4 py-3 text-[12px] uppercase tracking-[0.04em] text-[#4A4A4A]">
                        Totals ({filteredOrders.length} {filteredOrders.length === 1 ? 'order' : 'orders'})
                      </td>
                      <td className="tabular-nums px-3 py-3 text-right">{formatInrFromPaise(kpis.sumTaxable)}</td>
                      <td className="tabular-nums px-3 py-3 text-right">{formatInrFromPaise(kpis.sumGst)}</td>
                      <td className="tabular-nums px-4 py-3 text-right">{formatInrFromPaise(kpis.sumTotal)}</td>
                    </tr>
                  </tfoot>
                )}
              </table>
            </div>
          </PolarisCard>
        </div>
      )}
    </AdminShell>
  );
}
