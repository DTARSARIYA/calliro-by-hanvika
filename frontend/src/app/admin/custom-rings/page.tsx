import { useEffect, useState } from 'react';
import { AdminShell } from '@/components/admin/AdminShell';
import { Badge } from '@/components/ui/Badge';
import { apiFetch } from '@/lib/api';
import { useAdminAuth } from '@/context/AdminAuthContext';

interface CustomRing {
  id: number;
  referenceCode: string;
  contactName: string | null;
  contactPhone: string | null;
  settingStyle: string;
  metalPurity: string;
  diamondShape: string;
  diamondCarat: number;
  ringSize: string;
  engravingText: string | null;
  status: string;
}

export default function AdminCustomRingsPage() {
  const { token } = useAdminAuth();
  const [rows, setRows] = useState<CustomRing[]>([]);

  useEffect(() => {
    if (!token) return;
    apiFetch<CustomRing[]>('/admin/custom-rings', {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((res) => setRows(res.data))
      .catch(() => setRows([]));
  }, [token]);

  return (
    <AdminShell title="Custom Ring Requests">
      <div className="overflow-x-auto rounded-sm border border-hairline bg-surface">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-hairline bg-ivory text-[10px] uppercase tracking-[0.12em] text-stone">
            <tr>
              <th className="px-4 py-3">Ref</th>
              <th className="px-4 py-3">Setting</th>
              <th className="px-4 py-3">Specs</th>
              <th className="px-4 py-3">Size / Engraving</th>
              <th className="px-4 py-3">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-hairline">
            {rows.length === 0 ? (
              <tr><td colSpan={5} className="px-4 py-6 text-center text-stone">No custom ring requests yet.</td></tr>
            ) : rows.map((r) => (
              <tr key={r.id} className="transition-colors hover:bg-ivory/55">
                <td className="px-4 py-3 font-sans tabular-nums">{r.referenceCode}</td>
                <td className="px-4 py-3">{r.settingStyle}</td>
                <td className="px-4 py-3">{r.metalPurity} • {r.diamondShape} • {r.diamondCarat} ct</td>
                <td className="px-4 py-3">Size {r.ringSize}{r.engravingText ? ` • "${r.engravingText}"` : ''}</td>
                <td className="px-4 py-3"><Badge tone="gold">{r.status}</Badge></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </AdminShell>
  );
}
