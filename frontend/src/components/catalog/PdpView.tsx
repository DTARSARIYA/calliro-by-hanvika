import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Link from '@/compat/link';
import {
  Calendar,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Gem,
  Heart,
  IndianRupee,
  Maximize2,
  Ruler,
  Share2,
  ShieldCheck,
  ShoppingBag,
  Truck,
  X,
} from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button, buttonClasses } from '@/components/ui/Button';
import { SmoothImage } from '@/components/ui/SmoothImage';
import { ProductCard } from '@/components/catalog/ProductCard';
import { RecentlyViewed, recordRecentlyViewed } from '@/components/catalog/RecentlyViewed';
import { apiFetch } from '@/lib/api';
import { formatBpsAsPercent, formatInrFromPaise, formatMetalType } from '@/lib/format';
import { useAuth } from '@/context/AuthContext';
import { useCart } from '@/context/CartContext';
import type { PincodeResult, ProductDetail, ProductListItem } from '@/types';

const METAL_SWATCH: Record<string, string> = {
  yellow_gold: '#DFC37E',
  white_gold: '#E5E7EB',
  rose_gold: '#DFB1A4',
  platinum: '#D1D5DB',
};

const INDIAN_RING_SIZES = [
  { size: '8', dia: '15.3 mm', circ: '48.0 mm' },
  { size: '10', dia: '15.9 mm', circ: '50.0 mm' },
  { size: '12', dia: '16.5 mm', circ: '51.9 mm' },
  { size: '14', dia: '17.2 mm', circ: '54.0 mm' },
  { size: '16', dia: '17.8 mm', circ: '55.9 mm' },
  { size: '18', dia: '18.5 mm', circ: '58.1 mm' },
  { size: '20', dia: '19.1 mm', circ: '60.0 mm' },
];

export function PdpView({ product }: { product: ProductDetail }) {
  const navigate = useNavigate();
  const { token } = useAuth();
  const { addItem } = useCart();
  const [buyingNow, setBuyingNow] = useState(false);

  const defaultVariant = product.variants.find((v) => v.isDefault) || product.variants[0];
  const [selectedVariantId, setSelectedVariantId] = useState<number>(defaultVariant?.id ?? 0);
  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [sizeGuideOpen, setSizeGuideOpen] = useState(false);
  const [breakupOpen, setBreakupOpen] = useState(true);
  const [openAccordion, setOpenAccordion] = useState<string | null>('story');

  const [wishlisted, setWishlisted] = useState(false);
  const [copied, setCopied] = useState(false);
  const [adding, setAdding] = useState(false);
  const [addedFeedback, setAddedFeedback] = useState(false);
  const [actionNotice, setActionNotice] = useState<string | null>(null);

  const [pincode, setPincode] = useState('');
  const [pincodeResult, setPincodeResult] = useState<PincodeResult | null>(null);
  const [pincodeLoading, setPincodeLoading] = useState(false);
  const [pincodeError, setPincodeError] = useState<string | null>(null);

  const [showMobileBar, setShowMobileBar] = useState(false);
  const mainCtaRef = useRef<HTMLDivElement>(null);
  const breakupRef = useRef<HTMLElement>(null);
  const mobileCarouselRef = useRef<HTMLDivElement>(null);

  const selectedVariant =
    product.variants.find((v) => v.id === selectedVariantId) || defaultVariant;
  const priceBreakup = selectedVariant?.priceBreakup;
  const isCalculated = priceBreakup?.status === 'calculated';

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

  const ringSizes = useMemo(
    () => [...new Set(product.variants.map((v) => v.ringSize).filter(Boolean))] as string[],
    [product.variants]
  );

  const activeImage = product.images[activeImageIdx] || null;
  const isOutOfStock = Boolean(
    selectedVariant && !selectedVariant.isReadyToShip && selectedVariant.stockQty === 0 && !product.isDemo
  );

  // Record recently viewed
  useEffect(() => {
    if (product.isDemo) return;
    recordRecentlyViewed({
      slug: product.slug,
      name: product.name,
      categorySlug: product.category.slug,
      categoryName: product.category.name,
      imageUrl: product.images[0]?.url || null,
    });
  }, [product.slug, product.name, product.category.slug, product.category.name, product.images, product.isDemo]);

  // Reset image index when product changes
  useEffect(() => {
    setActiveImageIdx(0);
    setSelectedVariantId(defaultVariant?.id ?? 0);
  }, [product.id, defaultVariant?.id]);

  // Observe main Add to Bag button for sticky mobile bottom bar
  useEffect(() => {
    const el = mainCtaRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      (entries) => {
        setShowMobileBar(!entries[0]?.isIntersecting);
      },
      { threshold: 0.1 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // Keyboard navigation for Lightbox & Size Guide modals
  useEffect(() => {
    if (!lightboxOpen && !sizeGuideOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setLightboxOpen(false);
        setSizeGuideOpen(false);
      } else if (lightboxOpen && product.images.length > 1) {
        if (e.key === 'ArrowRight') {
          setActiveImageIdx((i) => (i + 1) % product.images.length);
        } else if (e.key === 'ArrowLeft') {
          setActiveImageIdx((i) => (i - 1 + product.images.length) % product.images.length);
        }
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [lightboxOpen, sizeGuideOpen, product.images.length]);

  async function handleAddToBag() {
    if (!selectedVariant || adding) return;
    setAdding(true);
    setActionNotice(null);
    try {
      await addItem(product.id, selectedVariant.id, 1);
      setAddedFeedback(true);
      setActionNotice(
        product.isDemo
          ? 'Added demo item to bag for QA testing.'
          : 'Added to your shopping bag.'
      );
      window.setTimeout(() => setAddedFeedback(false), 1800);
    } catch (err) {
      setActionNotice(err instanceof Error ? err.message : 'Unable to add item to bag.');
    } finally {
      setAdding(false);
    }
  }

  async function handleWishlist() {
    setActionNotice(null);
    if (!token) {
      setActionNotice('Please sign in to save pieces to your wishlist.');
      return;
    }
    try {
      await apiFetch('/account/wishlist', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          productId: product.id,
          variantId: selectedVariant?.id ?? null,
        }),
      });
      setWishlisted(true);
      setActionNotice('Saved to your wishlist.');
    } catch (err) {
      setActionNotice(err instanceof Error ? err.message : 'Unable to save to wishlist.');
    }
  }

  async function handleShare() {
    const url = window.location.href;
    if (navigator.share) {
      try {
        await navigator.share({ title: product.name, url });
        return;
      } catch {
        // Fallback to clipboard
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
      (v) => v.metalType === metalType && v.metalPurity === metalPurity && v.ringSize === selectedVariant?.ringSize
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

  const keySpecsLine = [
    selectedVariant ? `${selectedVariant.metalPurity} ${formatMetalType(selectedVariant.metalType)}` : null,
    'Lab-Grown Diamond',
    hasAnyVerifiedCert ? 'Verified Certificate' : null,
  ]
    .filter(Boolean)
    .join(' • ');

  const specRows: { label: string; value: string }[] = [
    selectedVariant ? { label: 'Metal & Purity', value: `${selectedVariant.metalPurity} ${formatMetalType(selectedVariant.metalType)}` } : null,
    selectedVariant?.metalWeightGrams ? { label: 'Metal Weight', value: `${selectedVariant.metalWeightGrams} g` } : null,
    selectedVariant?.diamondShape ? { label: 'Diamond Shape', value: selectedVariant.diamondShape } : null,
    selectedVariant?.diamondCarat ? { label: 'Diamond Carat', value: `${selectedVariant.diamondCarat} ct` } : null,
    selectedVariant?.diamondColor ? { label: 'Diamond Color', value: selectedVariant.diamondColor } : null,
    selectedVariant?.diamondClarity ? { label: 'Diamond Clarity', value: selectedVariant.diamondClarity } : null,
    selectedVariant?.diamondCut ? { label: 'Diamond Cut', value: selectedVariant.diamondCut } : null,
    selectedVariant?.ringSize ? { label: 'Ring Size', value: `Indian Size ${selectedVariant.ringSize}` } : null,
    product.occasion ? { label: 'Occasion', value: product.occasion } : null,
    selectedVariant
      ? {
          label: 'Availability',
          value: selectedVariant.isReadyToShip
            ? `Ready to Ship${selectedVariant.stockQty > 0 ? ` (${selectedVariant.stockQty} in stock)` : ''}`
            : 'Made to Order / Specialist Confirmation',
        }
      : null,
  ].filter((r): r is { label: string; value: string } => r !== null);

  return (
    <div className="space-y-14 pb-20 sm:space-y-20 md:pb-8">
      {/* SECTION 1: Minimal Breadcrumb */}
      <nav
        aria-label="Breadcrumb"
        className="no-scrollbar flex items-center gap-2 overflow-x-auto whitespace-nowrap font-sans text-[11px] uppercase tracking-[0.08em] text-stone"
      >
        <Link href="/" className="hover:text-heritage hover:underline underline-offset-4">
          Home
        </Link>
        <span aria-hidden="true">/</span>
        <Link href={`/jewelry/${product.category.slug}`} className="hover:text-heritage hover:underline underline-offset-4">
          {product.category.name}
        </Link>
        <span aria-hidden="true">/</span>
        <span className="truncate text-ink">{product.name}</span>
      </nav>

      {/* SECTION 2: Above-the-Fold Split Hero (Desktop ~58% Left / ~42% Right) */}
      <section className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:gap-12">
        {/* LEFT COLUMN: Media Gallery */}
        <div className="lg:col-span-7">
          {product.images.length > 0 ? (
            <>
              {/* Desktop: Vertical Thumbnail Rail + Primary Stage */}
              <div className="hidden gap-4 md:flex">
                {product.images.length > 1 && (
                  <div className="no-scrollbar flex max-h-[640px] w-20 shrink-0 flex-col gap-3 overflow-y-auto">
                    {product.images.map((img, idx) => {
                      const active = idx === activeImageIdx;
                      return (
                        <button
                          key={img.id ?? idx}
                          type="button"
                          onClick={() => setActiveImageIdx(idx)}
                          aria-label={`View image ${idx + 1}`}
                          aria-pressed={active}
                          className={`aspect-[4/5] w-full shrink-0 cursor-pointer overflow-hidden rounded-[4px] border bg-[#F7F5F2] transition-colors ${
                            active ? 'border-heritage' : 'border-[#E7E2DA] hover:border-stone'
                          }`}
                        >
                          <img
                            src={img.url}
                            alt={img.altText || `${product.name} thumbnail ${idx + 1}`}
                            className="h-full w-full object-cover object-center"
                          />
                        </button>
                      );
                    })}
                  </div>
                )}

                <div className="group relative aspect-[4/5] max-h-[640px] flex-1 overflow-hidden rounded-[6px] bg-[#F7F5F2]">
                  <button
                    type="button"
                    onClick={() => setLightboxOpen(true)}
                    aria-label="Open fullscreen image viewer"
                    className="h-full w-full cursor-zoom-in focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-heritage"
                  >
                    <SmoothImage
                      key={activeImage?.url}
                      src={activeImage?.url || ''}
                      alt={activeImage?.altText || product.name}
                      priority
                      className="h-full w-full object-cover object-center transition-transform duration-700 ease-out sm:group-hover:scale-[1.04]"
                    />
                  </button>

                  {(hasAnyVerifiedCert || product.isReadyToShip || product.isDemo) && (
                    <div className="pointer-events-none absolute left-4 top-4 flex flex-wrap gap-2">
                      {product.isDemo && <Badge tone="amber">Demo Record</Badge>}
                      {hasAnyVerifiedCert && <Badge tone="sage">Verified Certificate</Badge>}
                      {product.isReadyToShip && <Badge tone="neutral">Ready to Ship</Badge>}
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={() => setLightboxOpen(true)}
                    aria-label="Zoom image"
                    className="absolute bottom-4 right-4 flex cursor-pointer items-center gap-1.5 rounded-full bg-white/92 px-3.5 py-1.5 font-sans text-[11px] font-medium text-ink transition-colors hover:bg-white"
                  >
                    <Maximize2 className="h-3.5 w-3.5" /> Zoom
                  </button>
                </div>
              </div>

              {/* Mobile: Edge-to-Edge Swipeable Snap Carousel */}
              <div className="relative md:hidden">
                <div
                  ref={mobileCarouselRef}
                  onScroll={(e) => {
                    const el = e.currentTarget;
                    const idx = Math.round(el.scrollLeft / el.clientWidth);
                    if (idx !== activeImageIdx && idx >= 0 && idx < product.images.length) {
                      setActiveImageIdx(idx);
                    }
                  }}
                  className="no-scrollbar flex snap-x snap-mandatory overflow-x-auto rounded-[6px] bg-[#F7F5F2]"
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
                      className="aspect-[4/5] w-full shrink-0 snap-center overflow-hidden"
                    >
                      <SmoothImage
                        src={img.url}
                        alt={img.altText || `${product.name} view ${idx + 1}`}
                        priority={idx === 0}
                        className="h-full w-full object-cover object-center"
                      />
                    </button>
                  ))}
                </div>

                <span className="absolute bottom-3 right-3 rounded-full bg-ink/65 px-2.5 py-0.5 font-sans text-[11px] text-white">
                  {activeImageIdx + 1} / {product.images.length}
                </span>
              </div>
            </>
          ) : (
            <div className="flex aspect-[4/5] items-center justify-center rounded-[6px] bg-[#F7F5F2] px-6 text-center text-sm text-stone">
              Product photography is not available yet.
            </div>
          )}
        </div>

        {/* RIGHT COLUMN: Sticky Luxury Buy Box */}
        <div className="lg:col-span-5">
          <div className="space-y-6 lg:sticky lg:top-[152px]">
            {/* Top Row: Category Label + Wishlist & Share */}
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="font-sans text-[11px] font-medium uppercase tracking-[0.12em] text-champagne-dark">
                  {product.category.name}
                  {product.occasion ? ` • ${product.occasion}` : ''}
                </p>
                <h1 className="mt-1.5 font-display text-[32px] font-normal leading-[1.12] text-ink sm:text-[38px]">
                  {product.name}
                </h1>
                {selectedVariant && (
                  <p className="mt-1.5 font-sans text-xs text-stone">SKU: {selectedVariant.sku}</p>
                )}
              </div>

              <div className="flex shrink-0 items-center gap-2">
                <button
                  type="button"
                  onClick={handleWishlist}
                  aria-label="Save to wishlist"
                  aria-pressed={wishlisted}
                  className={`flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border transition-colors ${
                    wishlisted
                      ? 'border-heritage bg-heritage text-ivory'
                      : 'border-[#E7E2DA] bg-white text-ink hover:border-heritage hover:text-heritage'
                  }`}
                >
                  <Heart className={`h-4 w-4 stroke-[1.5] ${wishlisted ? 'fill-current' : ''}`} />
                </button>
                <button
                  type="button"
                  onClick={handleShare}
                  aria-label="Share product"
                  className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-[#E7E2DA] bg-white text-ink transition-colors hover:border-heritage hover:text-heritage"
                >
                  {copied ? <Check className="h-4 w-4 text-sage" /> : <Share2 className="h-4 w-4 stroke-[1.5]" />}
                </button>
              </div>
            </div>

            {copied && <p className="text-[11px] font-medium text-sage">Product link copied to clipboard.</p>}

            {/* Key Real Spec Line */}
            {keySpecsLine && (
              <p className="font-sans text-xs text-stone">{keySpecsLine}</p>
            )}

            {/* Price Block */}
            <div className="border-y border-[#E7E2DA] py-5">
              {isCalculated ? (
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <div>
                    <p className="tabular-nums font-sans text-[28px] font-semibold leading-none text-ink">
                      {formatInrFromPaise(priceBreakup!.finalTotalPaise)}
                    </p>
                    <p className="mt-1.5 font-sans text-[11px] text-stone">Inclusive of applicable GST (INR ₹)</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setBreakupOpen(true);
                      breakupRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
                    }}
                    className="cursor-pointer border-b border-heritage/60 pb-0.5 font-sans text-[11px] font-medium text-heritage hover:border-ink hover:text-ink"
                  >
                    View Price Breakup
                  </button>
                </div>
              ) : (
                <div>
                  <p className="font-sans text-xl font-medium text-ink">
                    Price on Request
                  </p>
                  <p className="mt-1 font-sans text-xs leading-relaxed text-stone">
                    {priceBreakup?.message ||
                      'Contact our specialists for pricing or set a valid INR price in the Admin Panel.'}
                  </p>
                </div>
              )}
            </div>

            {/* Metal & Purity Swatches */}
            {uniqueMetalPurities.length > 0 && (
              <div>
                <p className="mb-2.5 font-sans text-[11px] font-medium uppercase tracking-[0.1em] text-stone">
                  Metal:{' '}
                  <span className="font-semibold normal-case tracking-normal text-ink">
                    {selectedVariant
                      ? `${selectedVariant.metalPurity} ${formatMetalType(selectedVariant.metalType)}`
                      : ''}
                  </span>
                </p>
                <div className="flex flex-wrap gap-2.5">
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
                        className={`flex cursor-pointer items-center gap-2 rounded-full border px-3.5 py-1.5 font-sans text-xs transition-colors ${
                          active
                            ? 'border-heritage bg-[#F6F1E5] font-medium text-heritage'
                            : 'border-[#E7E2DA] bg-white text-ink hover:border-heritage/60'
                        }`}
                      >
                        <span
                          className="h-3.5 w-3.5 rounded-full border border-ink/15"
                          style={{ backgroundColor: METAL_SWATCH[v.metalType] || '#DFC37E' }}
                          aria-hidden="true"
                        />
                        {v.metalPurity} {formatMetalType(v.metalType).replace(' Gold', '')}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Ring Size Selector + Size Guide Modal Trigger */}
            {ringSizes.length > 0 && (
              <div>
                <div className="mb-2.5 flex items-center justify-between">
                  <p className="font-sans text-[11px] font-medium uppercase tracking-[0.1em] text-stone">
                    Ring Size:{' '}
                    <span className="font-semibold normal-case tracking-normal text-ink">
                      {selectedVariant?.ringSize || ringSizes[0]}
                    </span>
                  </p>
                  <button
                    type="button"
                    onClick={() => setSizeGuideOpen(true)}
                    className="inline-flex cursor-pointer items-center gap-1 font-sans text-[11px] font-medium text-heritage hover:underline underline-offset-4"
                  >
                    <Ruler className="h-3.5 w-3.5" /> Size Guide
                  </button>
                </div>
                <div className="flex flex-wrap gap-2">
                  {ringSizes.map((size) => {
                    const active = selectedVariant?.ringSize === size;
                    return (
                      <button
                        key={size}
                        type="button"
                        onClick={() => selectRingSize(size)}
                        aria-pressed={active}
                        className={`h-9 min-w-10 cursor-pointer rounded-[4px] border px-3 font-sans text-xs font-medium transition-colors ${
                          active
                            ? 'border-heritage bg-heritage text-ivory'
                            : 'border-[#E7E2DA] bg-white text-ink hover:border-heritage'
                        }`}
                      >
                        {size}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Availability Line */}
            {selectedVariant && (
              <p className="font-sans text-xs text-stone">
                {selectedVariant.isReadyToShip
                  ? 'In stock and ready for dispatch once order pricing is confirmed.'
                  : 'Crafted to order — reach out for current lead time.'}
              </p>
            )}

            {/* Primary CTA Stack */}
            <div ref={mainCtaRef} className="space-y-3">
              {!isCalculated ? (
                <Link
                  href={`/appointments?product=${encodeURIComponent(product.name)}`}
                  className={buttonClasses('primary', 'lg', 'w-full')}
                >
                  Request Quote / Book Viewing
                </Link>
              ) : (
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  <Button
                    variant="outline"
                    size="lg"
                    className="w-full"
                    disabled={!selectedVariant || adding || buyingNow || isOutOfStock}
                    onClick={handleAddToBag}
                  >
                    <ShoppingBag className="h-4 w-4" />
                    {isOutOfStock
                      ? 'Out of Stock'
                      : adding
                        ? 'Adding…'
                        : addedFeedback
                          ? 'Added to Bag'
                          : 'Add to Bag'}
                  </Button>

                  <Button
                    variant="primary"
                    size="lg"
                    className="w-full"
                    disabled={!selectedVariant || adding || buyingNow || isOutOfStock}
                    onClick={async () => {
                      if (!selectedVariant || isOutOfStock) return;
                      setBuyingNow(true);
                      setActionNotice(null);
                      try {
                        await addItem(product.id, selectedVariant.id, 1);
                        navigate('/checkout');
                      } catch (err) {
                        setActionNotice(
                          err instanceof Error ? err.message : 'Unable to start checkout.'
                        );
                      } finally {
                        setBuyingNow(false);
                      }
                    }}
                  >
                    {isOutOfStock ? 'Out of Stock' : buyingNow ? 'Starting…' : 'Buy Now'}
                  </Button>
                </div>
              )}

              {isCalculated && (
                <Link
                  href={`/appointments?product=${encodeURIComponent(product.name)}`}
                  className={buttonClasses('outline', 'lg', 'w-full')}
                >
                  Book a Private Video Viewing
                </Link>
              )}

              <div className="text-center">
                <Link
                  href="/custom-ring-builder"
                  className="font-sans text-[11px] font-medium text-stone underline-offset-4 hover:text-heritage hover:underline"
                >
                  Customize this design in Custom Studio
                </Link>
              </div>
            </div>

            {actionNotice && (
              <p role="status" className="rounded-[4px] border border-[#E7E2DA] bg-[#FAF8F5] px-4 py-2.5 text-xs text-ink">
                {actionNotice}
              </p>
            )}

            {/* Pincode Delivery Check */}
            <div className="border-t border-[#E7E2DA] pt-5">
              <p className="mb-2 flex items-center gap-2 font-sans text-[11px] font-medium uppercase tracking-[0.1em] text-ink">
                <Truck className="h-4 w-4 stroke-[1.5] text-champagne-dark" />
                Check Delivery Pincode (India)
              </p>
              <form onSubmit={handleCheckPincode} className="flex gap-2">
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  value={pincode}
                  onChange={(e) => setPincode(e.target.value.replace(/\D/g, ''))}
                  placeholder="Enter 6-digit pincode"
                  className="flex-1 rounded-full border border-[#E7E2DA] bg-[#FAF8F5] px-4 py-2 text-xs text-ink focus:border-heritage focus:outline-none"
                />
                <Button type="submit" variant="outline" size="sm" disabled={pincodeLoading}>
                  {pincodeLoading ? 'Checking…' : 'Check'}
                </Button>
              </form>
              {pincodeError && <p className="mt-2 text-xs text-crimson">{pincodeError}</p>}
              {pincodeResult && <p className="mt-2 text-xs text-stone">{pincodeResult.message}</p>}
            </div>

            {/* Compact 2x2 Calliro Trust Grid */}
            <div className="grid grid-cols-2 gap-3 rounded-[6px] bg-[#FAF8F5] p-4 text-[11px] text-ink">
              <div className="flex items-center gap-2">
                <Gem className="h-4 w-4 shrink-0 stroke-[1.4] text-heritage" />
                <span>Lab-Grown Diamond</span>
              </div>
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 shrink-0 stroke-[1.4] text-heritage" />
                <span>Verified Certificates</span>
              </div>
              <div className="flex items-center gap-2">
                <IndianRupee className="h-4 w-4 shrink-0 stroke-[1.4] text-heritage" />
                <span>Clear INR Breakup</span>
              </div>
              <div className="flex items-center gap-2">
                <Calendar className="h-4 w-4 shrink-0 stroke-[1.4] text-heritage" />
                <span>Private Video Calls</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 3: Clear INR Price Breakup Card */}
      <section ref={breakupRef} className="rounded-[6px] border border-[#E7E2DA] bg-white p-6 sm:p-8">
        <div className="flex items-center justify-between gap-4">
          <h2 className="font-display text-2xl font-normal text-ink sm:text-3xl">
            Clear INR Price Breakup
          </h2>
          <button
            type="button"
            onClick={() => setBreakupOpen((v) => !v)}
            aria-expanded={breakupOpen}
            className="inline-flex cursor-pointer items-center gap-1 font-sans text-xs font-medium text-heritage"
          >
            {breakupOpen ? 'Hide' : 'Show'}
            <ChevronDown className={`h-4 w-4 transition-transform ${breakupOpen ? 'rotate-180' : ''}`} />
          </button>
        </div>

        {breakupOpen && (
          <div className="mt-5 border-t border-[#E7E2DA] pt-5">
            {isCalculated ? (
              <dl className="grid max-w-2xl grid-cols-1 gap-3 text-sm sm:grid-cols-2">
                <div className="flex justify-between border-b border-[#E7E2DA]/70 pb-2">
                  <dt className="text-stone">Metal Price</dt>
                  <dd className="tabular-nums font-medium text-ink">
                    {formatInrFromPaise(priceBreakup?.metalPricePaise)}
                  </dd>
                </div>
                <div className="flex justify-between border-b border-[#E7E2DA]/70 pb-2">
                  <dt className="text-stone">Lab-Grown Diamond Price</dt>
                  <dd className="tabular-nums font-medium text-ink">
                    {formatInrFromPaise(priceBreakup?.diamondPricePaise)}
                  </dd>
                </div>
                <div className="flex justify-between border-b border-[#E7E2DA]/70 pb-2">
                  <dt className="text-stone">Making Charges</dt>
                  <dd className="tabular-nums font-medium text-ink">
                    {formatInrFromPaise(priceBreakup?.makingChargePaise)}
                  </dd>
                </div>
                <div className="flex justify-between border-b border-[#E7E2DA]/70 pb-2">
                  <dt className="text-stone">
                    GST {priceBreakup?.gstRateBps ? `(${formatBpsAsPercent(priceBreakup.gstRateBps)})` : ''}
                  </dt>
                  <dd className="tabular-nums font-medium text-ink">
                    {formatInrFromPaise(priceBreakup?.gstPaise)}
                  </dd>
                </div>
                <div className="flex justify-between pt-2 text-base font-semibold sm:col-span-2">
                  <dt className="text-ink">Final Payable Total (INR)</dt>
                  <dd className="tabular-nums text-heritage">
                    {formatInrFromPaise(priceBreakup?.finalTotalPaise)}
                  </dd>
                </div>
              </dl>
            ) : (
              <p className="max-w-2xl text-xs leading-relaxed text-stone">
                Component pricing (Metal, Lab-Grown Diamonds, Making Charges, and GST) will appear here once approved rates are configured inside the Calliro Admin Panel. No estimated or invented amounts are shown.
              </p>
            )}
          </div>
        )}
      </section>

      {/* SECTION 4: Specifications & Certificate Verification */}
      <section className="rounded-[6px] bg-[#FAF8F5] px-6 py-10 sm:px-10 sm:py-12">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <h2 className="font-display text-2xl font-normal text-ink sm:text-3xl">
              Product Specifications
            </h2>
            <dl className="mt-5 divide-y divide-[#E7E2DA] border-y border-[#E7E2DA] text-xs sm:text-sm">
              {specRows.map((row) => (
                <div key={row.label} className="grid grid-cols-2 gap-4 py-3">
                  <dt className="text-stone">{row.label}</dt>
                  <dd className="font-medium text-ink">{row.value}</dd>
                </div>
              ))}
            </dl>
          </div>

          <div className="lg:col-span-5">
            <div className="flex h-full flex-col justify-between rounded-[6px] border border-[#E7E2DA] bg-white p-6">
              <div>
                <div className="flex items-center gap-2 text-heritage">
                  <ShieldCheck className="h-5 w-5 stroke-[1.5]" />
                  <h3 className="font-display text-2xl font-normal text-ink">
                    Certificate &amp; Authenticity
                  </h3>
                </div>
                {hasAnyVerifiedCert ? (
                  <ul className="mt-4 space-y-2 text-xs text-ink">
                    {product.certifications.hasIgiCert && <li>• Verified IGI Lab-Grown Diamond Certificate</li>}
                    {product.certifications.hasSglCert && <li>• Verified SGL Lab-Grown Diamond Certificate</li>}
                    {product.certifications.bisHallmarkCode && (
                      <li>• BIS Hallmark Code: <span className="font-medium">{product.certifications.bisHallmarkCode}</span></li>
                    )}
                  </ul>
                ) : (
                  <p className="mt-4 text-xs leading-relaxed text-stone">
                    Certificate and hallmark numbers are displayed strictly once verified laboratory records are attached to this product in the Admin Panel.
                  </p>
                )}
              </div>
              <Link
                href="/account/certificates"
                className="mt-6 inline-block w-fit border-b border-heritage/60 pb-0.5 font-sans text-xs font-medium text-heritage hover:border-ink hover:text-ink"
              >
                Open Certificate Vault
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 5: Collapsible Editorial Accordions */}
      <section className="mx-auto max-w-4xl divide-y divide-[#E7E2DA] border-y border-[#E7E2DA]">
        {[
          {
            id: 'story',
            title: 'Craftsmanship & Product Story',
            body:
              product.shortDescription ||
              'Thoughtfully proportioned for everyday comfort and lasting brilliance in contemporary Indian fine jewellery.',
          },
          {
            id: 'shipping',
            title: 'Shipping, Insured Delivery & Returns',
            body:
              'Enter your 6-digit Indian pincode above to check serviceability. Exact return windows, exchange formulas, and buyback policies are published in our Policies section once approved.',
          },
          {
            id: 'care',
            title: 'Jewellery Care & Warranty',
            body:
              'Store each piece individually inside a soft pouch, avoid direct contact with perfumes or harsh chemicals, and gently clean diamonds with lukewarm water and a soft brush.',
          },
        ].map((acc) => {
          const open = openAccordion === acc.id;
          return (
            <div key={acc.id}>
              <button
                type="button"
                aria-expanded={open}
                onClick={() => setOpenAccordion(open ? null : acc.id)}
                className="group flex w-full cursor-pointer items-center justify-between gap-4 py-5 text-left"
              >
                <span className="font-display text-xl font-normal text-ink transition-colors group-hover:text-heritage sm:text-2xl">
                  {acc.title}
                </span>
                <ChevronDown
                  className={`h-4 w-4 shrink-0 text-stone transition-transform duration-200 ${open ? 'rotate-180 text-heritage' : ''}`}
                />
              </button>
              {open && (
                <p className="anim-fade-down pb-5 font-sans text-sm leading-relaxed text-stone">
                  {acc.body}
                </p>
              )}
            </div>
          );
        })}
      </section>

      {/* SECTION 6: Related Products & Recently Viewed */}
      {product.relatedProducts.length > 0 && (
        <section className="border-t border-[#E7E2DA] pt-12">
          <h2 className="mb-7 font-display text-3xl font-normal text-ink">Pairs Beautifully With</h2>
          <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4 lg:gap-6">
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
                status: 'draft',
                certifications: { hasIgiCert: false, hasSglCert: false, bisHallmarkCode: null },
                primaryImage: rp.primaryImage,
                defaultVariant: rp.defaultVariant
                  ? {
                      id: 0,
                      sku: '',
                      metalType: '',
                      metalPurity: rp.defaultVariant.metalPurity,
                      diamondCarat: rp.defaultVariant.diamondCarat,
                      diamondShape: rp.defaultVariant.diamondShape,
                      stockQty: 0,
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

      <RecentlyViewed currentSlug={product.slug} />

      {/* Mobile Sticky Bottom Conversion Bar */}
      {showMobileBar && (
        <div
          className="fixed bottom-0 left-0 right-0 z-40 flex items-center justify-between gap-4 border-t border-[#E7E2DA] bg-white/95 px-4 py-3 backdrop-blur-sm md:hidden"
          style={{ paddingBottom: 'max(0.75rem, env(safe-area-inset-bottom))' }}
        >
          <div className="min-w-0">
            <p className="truncate font-sans text-xs text-stone">{product.name}</p>
            <p className="tabular-nums font-sans text-sm font-semibold text-ink">
              {isCalculated ? formatInrFromPaise(priceBreakup!.finalTotalPaise) : 'Price pending'}
            </p>
          </div>
          <Button
            variant="primary"
            size="sm"
            disabled={!selectedVariant || adding || isOutOfStock}
            onClick={handleAddToBag}
          >
            {isOutOfStock ? 'Sold Out' : adding ? 'Adding…' : 'Add to Bag'}
          </Button>
        </div>
      )}

      {/* Fullscreen Lightbox Modal */}
      {lightboxOpen && activeImage && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Product image viewer"
          className="anim-backdrop fixed inset-0 z-[100] flex items-center justify-center bg-ink/90 p-4"
          onClick={() => setLightboxOpen(false)}
        >
          <button
            type="button"
            onClick={() => setLightboxOpen(false)}
            aria-label="Close image viewer"
            className="absolute right-5 top-5 cursor-pointer p-2 text-ivory hover:text-white"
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
                className="absolute left-4 top-1/2 -translate-y-1/2 cursor-pointer p-2 text-ivory/90 hover:text-white"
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
                className="absolute right-4 top-1/2 -translate-y-1/2 cursor-pointer p-2 text-ivory/90 hover:text-white"
              >
                <ChevronRight className="h-7 w-7 stroke-[1.5]" />
              </button>
            </>
          )}

          <img
            src={activeImage.url}
            alt={activeImage.altText || product.name}
            onClick={(e) => e.stopPropagation()}
            className="anim-scale-in max-h-[88vh] max-w-[92vw] object-contain"
          />
        </div>
      )}

      {/* Ring Size Guide Modal */}
      {sizeGuideOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Indian Ring Size Guide"
          className="anim-backdrop fixed inset-0 z-[100] flex items-center justify-center bg-ink/55 p-4"
          onClick={() => setSizeGuideOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="anim-scale-in w-full max-w-md rounded-[6px] border border-[#E7E2DA] bg-white p-6"
          >
            <div className="mb-4 flex items-center justify-between">
              <h3 className="font-display text-2xl font-normal text-ink">Indian Ring Size Guide</h3>
              <button
                type="button"
                onClick={() => setSizeGuideOpen(false)}
                aria-label="Close size guide"
                className="cursor-pointer p-1 text-stone hover:text-ink"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <p className="mb-4 text-xs leading-relaxed text-stone">
              Measure the inner diameter of a comfortable ring that fits the intended finger.
            </p>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[#E7E2DA] bg-[#FAF8F5] text-stone">
                    <th className="px-3 py-2 font-medium">Indian Size</th>
                    <th className="px-3 py-2 font-medium">Diameter</th>
                    <th className="px-3 py-2 font-medium">Circumference</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E7E2DA]">
                  {INDIAN_RING_SIZES.map((row) => (
                    <tr key={row.size} className="hover:bg-[#FAF8F5]/70">
                      <td className="px-3 py-2 font-medium text-ink">{row.size}</td>
                      <td className="px-3 py-2 text-stone">{row.dia}</td>
                      <td className="px-3 py-2 text-stone">{row.circ}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
