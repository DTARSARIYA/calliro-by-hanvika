import { useState } from 'react';
import { Header } from '@/components/layout/Header';
import { Footer } from '@/components/layout/Footer';
import { Container } from '@/components/ui/Container';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { ProductCard } from '@/components/catalog/ProductCard';
import { TemplateRenderer } from '@/components/theme/TemplateRenderer';
import { useThemeTemplate } from '@/lib/useThemeTemplate';
import { apiFetch } from '@/lib/api';
import type { ProductListItem } from '@/types';

interface RecItem {
  id: number;
  name: string;
  slug: string;
  categoryName: string;
  categorySlug?: string;
  occasion: string | null;
  isDemo: boolean;
  imageUrl?: string | null;
}

export default function StyleQuizPage() {
  const { sections: templateSections } = useThemeTemplate('page', 'style-quiz');
  const mainSection =
    templateSections.find((s) => s.id === 'page-content' || s.type === 'rich_text') || null;
  const [occasion, setOccasion] = useState('Everyday Luxury');
  const [preferredPurity, setPreferredPurity] = useState('18K');
  const [preferredShape, setPreferredShape] = useState('');
  const [result, setResult] = useState<{ notice: string; recommendations: RecItem[] } | null>(null);

  async function runQuiz(e: React.FormEvent) {
    e.preventDefault();
    const res = await apiFetch<{ notice: string; recommendations: RecItem[] }>('/concierge/recommend', {
      method: 'POST',
      body: JSON.stringify({
        occasion: occasion || undefined,
        preferredPurity: preferredPurity || undefined,
        preferredShape: preferredShape || undefined,
      }),
    });
    setResult(res.data);
  }

  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <main className="flex-1 py-14">
        <Container className="max-w-4xl space-y-6">
          <div
            data-section-id={mainSection?.id || 'page-content'}
            data-section-type={mainSection?.type || 'rich_text'}
            data-section-label={mainSection?.label || 'Page Content'}
            className="rounded-sm border border-hairline bg-surface p-8"
          >
            <h1 className="font-display text-4xl font-medium text-ink">
              {mainSection?.heading || 'Guided Style & Occasion Quiz'}
            </h1>
            <p className="mt-2 text-xs text-stone">
              {mainSection?.body ||
                'Matches real Calliro catalog records directly from SQLite. External AI LLM integration is not active.'}
            </p>
            <form onSubmit={runQuiz} className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
              <select value={occasion} onChange={(e) => setOccasion(e.target.value)} className="rounded-sm border border-hairline bg-ivory px-3 py-2.5 text-xs">
                <option value="Everyday Luxury">Everyday Luxury</option>
                <option value="Bridal">Bridal</option>
                <option value="Festive">Festive</option>
                <option value="Gifting">Gifting</option>
              </select>
              <select value={preferredPurity} onChange={(e) => setPreferredPurity(e.target.value)} className="rounded-sm border border-hairline bg-ivory px-3 py-2.5 text-xs">
                <option value="14K">14K</option>
                <option value="18K">18K</option>
                <option value="22K">22K</option>
              </select>
              <select value={preferredShape} onChange={(e) => setPreferredShape(e.target.value)} className="rounded-sm border border-hairline bg-ivory px-3 py-2.5 text-xs">
                <option value="">Any Diamond Shape</option>
                <option value="Round">Round</option>
                <option value="Oval">Oval</option>
                <option value="Emerald">Emerald</option>
                <option value="Princess">Princess</option>
              </select>
              <Button type="submit" className="sm:col-span-3">Show Catalog Matches</Button>
            </form>
          </div>

          {result && (
            <div className="space-y-4">
              <p className="text-xs text-stone">{result.notice}</p>
              <div className="grid grid-cols-2 gap-4 sm:gap-5 md:grid-cols-3 lg:grid-cols-4">
                {result.recommendations.map((r) => {
                  const cardItem: ProductListItem = {
                    id: r.id,
                    name: r.name,
                    slug: r.slug,
                    shortDescription: null,
                    category: { name: r.categoryName, slug: r.categorySlug || '' },
                    collection: null,
                    occasion: r.occasion,
                    gender: null,
                    isReadyToShip: false,
                    isFeatured: false,
                    isDemo: r.isDemo,
                    status: 'active',
                    certifications: { hasIgiCert: false, hasSglCert: false, bisHallmarkCode: null },
                    primaryImage: r.imageUrl ? { url: r.imageUrl, altText: r.name } : null,
                    defaultVariant: null,
                    availablePurities: [],
                    availableShapes: [],
                    caratRange: null,
                    priceBreakup: null,
                    displayPricePaise: null,
                  };
                  return <ProductCard key={r.id} product={cardItem} variant="compact" />;
                })}
              </div>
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
