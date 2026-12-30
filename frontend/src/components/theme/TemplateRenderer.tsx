import { useState } from 'react';
import { Minus, Plus } from 'lucide-react';
import Link from '@/compat/link';
import { Container } from '@/components/ui/Container';
import { buttonClasses } from '@/components/ui/Button';
import { DiamondShapesSection } from '@/components/home/DiamondShapesSection';
import { BrandPromisesSection } from '@/components/home/BrandPromisesSection';
import { CuratedLooksSection } from '@/components/home/CuratedLooksSection';
import { MediaRenderer } from '@/components/ui/MediaRenderer';
import type { ThemeSection } from '@/types/theme';

function scopeSectionCss(sectionId: string, rawCss?: string): string {
  if (!rawCss || typeof rawCss !== 'string') return '';
  // Strip unsafe constructs (@import, script tags, expression(), javascript:)
  const cleaned = rawCss
    .replace(/@import[^;]*;?/gi, '')
    .replace(/<\/?script[^>]*>/gi, '')
    .replace(/expression\s*\([^)]*\)/gi, '')
    .replace(/javascript\s*:/gi, '')
    .trim();
  if (!cleaned) return '';
  return `[data-section-id="${sectionId}"] { ${cleaned} }`;
}

function InlineFaqSection({ section }: { section: ThemeSection }) {
  const [openIdx, setOpenIdx] = useState<number | null>(0);
  const blocks = (section.blocks || []).filter((b) => b.visible !== false);

  return (
    <section
      data-section-id={section.id}
      data-section-type={section.type}
      data-section-label={section.label || 'FAQ Accordion'}
      className="bg-white py-14"
    >
      <Container className="max-w-4xl">
        {section.heading && (
          <h2 className="mb-8 font-display text-[30px] font-normal leading-tight text-[var(--color-primary-ink)] sm:text-[34px]">
            {section.heading}
          </h2>
        )}
        <div className="divide-y divide-[var(--color-primary-subtle)] border-y border-[var(--color-primary-subtle)]">
          {blocks.map((b, i) => {
            const isOpen = openIdx === i;
            const q = String(b.settings?.question || b.label || 'Question');
            const a = String(b.settings?.answer || '');
            return (
              <div key={b.id} data-block-id={b.id} data-block-label={q}>
                <button
                  type="button"
                  onClick={() => setOpenIdx(isOpen ? null : i)}
                  className="flex w-full cursor-pointer items-center justify-between gap-4 py-4 text-left"
                >
                  <span className="font-sans text-[15px] font-medium text-[var(--color-primary-ink)]">
                    {q}
                  </span>
                  {isOpen ? (
                    <Minus className="h-4 w-4 shrink-0 text-[var(--color-primary)]" />
                  ) : (
                    <Plus className="h-4 w-4 shrink-0 text-[var(--color-primary-muted)]" />
                  )}
                </button>
                {isOpen && a && (
                  <p className="pb-4 font-sans text-sm leading-relaxed text-[var(--color-primary-muted)]">
                    {a}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </Container>
    </section>
  );
}

/**
 * Universal OS 2.0 Section Renderer for secondary storefront routes
 * (`/jewelry`, `/products/:slug`, `/about`, `/contact`, `/cart`, `/checkout`, etc.).
 *
 * IMPORTANT: Never wraps sections in `overflow: hidden` or persistent `transform`
 * so `position: sticky` and `position: fixed` descendants work cleanly.
 */
export function TemplateRenderer({
  sections,
  excludeTypes = [],
}: {
  sections: ThemeSection[];
  excludeTypes?: string[];
}) {
  const excluded = new Set(excludeTypes);
  const visible = sections.filter(
    (s) => s.visible !== false && !excluded.has(s.type)
  );

  if (visible.length === 0) return null;

  return (
    <>
      {visible.map((section) => {
        const customCss = (section.config as { customCss?: string } | undefined)?.customCss;
        const scopedCss = scopeSectionCss(section.id, customCss);
        return (
          <div key={section.id} className="contents">
            {scopedCss && <style dangerouslySetInnerHTML={{ __html: scopedCss }} />}
            {(() => {
              switch (section.type) {
          case 'diamond_shapes':
            return <DiamondShapesSection themeSection={section} />;

          case 'brand_promises':
            return (
              <div
                data-section-id={section.id}
                data-section-type={section.type}
                data-section-label={section.label || 'Trust Promises'}
              >
                <BrandPromisesSection />
              </div>
            );

          case 'curated_looks':
            return <CuratedLooksSection themeSection={section} />;

          case 'faq_accordion':
            return <InlineFaqSection section={section} />;

          case 'editorial_banner':
            return (
              <section
                data-section-id={section.id}
                data-section-type={section.type}
                data-section-label={section.label || 'Editorial Banner'}
                className="bg-[var(--color-secondary)] py-12 sm:py-16"
              >
                <Container>
                  <div
                    className={`grid grid-cols-1 items-center gap-8 ${
                      section.mediaUrl ? 'lg:grid-cols-2' : 'max-w-3xl'
                    }`}
                  >
                    <div className="space-y-4">
                      {section.eyebrow && (
                        <p className="font-sans text-[11px] font-semibold uppercase tracking-[0.16em] text-[var(--color-primary)]">
                          {section.eyebrow}
                        </p>
                      )}
                      {section.heading && (
                        <h2 className="font-display text-[30px] font-normal leading-tight text-[var(--color-primary-ink)] sm:text-[38px]">
                          {section.heading}
                        </h2>
                      )}
                      {section.body && (
                        <p className="max-w-lg font-sans text-sm leading-relaxed text-[var(--color-primary-muted)]">
                          {section.body}
                        </p>
                      )}
                      {section.ctaLabel && section.ctaHref && (
                        <Link
                          href={section.ctaHref}
                          className={buttonClasses('primary', 'md', 'mt-2')}
                        >
                          {section.ctaLabel}
                        </Link>
                      )}
                    </div>
                    {section.mediaUrl && (
                      <div className="aspect-[16/10] w-full overflow-hidden rounded-[8px] bg-[var(--color-secondary-soft)]">
                        <MediaRenderer
                          src={section.mediaUrl}
                          alt={section.heading || 'Calliro by Hanvika'}
                          className="h-full w-full object-cover"
                        />
                      </div>
                    )}
                  </div>
                </Container>
              </section>
            );

          case 'rich_text':
            return (
              <section
                data-section-id={section.id}
                data-section-type={section.type}
                data-section-label={section.label || 'Rich Text'}
                className="bg-[var(--color-secondary)] py-10 sm:py-12"
              >
                <Container className="max-w-3xl text-center">
                  {section.eyebrow && (
                    <p className="mb-2 font-sans text-[11px] font-semibold uppercase tracking-[0.16em] text-[var(--color-primary)]">
                      {section.eyebrow}
                    </p>
                  )}
                  {section.heading && (
                    <h2 className="font-display text-[28px] font-normal leading-tight text-[var(--color-primary-ink)] sm:text-[36px]">
                      {section.heading}
                    </h2>
                  )}
                  {section.body && (
                    <p className="mx-auto mt-3 max-w-2xl font-sans text-sm leading-relaxed text-[var(--color-primary-muted)]">
                      {section.body}
                    </p>
                  )}
                  {section.ctaLabel && section.ctaHref && (
                    <Link
                      href={section.ctaHref}
                      className={buttonClasses('primary', 'md', 'mt-5')}
                    >
                      {section.ctaLabel}
                    </Link>
                  )}
                </Container>
              </section>
            );

          default:
            return null;
              }
            })()}
          </div>
        );
      })}
    </>
  );
}
