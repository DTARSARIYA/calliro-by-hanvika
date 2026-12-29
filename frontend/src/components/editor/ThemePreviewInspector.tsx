import { useEffect, useState } from 'react';
import { Copy, Eye, Plus, Trash2 } from 'lucide-react';

interface OverlayRect {
  sectionId: string;
  sectionType: string | null;
  blockId: string | null;
  top: number;
  left: number;
  width: number;
  height: number;
  label: string;
  sectionLabel: string;
  blockLabel: string | null;
  isBlock: boolean;
}

/**
 * Shopify OS 2.0-style click-to-edit inspector overlay rendered inside storefront
 * iframes ONLY when `?preview=draft` is active.
 * ZERO `#2563EB` blue outlines, pills, or toolbars ever render on the public storefront.
 */
export function ThemePreviewInspector() {
  const [isPreview, setIsPreview] = useState(false);
  const [inspectOn, setInspectOn] = useState(true);
  const [selectedSectionId, setSelectedSectionId] = useState<string | null>(null);
  const [selectedBlockId, setSelectedBlockId] = useState<string | null>(null);
  const [hoverRect, setHoverRect] = useState<OverlayRect | null>(null);
  const [selectedRect, setSelectedRect] = useState<OverlayRect | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    if (params.get('preview') !== 'draft') return;
    setIsPreview(true);

    const onMsg = (e: MessageEvent) => {
      if (e.origin !== window.location.origin) return;
      if (e.data?.type === 'EDITOR_SET_INSPECT') {
        setInspectOn(Boolean(e.data.enabled));
        if (!e.data.enabled) setHoverRect(null);
      }
      if (e.data?.type === 'EDITOR_SET_SELECTED') {
        setSelectedSectionId(e.data.sectionId || null);
        setSelectedBlockId(e.data.blockId || null);
      }
      if (e.data?.type === 'EDITOR_SCROLL_TO_SECTION' && e.data.sectionId) {
        const el = document.querySelector(`[data-section-id="${e.data.sectionId}"]`);
        if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    };
    window.addEventListener('message', onMsg);
    return () => window.removeEventListener('message', onMsg);
  }, []);

  // Track selected section rect across scroll/resize for the bottom-center white toolbar
  useEffect(() => {
    if (!isPreview || !selectedSectionId) {
      setSelectedRect(null);
      return;
    }

    const measure = () => {
      const secEl = document.querySelector(
        `[data-section-id="${selectedSectionId}"]`
      ) as HTMLElement | null;
      const blkEl = selectedBlockId
        ? (document.querySelector(
            `[data-block-id="${selectedBlockId}"]`
          ) as HTMLElement | null)
        : null;
      const el = blkEl || secEl;
      if (!el) {
        setSelectedRect(null);
        return;
      }
      const rect = el.getBoundingClientRect();
      const secLabel =
        secEl?.getAttribute('data-section-label') ||
        secEl?.getAttribute('data-section-type') ||
        'Section';
      const blkLabel = blkEl?.getAttribute('data-block-label') || null;
      setSelectedRect({
        sectionId: selectedSectionId,
        sectionType: secEl?.getAttribute('data-section-type') || null,
        blockId: blkEl ? selectedBlockId : null,
        top: rect.top,
        left: rect.left,
        width: rect.width,
        height: rect.height,
        label: blkLabel ? `${secLabel} › ${blkLabel}` : secLabel,
        sectionLabel: secLabel,
        blockLabel: blkLabel,
        isBlock: Boolean(blkEl),
      });
    };

    measure();
    window.addEventListener('scroll', measure, { passive: true });
    window.addEventListener('resize', measure);
    const timer = window.setInterval(measure, 400);
    return () => {
      window.removeEventListener('scroll', measure);
      window.removeEventListener('resize', measure);
      window.clearInterval(timer);
    };
  }, [isPreview, selectedSectionId, selectedBlockId]);

  useEffect(() => {
    if (!isPreview || !inspectOn) {
      setHoverRect(null);
      return;
    }

    const resolveTarget = (el: EventTarget | null): OverlayRect | null => {
      if (!(el instanceof Element)) return null;
      if (el.closest('[data-editor-overlay="true"]')) return null;
      const blockEl = el.closest('[data-block-id]') as HTMLElement | null;
      const sectionEl = el.closest('[data-section-id]') as HTMLElement | null;
      if (!blockEl && !sectionEl) return null;
      const target = blockEl || sectionEl!;
      const sectionId =
        target.getAttribute('data-section-id') ||
        sectionEl?.getAttribute('data-section-id') ||
        '';
      if (!sectionId) return null;
      const blockId = blockEl?.getAttribute('data-block-id') || null;
      const secLabel =
        sectionEl?.getAttribute('data-section-label') ||
        sectionEl?.getAttribute('data-section-type') ||
        'Section';
      const blkLabel = blockEl?.getAttribute('data-block-label') || null;
      const rect = target.getBoundingClientRect();
      return {
        sectionId,
        sectionType: sectionEl?.getAttribute('data-section-type') || null,
        blockId,
        top: rect.top,
        left: rect.left,
        width: rect.width,
        height: rect.height,
        label: blkLabel ? `${secLabel} › ${blkLabel}` : secLabel,
        sectionLabel: secLabel,
        blockLabel: blkLabel,
        isBlock: Boolean(blockEl),
      };
    };

    const handleMove = (e: MouseEvent) => {
      const info = resolveTarget(e.target);
      setHoverRect(info);
    };

    const handleClick = (e: MouseEvent) => {
      const target = e.target as Element | null;
      if (target?.closest('[data-editor-overlay="true"]')) return;
      const info = resolveTarget(e.target);
      if (!info || !info.sectionId) return;
      e.preventDefault();
      e.stopPropagation();
      setSelectedSectionId(info.sectionId);
      setSelectedBlockId(info.blockId);
      window.parent?.postMessage(
        {
          type: 'EDITOR_SELECT_NODE',
          sectionId: info.sectionId,
          sectionType: info.sectionType,
          blockId: info.blockId,
        },
        window.location.origin
      );
    };

    const handleSubmit = (e: Event) => {
      e.preventDefault();
      e.stopPropagation();
    };

    const handleLeave = () => setHoverRect(null);

    document.addEventListener('mousemove', handleMove, true);
    document.addEventListener('click', handleClick, true);
    document.addEventListener('submit', handleSubmit, true);
    document.addEventListener('mouseleave', handleLeave);

    return () => {
      document.removeEventListener('mousemove', handleMove, true);
      document.removeEventListener('click', handleClick, true);
      document.removeEventListener('submit', handleSubmit, true);
      document.removeEventListener('mouseleave', handleLeave);
    };
  }, [isPreview, inspectOn]);

  if (!isPreview) return null;

  const postAction = (action: 'duplicate' | 'toggle_hide' | 'delete', sectionId: string) => {
    window.parent?.postMessage(
      { type: 'EDITOR_SECTION_ACTION', action, sectionId },
      window.location.origin
    );
  };

  const postInsertAfter = (sectionId: string) => {
    window.parent?.postMessage(
      { type: 'EDITOR_INSERT_AFTER', sectionId },
      window.location.origin
    );
  };

  return (
    <>
      {/* Hover outline + floating blue tag pill + bottom-edge quick "+" insert button */}
      {inspectOn && hoverRect && (
        <div
          aria-hidden="true"
          data-editor-overlay="true"
          className="pointer-events-none fixed z-[9998]"
          style={{
            top: hoverRect.top,
            left: hoverRect.left,
            width: hoverRect.width,
            height: hoverRect.height,
            outline: hoverRect.isBlock ? '2px dashed #2563EB' : '2px solid #2563EB',
            outlineOffset: '-2px',
            backgroundColor: hoverRect.isBlock
              ? 'rgba(37, 99, 235, 0.06)'
              : 'rgba(37, 99, 235, 0.025)',
          }}
        >
          <span
            className="absolute left-0 top-0 inline-flex max-w-full truncate rounded-b-[4px] bg-[#2563EB] px-2 py-0.5 font-sans text-[10px] font-semibold text-white shadow-sm"
            style={{
              transform: hoverRect.top < 24 ? 'translateY(0)' : 'translateY(-100%)',
            }}
          >
            {hoverRect.label}
          </span>

          {!hoverRect.isBlock && (
            <button
              type="button"
              title="Insert section below"
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                postInsertAfter(hoverRect.sectionId);
              }}
              className="pointer-events-auto absolute bottom-0 left-1/2 flex h-6 w-6 -translate-x-1/2 translate-y-1/2 cursor-pointer items-center justify-center rounded-full border-2 border-white bg-[#2563EB] text-white shadow-md transition-transform hover:scale-110"
            >
              <Plus className="h-3.5 w-3.5 stroke-[2.5]" />
            </button>
          )}
        </div>
      )}

      {/* Selected section persistent blue outline + bottom-center white pill quick-action toolbar */}
      {selectedRect && selectedRect.height > 20 && (
        <div
          data-editor-overlay="true"
          className="pointer-events-none fixed z-[9997]"
          style={{
            top: selectedRect.top,
            left: selectedRect.left,
            width: selectedRect.width,
            height: selectedRect.height,
            outline: '2px solid #2563EB',
            outlineOffset: '-2px',
          }}
        >
          <div className="pointer-events-auto absolute bottom-3 left-1/2 flex -translate-x-1/2 items-center gap-1 rounded-full border border-[#DBE2E6] bg-white px-2 py-1 shadow-lg">
            <span className="px-2 font-sans text-[11px] font-semibold text-[#003049]">
              {selectedRect.label}
            </span>
            <span className="h-4 w-px bg-[#DBE2E6]" />
            <button
              type="button"
              title="Duplicate section"
              onClick={() => postAction('duplicate', selectedRect.sectionId)}
              className="cursor-pointer rounded-full p-1.5 text-[#003049] transition-colors hover:bg-[#F5F7F9]"
            >
              <Copy className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              title="Hide / Show section"
              onClick={() => postAction('toggle_hide', selectedRect.sectionId)}
              className="cursor-pointer rounded-full p-1.5 text-[#003049] transition-colors hover:bg-[#F5F7F9]"
            >
              <Eye className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              title="Delete section"
              onClick={() => postAction('delete', selectedRect.sectionId)}
              className="cursor-pointer rounded-full p-1.5 text-[#8C2F39] transition-colors hover:bg-[#8C2F39]/10"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}
    </>
  );
}
