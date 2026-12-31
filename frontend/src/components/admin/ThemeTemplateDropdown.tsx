import { useMemo, useState } from 'react';
import {
  Check,
  ChevronDown,
  FileText,
  FolderOpen,
  Home,
  LayoutTemplate,
  Package,
  Plus,
  Search,
  ShoppingBag,
  Trash2,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import type {
  TemplatesPayload,
  ThemeResourceType,
  ThemeTemplateSummary,
} from '@/types/theme';

const TYPE_META: Record<
  ThemeResourceType,
  { heading: string; unitPlural: string; icon: React.ComponentType<{ className?: string }>; creatable: boolean }
> = {
  global: { heading: 'Global Chrome', unitPlural: '', icon: LayoutTemplate, creatable: false },
  home: { heading: 'Home page', unitPlural: '', icon: Home, creatable: false },
  product: { heading: 'Products', unitPlural: 'products', icon: Package, creatable: true },
  collection: { heading: 'Collections', unitPlural: 'collections', icon: FolderOpen, creatable: true },
  page: { heading: 'Pages', unitPlural: 'pages', icon: FileText, creatable: true },
  blog: { heading: 'Blogs / Style Guide', unitPlural: 'articles', icon: LayoutTemplate, creatable: false },
  article: { heading: 'Blog Posts', unitPlural: 'articles', icon: LayoutTemplate, creatable: true },
  cart: { heading: 'Cart', unitPlural: '', icon: ShoppingBag, creatable: false },
  search: { heading: 'Search Results', unitPlural: '', icon: Search, creatable: false },
  checkout: { heading: 'Checkout', unitPlural: '', icon: ShoppingBag, creatable: false },
  auth: { heading: 'Sign In / Register', unitPlural: '', icon: FileText, creatable: false },
  account: { heading: 'Customer Account', unitPlural: '', icon: FileText, creatable: false },
  not_found: { heading: '404 Not Found', unitPlural: '', icon: LayoutTemplate, creatable: false },
};

const GROUP_ORDER: ThemeResourceType[] = [
  'global',
  'home',
  'collection',
  'product',
  'page',
  'blog',
  'article',
  'search',
  'cart',
  'checkout',
  'auth',
  'account',
  'not_found',
];

interface ThemeTemplateDropdownProps {
  templates: TemplatesPayload | null;
  activeTemplate: ThemeTemplateSummary | null;
  onSelect: (tmpl: ThemeTemplateSummary) => void;
  onCreate: (resourceType: 'product' | 'collection' | 'page' | 'article', name: string) => Promise<void>;
  onDelete: (tmpl: ThemeTemplateSummary) => Promise<void>;
}

export function ThemeTemplateDropdown({
  templates,
  activeTemplate,
  onSelect,
  onCreate,
  onDelete,
}: ThemeTemplateDropdownProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [createType, setCreateType] = useState<null | 'product' | 'collection' | 'page' | 'article'>(null);
  const [createName, setCreateName] = useState('');
  const [creating, setCreating] = useState(false);

  const ActiveIcon = activeTemplate ? TYPE_META[activeTemplate.resourceType]?.icon || Home : Home;

  const filteredGroups = useMemo(() => {
    if (!templates) return [];
    const q = query.trim().toLowerCase();
    return GROUP_ORDER.map((type) => {
      const items = (templates.grouped[type] || []).filter(
        (t) =>
          !q ||
          t.name.toLowerCase().includes(q) ||
          TYPE_META[type].heading.toLowerCase().includes(q)
      );
      return { type, items };
    }).filter((g) => g.items.length > 0 || (!q && TYPE_META[g.type].creatable));
  }, [templates, query]);

  async function handleCreateSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!createType || createName.trim().length < 2) return;
    setCreating(true);
    try {
      await onCreate(createType, createName.trim());
      setCreateType(null);
      setCreateName('');
      setOpen(false);
    } finally {
      setCreating(false);
    }
  }

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="inline-flex h-8 cursor-pointer items-center gap-2 rounded-md border border-[#E3E3E3] bg-white px-3 text-xs font-medium text-[#202223] shadow-xs transition-colors hover:border-[#BDBDBD] hover:bg-[#FAF8F5]"
      >
        <ActiveIcon className="h-3.5 w-3.5 text-[#003049]" />
        <span className="max-w-[160px] truncate">
          {activeTemplate ? activeTemplate.name : 'Home page'}
        </span>
        {activeTemplate && activeTemplate.assignedCount > 0 && (
          <span className="tabular-nums rounded bg-[#F1ECE5] px-1.5 py-0.5 text-[10px] font-semibold text-[#003049]">
            {activeTemplate.assignedCount}
          </span>
        )}
        <ChevronDown className={`h-3.5 w-3.5 text-[#6D7175] transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>

      {open && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => { setOpen(false); setCreateType(null); }} />
          <div className="fixed left-3 right-3 top-20 z-50 overflow-hidden rounded-lg border border-[#E3E3E3] bg-white shadow-xl sm:absolute sm:left-1/2 sm:right-auto sm:top-full sm:mt-2 sm:w-[310px] sm:-translate-x-1/2">
            <div className="border-b border-[#E8E8E8] p-2.5">
              <div className="flex items-center gap-2 rounded-md border border-[#E3E3E3] bg-[#F7F7F8] px-2.5 py-1.5">
                <Search className="h-3.5 w-3.5 text-[#6D7175]" />
                <input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search templates…"
                  className="w-full bg-transparent text-xs text-[#202223] focus:outline-none"
                />
              </div>
            </div>

            {createType ? (
              <form onSubmit={handleCreateSubmit} className="space-y-3 p-3.5">
                <p className="text-xs font-semibold text-[#202223]">
                  New {TYPE_META[createType].heading.replace(/s$/, '')} template
                </p>
                <input
                  autoFocus
                  required
                  minLength={2}
                  value={createName}
                  onChange={(e) => setCreateName(e.target.value)}
                  placeholder="e.g. Bridal Product"
                  className="w-full rounded-md border border-[#D4D4D4] px-3 py-2 text-xs focus:border-[#003049] focus:outline-none"
                />
                <div className="flex justify-end gap-2">
                  <Button type="button" variant="outline" size="sm" onClick={() => setCreateType(null)}>
                    Cancel
                  </Button>
                  <Button type="submit" variant="primary" size="sm" disabled={creating}>
                    {creating ? 'Creating…' : 'Create'}
                  </Button>
                </div>
              </form>
            ) : (
              <div className="no-scrollbar max-h-[380px] overflow-y-auto py-1.5">
                {filteredGroups.map(({ type, items }) => {
                  const meta = TYPE_META[type];
                  const Icon = meta.icon;
                  return (
                    <div key={type} className="border-b border-[#F1F1F1] py-1 last:border-b-0">
                      <div className="flex items-center gap-1.5 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.08em] text-[#6D7175]">
                        <Icon className="h-3 w-3" />
                        <span>{meta.heading}</span>
                      </div>

                      {items.map((t) => {
                        const isSelected = activeTemplate?.id === t.id;
                        const countLabel =
                          t.resourceType === 'home' || t.resourceType === 'cart'
                            ? null
                            : t.isDefault
                              ? `${t.assignedCount} ${meta.unitPlural}`
                              : `${t.assignedCount} assigned`;
                        return (
                          <div
                            key={t.id}
                            className={`group flex items-center justify-between gap-2 px-3 py-1.5 text-xs transition-colors ${
                              isSelected ? 'bg-[#FFFFFF] text-[#003049]' : 'text-[#202223] hover:bg-[#F7F7F8]'
                            }`}
                          >
                            <button
                              type="button"
                              onClick={() => {
                                onSelect(t);
                                setOpen(false);
                              }}
                              className="flex min-w-0 flex-1 cursor-pointer items-center gap-2 text-left"
                            >
                              <Check className={`h-3.5 w-3.5 shrink-0 ${isSelected ? 'opacity-100 text-[#003049]' : 'opacity-0'}`} />
                              <span className="truncate font-medium">{t.name}</span>
                              {t.hasDraftChanges && (
                                <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-amber-500" title="Unpublished draft changes" />
                              )}
                            </button>
                            <div className="flex shrink-0 items-center gap-1.5">
                              {countLabel && (
                                <span className="tabular-nums rounded bg-[#F1F1F1] px-1.5 py-0.5 text-[10px] text-[#5C5F62]">
                                  {countLabel}
                                </span>
                              )}
                              {!t.isDefault && (
                                <button
                                  type="button"
                                  title="Delete custom template"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    onDelete(t);
                                  }}
                                  className="cursor-pointer rounded p-0.5 text-[#8C9196] opacity-0 transition-opacity hover:bg-red-50 hover:text-red-700 group-hover:opacity-100"
                                >
                                  <Trash2 className="h-3 w-3" />
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })}

                      {meta.creatable && (
                        <button
                          type="button"
                          onClick={() => {
                            setCreateType(type as 'product' | 'collection' | 'page' | 'article');
                            setCreateName('');
                          }}
                          className="flex w-full cursor-pointer items-center gap-1.5 px-8 py-1.5 text-left text-[11px] font-medium text-[#003049] hover:bg-[#FAF8F5]"
                        >
                          <Plus className="h-3 w-3" />
                          Create template
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
