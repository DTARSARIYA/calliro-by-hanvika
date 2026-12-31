import { useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Check,
  Image as ImageIcon,
  Layers,
  LayoutGrid,
  LayoutTemplate,
  Search,
  Type,
  X,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import {
  SECTION_LIBRARY,
  type SectionLibraryEntry,
  type TemplateResourceOption,
} from '@/types/theme';

function MiniPreviewGraphic({ type }: { type: string }) {
  // Crisp Calliro #003049 / #FFFFFF miniature wireframes (zero blank gray boxes)
  if (type === 'hero' || type === 'editorial_banner') {
    return (
      <div className="flex h-36 w-full flex-col justify-end rounded-lg border border-[#DBE2E6] bg-[#003049] p-4 text-white">
        <div className="mb-1.5 h-2 w-16 rounded-full bg-white/40" />
        <div className="mb-1.5 h-4 w-44 rounded bg-white/90" />
        <div className="mb-3 h-2 w-32 rounded-full bg-white/50" />
        <div className="flex gap-2">
          <div className="h-5 w-20 rounded-full bg-white" />
          <div className="h-5 w-16 rounded-full border border-white/60" />
        </div>
      </div>
    );
  }
  if (type === 'diamond_shapes') {
    return (
      <div className="flex h-36 w-full flex-col items-center justify-center rounded-lg border border-[#DBE2E6] bg-white p-4">
        <div className="mb-3 h-3 w-36 rounded bg-[#003049]" />
        <div className="flex w-full items-center justify-between gap-2">
          <div className="h-5 w-5 shrink-0 rounded-full border border-[#003049]/30" />
          {[1, 2, 3, 4, 5].map((n) => (
            <div key={n} className="flex flex-1 flex-col items-center gap-1.5">
              <div className="aspect-square w-full rotate-45 rounded-[3px] border border-[#003049]/25 bg-[#F5F7F9]" />
              <div className="h-1.5 w-8 rounded-full bg-[#003049]/40" />
            </div>
          ))}
          <div className="h-5 w-5 shrink-0 rounded-full border border-[#003049]/30" />
        </div>
        <div className="mt-3 flex gap-1">
          <div className="h-1.5 w-5 rounded-full bg-[#003049]" />
          <div className="h-1.5 w-1.5 rounded-full bg-[#003049]/25" />
          <div className="h-1.5 w-1.5 rounded-full bg-[#003049]/25" />
        </div>
      </div>
    );
  }
  if (type === 'featured_products' || type === 'product_grid') {
    return (
      <div className="flex h-36 w-full flex-col justify-center rounded-lg border border-[#DBE2E6] bg-white p-3.5">
        <div className="mb-2.5 flex items-center justify-between">
          <div className="h-3 w-28 rounded bg-[#003049]" />
          <div className="flex gap-1.5">
            <div className="h-2.5 w-8 rounded-full bg-[#003049]/20" />
            <div className="h-2.5 w-8 rounded-full bg-[#003049]/20" />
          </div>
        </div>
        <div className="grid grid-cols-4 gap-2">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="rounded-md border border-[#DBE2E6] p-1">
              <div className="mb-1.5 aspect-[4/5] w-full rounded bg-[#F5F7F9]" />
              <div className="h-1.5 w-10 rounded bg-[#003049]/70" />
              <div className="mt-1 flex items-center justify-between">
                <div className="h-1.5 w-6 rounded bg-[#003049]/40" />
                <div className="h-3 w-3 rounded bg-[#003049]" />
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }
  if (type === 'collections' || type === 'curated_looks') {
    return (
      <div className="grid h-36 w-full grid-cols-2 overflow-hidden rounded-lg border border-[#DBE2E6] bg-white">
        <div className="flex flex-col justify-center gap-2 p-4">
          <div className="h-3 w-24 rounded bg-[#003049]" />
          <div className="h-2 w-full rounded bg-[#003049]/25" />
          <div className="h-2 w-4/5 rounded bg-[#003049]/25" />
          <div className="h-2 w-3/5 rounded bg-[#003049]/25" />
          <div className="mt-1 h-4 w-16 rounded-full bg-[#003049]" />
        </div>
        <div className="flex items-center justify-center bg-[#F5F7F9] p-3">
          <div className="h-full w-4/5 rounded-md border border-[#003049]/15 bg-[#003049]/10" />
        </div>
      </div>
    );
  }
  if (type === 'faq_accordion') {
    return (
      <div className="flex h-36 w-full flex-col justify-center gap-2 rounded-lg border border-[#DBE2E6] bg-white p-4">
        <div className="mb-1 h-3 w-28 rounded bg-[#003049]" />
        {[1, 2, 3].map((n) => (
          <div
            key={n}
            className="flex items-center justify-between border-b border-[#DBE2E6] pb-2"
          >
            <div className="h-2 w-40 rounded bg-[#003049]/60" />
            <div className="h-2.5 w-2.5 rounded-full bg-[#003049]/35" />
          </div>
        ))}
      </div>
    );
  }
  return (
    <div className="flex h-36 w-full flex-col items-center justify-center gap-2 rounded-lg border border-[#DBE2E6] bg-[#F5F7F9] p-4 text-center">
      <div className="h-3 w-32 rounded bg-[#003049]" />
      <div className="h-2 w-48 rounded bg-[#003049]/35" />
      <div className="h-2 w-36 rounded bg-[#003049]/25" />
      <div className="mt-1 h-5 w-20 rounded-full bg-[#003049]" />
    </div>
  );
}

function entryIcon(cat: SectionLibraryEntry['category']) {
  if (cat === 'Hero & Banners') return ImageIcon;
  if (cat === 'Merchandising') return LayoutGrid;
  if (cat === 'Story & Editorial') return Type;
  if (cat === 'Custom') return Layers;
  return Layers;
}

export function ThemeSectionLibraryModal({
  open,
  onClose,
  onPick,
}: {
  open: boolean;
  onClose: () => void;
  onPick: (entry: SectionLibraryEntry) => void;
}) {
  const [query, setQuery] = useState('');
  const [tab, setTab] = useState<'sections' | 'apps'>('sections');
  const [hovered, setHovered] = useState<SectionLibraryEntry | null>(
    SECTION_LIBRARY[0] || null
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return SECTION_LIBRARY.filter(
      (s) =>
        !q ||
        s.label.toLowerCase().includes(q) ||
        s.description.toLowerCase().includes(q) ||
        s.category.toLowerCase().includes(q)
    );
  }, [query]);

  const activeEntry = hovered || filtered[0] || SECTION_LIBRARY[0];

  if (!open || typeof document === 'undefined') return null;

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Add section"
      className="fixed inset-0 z-[120] flex items-end justify-center bg-black/40 p-0 backdrop-blur-[1px] sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex h-[90vh] max-h-[90vh] w-full max-w-[700px] flex-col overflow-hidden rounded-t-2xl border border-[#DBE2E6] bg-white shadow-2xl sm:h-[480px] sm:max-h-[88vh] sm:flex-row sm:rounded-xl"
      >
        {/* Left column: Search + Tabs + Scrollable Section List */}
        <div className="flex max-h-[50%] w-full shrink-0 flex-col border-b border-[#DBE2E6] bg-white sm:max-h-none sm:w-[260px] sm:border-b-0 sm:border-r">
          <div className="border-b border-[#DBE2E6] p-3">
            <div className="flex items-center gap-2 rounded-md border border-[#2563EB] bg-white px-2.5 py-1.5 shadow-xs">
              <Search className="h-3.5 w-3.5 text-[#527283]" />
              <input
                autoFocus
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search sections"
                className="w-full bg-transparent text-xs text-[#002235] focus:outline-none"
              />
            </div>
            <div className="mt-2.5 grid grid-cols-2 rounded-md bg-[#F5F7F9] p-0.5 text-[11px] font-medium">
              <button
                type="button"
                onClick={() => setTab('sections')}
                className={`cursor-pointer rounded-[5px] py-1 transition-colors ${
                  tab === 'sections'
                    ? 'bg-white text-[#003049] shadow-xs'
                    : 'text-[#527283] hover:text-[#003049]'
                }`}
              >
                Sections
              </button>
              <button
                type="button"
                onClick={() => setTab('apps')}
                className={`cursor-pointer rounded-[5px] py-1 transition-colors ${
                  tab === 'apps'
                    ? 'bg-white text-[#003049] shadow-xs'
                    : 'text-[#527283] hover:text-[#003049]'
                }`}
              >
                Apps
              </button>
            </div>
          </div>

          <div className="no-scrollbar flex-1 overflow-y-auto p-2">
            {tab === 'sections' ? (
              filtered.map((entry) => {
                const Icon = entryIcon(entry.category);
                const isActive = activeEntry?.type === entry.type;
                return (
                  <button
                    key={entry.type}
                    type="button"
                    onMouseEnter={() => setHovered(entry)}
                    onFocus={() => setHovered(entry)}
                    onClick={() => {
                      onPick(entry);
                      onClose();
                    }}
                    className={`flex w-full cursor-pointer items-center gap-2.5 rounded-md px-2.5 py-2 text-left text-xs transition-colors ${
                      isActive
                        ? 'bg-[#2563EB]/10 font-semibold text-[#003049]'
                        : 'text-[#002235] hover:bg-[#F5F7F9]'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5 shrink-0 text-[#003049]" />
                    <span className="truncate">{entry.label}</span>
                  </button>
                );
              })
            ) : (
              <div className="p-3 text-xs text-[#527283]">
                <LayoutTemplate className="mb-2 h-5 w-5 text-[#003049]/60" />
                <p className="font-medium text-[#003049]">Calliro Built-In Embeds</p>
                <p className="mt-1 text-[11px] leading-relaxed">
                  Wishlist, Verified Reviews, Video Appointments, and WhatsApp Concierge are managed in Theme Settings.
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Right column: Live Miniature Preview Pane */}
        <div className="flex flex-1 flex-col bg-[#F5F7F9]">
          <div className="flex items-center justify-between border-b border-[#DBE2E6] bg-white px-4 py-2.5">
            <span className="text-[11px] font-semibold uppercase tracking-[0.1em] text-[#527283]">
              {activeEntry?.category || 'Preview'}
            </span>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close section library"
              className="cursor-pointer rounded-full p-1 text-[#527283] hover:bg-[#F5F7F9] hover:text-[#003049]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="flex flex-1 flex-col items-center justify-center p-6">
            {activeEntry && (
              <div className="w-full max-w-[340px] space-y-4">
                <MiniPreviewGraphic type={activeEntry.type} />
                <div>
                  <h3 className="text-sm font-semibold text-[#003049]">
                    {activeEntry.label}
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-[#527283]">
                    {activeEntry.description}
                  </p>
                </div>
                <Button
                  type="button"
                  variant="primary"
                  size="sm"
                  onClick={() => {
                    onPick(activeEntry);
                    onClose();
                  }}
                >
                  Add {activeEntry.label}
                </Button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}

export function ThemeAssignResourcesModal({
  open,
  onClose,
  templateName,
  resources,
  assignedIds,
  isDefault,
  onSave,
}: {
  open: boolean;
  onClose: () => void;
  templateName: string;
  resources: TemplateResourceOption[];
  assignedIds: number[];
  isDefault: boolean;
  onSave: (nextIds: number[]) => Promise<void>;
}) {
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState<number[]>(assignedIds);
  const [saving, setSaving] = useState(false);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return resources.filter(
      (r) => !q || r.title.toLowerCase().includes(q) || r.slug.toLowerCase().includes(q)
    );
  }, [resources, query]);

  if (!open || typeof document === 'undefined') return null;

  function toggle(id: number) {
    setSelected((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  }

  async function handleSave() {
    setSaving(true);
    try {
      await onSave(selected);
      onClose();
    } finally {
      setSaving(false);
    }
  }

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Assign resources to template"
      className="fixed inset-0 z-[120] flex items-center justify-center bg-black/50 p-4 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[85vh] w-full max-w-lg flex-col overflow-hidden rounded-xl border border-[#DBE2E6] bg-white shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-[#DBE2E6] px-5 py-4">
          <div>
            <h3 className="text-sm font-semibold text-[#002235]">
              Assign to &ldquo;{templateName}&rdquo;
            </h3>
            <p className="text-[11px] text-[#527283]">
              {isDefault
                ? 'Default template automatically covers every item not assigned to a custom template.'
                : 'Select which items should use this custom template.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close assignment modal"
            className="cursor-pointer rounded-full p-1 text-[#527283] hover:bg-[#F5F7F9]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="border-b border-[#DBE2E6] px-5 py-3">
          <div className="flex items-center gap-2 rounded-md border border-[#DBE2E6] bg-[#F5F7F9] px-3 py-2">
            <Search className="h-3.5 w-3.5 text-[#527283]" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search items…"
              className="w-full bg-transparent text-xs text-[#002235] focus:outline-none"
            />
          </div>
        </div>

        <div className="no-scrollbar flex-1 divide-y divide-[#F5F7F9] overflow-y-auto px-2 py-2">
          {filtered.map((item) => {
            const checked = isDefault || selected.includes(item.id);
            return (
              <label
                key={item.id}
                className={`flex items-center gap-3 rounded-md px-3 py-2.5 text-xs ${
                  isDefault ? 'opacity-80' : 'cursor-pointer hover:bg-[#F5F7F9]'
                }`}
              >
                <input
                  type="checkbox"
                  disabled={isDefault}
                  checked={checked}
                  onChange={() => toggle(item.id)}
                  className="h-4 w-4 accent-[#003049]"
                />
                {item.thumbnail ? (
                  <img
                    src={item.thumbnail}
                    alt={item.title}
                    className="h-8 w-8 shrink-0 rounded bg-[#F5F7F9] object-cover"
                  />
                ) : (
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded bg-[#F5F7F9] text-[10px] font-semibold text-[#003049]">
                    {item.title.slice(0, 1).toUpperCase()}
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium text-[#002235]">{item.title}</p>
                  <p className="truncate text-[10.5px] text-[#527283]">/{item.slug}</p>
                </div>
                {checked && <Check className="h-3.5 w-3.5 text-[#003049]" />}
              </label>
            );
          })}
        </div>

        <div className="flex items-center justify-between border-t border-[#DBE2E6] bg-[#F5F7F9] px-5 py-3">
          <span className="tabular-nums text-[11px] text-[#527283]">
            {isDefault ? `${resources.length} total items` : `${selected.length} selected`}
          </span>
          <div className="flex gap-2">
            <Button type="button" variant="outline" size="sm" onClick={onClose}>
              Close
            </Button>
            {!isDefault && (
              <Button type="button" variant="primary" size="sm" disabled={saving} onClick={handleSave}>
                {saving ? 'Saving…' : 'Save Assignments'}
              </Button>
            )}
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}
