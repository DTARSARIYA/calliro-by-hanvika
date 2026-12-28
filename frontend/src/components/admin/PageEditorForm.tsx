import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Link from '@/compat/link';
import { Bold, ExternalLink, Heading2, Italic, List, Quote } from 'lucide-react';
import { AdminEditorSkeleton } from '@/components/ui/Skeletons';
import { AdminShell } from '@/components/admin/AdminShell';
import {
  ConfirmDialog,
  PolarisButton,
  PolarisCard,
  SaveBar,
  StatusPill,
} from '@/components/admin/AdminPrimitives';
import { apiFetch } from '@/lib/api';
import { useAdminAuth } from '@/context/AdminAuthContext';

interface PageForm {
  title: string;
  slug: string;
  excerpt: string;
  bodyHtml: string;
  template: 'standard' | 'policy' | 'editorial' | 'fullwidth';
  status: 'draft' | 'published';
  seoTitle: string;
  seoDescription: string;
}

const EMPTY: PageForm = {
  title: '',
  slug: '',
  excerpt: '',
  bodyHtml: '',
  template: 'standard',
  status: 'draft',
  seoTitle: '',
  seoDescription: '',
};

function slugify(v: string) {
  return v.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

export function PageEditorForm({ mode, pageId }: { mode: 'create' | 'edit'; pageId?: string }) {
  const navigate = useNavigate();
  const { token } = useAdminAuth();
  const [form, setForm] = useState<PageForm>(EMPTY);
  const [slugTouched, setSlugTouched] = useState(mode === 'edit');
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(mode === 'edit');
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [confirmDel, setConfirmDel] = useState(false);

  const load = useCallback(async () => {
    if (mode !== 'edit' || !token || !pageId) return;
    setLoading(true);
    try {
      const res = await apiFetch<PageForm>(`/admin/cms/pages/${pageId}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setForm({
        title: res.data.title || '',
        slug: res.data.slug || '',
        excerpt: res.data.excerpt || '',
        bodyHtml: res.data.bodyHtml || '',
        template: res.data.template || 'standard',
        status: res.data.status || 'draft',
        seoTitle: res.data.seoTitle || '',
        seoDescription: res.data.seoDescription || '',
      });
      setDirty(false);
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Unable to load page.');
    } finally {
      setLoading(false);
    }
  }, [mode, token, pageId]);

  useEffect(() => {
    load();
  }, [load]);

  function update<K extends keyof PageForm>(key: K, value: PageForm[K]) {
    setForm((prev) => {
      const next = { ...prev, [key]: value };
      if (key === 'title' && !slugTouched && typeof value === 'string') {
        next.slug = slugify(value);
      }
      return next;
    });
    setDirty(true);
  }

  function insertSnippet(snippet: string) {
    update('bodyHtml', `${form.bodyHtml}${form.bodyHtml ? '\n' : ''}${snippet}`);
  }

  async function save(overrideStatus?: 'draft' | 'published') {
    if (!token) return;
    setErr(null);
    setMsg(null);
    if (!form.title.trim()) {
      setErr('Page title is required.');
      return;
    }
    const finalSlug = form.slug || slugify(form.title);
    if (!/^[a-z0-9-]+$/.test(finalSlug)) {
      setErr('Slug may contain only lowercase letters, numbers, and hyphens.');
      return;
    }
    const payload = { ...form, slug: finalSlug, status: overrideStatus ?? form.status };
    setSaving(true);
    try {
      if (mode === 'create') {
        const res = await apiFetch<{ id: number }>('/admin/cms/pages', {
          method: 'POST',
          headers: { Authorization: `Bearer ${token}` },
          body: JSON.stringify(payload),
        });
        setDirty(false);
        navigate(`/admin/pages/${res.data.id}`);
        return;
      }
      await apiFetch(`/admin/cms/pages/${pageId}`, {
        method: 'PUT',
        headers: { Authorization: `Bearer ${token}` },
        body: JSON.stringify(payload),
      });
      setForm(payload);
      setDirty(false);
      setMsg(`Page saved as ${payload.status}.`);
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Unable to save page.');
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!token || !pageId) return;
    await apiFetch(`/admin/cms/pages/${pageId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    navigate('/admin/pages');
  }

  const livePath = form.template === 'policy' ? `/policies/${form.slug}` : `/pages/${form.slug}`;

  return (
    <AdminShell
      title={mode === 'create' ? 'Add Page' : form.title || 'Edit Page'}
      actions={
        <div className="flex items-center gap-2">
          {mode === 'edit' && form.slug && (
            <a
              href={livePath}
              target="_blank"
              rel="noopener noreferrer"
              className="hidden items-center gap-1 rounded-lg border border-white/25 px-2.5 py-1.5 text-[12px] text-white/90 hover:bg-white/10 sm:inline-flex"
            >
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
        <Link href="/admin/pages" className="text-[12.5px] font-medium text-[#616161] hover:text-[#1A1A1A]">
          ← Pages
        </Link>
        <StatusPill status={form.status} />
      </div>

      <SaveBar dirty={dirty} saving={saving} onDiscard={() => (mode === 'create' ? navigate('/admin/pages') : load())} onSave={() => save()} />
      {msg && <div className="mb-4 rounded-lg bg-[#CDFEE1] px-4 py-2 text-[12.5px] font-medium text-[#0C5132]">{msg}</div>}
      {err && <div className="mb-4 rounded-lg bg-[#FEE8EB] px-4 py-2 text-[12.5px] text-[#8E1F2E]">{err}</div>}

      {loading ? (
        <AdminEditorSkeleton />
      ) : (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_300px]">
          <div className="space-y-5">
            <PolarisCard title="Page Content">
              <div className="space-y-3.5 text-[13px]">
                <label className="block">
                  <span className="mb-1 block text-[12px] font-medium">Title</span>
                  <input value={form.title} onChange={(e) => update('title', e.target.value)} placeholder="e.g. Jewellery Care" className="w-full rounded-lg border border-[#D4D4D4] px-3 py-2" />
                </label>
                <label className="block">
                  <span className="mb-1 block text-[12px] font-medium">Short Excerpt</span>
                  <input value={form.excerpt} onChange={(e) => update('excerpt', e.target.value)} placeholder="One-line summary" className="w-full rounded-lg border border-[#D4D4D4] px-3 py-2" />
                </label>
                <div>
                  <div className="mb-1.5 flex items-center justify-between">
                    <span className="text-[12px] font-medium">Body (HTML)</span>
                    <div className="flex items-center gap-1">
                      <button type="button" onClick={() => insertSnippet('<h2>Section Heading</h2>')} title="Heading" className="cursor-pointer rounded border border-[#D4D4D4] p-1 hover:bg-[#F1F1F1]"><Heading2 className="h-3.5 w-3.5" /></button>
                      <button type="button" onClick={() => insertSnippet('<strong>Bold text</strong>')} title="Bold" className="cursor-pointer rounded border border-[#D4D4D4] p-1 hover:bg-[#F1F1F1]"><Bold className="h-3.5 w-3.5" /></button>
                      <button type="button" onClick={() => insertSnippet('<em>Italic text</em>')} title="Italic" className="cursor-pointer rounded border border-[#D4D4D4] p-1 hover:bg-[#F1F1F1]"><Italic className="h-3.5 w-3.5" /></button>
                      <button type="button" onClick={() => insertSnippet('<ul>\n  <li>Item one</li>\n  <li>Item two</li>\n</ul>')} title="List" className="cursor-pointer rounded border border-[#D4D4D4] p-1 hover:bg-[#F1F1F1]"><List className="h-3.5 w-3.5" /></button>
                      <button type="button" onClick={() => insertSnippet('<blockquote>Callout quote</blockquote>')} title="Quote" className="cursor-pointer rounded border border-[#D4D4D4] p-1 hover:bg-[#F1F1F1]"><Quote className="h-3.5 w-3.5" /></button>
                    </div>
                  </div>
                  <textarea rows={12} value={form.bodyHtml} onChange={(e) => update('bodyHtml', e.target.value)} className="w-full rounded-lg border border-[#D4D4D4] px-3 py-2 text-[12.5px]" />
                </div>
              </div>
            </PolarisCard>

            <PolarisCard title="Search Engine Listing (SEO)">
              <div className="space-y-3 text-[12.5px]">
                <div className="rounded-lg border border-[#E3E3E3] bg-[#FAFAFA] p-3.5">
                  <p className="text-[15px] text-[#1A0DAB]">{form.seoTitle || form.title || 'Page Title'} — Calliro by Hanvika</p>
                  <p className="text-[12px] text-[#006621]">https://calliro.in{livePath}</p>
                  <p className="mt-0.5 text-[12px] text-[#545454]">{form.seoDescription || form.excerpt || 'Add a meta description.'}</p>
                </div>
                <label className="block">
                  <span className="mb-1 block font-medium">URL Handle / Slug</span>
                  <input value={form.slug} onChange={(e) => { setSlugTouched(true); update('slug', slugify(e.target.value)); }} className="w-full rounded-lg border border-[#D4D4D4] px-3 py-1.5" />
                </label>
                <label className="block">
                  <span className="mb-1 block font-medium">Meta Title</span>
                  <input value={form.seoTitle} onChange={(e) => update('seoTitle', e.target.value)} className="w-full rounded-lg border border-[#D4D4D4] px-3 py-1.5" />
                </label>
                <label className="block">
                  <span className="mb-1 block font-medium">Meta Description</span>
                  <textarea rows={2} value={form.seoDescription} onChange={(e) => update('seoDescription', e.target.value)} className="w-full rounded-lg border border-[#D4D4D4] px-3 py-1.5" />
                </label>
              </div>
            </PolarisCard>
          </div>

          <div className="space-y-5">
            <PolarisCard title="Visibility">
              <select value={form.status} onChange={(e) => update('status', e.target.value as 'draft' | 'published')} className="w-full rounded-lg border border-[#D4D4D4] bg-white px-3 py-2 text-[13px]">
                <option value="published">Published (Visible live)</option>
                <option value="draft">Draft (Hidden)</option>
              </select>
            </PolarisCard>
            <PolarisCard title="Template / Route">
              <select value={form.template} onChange={(e) => update('template', e.target.value as PageForm['template'])} className="w-full rounded-lg border border-[#D4D4D4] bg-white px-3 py-2 text-[13px]">
                <option value="standard">Standard Page (/pages/:slug)</option>
                <option value="policy">Policy Page (/policies/:slug)</option>
                <option value="editorial">Editorial Page (/pages/:slug)</option>
                <option value="fullwidth">Full Width (/pages/:slug)</option>
              </select>
              <p className="mt-2 text-[11px] text-[#616161]">Live URL: <strong>{livePath}</strong></p>
            </PolarisCard>
            {mode === 'edit' && (
              <PolarisCard title="Danger Zone">
                <PolarisButton variant="destructive" size="sm" className="w-full" onClick={() => setConfirmDel(true)}>
                  Delete Page
                </PolarisButton>
              </PolarisCard>
            )}
          </div>
        </div>
      )}

      <ConfirmDialog open={confirmDel} title="Delete this page?" description="This permanently removes the page from the CMS." onCancel={() => setConfirmDel(false)} onConfirm={handleDelete} />
    </AdminShell>
  );
}
