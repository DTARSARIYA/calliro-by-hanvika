import { useCallback, useEffect, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  ExternalLink,
  Eye,
  EyeOff,
  Plus,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import { AdminShell } from '@/components/admin/AdminShell';
import {
  ConfirmDialog,
  PolarisButton,
  PolarisCard,
  SaveBar,
  StatusPill,
} from '@/components/admin/AdminPrimitives';
import { useAdminAuth } from '@/context/AdminAuthContext';
import { apiFetch } from '@/lib/api';

interface NavLinkItem {
  id: string;
  label: string;
  href: string;
  hidden?: boolean;
  newTab?: boolean;
  badge?: string;
}

interface NavMenuRow {
  menuKey: string;
  title: string;
  items: NavLinkItem[];
  isActive: boolean;
}

const FRIENDLY_LOCATION: Record<string, string> = {
  main_header: 'Desktop & Mobile Header',
  announcement_bar: 'Top Bar Rotator',
  footer_col_1: 'Footer Column 1',
  footer_col_2: 'Footer Column 2',
};

const MEGA_MENU_PATHS = new Set([
  '/jewelry/solitaires',
  '/jewelry/earrings',
  '/jewelry/necklaces',
]);

const CANONICAL_OPTIONS = [
  { label: 'All Jewellery', href: '/jewelry' },
  { label: 'Solitaires', href: '/jewelry/solitaires' },
  { label: 'Engagement Rings', href: '/jewelry/engagement-rings' },
  { label: 'Cocktail Rings', href: '/jewelry/cocktail-rings' },
  { label: 'Earrings', href: '/jewelry/earrings' },
  { label: 'Necklaces', href: '/jewelry/necklaces' },
  { label: 'Bracelets', href: '/jewelry/bracelets' },
  { label: 'Pendants', href: '/jewelry/pendants' },
  { label: 'Mangalsutras', href: '/jewelry/mangalsutras' },
  { label: 'Style Guide', href: '/style-guide' },
  { label: 'Book a Visit', href: '/appointments' },
  { label: 'Custom Ring Studio', href: '/custom-ring-builder' },
  { label: 'Certificates Vault', href: '/account/certificates' },
  { label: 'About Calliro', href: '/about' },
  { label: 'Contact Us', href: '/contact' },
  { label: 'Track Order', href: '/track-order' },
];

const DEFAULT_BY_KEY: Record<string, NavLinkItem[]> = {
  main_header: [
    { id: 'nav-1', label: 'All Jewellery', href: '/jewelry' },
    { id: 'nav-2', label: 'Solitaires', href: '/jewelry/solitaires' },
    { id: 'nav-3', label: 'Engagement Rings', href: '/jewelry/engagement-rings' },
    { id: 'nav-4', label: 'Cocktail Rings', href: '/jewelry/cocktail-rings' },
    { id: 'nav-5', label: 'Earrings', href: '/jewelry/earrings' },
    { id: 'nav-6', label: 'Necklaces', href: '/jewelry/necklaces' },
    { id: 'nav-7', label: 'Bracelets', href: '/jewelry/bracelets' },
    { id: 'nav-8', label: 'Pendants', href: '/jewelry/pendants' },
    { id: 'nav-9', label: 'Mangalsutras', href: '/jewelry/mangalsutras' },
    { id: 'nav-10', label: 'Style Guide', href: '/style-guide' },
  ],
};

export default function AdminNavigationPage() {
  const { token } = useAdminAuth();
  const [menus, setMenus] = useState<NavMenuRow[]>([]);
  const [selectedKey, setSelectedKey] = useState<string>('main_header');
  const [items, setItems] = useState<NavLinkItem[]>([]);
  const [title, setTitle] = useState('');
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [pendingSwitch, setPendingSwitch] = useState<NavMenuRow | null>(null);

  const load = useCallback(async () => {
    if (!token) return;
    const res = await apiFetch<NavMenuRow[]>('/admin/cms/menus', {
      headers: { Authorization: `Bearer ${token}` },
    });
    setMenus(res.data);
    const active = res.data.find((m) => m.menuKey === selectedKey) || res.data[0];
    if (active) {
      setSelectedKey(active.menuKey);
      setTitle(active.title);
      setItems(active.items || []);
    }
  }, [token, selectedKey]);

  useEffect(() => {
    load();
  }, [load]);

  function applySelect(m: NavMenuRow) {
    setSelectedKey(m.menuKey);
    setTitle(m.title);
    setItems(m.items || []);
    setDirty(false);
    setErr(null);
  }

  function handleMenuClick(m: NavMenuRow) {
    if (m.menuKey === selectedKey) return;
    if (dirty) {
      setPendingSwitch(m);
    } else {
      applySelect(m);
    }
  }

  function move(idx: number, dir: -1 | 1) {
    const target = idx + dir;
    if (target < 0 || target >= items.length) return;
    const copy = [...items];
    const [row] = copy.splice(idx, 1);
    copy.splice(target, 0, row);
    setItems(copy);
    setDirty(true);
  }

  function updateItem(idx: number, patch: Partial<NavLinkItem>) {
    setItems((prev) => prev.map((it, i) => (i === idx ? { ...it, ...patch } : it)));
    setDirty(true);
  }

  async function saveMenu() {
    if (!token) return;
    setErr(null);
    const invalid = items.find((i) => !i.label.trim() || !/^(\/|https?:\/\/)/i.test(i.href.trim()));
    if (invalid) {
      setErr('Every menu item must have a label and a valid URL starting with "/", "http://", or "https://".');
      return;
    }
    setSaving(true);
    try {
      await apiFetch(`/admin/cms/menus/${selectedKey}`, {
        method: 'PUT',
        headers: { Authorization: `Bearer ${token}` },
        body: JSON.stringify({ title: title.trim() || 'Navigation Menu', items, isActive: true }),
      });
      setDirty(false);
      setToast('Navigation menu saved.');
      window.setTimeout(() => setToast(null), 2600);
      await load();
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Unable to save menu.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <AdminShell
      title="Navigation Menus"
      actions={
        <div className="flex items-center gap-2">
          <StatusPill status={dirty ? 'pending' : 'active'} label={dirty ? 'Unsaved changes' : 'Saved'} />
          <PolarisButton size="sm" disabled={saving || !dirty} onClick={saveMenu}>
            {saving ? 'Saving…' : 'Save Menu'}
          </PolarisButton>
        </div>
      }
    >
      <SaveBar
        dirty={dirty}
        saving={saving}
        message={`Unsaved changes to "${title}"`}
        onDiscard={() => {
          const found = menus.find((m) => m.menuKey === selectedKey);
          if (found) applySelect(found);
        }}
        onSave={saveMenu}
      />

      {toast && (
        <div className="mb-4 rounded-lg border border-[#0C5132]/20 bg-[#CDFEE1] px-4 py-2 text-[12.5px] font-medium text-[#0C5132]">
          {toast}
        </div>
      )}
      {err && (
        <div className="mb-4 rounded-lg bg-[#FEE8EB] px-4 py-2 text-[12.5px] text-[#8E1F2E]">{err}</div>
      )}

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[260px_1fr]">
        {/* Friendly Locations List */}
        <PolarisCard title="Storefront Locations" padding={false}>
          <div className="divide-y divide-[#F1F1F1]">
            {menus.map((m) => (
              <button
                key={m.menuKey}
                type="button"
                onClick={() => handleMenuClick(m)}
                className={`flex w-full cursor-pointer flex-col px-4 py-3 text-left transition-colors ${
                  m.menuKey === selectedKey ? 'bg-[#F1F1F1]' : 'hover:bg-[#FAFAFA]'
                }`}
              >
                <span className="text-[13px] font-medium text-[#1A1A1A]">
                  {FRIENDLY_LOCATION[m.menuKey] || m.title}
                </span>
                <span className="mt-0.5 text-[11px] text-[#616161]">
                  {m.title} • {m.items.length} links
                </span>
              </button>
            ))}
          </div>
        </PolarisCard>

        {/* Upgraded Editor */}
        <PolarisCard
          title={FRIENDLY_LOCATION[selectedKey] || title || 'Edit Menu'}
          action={
            <div className="flex items-center gap-2">
              {DEFAULT_BY_KEY[selectedKey] && (
                <PolarisButton
                  size="sm"
                  variant="ghost"
                  onClick={() => {
                    setItems(DEFAULT_BY_KEY[selectedKey].map((x) => ({ ...x })));
                    setDirty(true);
                  }}
                >
                  <RotateCcw className="h-3.5 w-3.5" /> Reset Default
                </PolarisButton>
              )}
              <PolarisButton
                size="sm"
                variant="secondary"
                onClick={() => {
                  setItems((prev) => [
                    ...prev,
                    { id: `item-${Date.now()}`, label: 'New Link', href: '/jewelry' },
                  ]);
                  setDirty(true);
                }}
              >
                <Plus className="h-3.5 w-3.5" /> Add Menu Item
              </PolarisButton>
            </div>
          }
        >
          {/* Column Heading */}
          <div className="mb-3">
            <label className="block text-[12px]">
              <span className="mb-1 block font-medium text-[#303030]">Menu / Column Heading</span>
              <input
                value={title}
                onChange={(e) => { setTitle(e.target.value); setDirty(true); }}
                className="w-full max-w-sm rounded-lg border border-[#D4D4D4] px-3 py-1.5"
              />
            </label>
          </div>

          <div className="hidden grid-cols-[58px_1fr_1.2fr_100px_96px] gap-2 border-b border-[#EFEFEF] pb-2 text-[10.5px] font-semibold uppercase tracking-[0.04em] text-[#616161] md:grid">
            <span>Order</span>
            <span>Menu Label</span>
            <span>Destination Link</span>
            <span>Badge</span>
            <span className="text-right">Actions</span>
          </div>

          <div className="mt-2 space-y-2">
            {items.map((item, idx) => {
              const hasMega = selectedKey === 'main_header' && MEGA_MENU_PATHS.has(item.href);
              return (
                <div
                  key={item.id}
                  className={`grid grid-cols-1 items-center gap-2 rounded-lg border p-2.5 md:grid-cols-[58px_1fr_1.2fr_100px_96px] ${
                    item.hidden ? 'border-dashed border-[#D4D4D4] bg-[#FAFAFA] opacity-65' : 'border-[#E3E3E3] bg-white'
                  }`}
                >
                  <div className="flex items-center gap-0.5">
                    <button type="button" onClick={() => move(idx, -1)} aria-label="Move up" className="cursor-pointer rounded p-1 text-[#616161] hover:bg-[#E3E3E3]">
                      <ArrowUp className="h-3.5 w-3.5" />
                    </button>
                    <button type="button" onClick={() => move(idx, 1)} aria-label="Move down" className="cursor-pointer rounded p-1 text-[#616161] hover:bg-[#E3E3E3]">
                      <ArrowDown className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <div className="min-w-0">
                    <input
                      value={item.label}
                      onChange={(e) => updateItem(idx, { label: e.target.value })}
                      placeholder="Link label"
                      className="w-full rounded-lg border border-[#D4D4D4] px-2.5 py-1.5 text-[12.5px]"
                    />
                    {hasMega && (
                      <span className="mt-0.5 inline-block text-[10px] font-medium text-[#0C5132]">
                        Mega-menu attached
                      </span>
                    )}
                  </div>

                  <div className="flex gap-1.5">
                    <select
                      value={CANONICAL_OPTIONS.some((o) => o.href === item.href) ? item.href : '__custom'}
                      onChange={(e) => {
                        if (e.target.value !== '__custom') updateItem(idx, { href: e.target.value });
                      }}
                      className="hidden w-32 rounded-lg border border-[#D4D4D4] bg-[#FAFAFA] px-1.5 py-1.5 text-[11px] xl:block"
                    >
                      {CANONICAL_OPTIONS.map((o) => (
                        <option key={o.href} value={o.href}>{o.label}</option>
                      ))}
                      <option value="__custom">Custom URL</option>
                    </select>
                    <input
                      value={item.href}
                      onChange={(e) => updateItem(idx, { href: e.target.value })}
                      placeholder="/jewelry/solitaires"
                      className="min-w-0 flex-1 rounded-lg border border-[#D4D4D4] px-2.5 py-1.5 text-[12px]"
                    />
                  </div>

                  <input
                    value={item.badge || ''}
                    onChange={(e) => updateItem(idx, { badge: e.target.value.toUpperCase() })}
                    placeholder="NEW"
                    maxLength={10}
                    className="w-full rounded-lg border border-[#D4D4D4] px-2 py-1.5 text-[11px] uppercase"
                  />

                  <div className="flex items-center justify-end gap-1">
                    <button
                      type="button"
                      title={item.hidden ? 'Show link' : 'Hide link'}
                      onClick={() => updateItem(idx, { hidden: !item.hidden })}
                      className="cursor-pointer rounded p-1.5 text-[#616161] hover:bg-[#EBEBEB]"
                    >
                      {item.hidden ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                    </button>
                    <button
                      type="button"
                      title="Open in new tab"
                      onClick={() => updateItem(idx, { newTab: !item.newTab })}
                      className={`cursor-pointer rounded p-1.5 ${item.newTab ? 'bg-[#1A1A1A] text-white' : 'text-[#616161] hover:bg-[#EBEBEB]'}`}
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      title="Delete item"
                      onClick={() => {
                        setItems((prev) => prev.filter((_, i) => i !== idx));
                        setDirty(true);
                      }}
                      className="cursor-pointer rounded p-1.5 text-[#616161] hover:bg-[#FEE8EB] hover:text-[#C5283D]"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </PolarisCard>
      </div>

      <ConfirmDialog
        open={pendingSwitch !== null}
        title="Discard unsaved changes?"
        description={`You have unsaved changes in "${title}". Switch to "${pendingSwitch?.title || ''}" and discard them?`}
        confirmLabel="Discard & Switch"
        onCancel={() => setPendingSwitch(null)}
        onConfirm={() => {
          if (pendingSwitch) applySelect(pendingSwitch);
          setPendingSwitch(null);
        }}
      />
    </AdminShell>
  );
}
