import { useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, Search, X } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import {
  SECTION_LIBRARY,
  type SectionLibraryEntry,
  type TemplateResourceOption,
} from '@/types/theme';

const CATEGORIES: SectionLibraryEntry['category'][] = [
  'Hero & Banners',
  'Merchandising',
  'Story & Editorial',
  'Trust & Conversion',
  'Custom',
];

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

  const grouped = useMemo(() => {
    const q = query.trim().toLowerCase();
    return CATEGORIES.map((cat) => ({
      cat,
      items: SECTION_LIBRARY.filter(
        (s) =>
          s.category === cat &&
          (!q ||
            s.label.toLowerCase().includes(q) ||
            s.description.toLowerCase().includes(q) ||
            s.category.toLowerCase().includes(q))
      ),
    })).filter((g) => g.items.length > 0);
  }, [query]);

  if (!open || typeof document === 'undefined') return null;

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Add section"
      className="fixed inset-0 z-[120] flex items-center justify-center bg-black/50 p-4 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[85vh] w-full max-w-2xl flex-col overflow-hidden rounded-xl border border-[#E3E3E3] bg-white shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-[#E8E8E8] px-5 py-4">
          <div>
            <h3 className="text-sm font-semibold text-[#202223]">Add Section</h3>
            <p className="text-[11px] text-[#6D7175]">
              Insert a reusable section instance anywhere in this template.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close section library"
            className="cursor-pointer rounded-full p-1 text-[#6D7175] hover:bg-[#F1F1F1] hover:text-[#202223]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="border-b border-[#E8E8E8] px-5 py-3">
          <div className="flex items-center gap-2 rounded-md border border-[#E3E3E3] bg-[#F7F7F8] px-3 py-2">
            <Search className="h-3.5 w-3.5 text-[#6D7175]" />
            <input
              autoFocus
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search sections (Hero, Blog, Rich Text, FAQ, Products)…"
              className="w-full bg-transparent text-xs text-[#202223] focus:outline-none"
            />
          </div>
        </div>

        <div className="no-scrollbar flex-1 space-y-5 overflow-y-auto p-5">
          {grouped.map(({ cat, items }) => (
            <div key={cat}>
              <p className="mb-2.5 text-[10px] font-semibold uppercase tracking-[0.1em] text-[#6D7175]">
                {cat}
              </p>
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {items.map((entry) => (
                  <button
                    key={entry.type}
                    type="button"
                    onClick={() => {
                      onPick(entry);
                      onClose();
                    }}
                    className="cursor-pointer rounded-lg border border-[#E3E3E3] bg-white p-3.5 text-left transition-colors hover:border-[#003049] hover:bg-[#FAF8F5]"
                  >
                    <p className="text-xs font-semibold text-[#202223]">{entry.label}</p>
                    <p className="mt-1 text-[11px] leading-snug text-[#6D7175]">
                      {entry.description}
                    </p>
                  </button>
                ))}
              </div>
            </div>
          ))}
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
        className="flex max-h-[85vh] w-full max-w-lg flex-col overflow-hidden rounded-xl border border-[#E3E3E3] bg-white shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-[#E8E8E8] px-5 py-4">
          <div>
            <h3 className="text-sm font-semibold text-[#202223]">
              Assign to &ldquo;{templateName}&rdquo;
            </h3>
            <p className="text-[11px] text-[#6D7175]">
              {isDefault
                ? 'Default template automatically covers every item not assigned to a custom template.'
                : 'Select which items should use this custom template.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close assignment modal"
            className="cursor-pointer rounded-full p-1 text-[#6D7175] hover:bg-[#F1F1F1]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="border-b border-[#E8E8E8] px-5 py-3">
          <div className="flex items-center gap-2 rounded-md border border-[#E3E3E3] bg-[#F7F7F8] px-3 py-2">
            <Search className="h-3.5 w-3.5 text-[#6D7175]" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search items…"
              className="w-full bg-transparent text-xs text-[#202223] focus:outline-none"
            />
          </div>
        </div>

        <div className="no-scrollbar flex-1 divide-y divide-[#F1F1F1] overflow-y-auto px-2 py-2">
          {filtered.map((item) => {
            const checked = isDefault || selected.includes(item.id);
            return (
              <label
                key={item.id}
                className={`flex items-center gap-3 rounded-md px-3 py-2.5 text-xs ${
                  isDefault ? 'opacity-80' : 'cursor-pointer hover:bg-[#FAF8F5]'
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
                    className="h-8 w-8 shrink-0 rounded bg-[#F6F3EE] object-cover"
                  />
                ) : (
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded bg-[#F1ECE5] text-[10px] font-semibold text-[#003049]">
                    {item.title.slice(0, 1).toUpperCase()}
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium text-[#202223]">{item.title}</p>
                  <p className="truncate text-[10.5px] text-[#6D7175]">/{item.slug}</p>
                </div>
                {checked && <Check className="h-3.5 w-3.5 text-[#003049]" />}
              </label>
            );
          })}
        </div>

        <div className="flex items-center justify-between border-t border-[#E8E8E8] bg-[#FAF8F5] px-5 py-3">
          <span className="tabular-nums text-[11px] text-[#6D7175]">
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
