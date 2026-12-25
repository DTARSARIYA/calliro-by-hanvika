import { useCallback, useEffect, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { AdminShell } from '@/components/admin/AdminShell';
import {
  ConfirmDialog,
  MediaPickerModal,
  PolarisButton,
  PolarisCard,
  StatusPill,
} from '@/components/admin/AdminPrimitives';
import { useAdminAuth } from '@/context/AdminAuthContext';
import { apiFetch } from '@/lib/api';

interface BlogPostRow {
  id: number;
  slug: string;
  title: string;
  excerpt: string | null;
  bodyHtml: string;
  coverImageUrl: string | null;
  authorName: string;
  category: string;
  tags: string[];
  status: 'draft' | 'published';
  seoTitle: string | null;
  seoDescription: string | null;
}

const EMPTY: Omit<BlogPostRow, 'id'> = {
  slug: '',
  title: '',
  excerpt: '',
  bodyHtml: '',
  coverImageUrl: '',
  authorName: 'Calliro Editorial',
  category: 'Style Guide',
  tags: [],
  status: 'draft',
  seoTitle: '',
  seoDescription: '',
};

export default function AdminBlogCmsPage() {
  const { token } = useAdminAuth();
  const [posts, setPosts] = useState<BlogPostRow[]>([]);
  const [editingId, setEditingId] = useState<number | 'new' | null>(null);
  const [form, setForm] = useState<Omit<BlogPostRow, 'id'>>(EMPTY);
  const [tagsText, setTagsText] = useState('');
  const [mediaOpen, setMediaOpen] = useState(false);
  const [deleteId, setDeleteId] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    if (!token) return;
    const res = await apiFetch<BlogPostRow[]>('/admin/cms/blog', {
      headers: { Authorization: `Bearer ${token}` },
    });
    setPosts(res.data);
  }, [token]);

  useEffect(() => { load(); }, [load]);

  function startEdit(p: BlogPostRow) {
    setEditingId(p.id);
    setForm({
      slug: p.slug,
      title: p.title,
      excerpt: p.excerpt || '',
      bodyHtml: p.bodyHtml,
      coverImageUrl: p.coverImageUrl || '',
      authorName: p.authorName,
      category: p.category,
      tags: p.tags || [],
      status: p.status,
      seoTitle: p.seoTitle || '',
      seoDescription: p.seoDescription || '',
    });
    setTagsText((p.tags || []).join(', '));
  }

  async function save() {
    if (!token) return;
    setSaving(true);
    const payload = {
      ...form,
      tags: tagsText.split(',').map((t) => t.trim()).filter(Boolean),
    };
    try {
      if (editingId === 'new') {
        await apiFetch('/admin/cms/blog', {
          method: 'POST',
          headers: { Authorization: `Bearer ${token}` },
          body: JSON.stringify(payload),
        });
      } else if (typeof editingId === 'number') {
        await apiFetch(`/admin/cms/blog/${editingId}`, {
          method: 'PUT',
          headers: { Authorization: `Bearer ${token}` },
          body: JSON.stringify(payload),
        });
      }
      setEditingId(null);
      await load();
    } finally {
      setSaving(false);
    }
  }

  async function confirmDelete() {
    if (!token || !deleteId) return;
    await apiFetch(`/admin/cms/blog/${deleteId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    setDeleteId(null);
    await load();
  }

  return (
    <AdminShell
      title="Style Guide / Blog"
      actions={
        <PolarisButton size="sm" onClick={() => { setEditingId('new'); setForm(EMPTY); setTagsText(''); }}>
          <Plus className="h-3.5 w-3.5" /> New Article
        </PolarisButton>
      }
    >
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1fr_1.4fr]">
        <PolarisCard title={`Articles (${posts.length})`} padding={false}>
          {posts.length === 0 ? (
            <p className="p-6 text-center text-[13px] text-[#616161]">
              No Style Guide articles yet. Click New Article to publish buying guides and stories.
            </p>
          ) : (
            <div className="divide-y divide-[#F1F1F1]">
              {posts.map((p) => (
                <div
                  key={p.id}
                  onClick={() => startEdit(p)}
                  className={`flex cursor-pointer items-center justify-between gap-3 px-4 py-3 hover:bg-[#FAFAFA] ${
                    editingId === p.id ? 'bg-[#F1F1F1]' : ''
                  }`}
                >
                  <div className="min-w-0">
                    <p className="truncate text-[13px] font-medium text-[#1A1A1A]">{p.title}</p>
                    <p className="text-[11px] text-[#616161]">{p.category} • {p.authorName}</p>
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

        <PolarisCard title={editingId === 'new' ? 'New Article' : editingId ? 'Edit Article' : 'Article Editor'}>
          {editingId === null ? (
            <p className="text-[13px] text-[#616161]">Select an article or create a new one.</p>
          ) : (
            <div className="space-y-3.5 text-[13px]">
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
                  <span className="mb-1 block text-[12px] font-medium">Slug</span>
                  <input
                    value={form.slug}
                    onChange={(e) => setForm((f) => ({ ...f, slug: e.target.value }))}
                    className="w-full rounded-lg border border-[#D4D4D4] px-3 py-1.5"
                  />
                </label>
              </div>
              <div className="grid grid-cols-3 gap-2">
                <input value={form.category} onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))} placeholder="Category" className="rounded-lg border border-[#D4D4D4] px-2.5 py-1.5 text-[12px]" />
                <input value={form.authorName} onChange={(e) => setForm((f) => ({ ...f, authorName: e.target.value }))} placeholder="Author" className="rounded-lg border border-[#D4D4D4] px-2.5 py-1.5 text-[12px]" />
                <select value={form.status} onChange={(e) => setForm((f) => ({ ...f, status: e.target.value as 'draft' | 'published' }))} className="rounded-lg border border-[#D4D4D4] bg-white px-2.5 py-1.5 text-[12px]">
                  <option value="draft">Draft</option>
                  <option value="published">Published</option>
                </select>
              </div>
              <div>
                <span className="mb-1 block text-[12px] font-medium">Cover Image</span>
                <div className="flex gap-2">
                  <input value={form.coverImageUrl || ''} onChange={(e) => setForm((f) => ({ ...f, coverImageUrl: e.target.value }))} placeholder="/images/calliro/..." className="flex-1 rounded-lg border border-[#D4D4D4] px-3 py-1.5 text-[12px]" />
                  <PolarisButton variant="secondary" size="sm" onClick={() => setMediaOpen(true)}>Pick</PolarisButton>
                </div>
              </div>
              <input value={tagsText} onChange={(e) => setTagsText(e.target.value)} placeholder="Tags (comma-separated, e.g. Solitaires, Bridal, Lab-Grown)" className="w-full rounded-lg border border-[#D4D4D4] px-3 py-1.5 text-[12px]" />
              <textarea rows={7} value={form.bodyHtml} onChange={(e) => setForm((f) => ({ ...f, bodyHtml: e.target.value }))} placeholder="Article content…" className="w-full rounded-lg border border-[#D4D4D4] px-3 py-2 text-[12.5px]" />
              <div className="flex justify-end gap-2">
                <PolarisButton variant="secondary" onClick={() => setEditingId(null)}>Cancel</PolarisButton>
                <PolarisButton onClick={save} disabled={saving}>{saving ? 'Saving…' : 'Save Article'}</PolarisButton>
              </div>
            </div>
          )}
        </PolarisCard>
      </div>

      <MediaPickerModal open={mediaOpen} token={token} onClose={() => setMediaOpen(false)} onSelect={(url) => setForm((f) => ({ ...f, coverImageUrl: url }))} />
      <ConfirmDialog open={deleteId !== null} title="Delete article?" description="This removes the article permanently." onCancel={() => setDeleteId(null)} onConfirm={confirmDelete} />
    </AdminShell>
  );
}
