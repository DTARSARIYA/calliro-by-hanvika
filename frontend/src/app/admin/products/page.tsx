import { useCallback, useEffect, useState } from 'react';
import Link from '@/compat/link';
import { Trash2 } from 'lucide-react';
import { AdminShell } from '@/components/admin/AdminShell';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { apiFetch } from '@/lib/api';
import { useAdminAuth } from '@/context/AdminAuthContext';

interface AdminProduct {
  id: number;
  name: string;
  slug: string;
  categoryId: number;
  categoryName: string;
  occasion: string | null;
  isDemo: boolean;
  isReadyToShip: boolean;
  status: 'draft' | 'active' | 'archived';
  variantCount: number;
  totalStock: number;
}

interface AdminCategory {
  id: number;
  name: string;
}

export default function AdminProductsPage() {
  const { token, admin } = useAdminAuth();
  const [products, setProducts] = useState<AdminProduct[]>([]);
  const [categories, setCategories] = useState<AdminCategory[]>([]);
  const [search, setSearch] = useState('');
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [occasion, setOccasion] = useState('Everyday Luxury');
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  const canWrite = admin?.role === 'super_admin' || admin?.role === 'catalog_manager';
  const canDelete = admin?.role === 'super_admin';

  const load = useCallback(async () => {
    if (!token) return;
    const [pRes, cRes] = await Promise.all([
      apiFetch<AdminProduct[]>(`/admin/products?q=${encodeURIComponent(search)}`, {
        headers: { Authorization: `Bearer ${token}` },
      }),
      apiFetch<AdminCategory[]>('/admin/categories', {
        headers: { Authorization: `Bearer ${token}` },
      }),
    ]);
    setProducts(pRes.data);
    setCategories(cRes.data);
    if (!categoryId && cRes.data[0]) setCategoryId(String(cRes.data[0].id));
  }, [token, search, categoryId]);

  useEffect(() => {
    load();
  }, [load]);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!token) return;
    setMsg(null);
    setErr(null);
    try {
      await apiFetch('/admin/products', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          name,
          slug: slug || name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''),
          categoryId: Number(categoryId),
          occasion,
          status: 'draft',
        }),
      });
      setName('');
      setSlug('');
      setMsg('Draft product created in database.');
      await load();
    } catch (e2) {
      setErr(e2 instanceof Error ? e2.message : 'Unable to create product.');
    }
  }

  async function toggleStatus(p: AdminProduct) {
    if (!token) return;
    setMsg(null);
    setErr(null);
    const nextStatus = p.status === 'active' ? 'draft' : 'active';
    try {
      await apiFetch(`/admin/products/${p.id}`, {
        method: 'PUT',
        headers: { Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          categoryId: p.categoryId,
          name: p.name,
          slug: p.slug,
          occasion: p.occasion,
          status: nextStatus,
        }),
      });
      setMsg(`Updated "${p.name}" to ${nextStatus}.`);
      await load();
    } catch (e2) {
      setErr(e2 instanceof Error ? e2.message : 'Unable to update status.');
    }
  }

  async function handleDelete(p: AdminProduct) {
    if (!token) return;
    if (!window.confirm(`Permanently delete "${p.name}"?`)) return;
    setMsg(null);
    setErr(null);
    try {
      await apiFetch(`/admin/products/${p.id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      setMsg(`Deleted "${p.name}".`);
      await load();
    } catch (e2) {
      setErr(e2 instanceof Error ? e2.message : 'Unable to delete product.');
    }
  }

  return (
    <AdminShell title="Products & Catalog">
      <div className="space-y-6">
        {canWrite && (
          <form onSubmit={handleCreate} className="rounded-sm border border-hairline bg-surface p-5">
            <p className="mb-3 text-[11px] font-semibold uppercase tracking-[0.14em] text-stone">
              Create New Product (Draft)
            </p>
            <div className="grid grid-cols-1 gap-3 md:grid-cols-5">
              <input required value={name} onChange={(e) => setName(e.target.value)} placeholder="Product name" className="rounded-sm border border-hairline bg-ivory px-3 py-2 text-xs" />
              <input value={slug} onChange={(e) => setSlug(e.target.value)} placeholder="slug-optional" className="rounded-sm border border-hairline bg-ivory px-3 py-2 text-xs" />
              <select value={categoryId} onChange={(e) => setCategoryId(e.target.value)} className="rounded-sm border border-hairline bg-ivory px-3 py-2 text-xs">
                {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
              <select value={occasion} onChange={(e) => setOccasion(e.target.value)} className="rounded-sm border border-hairline bg-ivory px-3 py-2 text-xs">
                <option>Everyday Luxury</option>
                <option>Bridal</option>
                <option>Festive</option>
                <option>Gifting</option>
              </select>
              <Button type="submit" className="py-2">Create Draft</Button>
            </div>
          </form>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3">
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search products by name, slug, or category…"
            className="w-full max-w-sm rounded-sm border border-hairline bg-surface px-3 py-2 text-xs"
          />
          <span className="text-xs text-stone">{products.length} total records</span>
        </div>

        {msg && <p className="rounded-sm border border-sage/40 bg-[#EDF5F0] px-3 py-2 text-xs text-sage">{msg}</p>}
        {err && <p className="rounded-sm border border-crimson/40 bg-[#FAEEEE] px-3 py-2 text-xs text-crimson">{err}</p>}

        <div className="overflow-x-auto rounded-sm border border-hairline bg-surface">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-hairline bg-ivory text-[10px] uppercase tracking-[0.12em] text-stone">
              <tr>
                <th className="px-4 py-3">Product</th>
                <th className="px-4 py-3">Category</th>
                <th className="px-4 py-3">Variants</th>
                <th className="px-4 py-3">Stock</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-hairline">
              {products.map((p) => (
                <tr key={p.id} className="transition-colors hover:bg-ivory/55">
                  <td className="px-4 py-3 font-medium text-ink">
                    {p.name} {p.isDemo && <Badge tone="amber" className="ml-1">DEMO</Badge>}
                  </td>
                  <td className="px-4 py-3 text-stone">{p.categoryName}</td>
                  <td className="px-4 py-3 tabular-nums">{p.variantCount}</td>
                  <td className="px-4 py-3 tabular-nums">{p.totalStock}</td>
                  <td className="px-4 py-3">
                    <Badge tone={p.status === 'active' ? 'sage' : 'neutral'}>{p.status}</Badge>
                  </td>
                  <td className="flex items-center gap-3 px-4 py-3">
                    <Link href={`/admin/products/${p.id}`} className="font-medium text-ink hover:text-champagne-dark">
                      Edit / Media
                    </Link>
                    <Link href={`/products/${p.slug}`} className="text-champagne-dark hover:underline">
                      Preview
                    </Link>
                    {canWrite && (
                      <button
                        type="button"
                        onClick={() => toggleStatus(p)}
                        className="text-ink hover:text-champagne-dark"
                      >
                        {p.status === 'active' ? 'Unpublish' : 'Publish'}
                      </button>
                    )}
                    {canDelete && (
                      <button
                        type="button"
                        onClick={() => handleDelete(p)}
                        aria-label={`Delete ${p.name}`}
                        className="text-stone hover:text-crimson"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </AdminShell>
  );
}
