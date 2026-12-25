import { useEffect, useState } from 'react';
import { Header } from '@/components/layout/Header';
import { Footer } from '@/components/layout/Footer';
import { Container } from '@/components/ui/Container';
import { Button } from '@/components/ui/Button';
import { useDocumentMeta } from '@/lib/useDocumentMeta';

export default function TypographyPreviewPage() {
  useDocumentMeta('Typography Verification | Calliro by Harvika');
  const [loadedFonts, setLoadedFonts] = useState<string[]>([]);
  const [headingFont, setHeadingFont] = useState('');
  const [bodyFont, setBodyFont] = useState('');

  useEffect(() => {
    document.fonts.ready.then(() => {
      const loaded: string[] = [];
      document.fonts.forEach((f) => {
        if (f.status === 'loaded') loaded.push(`${f.family} (${f.weight} ${f.style})`);
      });
      setLoadedFonts([...new Set(loaded)]);

      const h = document.getElementById('tp-hero');
      const p = document.getElementById('tp-para');
      if (h) setHeadingFont(getComputedStyle(h).fontFamily);
      if (p) setBodyFont(getComputedStyle(p).fontFamily);
    });
  }, []);

  return (
    <div className="flex min-h-screen flex-col bg-ivory">
      <Header />
      <main className="flex-1 py-14">
        <Container className="max-w-4xl space-y-10">
          <div className="rounded-[2px] border border-hairline bg-surface p-6 text-xs">
            <p className="font-medium text-ink">Loaded Fonts (`document.fonts`):</p>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-stone">
              {loadedFonts.length > 0 ? loadedFonts.map((f) => <li key={f}>{f}</li>) : <li>Checking fonts…</li>}
            </ul>
            <div className="mt-4 grid gap-2 border-t border-hairline pt-3 sm:grid-cols-2">
              <p><span className="font-medium text-ink">Heading computed:</span> {headingFont || '…'}</p>
              <p><span className="font-medium text-ink">Body computed:</span> {bodyFont || '…'}</p>
            </div>
          </div>

          <section className="space-y-6 rounded-[2px] border border-hairline bg-surface p-8">
            <div>
              <p className="mb-1 text-[11px] font-medium text-stone">Hero Heading — Orange Avenue</p>
              <h1 id="tp-hero" className="font-display text-5xl font-normal text-ink">
                Lab-Grown Diamond Fine Jewellery
              </h1>
            </div>

            <div>
              <p className="mb-1 text-[11px] font-medium text-stone">Section Heading — Orange Avenue</p>
              <h2 className="font-display text-3xl font-normal text-ink">
                Diamond by Shapes and Cuts
              </h2>
            </div>

            <div>
              <p className="mb-1 text-[11px] font-medium text-stone">Product Title — DM Sans</p>
              <p className="font-sans text-[15px] font-medium text-ink">
                Aurelia Solitaire Ring — 18K Yellow Gold • ₹48,500
              </p>
            </div>

            <div>
              <p className="mb-1 text-[11px] font-medium text-stone">Paragraph — DM Sans</p>
              <p id="tp-para" className="font-sans text-sm leading-relaxed text-stone">
                Contemporary Indian lab-grown diamond fine jewellery with transparent INR pricing, verified certificate records, and private video consultations.
              </p>
            </div>

            <div>
              <p className="mb-1 text-[11px] font-medium text-stone">Navigation Sample — DM Sans</p>
              <div className="flex flex-wrap gap-5 font-sans text-[11px] font-medium uppercase tracking-[0.06em] text-ink">
                <span>All Jewellery</span>
                <span>Solitaires</span>
                <span>Engagement Rings</span>
                <span>Earrings</span>
                <span>Necklaces</span>
              </div>
            </div>

            <div>
              <p className="mb-2 text-[11px] font-medium text-stone">Buttons — DM Sans</p>
              <div className="flex flex-wrap gap-3">
                <Button variant="primary">View All Jewellery</Button>
                <Button variant="outline">Book a Visit</Button>
              </div>
            </div>
          </section>
        </Container>
      </main>
      <Footer />
    </div>
  );
}
