import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Link from '@/compat/link';
import { Download, Gem, Plus, Search, Trash2 } from 'lucide-react';
import { AdminShell } from '@/components/admin/AdminShell';
import {
  ConfirmDialog,
  PolarisButton,
  PolarisCard,
  StatusPill,
} from '@/components/admin/AdminPrimitives';
import { apiFetch } from '@/lib/api';
import { formatInrFromPaise } from '@/lib/format';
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
  primaryImageUrl: string | null;
  defaultSku: string | null;
  displayPricePaise: number | null;
  variantCount: number;
  totalStock: number;
}

interface AdminCategory {
  id: number;
  name: string;
}

const STATUS_TABS: Array<{ key: 'all' | 'active' | 'draft' | 'archived'; label: string }> = [
  { key: 'all', label: 'All' },
  { key: 'active', label: 'Active' },
  { key: 'draft', label: 'Draft' },
  { key: 'archived', label: 'Archived' },
];

export default function AdminProductsPage() {
  const navigate = useNavigate();
  const { token, admin } = useAdminAuth();
  const [products, setProducts] = useState<AdminProduct[]>([]);
  const [categories, setCategories] = useState<AdminCategory[]>([]);
  const [search, setSearch] = useState('');
  const [statusTab, setStatusTab] = useState<'all' | 'active' | 'draft' | 'archived'>('all');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [deleteTarget, setDeleteTarget] = useState<AdminProduct | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  const canWrite = admin?.role === 'super_admin' || admin?.role === 'catalog_manager';
  const canDelete = admin?.role === 'super_admin';

  const load = useCallback(async () => {
    if (!token) return;
    const qs = new URLSearchParams();
    if (search.trim()) qs.set('q', search.trim());
    if (statusTab !== 'all') qs.set('status', statusTab);
    if (categoryFilter) qs.set('categoryId', categoryFilter);

    const [pRes, cRes] = await Promise.all([
      apiFetch<AdminProduct[]>(`/admin/products?${qs.toString()}`, {
        headers: { Authorization: `Bearer ${token}` },
      }),
      apiFetch<AdminCategory[]>('/admin/categories', {
        headers: { Authorization: `Bearer ${token}` },
      }),
    ]);
    setProducts(pRes.data);
    setCategories(cRes.data);
    setSelectedIds([]);
  }, [token, search, statusTab, categoryFilter]);

  useEffect(() => {
    load();
  }, [load]);

  function toggleSelect(id: number) {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  }

  function toggleAll() {
    if (selectedIds.length === products.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(products.map((p) => p.id));
    }
  }

  async function applyBulkStatus(status: 'active' | 'draft' | 'archived') {
    if (!token || selectedIds.length === 0) return;
    setMsg(null);
    setErr(null);
    try {
      await apiFetch('/admin/products/bulk-status', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body: JSON.stringify({ ids: selectedIds, status }),
      });
      setMsg(`Updated ${selectedIds.length} product(s) to ${status}.`);
      await load();
    } catch (e2) {
      setErr(e2 instanceof Error ? e2.message : 'Bulk update failed.');
    }
  }

  async function confirmDelete() {
    if (!token || !deleteTarget) return;
    setMsg(null);
    setErr(null);
    try {
      await apiFetch(`/admin/products/${deleteTarget.id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      setMsg(`Deleted "${deleteTarget.name}".`);
      setDeleteTarget(null);
      await load();
    } catch (e2) {
      setErr(e2 instanceof Error ? e2.message : 'Unable to delete product.');
      setDeleteTarget(null);
    }
  }

  function exportCsv() {
    const header = ['ID', 'Name', 'SKU', 'Category', 'Status', 'Stock', 'Variants', 'Price_INR'];
    const lines = products.map((p) => [
      p.id,
      `"${p.name.replace(/"/g, '""')}"`,
      p.defaultSku || '',
      `"${p.categoryName}"`,
      p.status,
      p.totalStock,
      p.variantCount,
      p.displayPricePaise ? (p.displayPricePaise / 100).toFixed(2) : '',
    ]);
    const csv = [header.join(','), ...lines.map((l) => l.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'calliro-products.csv';
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <AdminShell
      title="Products"
      actions={
        <div className="flex items-center gap-2">
          <PolarisButton size="sm" variant="secondary" onClick={exportCsv}>
            <Download className="h-3.5 w-3.5" /> Export
          </PolarisButton>
          {canWrite && (
            <Link href="/admin/products/new">
              <PolarisButton size="sm">
                <Plus className="h-3.5 w-3.5" /> Add Product
              </PolarisButton>
            </Link>
          )}
        </div>
      }
    >
      <div className="space-y-4">
        {msg && (
          <div className="rounded-lg border border-[#0C5132]/20 bg-[#CDFEE1] px-4 py-2 text-[12.5px] font-medium text-[#0C5132]">
            {msg}
          </div>
        )}
        {err && (
          <div className="rounded-lg border border-[#C5283D]/25 bg-[#FEE8EB] px-4 py-2 text-[12.5px] text-[#8E1F2E]">
            {err}
          </div>
        )}

        <PolarisCard padding={false}>
          {/* Status Tabs + Search + Category Filter */}
          <div className="flex flex-col gap-3 border-b border-[#EFEFEF] px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="no-scrollbar flex items-center gap-1 overflow-x-auto">
              {STATUS_TABS.map((tab) => {
                const active = statusTab === tab.key;
                return (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => setStatusTab(tab.key)}
                    className={`cursor-pointer whitespace-nowrap rounded-lg px-3 py-1.5 font-sans text-[12.5px] font-medium transition-colors ${
                      active
                        ? 'bg-[#EBEBEB] text-[#1A1A1A]'
                        : 'text-[#616161] hover:bg-[#F6F6F7] hover:text-[#1A1A1A]'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="relative flex-1 sm:w-64 sm:flex-none">
                <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#8A8A8A]" />
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search products…"
                  className="w-full rounded-lg border border-[#D4D4D4] bg-white py-1.5 pl-8 pr-3 text-[12.5px] focus:border-[#1A1A1A] focus:outline-none"
                />
              </div>
              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="rounded-lg border border-[#D4D4D4] bg-white px-2.5 py-1.5 text-[12.5px] focus:border-[#1A1A1A] focus:outline-none"
              >
                <option value="">All Categories</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>
          </div>

          {/* Bulk Action Bar */}
          {canWrite && selectedIds.length > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EFEFEF] bg-[#F6F6F7] px-4 py-2.5 text-[12.5px]">
              <span className="font-medium text-[#1A1A1A]">
                {selectedIds.length} selected
              </span>
              <div className="flex flex-wrap items-center gap-2">
                <PolarisButton size="sm" variant="secondary" onClick={() => applyBulkStatus('active')}>
                  Set Active
                </PolarisButton>
                <PolarisButton size="sm" variant="secondary" onClick={() => applyBulkStatus('draft')}>
                  Set Draft
                </PolarisButton>
                <PolarisButton size="sm" variant="secondary" onClick={() => applyBulkStatus('archived')}>
                  Archive
                </PolarisButton>
              </div>
            </div>
          )}

          {/* Mobile Native-App Product Cards */}
          <div className="divide-y divide-[#EFEFEF] md:hidden">
            {products.map((p) => (
              <div
                key={p.id}
                onClick={() => navigate(`/admin/products/${p.id}`)}
                className="cursor-pointer space-y-3 p-4 transition-colors active:bg-[#F6F6F7]"
              >
                <div className="flex items-start gap-3">
                  <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-[#E3E3E3] bg-[#F7F5F2]">
                    {p.primaryImageUrl ? (
                      <img src={p.primaryImageUrl} alt={p.name} className="h-full w-full object-cover" />
                    ) : (
                      <Gem className="h-5 w-5 text-[#8A8A8A]" />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="line-clamp-2 text-[13.5px] font-semibold leading-snug text-[#1A1A1A]">
                      {p.name}
                    </p>
                    <p className="mt-0.5 truncate text-[11px] text-[#616161]">
                      {p.defaultSku || p.slug} · {p.categoryName}
                    </p>
                    <div className="mt-1.5 flex flex-wrap items-center gap-2">
                      <span className="tabular-nums text-[13.5px] font-semibold text-[#1A1A1A]">
                        {p.displayPricePaise ? formatInrFromPaise(p.displayPricePaise) : 'Pending'}
                      </span>
                      <StatusPill status={p.status} />
                    </div>
                  </div>
                </div>
                <div
                  className="flex items-center justify-between gap-2 border-t border-[#F4F4F4] pt-2.5 text-[12px]"
                  onClick={(e) => e.stopPropagation()}
                >
                  <span className={`tabular-nums ${p.totalStock <= 0 ? 'font-medium text-[#8E1F2E]' : 'text-[#4A4A4A]'}`}>
                    {p.totalStock} in stock · {p.variantCount} var
                  </span>
                  <div className="flex items-center gap-3">
                    <Link href={`/admin/products/${p.id}`} className="font-semibold text-[#003049]">
                      Edit
                    </Link>
                    <Link href={`/products/${p.slug}`} className="text-[#616161]">
                      Preview
                    </Link>
                    {canDelete && (
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(p)}
                        aria-label={`Delete ${p.name}`}
                        className="cursor-pointer p-1 text-[#616161] hover:text-[#C5283D]"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}
            {products.length === 0 && (
              <div className="px-4 py-12 text-center">
                <Gem className="mx-auto h-7 w-7 text-[#8A8A8A]" />
                <p className="mt-2 text-[13px] font-medium text-[#1A1A1A]">No products found</p>
                <p className="mt-0.5 text-[12px] text-[#616161]">
                  {canWrite ? 'Tap Add Product to create your first listing.' : 'Try adjusting your filters.'}
                </p>
              </div>
            )}
          </div>

          {/* Desktop Products Table */}
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full min-w-[780px] text-left text-[12.5px]">
              <thead className="border-b border-[#EFEFEF] bg-[#FAFAFA] text-[11px] font-semibold uppercase tracking-[0.04em] text-[#616161]">
                <tr>
                  <th className="w-10 px-4 py-2.5">
                    <input
                      type="checkbox"
                      checked={products.length > 0 && selectedIds.length === products.length}
                      onChange={toggleAll}
                      aria-label="Select all products"
                    />
                  </th>
                  <th className="px-3 py-2.5">Product</th>
                  <th className="px-3 py-2.5">Status</th>
                  <th className="px-3 py-2.5">Inventory</th>
                  <th className="px-3 py-2.5">Price (INR)</th>
                  <th className="px-3 py-2.5">Category</th>
                  <th className="px-3 py-2.5 text-center">Variants</th>
                  <th className="px-4 py-2.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1F1F1]">
                {products.map((p) => (
                  <tr
                    key={p.id}
                    onClick={() => navigate(`/admin/products/${p.id}`)}
                    className="cursor-pointer transition-colors hover:bg-[#FAFAFA]"
                  >
                    <td className="px-4 py-3" onClick={(e) => e.stopPropagation()}>
                      <input
                        type="checkbox"
                        checked={selectedIds.includes(p.id)}
                        onChange={() => toggleSelect(p.id)}
                        aria-label={`Select ${p.name}`}
                      />
                    </td>
                    <td className="px-3 py-3">
                      <div className="flex items-center gap-3">
                        <div className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-[#E3E3E3] bg-[#F7F5F2]">
                          {p.primaryImageUrl ? (
                            <img src={p.primaryImageUrl} alt={p.name} className="h-full w-full object-cover" />
                          ) : (
                            <Gem className="h-4 w-4 text-[#8A8A8A]" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="truncate font-medium text-[#1A1A1A]">{p.name}</p>
                          <p className="tabular-nums text-[11px] text-[#616161]">
                            {p.defaultSku || p.slug}
                            {p.isDemo && ' • DEMO'}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-3 py-3">
                      <StatusPill status={p.status} />
                    </td>
                    <td className="px-3 py-3">
                      <span className={`tabular-nums ${p.totalStock <= 0 ? 'text-[#8E1F2E]' : 'text-[#303030]'}`}>
                        {p.totalStock} in stock
                      </span>
                      {p.isReadyToShip && (
                        <p className="text-[10.5px] text-[#0C5132]">Ready to ship</p>
                      )}
                    </td>
                    <td className="tabular-nums px-3 py-3 font-medium text-[#1A1A1A]">
                      {p.displayPricePaise ? formatInrFromPaise(p.displayPricePaise) : <span className="font-normal text-[#8A8A8A]">Pending</span>}
                    </td>
                    <td className="px-3 py-3 text-[#4A4A4A]">{p.categoryName}</td>
                    <td className="tabular-nums px-3 py-3 text-center text-[#4A4A4A]">{p.variantCount}</td>
                    <td className="px-4 py-3 text-right" onClick={(e) => e.stopPropagation()}>
                      <div className="inline-flex items-center gap-3">
                        <Link href={`/admin/products/${p.id}`} className="font-medium text-[#1A1A1A] hover:underline">
                          Edit
                        </Link>
                        <Link href={`/products/${p.slug}`} className="text-[#616161] hover:text-[#1A1A1A]">
                          Preview
                        </Link>
                        {canDelete && (
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(p)}
                            aria-label={`Delete ${p.name}`}
                            className="cursor-pointer text-[#616161] hover:text-[#C5283D]"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}

                {products.length === 0 && (
                  <tr>
                    <td colSpan={8} className="px-4 py-12 text-center">
                      <Gem className="mx-auto h-7 w-7 text-[#8A8A8A]" />
                      <p className="mt-2 text-[13px] font-medium text-[#1A1A1A]">No products found</p>
                      <p className="mt-0.5 text-[12px] text-[#616161]">
                        {canWrite ? 'Click Add Product to create your first listing.' : 'Try adjusting your filters.'}
                      </p>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </PolarisCard>
      </div>

      <ConfirmDialog
        open={deleteTarget !== null}
        title="Delete product?"
        description={`Permanently delete "${deleteTarget?.name || ''}" and its associated images/variants?`}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={confirmDelete}
      />
    </AdminShell>
  );
}
