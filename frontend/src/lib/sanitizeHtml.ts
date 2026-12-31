import DOMPurify from 'dompurify';

const SAFE_URL_PROTOCOLS = /^(?:(?:https?|mailto|tel):|\/|#)/i;

/**
 * Sanitizes untrusted CMS / rich-text HTML before rendering via `dangerouslySetInnerHTML`.
 * Preserves legitimate formatting (headings, paragraphs, lists, links, images, tables)
 * while stripping scripts, event handlers, iframes, and dangerous URIs.
 */
export function sanitizeHtml(dirty: string | null | undefined): string {
  if (!dirty || typeof dirty !== 'string') return '';

  const clean = DOMPurify.sanitize(dirty, {
    USE_PROFILES: { html: true },
    FORBID_TAGS: ['script', 'style', 'iframe', 'object', 'embed', 'form', 'input', 'button', 'textarea', 'select', 'meta', 'link', 'base'],
    FORBID_ATTR: ['onerror', 'onload', 'onclick', 'onmouseover', 'onfocus', 'onblur', 'srcdoc', 'formaction'],
    ALLOW_DATA_ATTR: false,
  });

  // Extra defense-in-depth for anchor/image href & src protocols
  if (typeof window !== 'undefined') {
    const template = document.createElement('template');
    template.innerHTML = clean;
    template.content.querySelectorAll('a[href]').forEach((el) => {
      const href = el.getAttribute('href') || '';
      if (!SAFE_URL_PROTOCOLS.test(href.trim())) {
        el.removeAttribute('href');
      } else if (el.getAttribute('target') === '_blank') {
        el.setAttribute('rel', 'noopener noreferrer');
      }
    });
    template.content.querySelectorAll('img[src]').forEach((el) => {
      const src = el.getAttribute('src') || '';
      if (!SAFE_URL_PROTOCOLS.test(src.trim())) {
        el.removeAttribute('src');
      }
    });
    return template.innerHTML;
  }

  return clean;
}

/**
 * Strictly scopes & sanitizes admin-provided custom CSS declarations to a section selector.
 * Blocks breakout braces (`}`), `@`-rules, `expression()`, `javascript:`, `url(...)`, and legacy IE vectors.
 */
export function scopeSafeSectionCss(sectionId: string, rawCss?: string): string {
  if (!rawCss || typeof rawCss !== 'string') return '';
  const safeId = String(sectionId || '').replace(/[^a-zA-Z0-9_-]/g, '');
  if (!safeId) return '';

  // Reject any attempt to break out of the declaration block or inject HTML/rules
  const cleaned = rawCss
    .replace(/<\/?[a-z][^>]*>/gi, '')
    .replace(/[{}]/g, '')
    .replace(/@[a-z-]+\b[^;]*;?/gi, '')
    .replace(/expression\s*\([^)]*\)/gi, '')
    .replace(/javascript\s*:/gi, '')
    .replace(/vbscript\s*:/gi, '')
    .replace(/behavior\s*:[^;]*;?/gi, '')
    .replace(/-moz-binding\s*:[^;]*;?/gi, '')
    .replace(/url\s*\([^)]*\)/gi, '')
    .trim();

  if (!cleaned) return '';
  return `[data-section-id="${safeId}"] { ${cleaned} }`;
}
