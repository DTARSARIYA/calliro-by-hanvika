import { Fragment, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Link from '@/compat/link';
import {
  ArrowUpRight,
  Award,
  BadgeCheck,
  Box,
  Camera,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Feather,
  Flame,
  Gem,
  Heart,
  IndianRupee,
  Maximize2,
  MessageCircle,
  Package,
  Pencil,
  PenTool,
  Play,
  RefreshCw,
  Ruler,
  Search,
  Share2,
  ShieldCheck,
  ShoppingBag,
  Star,
  Truck,
  Video,
  X,
} from 'lucide-react';
import { Button, buttonClasses } from '@/components/ui/Button';
import { isVideoMedia, MediaRenderer } from '@/components/ui/MediaRenderer';
import { ScrollProgressBar, ScrollReveal } from '@/components/ui/ScrollReveal';
import { SmoothImage } from '@/components/ui/SmoothImage';
import { ProductCard } from '@/components/catalog/ProductCard';
import { ReviewModal } from '@/components/catalog/ReviewModal';
import { RecentlyViewed, recordRecentlyViewed } from '@/components/catalog/RecentlyViewed';
import { apiFetch, resolveMediaUrl } from '@/lib/api';
import { formatBpsAsPercent, formatInrFromPaise, formatMetalType } from '@/lib/format';
import { useAuth } from '@/context/AuthContext';
import { useCart } from '@/context/CartContext';
import { useWishlist } from '@/context/WishlistContext';
import type { PincodeResult, ProductDetail, ProductListItem } from '@/types';
import type { ThemeSection } from '@/types/theme';

const METAL_SWATCH: Record<string, string> = {
  yellow_gold: 'linear-gradient(135deg, #F0D998 0%, #C9A14C 100%)',
  white_gold: 'linear-gradient(135deg, #F3F4F6 0%, #CBD0D6 100%)',
  rose_gold: 'linear-gradient(135deg, #F0CBC0 0%, #C98C7C 100%)',
  platinum: 'linear-gradient(135deg, #E5E7EB 0%, #9CA3AF 100%)',
};

const INDIAN_RING_SIZES = [
  { size: '05', dia: '14.3 mm', circ: '44.8 mm' },
  { size: '06', dia: '14.6 mm', circ: '45.9 mm' },
  { size: '08', dia: '15.3 mm', circ: '48.0 mm' },
  { size: '10', dia: '15.9 mm', circ: '50.0 mm' },
  { size: '12', dia: '16.5 mm', circ: '51.9 mm' },
  { size: '14', dia: '17.2 mm', circ: '54.0 mm' },
  { size: '16', dia: '17.8 mm', circ: '55.9 mm' },
  { size: '18', dia: '18.5 mm', circ: '58.1 mm' },
];

const CRAFTSMANSHIP_STEPS = [
  { num: '01', title: 'Ideation & Sketch', desc: 'Balanced proportions drafted by hand.' },
  { num: '02', title: '3D CAD Design', desc: 'Precision geometry mapped to the tenth of a mm.' },
  { num: '03', title: 'Casting & Polishing', desc: 'Hallmarked gold refined to a mirror finish.' },
  { num: '04', title: 'Hand Diamond Setting', desc: 'Master setters secure every stone under magnification.' },
  { num: '05', title: 'Quality & Certification', desc: 'Independent grading and final loupe inspection.' },
  { num: '06', title: 'Insured Packaging', desc: 'Tamper-evident box dispatched with transit insurance.' },
];

const COMPARISON_ROWS = [
  {
    feature: 'Chemical & Optical Identity',
    lab: 'Identical crystalline carbon, brilliance, fire & hardness (10 Mohs)',
    mined: 'Natural crystalline carbon formed underground',
  },
  {
    feature: 'Global Certification',
    lab: 'Individually graded by IGI / SGL with verified report numbers',
    mined: 'Graded by GIA / IGI / SGL',
  },
  {
    feature: 'Origin & Ethics',
    lab: '100% conflict-free, traceable laboratory origin',
    mined: 'Requires complex multi-tier mine traceability',
  },
  {
    feature: 'Value & Price Transparency',
    lab: 'Significant value advantage with itemized INR breakdown',
    mined: 'Substantially higher cost for comparable grade',
  },
  {
    feature: 'Everyday Durability',
    lab: 'Built for lifelong wear, identical scratch resistance',
    mined: 'Lifelong durability',
  },
];

const FALLBACK_FAQS = [
  {
    id: -1,
    question: 'Are Calliro lab-grown diamonds real diamonds?',
    answer:
      'Yes. Lab-grown diamonds share the exact same chemical, physical, and optical composition as mined diamonds — pure crystallized carbon with the same 10/10 Mohs hardness and brilliance.',
  },
  {
    id: -2,
    question: 'Do your jewellery pieces come with certification and hallmarking?',
    answer:
      'Every certified diamond piece includes its verified laboratory grading report (IGI / SGL) and BIS hallmark details wherever applicable, accessible in your Certificate Vault after purchase.',
  },
  {
    id: -3,
    question: 'How is delivery insured across India?',
    answer:
      'All shipments are dispatched in tamper-evident packaging with full transit insurance until signed handover at your delivery address.',
  },
  {
    id: -4,
    question: 'Can I request a custom metal purity, diamond size, or engraving?',
    answer:
      'Yes. Use the selector above for available variants, add complimentary inner-band engraving, or open our Custom Studio / book a private video viewing for bespoke pieces.',
  },
];

interface PublicReview {
  id: number;
  customerName: string;
  rating: number;
  title: string | null;
  body: string;
  adminReply: string | null;
  createdAt: string;
}

interface PublicFaq {
  id: number;
  question: string;
  answer: string;
  category?: string;
  productId?: number | null;
}

function cleanDisplayTitle(name: string): string {
  return name.replace(/\s*\(Sample\)\s*$/i, '').trim();
}

function AccordionBody({ open, children }: { open: boolean; children: React.ReactNode }) {
  return (
    <div
      aria-hidden={!open}
      className={`grid transition-[grid-template-rows,opacity] duration-300 ease-out motion-reduce:transition-none ${open ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
        }`}
    >
      <div className="overflow-hidden">{children}</div>
    </div>
  );
}

function parseStoryHtml(raw: string): { paragraphs: string[]; bullets: string[] } {
  const stripTags = (s: string) =>
    s
      .replace(/<[^>]+>/g, ' ')
      .replace(/&amp;/g, '&')
      .replace(/&nbsp;/g, ' ')
      .replace(/&rsquo;|&apos;/g, "'")
      .replace(/&ldquo;|&rdquo;|&quot;/g, '"')
      .replace(/\s+/g, ' ')
      .trim();

  const paragraphs: string[] = [];
  const bullets: string[] = [];

  for (const m of raw.matchAll(/<p[^>]*>([\s\S]*?)<\/p>/gi)) {
    const t = stripTags(m[1] || '');
    if (t) paragraphs.push(t);
  }
  for (const m of raw.matchAll(/<li[^>]*>([\s\S]*?)<\/li>/gi)) {
    const t = stripTags(m[1] || '');
    if (t) bullets.push(t);
  }

  if (paragraphs.length === 0 && bullets.length === 0) {
    const plain = raw.trim();
    const parts = plain
      .split(/\n{2,}/)
      .map((s) => stripTags(s))
      .filter(Boolean);
    return { paragraphs: parts, bullets: [] };
  }

  return { paragraphs, bullets };
}

const CRAFT_STEP_ICONS = [PenTool, Box, Flame, Search, BadgeCheck, Package] as const;

const STEP_SCROLL_WINDOWS: ReadonlyArray<{
  content: readonly [number, number];
  hairline: readonly [number, number];
  connector: readonly [number, number] | null;
}> = [
    { content: [0.06, 0.13], hairline: [0.08, 0.14], connector: [0.13, 0.22] },
    { content: [0.22, 0.29], hairline: [0.24, 0.3], connector: [0.29, 0.38] },
    { content: [0.38, 0.45], hairline: [0.4, 0.46], connector: [0.45, 0.54] },
    { content: [0.54, 0.61], hairline: [0.56, 0.62], connector: [0.61, 0.7] },
    { content: [0.7, 0.77], hairline: [0.72, 0.78], connector: [0.77, 0.86] },
    { content: [0.86, 0.95], hairline: [0.9, 0.98], connector: null },
  ];

function smoothSeg(p: number, start: number, end: number): number {
  const t = Math.min(1, Math.max(0, (p - start) / (end - start)));
  return t * t * (3 - 2 * t);
}

function CraftsmanshipTimeline({
  steps,
}: {
  steps: ReadonlyArray<{ num: string; title: string; desc: string }>;
}) {
  const sectionRef = useRef<HTMLElement | null>(null);
  const eyebrowRef = useRef<HTMLParagraphElement | null>(null);
  const headingRef = useRef<HTMLHeadingElement | null>(null);
  const diamondImgRef = useRef<HTMLImageElement | null>(null);
  const dotRefs = useRef<(HTMLDivElement | null)[]>([]);
  const iconRefs = useRef<(HTMLDivElement | null)[]>([]);
  const textRefs = useRef<(HTMLDivElement | null)[]>([]);
  const hairlineRefs = useRef<(HTMLDivElement | null)[]>([]);
  const connRefs = useRef<(HTMLDivElement | null)[]>([]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const sectionEl = sectionRef.current;
    if (!sectionEl) return;

    const applyProgress = (p: number) => {
      // Left column
      const eyeT = smoothSeg(p, 0.0, 0.1);
      if (eyebrowRef.current) {
        eyebrowRef.current.style.opacity = (0.2 + 0.8 * eyeT).toFixed(4);
        eyebrowRef.current.style.transform = `translate3d(0, ${((1 - eyeT) * 12).toFixed(2)}px, 0)`;
      }

      const headT = smoothSeg(p, 0.04, 0.16);
      if (headingRef.current) {
        headingRef.current.style.opacity = (0.2 + 0.8 * headT).toFixed(4);
        headingRef.current.style.transform = `translate3d(0, ${((1 - headT) * 16).toFixed(2)}px, 0)`;
      }

      const dEl = diamondImgRef.current;
      if (dEl) {
        const dReveal = smoothSeg(p, 0.06, 0.58);
        const dFloat = smoothSeg(p, 0.06, 0.96);
        dEl.style.opacity = (0.28 + 0.72 * dReveal).toFixed(4);
        dEl.style.transform = `translate3d(0, ${((1 - dFloat) * 20).toFixed(2)}px, 0) scale(${(
          0.86 +
          0.14 * dReveal
        ).toFixed(4)}) rotate(${((1 - dReveal) * -4).toFixed(2)}deg)`;
        dEl.style.filter = `drop-shadow(0 ${(8 + dReveal * 10).toFixed(1)}px ${(
          14 +
          dReveal * 10
        ).toFixed(1)}px rgba(15, 23, 42, ${(0.04 + dReveal * 0.1).toFixed(3)})) brightness(${(
          0.96 +
          0.08 * Math.sin(dFloat * Math.PI)
        ).toFixed(3)}) contrast(${(0.96 + 0.08 * dReveal).toFixed(3)})`;
      }

      // Right column sequential steps 01 → 06
      for (let i = 0; i < steps.length; i++) {
        const win = STEP_SCROLL_WINDOWS[i];
        if (!win) continue;

        const t = smoothSeg(p, win.content[0], win.content[1]);
        const dotEl = dotRefs.current[i];
        if (dotEl) {
          dotEl.style.opacity = (0.22 + 0.78 * t).toFixed(4);
          dotEl.style.transform = `translateY(-50%) scale(${(0.7 + 0.3 * t).toFixed(4)})`;
        }

        const iconEl = iconRefs.current[i];
        if (iconEl) {
          iconEl.style.opacity = (0.2 + 0.8 * t).toFixed(4);
          iconEl.style.transform = `translate3d(${((1 - t) * -6).toFixed(2)}px, 0, 0) scale(${(
            0.92 +
            0.08 * t
          ).toFixed(4)})`;
        }

        const textEl = textRefs.current[i];
        if (textEl) {
          textEl.style.opacity = (0.22 + 0.78 * t).toFixed(4);
          textEl.style.transform = `translate3d(0, ${((1 - t) * 12).toFixed(2)}px, 0)`;
        }

        const lineT = smoothSeg(p, win.hairline[0], win.hairline[1]);
        const lineEl = hairlineRefs.current[i];
        if (lineEl) {
          lineEl.style.transform = `scaleX(${lineT.toFixed(4)})`;
        }

        if (win.connector) {
          const connT = smoothSeg(p, win.connector[0], win.connector[1]);
          const connEl = connRefs.current[i];
          if (connEl) {
            connEl.style.transform = `scaleY(${connT.toFixed(4)})`;
          }
        }
      }
    };

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      applyProgress(1);
      if (diamondImgRef.current) {
        diamondImgRef.current.style.opacity = '1';
        diamondImgRef.current.style.transform = 'none';
        diamondImgRef.current.style.filter =
          'drop-shadow(0 18px 24px rgba(15, 23, 42, 0.14)) brightness(1) contrast(1.04)';
      }
      return;
    }

    const computeTarget = (): number => {
      const rect = sectionEl.getBoundingClientRect();
      const vh = window.innerHeight || 800;
      const startTop = vh * 0.85;
      const minTravel = Math.max(rect.height * 1.15, vh * 0.95);
      const rawEndTop = Math.min(vh * 0.5 - rect.height, startTop - minTravel);
      const docMaxScroll = Math.max(0, document.documentElement.scrollHeight - vh);
      const sectionAbsTop = rect.top + window.scrollY;
      const maxReachableEndTop = sectionAbsTop - docMaxScroll;
      const endTop = Math.max(rawEndTop, maxReachableEndTop);
      const raw = (startTop - rect.top) / Math.max(1, startTop - endTop);
      return Math.min(1, Math.max(0, raw));
    };

    let target = computeTarget();
    let current = target;
    let rafId = 0;

    applyProgress(current);

    const tick = () => {
      current += (target - current) * 0.065;
      if (Math.abs(target - current) < 0.0005) {
        current = target;
        applyProgress(current);
        rafId = 0;
        return;
      }
      applyProgress(current);
      rafId = window.requestAnimationFrame(tick);
    };

    const schedule = () => {
      target = computeTarget();
      if (!rafId) rafId = window.requestAnimationFrame(tick);
    };

    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule, { passive: true });
    return () => {
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [steps.length]);

  return (
    <section
      ref={sectionRef}
      className="relative left-1/2 w-screen -translate-x-1/2 overflow-x-clip bg-white"
    >
      <div className="mx-auto max-w-[1440px] px-6 py-14 sm:px-10 sm:py-16 lg:px-12 lg:py-20 xl:px-16">
        <div className="grid grid-cols-1 items-start gap-10 lg:grid-cols-[0.38fr_0.62fr] lg:gap-16">
          {/* Left Column (Sticky on Desktop) */}
          <div className="lg:sticky lg:top-28">
            <p
              ref={eyebrowRef}
              className="font-sans text-[10.5px] font-semibold uppercase tracking-[0.16em] text-[var(--color-primary)]/60 will-change-[opacity,transform]"
            >
              From Sketch to Keepsake
            </p>
            <h2
              ref={headingRef}
              className="mt-2 text-balance font-display text-3xl font-normal leading-[1.12] text-[var(--color-primary)] will-change-[opacity,transform] sm:text-4xl lg:text-[42px]"
            >
              Our Craftsmanship Process
            </h2>

            {/* Transparent 3D Diamond Cutout (Desktop Sticky Column) */}
            <div className="relative mt-14 hidden w-44 select-none pointer-events-none lg:block xl:mt-16 xl:w-52">
              <img
                ref={diamondImgRef}
                src="/craftsmanship-diamond.png"
                alt=""
                aria-hidden="true"
                loading="lazy"
                decoding="async"
                className="h-auto w-full object-contain will-change-transform"
              />
            </div>
          </div>

          {/* Right Column: Single Unbroken Vertical Timeline 01 → 06 */}
          <div className="flex flex-col">
            {steps.map((step, idx) => {
              const Icon = CRAFT_STEP_ICONS[idx % CRAFT_STEP_ICONS.length];
              const isLast = idx === steps.length - 1;

              return (
                <div
                  key={step.num}
                  className="group relative grid grid-cols-[20px_1fr] gap-x-5 sm:grid-cols-[24px_1fr] sm:gap-x-7"
                >
                  {/* Rail Column: Dot Node + Vertical Connector (no line below 06) */}
                  <div className="relative flex justify-center">
                    {!isLast && (
                      <div
                        aria-hidden="true"
                        style={{ top: '14px', bottom: '-14px' }}
                        className="pointer-events-none absolute left-1/2 w-[1px] -translate-x-1/2 bg-slate-200"
                      >
                        <div
                          ref={(el) => {
                            connRefs.current[idx] = el;
                          }}
                          style={{ transform: 'scaleY(0)', transformOrigin: 'top center' }}
                          className="absolute inset-y-0 left-1/2 w-[1.5px] -translate-x-1/2 bg-[var(--color-primary)] will-change-transform"
                        />
                      </div>
                    )}

                    {/* Outer scroll-scrubbed wrapper for dot */}
                    <div
                      ref={(el) => {
                        dotRefs.current[idx] = el;
                      }}
                      style={{ top: '14px', transform: 'translateY(-50%)' }}
                      className="relative z-10 h-2.5 w-2.5 will-change-[opacity,transform]"
                    >
                      {/* Inner instant hover wrapper (delay-0) */}
                      <span
                        aria-hidden="true"
                        className="block h-full w-full rounded-full bg-[var(--color-primary)] transition-[transform,box-shadow] delay-0 duration-300 ease-out group-hover:scale-125 group-hover:ring-4 group-hover:ring-[var(--color-primary)]/15 motion-reduce:transition-none"
                      />
                    </div>
                  </div>

                  {/* Content Column */}
                  <div className={isLast ? 'pb-2' : 'pb-7 sm:pb-8'}>
                    <div className="flex items-start gap-3.5 sm:gap-5">
                      {/* Craft Icon — Outer scroll-scrubbed wrapper / Inner instant hover */}
                      <div
                        ref={(el) => {
                          iconRefs.current[idx] = el;
                        }}
                        className="flex h-7 shrink-0 items-center will-change-[opacity,transform]"
                      >
                        <Icon
                          strokeWidth={1.3}
                          className="h-6 w-6 text-[var(--color-primary)] transition-transform delay-0 duration-300 ease-out group-hover:-translate-y-0.5 group-hover:scale-110 motion-reduce:transition-none"
                        />
                      </div>

                      {/* Numeral + Title + Description — Outer scroll-scrubbed wrapper / Inner instant hover */}
                      <div
                        ref={(el) => {
                          textRefs.current[idx] = el;
                        }}
                        className="flex min-w-0 flex-1 items-start gap-3 will-change-[opacity,transform] sm:gap-5"
                      >
                        <span className="flex h-7 w-9 shrink-0 items-center font-display text-2xl leading-none text-[var(--color-primary)] lining-nums tabular-nums [font-variant-numeric:lining-nums_tabular-nums] sm:text-[26px]">
                          {step.num}
                        </span>
                        <div className="min-w-0 flex-1 transition-transform delay-0 duration-300 ease-out group-hover:translate-x-1 motion-reduce:transition-none">
                          <h3 className="font-sans text-sm font-semibold leading-7 text-[var(--color-primary)]">
                            {step.title}
                          </h3>
                          <p className="mt-1 font-sans text-xs leading-relaxed text-[var(--color-primary)]/70 sm:text-[13px]">
                            {step.desc}
                          </p>
                        </div>
                      </div>
                    </div>

                    {/* Whisper-thin bottom divider + instant hover active accent overlay */}
                    {!isLast ? (
                      <div className="relative mt-6 h-[1px] w-full overflow-hidden">
                        <div
                          ref={(el) => {
                            hairlineRefs.current[idx] = el;
                          }}
                          aria-hidden="true"
                          style={{ transform: 'scaleX(0)', transformOrigin: 'left center' }}
                          className="absolute inset-0 bg-slate-200/80 will-change-transform"
                        />
                        <div
                          aria-hidden="true"
                          className="absolute inset-0 origin-left scale-x-0 bg-[var(--color-primary)]/60 transition-transform delay-0 duration-300 ease-out group-hover:scale-x-100 motion-reduce:hidden"
                        />
                      </div>
                    ) : (
                      <div className="relative mt-6 h-[1px] w-full overflow-hidden">
                        <div
                          ref={(el) => {
                            hairlineRefs.current[idx] = el;
                          }}
                          aria-hidden="true"
                          style={{ transform: 'scaleX(0)', transformOrigin: 'left center' }}
                          className="absolute inset-0 bg-slate-200/80 will-change-transform"
                        />
                        <div
                          aria-hidden="true"
                          className="absolute inset-0 origin-left scale-x-0 bg-[var(--color-primary)]/60 transition-transform delay-0 duration-300 ease-out group-hover:scale-x-100 motion-reduce:hidden"
                        />
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}

function DiamondComparisonSection({
  rows,
}: {
  rows: ReadonlyArray<{ feature: string; lab: string; mined: string }>;
}) {
  const sectionRef = useRef<HTMLElement | null>(null);
  const [isVisible, setIsVisible] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [hoveredRow, setHoveredRow] = useState<number | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setReducedMotion(true);
      setIsVisible(true);
      return;
    }

    const el = sectionRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setIsVisible(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setIsVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.15 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const rowGridStarts = [
    'row-start-3',
    'row-start-4',
    'row-start-5',
    'row-start-6',
    'row-start-7',
  ] as const;

  return (
    <section
      ref={sectionRef}
      className="relative left-1/2 w-screen -translate-x-1/2 overflow-x-clip bg-[var(--color-primary)]"
    >
      <div className="mx-auto max-w-[1440px] px-6 py-14 sm:px-10 sm:py-16 lg:px-12 lg:py-20 xl:px-16">
        {/* Eyebrow & Heading */}
        <div
          style={{ transitionDuration: reducedMotion ? '0ms' : '500ms' }}
          className={`mb-10 transition-[opacity,transform] ease-out sm:mb-12 ${isVisible ? 'translate-y-0 opacity-100' : 'translate-y-2.5 opacity-0'
            }`}
        >
          <p className="font-sans text-[10.5px] font-semibold uppercase tracking-[0.16em] text-white/70">
            Diamond Guide
          </p>
          <h2 className="mt-1.5 font-display text-2xl font-normal text-white sm:text-3xl">
            Lab-Grown vs. Mined Diamonds
          </h2>
        </div>

        {/* Desktop / Tablet (md+): Option 1 — Elevated Center Pillar (8 Explicit Grid Rows) */}
        <div className="relative hidden items-stretch md:grid md:grid-cols-[0.88fr_1.48fr_0.94fr]">
          {/* Row 1 & Row 8 Side Overhang Spacers */}
          <div aria-hidden="true" className="col-start-1 row-start-1 h-5 lg:h-6" />
          <div aria-hidden="true" className="col-start-3 row-start-1 h-5 lg:h-6" />
          <div aria-hidden="true" className="col-start-1 row-start-8 h-5 lg:h-6" />
          <div aria-hidden="true" className="col-start-3 row-start-8 h-5 lg:h-6" />

          {/* Continuous Elevated White Center Pillar Backdrop */}
          <div
            aria-hidden="true"
            style={{
              transition: reducedMotion
                ? 'none'
                : 'opacity 650ms cubic-bezier(0.22, 1, 0.36, 1), transform 650ms cubic-bezier(0.22, 1, 0.36, 1)',
            }}
            className={`pointer-events-none relative col-start-2 row-start-1 row-end-9 z-0 overflow-hidden rounded-2xl border border-white/80 bg-white shadow-2xl shadow-black/25 ${isVisible ? 'translate-y-0 scale-100 opacity-100' : 'translate-y-6 scale-[0.985] opacity-0'
              }`}
          >
            {/* Subtle Ambient Pearl Sheen Sweep */}
            {isVisible && !reducedMotion && (
              <div
                style={{
                  background:
                    'linear-gradient(115deg, transparent 20%, color-mix(in srgb, var(--color-primary) 5%, transparent) 50%, transparent 80%)',
                }}
                className="calliro-pearl-sheen pointer-events-none absolute inset-y-0 left-0 w-1/2"
              />
            )}
          </div>

          {/* Short Top Primary Accent Bar inside Row 1 Overhang */}
          <div
            aria-hidden="true"
            className="pointer-events-none relative z-10 col-start-2 row-start-1 flex items-center px-6 lg:px-8"
          >
            <span
              style={{
                transformOrigin: 'left center',
                transition: reducedMotion
                  ? 'none'
                  : 'transform 420ms ease-out 260ms',
              }}
              className={`h-1 w-10 rounded-full bg-[var(--color-primary)] ${isVisible ? 'scale-x-100' : 'scale-x-0'
                }`}
            />
          </div>

          {/* Row 2: Column Headers */}
          <div className="relative z-10 col-start-1 row-start-2 flex items-center border-b border-white/20 px-4 py-4 font-sans text-xs font-medium uppercase tracking-[0.12em] text-white/95 lg:px-6 lg:py-5">
            Attribute
          </div>
          <div className="relative z-10 col-start-2 row-start-2 flex items-center border-b border-slate-200/85 px-6 py-4 font-sans text-sm font-semibold text-[var(--color-primary)] lg:px-8 lg:py-5 lg:text-[15px]">
            Calliro Lab-Grown Diamond
          </div>
          <div className="relative z-10 col-start-3 row-start-2 flex items-center border-b border-white/20 px-4 py-4 font-sans text-xs font-medium uppercase tracking-[0.12em] text-white/80 lg:px-6 lg:py-5">
            Mined Diamond
          </div>

          {/* Rows 3–7: Synchronized Comparison Rows */}
          {rows.map((row, idx) => {
            const isLast = idx === rows.length - 1;
            const isHovered = hoveredRow === idx;
            const rowStart = rowGridStarts[idx] || 'row-start-7';
            const enterDelay = reducedMotion ? '0ms' : `${240 + idx * 95}ms`;
            const checkDelay = reducedMotion ? '0ms' : `${360 + idx * 95}ms`;

            return (
              <Fragment key={row.feature}>
                {/* Col 1: Attribute */}
                <div
                  onMouseEnter={() => setHoveredRow(idx)}
                  onMouseLeave={() => setHoveredRow(null)}
                  className={`relative z-10 col-start-1 ${rowStart} flex items-center px-4 py-4 font-sans text-xs font-medium transition-colors delay-0 duration-200 lg:px-6 lg:py-5 lg:text-sm ${!isLast ? 'border-b border-white/15' : ''
                    } ${isHovered ? 'bg-white/[0.05]' : ''}`}
                >
                  <div
                    style={{
                      transitionDuration: reducedMotion ? '0ms' : '420ms',
                      transitionDelay: enterDelay,
                    }}
                    className={`text-white/95 transition-[opacity,transform] ease-out ${isVisible ? 'translate-y-0 opacity-100' : 'translate-y-3 opacity-0'
                      }`}
                  >
                    {row.feature}
                  </div>
                </div>

                {/* Col 2: Calliro Lab-Grown Diamond */}
                <div
                  onMouseEnter={() => setHoveredRow(idx)}
                  onMouseLeave={() => setHoveredRow(null)}
                  className={`relative z-10 col-start-2 ${rowStart} flex items-center px-6 py-4 font-sans text-xs transition-colors delay-0 duration-200 lg:px-8 lg:py-5 lg:text-sm ${!isLast ? 'border-b border-slate-200/80' : ''
                    } ${isHovered ? 'bg-slate-50/90' : ''}`}
                >
                  <div
                    style={{
                      transitionDuration: reducedMotion ? '0ms' : '420ms',
                      transitionDelay: enterDelay,
                    }}
                    className={`flex items-center gap-3.5 text-[var(--color-primary)] transition-[opacity,transform] ease-out ${isVisible ? 'translate-y-0 opacity-100' : 'translate-y-3 opacity-0'
                      }`}
                  >
                    <span
                      aria-hidden="true"
                      className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[var(--color-primary)] transition-transform delay-0 duration-200 ${isHovered ? 'scale-110' : 'scale-100'
                        }`}
                    >
                      <svg viewBox="0 0 16 16" fill="none" className="h-3 w-3 text-white">
                        <path
                          d="M4 8.5L6.8 11.3L12 5.5"
                          stroke="currentColor"
                          strokeWidth="1.9"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          pathLength={1}
                          style={{
                            strokeDasharray: 1,
                            strokeDashoffset: isVisible ? 0 : 1,
                            transition: reducedMotion
                              ? 'none'
                              : `stroke-dashoffset 380ms ease-out ${checkDelay}`,
                          }}
                        />
                      </svg>
                    </span>
                    <span className="leading-snug">{row.lab}</span>
                  </div>
                </div>

                {/* Col 3: Mined Diamond */}
                <div
                  onMouseEnter={() => setHoveredRow(idx)}
                  onMouseLeave={() => setHoveredRow(null)}
                  className={`relative z-10 col-start-3 ${rowStart} flex items-center px-4 py-4 font-sans text-xs transition-colors delay-0 duration-200 lg:px-6 lg:py-5 lg:text-sm ${!isLast ? 'border-b border-white/15' : ''
                    } ${isHovered ? 'bg-white/[0.05]' : ''}`}
                >
                  <div
                    style={{
                      transitionDuration: reducedMotion ? '0ms' : '420ms',
                      transitionDelay: enterDelay,
                    }}
                    className={`leading-snug text-white/65 transition-[opacity,transform] ease-out ${isVisible ? 'translate-y-0 opacity-100' : 'translate-y-3 opacity-0'
                      }`}
                  >
                    {row.mined}
                  </div>
                </div>
              </Fragment>
            );
          })}
        </div>

        {/* Mobile (<md): Clean Stacked Solid White Cards */}
        <div className="space-y-3.5 md:hidden">
          {rows.map((row, idx) => (
            <div
              key={row.feature}
              style={{
                transitionDuration: reducedMotion ? '0ms' : '420ms',
                transitionDelay: reducedMotion ? '0ms' : `${160 + idx * 80}ms`,
              }}
              className={`overflow-hidden rounded-2xl bg-white shadow-lg shadow-black/15 transition-[opacity,transform] ease-out ${isVisible ? 'translate-y-0 opacity-100' : 'translate-y-3 opacity-0'
                }`}
            >
              <div className="border-b border-slate-200/75 px-4 py-3">
                <p className="font-sans text-xs font-semibold leading-snug text-[var(--color-primary)]">
                  {row.feature}
                </p>
              </div>
              <div className="px-4 py-3.5">
                <p className="mb-1.5 font-sans text-[10px] font-semibold uppercase tracking-[0.1em] text-[var(--color-primary)]/70">
                  Calliro Lab-Grown Diamond
                </p>
                <div className="flex items-start gap-2.5 text-[var(--color-primary)]">
                  <span
                    aria-hidden="true"
                    className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[var(--color-primary)]"
                  >
                    <svg viewBox="0 0 16 16" fill="none" className="h-3 w-3 text-white">
                      <path
                        d="M4 8.5L6.8 11.3L12 5.5"
                        stroke="currentColor"
                        strokeWidth="1.9"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  </span>
                  <p className="font-sans text-xs leading-snug">{row.lab}</p>
                </div>
              </div>
              <div className="border-t border-slate-200/70 bg-slate-50/80 px-4 py-3">
                <p className="mb-1 font-sans text-[10px] font-medium uppercase tracking-[0.1em] text-slate-500">
                  Mined Diamond
                </p>
                <p className="font-sans text-xs leading-snug text-slate-600">{row.mined}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function getAuthorInitials(name: string): string {
  const cleaned = (name || '')
    .replace(/[^a-zA-Z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (!cleaned) return 'C';
  const parts = cleaned.split(' ').filter(Boolean);
  if (parts.length === 1) return parts[0][0].toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function CustomerReviewsLedger({
  reviews,
  reviewCount,
  averageRating,
  onWriteReview,
}: {
  reviews: PublicReview[];
  reviewCount: number;
  averageRating: number;
  onWriteReview: () => void;
}) {
  const sectionRef = useRef<HTMLElement | null>(null);
  const [isVisible, setIsVisible] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);

  const safeAvg = Number.isFinite(averageRating) && averageRating > 0 ? averageRating : 0;
  const safeCount = Math.max(0, reviewCount || reviews.length);
  const [displayScore, setDisplayScore] = useState(0);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setReducedMotion(true);
      setIsVisible(true);
      setDisplayScore(safeAvg);
      return;
    }

    const el = sectionRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setIsVisible(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setIsVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.15 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [safeAvg]);

  // Smooth cubic ease-out score count-up (~750ms)
  useEffect(() => {
    if (!isVisible) return;
    if (reducedMotion || safeAvg === 0) {
      setDisplayScore(safeAvg);
      return;
    }

    const duration = 750;
    const startTime = performance.now();
    let rafId = 0;

    const tick = (now: number) => {
      const elapsed = now - startTime;
      const t = Math.min(1, elapsed / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      setDisplayScore(safeAvg * eased);
      if (t < 1) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        setDisplayScore(safeAvg);
      }
    };

    rafId = window.requestAnimationFrame(tick);
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [isVisible, reducedMotion, safeAvg]);

  const distribution = useMemo(() => {
    const counts: Record<number, number> = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
    for (const r of reviews) {
      const rounded = Math.min(5, Math.max(1, Math.round(Number(r.rating) || 0)));
      counts[rounded] += 1;
    }
    const denom = Math.max(1, reviews.length);
    return [5, 4, 3, 2, 1].map((star) => ({
      star,
      count: counts[star],
      ratio: reviews.length > 0 ? counts[star] / denom : 0,
    }));
  }, [reviews]);

  return (
    <section
      id="reviews"
      ref={sectionRef}
      className="relative left-1/2 w-screen -translate-x-1/2 overflow-x-clip bg-white"
    >
      <div className="mx-auto max-w-[1440px] px-6 py-14 sm:px-10 sm:py-16 lg:px-12 lg:py-20 xl:px-16">
        <div className="grid grid-cols-1 items-start gap-10 lg:grid-cols-[0.34fr_0.66fr] lg:gap-16">
          {/* Left Column: Sticky Rating Summary */}
          <div className="lg:sticky lg:top-28">
            <div
              style={{ transitionDuration: reducedMotion ? '0ms' : '500ms' }}
              className={`transition-[opacity,transform] ease-out ${isVisible ? 'translate-y-0 opacity-100' : 'translate-y-2.5 opacity-0'
                }`}
            >
              <h2 className="font-display text-2xl font-normal text-[var(--color-primary)] sm:text-3xl">
                Customer Reviews
              </h2>

              <div className="mt-4 flex items-center gap-4">
                <span className="font-display text-5xl leading-none text-[var(--color-primary)] lining-nums tabular-nums [font-variant-numeric:lining-nums_tabular-nums] sm:text-[52px]">
                  {displayScore.toFixed(1)}
                </span>
                <div>
                  {/* 5 Crisp Stars with Fractional Support */}
                  <div
                    className="flex items-center gap-0.5"
                    aria-label={`${safeAvg.toFixed(1)} out of 5 stars`}
                  >
                    {[1, 2, 3, 4, 5].map((starIdx) => {
                      const fillPct = Math.min(100, Math.max(0, (safeAvg - (starIdx - 1)) * 100));
                      return (
                        <span key={starIdx} className="relative inline-flex h-4 w-4">
                          <Star className="h-4 w-4 text-slate-200" />
                          {fillPct > 0 && (
                            <span
                              style={{ width: `${fillPct}%` }}
                              className="absolute inset-y-0 left-0 overflow-hidden"
                            >
                              <Star className="h-4 w-4 fill-[var(--color-primary)] text-[var(--color-primary)]" />
                            </span>
                          )}
                        </span>
                      );
                    })}
                  </div>
                  <p className="mt-1.5 font-sans text-xs text-slate-500">
                    {safeCount > 0
                      ? `based on ${safeCount} verified ${safeCount === 1 ? 'review' : 'reviews'}`
                      : 'No verified reviews yet'}
                  </p>
                </div>
              </div>
            </div>

            {/* Minimalist 5-Row Rating Distribution Bar Chart */}
            <div className="mt-6 space-y-2.5">
              {distribution.map((row, rowIdx) => (
                <div key={row.star} className="flex items-center gap-3">
                  <span className="inline-flex w-7 shrink-0 items-center gap-0.5 font-sans text-xs tabular-nums text-[var(--color-primary)]">
                    {row.star}
                    <Star className="h-3 w-3 fill-[var(--color-primary)] text-[var(--color-primary)]" />
                  </span>
                  <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-200/80">
                    <div
                      style={{
                        transform: isVisible ? `scaleX(${row.ratio.toFixed(4)})` : 'scaleX(0)',
                        transformOrigin: 'left center',
                        transition: reducedMotion
                          ? 'none'
                          : `transform 700ms ease-out ${140 + rowIdx * 65}ms`,
                      }}
                      className="h-full w-full rounded-full bg-[var(--color-primary)] will-change-transform"
                    />
                  </div>
                  <span className="w-5 shrink-0 text-right font-sans text-xs tabular-nums text-slate-500">
                    {row.count}
                  </span>
                </div>
              ))}
            </div>

            {/* Action Pill Button */}
            <div
              style={{
                transitionDuration: reducedMotion ? '0ms' : '420ms',
                transitionDelay: reducedMotion ? '0ms' : '380ms',
              }}
              className={`mt-7 transition-opacity ease-out ${isVisible ? 'opacity-100' : 'opacity-0'}`}
            >
              <button
                type="button"
                onClick={onWriteReview}
                className="cursor-pointer rounded-full border border-[var(--color-primary)] px-7 py-2.5 font-sans text-[11px] font-medium uppercase tracking-[0.14em] text-[var(--color-primary)] transition-colors duration-200 hover:bg-[var(--color-primary)] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/30"
              >
                Write a Review
              </button>
            </div>
          </div>

          {/* Right Column: Open Borderless Review Ledger */}
          <div>
            {reviews.length === 0 ? (
              <div className="border-t border-slate-200/80 py-8 sm:border-t-0 sm:pt-2">
                <p className="font-display text-2xl font-normal text-[var(--color-primary)]">
                  Be the first to review this piece
                </p>
                <p className="mt-2 max-w-md font-sans text-sm leading-relaxed text-slate-600">
                  Share your thoughts on its brilliance, comfort, and craftsmanship to help other
                  Calliro collectors.
                </p>
              </div>
            ) : (
              <div>
                {reviews.map((rev, idx) => {
                  const rowDelay = reducedMotion ? '0ms' : `${Math.min(160 + idx * 110, 600)}ms`;
                  const lineDelay = reducedMotion ? '0ms' : `${Math.min(260 + idx * 110, 700)}ms`;
                  const initials = getAuthorInitials(rev.customerName);
                  const ratingVal = Math.min(5, Math.max(0, Number(rev.rating) || 0));

                  return (
                    <article
                      key={rev.id}
                      style={{
                        transition: reducedMotion
                          ? 'none'
                          : `opacity 500ms cubic-bezier(0.22, 1, 0.36, 1) ${rowDelay}, transform 500ms cubic-bezier(0.22, 1, 0.36, 1) ${rowDelay}`,
                      }}
                      className={`group relative py-6 first:pt-0 sm:py-7 ${isVisible ? 'translate-y-0 opacity-100' : 'translate-y-3 opacity-0'
                        }`}
                    >
                      {/* Top Meta Row */}
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="flex items-center gap-3">
                          <div className="flex items-center gap-0.5">
                            {[1, 2, 3, 4, 5].map((starIdx) => (
                              <Star
                                key={starIdx}
                                className={`h-3.5 w-3.5 ${starIdx <= ratingVal
                                  ? 'fill-[var(--color-primary)] text-[var(--color-primary)]'
                                  : 'text-slate-200'
                                  }`}
                              />
                            ))}
                          </div>
                          <span className="rounded-full bg-slate-100 px-2.5 py-0.5 font-sans text-[11px] font-medium text-slate-600">
                            Verified Buyer
                          </span>
                        </div>

                        <div className="flex items-center gap-2.5">
                          <span
                            aria-hidden="true"
                            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-slate-100 font-sans text-[11px] font-medium text-[var(--color-primary)] transition-transform delay-0 duration-200 ease-out group-hover:scale-105 motion-reduce:transition-none"
                          >
                            {initials}
                          </span>
                          <span className="font-sans text-xs text-slate-600 sm:text-[13px]">
                            {rev.customerName}
                          </span>
                        </div>
                      </div>

                      {/* Quote Content Block — Inner instant hover wrapper */}
                      <div className="relative mt-3.5 pl-1">
                        <span
                          aria-hidden="true"
                          className="pointer-events-none absolute -left-1 -top-3 z-0 select-none font-display text-5xl leading-none text-slate-200/80 transition-[color,transform] delay-0 duration-200 ease-out group-hover:-translate-y-0.5 group-hover:text-slate-300 motion-reduce:transition-none"
                        >
                          &ldquo;
                        </span>
                        <div className="relative z-10 transition-transform delay-0 duration-200 ease-out group-hover:translate-x-1 motion-reduce:transition-none">
                          {rev.title && rev.title.trim() && (
                            <h3 className="font-sans text-sm font-semibold text-[var(--color-primary)] sm:text-[15px]">
                              {rev.title}
                            </h3>
                          )}
                          <p
                            className={`${rev.title && rev.title.trim() ? 'mt-1.5' : ''
                              } font-sans text-sm leading-relaxed text-slate-600`}
                          >
                            {rev.body}
                          </p>
                          {rev.adminReply && (
                            <p className="mt-3 border-l-2 border-[var(--color-primary)] pl-3 font-sans text-xs text-[var(--color-primary)]">
                              Calliro Team: {rev.adminReply}
                            </p>
                          )}
                        </div>
                      </div>

                      {/* Whisper-thin Bottom Hairline + Instant Hover Accent Overlay */}
                      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[1px] overflow-hidden">
                        <div
                          aria-hidden="true"
                          style={{
                            transform: isVisible ? 'scaleX(1)' : 'scaleX(0)',
                            transformOrigin: 'left center',
                            transition: reducedMotion
                              ? 'none'
                              : `transform 500ms ease-out ${lineDelay}`,
                          }}
                          className="absolute inset-0 bg-slate-200/80"
                        />
                        <div
                          aria-hidden="true"
                          className="absolute inset-0 origin-left scale-x-0 bg-[var(--color-primary)]/50 transition-transform delay-0 duration-200 ease-out group-hover:scale-x-100 motion-reduce:hidden"
                        />
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

const RELATED_ENTRANCE_POSES = [
  'opacity-0 translate-y-8 scale-[0.97]',
  'opacity-0 translate-y-10 scale-[0.97]',
  'opacity-0 translate-y-8 scale-[0.97]',
  'opacity-0 translate-y-10 scale-[0.97]',
] as const;

function RelatedCollectionSpotlight({
  relatedProducts,
}: {
  relatedProducts: ProductDetail['relatedProducts'];
}) {
  const navigate = useNavigate();
  const { token } = useAuth();
  const { addItem } = useCart();
  const { isWishlisted, toggleWishlist, showWishlistToast } = useWishlist();

  const sectionRef = useRef<HTMLElement | null>(null);
  const cardScrollRefs = useRef<(HTMLDivElement | null)[]>([]);
  const [isInView, setIsInView] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
  const [addingId, setAddingId] = useState<number | null>(null);
  const [addedId, setAddedId] = useState<number | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setReducedMotion(true);
      setIsInView(true);
      return;
    }

    const el = sectionRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setIsInView(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setIsInView(true);
          observer.disconnect();
        }
      },
      { threshold: 0.15 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mqReduce = window.matchMedia('(prefers-reduced-motion: reduce)');
    let rafId = 0;

    const resetOffsets = () => {
      cardScrollRefs.current.forEach((node) => {
        if (node) node.style.transform = '';
      });
    };

    const applyOffsets = () => {
      rafId = 0;
      const section = sectionRef.current;
      if (!section || mqReduce.matches || window.innerWidth < 1024) {
        resetOffsets();
        return;
      }

      const rect = section.getBoundingClientRect();
      const vh = window.innerHeight || 1;
      const centerDist = vh * 0.5 - (rect.top + rect.height * 0.5);
      const maxRange = (vh + rect.height) * 0.5;
      const normalized = Math.max(-1, Math.min(1, centerDist / Math.max(1, maxRange)));
      const offset = normalized * 18;

      cardScrollRefs.current.forEach((node, idx) => {
        if (!node) return;
        const dir = idx % 2 === 0 ? -1 : 1;
        node.style.transform = `translate3d(0, ${(dir * offset).toFixed(2)}px, 0)`;
      });
    };

    const scheduleUpdate = () => {
      if (rafId !== 0) return;
      rafId = window.requestAnimationFrame(applyOffsets);
    };

    applyOffsets();
    window.addEventListener('scroll', scheduleUpdate, { passive: true });
    window.addEventListener('resize', scheduleUpdate, { passive: true });
    return () => {
      window.removeEventListener('scroll', scheduleUpdate);
      window.removeEventListener('resize', scheduleUpdate);
      if (rafId !== 0) window.cancelAnimationFrame(rafId);
      resetOffsets();
    };
  }, [relatedProducts.length]);

  async function handleCardWishlist(
    e: React.MouseEvent<HTMLButtonElement>,
    productId: number,
    variantId?: number
  ) {
    e.preventDefault();
    e.stopPropagation();
    if (!token) {
      showWishlistToast('Please login to add products to your wishlist.', 'error');
      navigate('/login');
      return;
    }
    try {
      await toggleWishlist(productId, variantId);
    } catch {
      // toast handled by WishlistContext
    }
  }

  async function handleCardQuickAdd(
    e: React.MouseEvent<HTMLButtonElement>,
    productId: number,
    slug: string,
    variantId?: number
  ) {
    e.preventDefault();
    e.stopPropagation();
    if (!variantId) {
      navigate(`/products/${slug}`);
      return;
    }
    setAddingId(productId);
    try {
      await addItem(productId, variantId, 1);
      setAddedId(productId);
      window.setTimeout(() => setAddedId((cur) => (cur === productId ? null : cur)), 1400);
    } catch {
      navigate(`/products/${slug}`);
    } finally {
      setAddingId((cur) => (cur === productId ? null : cur));
    }
  }

  return (
    <section
      ref={sectionRef}
      className="relative left-1/2 w-screen -translate-x-1/2 overflow-x-clip bg-[var(--color-primary)]"
    >
      <div className="mx-auto max-w-[1440px] px-6 py-14 sm:px-10 sm:py-16 lg:px-12 lg:py-20 xl:px-16">
        <div className="mb-8 flex items-end justify-between gap-4 sm:mb-10">
          <div>
            <p className="mb-2 font-sans text-[11px] font-medium uppercase tracking-[0.18em] text-white/70">
              Complete the Look
            </p>
            <h2 className="font-display text-3xl font-normal text-[var(--color-secondary)]">
              From the Same Collection
            </h2>
          </div>
          <Link
            href="/jewelry"
            className="shrink-0 whitespace-nowrap border-b border-white/40 pb-0.5 font-sans text-xs font-medium text-white/85 transition-colors hover:border-white hover:text-white sm:text-[13px]"
          >
            View All &rarr;
          </Link>
        </div>

        <div
          onMouseLeave={() => setHoveredIndex(null)}
          className="grid grid-cols-1 items-stretch gap-5 pt-8 pb-12 sm:grid-cols-2 lg:grid-cols-4 lg:gap-7"
        >
          {relatedProducts.map((rp, idx) => {
            const title = cleanDisplayTitle(rp.name);
            const href = `/products/${rp.slug}`;
            const imgSrc = rp.primaryImage?.url ? resolveMediaUrl(rp.primaryImage.url) : null;
            const pricePaise = rp.priceBreakup?.finalTotalPaise ?? null;
            const hasPrice = typeof pricePaise === 'number' && pricePaise > 0;
            const wishlisted = isWishlisted(rp.id);
            const isCutout = rp.slug === 'vespera-classic-tennis-bracelet';
            const variantId = rp.defaultVariant?.id || undefined;
            const isAdding = addingId === rp.id;
            const isAdded = addedId === rp.id;

            const entranceStart = RELATED_ENTRANCE_POSES[idx % RELATED_ENTRANCE_POSES.length];
            const isStaggered = idx % 2 === 1;
            const isHovered = hoveredIndex === idx;
            const isDimmed = hoveredIndex !== null && hoveredIndex !== idx;

            return (
              <div
                key={rp.id}
                style={{
                  transitionDelay: reducedMotion ? '0ms' : `${(idx % 4) * 100}ms`,
                }}
                className={`h-full transition-all duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${
                  isStaggered ? 'lg:mt-8' : 'lg:mb-8'
                } ${
                  isInView ? 'translate-y-0 scale-100 opacity-100' : entranceStart
                }`}
              >
                <div
                  ref={(el) => {
                    cardScrollRefs.current[idx] = el;
                  }}
                  className="h-full will-change-transform"
                >
                  <div
                    onMouseEnter={() => setHoveredIndex(idx)}
                    className={`group relative h-full rounded-2xl transition-all delay-0 duration-300 ease-out motion-reduce:transition-none ${isHovered
                      ? 'z-20 opacity-100 blur-0 lg:scale-[1.03] lg:shadow-2xl lg:shadow-black/35'
                      : isDimmed
                        ? 'lg:scale-[0.96] lg:opacity-55 lg:blur-[0.6px]'
                        : 'opacity-100'
                      }`}
                  >
                    <Link
                      href={href}
                      className="flex h-full flex-col rounded-2xl bg-white p-3.5 shadow-lg shadow-black/15 sm:p-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
                    >
                      <div className="relative aspect-square w-full overflow-hidden rounded-xl bg-slate-50/70">
                        {imgSrc ? (
                          <img
                            src={imgSrc}
                            alt={rp.primaryImage?.altText || title}
                            loading="lazy"
                            decoding="async"
                            className={`h-full w-full transition-transform duration-500 ease-out group-hover:scale-105 motion-reduce:transition-none ${isCutout ? 'object-contain p-3' : 'object-cover object-center'
                              }`}
                          />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center font-sans text-xs uppercase tracking-[0.12em] text-slate-400">
                            Calliro
                          </div>
                        )}

                        {rp.isReadyToShip && (
                          <span className="absolute left-2.5 top-2.5 rounded-full border border-slate-200/70 bg-white/95 px-2.5 py-1 font-sans text-[10px] font-medium uppercase tracking-[0.06em] text-[var(--color-primary)] shadow-sm backdrop-blur-sm">
                            Ready to Ship
                          </span>
                        )}

                        <button
                          type="button"
                          onClick={(e) => handleCardWishlist(e, rp.id, variantId)}
                          aria-label={
                            wishlisted ? `Remove ${title} from wishlist` : `Save ${title} to wishlist`
                          }
                          aria-pressed={wishlisted}
                          className="absolute right-2.5 top-2.5 flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-slate-200/70 bg-white/95 text-[var(--color-primary)] shadow-sm backdrop-blur-sm transition-transform duration-200 hover:scale-105"
                        >
                          <Heart
                            className={`h-3.5 w-3.5 stroke-[1.7] ${wishlisted ? 'fill-current' : ''}`}
                          />
                        </button>
                      </div>

                      <div className="flex flex-1 flex-col px-0.5 pt-3.5">
                        <h3 className="line-clamp-2 font-sans text-sm font-semibold leading-snug text-[var(--color-primary)]">
                          {title}
                        </h3>
                        <p className="mt-1 font-sans text-xs text-slate-500">
                          {rp.category?.name || 'Fine Jewellery'}
                        </p>

                        <div className="mt-auto pt-3.5">
                          <div className="flex items-center justify-between gap-2 border-t border-slate-200/80 pt-3">
                            <span className="font-sans text-sm font-semibold tabular-nums text-[var(--color-primary)] sm:text-[15px]">
                              {hasPrice ? formatInrFromPaise(pricePaise) : 'Price on request'}
                            </span>
                            <button
                              type="button"
                              disabled={isAdding}
                              onClick={(e) => handleCardQuickAdd(e, rp.id, rp.slug, variantId)}
                              aria-label={`Add ${title} to bag`}
                              className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-lg bg-[var(--color-primary)] text-white transition-opacity hover:opacity-90 disabled:opacity-60"
                            >
                              {isAdded ? (
                                <Check className="h-4 w-4 stroke-[2.2]" />
                              ) : (
                                <ShoppingBag className="h-4 w-4 stroke-[1.75]" />
                              )}
                            </button>
                          </div>
                        </div>
                      </div>
                    </Link>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

function AnimatedInrPrice({ paise }: { paise: number }) {
  const [displayPaise, setDisplayPaise] = useState(paise);
  const prevPaiseRef = useRef(paise);

  useEffect(() => {
    const start = prevPaiseRef.current;
    const end = paise;
    prevPaiseRef.current = end;

    if (
      start === end ||
      typeof window === 'undefined' ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      setDisplayPaise(end);
      return;
    }

    const duration = 420;
    const t0 = performance.now();
    let rafId = 0;

    const tick = (now: number) => {
      const progress = Math.min(1, (now - t0) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplayPaise(Math.round(start + (end - start) * eased));
      if (progress < 1) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        setDisplayPaise(end);
      }
    };

    rafId = window.requestAnimationFrame(tick);
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [paise]);

  return <span className="tabular-nums">{formatInrFromPaise(displayPaise)}</span>;
}

export function PdpView({
  product,
  themeSection,
  storySection = null,
  faqSection = null,
}: {
  product: ProductDetail;
  themeSection?: ThemeSection | null;
  storySection?: ThemeSection | null;
  faqSection?: ThemeSection | null;
}) {
  const pdpCfg = (themeSection?.config || {}) as {
    addToBagLabel?: string;
    buyNowLabel?: string;
    taxNote?: string;
    showBuyNow?: boolean;
    showThumbnails?: boolean;
    showZoom?: boolean;
    showWishlist?: boolean;
    showPincode?: boolean;
    showTrustBadges?: boolean;
  };
  const addToBagLabel = pdpCfg.addToBagLabel?.trim() || 'Add to Bag';
  const buyNowLabel = pdpCfg.buyNowLabel?.trim() || 'Buy Now';
  const taxNote = pdpCfg.taxNote?.trim() || 'Inclusive of all taxes';
  const showBuyNow = pdpCfg.showBuyNow !== false;
  const showThumbnails = pdpCfg.showThumbnails !== false;
  const showZoom = pdpCfg.showZoom !== false;
  const showWishlist = pdpCfg.showWishlist !== false;
  const showPincode = pdpCfg.showPincode !== false;
  const showTrustBadges = pdpCfg.showTrustBadges !== false;
  const navigate = useNavigate();
  const { token, customer } = useAuth();
  const { cart, addItem, openCartDrawer } = useCart();

  const displayTitle = cleanDisplayTitle(product.name);
  const defaultVariant = product.variants.find((v) => v.isDefault) || product.variants[0];
  const [selectedVariantId, setSelectedVariantId] = useState<number>(defaultVariant?.id ?? 0);
  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [sizeGuideOpen, setSizeGuideOpen] = useState(false);

  // Accordions (Product Details & Price Breakup open by default)
  const [openDetails, setOpenDetails] = useState(true);
  const [breakupOpen, setBreakupOpen] = useState(true);
  const [openCertAcc, setOpenCertAcc] = useState(true);
  const [openFaqId, setOpenFaqId] = useState<number | null>(null);

  // Engraving & Quantity
  const [engravingOpen, setEngravingOpen] = useState(false);
  const [engravingText, setEngravingText] = useState('');
  const [engravingApplied, setEngravingApplied] = useState(false);
  const [quantity, setQuantity] = useState(1);

  // Interactive States
  const { isWishlisted: checkWishlisted, toggleWishlist } = useWishlist();
  const wishlisted = checkWishlisted(product.id);
  const [copied, setCopied] = useState(false);
  const [adding, setAdding] = useState(false);
  const [buyingNow, setBuyingNow] = useState(false);
  const [addedFeedback, setAddedFeedback] = useState(false);
  const [actionNotice, setActionNotice] = useState<string | null>(null);
  const urlInitializedRef = useRef(false);

  // Pincode
  const [pincode, setPincode] = useState('');
  const [pincodeResult, setPincodeResult] = useState<PincodeResult | null>(null);
  const [pincodeLoading, setPincodeLoading] = useState(false);
  const [pincodeError, setPincodeError] = useState<string | null>(null);

  // Reviews & FAQs
  const [reviews, setReviews] = useState<PublicReview[]>([]);
  const [reviewCount, setReviewCount] = useState(0);
  const [averageRating, setAverageRating] = useState(0);
  const [reviewModalOpen, setReviewModalOpen] = useState(false);
  const [faqs, setFaqs] = useState<PublicFaq[]>(FALLBACK_FAQS);

  // Sticky Bottom Buy Bar
  const [showStickyBar, setShowStickyBar] = useState(false);
  const mainCtaRef = useRef<HTMLDivElement>(null);
  const breakupRef = useRef<HTMLDivElement>(null);

  // Independent selection state for Metal Type, Metal Color, and Ring Size
  const [selectedPurity, setSelectedPurity] = useState<string>(defaultVariant?.metalPurity || '');
  const [selectedMetalColor, setSelectedMetalColor] = useState<string>(defaultVariant?.metalType || '');
  const [selectedRingSize, setSelectedRingSize] = useState<string>(defaultVariant?.ringSize || '');

  // Keep selectedVariant derived from independent choices — prioritizing the selected Metal Type (Purity)
  const selectedVariant =
    product.variants.find(
      (v) =>
        (!selectedPurity || v.metalPurity.toLowerCase() === selectedPurity.toLowerCase()) &&
        (!selectedMetalColor || v.metalType === selectedMetalColor) &&
        (!selectedRingSize || (v.ringSize || '') === selectedRingSize)
    ) ||
    product.variants.find(
      (v) =>
        (!selectedPurity || v.metalPurity.toLowerCase() === selectedPurity.toLowerCase()) &&
        (!selectedMetalColor || v.metalType === selectedMetalColor)
    ) ||
    product.variants.find(
      (v) =>
        !selectedPurity || v.metalPurity.toLowerCase() === selectedPurity.toLowerCase()
    ) ||
    product.variants.find((v) => v.id === selectedVariantId) ||
    defaultVariant;
  const priceBreakup = selectedVariant?.priceBreakup;
  const isCalculated =
    priceBreakup?.status === 'calculated' &&
    typeof priceBreakup.finalTotalPaise === 'number' &&
    priceBreakup.finalTotalPaise > 0;

  const hasFlatPriceOnly =
    isCalculated &&
    (priceBreakup?.metalPricePaise ?? 0) === 0 &&
    (priceBreakup?.makingChargePaise ?? 0) === 0;

  const compareAtPaise =
    (product as ProductDetail & { compareAtPricePaise?: number | null }).compareAtPricePaise ?? null;
  const hasRealDiscount =
    isCalculated &&
    typeof compareAtPaise === 'number' &&
    compareAtPaise > priceBreakup!.finalTotalPaise!;
  const discountPct = hasRealDiscount
    ? Math.round(((compareAtPaise! - priceBreakup!.finalTotalPaise!) / compareAtPaise!) * 100)
    : 0;

  const hasAnyVerifiedCert =
    product.certifications.hasIgiCert ||
    product.certifications.hasSglCert ||
    Boolean(product.certifications.bisHallmarkCode);

  const uniquePurities = useMemo(
    () =>
      ([...new Set(product.variants.map((v) => v.metalPurity).filter(Boolean))] as string[]).sort(
        (a, b) => a.localeCompare(b, undefined, { numeric: true, sensitivity: 'base' })
      ),
    [product.variants]
  );

  const uniqueMetalColors = useMemo(
    () => [...new Set(product.variants.map((v) => v.metalType).filter(Boolean))] as string[],
    [product.variants]
  );

  const variantSizes = useMemo(
    () =>
      ([...new Set(product.variants.map((v) => v.ringSize).filter(Boolean))] as string[]).sort(
        (a, b) => a.localeCompare(b, undefined, { numeric: true, sensitivity: 'base' })
      ),
    [product.variants]
  );

  const isRingCategory = /ring|solitaire|band/i.test(product.category.slug || product.category.name);
  const isBraceletCategory = /bracelet|bangle/i.test(product.category.slug || product.category.name);
  const activeImage = product.images[activeImageIdx] || null;
  const isOutOfStock = Boolean(
    selectedVariant && !selectedVariant.isReadyToShip && selectedVariant.stockQty === 0 && !product.isDemo
  );

  // Restore variant, quantity, and engraving from URL parameters (or localStorage draft)
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const paramMetalType = params.get('metalType')?.trim() || '';
    const paramMetalColor = params.get('metalColor')?.trim() || '';
    const paramRingSize = params.get('ringSize')?.trim() || '';
    const paramQty = Number(params.get('quantity') || '1');
    const paramEngraving = params.get('engraving');

    if (paramMetalType || paramMetalColor || paramRingSize) {
      const normColor = (c: string) =>
        formatMetalType(c).toLowerCase().replace(/\s+/g, '-');
      const match =
        product.variants.find(
          (v) =>
            (!paramMetalType || v.metalPurity.toLowerCase() === paramMetalType.toLowerCase()) &&
            (!paramMetalColor ||
              v.metalType.toLowerCase() === paramMetalColor.toLowerCase() ||
              normColor(v.metalType) === paramMetalColor.toLowerCase()) &&
            (!paramRingSize || (v.ringSize || '').toLowerCase() === paramRingSize.toLowerCase())
        ) ||
        product.variants.find(
          (v) =>
            (!paramMetalType || v.metalPurity.toLowerCase() === paramMetalType.toLowerCase()) &&
            (!paramMetalColor ||
              v.metalType.toLowerCase() === paramMetalColor.toLowerCase() ||
              normColor(v.metalType) === paramMetalColor.toLowerCase())
        );
      if (match) setSelectedVariantId(match.id);
    }

    if (Number.isInteger(paramQty) && paramQty >= 1 && paramQty <= 10) {
      setQuantity(paramQty);
    }

    if (paramEngraving !== null) {
      const cleaned = paramEngraving.slice(0, 18);
      setEngravingText(cleaned);
      setEngravingApplied(Boolean(cleaned.trim()));
      if (cleaned.trim()) setEngravingOpen(true);
    } else {
      try {
        const saved = localStorage.getItem(`calliro_engraving_${product.id}`);
        if (saved) {
          setEngravingText(saved);
          setEngravingApplied(true);
        }
      } catch {
        // ignore storage errors
      }
    }
    urlInitializedRef.current = true;
  }, [product.id, product.variants]);

  // Keep browser URL synchronized with customer's selections without reloading
  useEffect(() => {
    if (!urlInitializedRef.current || typeof window === 'undefined' || !selectedVariant) return;
    const params = new URLSearchParams(window.location.search);
    if (selectedVariant.metalPurity) {
      params.set('metalType', selectedVariant.metalPurity);
    }
    if (selectedVariant.metalType && !/^(platinum|silver)$/i.test(String(selectedVariant.metalPurity || '').trim())) {
      params.set('metalColor', formatMetalType(selectedVariant.metalType).replace(/\s+/g, '-'));
    } else {
      params.delete('metalColor');
    }
    if (selectedVariant.ringSize) {
      params.set('ringSize', selectedVariant.ringSize);
    } else {
      params.delete('ringSize');
    }
    params.set('quantity', String(quantity));
    const trimmedEngraving = engravingText.trim().slice(0, 18);
    if (trimmedEngraving) {
      params.set('engraving', trimmedEngraving);
    } else {
      params.delete('engraving');
    }
    const nextUrl = `${window.location.pathname}?${params.toString()}${window.location.hash || ''}`;
    window.history.replaceState(null, '', nextUrl);
  }, [selectedVariant, quantity, engravingText]);

  // Load approved reviews & FAQs from real backend APIs
  useEffect(() => {
    apiFetch<{ reviews: PublicReview[]; reviewCount: number; averageRating: number }>(
      `/cms/reviews?productId=${product.id}`
    )
      .then((res) => {
        setReviews(res.data.reviews || []);
        setReviewCount(res.data.reviewCount || 0);
        setAverageRating(res.data.averageRating || 0);
      })
      .catch(() => { });

    apiFetch<PublicFaq[]>('/cms/faqs')
      .then((res) => {
        const list = res.data || [];
        const relevant = list.filter((f) => !f.productId || f.productId === product.id);
        if (relevant.length > 0) setFaqs(relevant);
      })
      .catch(() => { });
  }, [product.id]);

  // Record recently viewed
  useEffect(() => {
    if (product.isDemo) return;
    recordRecentlyViewed({
      slug: product.slug,
      name: displayTitle,
      categorySlug: product.category.slug,
      categoryName: product.category.name,
      imageUrl: product.images[0]?.url || null,
    });
  }, [product.slug, displayTitle, product.category.slug, product.category.name, product.images, product.isDemo]);

  useEffect(() => {
    setActiveImageIdx(0);
    setSelectedVariantId(defaultVariant?.id ?? 0);
  }, [product.id, defaultVariant?.id]);

  // Sticky bottom buy bar observer (desktop & mobile)
  useEffect(() => {
    const el = mainCtaRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;
        setShowStickyBar(!entry.isIntersecting && entry.boundingClientRect.bottom < 0);
      },
      { threshold: 0.05 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // Keyboard navigation for modals
  useEffect(() => {
    if (!lightboxOpen && !sizeGuideOpen && !reviewModalOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setLightboxOpen(false);
        setSizeGuideOpen(false);
        setReviewModalOpen(false);
      } else if (lightboxOpen && product.images.length > 1) {
        if (e.key === 'ArrowRight') setActiveImageIdx((i) => (i + 1) % product.images.length);
        if (e.key === 'ArrowLeft')
          setActiveImageIdx((i) => (i - 1 + product.images.length) % product.images.length);
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [lightboxOpen, sizeGuideOpen, reviewModalOpen, product.images.length]);

  function persistEngraving() {
    const trimmed = engravingText.trim().slice(0, 18);
    setEngravingText(trimmed);
    if (trimmed) {
      setEngravingApplied(true);
      try {
        localStorage.setItem(`calliro_engraving_${product.id}`, trimmed);
      } catch {
        // ignore
      }
    } else {
      setEngravingApplied(false);
      try {
        localStorage.removeItem(`calliro_engraving_${product.id}`);
      } catch {
        // ignore
      }
    }
  }

  async function handleAddToBag() {
    if (!selectedVariant || adding || isOutOfStock) return;
    setAdding(true);
    setActionNotice(null);
    const engraving = engravingText.trim().slice(0, 18);
    try {
      await addItem(product.id, selectedVariant.id, quantity, engraving, { openDrawer: true });
      setAddedFeedback(true);
      setActionNotice(
        engraving
          ? `Added to bag with complimentary engraving "${engraving}".`
          : 'Added to your shopping bag.'
      );
      window.setTimeout(() => setAddedFeedback(false), 2000);
    } catch (err) {
      setActionNotice(err instanceof Error ? err.message : 'Unable to add item to bag.');
    } finally {
      setAdding(false);
    }
  }

  async function handleBuyNow() {
    if (!selectedVariant || buyingNow || isOutOfStock) return;
    setBuyingNow(true);
    setActionNotice(null);
    const engraving = engravingText.trim().slice(0, 18);
    try {
      await addItem(product.id, selectedVariant.id, quantity, engraving, { openDrawer: false });
      navigate(token ? '/checkout' : '/login?next=/checkout');
    } catch (err) {
      setActionNotice(err instanceof Error ? err.message : 'Unable to start checkout.');
    } finally {
      setBuyingNow(false);
    }
  }

  async function handleWishlist() {
    setActionNotice(null);
    if (!token) {
      setActionNotice('Please sign in to save pieces to your wishlist.');
      navigate('/login');
      return;
    }
    try {
      const added = await toggleWishlist(product.id, selectedVariant?.id ?? null);
      setActionNotice(added ? 'Saved to your wishlist.' : 'Removed from your wishlist.');
    } catch (err) {
      setActionNotice(err instanceof Error ? err.message : 'Unable to update wishlist.');
    }
  }

  async function handleShare() {
    const url = window.location.href;
    if (navigator.share) {
      try {
        await navigator.share({ title: displayTitle, url });
        return;
      } catch {
        // fallback to clipboard
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setActionNotice('Unable to copy link.');
    }
  }

  async function handleCheckPincode(e: React.FormEvent) {
    e.preventDefault();
    setPincodeError(null);
    setPincodeResult(null);
    const trimmed = pincode.trim();
    if (!/^[1-9][0-9]{5}$/.test(trimmed)) {
      setPincodeError('Please enter a valid 6-digit Indian pincode.');
      return;
    }
    setPincodeLoading(true);
    try {
      const res = await apiFetch<PincodeResult>(`/pincode/${encodeURIComponent(trimmed)}`);
      setPincodeResult(res.data);
    } catch (err) {
      setPincodeError(err instanceof Error ? err.message : 'Unable to check pincode.');
    } finally {
      setPincodeLoading(false);
    }
  }

  function selectMetalPurity(metalPurity: string) {
    // Only change Metal Type — never automatically reset Metal Color or Ring Size
    setSelectedPurity(metalPurity);
    const exactMatch = product.variants.find(
      (v) =>
        v.metalPurity === metalPurity &&
        v.metalType === selectedMetalColor &&
        (v.ringSize || '') === selectedRingSize
    );
    if (exactMatch) setSelectedVariantId(exactMatch.id);
  }

  function selectMetalColor(metalType: string) {
    // Only change Metal Color — never automatically reset Metal Type or Ring Size
    setSelectedMetalColor(metalType);
    const exactMatch = product.variants.find(
      (v) =>
        v.metalPurity === selectedPurity &&
        v.metalType === metalType &&
        (v.ringSize || '') === selectedRingSize
    );
    if (exactMatch) setSelectedVariantId(exactMatch.id);
  }

  function selectRingSize(size: string) {
    // Only change Ring Size — never automatically reset Metal Type or Metal Color
    setSelectedRingSize(size);
    const exactMatch = product.variants.find(
      (v) =>
        v.metalPurity === selectedPurity &&
        v.metalType === selectedMetalColor &&
        (v.ringSize || '') === size
    );
    if (exactMatch) setSelectedVariantId(exactMatch.id);
  }

  const isPlatinumOrSilver = /^(platinum|silver)$/i.test(
    String(selectedPurity || selectedVariant?.metalPurity || '').trim()
  );

  const quickSpecSummary = [
    selectedVariant?.diamondClarity && selectedVariant?.diamondColor
      ? `${selectedVariant.diamondClarity}, ${selectedVariant.diamondColor}`
      : selectedVariant?.diamondClarity || selectedVariant?.diamondColor || null,
    selectedVariant?.diamondCarat ? `${selectedVariant.diamondCarat} ct` : null,
    selectedVariant
      ? isPlatinumOrSilver
        ? selectedVariant.metalPurity
        : `${selectedVariant.metalPurity} ${formatMetalType(selectedVariant.metalType)}`
      : null,
  ]
    .filter(Boolean)
    .join(' · ');

  const metalDetails = [
    selectedVariant && { label: 'Metal Purity', value: selectedVariant.metalPurity },
    selectedVariant &&
      !isPlatinumOrSilver && { label: 'Metal Color', value: formatMetalType(selectedVariant.metalType) },
    selectedVariant?.metalWeightGrams && {
      label: 'Net Metal Weight',
      value: `${selectedVariant.metalWeightGrams} g`,
    },
    selectedVariant?.ringSize && {
      label: 'Size / Length',
      value: isRingCategory ? `Indian Size ${selectedVariant.ringSize}` : selectedVariant.ringSize,
    },
  ].filter((r): r is { label: string; value: string } => Boolean(r));

  const diamondDetails = [
    selectedVariant?.diamondShape && { label: 'Shape', value: selectedVariant.diamondShape },
    selectedVariant?.diamondCarat && { label: 'Total Carat', value: `${selectedVariant.diamondCarat} ct` },
    (selectedVariant?.diamondClarity || selectedVariant?.diamondColor) && {
      label: 'Clarity & Color',
      value: [selectedVariant?.diamondClarity, selectedVariant?.diamondColor].filter(Boolean).join(', '),
    },
    selectedVariant?.diamondCut && { label: 'Cut', value: selectedVariant.diamondCut },
  ].filter((r): r is { label: string; value: string } => Boolean(r));

  const rawProductStory = product.descriptionHtml
    ? product.descriptionHtml.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()
    : (product.shortDescription || '').trim();
  const cmsStoryBody = (storySection?.body || '').trim();
  const isBareDefaultStory =
    cmsStoryBody === 'Thoughtfully proportioned for everyday comfort and lasting brilliance.';
  const storyText = rawProductStory || (!isBareDefaultStory ? cmsStoryBody : '');
  const showStorySection =
    storySection?.visible !== false && Boolean(storyText || storySection?.mediaUrl);

  const cmsFaqBlocks = (faqSection?.blocks || [])
    .filter((b) => b.visible !== false && b.settings?.question)
    .map((b, idx) => ({
      id: -1000 - idx,
      question: String(b.settings?.question || '').trim(),
      answer: String(b.settings?.answer || '').trim(),
    }))
    .filter((b) => b.question && b.answer);

  const displayFaqs = (() => {
    const seen = new Set<string>();
    const merged: typeof faqs = [];
    for (const item of [...cmsFaqBlocks, ...faqs]) {
      const key = item.question.toLowerCase();
      if (!seen.has(key)) {
        seen.add(key);
        merged.push(item);
      }
    }
    return merged;
  })();
  const showFaqSection = faqSection?.visible !== false && displayFaqs.length > 0;

  return (
    <div className="space-y-0 pb-20">
      <ScrollProgressBar />
      {/* 1. Breadcrumb */}
      <nav
        aria-label="Breadcrumb"
        className="no-scrollbar mb-6 flex items-center gap-2 overflow-x-auto whitespace-nowrap font-sans text-[11px] uppercase tracking-[0.08em] text-[#527283]"
      >
        <Link href="/" className="hover:text-[#003049] hover:underline underline-offset-4">
          Home
        </Link>
        <span aria-hidden="true">/</span>
        <Link href="/jewelry" className="hover:text-[#003049] hover:underline underline-offset-4">
          All Jewellery
        </Link>
        <span aria-hidden="true">/</span>
        <Link
          href={`/jewelry/${product.category.slug}`}
          className="hover:text-[#003049] hover:underline underline-offset-4"
        >
          {product.category.name}
        </Link>
        <span aria-hidden="true">/</span>
        <span className="truncate text-[#002235]">{displayTitle}</span>
      </nav>

      {/* 2. ABOVE-THE-FOLD: 2-Column Gallery + Buy Box */}
      <section className="grid grid-cols-1 gap-8 pb-12 sm:pb-16 lg:grid-cols-12 lg:gap-12">
        {/* LEFT (~55%): Interactive Product Gallery */}
        <div className="lg:col-span-7">
          {product.images.length > 0 ? (
            <>
              {/* Desktop: Primary Stage + Secondary Thumbnail Grid Below */}
              <div className="hidden flex-col gap-3.5 md:flex lg:sticky lg:top-[132px]">
                <div className="group relative aspect-[4/5] max-h-[620px] w-full overflow-hidden rounded-[6px] bg-[#FFFFFF]">
                  {isVideoMedia(activeImage?.url, activeImage?.assetType) ? (
                    <MediaRenderer
                      key={activeImage?.url}
                      src={resolveMediaUrl(activeImage?.url)}
                      alt={activeImage?.altText || displayTitle}
                      mediaType="video"
                      autoPlay
                      loop
                      muted
                      controls
                      isDecorative={false}
                      className="h-full w-full object-cover object-center"
                    />
                  ) : (
                    <button
                      type="button"
                      onClick={() => setLightboxOpen(true)}
                      aria-label="Open fullscreen image viewer"
                      className="h-full w-full cursor-zoom-in focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#003049]"
                    >
                      <SmoothImage
                        key={activeImage?.url}
                        src={resolveMediaUrl(activeImage?.url)}
                        alt={activeImage?.altText || displayTitle}
                        priority
                        className="h-full w-full object-cover object-center transition-transform duration-700 ease-out sm:group-hover:scale-[1.04]"
                      />
                    </button>
                  )}

                  {/* Top-Right Gallery Actions: Wishlist & Share */}
                  <div className="absolute right-4 top-4 z-10 flex flex-col gap-2">
                    {showWishlist && (
                      <button
                        type="button"
                        onClick={handleWishlist}
                        aria-label={wishlisted ? 'Saved to wishlist' : 'Save to wishlist'}
                        aria-pressed={wishlisted}
                        className={`flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border backdrop-blur-sm transition-colors ${wishlisted
                          ? 'border-[#003049] bg-[#003049] text-[#FFFFFF]'
                          : 'border-[#DBE2E6]/80 bg-white/90 text-[#002235] hover:bg-white hover:text-[#003049]'
                          }`}
                      >
                        <Heart className={`h-4 w-4 stroke-[1.5] ${wishlisted ? 'fill-current' : ''}`} />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={handleShare}
                      aria-label="Share product link"
                      className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-[#DBE2E6]/80 bg-white/90 text-[#002235] backdrop-blur-sm transition-colors hover:bg-white hover:text-[#003049]"
                    >
                      {copied ? (
                        <Check className="h-4 w-4 text-[#003049]" />
                      ) : (
                        <Share2 className="h-4 w-4 stroke-[1.5]" />
                      )}
                    </button>
                  </div>

                  {/* Bottom-Left Virtual Try-On Pill */}
                  <Link
                    href={`/virtual-try-on?product=${encodeURIComponent(product.slug)}`}
                    className="absolute bottom-4 left-4 inline-flex items-center gap-1.5 rounded-full border border-[#DBE2E6]/80 bg-white/92 px-3.5 py-1.5 font-sans text-[11px] font-medium text-[#002235] backdrop-blur-md transition-colors hover:border-[#003049] hover:bg-white hover:text-[#003049]"
                  >
                    <Camera className="h-3.5 w-3.5 stroke-[1.5]" />
                    Virtual Try-On
                  </Link>

                  {showZoom && (
                    <button
                      type="button"
                      onClick={() => setLightboxOpen(true)}
                      aria-label="Zoom image"
                      className="absolute bottom-4 right-4 inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#DBE2E6]/80 bg-white/92 px-3 py-1.5 font-sans text-[11px] font-medium text-[#002235] backdrop-blur-md transition-colors hover:bg-white"
                    >
                      <Maximize2 className="h-3.5 w-3.5 stroke-[1.5]" /> Zoom
                    </button>
                  )}
                </div>

                {/* Secondary Thumbnails Grid Below Main Image */}
                {showThumbnails && product.images.length > 1 && (() => {
                  const gCols = Math.min(5, Math.max(2, Number(product.galleryColumns) || 4));
                  const thumbGridClass =
                    gCols === 2
                      ? 'grid grid-cols-2 gap-3'
                      : gCols === 3
                        ? 'grid grid-cols-3 gap-3'
                        : gCols === 5
                          ? 'grid grid-cols-5 gap-2.5'
                          : 'grid grid-cols-4 gap-3';
                  return (
                    <div className={thumbGridClass}>
                      {product.images.map((img, idx) => {
                        const active = idx === activeImageIdx;
                        const isVid = isVideoMedia(img.url, img.assetType);
                        return (
                          <button
                            key={img.id ?? idx}
                            type="button"
                            onClick={() => setActiveImageIdx(idx)}
                            aria-label={`View media ${idx + 1}`}
                            aria-pressed={active}
                            className={`relative aspect-[4/5] w-full cursor-pointer overflow-hidden rounded-[6px] border bg-[#FFFFFF] transition-all ${active ? 'border-[#003049] ring-2 ring-[#003049] ring-offset-2' : 'border-[#DBE2E6] hover:border-[#527283]'
                              }`}
                          >
                            {isVid ? (
                              <>
                                <video src={resolveMediaUrl(img.url)} preload="metadata" muted className="h-full w-full object-cover" />
                                <span className="absolute inset-0 flex items-center justify-center bg-black/25">
                                  <Play className="h-4 w-4 fill-white text-white" />
                                </span>
                                <span className="absolute bottom-1.5 left-1.5 inline-flex items-center gap-1 rounded-[4px] bg-black/60 px-1.5 py-0.5 font-sans text-[9px] font-medium uppercase tracking-[0.06em] text-white backdrop-blur-sm">
                                  <Play className="h-2.5 w-2.5 fill-white text-white" />
                                  Video
                                </span>
                              </>
                            ) : (
                              <img
                                src={resolveMediaUrl(img.url)}
                                alt={img.altText || `${displayTitle} thumbnail ${idx + 1}`}
                                className="h-full w-full object-cover object-center"
                              />
                            )}
                          </button>
                        );
                      })}
                    </div>
                  );
                })()}
              </div>

              {/* Mobile: Swipeable Carousel + Dot Indicators */}
              <div className="relative md:hidden">
                <div
                  onScroll={(e) => {
                    const el = e.currentTarget;
                    const idx = Math.round(el.scrollLeft / el.clientWidth);
                    if (idx !== activeImageIdx && idx >= 0 && idx < product.images.length) {
                      setActiveImageIdx(idx);
                    }
                  }}
                  className="no-scrollbar flex snap-x snap-mandatory overflow-x-auto rounded-[6px] bg-[#FFFFFF]"
                >
                  {product.images.map((img, idx) => (
                    <button
                      key={img.id ?? idx}
                      type="button"
                      onClick={() => {
                        setActiveImageIdx(idx);
                        setLightboxOpen(true);
                      }}
                      aria-label={`Zoom image ${idx + 1}`}
                      className="aspect-square w-full shrink-0 snap-center overflow-hidden"
                    >
                      <SmoothImage
                        src={resolveMediaUrl(img.url)}
                        alt={img.altText || `${displayTitle} view ${idx + 1}`}
                        priority={idx === 0}
                        className="h-full w-full object-cover object-center"
                      />
                    </button>
                  ))}
                </div>

                <div className="absolute right-3 top-3 flex gap-2">
                  <button
                    type="button"
                    onClick={handleWishlist}
                    aria-label="Save to wishlist"
                    className={`flex h-9 w-9 items-center justify-center rounded-full border backdrop-blur-sm ${wishlisted
                      ? 'border-[#003049] bg-[#003049] text-[#FFFFFF]'
                      : 'border-[#DBE2E6]/80 bg-white/90 text-[#002235]'
                      }`}
                  >
                    <Heart className={`h-4 w-4 stroke-[1.5] ${wishlisted ? 'fill-current' : ''}`} />
                  </button>
                  <button
                    type="button"
                    onClick={handleShare}
                    aria-label="Share product"
                    className="flex h-9 w-9 items-center justify-center rounded-full border border-[#DBE2E6]/80 bg-white/90 text-[#002235] backdrop-blur-sm"
                  >
                    {copied ? <Check className="h-4 w-4 text-[#003049]" /> : <Share2 className="h-4 w-4 stroke-[1.5]" />}
                  </button>
                </div>

                <Link
                  href={`/virtual-try-on?product=${encodeURIComponent(product.slug)}`}
                  className="absolute bottom-3 left-3 inline-flex items-center gap-1 rounded-full bg-white/92 px-2.5 py-1 font-sans text-[10.5px] font-medium text-[#002235] backdrop-blur-md"
                >
                  <Camera className="h-3 w-3" /> Try-On
                </Link>

                {showZoom && (
                  <button
                    type="button"
                    onClick={() => setLightboxOpen(true)}
                    aria-label="Zoom image"
                    className="absolute bottom-3 right-3 inline-flex cursor-pointer items-center gap-1 rounded-full bg-white/92 px-2.5 py-1 font-sans text-[10.5px] font-medium text-[#002235] backdrop-blur-md"
                  >
                    <Maximize2 className="h-3 w-3 stroke-[1.5]" /> Zoom
                  </button>
                )}

                {showThumbnails && product.images.length > 1 && (
                  <div className="mt-3 flex justify-center gap-1.5">
                    {product.images.map((_, idx) => (
                      <span
                        key={idx}
                        className={`h-1.5 rounded-full transition-all ${idx === activeImageIdx ? 'w-5 bg-[#003049]' : 'w-1.5 bg-[#D8CFC4]'
                          }`}
                      />
                    ))}
                  </div>
                )}
              </div>
            </>
          ) : (
            <div className="flex aspect-[4/5] items-center justify-center rounded-[6px] bg-[#FFFFFF] px-6 text-center text-sm text-[#527283]">
              Product photography is not available yet.
            </div>
          )}
        </div>

        {/* RIGHT (~45%): Interactive Buy Box */}
        <div className="lg:col-span-5">
          <div className="space-y-6">
            {/* Title, Spec Micro-line & Optional Verified Rating */}
            <div>
              <p className="font-sans text-[11px] font-medium uppercase tracking-[0.14em] text-[#527283]">
                {product.category.name}
                {product.occasion ? ` · ${product.occasion}` : ''}
              </p>
              <h1 className="mt-1.5 text-balance font-display text-[30px] font-normal leading-[1.14] text-[#002235] sm:text-[36px]">
                {displayTitle}
              </h1>

              {quickSpecSummary && (
                <p className="mt-2 font-sans text-xs text-[#527283]">{quickSpecSummary}</p>
              )}

              <div className="mt-2 flex flex-wrap items-center gap-3 text-xs">
                {selectedVariant && (
                  <span className="font-sans text-[#527283]">SKU: {selectedVariant.sku}</span>
                )}
                {reviewCount > 0 && (
                  <a
                    href="#reviews"
                    className="inline-flex items-center gap-1 rounded-full border border-[#DBE2E6] bg-[#FFFFFF] px-2.5 py-0.5 font-sans text-[11px] font-medium text-[#002235] hover:border-[#003049]"
                  >
                    <Star className="h-3 w-3 fill-[#003049] text-[#003049]" />
                    <span className="tabular-nums">{averageRating.toFixed(1)}</span>
                    <span className="tabular-nums text-[#527283]">({reviewCount})</span>
                  </a>
                )}
              </div>
              {copied && (
                <p className="mt-2 text-[11px] font-medium text-[#003049]">
                  Link copied to clipboard.
                </p>
              )}
            </div>

            {/* Price & Breakup Trigger */}
            <div className="border-y border-[#DBE2E6] py-5">
              {isCalculated ? (
                <div className="flex flex-wrap items-end justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-baseline gap-2.5">
                      <p className="tabular-nums font-sans text-[28px] font-semibold leading-none text-[#002235]">
                        <AnimatedInrPrice paise={priceBreakup!.finalTotalPaise!} />
                      </p>
                      {hasRealDiscount && (
                        <>
                          <span className="tabular-nums font-sans text-sm text-[#527283] line-through">
                            {formatInrFromPaise(compareAtPaise)}
                          </span>
                          <span className="rounded-[2px] bg-[#FFFFFF] px-2 py-0.5 font-sans text-[10.5px] font-semibold text-[#003049]">
                            {discountPct}% OFF
                          </span>
                        </>
                      )}
                    </div>
                    <p className="mt-1.5 font-sans text-[11px] text-[#527283]">
                      {taxNote}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setBreakupOpen(true);
                      breakupRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
                    }}
                    className="cursor-pointer border-b border-[#003049]/60 pb-0.5 font-sans text-[11.5px] font-medium text-[#003049] hover:border-[#002235] hover:text-[#002235]"
                  >
                    See Price Breakdown ↓
                  </button>
                </div>
              ) : (
                <div>
                  <p className="font-sans text-xl font-medium text-[#002235]">Price on Request</p>
                  <p className="mt-1 font-sans text-xs leading-relaxed text-[#527283]">
                    Contact our concierge for bespoke pricing and current gold rate details.
                  </p>
                </div>
              )}
            </div>

            {/* CUSTOMIZE YOUR PIECE */}
            <div className="space-y-5">
              <p className="font-sans text-[10.5px] font-semibold uppercase tracking-[0.14em] text-[#003049]">
                Customize Your Piece
              </p>

              {/* A. Metal Type (Purity) */}
              {uniquePurities.length > 0 && (
                <div>
                  <p className="mb-2.5 font-sans text-xs text-[#527283]">
                    Metal Type:{' '}
                    <span className="font-medium text-[#002235]">
                      {selectedPurity || selectedVariant?.metalPurity || ''}
                    </span>
                    {selectedVariant?.metalWeightGrams ? (
                      <span className="ml-2 tabular-nums text-[#527283]">
                        · {selectedVariant.metalWeightGrams} g net wt.
                      </span>
                    ) : null}
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {uniquePurities.map((purity) => {
                      const active = selectedPurity === purity;
                      return (
                        <button
                          key={purity}
                          type="button"
                          onClick={() => selectMetalPurity(purity)}
                          aria-pressed={active}
                          className={`h-9 min-w-[54px] cursor-pointer rounded-full border px-4 font-sans text-xs font-medium transition-colors ${active
                            ? 'border-[var(--color-primary)] bg-[var(--color-primary)] text-white'
                            : 'border-[var(--color-hairline)] bg-[var(--color-secondary)] text-[var(--color-primary)]/85 hover:border-[var(--color-primary)]/60'
                            }`}
                        >
                          {purity}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* B. Metal Color (hidden when Platinum or Silver is selected) */}
              {!isPlatinumOrSilver && uniqueMetalColors.length > 0 && (
                <div>
                  <p className="mb-2.5 font-sans text-xs text-[#527283]">
                    Metal Color:{' '}
                    <span className="font-medium text-[#002235]">
                      {selectedMetalColor ? formatMetalType(selectedMetalColor) : selectedVariant ? formatMetalType(selectedVariant.metalType) : ''}
                    </span>
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {uniqueMetalColors.map((color) => {
                      const active = selectedMetalColor === color;
                      const availableForPurity = product.variants.some(
                        (v) =>
                          v.metalType === color &&
                          (!selectedVariant?.metalPurity ||
                            v.metalPurity === selectedVariant.metalPurity)
                      );
                      return (
                        <button
                          key={color}
                          type="button"
                          onClick={() => selectMetalColor(color)}
                          aria-pressed={active}
                          title={
                            availableForPurity
                              ? formatMetalType(color)
                              : `Available in another metal purity — click to switch`
                          }
                          style={
                            active
                              ? {
                                backgroundColor:
                                  'color-mix(in srgb, var(--color-primary) 6%, var(--color-secondary))',
                              }
                              : undefined
                          }
                          className={`inline-flex cursor-pointer items-center gap-2 rounded-full border px-3.5 py-1.5 font-sans text-xs transition-colors ${active
                            ? 'border-[var(--color-primary)] font-medium text-[var(--color-primary)] ring-1 ring-[var(--color-primary)]/20'
                            : availableForPurity
                              ? 'border-[var(--color-hairline)] bg-[var(--color-secondary)] text-[var(--color-primary)]/85 hover:border-[var(--color-primary)]/60'
                              : 'border-dashed border-[var(--color-hairline)] bg-[var(--color-secondary)]/60 text-[#527283] opacity-70 hover:opacity-100'
                            }`}
                        >
                          <span
                            className="h-3.5 w-3.5 rounded-full border border-black/15"
                            style={{ background: METAL_SWATCH[color] || METAL_SWATCH.yellow_gold }}
                            aria-hidden="true"
                          />
                          {formatMetalType(color)}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Ring Size / Length Selector */}
              {(variantSizes.length > 0 || isRingCategory) && (
                <div>
                  <div className="mb-2.5 flex items-center justify-between gap-2">
                    <p className="font-sans text-xs text-[#527283]">
                      {isRingCategory ? 'Ring Size (IND):' : isBraceletCategory ? 'Length / Size:' : 'Size:'}{' '}
                      <span className="font-medium text-[#002235]">
                        {selectedVariant?.ringSize || variantSizes[0] || 'Standard'}
                      </span>
                    </p>
                    <button
                      type="button"
                      onClick={() => setSizeGuideOpen(true)}
                      className="inline-flex cursor-pointer items-center gap-1 font-sans text-[11.5px] font-medium text-[#003049] hover:underline underline-offset-4"
                    >
                      <Ruler className="h-3.5 w-3.5" /> Size Guide
                    </button>
                  </div>

                  {variantSizes.length > 0 ? (
                    <div className="flex flex-wrap gap-2">
                      {variantSizes.map((size) => {
                        const active = selectedRingSize === size;
                        return (
                          <button
                            key={size}
                            type="button"
                            onClick={() => selectRingSize(size)}
                            aria-pressed={active}
                            className={`tabular-nums h-9 min-w-[42px] cursor-pointer rounded-[4px] border px-2.5 font-sans text-xs font-medium transition-colors ${active
                              ? 'border-[#003049] bg-[#003049] text-[#FFFFFF]'
                              : 'border-[#DBE2E6] bg-white text-[#002235] hover:border-[#003049]'
                              }`}
                          >
                            {size}
                          </button>
                        );
                      })}
                    </div>
                  ) : (
                    <p className="rounded-[4px] border border-[#DBE2E6] bg-[#FFFFFF] px-3 py-2 font-sans text-xs text-[#527283]">
                      Custom Indian sizes 05–18 available via{' '}
                      <Link href="/appointments" className="font-medium text-[#003049] underline underline-offset-2">
                        Concierge
                      </Link>
                      .
                    </p>
                  )}

                  <p className="mt-2 font-sans text-[11px] text-[#527283]">
                    Easy size exchange · {selectedVariant?.isReadyToShip ? 'Ready to dispatch' : 'Crafted to order'}
                  </p>
                </div>
              )}

              {/* Optional Complimentary Engraving */}
              <div className="rounded-[4px] border border-[#DBE2E6] bg-[#FFFFFF]/70">
                <button
                  type="button"
                  onClick={() => setEngravingOpen((v) => !v)}
                  className="flex w-full cursor-pointer items-center justify-between gap-2 px-4 py-3 text-left"
                >
                  <span className="inline-flex items-center gap-2 font-sans text-xs font-medium text-[#002235]">
                    <Pencil className="h-3.5 w-3.5 stroke-[1.5] text-[#003049]" />
                    Complimentary Inner-Band Engraving — Optional
                    {engravingApplied && engravingText && (
                      <span className="rounded-[2px] bg-[#FFFFFF] px-1.5 py-0.5 text-[10px] text-[#003049]">
                        Applied
                      </span>
                    )}
                  </span>
                  <ChevronDown
                    className={`h-4 w-4 text-[#527283] transition-transform duration-200 ${engravingOpen ? 'rotate-180' : ''}`}
                  />
                </button>

                <AccordionBody open={engravingOpen}>
                  <div className="space-y-2.5 border-t border-[#DBE2E6] px-4 py-3.5">
                    <div className="flex gap-2">
                      <input
                        type="text"
                        maxLength={18}
                        value={engravingText}
                        onChange={(e) => {
                          setEngravingText(e.target.value);
                          setEngravingApplied(false);
                        }}
                        placeholder="e.g. Forever Yours (max 18)"
                        className="flex-1 rounded-[4px] border border-[#DBE2E6] bg-white px-3 py-2 text-xs text-[#002235] focus:border-[#003049] focus:outline-none"
                      />
                      <Button type="button" variant="outline" size="sm" onClick={persistEngraving}>
                        {engravingApplied ? 'Saved' : 'Apply'}
                      </Button>
                    </div>
                    {engravingText.trim() && (
                      <p className="font-display text-sm italic text-[#003049]">
                        Preview: &ldquo;{engravingText.trim()}&rdquo;
                      </p>
                    )}
                    <p className="font-sans text-[10.5px] text-[#527283]">
                      {engravingText.length}/18 characters · Stored with this piece on add to bag.
                    </p>
                  </div>
                </AccordionBody>
              </div>
            </div>

            {/* Quantity Selector */}
            <div className="flex items-center justify-between gap-3 pt-1">
              <span className="font-sans text-xs font-medium text-[#527283]">Quantity</span>
              <div className="inline-flex items-center rounded-full border border-[#DBE2E6] bg-white">
                <button
                  type="button"
                  disabled={quantity <= 1}
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  aria-label="Decrease quantity"
                  className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-[#003049] transition-colors hover:bg-[var(--color-surface-soft)] disabled:cursor-not-allowed disabled:opacity-40"
                >
                  −
                </button>
                <span className="tabular-nums w-8 text-center font-sans text-xs font-semibold text-[#002235]">
                  {quantity}
                </span>
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.min(10, q + 1))}
                  aria-label="Increase quantity"
                  className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-[#003049] transition-colors hover:bg-[var(--color-surface-soft)]"
                >
                  +
                </button>
              </div>
            </div>

            {/* Primary CTA Stack */}
            <div ref={mainCtaRef} className="space-y-3 pt-1">
              {!isCalculated ? (
                <Link
                  href={`/appointments?product=${encodeURIComponent(displayTitle)}`}
                  className={buttonClasses('primary', 'lg', 'w-full')}
                >
                  Request Quote / Book Viewing
                </Link>
              ) : (
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  <Button
                    variant="outline"
                    size="lg"
                    className="w-full cursor-pointer"
                    disabled={!selectedVariant || adding || buyingNow || isOutOfStock}
                    onClick={handleAddToBag}
                  >
                    {addedFeedback ? (
                      <>
                        <Check className="h-4 w-4" />
                        Added to Bag
                      </>
                    ) : (
                      <>
                        <ShoppingBag className="h-4 w-4" />
                        {isOutOfStock
                          ? 'Out of Stock'
                          : adding
                            ? 'Adding…'
                            : addToBagLabel}
                      </>
                    )}
                  </Button>

                  {showBuyNow && (
                    <Button
                      variant="primary"
                      size="lg"
                      className="w-full transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md active:translate-y-0 motion-reduce:transform-none"
                      disabled={!selectedVariant || adding || buyingNow || isOutOfStock}
                      onClick={handleBuyNow}
                    >
                      {isOutOfStock ? 'Out of Stock' : buyingNow ? 'Starting…' : buyNowLabel}
                    </Button>
                  )}
                </div>
              )}

              {/* Talk to Jewellery Expert Strip */}
              <div
                style={{
                  backgroundColor: 'color-mix(in srgb, var(--color-primary) 3%, var(--color-secondary))',
                }}
                className="rounded-lg border border-[var(--color-hairline)] px-3 py-3"
              >
                <p className="mb-2 px-1 font-sans text-[10.5px] font-medium uppercase tracking-[0.12em] text-[var(--color-primary)]/65">
                  Talk to Jewellery Expert
                </p>
                <div className="grid grid-cols-3 gap-0 text-center font-sans text-[11px] sm:divide-x sm:divide-[var(--color-hairline)]">
                  <Link
                    href={`/appointments?product=${encodeURIComponent(displayTitle)}`}
                    className="inline-flex flex-col items-center gap-1.5 rounded-[6px] px-2 py-2 text-[var(--color-primary)]/85 transition-colors hover:bg-[var(--color-primary)]/[0.06] hover:text-[var(--color-primary)]"
                  >
                    <Video className="h-4 w-4 stroke-[1.5] text-[var(--color-primary)]" />
                    <span>Video Viewing</span>
                  </Link>
                  <Link
                    href="/custom-ring-builder"
                    className="inline-flex flex-col items-center gap-1.5 rounded-[6px] px-2 py-2 text-[var(--color-primary)]/85 transition-colors hover:bg-[var(--color-primary)]/[0.06] hover:text-[var(--color-primary)]"
                  >
                    <PenTool className="h-4 w-4 stroke-[1.5] text-[var(--color-primary)]" />
                    <span>Custom Studio</span>
                  </Link>
                  <Link
                    href="/contact"
                    className="inline-flex flex-col items-center gap-1.5 rounded-[6px] px-2 py-2 text-[var(--color-primary)]/85 transition-colors hover:bg-[var(--color-primary)]/[0.06] hover:text-[var(--color-primary)]"
                  >
                    <MessageCircle className="h-4 w-4 stroke-[1.5] text-[var(--color-primary)]" />
                    <span>Concierge</span>
                  </Link>
                </div>
              </div>
            </div>

            {actionNotice && (
              <p
                role="status"
                className="rounded-[4px] border border-[#DBE2E6] bg-[#FFFFFF] px-4 py-2.5 text-xs text-[#002235]"
              >
                {actionNotice}
              </p>
            )}

            {/* 4-Item Brand Trust Strip */}
            {showTrustBadges && (
              <div
                data-block-id="pdp-b-trust"
                data-block-label="Trust Strip"
                style={{
                  backgroundColor: 'color-mix(in srgb, var(--color-primary) 4%, var(--color-secondary))',
                }}
                className="grid grid-cols-2 gap-x-4 gap-y-3.5 rounded-xl border border-[var(--color-hairline)] p-4 font-sans text-[11px] text-[var(--color-primary)] sm:p-5"
              >
                <div className="flex items-center gap-2.5">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[var(--color-secondary)] text-[var(--color-primary)]">
                    <Truck className="h-3.5 w-3.5 stroke-[1.5]" />
                  </span>
                  <span>Free &amp; Insured Shipping</span>
                </div>
                <div className="flex items-center gap-2.5">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[var(--color-secondary)] text-[var(--color-primary)]">
                    <Gem className="h-3.5 w-3.5 stroke-[1.5]" />
                  </span>
                  <span>Certified Lab-Grown</span>
                </div>
                <div className="flex items-center gap-2.5">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[var(--color-secondary)] text-[var(--color-primary)]">
                    <IndianRupee className="h-3.5 w-3.5 stroke-[1.5]" />
                  </span>
                  <span>Transparent INR Breakdown</span>
                </div>
                <div className="flex items-center gap-2.5">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[var(--color-secondary)] text-[var(--color-primary)]">
                    <RefreshCw className="h-3.5 w-3.5 stroke-[1.5]" />
                  </span>
                  <span>15-Day Return &amp; Exchange</span>
                </div>
              </div>
            )}

            {/* Pincode Delivery Check */}
            {showPincode && (
              <div
                data-block-id="pdp-b-pincode"
                data-block-label="Pincode Checker"
                className="border-t border-[#DBE2E6] pt-5"
              >
                <p className="mb-2 flex items-center gap-2 font-sans text-[11px] font-medium uppercase tracking-[0.12em] text-[#002235]">
                  <Truck className="h-4 w-4 stroke-[1.5] text-[#003049]" />
                  Check Delivery Pincode
                </p>
                <form onSubmit={handleCheckPincode} className="flex gap-2">
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    value={pincode}
                    onChange={(e) => setPincode(e.target.value.replace(/\D/g, ''))}
                    placeholder="Enter 6-digit pincode"
                    className="flex-1 rounded-[4px] border border-[#DBE2E6] bg-[#FFFFFF] px-3.5 py-2 text-xs text-[#002235] focus:border-[#003049] focus:outline-none"
                  />
                  <Button type="submit" variant="outline" size="sm" disabled={pincodeLoading}>
                    {pincodeLoading ? 'Checking…' : 'Check'}
                  </Button>
                </form>
                {pincodeError && <p className="mt-2 text-xs text-[#8C2F39]">{pincodeError}</p>}
                {pincodeResult && (
                  <p className="mt-2 text-xs text-[#527283]">
                    {pincodeResult.message}
                    {pincodeResult.serviceable && pincodeResult.etaDaysMin && pincodeResult.etaDaysMax
                      ? ` (Est. ${pincodeResult.etaDaysMin}–${pincodeResult.etaDaysMax} business days)`
                      : ''}
                  </p>
                )}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* 3. BELOW-THE-FOLD: Style 4 — Balanced Solid White Bento (Full-Width Primary Band) */}
      <div className="relative left-1/2 w-screen -translate-x-1/2 overflow-x-clip bg-[var(--color-primary)]">
        <div className="mx-auto max-w-[1440px] space-y-6 px-6 py-12 sm:px-10 sm:py-16 lg:px-12 xl:px-16">
          {/* Top Tier: Left Card (Product Details) + Right Two Stacked Cards (auto-height when collapsed) */}
          <section className="grid grid-cols-1 items-start gap-6 md:grid-cols-[1.1fr_0.9fr]">
            {/* Left Card: Product Details */}
            <div className="flex flex-col rounded-2xl border border-white/80 bg-white shadow-lg shadow-black/15">
              <button
                type="button"
                onClick={() => setOpenDetails((v) => !v)}
                aria-expanded={openDetails}
                className="flex w-full cursor-pointer items-center justify-between gap-4 px-5 py-5 text-left sm:px-7"
              >
                <h2 className="font-display text-2xl font-normal text-[var(--color-primary)]">
                  Product Details
                </h2>
                <ChevronDown
                  className={`h-4 w-4 shrink-0 text-[var(--color-primary)] opacity-60 transition-transform duration-200 ${openDetails ? 'rotate-180' : ''
                    }`}
                />
              </button>
              <AccordionBody open={openDetails}>
                <div className="space-y-5 border-t border-slate-200/80 px-5 py-5 text-xs sm:px-7 sm:py-6">
                  {selectedVariant && (
                    <div className="flex items-center justify-between gap-4">
                      <span className="text-slate-500">SKU</span>
                      <span className="tabular-nums font-sans font-medium text-[var(--color-primary)]">
                        {selectedVariant.sku}
                      </span>
                    </div>
                  )}

                  {metalDetails.length > 0 && (
                    <div className={selectedVariant ? 'border-t border-slate-200/80 pt-5' : ''}>
                      <p className="mb-3 font-sans text-[10.5px] font-semibold uppercase tracking-[0.14em] text-slate-500">
                        Metal
                      </p>
                      <dl className="grid grid-cols-2 gap-x-6 gap-y-4">
                        {metalDetails.map((row) => (
                          <div key={row.label} className="flex flex-col gap-0.5">
                            <dt className="text-slate-500">{row.label}</dt>
                            <dd className="tabular-nums font-medium text-[var(--color-primary)]">
                              {row.value}
                            </dd>
                          </div>
                        ))}
                      </dl>
                    </div>
                  )}

                  {diamondDetails.length > 0 && (
                    <div className="border-t border-slate-200/80 pt-5">
                      <p className="mb-3 font-sans text-[10.5px] font-semibold uppercase tracking-[0.14em] text-slate-500">
                        Diamond
                      </p>
                      <dl className="grid grid-cols-2 gap-x-6 gap-y-4">
                        {diamondDetails.map((row) => (
                          <div key={row.label} className="flex flex-col gap-0.5">
                            <dt className="text-slate-500">{row.label}</dt>
                            <dd className="tabular-nums font-medium text-[var(--color-primary)]">
                              {row.value}
                            </dd>
                          </div>
                        ))}
                      </dl>
                    </div>
                  )}
                </div>
              </AccordionBody>
            </div>

            {/* Right Column: Two Stacked White Cards */}
            <div className="flex flex-col gap-6">
              {/* Top Right Card: Price & Tax Breakdown */}
              <div
                ref={breakupRef}
                className="flex flex-col rounded-2xl border border-white/80 bg-white shadow-lg shadow-black/15"
              >
                <button
                  type="button"
                  onClick={() => setBreakupOpen((v) => !v)}
                  aria-expanded={breakupOpen}
                  className="flex w-full cursor-pointer items-center justify-between gap-4 px-5 py-5 text-left sm:px-7"
                >
                  <h2 className="font-display text-2xl font-normal text-[var(--color-primary)]">
                    Price &amp; Tax Breakdown
                  </h2>
                  <ChevronDown
                    className={`h-4 w-4 shrink-0 text-[var(--color-primary)] opacity-60 transition-transform duration-200 ${breakupOpen ? 'rotate-180' : ''
                      }`}
                  />
                </button>
                <AccordionBody open={breakupOpen}>
                  <div className="border-t border-slate-200/80 px-5 py-5 text-xs sm:px-7">
                    {isCalculated ? (
                      <dl className="space-y-3">
                        {hasFlatPriceOnly ? (
                          <div className="flex items-center justify-between gap-4">
                            <dt className="text-slate-500">Base Jewellery Price</dt>
                            <dd className="tabular-nums font-medium text-[var(--color-primary)]">
                              {formatInrFromPaise(
                                priceBreakup?.subtotalPaise ?? priceBreakup?.diamondPricePaise
                              )}
                            </dd>
                          </div>
                        ) : (
                          <>
                            <div className="flex items-center justify-between gap-4">
                              <dt className="text-slate-500">Metal Value</dt>
                              <dd className="tabular-nums font-medium text-[var(--color-primary)]">
                                {formatInrFromPaise(priceBreakup?.metalPricePaise)}
                              </dd>
                            </div>
                            <div className="flex items-center justify-between gap-4">
                              <dt className="text-slate-500">Diamond Value</dt>
                              <dd className="tabular-nums font-medium text-[var(--color-primary)]">
                                {formatInrFromPaise(priceBreakup?.diamondPricePaise)}
                              </dd>
                            </div>
                            <div className="flex items-center justify-between gap-4">
                              <dt className="text-slate-500">Making Charges</dt>
                              <dd className="tabular-nums font-medium text-[var(--color-primary)]">
                                {formatInrFromPaise(priceBreakup?.makingChargePaise)}
                              </dd>
                            </div>
                          </>
                        )}
                        <div className="flex items-center justify-between gap-4">
                          <dt className="text-slate-500">Taxable Value</dt>
                          <dd className="tabular-nums font-medium text-[var(--color-primary)]">
                            {formatInrFromPaise(
                              priceBreakup?.subtotalPaise ?? priceBreakup?.finalTotalPaise
                            )}
                          </dd>
                        </div>
                        <div className="flex items-center justify-between gap-4">
                          <dt className="text-slate-500">
                            GST{' '}
                            {priceBreakup?.gstPaise != null && priceBreakup?.gstRateBps
                              ? `(${formatBpsAsPercent(priceBreakup.gstRateBps)})`
                              : ''}
                          </dt>
                          <dd className="tabular-nums font-medium text-slate-500">
                            {priceBreakup?.gstPaise != null
                              ? formatInrFromPaise(priceBreakup.gstPaise)
                              : 'Pending pricing config'}
                          </dd>
                        </div>
                        <div className="flex items-center justify-between gap-4 border-t border-slate-200/80 pt-3.5 text-sm font-semibold">
                          <dt className="text-[var(--color-primary)]">Total (INR)</dt>
                          <dd className="tabular-nums text-[var(--color-primary)]">
                            {formatInrFromPaise(priceBreakup?.finalTotalPaise)}
                          </dd>
                        </div>
                      </dl>
                    ) : (
                      <p className="leading-relaxed text-slate-600">
                        Itemized pricing will appear here once rates are confirmed for this piece.
                      </p>
                    )}
                  </div>
                </AccordionBody>
              </div>

              {/* Bottom Right Card: Certified Quality & Hallmarking */}
              <div className="flex flex-col rounded-2xl border border-white/80 bg-white shadow-lg shadow-black/15">
                <button
                  type="button"
                  onClick={() => setOpenCertAcc((v) => !v)}
                  aria-expanded={openCertAcc}
                  className="flex w-full cursor-pointer items-center justify-between gap-4 px-5 py-5 text-left sm:px-7"
                >
                  <h2 className="font-display text-2xl font-normal text-[var(--color-primary)]">
                    Certified Quality &amp; Hallmarking
                  </h2>
                  <ChevronDown
                    className={`h-4 w-4 shrink-0 text-[var(--color-primary)] opacity-60 transition-transform duration-200 ${openCertAcc ? 'rotate-180' : ''
                      }`}
                  />
                </button>
                <AccordionBody open={openCertAcc}>
                  <div className="flex flex-col justify-between gap-4 border-t border-slate-200/80 px-5 py-5 text-xs leading-relaxed text-slate-600 sm:px-7">
                    {hasAnyVerifiedCert ? (
                      <ul className="space-y-2 text-[var(--color-primary)]">
                        {product.certifications.hasIgiCert && (
                          <li className="flex items-center gap-2">
                            <ShieldCheck className="h-4 w-4 shrink-0 stroke-[1.6] text-[var(--color-primary)] opacity-75" />
                            <span>Verified IGI Lab-Grown Diamond Certificate</span>
                          </li>
                        )}
                        {product.certifications.hasSglCert && (
                          <li className="flex items-center gap-2">
                            <ShieldCheck className="h-4 w-4 shrink-0 stroke-[1.6] text-[var(--color-primary)] opacity-75" />
                            <span>Verified SGL Lab-Grown Diamond Certificate</span>
                          </li>
                        )}
                        {product.certifications.bisHallmarkCode && (
                          <li className="flex items-center gap-2">
                            <ShieldCheck className="h-4 w-4 shrink-0 stroke-[1.6] text-[var(--color-primary)] opacity-75" />
                            <span>BIS Hallmark Code: {product.certifications.bisHallmarkCode}</span>
                          </li>
                        )}
                      </ul>
                    ) : (
                      <p className="text-slate-600">
                        Every eligible piece is accompanied by verified laboratory grading and
                        hallmark documentation attached at dispatch.
                      </p>
                    )}
                    <Link
                      href="/account/certificates"
                      className="inline-block w-fit font-medium text-[var(--color-primary)] underline decoration-slate-300 underline-offset-4 transition-colors hover:decoration-current"
                    >
                      View Sample Certificate Guide →
                    </Link>
                  </div>
                </AccordionBody>
              </div>
            </div>
          </section>

          {/* Bottom Tier: Single Full-Width Horizontal Solid White Card */}
          <section className="rounded-2xl border border-white/80 bg-white p-5 shadow-lg shadow-black/15 sm:p-7">
            <h2 className="font-display text-2xl font-normal text-[var(--color-primary)]">
              Care, Shipping &amp; Return Policy
            </h2>
            <div className="mt-3 flex flex-col gap-3 border-t border-slate-200/80 pt-3.5 text-xs leading-relaxed text-slate-600 md:flex-row md:items-center md:justify-between md:gap-8">
              <p className="max-w-3xl text-slate-600">
                Free insured delivery across serviceable Indian pincodes in tamper-evident
                packaging. Store pieces separately inside a soft pouch and clean gently with
                lukewarm water.
              </p>
              <Link
                href="/policies/returns-exchange"
                className="w-fit shrink-0 font-medium text-[var(--color-primary)] underline decoration-slate-300 underline-offset-4 transition-colors hover:decoration-current"
              >
                Read full Return &amp; Exchange Policy →
              </Link>
            </div>
          </section>
        </div>
      </div>

      {/* 4. What's In The Package (Full-Width Pure White Band) */}
      <ScrollReveal variant="fade-up">
        <section className="relative left-1/2 w-screen -translate-x-1/2 overflow-x-clip bg-white">
          <div className="mx-auto max-w-[1440px] px-6 py-14 sm:px-10 sm:py-16 lg:px-12 lg:py-20 xl:px-16">
            <div className="mb-8 text-center">
              <p className="font-sans text-[10.5px] font-semibold uppercase tracking-[0.16em] text-[var(--color-primary)]/60">
                Unboxing Experience
              </p>
              <h2 className="mt-1.5 font-display text-2xl font-normal text-[var(--color-primary)] sm:text-3xl">
                What&apos;s In The Package
              </h2>
            </div>
            <div className="grid grid-cols-1 items-stretch gap-5 md:grid-cols-3 lg:gap-7">
              {[
                {
                  icon: Package,
                  title: 'Signature Calliro Jewellery Box',
                  desc: 'Cushioned keepsake box built for safekeeping and effortless gifting.',
                },
                {
                  icon: Feather,
                  title: 'Soft Velvet Polishing Cloth',
                  desc: 'Lint-free cloth to preserve lab-grown diamond sparkle and gold luster.',
                },
                {
                  icon: Award,
                  title: 'Authenticity Certificate & Care Card',
                  desc: 'Documented grading record along with everyday care instructions.',
                },
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.title}
                    className="group relative flex h-full flex-col overflow-hidden rounded-2xl border border-slate-200/75 bg-white p-6 shadow-[0_2px_12px_rgba(0,0,0,0.03)] transition-all duration-300 ease-out hover:-translate-y-1.5 hover:border-[var(--color-primary)]/25 hover:shadow-xl hover:shadow-slate-900/[0.06] sm:p-7 lg:p-8 motion-reduce:transition-none motion-reduce:hover:translate-y-0"
                  >
                    <span
                      style={{
                        backgroundColor: 'color-mix(in srgb, var(--color-primary) 7%, var(--color-secondary))',
                      }}
                      className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-[var(--color-primary)] transition-transform duration-300 ease-out group-hover:-translate-y-0.5 group-hover:scale-110 motion-reduce:transform-none motion-reduce:transition-none"
                    >
                      <Icon className="h-5 w-5 stroke-[1.5] transition-transform duration-300 ease-out group-hover:rotate-3 motion-reduce:transform-none motion-reduce:transition-none" />
                    </span>
                    <h3 className="mt-6 font-display text-xl font-normal text-[var(--color-primary)]">
                      {item.title}
                    </h3>
                    <p className="mt-2.5 font-sans text-xs leading-relaxed text-[var(--color-primary)]/70 sm:text-[13px]">
                      {item.desc}
                    </p>
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-x-0 bottom-0 h-[2px] origin-left scale-x-0 bg-[var(--color-primary)]/75 transition-transform duration-300 ease-out group-hover:scale-x-100 motion-reduce:hidden"
                    />
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      </ScrollReveal>

      {/* 5. Story Behind The Design (Dark Primary 2-Column Split with Spotlight Product Photo) */}
      {showStorySection && (() => {
        const storyRawSource =
          (product.descriptionHtml || '').trim() ||
          (product.shortDescription || '').trim() ||
          (!isBareDefaultStory ? cmsStoryBody : '');
        const { paragraphs: storyParagraphs, bullets: storyBullets } =
          parseStoryHtml(storyRawSource);

        const storyImage =
          product.images.find(
            (img) =>
              !isVideoMedia(img.url, img.assetType) &&
              Boolean(img.url) &&
              selectedVariant?.id &&
              (img as { variantId?: number | null }).variantId === selectedVariant.id
          ) ||
          product.images.find((img) => !isVideoMedia(img.url, img.assetType) && Boolean(img.url)) ||
          null;
        const storyImgSrc = storyImage?.url
          ? resolveMediaUrl(storyImage.url)
          : storySection?.mediaUrl
            ? resolveMediaUrl(storySection.mediaUrl)
            : null;
        const isChainOrCutout = /necklace|pendant|mangalsutra|bracelet/i.test(
          `${product.category.slug} ${product.category.name}`
        );
        return (
          <ScrollReveal variant="fade-up">
            <section
              data-section-id={storySection?.id || 'pdp-story'}
              data-section-type={storySection?.type || 'editorial_banner'}
              data-section-label={storySection?.label || 'Story Behind The Design'}
              className="relative left-1/2 w-screen -translate-x-1/2 overflow-x-clip bg-[var(--color-primary)]"
            >
              <div
                className={`mx-auto grid max-w-[1440px] grid-cols-1 items-center gap-10 px-6 py-12 sm:px-10 sm:py-16 md:gap-14 lg:gap-20 lg:px-12 xl:px-16 ${storyImgSrc ? 'md:grid-cols-[1.15fr_0.85fr]' : ''
                  }`}
              >
                {/* Left Column: Rich Admin-Editable Story + Craftsmanship Highlights */}
                <div className={storyImgSrc ? 'max-w-[680px] text-left' : 'mx-auto max-w-3xl text-center'}>
                  <p className="font-sans text-[10.5px] font-semibold uppercase tracking-[0.18em] text-[var(--color-secondary)]/75">
                    {storySection?.eyebrow || 'Craftsmanship Notes'}
                  </p>
                  <div
                    aria-hidden="true"
                    className={`my-3.5 h-px w-12 bg-[var(--color-secondary)]/35 ${storyImgSrc ? 'mx-0' : 'mx-auto'
                      }`}
                  />
                  <h2 className="text-balance font-display text-3xl font-normal text-[var(--color-secondary)] sm:text-4xl">
                    {storySection?.heading || 'Story Behind The Design'}
                  </h2>

                  {storyParagraphs.length > 0 && (
                    <div className="mt-4 space-y-3.5 font-sans text-sm leading-relaxed text-[var(--color-secondary)]/85 sm:text-[15px]">
                      {storyParagraphs.map((para, idx) => (
                        <p key={idx}>{para}</p>
                      ))}
                    </div>
                  )}

                  {storyBullets.length > 0 && (
                    <ul
                      className={`mt-5 space-y-2 border-t border-[var(--color-secondary)]/15 pt-4 text-sm text-[var(--color-secondary)]/80 ${storyImgSrc ? '' : 'inline-block text-left'
                        }`}
                    >
                      {storyBullets.map((item, idx) => (
                        <li key={idx} className="flex items-start gap-2.5">
                          <span
                            aria-hidden="true"
                            className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--color-secondary)]/60"
                          />
                          <span className="leading-relaxed">{item}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                {/* Right Column: Luxury Editorial Arch-Framed Gallery Plate */}
                {storyImgSrc && (
                  <div className="mx-auto w-full max-w-[260px] rounded-b-2xl rounded-t-[160px] border border-[var(--color-secondary)]/25 p-2.5 sm:max-w-[300px] sm:p-3 md:justify-self-end lg:max-w-[370px] xl:max-w-[390px]">
                    <div
                      className={`aspect-[4/5] w-full overflow-hidden rounded-b-xl rounded-t-[148px] bg-[var(--color-secondary)] shadow-[0_22px_48px_rgba(0,0,0,0.32)] ${isChainOrCutout ? 'p-5 sm:p-7' : ''
                        }`}
                    >
                      <img
                        src={storyImgSrc}
                        alt={storyImage?.altText || displayTitle}
                        loading="lazy"
                        decoding="async"
                        className={`h-full w-full object-center transition-transform duration-700 ease-out hover:scale-[1.04] motion-reduce:transform-none motion-reduce:transition-none ${isChainOrCutout ? 'object-contain' : 'object-cover'
                          }`}
                      />
                    </div>
                  </div>
                )}
              </div>
            </section>
          </ScrollReveal>
        );
      })()}

      {/* 6. Our Craftsmanship Process (Option 1: Connected Scroll-Driven Timeline Rail) */}
      <CraftsmanshipTimeline steps={CRAFTSMANSHIP_STEPS} />

      {/* 7. Lab-Grown vs. Mined Diamonds Comparison (Option 1: Elevated Center Pillar) */}
      <DiamondComparisonSection rows={COMPARISON_ROWS} />

      {/* 8. Customer Reviews Section (Option 1: Split Summary & Editorial Ledger) */}
      <CustomerReviewsLedger
        reviews={reviews}
        reviewCount={reviewCount}
        averageRating={averageRating}
        onWriteReview={() => setReviewModalOpen(true)}
      />

      {/* 9. From the Same Collection / Similar Pieces (Scattered Entrance + Spotlight Hover) */}
      {product.relatedProducts.length > 0 && (
        <RelatedCollectionSpotlight relatedProducts={product.relatedProducts} />
      )}

      {/* 10. Product FAQs Accordion (Full-Width Secondary/White Band — Editorial Split) */}
      {showFaqSection && (
        <section
          data-section-id={faqSection?.id || 'pdp-faq'}
          data-section-type={faqSection?.type || 'faq_accordion'}
          data-section-label={faqSection?.label || 'FAQ Accordion'}
          className="relative left-1/2 w-screen -translate-x-1/2 overflow-x-clip bg-[var(--color-secondary)]"
        >
          <div className="mx-auto max-w-[1440px] px-6 py-16 sm:px-10 sm:py-20 lg:px-12 lg:py-24 xl:px-16">
            <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-14 xl:gap-20">
              {/* Left Editorial Heading Column (Sticky on Desktop) */}
              <div className="lg:col-span-4 lg:sticky lg:top-28 lg:self-start">
                <div className="mb-3 flex items-center gap-3">
                  <span className="h-px w-8 bg-[var(--color-primary)]/35" aria-hidden="true" />
                  <p className="font-sans text-[11px] font-medium uppercase tracking-[0.2em] text-[var(--color-primary)]/60">
                    Questions &amp; Care
                  </p>
                </div>
                <h2 className="font-display text-3xl font-normal leading-[1.12] tracking-tight text-[var(--color-primary)] sm:text-4xl">
                  {faqSection?.heading || 'Frequently Asked Questions'}
                </h2>
                <p className="mt-4 max-w-sm font-sans text-sm leading-relaxed text-[var(--color-primary)]/68">
                  Everything you need to know about our lab-grown diamonds, certification,
                  insured delivery, and lifelong care.
                </p>

                {/* Desktop Contact-Support Footer */}
                <div className="mt-10 hidden border-t border-[var(--color-hairline)] pt-7 lg:block">
                  <p className="font-display text-xl font-normal text-[var(--color-primary)]">
                    Still have a question?
                  </p>
                  <p className="mt-2 max-w-xs font-sans text-xs leading-relaxed text-[var(--color-primary)]/65">
                    Our specialists are happy to assist with sizing, grading reports, and
                    custom requests.
                  </p>
                  <Link
                    href="/contact"
                    className="group mt-5 inline-flex items-center gap-2 rounded-full border border-[var(--color-primary)] bg-[var(--color-primary)] px-5 py-2.5 font-sans text-[11px] font-medium uppercase tracking-[0.14em] text-[var(--color-secondary)] transition-all duration-200 hover:-translate-y-0.5 hover:opacity-92 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/40 focus-visible:ring-offset-2"
                  >
                    <MessageCircle className="h-3.5 w-3.5 stroke-[1.75]" />
                    <span>Contact Concierge</span>
                    <ArrowUpRight className="h-3.5 w-3.5 stroke-[1.85] transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                  </Link>
                </div>
              </div>

              {/* Right Editorial Accordion Column */}
              <div className="lg:col-span-8">
                <div className="border-t border-[var(--color-hairline)]">
                  {displayFaqs.map((faq, idx) => {
                    const isOpen = openFaqId === faq.id;
                    const faqNumber = String(idx + 1).padStart(2, '0');
                    return (
                      <div
                        key={faq.id}
                        className={`border-b border-[var(--color-hairline)] border-l-2 transition-colors duration-300 ${isOpen
                          ? 'border-l-[var(--color-primary)] bg-[var(--color-primary)]/[0.03]'
                          : 'border-l-transparent hover:bg-[var(--color-primary)]/[0.02]'
                          }`}
                      >
                        <button
                          type="button"
                          onClick={() => setOpenFaqId(isOpen ? null : faq.id)}
                          aria-expanded={isOpen}
                          aria-controls={`pdp-faq-panel-${faq.id}`}
                          className="group flex w-full cursor-pointer items-center gap-4 px-3 py-5 text-left transition-colors sm:gap-6 sm:px-5 sm:py-6 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--color-primary)]/30"
                        >
                          <span
                            className={`w-6 shrink-0 font-display text-sm tabular-nums transition-colors duration-200 sm:w-7 sm:text-[15px] ${isOpen
                              ? 'text-[var(--color-primary)]'
                              : 'text-[var(--color-primary)]/40 group-hover:text-[var(--color-primary)]/75'
                              }`}
                          >
                            {faqNumber}
                          </span>

                          <span className="flex-1 font-sans text-[15px] font-medium leading-snug text-[var(--color-primary)] sm:text-base">
                            {faq.question}
                          </span>

                          <span
                            aria-hidden="true"
                            className={`relative flex h-8 w-8 shrink-0 items-center justify-center rounded-full border transition-all duration-300 sm:h-9 sm:w-9 ${isOpen
                              ? 'border-[var(--color-primary)] bg-[var(--color-primary)] text-[var(--color-secondary)]'
                              : 'border-[var(--color-hairline)] bg-[var(--color-secondary)] text-[var(--color-primary)] group-hover:border-[var(--color-primary)]/45'
                              }`}
                          >
                            <span className="absolute h-[1.5px] w-3 rounded-full bg-current transition-transform duration-300" />
                            <span
                              className={`absolute h-3 w-[1.5px] rounded-full bg-current transition-all duration-300 ${isOpen ? 'rotate-90 scale-y-0 opacity-0' : 'rotate-0 scale-y-100 opacity-100'
                                }`}
                            />
                          </span>
                        </button>

                        <AccordionBody open={isOpen}>
                          <div
                            id={`pdp-faq-panel-${faq.id}`}
                            role="region"
                            className="pl-[3.25rem] pr-6 pb-6 sm:pl-[4.25rem] sm:pr-14 sm:pb-7"
                          >
                            <p className="max-w-2xl font-sans text-sm leading-[1.78] text-[var(--color-primary)]/76">
                              {faq.answer}
                            </p>
                          </div>
                        </AccordionBody>
                      </div>
                    );
                  })}
                </div>

                {/* Mobile & Tablet Contact-Support Footer */}
                <div className="mt-8 flex flex-col items-start justify-between gap-4 border-t border-[var(--color-hairline)] pt-7 sm:flex-row sm:items-center lg:hidden">
                  <div>
                    <p className="font-display text-xl font-normal text-[var(--color-primary)]">
                      Still have a question?
                    </p>
                    <p className="mt-1 font-sans text-xs leading-relaxed text-[var(--color-primary)]/65">
                      Our specialists are happy to assist with sizing, grading reports, and
                      custom requests.
                    </p>
                  </div>
                  <Link
                    href="/contact"
                    className="group inline-flex shrink-0 items-center gap-2 rounded-full border border-[var(--color-primary)] bg-[var(--color-primary)] px-5 py-2.5 font-sans text-[11px] font-medium uppercase tracking-[0.14em] text-[var(--color-secondary)] transition-all duration-200 hover:opacity-92"
                  >
                    <MessageCircle className="h-3.5 w-3.5 stroke-[1.75]" />
                    <span>Contact Concierge</span>
                    <ArrowUpRight className="h-3.5 w-3.5 stroke-[1.85]" />
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      <div className="pt-4">
        <RecentlyViewed currentSlug={product.slug} />
      </div>

      {/* 11. Animated Floating Sticky Buy Dock (Expands on Hover, Icon Actions) */}
      {showStickyBar && isCalculated && (
        <div
          className="pointer-events-none fixed inset-x-0 bottom-4 z-40 flex justify-center px-4"
          style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
        >
          <div className="group pointer-events-auto flex max-w-[calc(100vw-5.5rem)] items-center gap-3 rounded-full border border-[color:var(--color-hairline)] bg-white/95 py-2 pl-2 pr-2 shadow-xl shadow-black/15 backdrop-blur-md transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:gap-4 hover:py-3 hover:pl-3.5 hover:pr-3.5 hover:shadow-2xl hover:shadow-black/25 motion-reduce:transition-none sm:max-w-[680px]">
            {product.images[0]?.url && (
              <img
                src={resolveMediaUrl(product.images[0].url)}
                alt={displayTitle}
                className="h-10 w-10 shrink-0 rounded-full border border-[color:var(--color-hairline)] bg-white object-cover transition-all duration-300 group-hover:h-12 group-hover:w-12 motion-reduce:transition-none"
              />
            )}

            {/* Expandable Title & Variant Subtitle (revealed smoothly on hover/focus) */}
            <div className="hidden grid-cols-[0fr] transition-[grid-template-columns,opacity] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:grid-cols-[1fr] group-hover:opacity-100 group-focus-within:grid-cols-[1fr] group-focus-within:opacity-100 motion-reduce:transition-none sm:grid sm:opacity-0">
              <div className="min-w-0 overflow-hidden pr-3">
                <p className="truncate whitespace-nowrap font-sans text-[13.5px] font-semibold text-[var(--color-primary)]">
                  {displayTitle}
                </p>
                <p className="truncate whitespace-nowrap font-sans text-[11.5px] text-[var(--color-primary)]/65">
                  {selectedVariant
                    ? `${selectedVariant.metalPurity} ${formatMetalType(selectedVariant.metalType)}${
                        selectedVariant.ringSize ? ` · Size ${selectedVariant.ringSize}` : ''
                      }`
                    : ''}
                </p>
              </div>
            </div>

            <span className="tabular-nums shrink-0 pl-1 font-sans text-sm font-semibold text-[var(--color-primary)] transition-all duration-300 group-hover:text-[17px] sm:text-[15px] motion-reduce:transition-none">
              <AnimatedInrPrice paise={priceBreakup!.finalTotalPaise!} />
            </span>

            <div className="flex shrink-0 items-center gap-2">
              <button
                type="button"
                title={addedFeedback ? 'Added to Bag' : addToBagLabel}
                aria-label={addedFeedback ? 'Added to Bag' : addToBagLabel}
                disabled={!selectedVariant || adding || buyingNow || isOutOfStock}
                onClick={handleAddToBag}
                className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-[var(--color-primary)]/25 bg-white text-[var(--color-primary)] transition-all duration-200 hover:scale-105 hover:border-[var(--color-primary)] hover:bg-[var(--color-primary)]/5 disabled:cursor-not-allowed disabled:opacity-45 group-hover:h-11 group-hover:w-11 motion-reduce:transition-none"
              >
                {addedFeedback ? (
                  <Check className="h-[18px] w-[18px] stroke-[2.2]" />
                ) : (
                  <ShoppingBag className="h-[18px] w-[18px] stroke-[1.8]" />
                )}
              </button>

              {showBuyNow && (
                <button
                  type="button"
                  title={isOutOfStock ? 'Sold Out' : buyingNow ? 'Starting…' : buyNowLabel}
                  aria-label={isOutOfStock ? 'Sold Out' : buyingNow ? 'Starting…' : buyNowLabel}
                  disabled={!selectedVariant || adding || buyingNow || isOutOfStock}
                  onClick={handleBuyNow}
                  className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-full bg-[var(--color-primary)] text-white shadow-sm transition-all duration-200 hover:scale-105 hover:opacity-92 disabled:cursor-not-allowed disabled:opacity-45 group-hover:h-11 group-hover:w-11 motion-reduce:transition-none"
                >
                  <ArrowUpRight className="h-[18px] w-[18px] stroke-[2]" />
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Fullscreen Lightbox Modal */}
      {lightboxOpen && activeImage && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Product image viewer"
          className="anim-backdrop fixed inset-0 z-[100] flex items-center justify-center bg-[#002235]/90 p-4"
          onClick={() => setLightboxOpen(false)}
        >
          <button
            type="button"
            onClick={() => setLightboxOpen(false)}
            aria-label="Close image viewer"
            className="absolute right-5 top-5 cursor-pointer p-2 text-[#FFFFFF] hover:text-white"
          >
            <X className="h-7 w-7 stroke-[1.5]" />
          </button>

          {product.images.length > 1 && (
            <>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setActiveImageIdx((i) => (i - 1 + product.images.length) % product.images.length);
                }}
                aria-label="Previous image"
                className="absolute left-4 top-1/2 -translate-y-1/2 cursor-pointer p-2 text-[#FFFFFF]/90 hover:text-white"
              >
                <ChevronLeft className="h-7 w-7 stroke-[1.5]" />
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setActiveImageIdx((i) => (i + 1) % product.images.length);
                }}
                aria-label="Next image"
                className="absolute right-4 top-1/2 -translate-y-1/2 cursor-pointer p-2 text-[#FFFFFF]/90 hover:text-white"
              >
                <ChevronRight className="h-7 w-7 stroke-[1.5]" />
              </button>
            </>
          )}

          <img
            src={resolveMediaUrl(activeImage.url)}
            alt={activeImage.altText || displayTitle}
            onClick={(e) => e.stopPropagation()}
            className="anim-scale-in max-h-[88vh] max-w-[92vw] object-contain"
          />
        </div>
      )}

      {/* Indian Ring Size Guide Modal */}
      {sizeGuideOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Indian Ring Size Guide"
          className="anim-backdrop fixed inset-0 z-[100] flex items-center justify-center bg-[#002235]/55 p-4"
          onClick={() => setSizeGuideOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="anim-scale-in w-full max-w-md rounded-[6px] border border-[#DBE2E6] bg-white p-6"
          >
            <div className="mb-3 flex items-center justify-between">
              <h3 className="font-display text-2xl font-normal text-[#002235]">
                Indian Ring Size Guide
              </h3>
              <button
                type="button"
                onClick={() => setSizeGuideOpen(false)}
                aria-label="Close size guide"
                className="cursor-pointer p-1 text-[#527283] hover:text-[#002235]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <p className="mb-4 text-xs leading-relaxed text-[#527283]">
              Measure the inner diameter of a comfortable ring that fits the intended finger, or wrap a thin strip of paper snugly around the base and match the circumference below.
            </p>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[#DBE2E6] bg-[#FFFFFF] text-[#527283]">
                    <th className="px-3 py-2 font-medium">IND Size</th>
                    <th className="px-3 py-2 font-medium">Diameter</th>
                    <th className="px-3 py-2 font-medium">Circumference</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#DBE2E6]">
                  {INDIAN_RING_SIZES.map((row) => (
                    <tr key={row.size} className="hover:bg-[#FFFFFF]/70">
                      <td className="tabular-nums px-3 py-2 font-medium text-[#002235]">
                        {row.size}
                      </td>
                      <td className="tabular-nums px-3 py-2 text-[#527283]">{row.dia}</td>
                      <td className="tabular-nums px-3 py-2 text-[#527283]">{row.circ}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Write a Review Modal (Portaled to document.body) */}
      <ReviewModal
        open={reviewModalOpen}
        onClose={() => setReviewModalOpen(false)}
        productId={product.id}
        productName={displayTitle}
        initialName={customer?.fullName || ''}
      />
    </div>
  );
}
