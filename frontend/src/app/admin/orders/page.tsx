import { useCallback, useEffect, useState } from 'react';
import { Download } from 'lucide-react';
import { AdminShell } from '@/components/admin/AdminShell';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { apiFetch } from '@/lib/api';
import { formatInrFromPaise } from '@/lib/format';
import { useAdminAuth } from '@/context/AdminAuthContext';

interface AdminOrder {
  id: number;
  orderNumber: string;
  status: string;
  totalPaise: number;
  paymentStatus: string | null;
  customerEmail: string | null;
  customerPhone: string | null;
  awbTrackingId: string | null;
  courierPartner: string | null;
}

export default function AdminOrdersPage() {
  const { token, admin } = useAdminAuth();
  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [selectedOrderId, setSelectedOrderId] = useState<number | null>(null);
  const [nextStatus, setNextStatus] = useState('crafting');
  const [certRef, setCertRef] = useState('');
  const [courier, setCourier] = useState('');
  const [awb, setAwb] = useState('');
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  const canWrite = admin?.role === 'super_admin' || admin?.role === 'order_manager';

  const load = useCallback(async () => {
    if (!token) return;
    const res = await apiFetch<AdminOrder[]>('/admin/orders', {
      headers: { Authorization: `Bearer ${token}` },
    });
    setOrders(res.data);
  }, [token]);

  useEffect(() => {
    load();
  }, [load]);

  async function updateStatus(e: React.FormEvent) {
    e.preventDefault();
    if (!token || !selectedOrderId) return;
    setMsg(null);
    setErr(null);
    try {
      await apiFetch(`/admin/orders/${selectedOrderId}/status`, {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          status: nextStatus,
          certificateReference: certRef.trim() || undefined,
        }),
      });
      setCertRef('');
      setMsg('Order status updated.');
      await load();
    } catch (e2) {
      setErr(e2 instanceof Error ? e2.message : 'Unable to update order status.');
    }
  }

  async function updateShipment(e: React.FormEvent) {
    e.preventDefault();
    if (!token || !selectedOrderId) return;
    setMsg(null);
    setErr(null);
    try {
      await apiFetch(`/admin/orders/${selectedOrderId}/shipment`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body: JSON.stringify({ courierPartner: courier, awbTrackingId: awb }),
      });
      setCourier('');
      setAwb('');
      setMsg('Tracking ID attached.');
      await load();
    } catch (e2) {
      setErr(e2 instanceof Error ? e2.message : 'Unable to save tracking ID.');
    }
  }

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
    <AdminShell title="Orders, Tracking & GST Reports">
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs text-stone">
            Certified stage updates require a verified certificate reference on the backend.
          </p>
          {canWrite && (
            <Button variant="outline" onClick={downloadCsv} className="gap-2 py-2">
              <Download className="h-3.5 w-3.5" /> Export Sales/GST CSV
            </Button>
          )}
        </div>

        {msg && <p className="rounded-sm border border-sage/40 bg-[#EDF5F0] px-3 py-2 text-xs text-sage">{msg}</p>}
        {err && <p className="rounded-sm border border-crimson/40 bg-[#FAEEEE] px-3 py-2 text-xs text-crimson">{err}</p>}

        <div className="overflow-x-auto rounded-sm border border-hairline bg-surface">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-hairline bg-ivory text-[10px] uppercase tracking-[0.12em] text-stone">
              <tr>
                <th className="px-4 py-3">Order #</th>
                <th className="px-4 py-3">Customer</th>
                <th className="px-4 py-3">Total (INR)</th>
                <th className="px-4 py-3">Payment</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Tracking ID</th>
                {canWrite && <th className="px-4 py-3">Manage</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-hairline">
              {orders.length === 0 ? (
                <tr><td colSpan={7} className="px-4 py-6 text-center text-stone">No orders yet.</td></tr>
              ) : orders.map((o) => (
                <tr key={o.id} className="transition-colors hover:bg-ivory/55">
                  <td className="px-4 py-3 font-medium text-ink">{o.orderNumber}</td>
                  <td className="px-4 py-3 text-stone">{o.customerEmail || o.customerPhone || '—'}</td>
                  <td className="px-4 py-3 tabular-nums">{formatInrFromPaise(o.totalPaise)}</td>
                  <td className="px-4 py-3"><Badge tone={o.paymentStatus === 'captured' ? 'sage' : 'amber'}>{o.paymentStatus || 'none'}</Badge></td>
                  <td className="px-4 py-3"><Badge tone="gold">{o.status}</Badge></td>
                  <td className="px-4 py-3 text-stone">{o.awbTrackingId || '—'}</td>
                  {canWrite && (
                    <td className="px-4 py-3">
                      <button type="button" onClick={() => setSelectedOrderId(o.id)} className="text-champagne-dark hover:underline">
                        Select
                      </button>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {canWrite && selectedOrderId && (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <form onSubmit={updateStatus} className="space-y-3 rounded-sm border border-hairline bg-surface p-5">
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-ink">
                Update Order #{selectedOrderId} Stage
              </p>
              <select value={nextStatus} onChange={(e) => setNextStatus(e.target.value)} className="w-full rounded-sm border border-hairline bg-ivory px-3 py-2 text-xs">
                <option value="confirmed">confirmed</option>
                <option value="crafting">crafting</option>
                <option value="certified">certified</option>
                <option value="shipped">shipped</option>
                <option value="delivered">delivered</option>
                <option value="cancelled">cancelled</option>
              </select>
              {nextStatus === 'certified' && (
                <input required value={certRef} onChange={(e) => setCertRef(e.target.value)} placeholder="Verified Certificate Reference" className="w-full rounded-sm border border-hairline bg-ivory px-3 py-2 text-xs" />
              )}
              <Button type="submit" className="py-2">Save Status</Button>
            </form>

            <form onSubmit={updateShipment} className="space-y-3 rounded-sm border border-hairline bg-surface p-5">
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-ink">
                Attach Shipment Tracking ID
              </p>
              <input required value={courier} onChange={(e) => setCourier(e.target.value)} placeholder="Courier partner" className="w-full rounded-sm border border-hairline bg-ivory px-3 py-2 text-xs" />
              <input required value={awb} onChange={(e) => setAwb(e.target.value)} placeholder="AWB Tracking ID" className="w-full rounded-sm border border-hairline bg-ivory px-3 py-2 text-xs" />
              <Button type="submit" className="py-2">Save Tracking</Button>
            </form>
          </div>
        )}
      </div>
    </AdminShell>
  );
}
