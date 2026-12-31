import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Link from '@/compat/link';
import { ExternalLink, Image as ImageIcon, Plus, Search, Trash2 } from 'lucide-react';
import { AdminShell } from '@/components/admin/AdminShell';
import {
  ConfirmDialog,
  PolarisButton,
  PolarisCard,
  StatusPill,
} from '@/components/admin/AdminPrimitives';
import { useAdminAuth } from '@/context/AdminAuthContext';
import { apiFetch } from '@/lib/api';

interface BlogRow {
  id: number;
  slug: string;
  title: string;
  coverImageUrl: string | null;
  authorName: string;
  category: string;
  bodyHtml: string;
  status: 'draft' | 'published';
  updatedAt: string;
}

export default function AdminBlogIndexPage() {
  const navigate = useNavigate();
  const { token, admin } = useAdminAuth();
  const [posts, setPosts] = useState<BlogRow[]>([]);
  const [tab, setTab] = useState<'all' | 'published' | 'draft'>('all');
  const [search, setSearch] = useState('');
  const [deleteId, setDeleteId] = useState<number | null>(null);
  const canDelete = admin?.role === 'super_admin';

  const load = useCallback(async () => {
    if (!token) return;
    const res = await apiFetch<BlogRow[]>('/admin/cms/blog', {
      headers: { Authorization: `Bearer ${token}` },
    });
    setPosts(res.data);
  }, [token]);

  useEffect(() => {
    load();
  }, [load]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return posts.filter((p) => {
      if (tab !== 'all' && p.status !== tab) return false;
      if (q && !p.title.toLowerCase().includes(q) && !p.category.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [posts, tab, search]);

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
        <Link href="/admin/blog/new">
          <PolarisButton size="sm">
            <Plus className="h-3.5 w-3.5" /> New Article
          </PolarisButton>
        </Link>
      }
    >
      <PolarisCard padding={false}>
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EFEFEF] px-4 py-3">
          <div className="flex items-center gap-1">
            {(['all', 'published', 'draft'] as const).map((k) => (
              <button
                key={k}
                type="button"
                onClick={() => setTab(k)}
                className={`cursor-pointer rounded-lg px-3 py-1.5 text-[12px] font-medium capitalize ${
                  tab === k ? 'bg-[#EBEBEB] text-[#1A1A1A]' : 'text-[#616161] hover:bg-[#F6F6F7]'
                }`}
              >
                {k}
              </button>
            ))}
          </div>
          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#8A8A8A]" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search articles…"
              className="w-full rounded-lg border border-[#D4D4D4] py-1.5 pl-8 pr-3 text-[12.5px]"
            />
          </div>
        </div>

        {/* Mobile Native-App Article Cards */}
        <div className="divide-y divide-[#EFEFEF] md:hidden">
          {filtered.map((p) => {
            const mins = Math.max(1, Math.round((p.bodyHtml || '').replace(/<[^>]+>/g, ' ').trim().split(/\s+/).filter(Boolean).length / 180));
            return (
              <div
                key={p.id}
                onClick={() => navigate(`/admin/blog/${p.id}`)}
                className="cursor-pointer space-y-2.5 p-4 active:bg-[#F6F6F7]"
              >
                <div className="flex items-start gap-3">
                  <div className="flex h-12 w-16 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-[#E3E3E3] bg-[#F7F5F2]">
                    {p.coverImageUrl ? (
                      <img src={p.coverImageUrl} alt="" className="h-full w-full object-cover" />
                    ) : (
                      <ImageIcon className="h-4 w-4 text-[#8A8A8A]" />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="line-clamp-2 text-[13.5px] font-semibold text-[#1A1A1A]">{p.title}</p>
                    <p className="mt-0.5 truncate text-[11px] text-[#616161]">
                      {p.category} · {mins} min · {p.authorName}
                    </p>
                  </div>
                </div>
                <div
                  className="flex items-center justify-between gap-2 pt-0.5 text-[12px]"
                  onClick={(e) => e.stopPropagation()}
                >
                  <StatusPill status={p.status} />
                  <div className="flex items-center gap-3">
                    <Link href={`/admin/blog/${p.id}`} className="font-semibold text-[#003049]">Edit</Link>
                    {p.status === 'published' && (
                      <a href={`/style-guide/${p.slug}`} target="_blank" rel="noopener noreferrer" className="text-[#616161]">View</a>
                    )}
                    {canDelete && (
                      <button type="button" onClick={() => setDeleteId(p.id)} className="cursor-pointer p-1 text-[#616161] hover:text-[#C5283D]">
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
          {filtered.length === 0 && (
            <div className="px-4 py-10 text-center text-[13px] text-[#616161]">No articles match your filter.</div>
          )}
        </div>

        {/* Desktop Table */}
        <div className="hidden overflow-x-auto md:block">
          <table className="w-full min-w-[780px] text-left text-[12.5px]">
            <thead className="border-b border-[#EFEFEF] bg-[#FAFAFA] text-[10.5px] font-semibold uppercase tracking-[0.04em] text-[#616161]">
              <tr>
                <th className="px-4 py-2.5">Article</th>
                <th className="px-3 py-2.5">Category</th>
                <th className="px-3 py-2.5">Author</th>
                <th className="px-3 py-2.5">Read Time</th>
                <th className="px-3 py-2.5">Status</th>
                <th className="px-3 py-2.5">Updated</th>
                <th className="px-4 py-2.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F1F1F1]">
              {filtered.map((p) => {
                const mins = Math.max(1, Math.round((p.bodyHtml || '').replace(/<[^>]+>/g, ' ').trim().split(/\s+/).filter(Boolean).length / 180));
                return (
                  <tr
                    key={p.id}
                    onClick={() => navigate(`/admin/blog/${p.id}`)}
                    className="cursor-pointer transition-colors [@media(hover:hover)_and_(pointer:fine)]:hover:bg-[#FAFAFA]"
                  >
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <div className="flex h-10 w-14 shrink-0 items-center justify-center overflow-hidden rounded border border-[#E3E3E3] bg-[#F7F5F2]">
                          {p.coverImageUrl ? (
                            <img src={p.coverImageUrl} alt="" className="h-full w-full object-cover" />
                          ) : (
                            <ImageIcon className="h-4 w-4 text-[#8A8A8A]" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="truncate font-medium text-[#1A1A1A]">{p.title}</p>
                          <p className="text-[11px] text-[#616161]">/style-guide/{p.slug}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-3 py-3 text-[#4A4A4A]">{p.category}</td>
                    <td className="px-3 py-3 text-[#616161]">{p.authorName}</td>
                    <td className="tabular-nums px-3 py-3 text-[#616161]">{mins} min</td>
                    <td className="px-3 py-3"><StatusPill status={p.status} /></td>
                    <td className="px-3 py-3 text-[#616161]">
                      {p.updatedAt ? new Date(p.updatedAt).toLocaleDateString('en-IN') : '—'}
                    </td>
                    <td className="px-4 py-3 text-right" onClick={(e) => e.stopPropagation()}>
                      <div className="inline-flex items-center gap-3">
                        <Link href={`/admin/blog/${p.id}`} className="font-medium text-[#1A1A1A] hover:underline">Edit</Link>
                        {p.status === 'published' && (
                          <a href={`/style-guide/${p.slug}`} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-[#616161] hover:text-[#1A1A1A]">
                            View <ExternalLink className="h-3 w-3" />
                          </a>
                        )}
                        {canDelete && (
                          <button type="button" onClick={() => setDeleteId(p.id)} className="cursor-pointer text-[#616161] hover:text-[#C5283D]">
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-4 py-10 text-center text-[#616161]">
                    No articles match your filter.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </PolarisCard>

      <ConfirmDialog open={deleteId !== null} title="Delete article?" description="This permanently removes the article." onCancel={() => setDeleteId(null)} onConfirm={confirmDelete} />
    </AdminShell>
  );
}
