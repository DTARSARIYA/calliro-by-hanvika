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
      {/* Mobile Native-App Custom Ring Cards */}
      <div className="space-y-2.5 md:hidden">
        {rows.length === 0 ? (
          <div className="rounded-xl border border-hairline bg-surface px-4 py-8 text-center text-xs text-stone">
            No custom ring requests yet.
          </div>
        ) : (
          rows.map((r) => (
            <div key={r.id} className="space-y-1.5 rounded-xl border border-hairline bg-surface p-4">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="tabular-nums text-[13.5px] font-semibold text-ink">{r.referenceCode}</p>
                  <p className="mt-0.5 text-[12px] text-ink">{r.settingStyle}</p>
                </div>
                <Badge tone="gold">{r.status}</Badge>
              </div>
              <p className="text-[12px] text-stone">
                {r.metalPurity} • {r.diamondShape} • {r.diamondCarat} ct
              </p>
              <p className="text-[11.5px] text-stone">
                Size {r.ringSize}{r.engravingText ? ` • "${r.engravingText}"` : ''}
              </p>
            </div>
          ))
        )}
      </div>

      {/* Desktop Table */}
      <div className="hidden overflow-x-auto rounded-sm border border-hairline bg-surface md:block">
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
