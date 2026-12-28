import { useEffect, useState } from 'react';

/**
 * Lightweight click-to-edit inspector overlay rendered inside storefront iframes
 * ONLY when `?preview=draft` is active and Inspect mode is enabled by `/admin/theme`.
 */
export function ThemePreviewInspector() {
  const [isPreview, setIsPreview] = useState(false);
  const [inspectOn, setInspectOn] = useState(true);
  const [hoverRect, setHoverRect] = useState<{
    top: number;
    left: number;
    width: number;
    height: number;
    label: string;
    isBlock: boolean;
  } | null>(null);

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
      if (e.data?.type === 'EDITOR_SCROLL_TO_SECTION' && e.data.sectionId) {
        const el = document.querySelector(`[data-section-id="${e.data.sectionId}"]`);
        if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    };
    window.addEventListener('message', onMsg);
    return () => window.removeEventListener('message', onMsg);
  }, []);

  useEffect(() => {
    if (!isPreview || !inspectOn) {
      setHoverRect(null);
      return;
    }

    const resolveTarget = (el: EventTarget | null) => {
      if (!(el instanceof Element)) return null;
      const blockEl = el.closest('[data-block-id]') as HTMLElement | null;
      const sectionEl = el.closest('[data-section-id]') as HTMLElement | null;
      if (!blockEl && !sectionEl) return null;
      const target = blockEl || sectionEl!;
      const sectionId =
        target.getAttribute('data-section-id') ||
        sectionEl?.getAttribute('data-section-id') ||
        '';
      const blockId = blockEl?.getAttribute('data-block-id') || null;
      const secLabel =
        sectionEl?.getAttribute('data-section-label') ||
        sectionEl?.getAttribute('data-section-type') ||
        'Section';
      const blkLabel = blockEl?.getAttribute('data-block-label') || null;
      return {
        target,
        sectionId,
        blockId,
        label: blkLabel ? `${secLabel} · ${blkLabel}` : secLabel,
        isBlock: Boolean(blockEl),
      };
    };

    const handleMove = (e: MouseEvent) => {
      const info = resolveTarget(e.target);
      if (!info) {
        setHoverRect(null);
        return;
      }
      const rect = info.target.getBoundingClientRect();
      setHoverRect({
        top: rect.top,
        left: rect.left,
        width: rect.width,
        height: rect.height,
        label: info.label,
        isBlock: info.isBlock,
      });
    };

    const handleClick = (e: MouseEvent) => {
      const info = resolveTarget(e.target);
      if (!info || !info.sectionId) return;
      e.preventDefault();
      e.stopPropagation();
      window.parent?.postMessage(
        {
          type: 'EDITOR_SELECT_NODE',
          sectionId: info.sectionId,
          blockId: info.blockId,
        },
        window.location.origin
      );
    };

    const handleLeave = () => setHoverRect(null);

    document.addEventListener('mousemove', handleMove, true);
    document.addEventListener('click', handleClick, true);
    document.addEventListener('mouseleave', handleLeave);

    return () => {
      document.removeEventListener('mousemove', handleMove, true);
      document.removeEventListener('click', handleClick, true);
      document.removeEventListener('mouseleave', handleLeave);
    };
  }, [isPreview, inspectOn]);

  if (!isPreview || !inspectOn || !hoverRect) return null;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed z-[9999]"
      style={{
        top: hoverRect.top,
        left: hoverRect.left,
        width: hoverRect.width,
        height: hoverRect.height,
        outline: hoverRect.isBlock ? '2px dashed #003049' : '2px solid #003049',
        outlineOffset: '-2px',
        backgroundColor: hoverRect.isBlock ? 'rgba(0, 48, 73,0.08)' : 'rgba(0, 48, 73,0.04)',
      }}
    >
      <span
        className="absolute left-0 top-0 inline-flex max-w-full truncate px-2 py-0.5 font-sans text-[10px] font-semibold text-[#FFFFFF] shadow-sm"
        style={{
          backgroundColor: '#003049',
          transform: hoverRect.top < 22 ? 'translateY(0)' : 'translateY(-100%)',
        }}
      >
        {hoverRect.label}
      </span>
    </div>
  );
}
