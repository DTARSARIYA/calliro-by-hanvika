import { useCallback, useEffect, useState } from 'react';
import { Trash2 } from 'lucide-react';
import { AdminShell } from '@/components/admin/AdminShell';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { apiFetch } from '@/lib/api';
import { useAdminAuth } from '@/context/AdminAuthContext';

interface CmsSection {
  id: number;
  sectionType: string;
  title: string | null;
  subtitle: string | null;
  ctaLabel: string | null;
  ctaHref: string | null;
  displayOrder: number;
  isActive: boolean;
}

export default function AdminCmsPage() {
  const { token, admin } = useAdminAuth();
  const [sections, setSections] = useState<CmsSection[]>([]);
  const [sectionType, setSectionType] = useState('banner');
  const [title, setTitle] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [displayOrder, setDisplayOrder] = useState('1');

  const load = useCallback(async () => {
    if (!token) return;
    const res = await apiFetch<CmsSection[]>('/admin/cms/sections', {
      headers: { Authorization: `Bearer ${token}` },
    });
    setSections(res.data);
  }, [token]);

  useEffect(() => {
    load();
  }, [load]);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!token) return;
    await apiFetch('/admin/cms/sections', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify({
        sectionType,
        title,
        subtitle: subtitle || null,
        displayOrder: Number(displayOrder),
        isActive: false,
      }),
    });
    setTitle('');
    setSubtitle('');
    await load();
  }

  async function togglePublish(s: CmsSection) {
    if (!token) return;
    await apiFetch(`/admin/cms/sections/${s.id}`, {
      method: 'PUT',
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify({
        title: s.title,
        subtitle: s.subtitle,
        ctaLabel: s.ctaLabel,
        ctaHref: s.ctaHref,
        displayOrder: s.displayOrder,
        isActive: !s.isActive,
      }),
    });
    await load();
  }

  async function removeSection(id: number) {
    if (!token) return;
    await apiFetch(`/admin/cms/sections/${id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    await load();
  }

  return (
    <AdminShell title="Homepage CMS">
      <div className="space-y-6">
        <form onSubmit={handleCreate} className="grid grid-cols-1 gap-3 rounded-sm border border-hairline bg-surface p-5 md:grid-cols-5">
          <select value={sectionType} onChange={(e) => setSectionType(e.target.value)} className="rounded-sm border border-hairline bg-ivory px-3 py-2 text-xs">
            <option value="hero">Hero</option>
            <option value="banner">Festival Banner</option>
            <option value="collection_row">Collection Row</option>
            <option value="trust_pillars">Trust Pillars</option>
          </select>
          <input required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Section title" className="rounded-sm border border-hairline bg-ivory px-3 py-2 text-xs" />
          <input value={subtitle} onChange={(e) => setSubtitle(e.target.value)} placeholder="Subtitle (optional)" className="rounded-sm border border-hairline bg-ivory px-3 py-2 text-xs" />
          <input type="number" min="0" value={displayOrder} onChange={(e) => setDisplayOrder(e.target.value)} placeholder="Order" className="rounded-sm border border-hairline bg-ivory px-3 py-2 text-xs" />
          <Button type="submit" className="py-2">Add Draft Section</Button>
        </form>

        <div className="overflow-x-auto rounded-sm border border-hairline bg-surface">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-hairline bg-ivory text-[10px] uppercase tracking-[0.12em] text-stone">
              <tr>
                <th className="px-4 py-3">Order</th>
                <th className="px-4 py-3">Type</th>
                <th className="px-4 py-3">Title</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-hairline">
              {sections.length === 0 ? (
                <tr><td colSpan={5} className="px-4 py-6 text-center text-stone">No CMS sections created yet.</td></tr>
              ) : sections.map((s) => (
                <tr key={s.id} className="transition-colors hover:bg-ivory/55">
                  <td className="px-4 py-3 tabular-nums">{s.displayOrder}</td>
                  <td className="px-4 py-3 uppercase text-stone">{s.sectionType}</td>
                  <td className="px-4 py-3 font-medium text-ink">{s.title || '—'}</td>
                  <td className="px-4 py-3"><Badge tone={s.isActive ? 'sage' : 'neutral'}>{s.isActive ? 'Published' : 'Draft'}</Badge></td>
                  <td className="flex items-center gap-3 px-4 py-3">
                    <button type="button" onClick={() => togglePublish(s)} className="text-champagne-dark hover:underline">
                      {s.isActive ? 'Unpublish' : 'Publish'}
                    </button>
                    {admin?.role === 'super_admin' && (
                      <button type="button" onClick={() => removeSection(s.id)} className="text-stone hover:text-crimson">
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
