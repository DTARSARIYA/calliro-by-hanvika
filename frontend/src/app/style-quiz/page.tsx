import { useState } from 'react';
import Link from '@/compat/link';
import { Header } from '@/components/layout/Header';
import { Footer } from '@/components/layout/Footer';
import { Container } from '@/components/ui/Container';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { apiFetch } from '@/lib/api';

interface RecItem {
  id: number;
  name: string;
  slug: string;
  categoryName: string;
  occasion: string | null;
  isDemo: boolean;
}

export default function StyleQuizPage() {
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
        <Container className="max-w-3xl space-y-6">
          <div className="rounded-sm border border-hairline bg-surface p-8">
            <Badge tone="gold" className="mb-2">IN-10 • Style Discovery</Badge>
            <h1 className="font-display text-4xl font-medium text-ink">Guided Style &amp; Occasion Quiz</h1>
            <p className="mt-2 text-xs text-stone">
              Matches real Calliro catalog records directly from SQLite. External AI LLM integration is not active.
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
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {result.recommendations.map((r) => (
                  <Link key={r.id} href={`/products/${r.slug}`} className="rounded-sm border border-hairline bg-surface p-5 hover:border-champagne">
                    <p className="text-[10px] uppercase tracking-[0.14em] text-stone">{r.categoryName}</p>
                    <p className="mt-1 font-display text-2xl text-ink">{r.name}</p>
                    {r.isDemo && <Badge tone="amber" className="mt-2">DEMO DATA</Badge>}
                  </Link>
                ))}
              </div>
            </div>
          )}
        </Container>
      </main>
      <Footer />
    </div>
  );
}
