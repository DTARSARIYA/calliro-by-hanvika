import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { Check, Copy, Eye, Plus, RotateCcw, Trash2, Type, X } from 'lucide-react';
import { isPreviewDraftMode, resolveTemplateForRoute } from '@/lib/useThemeTemplate';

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

interface TextEditTarget {
  originalText: string;
  currentText: string;
  top: number;
  left: number;
  width: number;
  height: number;
}

const NON_TEXT_TAGS = new Set([
  'SCRIPT',
  'STYLE',
  'NOSCRIPT',
  'INPUT',
  'TEXTAREA',
  'SELECT',
  'OPTION',
  'SVG',
  'PATH',
  'IMG',
]);

/**
 * Shopify OS 2.0-style click-to-edit inspector overlay rendered inside storefront
 * iframes ONLY when `?preview=draft` (or named customizer iframe) is active.
 * ZERO blue/emerald overlays ever render on the public storefront.
 */
export function ThemePreviewInspector() {
  const location = useLocation();
  const [isPreview, setIsPreview] = useState(false);
  const [inspectOn, setInspectOn] = useState(true);
  const [textEditOn, setTextEditOn] = useState(false);
  const [selectedSectionId, setSelectedSectionId] = useState<string | null>(null);
  const [selectedBlockId, setSelectedBlockId] = useState<string | null>(null);
  const [hoverRect, setHoverRect] = useState<OverlayRect | null>(null);
  const [selectedRect, setSelectedRect] = useState<OverlayRect | null>(null);
  const [textHoverRect, setTextHoverRect] = useState<TextEditTarget | null>(null);
  const [editingText, setEditingText] = useState<TextEditTarget | null>(null);
  const [draftTextValue, setDraftTextValue] = useState('');

  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (!isPreviewDraftMode()) return;
    setIsPreview(true);

    const onMsg = (e: MessageEvent) => {
      if (e.origin !== window.location.origin) return;
      if (e.data?.type === 'EDITOR_SET_INSPECT') {
        setInspectOn(Boolean(e.data.enabled));
        if (!e.data.enabled) setHoverRect(null);
      }
      if (e.data?.type === 'EDITOR_SET_TEXT_EDIT') {
        const enabled = Boolean(e.data.enabled);
        setTextEditOn(enabled);
        if (!enabled) {
          setTextHoverRect(null);
          setEditingText(null);
        }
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

  // Broadcast EVERY client-side route navigation inside the preview iframe to /admin/theme
  useEffect(() => {
    if (!isPreview || typeof window === 'undefined') return;
    if (location.pathname.startsWith('/admin')) return;
    const { resourceType, slug } = resolveTemplateForRoute(location.pathname);
    setHoverRect(null);
    setSelectedRect(null);
    window.parent?.postMessage(
      {
        type: 'PREVIEW_ROUTE_CHANGED',
        resourceType,
        slug,
        pathname: location.pathname,
        search: location.search,
      },
      window.location.origin
    );
    window.parent?.postMessage(
      { type: 'CALLIRO_PREVIEW_READY' },
      window.location.origin
    );
  }, [isPreview, location.pathname, location.search]);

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

  // Inline "Edit ANY Text" mode (click any text when textEditOn is active, OR double-click any text anytime inside preview)
  useEffect(() => {
    if (!isPreview) return;

    const findLeafTextTarget = (raw: EventTarget | null): TextEditTarget | null => {
      if (!(raw instanceof Element)) return null;
      if (raw.closest('[data-editor-overlay="true"]')) return null;
      if (NON_TEXT_TAGS.has(raw.tagName)) return null;

      const directText = Array.from(raw.childNodes).find(
        (n) => n.nodeType === Node.TEXT_NODE && (n.nodeValue || '').trim().length > 0
      ) as Text | undefined;
      if (!directText) return null;

      const textVal = (directText.nodeValue || '').trim();
      if (!textVal || textVal.length > 260) return null;

      const rect = raw.getBoundingClientRect();
      if (rect.width < 4 || rect.height < 4) return null;
      return {
        originalText: textVal,
        currentText: textVal,
        top: rect.top,
        left: rect.left,
        width: rect.width,
        height: rect.height,
      };
    };

    const onTextMove = (e: MouseEvent) => {
      if (!textEditOn || editingText) return;
      setTextHoverRect(findLeafTextTarget(e.target));
    };

    const openEditorForEvent = (e: MouseEvent) => {
      const target = findLeafTextTarget(e.target);
      if (!target) return;
      e.preventDefault();
      e.stopPropagation();
      setEditingText(target);
      setDraftTextValue(target.currentText);
      setTextHoverRect(null);
    };

    const onTextClick = (e: MouseEvent) => {
      if (!textEditOn) return;
      if ((e.target as Element | null)?.closest('[data-editor-overlay="true"]')) return;
      openEditorForEvent(e);
    };

    const onDblClick = (e: MouseEvent) => {
      if ((e.target as Element | null)?.closest('[data-editor-overlay="true"]')) return;
      openEditorForEvent(e);
    };

    document.addEventListener('mousemove', onTextMove, true);
    document.addEventListener('click', onTextClick, true);
    document.addEventListener('dblclick', onDblClick, true);
    return () => {
      document.removeEventListener('mousemove', onTextMove, true);
      document.removeEventListener('click', onTextClick, true);
      document.removeEventListener('dblclick', onDblClick, true);
    };
  }, [isPreview, textEditOn, editingText]);

  useEffect(() => {
    if (!isPreview || !inspectOn || textEditOn) {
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

      // Always let real navigation & interactive controls work seamlessly inside preview
      const interactiveEl = target?.closest(
        'a[href], button, input, select, textarea, label, [role="button"], [role="tab"], [role="menuitem"], [role="link"]'
      );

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

      if (!interactiveEl) {
        e.preventDefault();
        e.stopPropagation();
      }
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
  }, [isPreview, inspectOn, textEditOn]);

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

      {/* Text Edit Mode Hover Highlight */}
      {textEditOn && textHoverRect && !editingText && (
        <div
          aria-hidden="true"
          data-editor-overlay="true"
          className="pointer-events-none fixed z-[9999]"
          style={{
            top: textHoverRect.top - 2,
            left: textHoverRect.left - 3,
            width: textHoverRect.width + 6,
            height: textHoverRect.height + 4,
            outline: '2px dashed #059669',
            backgroundColor: 'rgba(5, 150, 105, 0.08)',
            borderRadius: '4px',
          }}
        >
          <span
            className="absolute left-0 top-0 inline-flex items-center gap-1 rounded-[4px] bg-[#059669] px-1.5 py-0.5 font-sans text-[9.5px] font-semibold text-white shadow-sm"
            style={{
              transform: textHoverRect.top < 24 ? 'translateY(0)' : 'translateY(-100%)',
            }}
          >
            <Type className="h-2.5 w-2.5" /> Edit text
          </span>
        </div>
      )}

      {/* Inline Text Editor Popover */}
      {editingText && (
        <div
          data-editor-overlay="true"
          className="fixed z-[10000] w-[300px] rounded-[10px] border border-[#059669] bg-white p-3 shadow-2xl"
          style={{
            top: Math.min(
              Math.max(16, editingText.top + editingText.height + 8),
              window.innerHeight - 150
            ),
            left: Math.min(Math.max(16, editingText.left), window.innerWidth - 316),
          }}
          onClick={(e) => e.stopPropagation()}
        >
          <div className="mb-2 flex items-center justify-between">
            <span className="inline-flex items-center gap-1 text-[10.5px] font-semibold uppercase tracking-[0.06em] text-[#059669]">
              <Type className="h-3 w-3" /> Edit Text
            </span>
            <button
              type="button"
              onClick={() => setEditingText(null)}
              className="cursor-pointer rounded p-0.5 text-[#616161] hover:bg-[#F3F4F6]"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
          <textarea
            autoFocus
            rows={2}
            value={draftTextValue}
            onChange={(e) => setDraftTextValue(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Escape') setEditingText(null);
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                window.parent?.postMessage(
                  {
                    type: 'EDITOR_SET_TEXT_OVERRIDE',
                    originalText: editingText.originalText,
                    newText: draftTextValue,
                  },
                  window.location.origin
                );
                setEditingText(null);
              }
            }}
            className="w-full rounded-[6px] border border-[#D4D4D4] px-2.5 py-1.5 font-sans text-[12.5px] text-[#002235] focus:border-[#059669] focus:outline-none"
          />
          <div className="mt-2 flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => {
                window.parent?.postMessage(
                  {
                    type: 'EDITOR_DELETE_TEXT_OVERRIDE',
                    originalText: editingText.originalText,
                  },
                  window.location.origin
                );
                setEditingText(null);
              }}
              className="inline-flex cursor-pointer items-center gap-1 text-[11px] font-medium text-[#616161] hover:text-[#C5283D]"
            >
              <RotateCcw className="h-3 w-3" /> Reset
            </button>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setEditingText(null)}
                className="cursor-pointer rounded-[6px] border border-[#D4D4D4] px-2.5 py-1 text-[11px] font-medium text-[#202223]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  window.parent?.postMessage(
                    {
                      type: 'EDITOR_SET_TEXT_OVERRIDE',
                      originalText: editingText.originalText,
                      newText: draftTextValue,
                    },
                    window.location.origin
                  );
                  setEditingText(null);
                }}
                className="inline-flex cursor-pointer items-center gap-1 rounded-[6px] bg-[#059669] px-3 py-1 text-[11px] font-semibold text-white hover:bg-[#047857]"
              >
                <Check className="h-3 w-3" /> Apply
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
