import { useCallback, useEffect, useState } from 'react';
import { AdminShell } from '@/components/admin/AdminShell';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { apiFetch } from '@/lib/api';
import { useAdminAuth } from '@/context/AdminAuthContext';

interface DiamondRow {
  id: number;
  sku: string;
  shape: string;
  carat: number;
  color: string | null;
  clarity: string | null;
  growthMethod: string | null;
  certLab: string | null;
  certNumber: string | null;
  status: string;
}

export default function AdminDiamondsPage() {
  const { token, admin } = useAdminAuth();
  const [rows, setRows] = useState<DiamondRow[]>([]);
  const [sku, setSku] = useState('');
  const [shape, setShape] = useState('Round');
  const [carat, setCarat] = useState('1.00');
  const [msg, setMsg] = useState<string | null>(null);

  const canWrite = admin?.role === 'super_admin' || admin?.role === 'catalog_manager';

  const load = useCallback(async () => {
    if (!token) return;
    const res = await apiFetch<DiamondRow[]>('/admin/diamonds', {
      headers: { Authorization: `Bearer ${token}` },
    });
    setRows(res.data);
  }, [token]);

  useEffect(() => {
    load();
  }, [load]);

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    if (!token) return;
    setMsg(null);
    try {
      await apiFetch('/admin/diamonds', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body: JSON.stringify({ sku, shape, carat: Number(carat), status: 'available' }),
      });
      setSku('');
      setMsg('Diamond record added.');
      await load();
    } catch (err) {
      setMsg(err instanceof Error ? err.message : 'Unable to add diamond.');
    }
  }

  return (
    <AdminShell title="Diamond Inventory">
      <div className="space-y-6">
        {canWrite && (
          <form onSubmit={handleAdd} className="grid grid-cols-1 gap-3 rounded-sm border border-hairline bg-surface p-5 md:grid-cols-4">
            <input required value={sku} onChange={(e) => setSku(e.target.value)} placeholder="Diamond SKU" className="rounded-sm border border-hairline bg-ivory px-3 py-2 text-xs" />
            <input required value={shape} onChange={(e) => setShape(e.target.value)} placeholder="Shape" className="rounded-sm border border-hairline bg-ivory px-3 py-2 text-xs" />
            <input required type="number" step="0.01" value={carat} onChange={(e) => setCarat(e.target.value)} placeholder="Carat" className="rounded-sm border border-hairline bg-ivory px-3 py-2 text-xs" />
            <Button type="submit" className="py-2">Add Diamond</Button>
          </form>
        )}
        {msg && <p className="text-xs text-stone">{msg}</p>}

        {/* Mobile Native-App Diamond Cards */}
        <div className="space-y-2.5 md:hidden">
          {rows.length === 0 ? (
            <div className="rounded-xl border border-hairline bg-surface px-4 py-8 text-center text-xs text-stone">
              No diamonds recorded yet.
            </div>
          ) : (
            rows.map((d) => (
              <div key={d.id} className="space-y-1.5 rounded-xl border border-hairline bg-surface p-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="tabular-nums text-[13.5px] font-semibold text-ink">{d.sku}</p>
                    <p className="mt-0.5 text-[12px] text-stone">
                      {d.shape} · <span className="tabular-nums">{d.carat} ct</span>
                    </p>
                  </div>
                  <Badge tone="neutral">{d.status}</Badge>
                </div>
                <p className="text-[11.5px] text-stone">
                  {d.certLab ? `${d.certLab} ${d.certNumber || ''}` : 'Uncertified / Pending'}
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
                <th className="px-4 py-3">SKU</th>
                <th className="px-4 py-3">Shape</th>
                <th className="px-4 py-3">Carat</th>
                <th className="px-4 py-3">Lab / Cert #</th>
                <th className="px-4 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-hairline">
              {rows.length === 0 ? (
                <tr><td colSpan={5} className="px-4 py-6 text-center text-stone">No diamonds recorded yet.</td></tr>
              ) : rows.map((d) => (
                <tr key={d.id} className="transition-colors hover:bg-ivory/55">
                  <td className="px-4 py-3 font-medium text-ink">{d.sku}</td>
                  <td className="px-4 py-3">{d.shape}</td>
                  <td className="px-4 py-3 tabular-nums">{d.carat} ct</td>
                  <td className="px-4 py-3 text-stone">{d.certLab ? `${d.certLab} ${d.certNumber || ''}` : 'Uncertified / Pending'}</td>
                  <td className="px-4 py-3"><Badge tone="neutral">{d.status}</Badge></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </AdminShell>
  );
}
