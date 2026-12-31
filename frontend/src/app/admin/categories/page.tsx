import { useCallback, useEffect, useState, type ChangeEvent } from 'react';
import { Gem, Image as ImageIcon, Loader2, Trash2, Upload } from 'lucide-react';
import { AdminShell } from '@/components/admin/AdminShell';
import { MediaPickerModal } from '@/components/admin/AdminPrimitives';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { apiFetch, resolveMediaUrl } from '@/lib/api';
import { getCategoryImage } from '@/lib/assets';
import { useAdminAuth } from '@/context/AdminAuthContext';

interface CategoryRow {
  id: number;
  name: string;
  slug: string;
  description: string | null;
  imageUrl: string | null;
  displayOrder: number;
  seoTitle: string | null;
  seoDescription: string | null;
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
  const [err, setErr] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [pickerRow, setPickerRow] = useState<CategoryRow | null>(null);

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

  async function saveCategoryImage(row: CategoryRow, imageUrl: string | null) {
    if (!token) return;
    setBusyId(row.id);
    setMsg(null);
    setErr(null);
    try {
      await apiFetch(`/admin/categories/${row.id}`, {
        method: 'PUT',
        headers: { Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          name: row.name,
          slug: row.slug,
          description: row.description || null,
          imageUrl,
          displayOrder: row.displayOrder,
          seoTitle: row.seoTitle || null,
          seoDescription: row.seoDescription || null,
          isActive: row.isActive,
        }),
      });
      setMsg(
        imageUrl
          ? `Updated photo for ${row.name}. Public cache cleared.`
          : `Cleared custom photo for ${row.name}.`
      );
      await load();
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Failed to update category photo.');
    } finally {
      setBusyId(null);
    }
  }

  async function handleFileUpload(row: CategoryRow, e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !token) return;

    setBusyId(row.id);
    setMsg(null);
    setErr(null);
    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ''));
        reader.onerror = () => reject(new Error('Could not read selected file.'));
        reader.readAsDataURL(file);
      });

      const uploaded = await apiFetch<{ url: string }>('/admin/cms/media/upload', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          dataUrl,
          originalFilename: file.name,
          altText: row.name,
          folder: 'categories',
        }),
      });

      await saveCategoryImage(row, uploaded.data.url);
    } catch (e2) {
      setErr(e2 instanceof Error ? e2.message : 'Photo upload failed.');
      setBusyId(null);
    }
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!token) return;
    setMsg(null);
    setErr(null);
    try {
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
    } catch (e2) {
      setErr(e2 instanceof Error ? e2.message : 'Failed to save category.');
    }
  }

  return (
    <AdminShell title="Categories & Collections">
      <div className="space-y-6">
        {canWrite && (
          <form
            onSubmit={handleCreate}
            className="grid grid-cols-1 gap-3 rounded-sm border border-hairline bg-surface p-5 md:grid-cols-4"
          >
            <input
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Category Name"
              className="rounded-sm border border-hairline bg-ivory px-3 py-2 text-xs"
            />
            <input
              value={slug}
              onChange={(e) => setSlug(e.target.value)}
              placeholder="slug-optional"
              className="rounded-sm border border-hairline bg-ivory px-3 py-2 text-xs"
            />
            <input
              type="number"
              min="0"
              value={displayOrder}
              onChange={(e) => setDisplayOrder(e.target.value)}
              placeholder="Order"
              className="rounded-sm border border-hairline bg-ivory px-3 py-2 text-xs"
            />
            <Button type="submit" className="py-2">
              Add Category
            </Button>
          </form>
        )}

        {msg && (
          <p className="rounded-sm border border-heritage/20 bg-surface px-3 py-2 text-xs font-medium text-heritage">
            {msg}
          </p>
        )}
        {err && (
          <p className="rounded-sm border border-crimson/30 bg-surface px-3 py-2 text-xs font-medium text-crimson">
            {err}
          </p>
        )}

        {/* Mobile Native-App Category Cards */}
        <div className="space-y-2.5 md:hidden">
          {rows.map((r) => {
            const effectiveUrl = r.imageUrl || getCategoryImage(r.slug);
            const resolvedPreview = resolveMediaUrl(effectiveUrl);
            const isBusy = busyId === r.id;
            return (
              <div key={r.id} className="space-y-3 rounded-xl border border-hairline bg-surface p-3.5">
                <div className="flex items-start gap-3">
                  <div className="relative flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-hairline bg-white">
                    {resolvedPreview ? (
                      <img src={resolvedPreview} alt={r.name} loading="lazy" decoding="async" className="h-full w-full object-cover" />
                    ) : (
                      <Gem className="h-5 w-5 stroke-[1.2] text-heritage/40" />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <p className="truncate text-[13.5px] font-semibold text-ink">{r.name}</p>
                      <Badge tone={r.isActive ? 'sage' : 'neutral'}>{r.isActive ? 'Active' : 'Hidden'}</Badge>
                    </div>
                    <p className="mt-0.5 truncate text-[11px] text-stone">
                      /{r.slug} · {r.productCount} products · #{r.displayOrder}
                    </p>
                    <p className="mt-0.5 text-[10.5px] text-stone">
                      {r.imageUrl ? 'Uploaded / custom photo' : effectiveUrl ? 'Default bundled photo' : 'Missing photo'}
                    </p>
                  </div>
                </div>
                {canWrite && (
                  <div className="flex flex-wrap items-center gap-2 border-t border-hairline pt-2.5">
                    <label className="inline-flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-heritage bg-heritage px-3 py-2 text-[12px] font-medium text-white">
                      {isBusy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Upload className="h-3.5 w-3.5" />}
                      <span>Upload</span>
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp,image/avif"
                        disabled={isBusy}
                        onChange={(e) => handleFileUpload(r, e)}
                        className="hidden"
                      />
                    </label>
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => setPickerRow(r)}
                      className="inline-flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-hairline bg-white px-3 py-2 text-[12px] font-medium text-ink disabled:opacity-50"
                    >
                      <ImageIcon className="h-3.5 w-3.5" />
                      <span>Library</span>
                    </button>
                    {r.imageUrl && (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => saveCategoryImage(r, null)}
                        aria-label={`Remove custom photo for ${r.name}`}
                        className="inline-flex cursor-pointer items-center justify-center rounded-lg border border-hairline bg-white p-2 text-stone hover:border-crimson hover:text-crimson disabled:opacity-50"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Desktop Table */}
        <div className="hidden overflow-x-auto rounded-sm border border-hairline bg-surface md:block">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-hairline bg-ivory text-[10px] uppercase tracking-[0.12em] text-stone">
              <tr>
                <th className="px-4 py-3">Photo</th>
                <th className="px-4 py-3">Order</th>
                <th className="px-4 py-3">Name</th>
                <th className="px-4 py-3">Slug</th>
                <th className="px-4 py-3">Products</th>
                <th className="px-4 py-3">Status</th>
                {canWrite && <th className="px-4 py-3 text-right">Image Actions</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-hairline">
              {rows.map((r) => {
                const effectiveUrl = r.imageUrl || getCategoryImage(r.slug);
                const resolvedPreview = resolveMediaUrl(effectiveUrl);
                const isBusy = busyId === r.id;
                return (
                  <tr key={r.id} className="transition-colors hover:bg-ivory/55">
                    <td className="px-4 py-3">
                      <div className="relative flex h-12 w-12 items-center justify-center overflow-hidden rounded-sm border border-hairline bg-white">
                        {resolvedPreview ? (
                          <img
                            src={resolvedPreview}
                            alt={r.name}
                            loading="lazy"
                            decoding="async"
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <Gem className="h-5 w-5 stroke-[1.2] text-heritage/40" />
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3 tabular-nums">{r.displayOrder}</td>
                    <td className="px-4 py-3 font-medium text-ink">
                      <div>{r.name}</div>
                      <span className="text-[10px] font-normal text-stone">
                        {r.imageUrl ? 'Uploaded / custom photo' : effectiveUrl ? 'Default bundled photo' : 'Missing photo'}
                      </span>
                    </td>
                    <td className="px-4 py-3 font-sans tabular-nums text-stone">{r.slug}</td>
                    <td className="px-4 py-3 tabular-nums">{r.productCount}</td>
                    <td className="px-4 py-3">
                      <Badge tone={r.isActive ? 'sage' : 'neutral'}>
                        {r.isActive ? 'Active' : 'Hidden'}
                      </Badge>
                    </td>
                    {canWrite && (
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-end gap-1.5">
                          <label className="inline-flex cursor-pointer items-center gap-1 rounded-sm border border-heritage bg-heritage px-2.5 py-1.5 text-[11px] font-medium text-white hover:opacity-90">
                            {isBusy ? (
                              <Loader2 className="h-3 w-3 animate-spin" />
                            ) : (
                              <Upload className="h-3 w-3" />
                            )}
                            <span>Upload</span>
                            <input
                              type="file"
                              accept="image/jpeg,image/png,image/webp,image/avif"
                              disabled={isBusy}
                              onChange={(e) => handleFileUpload(r, e)}
                              className="hidden"
                            />
                          </label>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => setPickerRow(r)}
                            className="inline-flex cursor-pointer items-center gap-1 rounded-sm border border-hairline bg-white px-2.5 py-1.5 text-[11px] font-medium text-ink hover:border-heritage disabled:opacity-50"
                          >
                            <ImageIcon className="h-3 w-3" />
                            <span>Library</span>
                          </button>
                          {r.imageUrl && (
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => saveCategoryImage(r, null)}
                              title="Remove custom photo"
                              aria-label={`Remove custom photo for ${r.name}`}
                              className="inline-flex cursor-pointer items-center justify-center rounded-sm border border-hairline bg-white p-1.5 text-stone hover:border-crimson hover:text-crimson disabled:opacity-50"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    )}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      <MediaPickerModal
        open={Boolean(pickerRow)}
        token={token}
        onClose={() => setPickerRow(null)}
        onSelect={async (url) => {
          const target = pickerRow;
          setPickerRow(null);
          if (target) {
            await saveCategoryImage(target, url);
          }
        }}
      />
    </AdminShell>
  );
}
