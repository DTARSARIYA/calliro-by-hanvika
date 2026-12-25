import { useCallback, useEffect, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Eye,
  EyeOff,
  Monitor,
  Plus,
  Smartphone,
  Tablet,
  Trash2,
} from 'lucide-react';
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

interface ThemeSection {
  id: string;
  type: string;
  label: string;
  visible: boolean;
  eyebrow?: string;
  heading?: string;
  body?: string;
  ctaLabel?: string;
  ctaHref?: string;
  mediaUrl?: string;
  background?: 'white' | 'ivory' | 'heritage';
}

const DEFAULT_SECTIONS: ThemeSection[] = [
  { id: 'sec-hero', type: 'hero', label: 'Hero Slideshow', visible: true, eyebrow: 'Lab-Grown Fine Jewellery', heading: 'Crafted for Timeless Moments', body: 'Certified lab-grown diamond jewellery with clear INR pricing.', ctaLabel: 'Explore Collection', ctaHref: '/jewellery', background: 'ivory' },
  { id: 'sec-categories', type: 'categories', label: 'Category Showcase', visible: true, heading: 'Shop Diamond Jewellery Online', background: 'white' },
  { id: 'sec-collections', type: 'collections', label: 'Signature Collections', visible: true, heading: 'Signature Collections', background: 'white' },
  { id: 'sec-shapes', type: 'diamond_shapes', label: 'Diamond Shapes & Cuts', visible: true, heading: 'Shop by Diamond Shape', background: 'ivory' },
  { id: 'sec-looks', type: 'curated_looks', label: 'Curated Diamond Looks', visible: true, heading: 'Curated Diamond Looks For You', body: 'Explore jewellery pieces that define the look', background: 'white' },
  { id: 'sec-featured', type: 'featured_products', label: 'Featured Products', visible: true, heading: 'Featured Pieces', background: 'white' },
  { id: 'sec-promises', type: 'brand_promises', label: 'Trust Promises Strip', visible: true, heading: 'Our Promises', background: 'ivory' },
];

const ADDABLE_TYPES = [
  { type: 'editorial_banner', label: 'Editorial Image + Text' },
  { type: 'spotlight_banner', label: 'Bridal / Spotlight Banner' },
  { type: 'featured_products', label: 'Featured Product Carousel' },
  { type: 'newsletter', label: 'Newsletter Signup' },
  { type: 'style_guide', label: 'Style Guide Highlights' },
];

export default function ThemeCustomizerPage() {
  const { token } = useAdminAuth();
  const [sections, setSections] = useState<ThemeSection[]>(DEFAULT_SECTIONS);
  const [selectedId, setSelectedId] = useState<string>('sec-hero');
  const [viewport, setViewport] = useState<'desktop' | 'tablet' | 'mobile'>('desktop');
  const [dirty, setDirty] = useState(false);
  const [hasDraftChanges, setHasDraftChanges] = useState(false);
  const [saving, setSaving] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [mediaOpen, setMediaOpen] = useState(false);
  const [addOpen, setAddOpen] = useState(false);

  const loadTheme = useCallback(async () => {
    if (!token) return;
    try {
      const res = await apiFetch<{ draft: ThemeSection[]; published: ThemeSection[]; hasDraftChanges: boolean }>(
        '/admin/cms/theme/home',
        { headers: { Authorization: `Bearer ${token}` } }
      );
      if (res.data.draft && res.data.draft.length > 0) {
        setSections(res.data.draft);
        setSelectedId(res.data.draft[0].id);
      }
      setHasDraftChanges(res.data.hasDraftChanges);
    } catch {
      // Keep starter defaults visible until saved
    }
  }, [token]);

  useEffect(() => {
    loadTheme();
  }, [loadTheme]);

  const selected = sections.find((s) => s.id === selectedId) || sections[0] || null;

  function notify(msg: string) {
    setToast(msg);
    window.setTimeout(() => setToast(null), 2600);
  }

  function updateSelected(patch: Partial<ThemeSection>) {
    if (!selected) return;
    setSections((prev) => prev.map((s) => (s.id === selected.id ? { ...s, ...patch } : s)));
    setDirty(true);
  }

  function moveSection(idx: number, dir: -1 | 1) {
    const target = idx + dir;
    if (target < 0 || target >= sections.length) return;
    const copy = [...sections];
    const [item] = copy.splice(idx, 1);
    copy.splice(target, 0, item);
    setSections(copy);
    setDirty(true);
  }

  function addSection(type: string, label: string) {
    const id = `sec-${Date.now()}`;
    setSections((prev) => [
      ...prev,
      { id, type, label, visible: true, heading: label, background: 'white' },
    ]);
    setSelectedId(id);
    setAddOpen(false);
    setDirty(true);
  }

  function removeSection(id: string) {
    setSections((prev) => prev.filter((s) => s.id !== id));
    setDirty(true);
  }

  async function saveDraft() {
    if (!token) return;
    setSaving(true);
    try {
      await apiFetch('/admin/cms/theme/home', {
        method: 'PUT',
        headers: { Authorization: `Bearer ${token}` },
        body: JSON.stringify({ sections }),
      });
      setDirty(false);
      setHasDraftChanges(true);
      notify('Draft saved. Live storefront is unchanged until published.');
    } finally {
      setSaving(false);
    }
  }

  async function publishLive() {
    if (!token) return;
    setPublishing(true);
    try {
      if (dirty) {
        await apiFetch('/admin/cms/theme/home', {
          method: 'PUT',
          headers: { Authorization: `Bearer ${token}` },
          body: JSON.stringify({ sections }),
        });
      }
      await apiFetch('/admin/cms/theme/home/publish', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });
      setDirty(false);
      setHasDraftChanges(false);
      notify('Theme published live.');
    } finally {
      setPublishing(false);
    }
  }

  async function discardChanges() {
    if (!token) return;
    await apiFetch('/admin/cms/theme/home/discard', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
    });
    setDirty(false);
    await loadTheme();
    notify('Draft reverted to published version.');
  }

  const previewWidth =
    viewport === 'mobile' ? 'max-w-[390px]' : viewport === 'tablet' ? 'max-w-[768px]' : 'w-full';

  return (
    <AdminShell
      title="Theme Customizer"
      actions={
        <div className="flex items-center gap-2">
          <StatusPill
            status={dirty || hasDraftChanges ? 'pending' : 'published'}
            label={dirty || hasDraftChanges ? 'Draft Changes' : 'Published Live'}
          />
          <PolarisButton size="sm" onClick={publishLive} disabled={publishing}>
            {publishing ? 'Publishing…' : 'Publish Live'}
          </PolarisButton>
        </div>
      }
    >
      <SaveBar
        dirty={dirty}
        saving={saving}
        message="Unsaved theme draft changes"
        onDiscard={discardChanges}
        onSave={saveDraft}
      />

      {toast && (
        <div className="mb-4 rounded-lg border border-[#0C5132]/20 bg-[#CDFEE1] px-4 py-2 text-[12.5px] font-medium text-[#0C5132]">
          {toast}
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[270px_1fr_300px]">
        {/* LEFT PANEL — Section Tree */}
        <PolarisCard
          title="Homepage Sections"
          padding={false}
          action={
            <button
              type="button"
              onClick={() => setAddOpen((p) => !p)}
              className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-[#D4D4D4] px-2 py-1 text-[11px] font-medium text-[#1A1A1A] hover:bg-[#F6F6F7]"
            >
              <Plus className="h-3 w-3" /> Add
            </button>
          }
        >
          {addOpen && (
            <div className="border-b border-[#EFEFEF] bg-[#FAFAFA] p-2.5">
              <p className="mb-1.5 text-[10.5px] font-semibold uppercase tracking-[0.06em] text-[#616161]">
                Insert Section
              </p>
              <div className="space-y-1">
                {ADDABLE_TYPES.map((t) => (
                  <button
                    key={t.type}
                    type="button"
                    onClick={() => addSection(t.type, t.label)}
                    className="block w-full cursor-pointer rounded-md px-2.5 py-1.5 text-left text-[12px] text-[#1A1A1A] hover:bg-[#EBEBEB]"
                  >
                    + {t.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="divide-y divide-[#F1F1F1]">
            {sections.map((sec, idx) => {
              const isSel = sec.id === selected?.id;
              return (
                <div
                  key={sec.id}
                  onClick={() => setSelectedId(sec.id)}
                  className={`flex cursor-pointer items-center justify-between gap-2 px-3 py-2.5 transition-colors ${
                    isSel ? 'bg-[#F1F1F1]' : 'hover:bg-[#FAFAFA]'
                  }`}
                >
                  <div className="min-w-0">
                    <p className={`truncate text-[12.5px] font-medium ${sec.visible ? 'text-[#1A1A1A]' : 'text-[#8A8A8A] line-through'}`}>
                      {sec.label}
                    </p>
                    <p className="text-[10.5px] text-[#616161]">{sec.type.replace(/_/g, ' ')}</p>
                  </div>
                  <div className="flex shrink-0 items-center gap-0.5" onClick={(e) => e.stopPropagation()}>
                    <button
                      type="button"
                      onClick={() => moveSection(idx, -1)}
                      aria-label="Move up"
                      className="cursor-pointer rounded p-1 text-[#616161] hover:bg-[#E3E3E3]"
                    >
                      <ArrowUp className="h-3 w-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() => moveSection(idx, 1)}
                      aria-label="Move down"
                      className="cursor-pointer rounded p-1 text-[#616161] hover:bg-[#E3E3E3]"
                    >
                      <ArrowDown className="h-3 w-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setSections((prev) =>
                          prev.map((s) => (s.id === sec.id ? { ...s, visible: !s.visible } : s))
                        );
                        setDirty(true);
                      }}
                      aria-label="Toggle visibility"
                      className="cursor-pointer rounded p-1 text-[#616161] hover:bg-[#E3E3E3]"
                    >
                      {sec.visible ? <Eye className="h-3 w-3" /> : <EyeOff className="h-3 w-3" />}
                    </button>
                    <button
                      type="button"
                      onClick={() => removeSection(sec.id)}
                      aria-label="Remove section"
                      className="cursor-pointer rounded p-1 text-[#616161] hover:bg-[#FEE8EB] hover:text-[#C5283D]"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </PolarisCard>

        {/* CENTER — Embedded Live Storefront Preview */}
        <PolarisCard
          title="Live Preview"
          padding={false}
          action={
            <div className="flex items-center rounded-lg border border-[#E3E3E3] bg-[#F6F6F7] p-0.5">
              {(
                [
                  { id: 'desktop', icon: Monitor },
                  { id: 'tablet', icon: Tablet },
                  { id: 'mobile', icon: Smartphone },
                ] as const
              ).map((v) => {
                const Icon = v.icon;
                return (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() => setViewport(v.id)}
                    aria-label={`${v.id} preview`}
                    className={`cursor-pointer rounded-md p-1.5 ${
                      viewport === v.id ? 'bg-white text-[#1A1A1A] shadow-sm' : 'text-[#616161]'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                  </button>
                );
              })}
            </div>
          }
        >
          <div className="flex justify-center bg-[#E8E8E8] p-3">
            <div className={`overflow-hidden rounded-lg border border-[#D4D4D4] bg-white shadow-sm transition-all ${previewWidth}`}>
              <iframe
                title="Calliro Storefront Preview"
                src="/"
                className="h-[620px] w-full border-0"
              />
            </div>
          </div>
        </PolarisCard>

        {/* RIGHT PANEL — Inspector */}
        <PolarisCard title={selected ? selected.label : 'Section Settings'}>
          {!selected ? (
            <p className="text-[12.5px] text-[#616161]">Select a section from the left tree to edit.</p>
          ) : (
            <div className="space-y-3.5 text-[12.5px]">
              <label className="block">
                <span className="mb-1 block font-medium text-[#303030]">Eyebrow</span>
                <input
                  type="text"
                  value={selected.eyebrow || ''}
                  onChange={(e) => updateSelected({ eyebrow: e.target.value })}
                  className="w-full rounded-lg border border-[#D4D4D4] px-3 py-1.5 focus:border-[#1A1A1A] focus:outline-none"
                />
              </label>

              <label className="block">
                <span className="mb-1 block font-medium text-[#303030]">Heading</span>
                <input
                  type="text"
                  value={selected.heading || ''}
                  onChange={(e) => updateSelected({ heading: e.target.value })}
                  className="w-full rounded-lg border border-[#D4D4D4] px-3 py-1.5 focus:border-[#1A1A1A] focus:outline-none"
                />
              </label>

              <label className="block">
                <span className="mb-1 block font-medium text-[#303030]">Body Copy</span>
                <textarea
                  rows={3}
                  value={selected.body || ''}
                  onChange={(e) => updateSelected({ body: e.target.value })}
                  className="w-full rounded-lg border border-[#D4D4D4] px-3 py-1.5 focus:border-[#1A1A1A] focus:outline-none"
                />
              </label>

              <div className="grid grid-cols-2 gap-2">
                <label className="block">
                  <span className="mb-1 block font-medium text-[#303030]">Button Text</span>
                  <input
                    type="text"
                    value={selected.ctaLabel || ''}
                    onChange={(e) => updateSelected({ ctaLabel: e.target.value })}
                    className="w-full rounded-lg border border-[#D4D4D4] px-2.5 py-1.5 focus:border-[#1A1A1A] focus:outline-none"
                  />
                </label>
                <label className="block">
                  <span className="mb-1 block font-medium text-[#303030]">Button Link</span>
                  <input
                    type="text"
                    value={selected.ctaHref || ''}
                    onChange={(e) => updateSelected({ ctaHref: e.target.value })}
                    className="w-full rounded-lg border border-[#D4D4D4] px-2.5 py-1.5 focus:border-[#1A1A1A] focus:outline-none"
                  />
                </label>
              </div>

              <div>
                <span className="mb-1 block font-medium text-[#303030]">Media Asset</span>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={selected.mediaUrl || ''}
                    onChange={(e) => updateSelected({ mediaUrl: e.target.value })}
                    placeholder="/images/calliro/..."
                    className="flex-1 rounded-lg border border-[#D4D4D4] px-2.5 py-1.5 focus:border-[#1A1A1A] focus:outline-none"
                  />
                  <PolarisButton variant="secondary" size="sm" onClick={() => setMediaOpen(true)}>
                    Pick
                  </PolarisButton>
                </div>
              </div>

              <label className="block">
                <span className="mb-1 block font-medium text-[#303030]">Band Background</span>
                <select
                  value={selected.background || 'white'}
                  onChange={(e) => updateSelected({ background: e.target.value as 'white' | 'ivory' | 'heritage' })}
                  className="w-full rounded-lg border border-[#D4D4D4] bg-white px-2.5 py-1.5 focus:border-[#1A1A1A] focus:outline-none"
                >
                  <option value="white">Crisp White (#FFFFFF)</option>
                  <option value="ivory">Warm Ivory (#F6F1E5)</option>
                  <option value="heritage">Heritage Espresso (#5A413F)</option>
                </select>
              </label>

              <PolarisButton className="w-full" onClick={saveDraft} disabled={saving || !dirty}>
                {saving ? 'Saving Draft…' : 'Save Draft'}
              </PolarisButton>
            </div>
          )}
        </PolarisCard>
      </div>

      <MediaPickerModal
        open={mediaOpen}
        token={token}
        onClose={() => setMediaOpen(false)}
        onSelect={(url) => updateSelected({ mediaUrl: url })}
      />
    </AdminShell>
  );
}
