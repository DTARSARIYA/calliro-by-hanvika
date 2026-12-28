import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Link from '@/compat/link';
import { Bold, ExternalLink, Heading2, Image as ImageIcon, Italic, List, Quote, X } from 'lucide-react';
import { AdminEditorSkeleton } from '@/components/ui/Skeletons';
import { AdminShell } from '@/components/admin/AdminShell';
import {
  ConfirmDialog,
  MediaPickerModal,
  PolarisButton,
  PolarisCard,
  SaveBar,
  StatusPill,
} from '@/components/admin/AdminPrimitives';
import { apiFetch } from '@/lib/api';
import { useAdminAuth } from '@/context/AdminAuthContext';

interface ArticleForm {
  title: string;
  slug: string;
  excerpt: string;
  bodyHtml: string;
  coverImageUrl: string;
  authorName: string;
  category: string;
  tagsText: string;
  status: 'draft' | 'published';
  seoTitle: string;
  seoDescription: string;
}

const EMPTY: ArticleForm = {
  title: '',
  slug: '',
  excerpt: '',
  bodyHtml: '',
  coverImageUrl: '',
  authorName: 'Calliro Editorial',
  category: 'Buying Guides',
  tagsText: '',
  status: 'draft',
  seoTitle: '',
  seoDescription: '',
};

function slugify(v: string) {
  return v.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

export function BlogEditorForm({ mode, articleId }: { mode: 'create' | 'edit'; articleId?: string }) {
  const navigate = useNavigate();
  const { token } = useAdminAuth();
  const [form, setForm] = useState<ArticleForm>(EMPTY);
  const [slugTouched, setSlugTouched] = useState(mode === 'edit');
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(mode === 'edit');
  const [mediaOpen, setMediaOpen] = useState(false);
  const [confirmDel, setConfirmDel] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (mode !== 'edit' || !token || !articleId) return;
    setLoading(true);
    try {
      const res = await apiFetch<Omit<ArticleForm, 'tagsText'> & { tags?: string[] }>(`/admin/cms/blog/${articleId}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const p = res.data;
      setForm({
        title: p.title || '',
        slug: p.slug || '',
        excerpt: p.excerpt || '',
        bodyHtml: p.bodyHtml || '',
        coverImageUrl: p.coverImageUrl || '',
        authorName: p.authorName || 'Calliro Editorial',
        category: p.category || 'Buying Guides',
        tagsText: (p.tags || []).join(', '),
        status: p.status || 'draft',
        seoTitle: p.seoTitle || '',
        seoDescription: p.seoDescription || '',
      });
      setDirty(false);
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Unable to load article.');
    } finally {
      setLoading(false);
    }
  }, [mode, token, articleId]);

  useEffect(() => {
    load();
  }, [load]);

  function update<K extends keyof ArticleForm>(key: K, value: ArticleForm[K]) {
    setForm((prev) => {
      const next = { ...prev, [key]: value };
      if (key === 'title' && !slugTouched && typeof value === 'string') {
        next.slug = slugify(value);
      }
      return next;
    });
    setDirty(true);
  }

  function insertSnippet(s: string) {
    update('bodyHtml', `${form.bodyHtml}${form.bodyHtml ? '\n' : ''}${s}`);
  }

  async function save(overrideStatus?: 'draft' | 'published') {
    if (!token) return;
    setErr(null);
    setMsg(null);
    if (!form.title.trim()) {
      setErr('Article title is required.');
      return;
    }
    const finalSlug = form.slug || slugify(form.title);
    const payload = {
      title: form.title.trim(),
      slug: finalSlug,
      excerpt: form.excerpt.trim() || null,
      bodyHtml: form.bodyHtml,
      coverImageUrl: form.coverImageUrl.trim() || null,
      authorName: form.authorName.trim() || 'Calliro Editorial',
      category: form.category.trim() || 'Style Guide',
      tags: form.tagsText.split(',').map((t) => t.trim()).filter(Boolean),
      status: overrideStatus ?? form.status,
      seoTitle: form.seoTitle.trim() || null,
      seoDescription: form.seoDescription.trim() || null,
    };
    setSaving(true);
    try {
      if (mode === 'create') {
        const res = await apiFetch<{ id: number }>('/admin/cms/blog', {
          method: 'POST',
          headers: { Authorization: `Bearer ${token}` },
          body: JSON.stringify(payload),
        });
        setDirty(false);
        navigate(`/admin/blog/${res.data.id}`);
        return;
      }
      await apiFetch(`/admin/cms/blog/${articleId}`, {
        method: 'PUT',
        headers: { Authorization: `Bearer ${token}` },
        body: JSON.stringify(payload),
      });
      setForm((p) => ({ ...p, status: payload.status, slug: finalSlug }));
      setDirty(false);
      setMsg(`Article saved as ${payload.status}.`);
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Unable to save article.');
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!token || !articleId) return;
    await apiFetch(`/admin/cms/blog/${articleId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    navigate('/admin/blog');
  }

  const liveUrl = `/style-guide/${form.slug}`;
  const estMinutes = Math.max(1, Math.round(form.bodyHtml.replace(/<[^>]+>/g, ' ').trim().split(/\s+/).filter(Boolean).length / 180));

  return (
    <AdminShell
      title={mode === 'create' ? 'New Article' : form.title || 'Edit Article'}
      actions={
        <div className="flex items-center gap-2">
          {mode === 'edit' && form.slug && (
            <a href={liveUrl} target="_blank" rel="noopener noreferrer" className="hidden items-center gap-1 rounded-lg border border-white/25 px-2.5 py-1.5 text-[12px] text-white/90 hover:bg-white/10 sm:inline-flex">
              View Live <ExternalLink className="h-3 w-3" />
            </a>
          )}
          <PolarisButton size="sm" variant="secondary" disabled={saving} onClick={() => save('draft')}>
            Save Draft
          </PolarisButton>
          <PolarisButton size="sm" disabled={saving} onClick={() => save('published')}>
            {saving ? 'Saving…' : 'Publish'}
          </PolarisButton>
        </div>
      }
    >
      <div className="mb-4 flex items-center justify-between">
        <Link href="/admin/blog" className="text-[12.5px] font-medium text-[#616161] hover:text-[#1A1A1A]">
          ← Articles
        </Link>
        <StatusPill status={form.status} />
      </div>

      <SaveBar dirty={dirty} saving={saving} onDiscard={() => (mode === 'create' ? navigate('/admin/blog') : load())} onSave={() => save()} />
      {msg && <div className="mb-4 rounded-lg bg-[#CDFEE1] px-4 py-2 text-[12.5px] font-medium text-[#0C5132]">{msg}</div>}
      {err && <div className="mb-4 rounded-lg bg-[#FEE8EB] px-4 py-2 text-[12.5px] text-[#8E1F2E]">{err}</div>}

      {loading ? (
        <AdminEditorSkeleton />
      ) : (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_310px]">
          <div className="space-y-5">
            <PolarisCard title="Article Content">
              <div className="space-y-3.5 text-[13px]">
                <label className="block">
                  <span className="mb-1 block text-[12px] font-medium">Title</span>
                  <input value={form.title} onChange={(e) => update('title', e.target.value)} placeholder="e.g. Understanding the 4Cs" className="w-full rounded-lg border border-[#D4D4D4] px-3 py-2" />
                </label>
                <label className="block">
                  <span className="mb-1 block text-[12px] font-medium">Excerpt / Short Summary</span>
                  <textarea rows={2} value={form.excerpt} onChange={(e) => update('excerpt', e.target.value)} className="w-full rounded-lg border border-[#D4D4D4] px-3 py-2" />
                </label>
                <div>
                  <div className="mb-1.5 flex items-center justify-between">
                    <span className="text-[12px] font-medium">Body (HTML) • ~{estMinutes} min read</span>
                    <div className="flex items-center gap-1">
                      <button type="button" onClick={() => insertSnippet('<h2>Heading</h2>')} className="cursor-pointer rounded border border-[#D4D4D4] p-1 hover:bg-[#F1F1F1]"><Heading2 className="h-3.5 w-3.5" /></button>
                      <button type="button" onClick={() => insertSnippet('<strong>Bold</strong>')} className="cursor-pointer rounded border border-[#D4D4D4] p-1 hover:bg-[#F1F1F1]"><Bold className="h-3.5 w-3.5" /></button>
                      <button type="button" onClick={() => insertSnippet('<em>Italic</em>')} className="cursor-pointer rounded border border-[#D4D4D4] p-1 hover:bg-[#F1F1F1]"><Italic className="h-3.5 w-3.5" /></button>
                      <button type="button" onClick={() => insertSnippet('<ul>\n  <li>Point 1</li>\n</ul>')} className="cursor-pointer rounded border border-[#D4D4D4] p-1 hover:bg-[#F1F1F1]"><List className="h-3.5 w-3.5" /></button>
                      <button type="button" onClick={() => insertSnippet('<blockquote>Highlight</blockquote>')} className="cursor-pointer rounded border border-[#D4D4D4] p-1 hover:bg-[#F1F1F1]"><Quote className="h-3.5 w-3.5" /></button>
                    </div>
                  </div>
                  <textarea rows={12} value={form.bodyHtml} onChange={(e) => update('bodyHtml', e.target.value)} className="w-full rounded-lg border border-[#D4D4D4] px-3 py-2 text-[12.5px]" />
                </div>
              </div>
            </PolarisCard>

            <PolarisCard title="Search Engine Listing (SEO)">
              <div className="space-y-3 text-[12.5px]">
                <div className="rounded-lg border border-[#E3E3E3] bg-[#FAFAFA] p-3.5">
                  <p className="text-[15px] text-[#1A0DAB]">{form.seoTitle || form.title || 'Article Title'} — Calliro Style Guide</p>
                  <p className="text-[12px] text-[#006621]">https://calliro.in{liveUrl}</p>
                  <p className="mt-0.5 text-[12px] text-[#545454]">{form.seoDescription || form.excerpt || 'Add a meta description.'}</p>
                </div>
                <label className="block"><span className="mb-1 block font-medium">Slug</span><input value={form.slug} onChange={(e) => { setSlugTouched(true); update('slug', slugify(e.target.value)); }} className="w-full rounded-lg border border-[#D4D4D4] px-3 py-1.5" /></label>
                <label className="block"><span className="mb-1 block font-medium">Meta Title</span><input value={form.seoTitle} onChange={(e) => update('seoTitle', e.target.value)} className="w-full rounded-lg border border-[#D4D4D4] px-3 py-1.5" /></label>
                <label className="block"><span className="mb-1 block font-medium">Meta Description</span><textarea rows={2} value={form.seoDescription} onChange={(e) => update('seoDescription', e.target.value)} className="w-full rounded-lg border border-[#D4D4D4] px-3 py-1.5" /></label>
              </div>
            </PolarisCard>
          </div>

          <div className="space-y-5">
            <PolarisCard title="Visibility">
              <select value={form.status} onChange={(e) => update('status', e.target.value as 'draft' | 'published')} className="w-full rounded-lg border border-[#D4D4D4] bg-white px-3 py-2 text-[13px]">
                <option value="published">Published (Live on Style Guide)</option>
                <option value="draft">Draft (Hidden)</option>
              </select>
            </PolarisCard>

            <PolarisCard title="Cover Image">
              <div className="overflow-hidden rounded-lg border border-[#E3E3E3] bg-[#F7F5F2]">
                {form.coverImageUrl ? (
                  <img src={form.coverImageUrl} alt="" className="aspect-[16/10] w-full object-cover" />
                ) : (
                  <div className="flex h-28 items-center justify-center text-[#8A8A8A]"><ImageIcon className="h-6 w-6" /></div>
                )}
                <div className="flex gap-1 border-t border-[#E3E3E3] bg-white p-1.5">
                  <PolarisButton size="sm" variant="secondary" className="flex-1" onClick={() => setMediaOpen(true)}>
                    {form.coverImageUrl ? 'Replace' : 'Upload / Pick'}
                  </PolarisButton>
                  {form.coverImageUrl && (
                    <button type="button" onClick={() => update('coverImageUrl', '')} className="cursor-pointer rounded border border-[#E3E3E3] p-1 hover:text-[#C5283D]">
                      <X className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>
            </PolarisCard>

            <PolarisCard title="Organization">
              <div className="space-y-3 text-[12.5px]">
                <label className="block">
                  <span className="mb-1 block font-medium">Category</span>
                  <select value={form.category} onChange={(e) => update('category', e.target.value)} className="w-full rounded-lg border border-[#D4D4D4] bg-white px-2.5 py-2">
                    <option>Buying Guides</option>
                    <option>Diamond Education</option>
                    <option>Ring Sizing</option>
                    <option>Jewellery Care</option>
                    <option>Styling &amp; Trends</option>
                  </select>
                </label>
                <label className="block"><span className="mb-1 block font-medium">Author</span><input value={form.authorName} onChange={(e) => update('authorName', e.target.value)} className="w-full rounded-lg border border-[#D4D4D4] px-2.5 py-1.5" /></label>
                <label className="block"><span className="mb-1 block font-medium">Tags (comma-separated)</span><input value={form.tagsText} onChange={(e) => update('tagsText', e.target.value)} placeholder="Solitaires, Bridal" className="w-full rounded-lg border border-[#D4D4D4] px-2.5 py-1.5" /></label>
              </div>
            </PolarisCard>

            {mode === 'edit' && (
              <PolarisCard title="Danger Zone">
                <PolarisButton variant="destructive" size="sm" className="w-full" onClick={() => setConfirmDel(true)}>
                  Delete Article
                </PolarisButton>
              </PolarisCard>
            )}
          </div>
        </div>
      )}

      <MediaPickerModal open={mediaOpen} token={token} onClose={() => setMediaOpen(false)} onSelect={(url) => update('coverImageUrl', url)} />
      <ConfirmDialog open={confirmDel} title="Delete this article?" description="This permanently removes the article." onCancel={() => setConfirmDel(false)} onConfirm={handleDelete} />
    </AdminShell>
  );
}
