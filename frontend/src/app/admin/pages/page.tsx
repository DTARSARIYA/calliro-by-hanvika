import { useCallback, useEffect, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { AdminShell } from '@/components/admin/AdminShell';
import {
  ConfirmDialog,
  PolarisButton,
  PolarisCard,
  StatusPill,
} from '@/components/admin/AdminPrimitives';
import { useAdminAuth } from '@/context/AdminAuthContext';
import { apiFetch } from '@/lib/api';

interface CmsPageRow {
  id: number;
  slug: string;
  title: string;
  excerpt: string | null;
  bodyHtml: string;
  template: 'standard' | 'policy' | 'editorial' | 'fullwidth';
  status: 'draft' | 'published';
  seoTitle: string | null;
  seoDescription: string | null;
}

const EMPTY: Omit<CmsPageRow, 'id'> = {
  slug: '',
  title: '',
  excerpt: '',
  bodyHtml: '',
  template: 'standard',
  status: 'draft',
  seoTitle: '',
  seoDescription: '',
};

export default function AdminPagesCmsPage() {
  const { token } = useAdminAuth();
  const [pages, setPages] = useState<CmsPageRow[]>([]);
  const [editingId, setEditingId] = useState<number | 'new' | null>(null);
  const [form, setForm] = useState<Omit<CmsPageRow, 'id'>>(EMPTY);
  const [deleteId, setDeleteId] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    if (!token) return;
    const res = await apiFetch<CmsPageRow[]>('/admin/cms/pages', {
      headers: { Authorization: `Bearer ${token}` },
    });
    setPages(res.data);
  }, [token]);

  useEffect(() => { load(); }, [load]);

  function startEdit(p: CmsPageRow) {
    setEditingId(p.id);
    setForm({
      slug: p.slug,
      title: p.title,
      excerpt: p.excerpt || '',
      bodyHtml: p.bodyHtml,
      template: p.template,
      status: p.status,
      seoTitle: p.seoTitle || '',
      seoDescription: p.seoDescription || '',
    });
    setError(null);
  }

  async function save() {
    if (!token) return;
    setSaving(true);
    setError(null);
    try {
      if (editingId === 'new') {
        await apiFetch('/admin/cms/pages', {
          method: 'POST',
          headers: { Authorization: `Bearer ${token}` },
          body: JSON.stringify(form),
        });
      } else if (typeof editingId === 'number') {
        await apiFetch(`/admin/cms/pages/${editingId}`, {
          method: 'PUT',
          headers: { Authorization: `Bearer ${token}` },
          body: JSON.stringify(form),
        });
      }
      setEditingId(null);
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to save page.');
    } finally {
      setSaving(false);
    }
  }

  async function confirmDelete() {
    if (!token || !deleteId) return;
    await apiFetch(`/admin/cms/pages/${deleteId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    setDeleteId(null);
    await load();
  }

  return (
    <AdminShell
      title="Pages"
      actions={
        <PolarisButton size="sm" onClick={() => { setEditingId('new'); setForm(EMPTY); setError(null); }}>
          <Plus className="h-3.5 w-3.5" /> Add Page
        </PolarisButton>
      }
    >
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1fr_1.4fr]">
        <PolarisCard title={`All Pages (${pages.length})`} padding={false}>
          {pages.length === 0 ? (
            <p className="p-6 text-center text-[13px] text-[#616161]">
              No CMS pages yet. Create pages like About Calliro, Returns, or Jewellery Care.
            </p>
          ) : (
            <div className="divide-y divide-[#F1F1F1]">
              {pages.map((p) => (
                <div
                  key={p.id}
                  onClick={() => startEdit(p)}
                  className={`flex cursor-pointer items-center justify-between gap-3 px-4 py-3 hover:bg-[#FAFAFA] ${
                    editingId === p.id ? 'bg-[#F1F1F1]' : ''
                  }`}
                >
                  <div className="min-w-0">
                    <p className="truncate text-[13px] font-medium text-[#1A1A1A]">{p.title}</p>
                    <p className="text-[11px] text-[#616161]">/{p.slug}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <StatusPill status={p.status} />
                    <button
                      type="button"
                      onClick={(e) => { e.stopPropagation(); setDeleteId(p.id); }}
                      className="cursor-pointer rounded p-1 text-[#616161] hover:text-[#C5283D]"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </PolarisCard>

        <PolarisCard title={editingId === 'new' ? 'Create Page' : editingId ? 'Edit Page' : 'Page Editor'}>
          {editingId === null ? (
            <p className="text-[13px] text-[#616161]">Select a page from the list or click Add Page.</p>
          ) : (
            <div className="space-y-3.5 text-[13px]">
              {error && <div className="rounded-lg bg-[#FEE8EB] px-3 py-2 text-[12px] text-[#8E1F2E]">{error}</div>}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <label className="block">
                  <span className="mb-1 block text-[12px] font-medium">Title</span>
                  <input
                    value={form.title}
                    onChange={(e) => {
                      const title = e.target.value;
                      setForm((f) => ({
                        ...f,
                        title,
                        slug: editingId === 'new' ? title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') : f.slug,
                      }));
                    }}
                    className="w-full rounded-lg border border-[#D4D4D4] px-3 py-1.5"
                  />
                </label>
                <label className="block">
                  <span className="mb-1 block text-[12px] font-medium">URL Slug</span>
                  <input
                    value={form.slug}
                    onChange={(e) => setForm((f) => ({ ...f, slug: e.target.value }))}
                    className="w-full rounded-lg border border-[#D4D4D4] px-3 py-1.5"
                  />
                </label>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <label className="block">
                  <span className="mb-1 block text-[12px] font-medium">Template</span>
                  <select
                    value={form.template}
                    onChange={(e) => setForm((f) => ({ ...f, template: e.target.value as CmsPageRow['template'] }))}
                    className="w-full rounded-lg border border-[#D4D4D4] bg-white px-2.5 py-1.5"
                  >
                    <option value="standard">Standard</option>
                    <option value="policy">Policy</option>
                    <option value="editorial">Editorial</option>
                    <option value="fullwidth">Full Width</option>
                  </select>
                </label>
                <label className="block">
                  <span className="mb-1 block text-[12px] font-medium">Status</span>
                  <select
                    value={form.status}
                    onChange={(e) => setForm((f) => ({ ...f, status: e.target.value as 'draft' | 'published' }))}
                    className="w-full rounded-lg border border-[#D4D4D4] bg-white px-2.5 py-1.5"
                  >
                    <option value="draft">Draft</option>
                    <option value="published">Published</option>
                  </select>
                </label>
              </div>
              <label className="block">
                <span className="mb-1 block text-[12px] font-medium">Content (HTML / Rich Text)</span>
                <textarea
                  rows={8}
                  value={form.bodyHtml}
                  onChange={(e) => setForm((f) => ({ ...f, bodyHtml: e.target.value }))}
                  className="w-full rounded-lg border border-[#D4D4D4] px-3 py-2 text-[12.5px]"
                />
              </label>

              {/* SEO Preview */}
              <div className="rounded-lg border border-[#E3E3E3] bg-[#FAFAFA] p-3.5">
                <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#616161]">
                  Search Engine Listing Preview
                </p>
                <p className="mt-1.5 text-[15px] text-[#1A0DAB]">
                  {form.seoTitle || form.title || 'Page Title'} — Calliro by Harvika
                </p>
                <p className="text-[12px] text-[#006621]">https://calliro.in/{form.slug || 'page-slug'}</p>
                <p className="mt-0.5 text-[12px] text-[#545454]">
                  {form.seoDescription || form.excerpt || 'Add a meta description for search visibility.'}
                </p>
              </div>

              <div className="flex justify-end gap-2">
                <PolarisButton variant="secondary" onClick={() => setEditingId(null)}>Cancel</PolarisButton>
                <PolarisButton onClick={save} disabled={saving}>{saving ? 'Saving…' : 'Save Page'}</PolarisButton>
              </div>
            </div>
          )}
        </PolarisCard>
      </div>

      <ConfirmDialog
        open={deleteId !== null}
        title="Delete page?"
        description="This permanently removes the page from the CMS."
        onCancel={() => setDeleteId(null)}
        onConfirm={confirmDelete}
      />
    </AdminShell>
  );
}
