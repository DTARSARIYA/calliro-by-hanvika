import { useCallback, useEffect, useState } from 'react';
import { ArrowDown, ArrowUp, Plus, Trash2 } from 'lucide-react';
import { AdminShell } from '@/components/admin/AdminShell';
import {
  PolarisButton,
  PolarisCard,
  SaveBar,
} from '@/components/admin/AdminPrimitives';
import { useAdminAuth } from '@/context/AdminAuthContext';
import { apiFetch } from '@/lib/api';

interface NavLinkItem {
  id: string;
  label: string;
  href: string;
}

interface NavMenuRow {
  menuKey: string;
  title: string;
  items: NavLinkItem[];
  isActive: boolean;
}

export default function AdminNavigationPage() {
  const { token } = useAdminAuth();
  const [menus, setMenus] = useState<NavMenuRow[]>([]);
  const [selectedKey, setSelectedKey] = useState<string>('main_header');
  const [items, setItems] = useState<NavLinkItem[]>([]);
  const [title, setTitle] = useState('');
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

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

  useEffect(() => { load(); }, [load]);

  function selectMenu(m: NavMenuRow) {
    setSelectedKey(m.menuKey);
    setTitle(m.title);
    setItems(m.items || []);
    setDirty(false);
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

  async function saveMenu() {
    if (!token) return;
    setSaving(true);
    try {
      await apiFetch(`/admin/cms/menus/${selectedKey}`, {
        method: 'PUT',
        headers: { Authorization: `Bearer ${token}` },
        body: JSON.stringify({ title, items, isActive: true }),
      });
      setDirty(false);
      setToast('Navigation menu saved.');
      window.setTimeout(() => setToast(null), 2400);
      await load();
    } finally {
      setSaving(false);
    }
  }

  return (
    <AdminShell title="Navigation Menus">
      <SaveBar
        dirty={dirty}
        saving={saving}
        message={`Unsaved changes to "${title}"`}
        onDiscard={() => {
          const found = menus.find((m) => m.menuKey === selectedKey);
          if (found) selectMenu(found);
        }}
        onSave={saveMenu}
      />

      {toast && (
        <div className="mb-4 rounded-lg bg-[#CDFEE1] px-4 py-2 text-[12.5px] font-medium text-[#0C5132]">
          {toast}
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[260px_1fr]">
        <PolarisCard title="Menus" padding={false}>
          <div className="divide-y divide-[#F1F1F1]">
            {menus.map((m) => (
              <button
                key={m.menuKey}
                type="button"
                onClick={() => selectMenu(m)}
                className={`flex w-full cursor-pointer flex-col px-4 py-3 text-left ${
                  m.menuKey === selectedKey ? 'bg-[#F1F1F1]' : 'hover:bg-[#FAFAFA]'
                }`}
              >
                <span className="text-[13px] font-medium text-[#1A1A1A]">{m.title}</span>
                <span className="text-[11px] text-[#616161]">{m.items.length} links • {m.menuKey}</span>
              </button>
            ))}
          </div>
        </PolarisCard>

        <PolarisCard
          title={title || 'Edit Menu'}
          action={
            <PolarisButton
              size="sm"
              variant="secondary"
              onClick={() => {
                setItems((prev) => [
                  ...prev,
                  { id: `item-${Date.now()}`, label: 'New Link', href: '/jewellery' },
                ]);
                setDirty(true);
              }}
            >
              <Plus className="h-3.5 w-3.5" /> Add Menu Item
            </PolarisButton>
          }
        >
          <div className="space-y-2.5">
            {items.map((item, idx) => (
              <div
                key={item.id}
                className="flex flex-wrap items-center gap-2 rounded-lg border border-[#E3E3E3] bg-[#FAFAFA] p-2.5"
              >
                <input
                  value={item.label}
                  onChange={(e) => {
                    setItems((prev) => prev.map((it, i) => (i === idx ? { ...it, label: e.target.value } : it)));
                    setDirty(true);
                  }}
                  placeholder="Link Label"
                  className="min-w-[140px] flex-1 rounded-lg border border-[#D4D4D4] bg-white px-2.5 py-1.5 text-[12.5px]"
                />
                <input
                  value={item.href}
                  onChange={(e) => {
                    setItems((prev) => prev.map((it, i) => (i === idx ? { ...it, href: e.target.value } : it)));
                    setDirty(true);
                  }}
                  placeholder="/jewellery/solitaires"
                  className="min-w-[160px] flex-1 rounded-lg border border-[#D4D4D4] bg-white px-2.5 py-1.5 text-[12.5px]"
                />
                <div className="flex items-center gap-1">
                  <button type="button" onClick={() => move(idx, -1)} className="cursor-pointer rounded p-1.5 text-[#616161] hover:bg-[#E3E3E3]">
                    <ArrowUp className="h-3.5 w-3.5" />
                  </button>
                  <button type="button" onClick={() => move(idx, 1)} className="cursor-pointer rounded p-1.5 text-[#616161] hover:bg-[#E3E3E3]">
                    <ArrowDown className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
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
            ))}
            <div className="flex justify-end pt-2">
              <PolarisButton onClick={saveMenu} disabled={saving || !dirty}>
                {saving ? 'Saving…' : 'Save Menu'}
              </PolarisButton>
            </div>
          </div>
        </PolarisCard>
      </div>
    </AdminShell>
  );
}
