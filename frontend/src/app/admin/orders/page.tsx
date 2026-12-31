import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Link from '@/compat/link';
import { BarChart3, Download, Gem, Search } from 'lucide-react';
import { AdminShell } from '@/components/admin/AdminShell';
import { Skeleton } from '@/components/ui/Skeleton';
import { PolarisButton, PolarisCard, StatusPill } from '@/components/admin/AdminPrimitives';
import { apiFetch } from '@/lib/api';
import { formatInrFromPaise } from '@/lib/format';
import { useAdminAuth } from '@/context/AdminAuthContext';

interface AdminOrderRow {
  id: number;
  orderNumber: string;
  status: string;
  totalPaise: number;
  createdAt: string;
  customerName: string | null;
  customerEmail: string | null;
  customerPhone: string | null;
  paymentStatus: string | null;
  paymentProvider?: string | null;
  awbTrackingId: string | null;
  courierPartner: string | null;
  itemCount?: number;
  firstItemImage?: string | null;
}

const STATUS_TABS = [
  { key: 'all', label: 'All' },
  { key: 'confirmed', label: 'Confirmed' },
  { key: 'crafting', label: 'Crafting' },
  { key: 'certified', label: 'Certified' },
  { key: 'shipped', label: 'Shipped' },
  { key: 'delivered', label: 'Delivered' },
  { key: 'cancelled', label: 'Cancelled' },
];

function humanPayment(status: string | null): string {
  const s = (status || 'pending').toLowerCase();
  if (s === 'captured' || s === 'paid') return 'Paid';
  if (s === 'failed') return 'Failed';
  if (s === 'refunded') return 'Refunded';
  return 'Pending';
}

function humanMethod(provider?: string | null): string {
  const p = (provider || '').toLowerCase();
  if (p === 'cod') return 'COD';
  if (p === 'test_online') return 'Test Online';
  if (p === 'razorpay') return 'Razorpay';
  return '—';
}

function humanStage(status: string): string {
  return status.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
}

function formatIst(iso: string): string {
  try {
    return new Date(iso).toLocaleString('en-IN', {
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
      timeZone: 'Asia/Kolkata',
    });
  } catch {
    return iso.slice(0, 16);
  }
}

export default function AdminOrdersPage() {
  const navigate = useNavigate();
  const { token, admin } = useAdminAuth();
  const [orders, setOrders] = useState<AdminOrderRow[]>([]);
  const [statusTab, setStatusTab] = useState('all');
  const [paymentFilter, setPaymentFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [loading, setLoading] = useState(true);

  const canWrite = admin?.role === 'super_admin' || admin?.role === 'order_manager';

  const load = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    try {
      const res = await apiFetch<AdminOrderRow[]>('/admin/orders', {
        headers: { Authorization: `Bearer ${token}` },
      });
      setOrders(res.data);
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    load();
  }, [load]);

  const counts = useMemo(() => {
    const map: Record<string, number> = { all: orders.length };
    for (const o of orders) {
      map[o.status] = (map[o.status] || 0) + 1;
    }
    return map;
  }, [orders]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return orders.filter((o) => {
      if (statusTab !== 'all' && o.status !== statusTab) return false;
      const pay = humanPayment(o.paymentStatus).toLowerCase();
      if (paymentFilter !== 'all' && pay !== paymentFilter) return false;
      if (q) {
        const hay = [
          o.orderNumber,
          o.customerName || '',
          o.customerEmail || '',
          o.customerPhone || '',
          o.awbTrackingId || '',
        ]
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [orders, statusTab, paymentFilter, search]);

  function exportCsv(rows: AdminOrderRow[]) {
    const header = ['Order #', 'Date (IST)', 'Customer', 'Email', 'Phone', 'Method', 'Payment', 'Stage', 'Tracking ID', 'Total (INR)'];
    const lines = rows.map((o) =>
      [
        o.orderNumber,
        `"${formatIst(o.createdAt)}"`,
        `"${(o.customerName || 'Guest').replace(/"/g, '""')}"`,
        o.customerEmail || '',
        o.customerPhone || '',
        humanMethod(o.paymentProvider),
        humanPayment(o.paymentStatus),
        humanStage(o.status),
        o.awbTrackingId || '',
        (o.totalPaise / 100).toFixed(2),
      ].join(',')
    );
    const blob = new Blob([[header.join(','), ...lines].join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'calliro-orders.csv';
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <AdminShell
      title="Orders"
      actions={
        <div className="flex items-center gap-2">
          <Link href="/admin/reports">
            <PolarisButton size="sm" variant="secondary">
              <BarChart3 className="h-3.5 w-3.5" /> GST Reports
            </PolarisButton>
          </Link>
          {canWrite && (
            <PolarisButton size="sm" variant="secondary" onClick={() => exportCsv(selectedIds.length ? filtered.filter((o) => selectedIds.includes(o.id)) : filtered)}>
              <Download className="h-3.5 w-3.5" /> Export CSV
            </PolarisButton>
          )}
        </div>
      }
    >
      <PolarisCard padding={false}>
        {/* Status Tabs */}
        <div className="no-scrollbar flex items-center gap-1 overflow-x-auto border-b border-[#EFEFEF] px-4 py-2.5">
          {STATUS_TABS.map((t) => {
            const active = statusTab === t.key;
            return (
              <button
                key={t.key}
                type="button"
                onClick={() => setStatusTab(t.key)}
                className={`cursor-pointer whitespace-nowrap rounded-lg px-3 py-1.5 text-[12px] font-medium transition-colors ${
                  active ? 'bg-[#EBEBEB] text-[#1A1A1A]' : 'text-[#616161] hover:bg-[#F6F6F7] hover:text-[#1A1A1A]'
                }`}
              >
                {t.label}{' '}
                <span className="tabular-nums ml-1 text-[11px] text-[#8A8A8A]">{counts[t.key] || 0}</span>
              </button>
            );
          })}
        </div>

        {/* Search & Payment Filter */}
        <div className="flex flex-col gap-2 border-b border-[#EFEFEF] px-3.5 py-3 sm:flex-row sm:flex-wrap sm:items-center sm:px-4">
          <div className="relative min-w-0 flex-1 sm:min-w-[220px]">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#8A8A8A]" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search order #, customer, phone, or tracking ID…"
              className="w-full rounded-lg border border-[#D4D4D4] py-1.5 pl-8 pr-3 text-[12.5px] focus:border-[#1A1A1A] focus:outline-none"
            />
          </div>
          <select
            value={paymentFilter}
            onChange={(e) => setPaymentFilter(e.target.value)}
            className="w-full rounded-lg border border-[#D4D4D4] bg-white px-2.5 py-1.5 text-[12.5px] sm:w-auto"
          >
            <option value="all">All Payments</option>
            <option value="paid">Paid</option>
            <option value="pending">Pending</option>
            <option value="failed">Failed</option>
            <option value="refunded">Refunded</option>
          </select>
          {selectedIds.length > 0 && (
            <PolarisButton size="sm" variant="secondary" onClick={() => exportCsv(filtered.filter((o) => selectedIds.includes(o.id)))}>
              Export {selectedIds.length} Selected
            </PolarisButton>
          )}
        </div>

        {/* Mobile Native-App Order Cards */}
        <div className="divide-y divide-[#EFEFEF] md:hidden">
          {loading ? (
            Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="space-y-2.5 p-4">
                <Skeleton className="h-4 w-1/2" />
                <Skeleton className="h-3.5 w-3/4" />
                <Skeleton className="h-6 w-full" />
              </div>
            ))
          ) : filtered.length === 0 ? (
            <div className="px-4 py-10 text-center text-[13px] text-[#616161]">
              No orders match your current filters.
            </div>
          ) : (
            filtered.map((o) => {
              const payLabel = humanPayment(o.paymentStatus);
              return (
                <div
                  key={o.id}
                  onClick={() => navigate(`/admin/orders/${o.id}`)}
                  className="cursor-pointer space-y-2.5 p-4 transition-colors active:bg-[#F6F6F7]"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-3">
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-[#E3E3E3] bg-[#F7F5F2]">
                        {o.firstItemImage ? (
                          <img src={o.firstItemImage} alt="" className="h-full w-full object-cover" />
                        ) : (
                          <Gem className="h-4 w-4 text-[#8A8A8A]" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <p className="tabular-nums truncate text-[13.5px] font-semibold text-[#1A1A1A]">
                          {o.orderNumber}
                        </p>
                        <p className="truncate text-[12px] text-[#4A4A4A]">{o.customerName || 'Guest'}</p>
                        <p className="text-[11px] text-[#616161]">{formatIst(o.createdAt)}</p>
                      </div>
                    </div>
                    <div className="shrink-0 text-right">
                      <p className="tabular-nums text-[14px] font-semibold text-[#1A1A1A]">
                        {formatInrFromPaise(o.totalPaise)}
                      </p>
                      <p className="tabular-nums text-[11px] text-[#616161]">
                        {o.itemCount ?? 0} {o.itemCount === 1 ? 'item' : 'items'}
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <StatusPill status={payLabel.toLowerCase()} label={payLabel} />
                      <StatusPill status={o.status} label={humanStage(o.status)} />
                    </div>
                    <span className="text-[12px] font-medium text-[#003049]">Open →</span>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Desktop Table */}
        <div className="hidden overflow-x-auto md:block">
          <table className="w-full min-w-[920px] text-left text-[12.5px]">
            <thead className="border-b border-[#EFEFEF] bg-[#FAFAFA] text-[10.5px] font-semibold uppercase tracking-[0.04em] text-[#616161]">
              <tr>
                <th className="w-9 px-4 py-2.5">
                  <input
                    type="checkbox"
                    checked={filtered.length > 0 && selectedIds.length === filtered.length}
                    onChange={() =>
                      setSelectedIds(selectedIds.length === filtered.length ? [] : filtered.map((o) => o.id))
                    }
                    aria-label="Select all orders"
                  />
                </th>
                <th className="px-3 py-2.5">Order #</th>
                <th className="px-3 py-2.5">Date</th>
                <th className="px-3 py-2.5">Customer</th>
                <th className="px-3 py-2.5">Items</th>
                <th className="px-3 py-2.5">Method</th>
                <th className="px-3 py-2.5">Payment</th>
                <th className="px-3 py-2.5">Stage</th>
                <th className="px-3 py-2.5">Tracking</th>
                <th className="px-3 py-2.5 text-right">Total (INR)</th>
                <th className="px-4 py-2.5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F1F1F1]">
              {loading ? (
                Array.from({ length: 6 }).map((_, r) => (
                  <tr key={r}>
                    {Array.from({ length: 11 }).map((__, c) => (
                      <td key={c} className="px-3 py-3">
                        <Skeleton className="h-3.5 w-full" />
                      </td>
                    ))}
                  </tr>
                ))
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={11} className="px-4 py-10 text-center text-[#616161]">
                    No orders match your current filters.
                  </td>
                </tr>
              ) : (
                filtered.map((o) => {
                  const payLabel = humanPayment(o.paymentStatus);
                  return (
                    <tr
                      key={o.id}
                      onClick={() => navigate(`/admin/orders/${o.id}`)}
                      className="cursor-pointer transition-colors [@media(hover:hover)_and_(pointer:fine)]:hover:bg-[#FAFAFA]"
                    >
                      <td className="px-4 py-3" onClick={(e) => e.stopPropagation()}>
                        <input
                          type="checkbox"
                          checked={selectedIds.includes(o.id)}
                          onChange={() =>
                            setSelectedIds((prev) =>
                              prev.includes(o.id) ? prev.filter((x) => x !== o.id) : [...prev, o.id]
                            )
                          }
                        />
                      </td>
                      <td className="tabular-nums px-3 py-3 font-semibold text-[#1A1A1A]">
                        {o.orderNumber}
                      </td>
                      <td className="whitespace-nowrap px-3 py-3 text-[#616161]">{formatIst(o.createdAt)}</td>
                      <td className="px-3 py-3">
                        <p className="font-medium text-[#1A1A1A]">{o.customerName || 'Guest'}</p>
                        <p className="text-[11px] text-[#616161]">{o.customerEmail || o.customerPhone || '—'}</p>
                      </td>
                      <td className="px-3 py-3">
                        <div className="flex items-center gap-2">
                          <div className="flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded border border-[#E3E3E3] bg-[#F7F5F2]">
                            {o.firstItemImage ? (
                              <img src={o.firstItemImage} alt="" className="h-full w-full object-cover" />
                            ) : (
                              <Gem className="h-3.5 w-3.5 text-[#8A8A8A]" />
                            )}
                          </div>
                          <span className="tabular-nums text-[12px] text-[#4A4A4A]">
                            {o.itemCount ?? 0} {o.itemCount === 1 ? 'item' : 'items'}
                          </span>
                        </div>
                      </td>
                      <td className="px-3 py-3 text-[#4A4A4A]">{humanMethod(o.paymentProvider)}</td>
                      <td className="px-3 py-3">
                        <StatusPill status={payLabel.toLowerCase()} label={payLabel} />
                      </td>
                      <td className="px-3 py-3">
                        <StatusPill status={o.status} label={humanStage(o.status)} />
                      </td>
                      <td className="px-3 py-3">
                        {o.awbTrackingId ? (
                          <div>
                            <p className="tabular-nums text-[11.5px] font-medium text-[#1A1A1A]">{o.awbTrackingId}</p>
                            {o.courierPartner && <p className="text-[10.5px] text-[#616161]">{o.courierPartner}</p>}
                          </div>
                        ) : (
                          <span className="text-[11.5px] text-[#8A8A8A]">Unfulfilled</span>
                        )}
                      </td>
                      <td className="tabular-nums px-3 py-3 text-right font-semibold text-[#1A1A1A]">
                        {formatInrFromPaise(o.totalPaise)}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <Link
                          href={`/admin/orders/${o.id}`}
                          onClick={(e) => e.stopPropagation()}
                          className="font-medium text-[#1A1A1A] hover:underline"
                        >
                          Open →
                        </Link>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </PolarisCard>
    </AdminShell>
  );
}
