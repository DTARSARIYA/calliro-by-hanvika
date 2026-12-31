import { useEffect, useState } from 'react';
import { AdminShell } from '@/components/admin/AdminShell';
import { Badge } from '@/components/ui/Badge';
import { apiFetch } from '@/lib/api';
import { useAdminAuth } from '@/context/AdminAuthContext';

interface AdminCustomer {
  id: number;
  fullName: string | null;
  email: string | null;
  phone: string | null;
  isActive: boolean;
  orderCount: number;
}

export default function AdminCustomersPage() {
  const { token } = useAdminAuth();
  const [rows, setRows] = useState<AdminCustomer[]>([]);
  const [q, setQ] = useState('');

  useEffect(() => {
    if (!token) return;
    apiFetch<AdminCustomer[]>(`/admin/customers?q=${encodeURIComponent(q)}`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((res) => setRows(res.data))
      .catch(() => setRows([]));
  }, [token, q]);

  return (
    <AdminShell title="Customers">
      <div className="space-y-4">
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search customer name, email, or phone..."
          className="w-full max-w-sm rounded-sm border border-hairline bg-surface px-3 py-2 text-xs"
        />
        {/* Mobile Native-App Customer Cards */}
        <div className="space-y-2.5 md:hidden">
          {rows.length === 0 ? (
            <div className="rounded-xl border border-hairline bg-surface px-4 py-8 text-center text-xs text-stone">
              No customers found.
            </div>
          ) : (
            rows.map((c) => (
              <div
                key={c.id}
                className="space-y-2 rounded-xl border border-hairline bg-surface p-4"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate text-[13.5px] font-semibold text-ink">
                      {c.fullName || 'Unnamed Customer'}
                    </p>
                    <p className="mt-0.5 truncate text-[12px] text-stone">{c.email || 'No email'}</p>
                    {c.phone && <p className="text-[12px] text-stone">{c.phone}</p>}
                  </div>
                  <Badge tone={c.isActive ? 'sage' : 'crimson'}>
                    {c.isActive ? 'Active' : 'Disabled'}
                  </Badge>
                </div>
                <div className="flex items-center justify-between border-t border-hairline pt-2 text-[12px]">
                  <span className="text-stone">Total Orders</span>
                  <span className="tabular-nums font-semibold text-ink">{c.orderCount}</span>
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
                <th className="px-4 py-3">Name</th>
                <th className="px-4 py-3">Email</th>
                <th className="px-4 py-3">Phone</th>
                <th className="px-4 py-3">Orders</th>
                <th className="px-4 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-hairline">
              {rows.length === 0 ? (
                <tr><td colSpan={5} className="px-4 py-6 text-center text-stone">No customers found.</td></tr>
              ) : rows.map((c) => (
                <tr key={c.id} className="transition-colors hover:bg-ivory/55">
                  <td className="px-4 py-3 font-medium text-ink">{c.fullName || '—'}</td>
                  <td className="px-4 py-3 text-stone">{c.email || '—'}</td>
                  <td className="px-4 py-3 text-stone">{c.phone || '—'}</td>
                  <td className="px-4 py-3 tabular-nums">{c.orderCount}</td>
                  <td className="px-4 py-3"><Badge tone={c.isActive ? 'sage' : 'crimson'}>{c.isActive ? 'Active' : 'Disabled'}</Badge></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </AdminShell>
  );
}
