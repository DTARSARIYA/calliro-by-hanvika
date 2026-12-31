import { useCallback, useEffect, useState } from 'react';
import { AdminShell } from '@/components/admin/AdminShell';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { apiFetch } from '@/lib/api';
import { useAdminAuth } from '@/context/AdminAuthContext';

interface CouponRow {
  id: number;
  code: string;
  discountType: string;
  discountValue: number;
  usedCount: number;
  usageLimit: number | null;
  isActive: boolean;
}

export default function AdminCouponsPage() {
  const { token, admin } = useAdminAuth();
  const [rows, setRows] = useState<CouponRow[]>([]);
  const [code, setCode] = useState('');
  const [discountType, setDiscountType] = useState<'percent' | 'fixed'>('percent');
  const [discountValue, setDiscountValue] = useState('10');
  const [msg, setMsg] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!token || admin?.role !== 'super_admin') return;
    const res = await apiFetch<CouponRow[]>('/admin/coupons', {
      headers: { Authorization: `Bearer ${token}` },
    });
    setRows(res.data);
  }, [token, admin]);

  useEffect(() => {
    load();
  }, [load]);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!token) return;
    setMsg(null);
    await apiFetch('/admin/coupons', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify({
        code,
        discountType,
        discountValue: Number(discountValue),
        isActive: false,
      }),
    });
    setCode('');
    setMsg('Coupon saved (inactive until approved).');
    await load();
  }

  async function toggleActive(c: CouponRow) {
    if (!token) return;
    await apiFetch(`/admin/coupons/${c.id}`, {
      method: 'PUT',
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify({ isActive: !c.isActive }),
    });
    await load();
  }

  return (
    <AdminShell title="Coupon Management">
      {admin?.role !== 'super_admin' ? (
        <p className="text-sm text-crimson">Restricted to super_admin role.</p>
      ) : (
        <div className="space-y-6">
          <form onSubmit={handleCreate} className="grid grid-cols-1 gap-3 rounded-sm border border-hairline bg-surface p-5 md:grid-cols-4">
            <input required value={code} onChange={(e) => setCode(e.target.value)} placeholder="COUPON CODE" className="rounded-sm border border-hairline bg-ivory px-3 py-2 text-xs uppercase" />
            <select value={discountType} onChange={(e) => setDiscountType(e.target.value as 'percent' | 'fixed')} className="rounded-sm border border-hairline bg-ivory px-3 py-2 text-xs">
              <option value="percent">Percentage (%)</option>
              <option value="fixed">Fixed (INR ₹)</option>
            </select>
            <input required type="number" min="1" value={discountValue} onChange={(e) => setDiscountValue(e.target.value)} placeholder="Value" className="rounded-sm border border-hairline bg-ivory px-3 py-2 text-xs" />
            <Button type="submit" className="py-2">Create Inactive Coupon</Button>
          </form>
          {msg && <p className="text-xs text-stone">{msg}</p>}

          {/* Mobile Native-App Coupon Cards */}
          <div className="space-y-2.5 md:hidden">
            {rows.length === 0 ? (
              <div className="rounded-xl border border-hairline bg-surface px-4 py-8 text-center text-xs text-stone">
                No coupons created yet.
              </div>
            ) : (
              rows.map((c) => (
                <div key={c.id} className="space-y-2.5 rounded-xl border border-hairline bg-surface p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="tabular-nums text-[14px] font-semibold text-ink">{c.code}</p>
                      <p className="mt-0.5 text-[12px] text-stone">
                        {c.discountType === 'percent' ? `${c.discountValue}% off` : `₹${c.discountValue} off`} · Used {c.usedCount}{c.usageLimit ? ` / ${c.usageLimit}` : ''}
                      </p>
                    </div>
                    <Badge tone={c.isActive ? 'sage' : 'neutral'}>{c.isActive ? 'Active' : 'Inactive'}</Badge>
                  </div>
                  <div className="border-t border-hairline pt-2 text-right">
                    <button
                      type="button"
                      onClick={() => toggleActive(c)}
                      className="cursor-pointer text-[12px] font-semibold text-[#003049] hover:underline"
                    >
                      {c.isActive ? 'Deactivate' : 'Activate'}
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Desktop Table */}
          <div className="hidden overflow-x-auto rounded-sm border border-hairline bg-surface md:block">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-hairline bg-ivory text-[10px] uppercase tracking-[0.12em] text-stone">
                <tr>
                  <th className="px-4 py-3">Code</th>
                  <th className="px-4 py-3">Discount</th>
                  <th className="px-4 py-3">Usage</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-hairline">
                {rows.length === 0 ? (
                  <tr><td colSpan={5} className="px-4 py-6 text-center text-stone">No coupons created yet.</td></tr>
                ) : rows.map((c) => (
                  <tr key={c.id} className="transition-colors hover:bg-ivory/55">
                    <td className="px-4 py-3 font-sans tabular-nums font-medium text-ink">{c.code}</td>
                    <td className="px-4 py-3">{c.discountType === 'percent' ? `${c.discountValue}%` : `₹${c.discountValue}`}</td>
                    <td className="px-4 py-3 tabular-nums">{c.usedCount}{c.usageLimit ? ` / ${c.usageLimit}` : ''}</td>
                    <td className="px-4 py-3"><Badge tone={c.isActive ? 'sage' : 'neutral'}>{c.isActive ? 'Active' : 'Inactive'}</Badge></td>
                    <td className="px-4 py-3">
                      <button type="button" onClick={() => toggleActive(c)} className="text-champagne-dark hover:underline">
                        {c.isActive ? 'Deactivate' : 'Activate'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </AdminShell>
  );
}
