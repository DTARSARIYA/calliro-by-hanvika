import { useCallback, useEffect, useState, type MouseEvent } from 'react';
import { MapPin, Plus, Trash2 } from 'lucide-react';
import { AdminShell } from '@/components/admin/AdminShell';
import {
  MediaPickerModal,
  PolarisButton,
  PolarisCard,
  SaveBar,
  StatusPill,
} from '@/components/admin/AdminPrimitives';
import { useAdminAuth } from '@/context/AdminAuthContext';
import { apiFetch } from '@/lib/api';

interface HotspotPin {
  id?: number;
  productId: number | null;
  fallbackHref: string | null;
  label: string;
  xPercent: number;
  yPercent: number;
  displayOrder: number;
}

interface CuratedLookRow {
  id: number;
  title: string;
  subtitle: string | null;
  imageUrl: string;
  status: 'draft' | 'published';
  isActive: boolean;
  displayOrder: number;
  hotspots: HotspotPin[];
}

interface SimpleProduct {
  id: number;
  name: string;
  slug: string;
}

export default function AdminCuratedLooksPage() {
  const { token } = useAdminAuth();
  const [looks, setLooks] = useState<CuratedLookRow[]>([]);
  const [products, setProducts] = useState<SimpleProduct[]>([]);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [hotspots, setHotspots] = useState<HotspotPin[]>([]);
  const [selectedPinIdx, setSelectedPinIdx] = useState<number | null>(null);
  const [imageUrl, setImageUrl] = useState('');
  const [title, setTitle] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [status, setStatus] = useState<'draft' | 'published'>('published');
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [mediaOpen, setMediaOpen] = useState(false);

  const loadData = useCallback(async () => {
    if (!token) return;
    const [looksRes, prodRes] = await Promise.all([
      apiFetch<CuratedLookRow[]>('/admin/cms/looks', { headers: { Authorization: `Bearer ${token}` } }),
      apiFetch<SimpleProduct[]>('/products?limit=100'),
    ]);
    setLooks(looksRes.data);
    setProducts(prodRes.data);
    if (looksRes.data.length > 0 && selectedId === null) {
      const first = looksRes.data[0];
      setSelectedId(first.id);
      setTitle(first.title);
      setSubtitle(first.subtitle || '');
      setImageUrl(first.imageUrl);
      setStatus(first.status);
      setHotspots(first.hotspots);
    }
  }, [token, selectedId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  function selectLook(l: CuratedLookRow) {
    setSelectedId(l.id);
    setTitle(l.title);
    setSubtitle(l.subtitle || '');
    setImageUrl(l.imageUrl);
    setStatus(l.status);
    setHotspots(l.hotspots);
    setSelectedPinIdx(null);
    setDirty(false);
  }

  function handleImageClick(e: MouseEvent<HTMLDivElement>) {
    const rect = e.currentTarget.getBoundingClientRect();
    const xPercent = Math.round(((e.clientX - rect.left) / rect.width) * 1000) / 10;
    const yPercent = Math.round(((e.clientY - rect.top) / rect.height) * 1000) / 10;

    if (selectedPinIdx !== null && hotspots[selectedPinIdx]) {
      setHotspots((prev) =>
        prev.map((h, i) => (i === selectedPinIdx ? { ...h, xPercent, yPercent } : h))
      );
    } else {
      const next: HotspotPin = {
        productId: null,
        fallbackHref: '/jewellery',
        label: `Piece ${hotspots.length + 1}`,
        xPercent,
        yPercent,
        displayOrder: hotspots.length,
      };
      setHotspots((prev) => [...prev, next]);
      setSelectedPinIdx(hotspots.length);
    }
    setDirty(true);
  }

  async function saveAll() {
    if (!token || !selectedId) return;
    setSaving(true);
    try {
      await apiFetch(`/admin/cms/looks/${selectedId}`, {
        method: 'PUT',
        headers: { Authorization: `Bearer ${token}` },
        body: JSON.stringify({ title, subtitle, imageUrl, status, isActive: status === 'published', displayOrder: 1 }),
      });
      await apiFetch(`/admin/cms/looks/${selectedId}/hotspots`, {
        method: 'PUT',
        headers: { Authorization: `Bearer ${token}` },
        body: JSON.stringify({ hotspots }),
      });
      setDirty(false);
      setToast('Curated look and hotspot pins saved.');
      window.setTimeout(() => setToast(null), 2600);
      await loadData();
    } finally {
      setSaving(false);
    }
  }

  async function createNewLook() {
    if (!token) return;
    const res = await apiFetch<CuratedLookRow>('/admin/cms/looks', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify({
        title: 'New Curated Look',
        subtitle: 'Explore jewellery pieces that define the look',
        imageUrl: '/images/calliro/curated-look.jpg',
        status: 'draft',
        isActive: false,
        displayOrder: looks.length + 1,
      }),
    });
    await loadData();
    selectLook({ ...res.data, hotspots: [] });
  }

  return (
    <AdminShell
      title="Curated Looks — Hotspot Pin Editor"
      actions={
        <PolarisButton size="sm" onClick={createNewLook}>
          <Plus className="h-3.5 w-3.5" /> New Look
        </PolarisButton>
      }
    >
      <SaveBar
        dirty={dirty}
        saving={saving}
        message="Unsaved hotspot pin changes"
        onDiscard={() => {
          const found = looks.find((l) => l.id === selectedId);
          if (found) selectLook(found);
        }}
        onSave={saveAll}
      />

      {toast && (
        <div className="mb-4 rounded-lg border border-[#0C5132]/20 bg-[#CDFEE1] px-4 py-2 text-[12.5px] font-medium text-[#0C5132]">
          {toast}
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[240px_1fr_320px]">
        {/* Look List */}
        <PolarisCard title="Saved Looks" padding={false}>
          <div className="divide-y divide-[#F1F1F1]">
            {looks.map((l) => (
              <button
                key={l.id}
                type="button"
                onClick={() => selectLook(l)}
                className={`flex w-full cursor-pointer items-center justify-between gap-2 px-3 py-3 text-left ${
                  l.id === selectedId ? 'bg-[#F1F1F1]' : 'hover:bg-[#FAFAFA]'
                }`}
              >
                <div className="min-w-0">
                  <p className="truncate text-[13px] font-medium text-[#1A1A1A]">{l.title}</p>
                  <p className="text-[11px] text-[#616161]">{l.hotspots.length} pins</p>
                </div>
                <StatusPill status={l.status} />
              </button>
            ))}
          </div>
        </PolarisCard>

        {/* Interactive Click-to-Pin Portrait */}
        <PolarisCard
          title="Click Portrait to Place / Move Pin"
          description={
            selectedPinIdx !== null
              ? `Editing pin "${hotspots[selectedPinIdx]?.label}". Click anywhere on the photo to reposition it.`
              : 'Click directly on the model’s finger, wrist, neck, or ear to add a new hotspot pin.'
          }
        >
          <div className="mx-auto max-w-[420px]">
            <div
              onClick={handleImageClick}
              className="relative aspect-[3/4] cursor-crosshair overflow-hidden rounded-2xl border border-[#E3E3E3] bg-[#F7F5F2] select-none"
            >
              {imageUrl && (
                <img src={imageUrl} alt={title} className="h-full w-full object-cover" draggable={false} />
              )}
              {hotspots.map((pin, idx) => {
                const active = idx === selectedPinIdx;
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedPinIdx(idx === selectedPinIdx ? null : idx);
                    }}
                    style={{ left: `${pin.xPercent}%`, top: `${pin.yPercent}%` }}
                    className={`absolute flex h-7 w-7 -translate-x-1/2 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border-2 text-[10px] font-bold shadow-md transition-transform ${
                      active
                        ? 'scale-110 border-white bg-[#1A1A1A] text-white'
                        : 'border-[#1A1A1A] bg-white/95 text-[#1A1A1A]'
                    }`}
                    title={`${pin.label} (${pin.xPercent}%, ${pin.yPercent}%)`}
                  >
                    {idx + 1}
                  </button>
                );
              })}
            </div>
          </div>
        </PolarisCard>

        {/* Right Inspector */}
        <div className="space-y-4">
          <PolarisCard title="Look Details">
            <div className="space-y-3 text-[12.5px]">
              <label className="block">
                <span className="mb-1 block font-medium text-[#303030]">Title</span>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => { setTitle(e.target.value); setDirty(true); }}
                  className="w-full rounded-lg border border-[#D4D4D4] px-3 py-1.5"
                />
              </label>
              <label className="block">
                <span className="mb-1 block font-medium text-[#303030]">Subtitle</span>
                <input
                  type="text"
                  value={subtitle}
                  onChange={(e) => { setSubtitle(e.target.value); setDirty(true); }}
                  className="w-full rounded-lg border border-[#D4D4D4] px-3 py-1.5"
                />
              </label>
              <div>
                <span className="mb-1 block font-medium text-[#303030]">Model Portrait URL</span>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={imageUrl}
                    onChange={(e) => { setImageUrl(e.target.value); setDirty(true); }}
                    className="flex-1 rounded-lg border border-[#D4D4D4] px-2.5 py-1.5"
                  />
                  <PolarisButton variant="secondary" size="sm" onClick={() => setMediaOpen(true)}>
                    Pick
                  </PolarisButton>
                </div>
              </div>
              <label className="block">
                <span className="mb-1 block font-medium text-[#303030]">Status</span>
                <select
                  value={status}
                  onChange={(e) => { setStatus(e.target.value as 'draft' | 'published'); setDirty(true); }}
                  className="w-full rounded-lg border border-[#D4D4D4] bg-white px-2.5 py-1.5"
                >
                  <option value="published">Published</option>
                  <option value="draft">Draft</option>
                </select>
              </label>
            </div>
          </PolarisCard>

          <PolarisCard title={`Hotspot Pins (${hotspots.length})`}>
            <div className="space-y-3 text-[12px]">
              {hotspots.map((pin, idx) => (
                <div
                  key={idx}
                  className={`rounded-lg border p-2.5 ${
                    idx === selectedPinIdx ? 'border-[#1A1A1A] bg-[#F6F6F7]' : 'border-[#E3E3E3]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => setSelectedPinIdx(idx)}
                      className="flex cursor-pointer items-center gap-1.5 font-semibold text-[#1A1A1A]"
                    >
                      <MapPin className="h-3.5 w-3.5" /> Pin {idx + 1} ({pin.xPercent}%, {pin.yPercent}%)
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setHotspots((prev) => prev.filter((_, i) => i !== idx));
                        setSelectedPinIdx(null);
                        setDirty(true);
                      }}
                      className="cursor-pointer text-[#616161] hover:text-[#C5283D]"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <input
                    type="text"
                    value={pin.label}
                    onChange={(e) => {
                      setHotspots((prev) => prev.map((h, i) => (i === idx ? { ...h, label: e.target.value } : h)));
                      setDirty(true);
                    }}
                    placeholder="Hover label (e.g. Diamond Ring)"
                    className="mt-2 w-full rounded border border-[#D4D4D4] px-2 py-1"
                  />
                  <select
                    value={pin.productId ?? ''}
                    onChange={(e) => {
                      const val = e.target.value ? Number(e.target.value) : null;
                      setHotspots((prev) => prev.map((h, i) => (i === idx ? { ...h, productId: val } : h)));
                      setDirty(true);
                    }}
                    className="mt-1.5 w-full rounded border border-[#D4D4D4] bg-white px-2 py-1"
                  >
                    <option value="">Link fallback category URL…</option>
                    {products.map((p) => (
                      <option key={p.id} value={p.id}>{p.name}</option>
                    ))}
                  </select>
                </div>
              ))}
              <PolarisButton className="w-full" onClick={saveAll} disabled={saving || !selectedId}>
                {saving ? 'Saving…' : 'Save Look & Pins'}
              </PolarisButton>
            </div>
          </PolarisCard>
        </div>
      </div>

      <MediaPickerModal
        open={mediaOpen}
        token={token}
        onClose={() => setMediaOpen(false)}
        onSelect={(url) => { setImageUrl(url); setDirty(true); }}
      />
    </AdminShell>
  );
}
