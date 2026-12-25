import { useCallback, useEffect, useState } from 'react';
import { AdminShell } from '@/components/admin/AdminShell';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { apiFetch } from '@/lib/api';
import { useAdminAuth } from '@/context/AdminAuthContext';

interface CategoryRow {
  id: number;
  name: string;
  slug: string;
  displayOrder: number;
  productCount: number;
  isActive: boolean;
}

export default function AdminCategoriesPage() {
  const { token, admin } = useAdminAuth();
  const [rows, setRows] = useState<CategoryRow[]>([]);
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [displayOrder, setDisplayOrder] = useState('12');
  const [msg, setMsg] = useState<string | null>(null);

  const canWrite = admin?.role === 'super_admin' || admin?.role === 'catalog_manager';

  const load = useCallback(async () => {
    if (!token) return;
    const res = await apiFetch<CategoryRow[]>('/admin/categories', {
      headers: { Authorization: `Bearer ${token}` },
    });
    setRows(res.data);
  }, [token]);

  useEffect(() => {
    load();
  }, [load]);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!token) return;
    setMsg(null);
    await apiFetch('/admin/categories', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify({
        name,
        slug: slug || name.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
        displayOrder: Number(displayOrder),
        isActive: true,
      }),
    });
    setName('');
    setSlug('');
    setMsg('Category saved.');
    await load();
  }

  return (
    <AdminShell title="Categories & Collections">
      <div className="space-y-6">
        {canWrite && (
          <form onSubmit={handleCreate} className="grid grid-cols-1 gap-3 rounded-sm border border-hairline bg-surface p-5 md:grid-cols-4">
            <input required value={name} onChange={(e) => setName(e.target.value)} placeholder="Category Name" className="rounded-sm border border-hairline bg-ivory px-3 py-2 text-xs" />
            <input value={slug} onChange={(e) => setSlug(e.target.value)} placeholder="slug-optional" className="rounded-sm border border-hairline bg-ivory px-3 py-2 text-xs" />
            <input type="number" min="0" value={displayOrder} onChange={(e) => setDisplayOrder(e.target.value)} placeholder="Order" className="rounded-sm border border-hairline bg-ivory px-3 py-2 text-xs" />
            <Button type="submit" className="py-2">Add Category</Button>
          </form>
        )}
        {msg && <p className="text-xs text-sage">{msg}</p>}

        <div className="overflow-x-auto rounded-sm border border-hairline bg-surface">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-hairline bg-ivory text-[10px] uppercase tracking-[0.12em] text-stone">
              <tr>
                <th className="px-4 py-3">Order</th>
                <th className="px-4 py-3">Name</th>
                <th className="px-4 py-3">Slug</th>
                <th className="px-4 py-3">Products</th>
                <th className="px-4 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-hairline">
              {rows.map((r) => (
                <tr key={r.id} className="transition-colors hover:bg-ivory/55">
                  <td className="px-4 py-3 tabular-nums">{r.displayOrder}</td>
                  <td className="px-4 py-3 font-medium text-ink">{r.name}</td>
                  <td className="px-4 py-3 font-sans tabular-nums text-stone">{r.slug}</td>
                  <td className="px-4 py-3 tabular-nums">{r.productCount}</td>
                  <td className="px-4 py-3"><Badge tone={r.isActive ? 'sage' : 'neutral'}>{r.isActive ? 'Active' : 'Hidden'}</Badge></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </AdminShell>
  );
}
