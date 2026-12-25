import { useEffect, useState } from 'react';
import { Download, Printer } from 'lucide-react';
import { AdminShell } from '@/components/admin/AdminShell';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { apiFetch } from '@/lib/api';
import { formatInrFromPaise } from '@/lib/format';
import { useAdminAuth } from '@/context/AdminAuthContext';

interface SummaryData {
  generatedAt: string;
  currency: string;
  buckets: {
    paid: { count: number; totalPaise: number; taxablePaise: number; gstPaise: number };
    pending: { count: number; totalPaise: number };
    failed: { count: number; totalPaise: number };
    cancelled: { count: number; totalPaise: number };
  };
  orders: Array<{
    orderNumber: string;
    status: string;
    paymentStatus: string;
    taxableAmountPaise: number;
    cgstPaise: number;
    sgstPaise: number;
    igstPaise: number;
    totalPaise: number;
    gstin: string | null;
    createdAt: string;
  }>;
}

export default function AdminReportsPage() {
  const { token, admin } = useAdminAuth();
  const [data, setData] = useState<SummaryData | null>(null);
  const [error, setError] = useState<string | null>(null);

  const allowed = admin?.role === 'super_admin' || admin?.role === 'order_manager';

  useEffect(() => {
    if (!token || !allowed) return;
    apiFetch<SummaryData>('/admin/reports/sales/summary', {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((res) => setData(res.data))
      .catch((err) => setError(err instanceof Error ? err.message : 'Unable to load reports.'));
  }, [token, allowed]);

  async function downloadCsv() {
    if (!token) return;
    const base = import.meta.env.VITE_API_URL || 'http://localhost:5000/api/v1';
    const res = await fetch(`${base}/admin/reports/sales.csv`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!res.ok) return;
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'calliro_india_sales_gst_report.csv';
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <AdminShell title="Sales, GST & Order Reports">
      {!allowed ? (
        <p className="text-sm text-crimson">Restricted to super_admin and order_manager roles.</p>
      ) : error ? (
        <p className="text-sm text-crimson">{error}</p>
      ) : !data ? (
        <p className="text-sm text-stone">Loading live report data…</p>
      ) : (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
            <p className="text-xs text-stone">
              Generated {new Date(data.generatedAt).toLocaleString('en-IN')} • INR (₹)
            </p>
            <div className="flex gap-2">
              <Button variant="outline" onClick={downloadCsv} className="gap-2 py-2">
                <Download className="h-3.5 w-3.5" /> Export CSV
              </Button>
              <Button onClick={() => window.print()} className="gap-2 py-2">
                <Printer className="h-3.5 w-3.5" /> Print / Save PDF
              </Button>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <div className="rounded-sm border border-hairline bg-surface p-4">
              <p className="text-[10px] uppercase tracking-[0.12em] text-stone">Paid Orders</p>
              <p className="mt-1 font-display text-2xl text-sage">
                {data.buckets.paid.count} • {formatInrFromPaise(data.buckets.paid.totalPaise)}
              </p>
              <p className="mt-1 text-[10px] text-stone">
                GST Collected: {formatInrFromPaise(data.buckets.paid.gstPaise)}
              </p>
            </div>
            <div className="rounded-sm border border-hairline bg-surface p-4">
              <p className="text-[10px] uppercase tracking-[0.12em] text-stone">Pending Payment</p>
              <p className="mt-1 font-display text-2xl text-amber">
                {data.buckets.pending.count} • {formatInrFromPaise(data.buckets.pending.totalPaise)}
              </p>
            </div>
            <div className="rounded-sm border border-hairline bg-surface p-4">
              <p className="text-[10px] uppercase tracking-[0.12em] text-stone">Failed</p>
              <p className="mt-1 font-display text-2xl text-crimson">
                {data.buckets.failed.count} • {formatInrFromPaise(data.buckets.failed.totalPaise)}
              </p>
            </div>
            <div className="rounded-sm border border-hairline bg-surface p-4">
              <p className="text-[10px] uppercase tracking-[0.12em] text-stone">Cancelled</p>
              <p className="mt-1 font-display text-2xl text-stone">
                {data.buckets.cancelled.count} • {formatInrFromPaise(data.buckets.cancelled.totalPaise)}
              </p>
            </div>
          </div>

          <div className="overflow-x-auto rounded-sm border border-hairline bg-surface">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-hairline bg-ivory text-[10px] uppercase tracking-[0.12em] text-stone">
                <tr>
                  <th className="px-4 py-3">Order #</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Payment</th>
                  <th className="px-4 py-3">Taxable</th>
                  <th className="px-4 py-3">GST</th>
                  <th className="px-4 py-3">Total (INR)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-hairline">
                {data.orders.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-8 text-center text-stone">
                      No order records found for this report period.
                    </td>
                  </tr>
                ) : (
                  data.orders.map((o) => (
                    <tr key={o.orderNumber} className="transition-colors hover:bg-ivory/55">
                      <td className="px-4 py-3 font-medium text-ink">{o.orderNumber}</td>
                      <td className="px-4 py-3"><Badge tone="gold">{o.status}</Badge></td>
                      <td className="px-4 py-3">{o.paymentStatus}</td>
                      <td className="px-4 py-3 tabular-nums">{formatInrFromPaise(o.taxableAmountPaise)}</td>
                      <td className="px-4 py-3 tabular-nums">
                        {formatInrFromPaise(o.cgstPaise + o.sgstPaise + o.igstPaise)}
                      </td>
                      <td className="px-4 py-3 tabular-nums font-medium">
                        {formatInrFromPaise(o.totalPaise)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </AdminShell>
  );
}
