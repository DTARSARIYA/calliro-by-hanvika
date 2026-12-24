import { useState } from 'react';
import { Header } from '@/components/layout/Header';
import { Footer } from '@/components/layout/Footer';
import { Container } from '@/components/ui/Container';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { apiFetch } from '@/lib/api';

const SETTINGS = ['Classic Solitaire', 'Halo', 'Hidden Halo', 'Three-Stone', 'Cathedral'];
const SHAPES = ['Round', 'Oval', 'Emerald', 'Princess', 'Pear', 'Cushion'];

export default function CustomRingBuilderPage() {
  const [settingStyle, setSettingStyle] = useState('Classic Solitaire');
  const [metalType, setMetalType] = useState<'yellow_gold' | 'rose_gold' | 'white_gold' | 'platinum'>('yellow_gold');
  const [metalPurity, setMetalPurity] = useState<'14K' | '18K' | '22K' | '950'>('18K');
  const [diamondShape, setDiamondShape] = useState('Round');
  const [diamondCarat, setDiamondCarat] = useState(1.0);
  const [ringSize, setRingSize] = useState('12');
  const [engravingText, setEngravingText] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [result, setResult] = useState<{ referenceCode: string; pricingNotice: string } | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Illustrative proportional circle diameter (visual aid ONLY — not a guaranteed physical measurement)
  const previewPx = Math.min(84, Math.max(22, Math.round(18 + diamondCarat * 18)));

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setResult(null);
    try {
      const res = await apiFetch<{ referenceCode: string; pricingNotice: string }>('/custom-rings', {
        method: 'POST',
        body: JSON.stringify({
          settingStyle,
          metalType,
          metalPurity,
          diamondShape,
          diamondCarat,
          ringSize,
          engravingText: engravingText || undefined,
          contactPhone: contactPhone || undefined,
        }),
      });
      setResult(res.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to submit custom ring request.');
    }
  }

  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <main className="flex-1 py-12">
        <Container className="max-w-5xl">
          <div className="mb-8">
            <Badge tone="gold" className="mb-2">IN-07 • Custom Studio</Badge>
            <h1 className="font-display text-4xl font-medium text-ink">Custom Ring Builder</h1>
            <p className="mt-2 text-xs text-stone">
              Configure your setting, metal purity, diamond shape, carat weight, and engraving. Visual carat scale is illustrative only — final INR quote is confirmed by our specialists.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
            {/* Hand-Size Carat Visualizer (illustrative only) */}
            <div className="flex flex-col items-center justify-center rounded-sm border border-hairline bg-surface p-10 text-center">
              <p className="mb-6 text-[11px] font-semibold uppercase tracking-[0.16em] text-stone">
                Illustrative Carat Visualizer ({diamondCarat.toFixed(2)} ct {diamondShape})
              </p>
              <div className="relative flex h-56 w-40 items-center justify-center rounded-t-full border border-hairline bg-ivory">
                <div
                  style={{ width: `${previewPx}px`, height: `${previewPx}px` }}
                  className="flex items-center justify-center rounded-full border-2 border-champagne bg-surface text-[10px] font-semibold text-ink shadow-sm transition-all"
                >
                  {diamondCarat.toFixed(2)}
                </div>
              </div>
              <p className="mt-5 max-w-xs text-[11px] text-stone">
                Approximate relative proportion only. Not a guaranteed physical millimeter scale.
              </p>
            </div>

            {/* Form */}
            <form onSubmit={submit} className="space-y-4 rounded-sm border border-hairline bg-surface p-6">
              <div>
                <label className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.12em] text-stone">1. Setting Style</label>
                <select value={settingStyle} onChange={(e) => setSettingStyle(e.target.value)} className="w-full rounded-sm border border-hairline bg-ivory px-3 py-2 text-xs">
                  {SETTINGS.map((s) => <option key={s}>{s}</option>)}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.12em] text-stone">2. Metal</label>
                  <select value={metalType} onChange={(e) => setMetalType(e.target.value as typeof metalType)} className="w-full rounded-sm border border-hairline bg-ivory px-3 py-2 text-xs">
                    <option value="yellow_gold">Yellow Gold</option>
                    <option value="rose_gold">Rose Gold</option>
                    <option value="white_gold">White Gold</option>
                    <option value="platinum">Platinum</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.12em] text-stone">Purity</label>
                  <select value={metalPurity} onChange={(e) => setMetalPurity(e.target.value as typeof metalPurity)} className="w-full rounded-sm border border-hairline bg-ivory px-3 py-2 text-xs">
                    <option value="14K">14K</option>
                    <option value="18K">18K</option>
                    <option value="22K">22K</option>
                    <option value="950">950</option>
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.12em] text-stone">3. Diamond Shape</label>
                  <select value={diamondShape} onChange={(e) => setDiamondShape(e.target.value)} className="w-full rounded-sm border border-hairline bg-ivory px-3 py-2 text-xs">
                    {SHAPES.map((s) => <option key={s}>{s}</option>)}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.12em] text-stone">Carat ({diamondCarat.toFixed(2)} ct)</label>
                  <input type="range" min="0.25" max="3.0" step="0.25" value={diamondCarat} onChange={(e) => setDiamondCarat(Number(e.target.value))} className="mt-2 w-full accent-heritage" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <input required placeholder="Indian Ring Size" value={ringSize} onChange={(e) => setRingSize(e.target.value)} className="rounded-sm border border-hairline bg-ivory px-3 py-2 text-xs" />
                <input maxLength={30} placeholder="Engraving (optional)" value={engravingText} onChange={(e) => setEngravingText(e.target.value)} className="rounded-sm border border-hairline bg-ivory px-3 py-2 text-xs" />
              </div>
              <input placeholder="10-digit Mobile for Quote (optional)" value={contactPhone} onChange={(e) => setContactPhone(e.target.value.replace(/\D/g, '').slice(0, 10))} className="w-full rounded-sm border border-hairline bg-ivory px-3 py-2 text-xs" />
              <Button type="submit" className="w-full">Submit Custom Design Request</Button>
              {error && <p className="text-xs text-crimson">{error}</p>}
              {result && (
                <div className="rounded-sm border border-sage/40 bg-[#EDF5F0] p-3 text-xs text-sage">
                  <p className="font-semibold">Saved — Reference: {result.referenceCode}</p>
                  <p className="mt-1 text-stone">{result.pricingNotice}</p>
                </div>
              )}
            </form>
          </div>
        </Container>
      </main>
      <Footer />
    </div>
  );
}
