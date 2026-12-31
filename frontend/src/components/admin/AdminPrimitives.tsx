import { useCallback, useEffect, useState, type DragEvent, type ReactNode } from 'react';
import { Check, Image as ImageIcon, Loader2, Play, Search, Upload, X } from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { isVideoMedia } from '@/components/ui/MediaRenderer';

/* -----------------------------------------------------------
 * Polaris Card Container
 * --------------------------------------------------------- */
export function PolarisCard({
  title,
  description,
  action,
  padding = true,
  className = '',
  children,
}: {
  title?: string;
  description?: string;
  action?: ReactNode;
  padding?: boolean;
  className?: string;
  children: ReactNode;
}) {
  return (
    <section
      className={`min-w-0 rounded-xl border border-[#E3E3E3] bg-white shadow-[0_1px_0_rgba(26,26,26,0.04)] ${className}`}
    >
      {(title || action) && (
        <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-[#EFEFEF] px-4 py-3 sm:gap-3 sm:px-5 sm:py-3.5">
          <div className="min-w-0">
            {title && (
              <h2 className="font-sans text-[14px] font-semibold text-[#1A1A1A]">{title}</h2>
            )}
            {description && (
              <p className="mt-0.5 font-sans text-[12px] text-[#616161]">{description}</p>
            )}
          </div>
          {action && <div className="flex max-w-full flex-wrap items-center gap-2">{action}</div>}
        </div>
      )}
      <div className={padding ? 'p-4 sm:p-5' : ''}>{children}</div>
    </section>
  );
}

/* -----------------------------------------------------------
 * Semantic Status Pill
 * --------------------------------------------------------- */
const TONE_MAP: Record<string, string> = {
  active: 'bg-[#CDFEE1] text-[#0C5132]',
  published: 'bg-[#CDFEE1] text-[#0C5132]',
  approved: 'bg-[#CDFEE1] text-[#0C5132]',
  paid: 'bg-[#CDFEE1] text-[#0C5132]',
  captured: 'bg-[#CDFEE1] text-[#0C5132]',
  confirmed: 'bg-[#CDFEE1] text-[#0C5132]',
  delivered: 'bg-[#CDFEE1] text-[#0C5132]',
  certified: 'bg-[#CDFEE1] text-[#0C5132]',
  draft: 'bg-[#EBEBEB] text-[#4A4A4A]',
  archived: 'bg-[#EBEBEB] text-[#616161]',
  hidden: 'bg-[#EBEBEB] text-[#616161]',
  pending: 'bg-[#FFF1D6] text-[#6E4900]',
  pending_payment: 'bg-[#FFF1D6] text-[#6E4900]',
  unfulfilled: 'bg-[#FFF1D6] text-[#6E4900]',
  crafting: 'bg-[#FFF1D6] text-[#6E4900]',
  new: 'bg-[#E3F1FF] text-[#003A75]',
  reviewing: 'bg-[#E3F1FF] text-[#003A75]',
  shipped: 'bg-[#E3F1FF] text-[#003A75]',
  cancelled: 'bg-[#FEE8EB] text-[#8E1F2E]',
  error: 'bg-[#FEE8EB] text-[#8E1F2E]',
  sold_out: 'bg-[#FEE8EB] text-[#8E1F2E]',
};

export function StatusPill({
  status,
  label,
}: {
  status: string;
  label?: string;
}) {
  const key = status.toLowerCase().replace(/\s+/g, '_');
  const cls = TONE_MAP[key] || 'bg-[#EBEBEB] text-[#4A4A4A]';
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 font-sans text-[11px] font-medium capitalize leading-4 ${cls}`}
    >
      {label || status.replace(/_/g, ' ')}
    </span>
  );
}

/* -----------------------------------------------------------
 * Polaris Button
 * --------------------------------------------------------- */
export function PolarisButton({
  variant = 'primary',
  size = 'md',
  className = '',
  children,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'secondary' | 'destructive' | 'ghost';
  size?: 'sm' | 'md';
}) {
  const base =
    'inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-lg font-sans font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1A1A1A] focus-visible:ring-offset-1 disabled:cursor-not-allowed disabled:opacity-50';
  const sizes = {
    sm: 'px-2.5 py-1.5 text-[12px]',
    md: 'px-3.5 py-2 text-[13px]',
  };
  const variants = {
    primary: 'bg-[#1A1A1A] text-white hover:bg-[#303030]',
    secondary: 'border border-[#D4D4D4] bg-white text-[#1A1A1A] hover:bg-[#F7F7F7]',
    destructive: 'bg-[#C5283D] text-white hover:bg-[#A61F31]',
    ghost: 'text-[#4A4A4A] hover:bg-[#EBEBEB] hover:text-[#1A1A1A]',
  };
  return (
    <button
      type={props.type || 'button'}
      className={`${base} ${sizes[size]} ${variants[variant]} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}

/* -----------------------------------------------------------
 * Contextual Unsaved Save Bar (Shopify Signature Pattern)
 * --------------------------------------------------------- */
export function SaveBar({
  dirty,
  saving,
  message = 'Unsaved changes',
  onDiscard,
  onSave,
}: {
  dirty: boolean;
  saving?: boolean;
  message?: string;
  onDiscard: () => void;
  onSave: () => void;
}) {
  if (!dirty) return null;
  return (
    <div className="sticky top-14 z-30 -mx-3.5 mb-4 flex flex-wrap items-center justify-between gap-2.5 border-b border-[#303030] bg-[#1A1A1A] px-3.5 py-2.5 text-white shadow-md sm:-mx-5 sm:flex-nowrap sm:gap-3 sm:px-5 lg:-mx-6 lg:px-6">
      <p className="min-w-0 font-sans text-[12.5px] font-medium sm:text-[13px]">{message}</p>
      <div className="flex shrink-0 items-center gap-2">
        <button
          type="button"
          onClick={onDiscard}
          disabled={saving}
          className="cursor-pointer rounded-lg border border-white/25 px-3 py-1.5 font-sans text-[12px] font-medium text-white hover:bg-white/10 disabled:opacity-50"
        >
          Discard
        </button>
        <button
          type="button"
          onClick={onSave}
          disabled={saving}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-white px-3.5 py-1.5 font-sans text-[12px] font-semibold text-[#1A1A1A] hover:bg-[#F1F1F1] disabled:opacity-60"
        >
          {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
          Save
        </button>
      </div>
    </div>
  );
}

/* -----------------------------------------------------------
 * Confirm Destructive Dialog
 * --------------------------------------------------------- */
export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = 'Delete',
  busy = false,
  onCancel,
  onConfirm,
}: {
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  busy?: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCancel();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onCancel]);

  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-3 sm:p-4"
      role="dialog"
      aria-modal="true"
      onClick={onCancel}
    >
      <div
        className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-xl border border-[#E3E3E3] bg-white p-4 shadow-xl sm:p-5"
        onClick={(e) => e.stopPropagation()}
      >
        <h3 className="font-sans text-[16px] font-semibold text-[#1A1A1A]">{title}</h3>
        <p className="mt-2 font-sans text-[13px] leading-relaxed text-[#616161]">{description}</p>
        <div className="mt-5 flex flex-wrap-reverse justify-end gap-2 sm:flex-nowrap">
          <PolarisButton variant="secondary" onClick={onCancel} disabled={busy}>
            Cancel
          </PolarisButton>
          <PolarisButton variant="destructive" onClick={onConfirm} disabled={busy}>
            {busy && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
            {confirmLabel}
          </PolarisButton>
        </div>
      </div>
    </div>
  );
}

/* -----------------------------------------------------------
 * Media Picker Modal (Select existing asset or paste URL)
 * --------------------------------------------------------- */
interface MediaAssetRow {
  id: number;
  filename: string;
  url: string;
  mimeType?: string;
  mediaType?: 'image' | 'video';
  altText: string | null;
  folder: string;
}

export function MediaPickerModal({
  open,
  token,
  allowedTypes = 'all',
  onClose,
  onSelect,
}: {
  open: boolean;
  token: string | null;
  allowedTypes?: 'all' | 'image' | 'video';
  onClose: () => void;
  onSelect: (url: string, altText?: string) => void;
}) {
  const [assets, setAssets] = useState<MediaAssetRow[]>([]);
  const [q, setQ] = useState('');
  const [typeTab, setTypeTab] = useState<'all' | 'image' | 'video'>(allowedTypes);
  const [customUrl, setCustomUrl] = useState('');
  const [loading, setLoading] = useState(false);
  const [uploadingCount, setUploadingCount] = useState(0);
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedUrl, setSelectedUrl] = useState<string | null>(null);
  const [altEdit, setAltEdit] = useState('');

  const fetchAssets = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (q) params.set('q', q);
      if (typeTab !== 'all') params.set('type', typeTab);
      const qs = params.toString();
      const res = await apiFetch<MediaAssetRow[]>(
        `/admin/cms/media${qs ? `?${qs}` : ''}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setAssets(res.data);
    } catch {
      setAssets([]);
    } finally {
      setLoading(false);
    }
  }, [token, q, typeTab]);

  useEffect(() => {
    if (!open) return;
    fetchAssets();
    setError(null);
  }, [open, fetchAssets]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  async function uploadFiles(fileList: FileList | File[]) {
    if (!token) return;
    const files = Array.from(fileList);
    if (files.length === 0) return;

    setError(null);
    setUploadingCount(files.length);
    let lastUploadedUrl: string | null = null;
    let lastAlt = '';

    for (const file of files) {
      const isImg = /^image\/(jpeg|jpg|png|webp|avif)$/i.test(file.type);
      const isVid = /^video\/(mp4|webm|quicktime)$/i.test(file.type);
      if (!isImg && !isVid) {
        setError(`"${file.name}" is not supported (Images: JPG, PNG, WEBP, AVIF · Videos: MP4, WEBM, MOV).`);
        setUploadingCount((c) => Math.max(0, c - 1));
        continue;
      }
      if (allowedTypes === 'image' && !isImg) {
        setError(`"${file.name}" must be an image for this slot.`);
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
        const uploaded = await apiFetch<MediaAssetRow>('/admin/cms/media/upload', {
          method: 'POST',
          headers: { Authorization: `Bearer ${token}` },
          body: JSON.stringify({ dataUrl, originalFilename: file.name, folder: 'general' }),
        });
        lastUploadedUrl = uploaded.data.url;
        lastAlt = uploaded.data.altText || '';
      } catch (err) {
        setError(err instanceof Error ? err.message : `Failed to upload ${file.name}.`);
      } finally {
        setUploadingCount((c) => Math.max(0, c - 1));
      }
    }

    await fetchAssets();
    if (lastUploadedUrl) {
      setSelectedUrl(lastUploadedUrl);
      setAltEdit(lastAlt);
    }
  }

  function handleDrop(e: DragEvent<HTMLDivElement>) {
    e.preventDefault();
    e.stopPropagation();
    setDragging(false);
    if (e.dataTransfer.files?.length) {
      uploadFiles(e.dataTransfer.files);
    }
  }

  function handleUseCustomUrl() {
    const trimmed = customUrl.trim();
    if (!/^(\/|https?:\/\/)/i.test(trimmed)) {
      setError('Enter a valid URL starting with "/", "http://", or "https://".');
      return;
    }
    setError(null);
    onSelect(trimmed);
    onClose();
  }

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/45 p-0 sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      onClick={onClose}
    >
      <div
        onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
        onDragLeave={() => setDragging(false)}
        onDrop={handleDrop}
        className={`flex max-h-[92vh] w-full max-w-3xl flex-col rounded-t-2xl border bg-white shadow-2xl transition-colors sm:max-h-[88vh] sm:rounded-xl ${
          dragging ? 'border-2 border-dashed border-[#1A1A1A] ring-4 ring-[#1A1A1A]/10' : 'border-[#E3E3E3]'
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-2 border-b border-[#EFEFEF] px-4 py-3 sm:px-5 sm:py-3.5">
          <div className="min-w-0">
            <h3 className="font-sans text-[15px] font-semibold text-[#1A1A1A]">Select Media</h3>
            <p className="font-sans text-[11.5px] text-[#616161]">
              Upload from your device, drag &amp; drop, or pick from the library.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close media picker"
            className="shrink-0 cursor-pointer rounded-lg p-1.5 text-[#616161] hover:bg-[#F1F1F1]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="no-scrollbar flex-1 space-y-4 overflow-y-auto p-4 sm:p-5">
          {error && (
            <div className="rounded-lg border border-[#C5283D]/25 bg-[#FEE8EB] px-3.5 py-2 font-sans text-[12px] text-[#8E1F2E]">
              {error}
            </div>
          )}

          {/* Toolbar: Upload from Device + Search + Use URL */}
          <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
            <label className="inline-flex shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-lg bg-[#1A1A1A] px-3.5 py-2 font-sans text-[12.5px] font-medium text-white transition-colors hover:bg-[#303030]">
              <Upload className="h-3.5 w-3.5" />
              <span>Upload from Device</span>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp,image/avif"
                multiple
                onChange={(e) => {
                  if (e.target.files) uploadFiles(e.target.files);
                  e.target.value = '';
                }}
                className="hidden"
              />
            </label>

            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8A8A8A]" />
              <input
                type="text"
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Search library…"
                className="w-full rounded-lg border border-[#D4D4D4] bg-white py-2 pl-9 pr-3 font-sans text-[12.5px] text-[#1A1A1A] focus:border-[#1A1A1A] focus:outline-none"
              />
            </div>

            <div className="flex flex-1 gap-1.5">
              <input
                type="text"
                value={customUrl}
                onChange={(e) => setCustomUrl(e.target.value)}
                placeholder="/images/... or https://..."
                className="min-w-0 flex-1 rounded-lg border border-[#D4D4D4] bg-white px-2.5 py-2 font-sans text-[12.5px] text-[#1A1A1A] focus:border-[#1A1A1A] focus:outline-none"
              />
              <PolarisButton
                variant="secondary"
                size="sm"
                disabled={!customUrl.trim()}
                onClick={handleUseCustomUrl}
              >
                Use URL
              </PolarisButton>
            </div>
          </div>

          {/* Filter Tabs */}
          {allowedTypes === 'all' && (
            <div className="flex w-fit rounded-lg border border-[#D4D4D4] bg-[#F6F6F7] p-0.5 text-[11.5px]">
              {([
                { id: 'all', label: 'All' },
                { id: 'image', label: 'Images' },
                { id: 'video', label: 'Videos' },
              ] as const).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setTypeTab(tab.id)}
                  className={`cursor-pointer rounded-md px-3 py-1 font-medium transition-colors ${
                    typeTab === tab.id ? 'bg-white text-[#1A1A1A] shadow-xs' : 'text-[#616161]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          )}

          {/* Grid / Dropzone */}
          {loading ? (
            <div className="flex items-center justify-center py-12 text-[13px] text-[#616161]">
              <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Loading library…
            </div>
          ) : assets.length === 0 && uploadingCount === 0 ? (
            <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-[#D4D4D4] bg-[#FAFAFA] py-12 text-center transition-colors hover:border-[#1A1A1A]">
              <ImageIcon className="h-8 w-8 text-[#8A8A8A]" />
              <p className="mt-2 font-sans text-[13.5px] font-medium text-[#1A1A1A]">
                Drop jewellery images or videos here or click to upload
              </p>
              <p className="mt-0.5 font-sans text-[11.5px] text-[#616161]">
                Images max 10 MB · Videos (MP4 H.264, WEBM, MOV) max 50 MB
              </p>
              <input
                type="file"
                accept={
                  allowedTypes === 'image'
                    ? 'image/jpeg,image/png,image/webp,image/avif'
                    : 'image/jpeg,image/png,image/webp,image/avif,video/mp4,video/webm,video/quicktime'
                }
                multiple
                onChange={(e) => {
                  if (e.target.files) uploadFiles(e.target.files);
                  e.target.value = '';
                }}
                className="hidden"
              />
            </label>
          ) : (
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-3 md:grid-cols-4">
              {Array.from({ length: uploadingCount }).map((_, idx) => (
                <div
                  key={`uploading-${idx}`}
                  className="flex aspect-square flex-col items-center justify-center rounded-lg border border-dashed border-[#8A8A8A] bg-[#F6F6F7] text-[11px] text-[#616161]"
                >
                  <Loader2 className="mb-1.5 h-5 w-5 animate-spin text-[#1A1A1A]" />
                  Uploading…
                </div>
              ))}
              {assets.map((asset) => {
                const isSel = selectedUrl === asset.url;
                const isVid = isVideoMedia(asset.url, asset.mediaType || asset.mimeType);
                return (
                  <button
                    key={asset.id}
                    type="button"
                    onClick={() => {
                      setSelectedUrl(asset.url);
                      setAltEdit(asset.altText || '');
                    }}
                    title={asset.filename}
                    className={`group relative cursor-pointer overflow-hidden rounded-lg border text-left transition-colors ${
                      isSel ? 'border-[#1A1A1A] ring-2 ring-[#1A1A1A]' : 'border-[#E3E3E3] hover:border-[#8A8A8A]'
                    }`}
                  >
                    <div className="relative aspect-square bg-[#F6F6F7]">
                      {isVid ? (
                        <>
                          <video src={asset.url} preload="metadata" muted className="h-full w-full object-cover" />
                          <span className="absolute left-1.5 top-1.5 inline-flex items-center gap-1 rounded bg-black/70 px-1.5 py-0.5 text-[9.5px] font-semibold uppercase tracking-wide text-white">
                            <Play className="h-2.5 w-2.5 fill-white" /> Video
                          </span>
                        </>
                      ) : (
                        <img src={asset.url} alt={asset.altText || asset.filename} className="h-full w-full object-cover" />
                      )}
                    </div>
                    <p className="truncate px-2 py-1.5 font-sans text-[11px] text-[#303030]">
                      {asset.filename}
                    </p>
                    {isSel && (
                      <span className="absolute right-2 top-2 flex h-5 w-5 items-center justify-center rounded-full bg-[#1A1A1A] text-white">
                        <Check className="h-3 w-3" />
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          )}

          {/* Quick Alt Text for selected asset */}
          {selectedUrl && (
            <div className="rounded-lg border border-[#E3E3E3] bg-[#FAFAFA] px-3.5 py-2.5">
              <label className="block">
                <span className="mb-1 block font-sans text-[11px] font-medium text-[#616161]">
                  Alt text for selected image
                </span>
                <input
                  type="text"
                  value={altEdit}
                  onChange={(e) => setAltEdit(e.target.value)}
                  placeholder="Describe the jewellery piece for accessibility & SEO"
                  className="w-full rounded-md border border-[#D4D4D4] bg-white px-2.5 py-1.5 font-sans text-[12px] text-[#1A1A1A] focus:border-[#1A1A1A] focus:outline-none"
                />
              </label>
            </div>
          )}
        </div>

        {/* Sticky Footer */}
        <div
          className="flex flex-wrap items-center justify-between gap-2 border-t border-[#EFEFEF] px-4 py-3 sm:px-5"
          style={{ paddingBottom: 'max(0.75rem, env(safe-area-inset-bottom))' }}
        >
          <span className="hidden font-sans text-[11.5px] text-[#616161] sm:inline">
            {assets.length} file{assets.length === 1 ? '' : 's'} in library
          </span>
          <div className="ml-auto flex gap-2">
            <PolarisButton variant="secondary" onClick={onClose}>
              Cancel
            </PolarisButton>
            <PolarisButton
              disabled={!selectedUrl}
              onClick={() => {
                if (selectedUrl) {
                  onSelect(selectedUrl, altEdit.trim() || undefined);
                  onClose();
                }
              }}
            >
              Insert Selected
            </PolarisButton>
          </div>
        </div>
      </div>
    </div>
  );
}
