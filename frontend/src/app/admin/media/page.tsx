import { useCallback, useEffect, useState, type DragEvent } from 'react';
import { Copy, Film, FolderSync, LayoutGrid, List, Loader2, Play, Search, Trash2, Upload } from 'lucide-react';
import { AdminShell } from '@/components/admin/AdminShell';
import {
  ConfirmDialog,
  PolarisButton,
  PolarisCard,
} from '@/components/admin/AdminPrimitives';
import { isVideoMedia } from '@/components/ui/MediaRenderer';
import { useAdminAuth } from '@/context/AdminAuthContext';
import { apiFetch } from '@/lib/api';

interface MediaRow {
  id: number;
  filename: string;
  url: string;
  mimeType: string;
  mediaType?: 'image' | 'video';
  sizeBytes?: number | null;
  altText: string | null;
  folder: string;
  createdAt: string;
}

function formatBytes(bytes?: number | null) {
  if (!bytes || bytes <= 0) return '—';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export default function AdminMediaLibraryPage() {
  const { token } = useAdminAuth();
  const [assets, setAssets] = useState<MediaRow[]>([]);
  const [q, setQ] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | 'image' | 'video'>('all');
  const [view, setView] = useState<'grid' | 'list'>('grid');
  const [uploadingCount, setUploadingCount] = useState(0);
  const [syncing, setSyncing] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [deleteId, setDeleteId] = useState<number | null>(null);
  const [copiedId, setCopiedId] = useState<number | null>(null);

  const load = useCallback(async () => {
    if (!token) return;
    const params = new URLSearchParams();
    if (q) params.set('q', q);
    if (typeFilter !== 'all') params.set('type', typeFilter);
    const qs = params.toString();
    const res = await apiFetch<MediaRow[]>(`/admin/cms/media${qs ? `?${qs}` : ''}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    setAssets(res.data);
  }, [token, q, typeFilter]);

  useEffect(() => {
    load();
  }, [load]);

  async function uploadFiles(fileList: FileList | File[]) {
    if (!token) return;
    const files = Array.from(fileList);
    if (files.length === 0) return;

    setError(null);
    setMsg(null);
    setUploadingCount(files.length);
    let success = 0;

    for (const file of files) {
      const isImg = /^image\/(jpeg|jpg|png|webp|avif)$/i.test(file.type);
      const isVid = /^video\/(mp4|webm|quicktime)$/i.test(file.type);
      if (!isImg && !isVid) {
        setError(`"${file.name}" is not supported (Images: JPG, PNG, WEBP, AVIF · Videos: MP4, WEBM, MOV).`);
        setUploadingCount((c) => Math.max(0, c - 1));
        continue;
      }
      const maxBytes = isVid ? 50 * 1024 * 1024 : 10 * 1024 * 1024;
      if (file.size > maxBytes) {
        setError(`"${file.name}" exceeds the ${isVid ? '50 MB video' : '10 MB image'} upload limit.`);
        setUploadingCount((c) => Math.max(0, c - 1));
        continue;
      }
      try {
        const dataUrl = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(String(reader.result));
          reader.onerror = reject;
          reader.readAsDataURL(file);
        });
        await apiFetch('/admin/cms/media/upload', {
          method: 'POST',
          headers: { Authorization: `Bearer ${token}` },
          body: JSON.stringify({ dataUrl, originalFilename: file.name, folder: 'general' }),
        });
        success++;
      } catch (err) {
        setError(err instanceof Error ? err.message : `Failed to upload ${file.name}.`);
      } finally {
        setUploadingCount((c) => Math.max(0, c - 1));
      }
    }

    if (success > 0) {
      setMsg(`Uploaded ${success} file${success === 1 ? '' : 's'} to Media Files.`);
    }
    await load();
  }

  async function syncLocalImages() {
    if (!token) return;
    setSyncing(true);
    setError(null);
    setMsg(null);
    try {
      const res = await apiFetch<{ added: number; skipped: number; total: number }>(
        '/admin/cms/media/sync-local',
        { method: 'POST', headers: { Authorization: `Bearer ${token}` } }
      );
      setMsg(`Synced local storefront images: ${res.data.added} added, ${res.data.skipped} already indexed.`);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sync local images.');
    } finally {
      setSyncing(false);
    }
  }

  async function confirmDelete() {
    if (!token || !deleteId) return;
    setError(null);
    try {
      await apiFetch(`/admin/cms/media/${deleteId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      setDeleteId(null);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Asset is currently in use.');
      setDeleteId(null);
    }
  }

  function onDrop(e: DragEvent<HTMLDivElement>) {
    e.preventDefault();
    setDragging(false);
    if (e.dataTransfer.files?.length) uploadFiles(e.dataTransfer.files);
  }

  return (
    <AdminShell
      title="Media Files"
      actions={
        <div className="flex items-center gap-2">
          <PolarisButton size="sm" variant="secondary" disabled={syncing} onClick={syncLocalImages}>
            {syncing ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <FolderSync className="h-3.5 w-3.5" />}
            Sync Local Images
          </PolarisButton>
          <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-white px-3 py-1.5 font-sans text-[12px] font-semibold text-[#1A1A1A] hover:bg-[#F1F1F1]">
            <Upload className="h-3.5 w-3.5" />
            Upload Files
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp,image/avif,video/mp4,video/webm,video/quicktime"
              multiple
              onChange={(e) => {
                if (e.target.files) uploadFiles(e.target.files);
                e.target.value = '';
              }}
              className="hidden"
            />
          </label>
        </div>
      }
    >
      {msg && (
        <div className="mb-4 rounded-lg border border-[#0C5132]/20 bg-[#CDFEE1] px-4 py-2 text-[12.5px] font-medium text-[#0C5132]">
          {msg}
        </div>
      )}
      {error && (
        <div className="mb-4 rounded-lg border border-[#C5283D]/25 bg-[#FEE8EB] px-4 py-2 text-[12.5px] text-[#8E1F2E]">
          {error}
        </div>
      )}

      {/* Drag & Drop Uploader */}
      <div
        onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
        onDragLeave={() => setDragging(false)}
        onDrop={onDrop}
        className={`mb-4 rounded-xl border-2 border-dashed px-6 py-7 text-center transition-colors ${
          dragging ? 'border-[#1A1A1A] bg-white' : 'border-[#D4D4D4] bg-[#FAFAFA]'
        }`}
      >
        <label className="flex cursor-pointer flex-col items-center">
          <Upload className="h-6 w-6 text-[#616161]" />
          <p className="mt-2 text-[13px] font-medium text-[#1A1A1A]">
            Drag &amp; drop jewellery images or videos here, or click to browse
          </p>
          <p className="mt-0.5 text-[11.5px] text-[#616161]">
            Images: JPG, PNG, WEBP, AVIF (max 10 MB) · Videos: MP4 (H.264), WEBM, MOV (max 50 MB)
          </p>
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp,image/avif,video/mp4,video/webm,video/quicktime"
            multiple
            onChange={(e) => {
              if (e.target.files) uploadFiles(e.target.files);
              e.target.value = '';
            }}
            className="hidden"
          />
        </label>
      </div>

      <PolarisCard
        title={`Files (${assets.length})`}
        action={
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex rounded-lg border border-[#D4D4D4] bg-[#F6F6F7] p-0.5 text-[11.5px]">
              {([
                { id: 'all', label: 'All' },
                { id: 'image', label: 'Images' },
                { id: 'video', label: 'Videos' },
              ] as const).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setTypeFilter(tab.id)}
                  className={`cursor-pointer rounded-md px-2.5 py-1 font-medium transition-colors ${
                    typeFilter === tab.id ? 'bg-white text-[#1A1A1A] shadow-xs' : 'text-[#616161] hover:text-[#1A1A1A]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#8A8A8A]" />
              <input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Search files…"
                className="rounded-lg border border-[#D4D4D4] py-1.5 pl-8 pr-2.5 text-[12px]"
              />
            </div>
            <button type="button" onClick={() => setView('grid')} className={`cursor-pointer rounded p-1.5 ${view === 'grid' ? 'bg-[#EBEBEB]' : ''}`}>
              <LayoutGrid className="h-4 w-4" />
            </button>
            <button type="button" onClick={() => setView('list')} className={`cursor-pointer rounded p-1.5 ${view === 'list' ? 'bg-[#EBEBEB]' : ''}`}>
              <List className="h-4 w-4" />
            </button>
          </div>
        }
      >
        {assets.length === 0 && uploadingCount === 0 ? (
          <p className="py-10 text-center text-[13px] text-[#616161]">
            No files in the Media Library yet. Upload files above or click <strong>Sync Local Images</strong> to import your existing storefront imagery.
          </p>
        ) : view === 'grid' ? (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-6">
            {Array.from({ length: uploadingCount }).map((_, i) => (
              <div key={`up-${i}`} className="flex aspect-square flex-col items-center justify-center rounded-lg border border-dashed border-[#8A8A8A] bg-[#F6F6F7] text-[11px] text-[#616161]">
                <Loader2 className="mb-1 h-5 w-5 animate-spin" /> Uploading…
              </div>
            ))}
            {assets.map((a) => {
              const isVid = isVideoMedia(a.url, a.mediaType || a.mimeType);
              return (
                <div key={a.id} className="overflow-hidden rounded-lg border border-[#E3E3E3] bg-white">
                  <div className="relative aspect-square bg-[#F6F6F7]">
                    {isVid ? (
                      <>
                        <video src={a.url} preload="metadata" muted className="h-full w-full object-cover" />
                        <span className="absolute left-1.5 top-1.5 inline-flex items-center gap-1 rounded bg-black/70 px-1.5 py-0.5 text-[9.5px] font-semibold uppercase tracking-wide text-white">
                          <Play className="h-2.5 w-2.5 fill-white" /> Video
                        </span>
                      </>
                    ) : (
                      <img src={a.url} alt={a.altText || a.filename} className="h-full w-full object-cover" />
                    )}
                  </div>
                  <div className="p-2">
                    <p className="truncate text-[11.5px] font-medium text-[#1A1A1A]" title={a.filename}>
                      {a.filename}
                    </p>
                    <p className="text-[10px] text-[#8A8A8A]">
                      {formatBytes(a.sizeBytes)}{isVid ? ' · Video' : ''}
                    </p>
                    <div className="mt-1.5 flex items-center justify-between">
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard?.writeText(a.url);
                          setCopiedId(a.id);
                          window.setTimeout(() => setCopiedId(null), 1500);
                        }}
                        className="inline-flex cursor-pointer items-center gap-1 text-[10.5px] text-[#616161] hover:text-[#1A1A1A]"
                      >
                        <Copy className="h-3 w-3" /> {copiedId === a.id ? 'Copied' : 'URL'}
                      </button>
                      <button type="button" onClick={() => setDeleteId(a.id)} className="cursor-pointer text-[#616161] hover:text-[#C5283D]">
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-[12.5px]">
              <thead className="border-b border-[#EFEFEF] text-[11px] uppercase tracking-[0.04em] text-[#616161]">
                <tr>
                  <th className="py-2 pr-3">File</th>
                  <th className="py-2 pr-3">Folder</th>
                  <th className="py-2 pr-3">Size</th>
                  <th className="py-2 pr-3">Alt Text</th>
                  <th className="py-2 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1F1F1]">
                {assets.map((a) => {
                  const isVid = isVideoMedia(a.url, a.mediaType || a.mimeType);
                  return (
                    <tr key={a.id} className="hover:bg-[#FAFAFA]">
                      <td className="flex items-center gap-2.5 py-2 pr-3">
                        {isVid ? (
                          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded bg-[#002235] text-white">
                            <Film className="h-4 w-4" />
                          </div>
                        ) : (
                          <img src={a.url} alt="" className="h-9 w-9 shrink-0 rounded object-cover" />
                        )}
                        <span className="font-medium text-[#1A1A1A]">{a.filename}</span>
                      </td>
                      <td className="py-2 pr-3 text-[#616161]">{a.folder}</td>
                      <td className="tabular-nums py-2 pr-3 text-[#616161]">{formatBytes(a.sizeBytes)}</td>
                      <td className="py-2 pr-3 text-[#616161]">{a.altText || '—'}</td>
                      <td className="py-2 text-right">
                        <button type="button" onClick={() => setDeleteId(a.id)} className="cursor-pointer text-[#616161] hover:text-[#C5283D]">
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </PolarisCard>

      <ConfirmDialog
        open={deleteId !== null}
        title="Remove media asset?"
        description="If this file is referenced by any product, look, or CMS section, removal will be blocked to protect the live storefront."
        onCancel={() => setDeleteId(null)}
        onConfirm={confirmDelete}
      />
    </AdminShell>
  );
}
