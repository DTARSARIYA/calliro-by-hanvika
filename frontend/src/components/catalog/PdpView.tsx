import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Link from '@/compat/link';
import {
  Award,
  Camera,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Feather,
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
    lab: 'Significant value advantage with itemized INR breakup',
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
      className={`grid transition-[grid-template-rows,opacity] duration-300 ease-out motion-reduce:transition-none ${
        open ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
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
  const [openCertAcc, setOpenCertAcc] = useState(false);
  const [openPolicyAcc, setOpenPolicyAcc] = useState(false);
  const [openFaqId, setOpenFaqId] = useState<number | null>(null);

  // Engraving
  const [engravingOpen, setEngravingOpen] = useState(false);
  const [engravingText, setEngravingText] = useState('');
  const [engravingApplied, setEngravingApplied] = useState(false);

  // Interactive States
  const { isWishlisted: checkWishlisted, toggleWishlist } = useWishlist();
  const wishlisted = checkWishlisted(product.id);
  const isInBag = cart.items.some((item) => item.productId === product.id);
  const [copied, setCopied] = useState(false);
  const [adding, setAdding] = useState(false);
  const [buyingNow, setBuyingNow] = useState(false);
  const [addedFeedback, setAddedFeedback] = useState(false);
  const [actionNotice, setActionNotice] = useState<string | null>(null);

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

  const selectedVariant =
    product.variants.find((v) => v.id === selectedVariantId) || defaultVariant;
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

  const uniqueMetalPurities = useMemo(() => {
    const seen = new Map<string, typeof product.variants[number]>();
    for (const v of product.variants) {
      const k = `${v.metalType}__${v.metalPurity}`;
      if (!seen.has(k)) seen.set(k, v);
    }
    return [...seen.values()];
  }, [product.variants]);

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

  // Sync saved engraving draft if present
  useEffect(() => {
    try {
      const saved = localStorage.getItem(`calliro_engraving_${product.id}`);
      if (saved) {
        setEngravingText(saved);
        setEngravingApplied(true);
      }
    } catch {
      // ignore storage errors
    }
  }, [product.id]);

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
      .catch(() => {});

    apiFetch<PublicFaq[]>('/cms/faqs')
      .then((res) => {
        const list = res.data || [];
        const relevant = list.filter((f) => !f.productId || f.productId === product.id);
        if (relevant.length > 0) setFaqs(relevant);
      })
      .catch(() => {});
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
    if (isInBag) {
      openCartDrawer();
      return;
    }
    if (!selectedVariant || adding || isOutOfStock) return;
    setAdding(true);
    setActionNotice(null);
    try {
      await addItem(product.id, selectedVariant.id, 1);
      setAddedFeedback(true);
      setActionNotice(
        engravingApplied && engravingText
          ? `Added to bag with complimentary engraving "${engravingText}".`
          : 'Added to your shopping bag.'
      );
      window.setTimeout(() => setAddedFeedback(false), 1800);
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
    try {
      await addItem(product.id, selectedVariant.id, 1);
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

  function selectMetalPurity(metalType: string, metalPurity: string) {
    const exactWithSize = product.variants.find(
      (v) =>
        v.metalType === metalType &&
        v.metalPurity === metalPurity &&
        v.ringSize === selectedVariant?.ringSize
    );
    const fallback = product.variants.find(
      (v) => v.metalType === metalType && v.metalPurity === metalPurity
    );
    if (exactWithSize) setSelectedVariantId(exactWithSize.id);
    else if (fallback) setSelectedVariantId(fallback.id);
  }

  function selectRingSize(size: string) {
    const match =
      product.variants.find(
        (v) =>
          v.ringSize === size &&
          v.metalType === selectedVariant?.metalType &&
          v.metalPurity === selectedVariant?.metalPurity
      ) || product.variants.find((v) => v.ringSize === size);
    if (match) setSelectedVariantId(match.id);
  }

  const quickSpecSummary = [
    selectedVariant?.diamondClarity && selectedVariant?.diamondColor
      ? `${selectedVariant.diamondClarity}, ${selectedVariant.diamondColor}`
      : selectedVariant?.diamondClarity || selectedVariant?.diamondColor || null,
    selectedVariant?.diamondCarat ? `${selectedVariant.diamondCarat} ct` : null,
    selectedVariant
      ? `${selectedVariant.metalPurity} ${formatMetalType(selectedVariant.metalType)}`
      : null,
  ]
    .filter(Boolean)
    .join(' · ');

  const metalDetails = [
    selectedVariant && { label: 'Metal Purity', value: selectedVariant.metalPurity },
    selectedVariant && { label: 'Metal Color', value: formatMetalType(selectedVariant.metalType) },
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
    <div className="space-y-14 pb-24 sm:space-y-20">
      <ScrollProgressBar />
      {/* 1. Breadcrumb */}
      <nav
        aria-label="Breadcrumb"
        className="no-scrollbar flex items-center gap-2 overflow-x-auto whitespace-nowrap font-sans text-[11px] uppercase tracking-[0.08em] text-[#527283]"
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
      <section className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:gap-12">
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
                      className={`flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border backdrop-blur-sm transition-colors ${
                        wishlisted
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
                            className={`relative aspect-[4/5] w-full cursor-pointer overflow-hidden rounded-[6px] border bg-[#FFFFFF] transition-all ${
                              active ? 'border-[#003049] ring-2 ring-[#003049] ring-offset-2' : 'border-[#DBE2E6] hover:border-[#527283]'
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
                    className={`flex h-9 w-9 items-center justify-center rounded-full border backdrop-blur-sm ${
                      wishlisted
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
                        className={`h-1.5 rounded-full transition-all ${
                          idx === activeImageIdx ? 'w-5 bg-[#003049]' : 'w-1.5 bg-[#D8CFC4]'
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
                        {formatInrFromPaise(priceBreakup!.finalTotalPaise)}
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
                    See Price Breakup ↓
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

              {/* Metal Purity & Color Swatches */}
              {uniqueMetalPurities.length > 0 && (
                <div>
                  <p className="mb-2.5 font-sans text-xs text-[#527283]">
                    Metal:{' '}
                    <span className="font-medium text-[#002235]">
                      {selectedVariant
                        ? `${selectedVariant.metalPurity} ${formatMetalType(selectedVariant.metalType)}`
                        : ''}
                    </span>
                    {selectedVariant?.metalWeightGrams ? (
                      <span className="ml-2 tabular-nums text-[#527283]">
                        · {selectedVariant.metalWeightGrams} g net wt.
                      </span>
                    ) : null}
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {uniqueMetalPurities.map((v) => {
                      const active =
                        v.metalType === selectedVariant?.metalType &&
                        v.metalPurity === selectedVariant?.metalPurity;
                      return (
                        <button
                          key={`${v.metalType}-${v.metalPurity}`}
                          type="button"
                          onClick={() => selectMetalPurity(v.metalType, v.metalPurity)}
                          aria-pressed={active}
                          style={
                            active
                              ? {
                                  backgroundColor:
                                    'color-mix(in srgb, var(--color-primary) 6%, var(--color-secondary))',
                                }
                              : undefined
                          }
                          className={`inline-flex cursor-pointer items-center gap-2 rounded-full border px-3.5 py-1.5 font-sans text-xs transition-colors ${
                            active
                              ? 'border-[var(--color-primary)] ring-1 ring-[var(--color-primary)]/20 font-medium text-[var(--color-primary)]'
                              : 'border-[var(--color-hairline)] bg-[var(--color-secondary)] text-[var(--color-primary)]/85 hover:border-[var(--color-primary)]/60'
                          }`}
                        >
                          <span
                            className="h-3.5 w-3.5 rounded-full border border-black/15"
                            style={{ background: METAL_SWATCH[v.metalType] || METAL_SWATCH.yellow_gold }}
                            aria-hidden="true"
                          />
                          {v.metalPurity} {formatMetalType(v.metalType).replace(' Gold', '')}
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
                        const active = selectedVariant?.ringSize === size;
                        return (
                          <button
                            key={size}
                            type="button"
                            onClick={() => selectRingSize(size)}
                            aria-pressed={active}
                            className={`tabular-nums h-9 min-w-[42px] cursor-pointer rounded-[4px] border px-2.5 font-sans text-xs font-medium transition-colors ${
                              active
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
<<<<<<< HEAD
                    className="w-full"
                    disabled={(!selectedVariant && !isInBag) || adding || buyingNow || (isOutOfStock && !isInBag)}
=======
                    className="w-full transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md active:translate-y-0 motion-reduce:transform-none"
                    disabled={!selectedVariant || adding || buyingNow || isOutOfStock}
>>>>>>> 8204a32d88085445c299620a177aea4c7f5a96e4
                    onClick={handleAddToBag}
                  >
                    <ShoppingBag className="h-4 w-4" />
                    {isInBag
                      ? 'Go To Bag'
                      : isOutOfStock
                        ? 'Out of Stock'
                        : adding
                          ? 'Adding…'
                          : addToBagLabel}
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
                <span>Transparent INR Breakup</span>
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

      {/* 3. BELOW-THE-FOLD: Structured Product & Price Accordions */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Product Details (Open by Default) */}
        <div className="rounded-[6px] border border-[#DBE2E6] bg-white">
          <button
            type="button"
            onClick={() => setOpenDetails((v) => !v)}
            aria-expanded={openDetails}
            className="flex w-full cursor-pointer items-center justify-between gap-4 px-6 py-4 text-left"
          >
            <h2 className="font-display text-2xl font-normal text-[#002235]">Product Details</h2>
            <ChevronDown
              className={`h-4 w-4 text-[#527283] transition-transform duration-200 ${openDetails ? 'rotate-180' : ''}`}
            />
          </button>
          <AccordionBody open={openDetails}>
            <div className="space-y-5 border-t border-[#DBE2E6] px-6 py-5 text-xs">
              {selectedVariant && (
                <div className="flex items-center justify-between border-b border-[#DBE2E6]/70 pb-3">
                  <span className="text-[#527283]">SKU</span>
                  <span className="tabular-nums font-medium text-[#002235]">{selectedVariant.sku}</span>
                </div>
              )}

              {metalDetails.length > 0 && (
                <div>
                  <p className="mb-2 font-sans text-[10.5px] font-semibold uppercase tracking-[0.12em] text-[#003049]">
                    Metal
                  </p>
                  <dl className="grid grid-cols-2 gap-x-6 gap-y-2.5">
                    {metalDetails.map((row) => (
                      <div key={row.label} className="flex flex-col">
                        <dt className="text-[#527283]">{row.label}</dt>
                        <dd className="tabular-nums font-medium text-[#002235]">{row.value}</dd>
                      </div>
                    ))}
                  </dl>
                </div>
              )}

              {diamondDetails.length > 0 && (
                <div className="border-t border-[#DBE2E6]/70 pt-4">
                  <p className="mb-2 font-sans text-[10.5px] font-semibold uppercase tracking-[0.12em] text-[#003049]">
                    Diamond
                  </p>
                  <dl className="grid grid-cols-2 gap-x-6 gap-y-2.5">
                    {diamondDetails.map((row) => (
                      <div key={row.label} className="flex flex-col">
                        <dt className="text-[#527283]">{row.label}</dt>
                        <dd className="tabular-nums font-medium text-[#002235]">{row.value}</dd>
                      </div>
                    ))}
                  </dl>
                </div>
              )}
            </div>
          </AccordionBody>
        </div>

        {/* Price & Tax Breakup (Open by Default, scroll target) */}
        <div ref={breakupRef} className="rounded-[6px] border border-[#DBE2E6] bg-white">
          <button
            type="button"
            onClick={() => setBreakupOpen((v) => !v)}
            aria-expanded={breakupOpen}
            className="flex w-full cursor-pointer items-center justify-between gap-4 px-6 py-4 text-left"
          >
            <h2 className="font-display text-2xl font-normal text-[#002235]">
              Price &amp; Tax Breakup
            </h2>
            <ChevronDown
              className={`h-4 w-4 text-[#527283] transition-transform duration-200 ${breakupOpen ? 'rotate-180' : ''}`}
            />
          </button>
          <AccordionBody open={breakupOpen}>
            <div className="border-t border-[#DBE2E6] px-6 py-5 text-xs">
              {isCalculated ? (
                <dl className="space-y-2.5">
                  {hasFlatPriceOnly ? (
                    <div className="flex justify-between border-b border-[#DBE2E6]/70 pb-2">
                      <dt className="text-[#527283]">Base Jewellery Price</dt>
                      <dd className="tabular-nums font-medium text-[#002235]">
                        {formatInrFromPaise(priceBreakup?.subtotalPaise ?? priceBreakup?.diamondPricePaise)}
                      </dd>
                    </div>
                  ) : (
                    <>
                      <div className="flex justify-between border-b border-[#DBE2E6]/70 pb-2">
                        <dt className="text-[#527283]">Metal Value</dt>
                        <dd className="tabular-nums font-medium text-[#002235]">
                          {formatInrFromPaise(priceBreakup?.metalPricePaise)}
                        </dd>
                      </div>
                      <div className="flex justify-between border-b border-[#DBE2E6]/70 pb-2">
                        <dt className="text-[#527283]">Diamond Value</dt>
                        <dd className="tabular-nums font-medium text-[#002235]">
                          {formatInrFromPaise(priceBreakup?.diamondPricePaise)}
                        </dd>
                      </div>
                      <div className="flex justify-between border-b border-[#DBE2E6]/70 pb-2">
                        <dt className="text-[#527283]">Making Charges</dt>
                        <dd className="tabular-nums font-medium text-[#002235]">
                          {formatInrFromPaise(priceBreakup?.makingChargePaise)}
                        </dd>
                      </div>
                    </>
                  )}
                  <div className="flex justify-between border-b border-[#DBE2E6]/70 pb-2">
                    <dt className="text-[#527283]">Taxable Value</dt>
                    <dd className="tabular-nums font-medium text-[#002235]">
                      {formatInrFromPaise(priceBreakup?.subtotalPaise ?? priceBreakup?.finalTotalPaise)}
                    </dd>
                  </div>
                  <div className="flex justify-between border-b border-[#DBE2E6]/70 pb-2">
                    <dt className="text-[#527283]">
                      GST{' '}
                      {priceBreakup?.gstPaise != null && priceBreakup?.gstRateBps
                        ? `(${formatBpsAsPercent(priceBreakup.gstRateBps)})`
                        : ''}
                    </dt>
                    <dd className="tabular-nums font-medium text-[#002235]">
                      {priceBreakup?.gstPaise != null
                        ? formatInrFromPaise(priceBreakup.gstPaise)
                        : 'Pending pricing config'}
                    </dd>
                  </div>
                  <div className="flex justify-between pt-2 text-sm font-semibold">
                    <dt className="text-[#002235]">Total (INR)</dt>
                    <dd className="tabular-nums text-[#003049]">
                      {formatInrFromPaise(priceBreakup?.finalTotalPaise)}
                    </dd>
                  </div>
                </dl>
              ) : (
                <p className="leading-relaxed text-[#527283]">
                  Itemized pricing will appear here once rates are confirmed for this piece.
                </p>
              )}
            </div>
          </AccordionBody>
        </div>
      </section>

      {/* Secondary Accordions: Certification + Care/Policy */}
      <section className="divide-y divide-[#DBE2E6] border-y border-[#DBE2E6]">
        <div>
          <button
            type="button"
            onClick={() => setOpenCertAcc((v) => !v)}
            aria-expanded={openCertAcc}
            className="flex w-full cursor-pointer items-center justify-between gap-4 py-4 text-left"
          >
            <span className="font-display text-xl font-normal text-[#002235]">
              Certified Quality &amp; Hallmarking
            </span>
            <ChevronDown
              className={`h-4 w-4 text-[#527283] transition-transform duration-200 ${openCertAcc ? 'rotate-180' : ''}`}
            />
          </button>
          <AccordionBody open={openCertAcc}>
            <div className="space-y-3 pb-5 text-xs leading-relaxed text-[#527283]">
              {hasAnyVerifiedCert ? (
                <ul className="space-y-1.5 text-[#002235]">
                  {product.certifications.hasIgiCert && <li>· Verified IGI Lab-Grown Diamond Certificate</li>}
                  {product.certifications.hasSglCert && <li>· Verified SGL Lab-Grown Diamond Certificate</li>}
                  {product.certifications.bisHallmarkCode && (
                    <li>· BIS Hallmark Code: {product.certifications.bisHallmarkCode}</li>
                  )}
                </ul>
              ) : (
                <p>
                  Every eligible piece is accompanied by verified laboratory grading and hallmark documentation attached at dispatch.
                </p>
              )}
              <Link
                href="/certificates"
                className="inline-block font-medium text-[#003049] underline underline-offset-4 hover:text-[#002235]"
              >
                View Sample Certificate Guide →
              </Link>
            </div>
          </AccordionBody>
        </div>

        <div>
          <button
            type="button"
            onClick={() => setOpenPolicyAcc((v) => !v)}
            aria-expanded={openPolicyAcc}
            className="flex w-full cursor-pointer items-center justify-between gap-4 py-4 text-left"
          >
            <span className="font-display text-xl font-normal text-[#002235]">
              Care, Shipping &amp; Return Policy
            </span>
            <ChevronDown
              className={`h-4 w-4 text-[#527283] transition-transform duration-200 ${openPolicyAcc ? 'rotate-180' : ''}`}
            />
          </button>
          <AccordionBody open={openPolicyAcc}>
            <div className="space-y-2 pb-5 text-xs leading-relaxed text-[#527283]">
              <p>
                Free insured delivery across serviceable Indian pincodes in tamper-evident packaging. Store pieces separately inside a soft pouch and clean gently with lukewarm water.
              </p>
              <Link
                href="/policies/returns-exchange"
                className="inline-block font-medium text-[#003049] underline underline-offset-4 hover:text-[#002235]"
              >
                Read full Return &amp; Exchange Policy →
              </Link>
            </div>
          </AccordionBody>
        </div>
      </section>

      {/* 4. What's In The Package (3-Card Unboxing Strip on Soft Tinted Band) */}
      <ScrollReveal variant="fade-up">
      <section
        style={{
          backgroundColor: 'color-mix(in srgb, var(--color-primary) 4%, var(--color-secondary))',
        }}
        className="rounded-2xl border border-[var(--color-hairline)] px-5 py-12 sm:px-8 sm:py-16"
      >
        <div className="mb-8 text-center">
          <p className="font-sans text-[10.5px] font-semibold uppercase tracking-[0.16em] text-[var(--color-primary)]/60">
            Unboxing Experience
          </p>
          <h2 className="mt-1.5 font-display text-2xl font-normal text-[var(--color-primary)] sm:text-3xl">
            What&apos;s In The Package
          </h2>
        </div>
        <div className="grid grid-cols-1 items-stretch gap-5 sm:grid-cols-3">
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
                className="flex h-full flex-col rounded-xl border border-[var(--color-hairline)] bg-[var(--color-secondary)] p-6 shadow-sm"
              >
                <span
                  style={{
                    backgroundColor: 'color-mix(in srgb, var(--color-primary) 7%, var(--color-secondary))',
                  }}
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-[var(--color-primary)]"
                >
                  <Icon className="h-5 w-5 stroke-[1.5]" />
                </span>
                <h3 className="mt-4 font-display text-xl font-normal text-[var(--color-primary)]">
                  {item.title}
                </h3>
                <p className="mt-1.5 font-sans text-xs leading-relaxed text-[var(--color-primary)]/70 sm:text-[13px]">
                  {item.desc}
                </p>
              </div>
            );
          })}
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
                className={`mx-auto grid max-w-6xl grid-cols-1 items-center gap-10 px-6 py-12 sm:px-10 sm:py-16 lg:gap-16 lg:px-14 ${
                  storyImgSrc ? 'md:grid-cols-[1.2fr_0.8fr]' : ''
                }`}
              >
                {/* Left Column: Rich Admin-Editable Story + Craftsmanship Highlights */}
                <div className={storyImgSrc ? 'max-w-[560px] text-left' : 'mx-auto max-w-3xl text-center'}>
                  <p className="font-sans text-[10.5px] font-semibold uppercase tracking-[0.18em] text-[var(--color-secondary)]/75">
                    {storySection?.eyebrow || 'Craftsmanship Notes'}
                  </p>
                  <div
                    aria-hidden="true"
                    className={`my-3.5 h-px w-12 bg-[var(--color-secondary)]/35 ${
                      storyImgSrc ? 'mx-0' : 'mx-auto'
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
                      className={`mt-5 space-y-2 border-t border-[var(--color-secondary)]/15 pt-4 text-sm text-[var(--color-secondary)]/80 ${
                        storyImgSrc ? '' : 'inline-block text-left'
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
                  <div className="mx-auto w-full max-w-[260px] rounded-b-2xl rounded-t-[160px] border border-[var(--color-secondary)]/25 p-2.5 sm:max-w-[300px] sm:p-3 md:justify-self-end lg:max-w-[340px]">
                    <div
                      className={`aspect-[4/5] w-full overflow-hidden rounded-b-xl rounded-t-[148px] bg-[var(--color-secondary)] shadow-[0_22px_48px_rgba(0,0,0,0.32)] ${
                        isChainOrCutout ? 'p-5 sm:p-7' : ''
                      }`}
                    >
                      <img
                        src={storyImgSrc}
                        alt={storyImage?.altText || displayTitle}
                        loading="lazy"
                        decoding="async"
                        className={`h-full w-full object-center transition-transform duration-700 ease-out hover:scale-[1.04] motion-reduce:transform-none motion-reduce:transition-none ${
                          isChainOrCutout ? 'object-contain' : 'object-cover'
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

      {/* 6. Our Craftsmanship Process (Spacious 3-Column Grid with Circular Badges) */}
      <ScrollReveal variant="fade-up">
      <section>
        <div className="mb-8">
          <p className="font-sans text-[10.5px] font-semibold uppercase tracking-[0.16em] text-[var(--color-primary)]/60">
            From Sketch to Keepsake
          </p>
          <h2 className="mt-1.5 font-display text-2xl font-normal text-[var(--color-primary)] sm:text-3xl">
            Our Craftsmanship Process
          </h2>
        </div>
        <div className="grid grid-cols-1 items-stretch gap-6 sm:grid-cols-2 lg:grid-cols-3 lg:gap-8">
          {CRAFTSMANSHIP_STEPS.map((step) => (
            <div
              key={step.num}
              className="flex h-full flex-col rounded-xl border border-[var(--color-hairline)] bg-[var(--color-secondary)] p-6"
            >
              <span
                style={{
                  backgroundColor: 'color-mix(in srgb, var(--color-primary) 6%, var(--color-secondary))',
                }}
                className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[var(--color-primary)]/20 tabular-nums font-display text-base text-[var(--color-primary)]"
              >
                {step.num}
              </span>
              <h3 className="mt-4 font-sans text-sm font-semibold text-[var(--color-primary)]">
                {step.title}
              </h3>
              <p className="mt-1.5 font-sans text-xs leading-relaxed text-[var(--color-primary)]/70 sm:text-[13px]">
                {step.desc}
              </p>
            </div>
          ))}
        </div>
      </section>
      </ScrollReveal>

      {/* 7. Lab-Grown vs. Mined Diamonds Comparison Table (Soft Tinted Band) */}
      <ScrollReveal variant="fade-up">
      <section
        style={{
          backgroundColor: 'color-mix(in srgb, var(--color-primary) 4%, var(--color-secondary))',
        }}
        className="rounded-2xl border border-[var(--color-hairline)] px-5 py-12 sm:px-8 sm:py-16"
      >
        <div className="mb-8">
          <p className="font-sans text-[10.5px] font-semibold uppercase tracking-[0.16em] text-[var(--color-primary)]/60">
            Diamond Guide
          </p>
          <h2 className="mt-1.5 font-display text-2xl font-normal text-[var(--color-primary)] sm:text-3xl">
            Lab-Grown vs. Mined Diamonds
          </h2>
        </div>
        {/* Desktop / Tablet (sm+): 3-Column Comparison Table */}
        <div className="hidden overflow-x-auto rounded-xl border border-[var(--color-hairline)] bg-[var(--color-secondary)] sm:block">
          <table className="w-full min-w-[540px] border-collapse text-left font-sans text-xs sm:text-sm">
            <thead>
              <tr className="text-[var(--color-primary)]">
                <th className="border-b border-[var(--color-hairline)] px-5 py-4 font-medium">
                  Attribute
                </th>
                <th
                  style={{
                    backgroundColor: 'color-mix(in srgb, var(--color-primary) 6%, var(--color-secondary))',
                  }}
                  className="border-t-2 border-t-[var(--color-primary)] border-b border-[var(--color-hairline)] px-5 py-4 font-semibold text-[var(--color-primary)]"
                >
                  Calliro Lab-Grown Diamond
                </th>
                <th className="border-b border-[var(--color-hairline)] px-5 py-4 font-medium text-[var(--color-primary)]/65">
                  Mined Diamond
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--color-hairline)]">
              {COMPARISON_ROWS.map((row) => (
                <tr key={row.feature}>
                  <td className="px-5 py-4 font-medium text-[var(--color-primary)]">{row.feature}</td>
                  <td
                    style={{
                      backgroundColor: 'color-mix(in srgb, var(--color-primary) 5%, var(--color-secondary))',
                    }}
                    className="px-5 py-4 text-[var(--color-primary)]"
                  >
                    <span className="inline-flex items-start gap-2">
                      <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--color-primary)]" />
                      <span>{row.lab}</span>
                    </span>
                  </td>
                  <td className="px-5 py-4 text-[var(--color-primary)]/70">{row.mined}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Mobile (<sm): Side-by-Side Attribute Cards — Zero Cutoff, Zero Sideways Scroll */}
        <div className="space-y-3 sm:hidden">
          {COMPARISON_ROWS.map((row) => (
            <div
              key={row.feature}
              className="overflow-hidden rounded-xl border border-[var(--color-hairline)] bg-[var(--color-secondary)]"
            >
              <div className="border-b border-[var(--color-hairline)] px-3.5 py-2.5">
                <p className="font-sans text-[12px] font-semibold leading-snug text-[var(--color-primary)]">
                  {row.feature}
                </p>
              </div>
              <div className="grid grid-cols-2 divide-x divide-[var(--color-hairline)]">
                <div
                  style={{
                    backgroundColor: 'color-mix(in srgb, var(--color-primary) 5%, var(--color-secondary))',
                  }}
                  className="border-t-2 border-t-[var(--color-primary)] p-3"
                >
                  <p className="mb-1.5 font-sans text-[10px] font-semibold uppercase tracking-[0.08em] text-[var(--color-primary)]">
                    Calliro Lab-Grown
                  </p>
                  <p className="flex items-start gap-1.5 font-sans text-[11.5px] leading-snug text-[var(--color-primary)]">
                    <Check className="mt-0.5 h-3 w-3 shrink-0 text-[var(--color-primary)]" />
                    <span>{row.lab}</span>
                  </p>
                </div>
                <div className="p-3">
                  <p className="mb-1.5 font-sans text-[10px] font-medium uppercase tracking-[0.08em] text-[var(--color-primary)]/60">
                    Mined Diamond
                  </p>
                  <p className="font-sans text-[11.5px] leading-snug text-[var(--color-primary)]/70">
                    {row.mined}
                  </p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>
      </ScrollReveal>

      {/* 8. Customer Reviews Section */}
      <section id="reviews" className="rounded-xl border border-[var(--color-hairline)] bg-[var(--color-secondary)] p-6 sm:p-8">
        {reviews.length === 0 ? (
          <div
            style={{
              backgroundColor: 'color-mix(in srgb, var(--color-primary) 4%, var(--color-secondary))',
            }}
            className="rounded-2xl border border-[var(--color-hairline)] px-6 py-10 text-center"
          >
            <h2 className="font-display text-2xl font-normal text-[var(--color-primary)] sm:text-3xl">
              Customer Reviews
            </h2>
            <div className="mt-4 flex items-center justify-center gap-1" aria-hidden="true">
              {Array.from({ length: 5 }).map((_, i) => (
                <Star key={i} className="h-5 w-5 text-[var(--color-primary)]/30" />
              ))}
            </div>
            <p className="mt-3 font-sans text-sm text-[var(--color-primary)]/70">
              Be the first to review this piece
            </p>
            <div className="mt-5 flex justify-center">
              <Button variant="outline" size="sm" onClick={() => setReviewModalOpen(true)}>
                Write a Review
              </Button>
            </div>
          </div>
        ) : (
          <>
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--color-hairline)] pb-5">
              <div>
                <h2 className="font-display text-2xl font-normal text-[var(--color-primary)] sm:text-3xl">
                  Customer Reviews
                </h2>
                <p className="mt-1 flex items-center gap-1.5 font-sans text-xs text-[var(--color-primary)]/70">
                  <Star className="h-3.5 w-3.5 fill-[var(--color-primary)] text-[var(--color-primary)]" />
                  <span className="tabular-nums font-semibold text-[var(--color-primary)]">
                    {averageRating.toFixed(1)}
                  </span>
                  <span>based on {reviewCount} verified {reviewCount === 1 ? 'review' : 'reviews'}</span>
                </p>
              </div>
              <Button variant="outline" size="sm" onClick={() => setReviewModalOpen(true)}>
                Write a Review
              </Button>
            </div>

            <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2">
              {reviews.map((rev) => (
                <article
                  key={rev.id}
                  style={{
                    backgroundColor: 'color-mix(in srgb, var(--color-primary) 3%, var(--color-secondary))',
                  }}
                  className="rounded-lg border border-[var(--color-hairline)] p-5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-0.5">
                      {Array.from({ length: 5 }).map((_, i) => (
                        <Star
                          key={i}
                          className={`h-3.5 w-3.5 ${
                            i < rev.rating ? 'fill-[var(--color-primary)] text-[var(--color-primary)]' : 'text-[var(--color-primary)]/25'
                          }`}
                        />
                      ))}
                    </div>
                    <span className="font-sans text-[11px] text-[var(--color-primary)]/65">{rev.customerName}</span>
                  </div>
                  {rev.title && (
                    <h3 className="mt-2 font-sans text-xs font-semibold text-[var(--color-primary)]">
                      {rev.title}
                    </h3>
                  )}
                  <p className="mt-1 font-sans text-xs leading-relaxed text-[var(--color-primary)]/75">{rev.body}</p>
                  {rev.adminReply && (
                    <p className="mt-3 border-l-2 border-[var(--color-primary)] pl-3 font-sans text-[11px] text-[var(--color-primary)]">
                      Calliro Team: {rev.adminReply}
                    </p>
                  )}
                </article>
              ))}
            </div>
          </>
        )}
      </section>

      {/* 9. From the Same Collection / Similar Pieces (Unified ProductCard) */}
      {product.relatedProducts.length > 0 && (
        <section className="border-t border-[#DBE2E6] pt-12">
          <h2 className="mb-7 font-display text-3xl font-normal text-[#002235]">
            From the Same Collection
          </h2>
          <div className="grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-3 lg:grid-cols-4 lg:gap-x-6 lg:gap-y-12">
            {product.relatedProducts.map((rp) => {
              const cardItem: ProductListItem = {
                id: rp.id,
                name: rp.name,
                slug: rp.slug,
                shortDescription: null,
                category: rp.category,
                collection: null,
                occasion: rp.occasion,
                gender: null,
                isReadyToShip: rp.isReadyToShip,
                isFeatured: false,
                isDemo: rp.isDemo,
                status: 'active',
                certifications: { hasIgiCert: false, hasSglCert: false, bisHallmarkCode: null },
                primaryImage: rp.primaryImage,
                defaultVariant: rp.defaultVariant
                  ? {
                      id: rp.defaultVariant.id ?? 0,
                      sku: rp.defaultVariant.sku ?? '',
                      metalType: rp.defaultVariant.metalType ?? '',
                      metalPurity: rp.defaultVariant.metalPurity,
                      diamondCarat: rp.defaultVariant.diamondCarat,
                      diamondShape: rp.defaultVariant.diamondShape,
                      stockQty: rp.defaultVariant.stockQty ?? 0,
                    }
                  : null,
                availablePurities: rp.defaultVariant ? [rp.defaultVariant.metalPurity] : [],
                availableShapes: rp.defaultVariant?.diamondShape ? [rp.defaultVariant.diamondShape] : [],
                caratRange: null,
                priceBreakup: rp.priceBreakup,
                displayPricePaise: rp.priceBreakup?.finalTotalPaise ?? null,
              };
              return <ProductCard key={rp.id} product={cardItem} />;
            })}
          </div>
        </section>
      )}

      {/* 10. Product FAQs Accordion (single CMS-controlled instance on Soft Tinted Band) */}
      {showFaqSection && (
        <section
          data-section-id={faqSection?.id || 'pdp-faq'}
          data-section-type={faqSection?.type || 'faq_accordion'}
          data-section-label={faqSection?.label || 'FAQ Accordion'}
          style={{
            backgroundColor: 'color-mix(in srgb, var(--color-primary) 4%, var(--color-secondary))',
          }}
          className="rounded-2xl border border-[var(--color-hairline)] px-5 py-12 sm:px-8 sm:py-16"
        >
          <h2 className="mb-5 font-display text-2xl font-normal text-[var(--color-primary)] sm:text-3xl">
            {faqSection?.heading || 'Frequently Asked Questions'}
          </h2>
          <div className="divide-y divide-[var(--color-hairline)] border-y border-[var(--color-hairline)]">
            {displayFaqs.map((faq) => {
              const isOpen = openFaqId === faq.id;
              return (
                <div key={faq.id}>
                  <button
                    type="button"
                    onClick={() => setOpenFaqId(isOpen ? null : faq.id)}
                    aria-expanded={isOpen}
                    className="flex w-full cursor-pointer items-center justify-between gap-4 py-4 text-left"
                  >
                    <span className="font-sans text-sm font-medium text-[var(--color-primary)]">
                      {faq.question}
                    </span>
                    <ChevronDown
                      className={`h-4 w-4 shrink-0 text-[var(--color-primary)]/60 transition-transform duration-200 ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                  <AccordionBody open={isOpen}>
                    <p className="pb-4 font-sans text-xs leading-relaxed text-[var(--color-primary)]/75">
                      {faq.answer}
                    </p>
                  </AccordionBody>
                </div>
              );
            })}
          </div>
        </section>
      )}

      <RecentlyViewed currentSlug={product.slug} />

      {/* 11. Sticky Bottom Buy Bar (Desktop & Mobile) */}
      {showStickyBar && isCalculated && (
        <div
          className="fixed bottom-0 left-0 right-0 z-40 border-t border-[#DBE2E6] bg-white/96 px-4 py-2.5 shadow-sm backdrop-blur-sm"
          style={{ paddingBottom: 'max(0.625rem, env(safe-area-inset-bottom))' }}
        >
          <div className="mx-auto flex max-w-[1280px] items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-3">
              {product.images[0]?.url && (
                <img
                  src={product.images[0].url}
                  alt={displayTitle}
                  className="hidden h-11 w-11 shrink-0 rounded-[4px] bg-[#FFFFFF] object-cover sm:block"
                />
              )}
              <div className="min-w-0">
                <p className="truncate font-sans text-xs font-medium text-[#002235]">
                  {displayTitle}
                </p>
                <p className="truncate font-sans text-[11px] text-[#527283]">
                  {selectedVariant
                    ? `${selectedVariant.metalPurity} ${formatMetalType(selectedVariant.metalType)}${
                        selectedVariant.ringSize ? ` · Size ${selectedVariant.ringSize}` : ''
                      }`
                    : ''}
                </p>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-2 sm:gap-3">
              <span className="tabular-nums font-sans text-sm font-semibold text-[#002235] sm:text-base">
                {formatInrFromPaise(priceBreakup!.finalTotalPaise)}
              </span>
              <Button
                variant="outline"
                size="sm"
                className="hidden sm:inline-flex"
                disabled={(!selectedVariant && !isInBag) || adding || buyingNow || (isOutOfStock && !isInBag)}
                onClick={handleAddToBag}
              >
                {isInBag ? 'Go To Bag' : addToBagLabel}
              </Button>
              {showBuyNow && (
              <Button
                variant="primary"
                size="sm"
                disabled={!selectedVariant || adding || buyingNow || isOutOfStock}
                onClick={handleBuyNow}
              >
                {isOutOfStock ? 'Sold Out' : buyingNow ? 'Starting…' : buyNowLabel}
              </Button>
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
