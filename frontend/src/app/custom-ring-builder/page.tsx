import { useState } from 'react';
import Link from '@/compat/link';
import { MessageCircle, PhoneCall } from 'lucide-react';
import { Header } from '@/components/layout/Header';
import { Footer } from '@/components/layout/Footer';
import { Container } from '@/components/ui/Container';
import { Button } from '@/components/ui/Button';
import { apiFetch } from '@/lib/api';

const SETTINGS = ['Classic Solitaire', 'Halo', 'Hidden Halo', 'Three-Stone', 'Cathedral'];
const SHAPES = ['Round', 'Oval', 'Emerald', 'Princess', 'Pear', 'Cushion'];

export default function CustomRingBuilderPage() {
  const [selectedType, setSelectedType] = useState<'bracelets' | 'necklaces' | null>(null);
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
      setError(err instanceof Error ? err.message : 'Unable to submit custom request.');
    }
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#FDF5F2]">
      <Header minimal />

      <main className="relative flex-1">
        {/* Split-Screen Hero & Category Selector */}
        <section className="grid min-h-[calc(100vh-140px)] grid-cols-1 lg:grid-cols-[30%_70%]">
          {/* Left Column (~30%): Full-height Editorial Photo */}
          <div className="relative hidden min-h-[520px] overflow-hidden bg-[#EFE6E0] lg:block">
            <img
              src="/images/calliro/occ-engagement.jpg"
              alt="Custom Lab-Grown Diamond Jewellery"
              className="h-full w-full object-cover object-center"
            />
          </div>

          {/* Right Column (~70%): Centered Content on Soft Blush/Cream */}
          <div className="flex flex-col items-center justify-center bg-[#FDF5F2] px-6 py-14 text-center sm:px-12 lg:px-20">
            <p className="text-[11px] font-medium uppercase tracking-[0.18em] text-[#6B4A4A]">
              YOUR STORY, YOUR SPARKLE
            </p>

            <h1 className="mt-3 font-display text-[38px] font-normal leading-[1.1] text-[#4A1E1E] sm:text-[52px]">
              For Every Chapter
              <br />
              of You
            </h1>

            <p className="mt-4 max-w-xl font-sans text-[14.5px] leading-relaxed text-[#3A2E2C]">
              Design your own personalized lab-grown diamond chain — whether it’s a necklace or
              bracelet — with our online builder, and celebrate every chapter of your journey with
              timeless brilliance and meaningful charms.
            </p>

            {/* 2 Side-by-Side Category Cards */}
            <div className="mt-10 grid w-full max-w-[460px] grid-cols-2 gap-6">
              <button
                type="button"
                onClick={() => setSelectedType('bracelets')}
                className="group flex flex-col items-center text-center focus:outline-none"
              >
                <div className="aspect-square w-full overflow-hidden rounded-[8px] border border-[#EADCD6] bg-white shadow-sm transition-transform duration-300 group-hover:-translate-y-1 group-hover:shadow-md">
                  <img
                    src="/images/calliro/cat-bracelets.avif"
                    alt="Bracelets"
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                </div>
                <span className="mt-3 font-sans text-[14px] font-medium text-[#2C2220] group-hover:text-[#4A1E1E]">
                  Bracelets
                </span>
              </button>

              <button
                type="button"
                onClick={() => setSelectedType('necklaces')}
                className="group flex flex-col items-center text-center focus:outline-none"
              >
                <div className="aspect-square w-full overflow-hidden rounded-[8px] border border-[#EADCD6] bg-white shadow-sm transition-transform duration-300 group-hover:-translate-y-1 group-hover:shadow-md">
                  <img
                    src="/images/calliro/cat-necklaces.avif"
                    alt="Necklaces"
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                </div>
                <span className="mt-3 font-sans text-[14px] font-medium text-[#2C2220] group-hover:text-[#4A1E1E]">
                  Necklaces
                </span>
              </button>
            </div>
          </div>
        </section>

        {/* Interactive Configurator (revealed when Bracelets or Necklaces is clicked) */}
        {selectedType && (
          <section className="border-t border-[#EADCD6] bg-white py-14">
            <Container className="max-w-5xl">
              <div className="mb-8 flex items-center justify-between">
                <div>
                  <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-[#6B4A4A]">
                    Custom {selectedType === 'bracelets' ? 'Bracelet' : 'Necklace'} Studio
                  </p>
                  <h2 className="mt-1 font-display text-3xl text-[#4A1E1E]">
                    Personalize Your Design
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedType(null)}
                  className="text-xs font-medium text-[#6B4A4A] underline underline-offset-4 hover:text-[#4A1E1E]"
                >
                  Close Builder
                </button>
              </div>

              <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
                <div className="flex flex-col items-center justify-center rounded-[8px] border border-[#EADCD6] bg-[#FDF5F2] p-10 text-center">
                  <p className="mb-6 text-[11px] font-semibold uppercase tracking-[0.16em] text-[#6B4A4A]">
                    Illustrative Carat Visualizer ({diamondCarat.toFixed(2)} ct {diamondShape})
                  </p>
                  <div className="relative flex h-56 w-40 items-center justify-center rounded-t-full border border-[#EADCD6] bg-white">
                    <div
                      style={{ width: `${previewPx}px`, height: `${previewPx}px` }}
                      className="flex items-center justify-center rounded-full border-2 border-[#B69A70] bg-[#FDF5F2] text-[10px] font-semibold text-[#24211F] shadow-sm transition-all"
                    >
                      {diamondCarat.toFixed(2)}
                    </div>
                  </div>
                  <p className="mt-5 max-w-xs text-[11px] text-[#706A66]">
                    Approximate relative proportion only. Final INR quote is confirmed by our specialists.
                  </p>
                </div>

                <form onSubmit={submit} className="space-y-4 rounded-[8px] border border-[#EADCD6] bg-white p-6">
                  <div>
                    <label className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.12em] text-[#706A66]">
                      1. Setting Style
                    </label>
                    <select
                      value={settingStyle}
                      onChange={(e) => setSettingStyle(e.target.value)}
                      className="w-full rounded-[6px] border border-[#E8E5E1] bg-[#FDF5F2] px-3 py-2 text-xs"
                    >
                      {SETTINGS.map((s) => (
                        <option key={s}>{s}</option>
                      ))}
                    </select>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.12em] text-[#706A66]">
                        2. Metal
                      </label>
                      <select
                        value={metalType}
                        onChange={(e) => setMetalType(e.target.value as typeof metalType)}
                        className="w-full rounded-[6px] border border-[#E8E5E1] bg-[#FDF5F2] px-3 py-2 text-xs"
                      >
                        <option value="yellow_gold">Yellow Gold</option>
                        <option value="rose_gold">Rose Gold</option>
                        <option value="white_gold">White Gold</option>
                        <option value="platinum">Platinum</option>
                      </select>
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.12em] text-[#706A66]">
                        Purity
                      </label>
                      <select
                        value={metalPurity}
                        onChange={(e) => setMetalPurity(e.target.value as typeof metalPurity)}
                        className="w-full rounded-[6px] border border-[#E8E5E1] bg-[#FDF5F2] px-3 py-2 text-xs"
                      >
                        <option value="14K">14K</option>
                        <option value="18K">18K</option>
                        <option value="22K">22K</option>
                        <option value="950">950</option>
                      </select>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.12em] text-[#706A66]">
                        3. Diamond Shape
                      </label>
                      <select
                        value={diamondShape}
                        onChange={(e) => setDiamondShape(e.target.value)}
                        className="w-full rounded-[6px] border border-[#E8E5E1] bg-[#FDF5F2] px-3 py-2 text-xs"
                      >
                        {SHAPES.map((s) => (
                          <option key={s}>{s}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.12em] text-[#706A66]">
                        Carat ({diamondCarat.toFixed(2)} ct)
                      </label>
                      <input
                        type="range"
                        min="0.25"
                        max="3.0"
                        step="0.25"
                        value={diamondCarat}
                        onChange={(e) => setDiamondCarat(Number(e.target.value))}
                        className="mt-2 w-full accent-[#5A413F]"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.12em] text-[#706A66]">
                        Size / Length
                      </label>
                      <input
                        type="text"
                        value={ringSize}
                        onChange={(e) => setRingSize(e.target.value)}
                        className="w-full rounded-[6px] border border-[#E8E5E1] bg-[#FDF5F2] px-3 py-2 text-xs"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.12em] text-[#706A66]">
                        Engraving (optional)
                      </label>
                      <input
                        type="text"
                        maxLength={25}
                        value={engravingText}
                        onChange={(e) => setEngravingText(e.target.value)}
                        placeholder="Initials or date"
                        className="w-full rounded-[6px] border border-[#E8E5E1] bg-[#FDF5F2] px-3 py-2 text-xs"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.12em] text-[#706A66]">
                      Phone for Specialist Follow-Up
                    </label>
                    <input
                      type="tel"
                      value={contactPhone}
                      onChange={(e) => setContactPhone(e.target.value)}
                      placeholder="+91"
                      className="w-full rounded-[6px] border border-[#E8E5E1] bg-[#FDF5F2] px-3 py-2 text-xs"
                    />
                  </div>

                  {error && <p className="text-xs text-[#8C2F39]">{error}</p>}
                  {result && (
                    <div className="rounded-[6px] border border-[#2F5D46]/40 bg-[#EDF7F1] p-4 text-xs">
                      <p className="font-semibold text-[#2F5D46]">
                        Request saved: {result.referenceCode}
                      </p>
                      <p className="mt-1 text-[#24211F]">{result.pricingNotice}</p>
                    </div>
                  )}

                  <Button type="submit" className="w-full">
                    Submit Custom Request
                  </Button>
                </form>
              </div>
            </Container>
          </section>
        )}

        {/* Right Edge Floating Utility Elements */}
        <div className="fixed right-0 top-1/2 z-30 hidden -translate-y-1/2 flex-col items-end gap-3 md:flex">
          <Link
            href="/appointments"
            style={{ writingMode: 'vertical-rl' }}
            className="rotate-180 rounded-r-[6px] bg-[#F7ECE8] px-2 py-3.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#4A1E1E] shadow-sm transition-colors hover:bg-[#4A1E1E] hover:text-white"
          >
            BOOK STORE RIDE
          </Link>
        </div>

        <div className="fixed bottom-5 right-5 z-30 flex flex-col gap-2.5">
          <Link
            href="/appointments"
            aria-label="WhatsApp Consultation"
            className="flex h-11 w-11 items-center justify-center rounded-full bg-[#25D366] text-white shadow-md transition-transform hover:scale-105"
          >
            <PhoneCall className="h-5 w-5" />
          </Link>
          <Link
            href="/contact"
            aria-label="Live Chat Support"
            className="flex h-11 w-11 items-center justify-center rounded-full bg-[#A77A7B] text-white shadow-md transition-transform hover:scale-105"
          >
            <MessageCircle className="h-5 w-5" />
          </Link>
        </div>
      </main>
    </div>
  );
}
