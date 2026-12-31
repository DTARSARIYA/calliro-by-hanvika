import { useCallback, useEffect, useState } from 'react';
import { Search } from 'lucide-react';
import Link from '@/compat/link';
import { AdminShell } from '@/components/admin/AdminShell';
import {
  PolarisButton,
  PolarisCard,
  StatusPill,
} from '@/components/admin/AdminPrimitives';
import { useAdminAuth } from '@/context/AdminAuthContext';
import { apiFetch } from '@/lib/api';

interface InventoryRow {
  id: number;
  productId: number;
  productName: string;
  productSlug: string;
  categoryName: string;
  sku: string;
  metalType: string;
  metalPurity: string;
  ringSize: string | null;
  stockQty: number;
  isReadyToShip: boolean;
  productStatus: string;
}

export default function AdminInventoryPage() {
  const { token } = useAdminAuth();
  const [rows, setRows] = useState<InventoryRow[]>([]);
  const [q, setQ] = useState('');
  const [draftQty, setDraftQty] = useState<Record<number, string>>({});
  const [savingId, setSavingId] = useState<number | null>(null);

  const load = useCallback(async () => {
    if (!token) return;
    const res = await apiFetch<InventoryRow[]>(`/admin/inventory${q ? `?q=${encodeURIComponent(q)}` : ''}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    setRows(res.data);
  }, [token, q]);

  useEffect(() => { load(); }, [load]);

  async function saveRow(row: InventoryRow) {
    if (!token) return;
    const qty = Number(draftQty[row.id] ?? row.stockQty);
    if (!Number.isFinite(qty) || qty < 0) return;
    setSavingId(row.id);
    try {
      await apiFetch(`/admin/inventory/${row.id}`, {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${token}` },
        body: JSON.stringify({ stockQty: Math.floor(qty), isReadyToShip: row.isReadyToShip }),
      });
      await load();
    } finally {
      setSavingId(null);
    }
  }

  return (
    <AdminShell title="Inventory">
      <PolarisCard
        title={`SKUs & Stock (${rows.length})`}
        padding={false}
        action={
          <div className="relative">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#8A8A8A]" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search SKU or product…"
              className="rounded-lg border border-[#D4D4D4] py-1.5 pl-8 pr-3 text-[12px]"
            />
          </div>
        }
      >
        {/* Mobile Native-App Inventory Cards */}
        <div className="divide-y divide-[#EFEFEF] md:hidden">
          {rows.map((row) => (
            <div key={row.id} className="space-y-2.5 p-4">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <Link
                    href={`/admin/products/${row.productId}`}
                    className="block truncate text-[13.5px] font-semibold text-[#1A1A1A]"
                  >
                    {row.productName}
                  </Link>
                  <p className="mt-0.5 text-[11px] text-[#616161]">
                    {row.sku} · {row.categoryName}
                  </p>
                  <p className="mt-0.5 text-[11.5px] text-[#4A4A4A]">
                    {row.metalPurity} {row.metalType.replace('_', ' ')}
                    {row.ringSize ? ` • Size ${row.ringSize}` : ''}
                  </p>
                </div>
                <StatusPill status={row.stockQty <= 0 && !row.isReadyToShip ? 'sold_out' : row.productStatus} />
              </div>
              <div className="flex items-center justify-between gap-3 border-t border-[#F4F4F4] pt-2.5">
                <label className="flex items-center gap-2 text-[12px] text-[#616161]">
                  <span>Qty:</span>
                  <input
                    type="number"
                    min={0}
                    value={draftQty[row.id] ?? String(row.stockQty)}
                    onChange={(e) => setDraftQty((p) => ({ ...p, [row.id]: e.target.value }))}
                    className="tabular-nums w-20 rounded-lg border border-[#D4D4D4] px-2.5 py-1.5 text-[13px] text-[#1A1A1A]"
                  />
                </label>
                <PolarisButton
                  size="sm"
                  variant="secondary"
                  disabled={savingId === row.id}
                  onClick={() => saveRow(row)}
                >
                  {savingId === row.id ? 'Saving…' : 'Save'}
                </PolarisButton>
              </div>
            </div>
          ))}
          {rows.length === 0 && (
            <div className="px-4 py-8 text-center text-[13px] text-[#616161]">
              No inventory SKUs found.
            </div>
          )}
        </div>

        {/* Desktop Table */}
        <div className="hidden overflow-x-auto md:block">
          <table className="w-full min-w-[680px] text-left text-[12.5px]">
            <thead className="border-b border-[#EFEFEF] bg-[#FAFAFA] text-[11px] uppercase tracking-[0.04em] text-[#616161]">
              <tr>
                <th className="px-4 py-2.5">Product</th>
                <th className="px-4 py-2.5">SKU</th>
                <th className="px-4 py-2.5">Variant</th>
                <th className="px-4 py-2.5">Status</th>
                <th className="px-4 py-2.5">Available</th>
                <th className="px-4 py-2.5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F1F1F1]">
              {rows.map((row) => (
                <tr key={row.id} className="hover:bg-[#FAFAFA]">
                  <td className="px-4 py-3 font-medium text-[#1A1A1A]">
                    <Link href={`/admin/products/${row.productId}`} className="hover:underline">
                      {row.productName}
                    </Link>
                    <p className="text-[11px] font-normal text-[#616161]">{row.categoryName}</p>
                  </td>
                  <td className="tabular-nums px-4 py-3 text-[#4A4A4A]">{row.sku}</td>
                  <td className="px-4 py-3 text-[#4A4A4A]">
                    {row.metalPurity} {row.metalType.replace('_', ' ')}
                    {row.ringSize ? ` • Size ${row.ringSize}` : ''}
                  </td>
                  <td className="px-4 py-3">
                    <StatusPill status={row.stockQty <= 0 && !row.isReadyToShip ? 'sold_out' : row.productStatus} />
                  </td>
                  <td className="px-4 py-3">
                    <input
                      type="number"
                      min={0}
                      value={draftQty[row.id] ?? String(row.stockQty)}
                      onChange={(e) => setDraftQty((p) => ({ ...p, [row.id]: e.target.value }))}
                      className="tabular-nums w-20 rounded-lg border border-[#D4D4D4] px-2 py-1 text-[12.5px]"
                    />
                  </td>
                  <td className="px-4 py-3 text-right">
                    <PolarisButton
                      size="sm"
                      variant="secondary"
                      disabled={savingId === row.id}
                      onClick={() => saveRow(row)}
                    >
                      {savingId === row.id ? 'Saving…' : 'Save'}
                    </PolarisButton>
                  </td>
                </tr>
              ))}
              {rows.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-[13px] text-[#616161]">
                    No inventory SKUs found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </PolarisCard>
    </AdminShell>
  );
}
