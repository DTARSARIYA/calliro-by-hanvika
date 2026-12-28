import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { History, RotateCcw, X } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { apiFetch } from '@/lib/api';

export interface ThemeVersionEntry {
  id: number;
  templateId: number;
  resourceType: string;
  handle: string;
  name: string;
  note: string | null;
  createdBy: number | null;
  createdAt: string;
}

export function ThemeVersionHistoryModal({
  open,
  onClose,
  templateId,
  templateName,
  token,
  onRestored,
}: {
  open: boolean;
  onClose: () => void;
  templateId: number | null;
  templateName: string;
  token: string | null;
  onRestored: () => Promise<void> | void;
}) {
  const [versions, setVersions] = useState<ThemeVersionEntry[]>([]);
  const [loading, setLoading] = useState(false);
  const [restoringId, setRestoringId] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open || !templateId || !token) return;
    setLoading(true);
    setError(null);
    apiFetch<ThemeVersionEntry[]>(
      `/admin/cms/theme/templates/${templateId}/versions`,
      { headers: { Authorization: `Bearer ${token}` } }
    )
      .then((res) => setVersions(res.data || []))
      .catch((err) => setError(err instanceof Error ? err.message : 'Could not load version history.'))
      .finally(() => setLoading(false));
  }, [open, templateId, token]);

  async function handleRestore(versionId: number) {
    if (!templateId || !token) return;
    setRestoringId(versionId);
    setError(null);
    try {
      await apiFetch(
        `/admin/cms/theme/templates/${templateId}/versions/${versionId}/restore`,
        {
          method: 'POST',
          headers: { Authorization: `Bearer ${token}` },
        }
      );
      await onRestored();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not restore snapshot.');
    } finally {
      setRestoringId(null);
    }
  }

  if (!open || typeof document === 'undefined') return null;

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Theme version history"
      className="fixed inset-0 z-[120] flex items-center justify-center bg-black/50 p-4 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[80vh] w-full max-w-md flex-col overflow-hidden rounded-xl border border-[#DBE2E6] bg-white shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-[#DBE2E6] px-5 py-4">
          <div className="flex items-center gap-2">
            <History className="h-4 w-4 text-[#003049]" />
            <div>
              <h3 className="text-sm font-semibold text-[#002235]">Version History</h3>
              <p className="text-[11px] text-[#527283]">{templateName}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close version history"
            className="cursor-pointer rounded-full p-1 text-[#527283] hover:bg-[#F5F7F9]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="no-scrollbar flex-1 space-y-2 overflow-y-auto p-4">
          {error && (
            <div className="rounded-md bg-[#8C2F39]/10 px-3 py-2 text-xs text-[#8C2F39]">
              {error}
            </div>
          )}
          {loading ? (
            <p className="py-8 text-center text-xs text-[#527283]">Loading snapshots…</p>
          ) : versions.length === 0 ? (
            <p className="py-8 text-center text-xs text-[#527283]">
              No published snapshots yet. Click Publish to create your first restore point.
            </p>
          ) : (
            versions.map((v) => (
              <div
                key={v.id}
                className="flex items-center justify-between gap-3 rounded-lg border border-[#DBE2E6] bg-[#F5F7F9]/60 px-3.5 py-2.5"
              >
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-semibold text-[#002235]">
                    {v.note || 'Published snapshot'}
                  </p>
                  <p className="tabular-nums mt-0.5 text-[10.5px] text-[#527283]">
                    {new Date(v.createdAt).toLocaleString('en-IN')}
                  </p>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={restoringId !== null}
                  onClick={() => handleRestore(v.id)}
                >
                  <RotateCcw className="h-3 w-3" />
                  {restoringId === v.id ? 'Restoring…' : 'Restore'}
                </Button>
              </div>
            ))
          )}
        </div>
      </div>
    </div>,
    document.body
  );
}
