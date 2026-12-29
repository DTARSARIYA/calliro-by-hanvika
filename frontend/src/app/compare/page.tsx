import { useEffect, useState } from 'react';
import { Header } from '@/components/layout/Header';
import { Footer } from '@/components/layout/Footer';
import { Container } from '@/components/ui/Container';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { TemplateRenderer } from '@/components/theme/TemplateRenderer';
import { useThemeTemplate } from '@/lib/useThemeTemplate';
import { apiFetch } from '@/lib/api';
import { formatInrFromPaise } from '@/lib/format';
import type { ProductListItem } from '@/types';

interface CompareItem {
  id: number;
  name: string;
  slug: string;
  category: string;
  occasion: string | null;
  isDemo: boolean;
  isReadyToShip: boolean;
  variant: { metalPurity: string; diamondShape: string | null; diamondCarat: number | null } | null;
  priceBreakup: { finalTotalPaise: number | null; status: string } | null;
}

export default function ComparePage() {
  const { sections: templateSections } = useThemeTemplate('page', 'compare');
  const mainSection =
    templateSections.find((s) => s.id === 'page-content' || s.type === 'rich_text') || null;
  const [catalog, setCatalog] = useState<ProductListItem[]>([]);
  const [selected, setSelected] = useState<string[]>([]);
  const [compared, setCompared] = useState<CompareItem[]>([]);

  useEffect(() => {
    apiFetch<ProductListItem[]>('/products?limit=24')
      .then((res) => setCatalog(res.data))
      .catch(() => {});
  }, []);

  async function runCompare() {
    if (selected.length === 0) return;
    const res = await apiFetch<CompareItem[]>('/compare', {
      method: 'POST',
      body: JSON.stringify({ slugs: selected }),
    });
    setCompared(res.data);
  }

  function toggle(slug: string) {
    setSelected((prev) =>
      prev.includes(slug) ? prev.filter((s) => s !== slug) : prev.length < 4 ? [...prev, slug] : prev
    );
  }

  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <main className="flex-1 py-12">
        <Container className="max-w-5xl space-y-6">
          <div
            data-section-id={mainSection?.id || 'page-content'}
            data-section-type={mainSection?.type || 'rich_text'}
            data-section-label={mainSection?.label || 'Page Content'}
          >
            <h1 className="font-display text-4xl font-medium text-ink">
              {mainSection?.heading || 'Compare Up to 4 Pieces'}
            </h1>
            {mainSection?.body && (
              <p className="mt-2 text-xs text-stone">{mainSection.body}</p>
            )}
          </div>

          <div className="flex flex-wrap gap-2">
            {catalog.map((p) => (
              <button
                key={p.slug}
                type="button"
                onClick={() => toggle(p.slug)}
                className={`rounded-sm border px-3 py-1.5 text-xs ${
                  selected.includes(p.slug) ? 'border-heritage bg-heritage text-ivory' : 'border-hairline bg-surface text-ink'
                }`}
              >
                {p.name}
              </button>
            ))}
          </div>
          <Button onClick={runCompare} disabled={selected.length === 0}>
            Compare Selected ({selected.length}/4)
          </Button>

          {compared.length > 0 && (
            <div className="overflow-x-auto rounded-sm border border-hairline bg-surface">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-hairline bg-ivory">
                  <tr>
                    <th className="px-4 py-3 text-stone">Attribute</th>
                    {compared.map((c) => <th key={c.slug} className="px-4 py-3 font-display text-lg text-ink">{c.name}</th>)}
                  </tr>
                </thead>
                <tbody className="divide-y divide-hairline">
                  <tr><td className="px-4 py-3 text-stone">Category</td>{compared.map((c) => <td key={c.slug} className="px-4 py-3">{c.category}</td>)}</tr>
                  <tr><td className="px-4 py-3 text-stone">Purity</td>{compared.map((c) => <td key={c.slug} className="px-4 py-3">{c.variant?.metalPurity || '—'}</td>)}</tr>
                  <tr><td className="px-4 py-3 text-stone">Shape / Carat</td>{compared.map((c) => <td key={c.slug} className="px-4 py-3">{c.variant?.diamondShape || '—'} / {c.variant?.diamondCarat ?? '—'} ct</td>)}</tr>
                  <tr><td className="px-4 py-3 text-stone">Ready to Ship</td>{compared.map((c) => <td key={c.slug} className="px-4 py-3">{c.isReadyToShip ? 'Yes' : 'No'}</td>)}</tr>
                  <tr><td className="px-4 py-3 text-stone">INR Price</td>{compared.map((c) => <td key={c.slug} className="px-4 py-3">{formatInrFromPaise(c.priceBreakup?.finalTotalPaise)}</td>)}</tr>
                </tbody>
              </table>
            </div>
          )}
        </Container>
        <TemplateRenderer
          sections={templateSections}
          excludeTypes={mainSection ? ['rich_text'] : []}
        />
      </main>
      <Footer />
    </div>
  );
}
