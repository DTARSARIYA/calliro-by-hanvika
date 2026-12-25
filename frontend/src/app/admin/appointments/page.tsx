import { useCallback, useEffect, useState } from 'react';
import { AdminShell } from '@/components/admin/AdminShell';
import { Badge } from '@/components/ui/Badge';
import { apiFetch } from '@/lib/api';
import { useAdminAuth } from '@/context/AdminAuthContext';

interface Appointment {
  id: number;
  referenceCode: string;
  appointmentType: string;
  fullName: string;
  phone: string;
  preferredDate: string;
  preferredSlot: string;
  status: string;
}

export default function AdminAppointmentsPage() {
  const { token } = useAdminAuth();
  const [rows, setRows] = useState<Appointment[]>([]);

  const load = useCallback(async () => {
    if (!token) return;
    const res = await apiFetch<Appointment[]>('/admin/appointments', {
      headers: { Authorization: `Bearer ${token}` },
    });
    setRows(res.data);
  }, [token]);

  useEffect(() => {
    load();
  }, [load]);

  async function updateStatus(id: number, status: string) {
    if (!token) return;
    await apiFetch(`/admin/appointments/${id}`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify({ status }),
    });
    await load();
  }

  return (
    <AdminShell title="Video & Store Appointments">
      <div className="overflow-x-auto rounded-sm border border-hairline bg-surface">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-hairline bg-ivory text-[10px] uppercase tracking-[0.12em] text-stone">
            <tr>
              <th className="px-4 py-3">Ref</th>
              <th className="px-4 py-3">Type</th>
              <th className="px-4 py-3">Client</th>
              <th className="px-4 py-3">Date / Slot</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-hairline">
            {rows.length === 0 ? (
              <tr><td colSpan={6} className="px-4 py-6 text-center text-stone">No appointments booked yet.</td></tr>
            ) : rows.map((r) => (
              <tr key={r.id} className="transition-colors hover:bg-ivory/55">
                <td className="px-4 py-3 font-sans tabular-nums">{r.referenceCode}</td>
                <td className="px-4 py-3 uppercase text-stone">{r.appointmentType.replace('_', ' ')}</td>
                <td className="px-4 py-3">{r.fullName} ({r.phone})</td>
                <td className="px-4 py-3">{r.preferredDate} • {r.preferredSlot}</td>
                <td className="px-4 py-3"><Badge tone="gold">{r.status}</Badge></td>
                <td className="px-4 py-3">
                  <select
                    value={r.status}
                    onChange={(e) => updateStatus(r.id, e.target.value)}
                    className="rounded-sm border border-hairline bg-ivory px-2 py-1 text-xs"
                  >
                    <option value="requested">requested</option>
                    <option value="confirmed">confirmed</option>
                    <option value="completed">completed</option>
                    <option value="cancelled">cancelled</option>
                  </select>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </AdminShell>
  );
}
