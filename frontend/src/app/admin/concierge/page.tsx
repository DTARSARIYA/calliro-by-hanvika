import { useCallback, useEffect, useState } from 'react';
import { ArrowRight, Gem, MessageSquare, Search, User, UserCheck, X } from 'lucide-react';
import { AdminShell } from '@/components/admin/AdminShell';
import { PolarisCard, StatusPill } from '@/components/admin/AdminPrimitives';
import { apiFetch, resolveMediaUrl } from '@/lib/api';
import { formatInrFromPaise } from '@/lib/format';
import { useAdminAuth } from '@/context/AdminAuthContext';

interface ConciergeSessionRow {
  sessionId: string;
  userId: number | null;
  customerName: string | null;
  customerEmail: string | null;
  customerPhone: string | null;
  isGuest: boolean;
  guestMessageCount: number;
  messageCount: number;
  lastQuery: string | null;
  detectedLanguage: string | null;
  detectedNeed: string | null;
  mode: string | null;
  createdAt: string;
  updatedAt: string;
}

interface SuggestedProduct {
  id: number;
  name: string;
  slug: string;
  categoryName?: string;
  pricePaise?: number | null;
  imageUrl?: string | null;
}

interface ConciergeMessageRow {
  id: number;
  role: 'user' | 'assistant';
  content: string;
  products?: SuggestedProduct[];
  createdAt: string;
}

export default function AdminConciergeLogsPage() {
  const { token } = useAdminAuth();
  const [rows, setRows] = useState<ConciergeSessionRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | 'guest' | 'customer'>('all');
  const [activeSession, setActiveSession] = useState<ConciergeSessionRow | null>(null);
  const [transcript, setTranscript] = useState<ConciergeMessageRow[]>([]);
  const [transcriptLoading, setTranscriptLoading] = useState(false);

  const loadLogs = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (query.trim()) params.set('q', query.trim());
      if (typeFilter !== 'all') params.set('type', typeFilter);
      params.set('limit', '100');
      const res = await apiFetch<ConciergeSessionRow[]>(
        `/admin/concierge/logs?${params.toString()}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setRows(Array.isArray(res.data) ? res.data : []);
    } catch {
      setRows([]);
    } finally {
      setLoading(false);
    }
  }, [token, query, typeFilter]);

  useEffect(() => {
    const t = window.setTimeout(loadLogs, 180);
    return () => window.clearTimeout(t);
  }, [loadLogs]);

  async function openTranscript(row: ConciergeSessionRow) {
    if (!token) return;
    setActiveSession(row);
    setTranscript([]);
    setTranscriptLoading(true);
    try {
      const res = await apiFetch<{
        session: ConciergeSessionRow;
        messages: ConciergeMessageRow[];
      }>(`/admin/concierge/logs/${encodeURIComponent(row.sessionId)}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setTranscript(Array.isArray(res.data?.messages) ? res.data.messages : []);
    } catch {
      setTranscript([]);
    } finally {
      setTranscriptLoading(false);
    }
  }

  return (
    <AdminShell title="Concierge Search Logs">
      <div className="space-y-4">
        <PolarisCard padding={false}>
          {/* Filter Toolbar */}
          <div className="flex flex-col gap-2.5 border-b border-[#EFEFEF] px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative min-w-0 flex-1 sm:max-w-md">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#8A8A8A]" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search customer, email, query, or need…"
                className="w-full rounded-lg border border-[#D4D4D4] py-1.5 pl-8 pr-3 text-[12.5px] focus:border-[#1A1A1A] focus:outline-none"
              />
            </div>

            <div className="flex gap-1 rounded-lg border border-[#D4D4D4] bg-[#F6F6F7] p-0.5 text-[12px]">
              {([
                { id: 'all', label: 'All' },
                { id: 'guest', label: 'Guests' },
                { id: 'customer', label: 'Customers' },
              ] as const).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setTypeFilter(tab.id)}
                  className={`cursor-pointer rounded-md px-3 py-1 font-medium transition-colors ${
                    typeFilter === tab.id
                      ? 'bg-white text-[#1A1A1A] shadow-xs'
                      : 'text-[#616161] hover:text-[#1A1A1A]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {/* Mobile Cards */}
          <div className="divide-y divide-[#EFEFEF] md:hidden">
            {loading ? (
              <div className="px-4 py-10 text-center text-[13px] text-[#616161]">
                Loading concierge insights…
              </div>
            ) : rows.length === 0 ? (
              <div className="px-4 py-10 text-center text-[13px] text-[#616161]">
                No concierge searches logged yet.
              </div>
            ) : (
              rows.map((r) => (
                <div
                  key={r.sessionId}
                  onClick={() => openTranscript(r)}
                  className="cursor-pointer space-y-2 p-4 active:bg-[#F6F6F7]"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate text-[13.5px] font-semibold text-[#1A1A1A]">
                        {r.customerName || r.customerEmail || `Guest (${r.sessionId.slice(0, 12)}…)`}
                      </p>
                      <p className="mt-0.5 text-[11px] text-[#616161]">
                        {r.detectedLanguage || 'English'} · {r.messageCount} msgs
                      </p>
                    </div>
                    <StatusPill status={r.isGuest ? 'draft' : 'active'} label={r.isGuest ? 'Guest' : 'Customer'} />
                  </div>
                  <p className="line-clamp-2 text-[12.5px] text-[#303030]">
                    {r.lastQuery || '—'}
                  </p>
                  <p className="text-[11px] font-medium text-[#003049]">
                    {r.detectedNeed || 'General Inquiry'}
                  </p>
                </div>
              ))
            )}
          </div>

          {/* Desktop Table */}
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full min-w-[820px] text-left text-[12.5px]">
              <thead className="border-b border-[#EFEFEF] bg-[#FAFAFA] text-[10.5px] font-semibold uppercase tracking-[0.04em] text-[#616161]">
                <tr>
                  <th className="px-4 py-2.5">Customer / Session</th>
                  <th className="px-3 py-2.5">Type</th>
                  <th className="px-3 py-2.5">Latest Query</th>
                  <th className="px-3 py-2.5">Extracted Need</th>
                  <th className="px-3 py-2.5">Lang / Mode</th>
                  <th className="px-3 py-2.5 text-center">Msgs</th>
                  <th className="px-4 py-2.5 text-right">Updated</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1F1F1]">
                {loading ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-10 text-center text-[#616161]">
                      Loading concierge insights…
                    </td>
                  </tr>
                ) : rows.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-10 text-center text-[#616161]">
                      No concierge searches logged yet.
                    </td>
                  </tr>
                ) : (
                  rows.map((r) => (
                    <tr
                      key={r.sessionId}
                      onClick={() => openTranscript(r)}
                      className="cursor-pointer transition-colors hover:bg-[#FAFAFA]"
                    >
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          {r.isGuest ? (
                            <User className="h-4 w-4 shrink-0 text-[#8A8A8A]" />
                          ) : (
                            <UserCheck className="h-4 w-4 shrink-0 text-[#0C5132]" />
                          )}
                          <div className="min-w-0">
                            <p className="truncate font-medium text-[#1A1A1A]">
                              {r.customerName || r.customerEmail || `Guest (${r.sessionId.slice(0, 14)}…)`}
                            </p>
                            <p className="truncate text-[11px] text-[#616161]">
                              {r.customerEmail || r.customerPhone || r.sessionId}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-3 py-3">
                        <StatusPill status={r.isGuest ? 'draft' : 'active'} label={r.isGuest ? 'Guest' : 'Customer'} />
                      </td>
                      <td className="max-w-[240px] truncate px-3 py-3 text-[#303030]">
                        {r.lastQuery || '—'}
                      </td>
                      <td className="px-3 py-3 font-medium text-[#003049]">
                        {r.detectedNeed || 'General Inquiry'}
                      </td>
                      <td className="px-3 py-3 text-[#616161]">
                        {r.detectedLanguage || 'English'} ·{' '}
                        {r.mode === 'ai'
                          ? 'AI'
                          : r.mode === 'quick_reply'
                            ? 'Quick Reply'
                            : 'Fallback'}
                      </td>
                      <td className="tabular-nums px-3 py-3 text-center text-[#303030]">
                        {r.messageCount}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-right text-[#616161]">
                        {r.updatedAt ? new Date(r.updatedAt).toLocaleString('en-IN') : '—'}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </PolarisCard>
      </div>

      {/* Transcript Drawer / Modal */}
      {activeSession && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/45 p-0 sm:items-center sm:p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => setActiveSession(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="flex max-h-[88vh] w-full max-w-xl flex-col overflow-hidden rounded-t-2xl border border-[#E3E3E3] bg-white shadow-2xl sm:rounded-xl"
          >
            <div className="flex items-start justify-between gap-3 border-b border-[#EFEFEF] px-5 py-3.5">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <MessageSquare className="h-4 w-4 text-[#003049]" />
                  <h3 className="truncate font-sans text-[15px] font-semibold text-[#1A1A1A]">
                    {activeSession.customerName || activeSession.customerEmail || 'Guest Conversation'}
                  </h3>
                </div>
                <p className="mt-0.5 truncate text-[11.5px] text-[#616161]">
                  {activeSession.detectedNeed || 'General Inquiry'} · {activeSession.detectedLanguage || 'English'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveSession(null)}
                aria-label="Close transcript"
                className="cursor-pointer rounded-lg p-1.5 text-[#616161] hover:bg-[#F1F1F1]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="no-scrollbar flex-1 space-y-3 overflow-y-auto bg-[#FAFAFA] p-4 sm:p-5">
              {transcriptLoading ? (
                <p className="py-8 text-center text-[13px] text-[#616161]">Loading transcript…</p>
              ) : transcript.length === 0 ? (
                <p className="py-8 text-center text-[13px] text-[#616161]">No messages recorded.</p>
              ) : (
                transcript.map((m) => (
                  <div
                    key={m.id}
                    className={`flex flex-col ${m.role === 'user' ? 'items-end' : 'items-start'}`}
                  >
                    <div
                      className={`max-w-[85%] whitespace-pre-line rounded-2xl px-3.5 py-2 text-[12.5px] leading-relaxed ${
                        m.role === 'user'
                          ? 'rounded-br-sm bg-[#003049] text-white'
                          : 'rounded-bl-sm border border-[#E3E3E3] bg-white text-[#1A1A1A]'
                      }`}
                    >
                      {m.content}
                    </div>
                    {m.role === 'assistant' && m.products && m.products.length > 0 && (
                      <div className="mt-2 w-full max-w-[85%] space-y-1.5">
                        <p className="px-1 text-[10px] font-semibold uppercase tracking-[0.06em] text-[#616161]">
                          Suggested Products ({m.products.length})
                        </p>
                        {m.products.map((p) => {
                          const imgSrc = p.imageUrl ? resolveMediaUrl(p.imageUrl) : null;
                          return (
                            <a
                              key={p.id}
                              href={`/products/${p.slug}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="flex items-center gap-2.5 rounded-xl border border-[#E3E3E3] bg-white p-2 transition-colors hover:border-[#003049]/40"
                            >
                              <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-[#F6F6F7]">
                                {imgSrc ? (
                                  <img
                                    src={imgSrc}
                                    alt={p.name}
                                    loading="lazy"
                                    className="h-full w-full object-cover"
                                  />
                                ) : (
                                  <Gem className="h-4 w-4 text-[#8A8A8A]" />
                                )}
                              </div>
                              <div className="min-w-0 flex-1">
                                <p className="truncate text-[12px] font-semibold text-[#1A1A1A]">
                                  {p.name}
                                </p>
                                <p className="truncate text-[11px] text-[#616161]">
                                  {p.categoryName || 'Fine Jewellery'}
                                  {p.pricePaise ? ` · ${formatInrFromPaise(p.pricePaise)}` : ''}
                                </p>
                              </div>
                              <ArrowRight className="h-3.5 w-3.5 shrink-0 text-[#8A8A8A]" />
                            </a>
                          );
                        })}
                      </div>
                    )}
                    <span className="mt-1 px-1 text-[10px] text-[#8A8A8A]">
                      {m.role === 'user' ? 'Shopper' : 'Concierge'} ·{' '}
                      {m.createdAt ? new Date(m.createdAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }) : ''}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </AdminShell>
  );
}
