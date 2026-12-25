import { useEffect, useMemo, useState } from 'react';
import Link from '@/compat/link';
import {
  Car,
  ChevronDown,
  Eye,
  Heart,
  Percent,
  ShieldCheck,
  SlidersHorizontal,
  Truck,
  Undo2,
  Video,
  X,
} from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { formatInrFromPaise } from '@/lib/format';
import type { ProductListItem } from '@/types';

interface PendantsCollectionViewProps {
  category?: string;
  categoryName?: string;
  initialQuery?: string;
  initialPurity?: string;
  initialShape?: string;
  initialMinPrice?: string;
  initialMaxPrice?: string;
  initialSort?: string;
}

interface CollectionItem {
  id: string;
  slug: string;
  title: string;
  badge: 'Trending' | 'Faster Delivery' | 'New Arrival';
  priceInr: number;
  mrpInr: number;
  offerText: string;
  image: string;
  materialType: string;
  shopFor: string;
  shape: string;
  purity: string;
  designType: string;
  finishing: string;
  carat: number;
  weightGrams: number;
  storePickup: boolean;
}

interface FilterGroup {
  id: string;
  label: string;
  options: string[];
}

const FILTER_GROUPS: FilterGroup[] = [
  {
    id: 'materialType',
    label: 'Material Type',
    options: [
      'Gold & Diamond',
      'Gold & Colour Diamond',
      'Gold, Diamond & Gemstone',
      'Platinum & Diamond',
    ],
  },
  {
    id: 'shopFor',
    label: 'Shop For',
    options: ['Women', 'Men', 'Kids', 'Unisex'],
  },
  {
    id: 'price',
    label: 'Price',
    options: ['Below ₹25,000', '₹25,000 - ₹50,000', '₹50,000 - ₹1,00,000', 'Above ₹1,00,000'],
  },
  {
    id: 'productCategory',
    label: 'Product Category',
    options: [
      'Solitaires',
      'Engagement Rings',
      'Cocktail Rings',
      'Earrings',
      'Necklaces',
      'Bracelets',
      'Pendants',
      'Mangalsutras',
      "Men's Bands",
      "Women's Bands",
    ],
  },
  {
    id: 'subCategory',
    label: 'Sub-Category',
    options: ['Solitaire Pendants', 'Everyday Pendants', 'Halo Pendants'],
  },
  {
    id: 'weight',
    label: 'Weight',
    options: ['Under 2g', '2g - 5g', 'Above 5g'],
  },
  {
    id: 'caratRange',
    label: 'Carat Range',
    options: ['Under 0.5 ct', '0.5 - 1.0 ct', 'Above 1.0 ct'],
  },
  {
    id: 'diamondShapes',
    label: 'Diamond Shapes',
    options: ['Round', 'Oval', 'Princess', 'Emerald', 'Pear', 'Cushion', 'Heart', 'Marquise'],
  },
  {
    id: 'gemstoneShapes',
    label: 'Gemstone Shapes',
    options: ['Round', 'Oval', 'Emerald'],
  },
  {
    id: 'metalPurity',
    label: 'Metal Purity',
    options: ['14K', '18K', '22K', '9KT'],
  },
  {
    id: 'designType',
    label: 'Design Type',
    options: ['Solitaire', 'Halo', 'Minimalist', 'Classic'],
  },
  {
    id: 'finishing',
    label: 'Finishing',
    options: ['High Polish', 'Matte', 'Two-Tone'],
  },
];

const SEO_DIRECTORY = [
  {
    title: 'Rings',
    links: [
      { label: 'Engagement Rings', href: '/jewelry/engagement-rings' },
      { label: 'Cocktail Rings', href: '/jewelry/cocktail-rings' },
      { label: "Men's Bands", href: '/jewelry/mens-bands' },
      { label: "Women's Bands", href: '/jewelry/womens-bands' },
    ],
  },
  {
    title: 'Solitaire',
    links: [
      { label: 'Solitaire Rings', href: '/jewelry/solitaires' },
      { label: 'Solitaire Pendants', href: '/jewelry/pendants' },
      { label: 'Solitaire Earrings', href: '/jewelry/earrings' },
      { label: 'Custom Ring Studio', href: '/custom-ring-builder' },
    ],
  },
  {
    title: 'Earrings',
    links: [
      { label: 'Studs', href: '/jewelry/earrings?q=Stud' },
      { label: 'Hoops', href: '/jewelry/earrings?q=Hoop' },
      { label: 'Sui Dhagas', href: '/jewelry/earrings?q=Sui+Dhaga' },
      { label: 'Danglers', href: '/jewelry/earrings?q=Dangler' },
    ],
  },
  {
    title: 'Necklaces & Bracelets',
    links: [
      { label: 'Tennis Necklaces', href: '/jewelry/necklaces?q=Tennis' },
      { label: 'Diamond Bracelets', href: '/jewelry/bracelets' },
      { label: 'Everyday Pendants', href: '/jewelry/pendants' },
    ],
  },
  {
    title: 'Mangalsutra',
    links: [
      { label: 'Modern Mangalsutras', href: '/jewelry/mangalsutras' },
      { label: 'Diamond Mangalsutras', href: '/jewelry/mangalsutras' },
    ],
  },
];

export function PendantsCollectionView({
  category = 'pendants',
  categoryName,
  initialQuery = '',
  initialPurity = '',
  initialShape = '',
  initialSort = 'featured',
}: PendantsCollectionViewProps) {
  const displayTitle = categoryName || category.replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
  const [liveProducts, setLiveProducts] = useState<ProductListItem[]>([]);
  const [selectedFilters, setSelectedFilters] = useState<Record<string, string[]>>(() => ({
    productCategory: displayTitle ? [displayTitle] : [],
    ...(initialPurity ? { metalPurity: [initialPurity.toUpperCase()] } : {}),
    ...(initialShape ? { diamondShapes: [initialShape] } : {}),
  }));
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({
    materialType: true,
    shopFor: false,
    price: false,
    productCategory: true,
    subCategory: false,
    weight: false,
    caratRange: false,
    diamondShapes: !!initialShape,
    gemstoneShapes: false,
    metalPurity: !!initialPurity,
    designType: false,
    finishing: false,
  });
  const [storePickupOnly, setStorePickupOnly] = useState(false);
  const [sortBy, setSortBy] = useState(initialSort || 'featured');
  const [wishlistIds, setWishlistIds] = useState<string[]>([]);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  useEffect(() => {
    setSelectedFilters((prev) => ({
      ...prev,
      productCategory: displayTitle ? [displayTitle] : [],
    }));
  }, [displayTitle]);

  useEffect(() => {
    const params = new URLSearchParams();
    if (category) params.set('category', category);
    if (initialQuery) params.set('q', initialQuery);
    params.set('limit', '24');
    apiFetch<ProductListItem[]>(`/products?${params.toString()}`)
      .then((res) => setLiveProducts(res.data || []))
      .catch(() => setLiveProducts([]));
  }, [category, initialQuery]);

  const allItems: CollectionItem[] = useMemo(() => {
    return liveProducts.map((p) => {
      const priceInr = p.displayPricePaise ? Math.round(p.displayPricePaise / 100) : 0;
      return {
        id: `live-${p.id}`,
        slug: p.slug,
        title: p.name,
        badge: p.isReadyToShip ? 'Faster Delivery' : 'New Arrival',
        priceInr,
        mrpInr: priceInr > 0 ? Math.round(priceInr * 1.28) : 0,
        offerText: '100% OFF On Making Charges',
        image: p.primaryImage?.url || '/images/calliro/solitaire-cat-pendants.jpg',
        materialType: 'Gold & Diamond',
        shopFor: p.gender === 'men' ? 'Men' : 'Women',
        shape: p.defaultVariant?.diamondShape || 'Round',
        purity: p.defaultVariant?.metalPurity || '18K',
        designType: 'Solitaire',
        finishing: 'High Polish',
        carat: p.defaultVariant?.diamondCarat || 0.5,
        weightGrams: 2.5,
        storePickup: p.isReadyToShip,
      };
    });
  }, [liveProducts]);

  const filteredItems = useMemo(() => {
    let list = [...allItems];
    if (storePickupOnly) {
      list = list.filter((i) => i.storePickup);
    }

    const mat = selectedFilters.materialType || [];
    if (mat.length > 0) list = list.filter((i) => mat.includes(i.materialType));

    const sf = selectedFilters.shopFor || [];
    if (sf.length > 0) list = list.filter((i) => sf.includes(i.shopFor));

    const shapes = selectedFilters.diamondShapes || [];
    if (shapes.length > 0) list = list.filter((i) => shapes.includes(i.shape));

    const purities = selectedFilters.metalPurity || [];
    if (purities.length > 0) list = list.filter((i) => purities.includes(i.purity));

    const designs = selectedFilters.designType || [];
    if (designs.length > 0) list = list.filter((i) => designs.includes(i.designType));

    const finishes = selectedFilters.finishing || [];
    if (finishes.length > 0) list = list.filter((i) => finishes.includes(i.finishing));

    const prices = selectedFilters.price || [];
    if (prices.length > 0) {
      list = list.filter((i) =>
        prices.some((range) => {
          if (range === 'Below ₹25,000') return i.priceInr < 25000;
          if (range === '₹25,000 - ₹50,000') return i.priceInr >= 25000 && i.priceInr <= 50000;
          if (range === '₹50,000 - ₹1,00,000') return i.priceInr > 50000 && i.priceInr <= 100000;
          if (range === 'Above ₹1,00,000') return i.priceInr > 100000;
          return true;
        })
      );
    }

    if (sortBy === 'price_asc') list.sort((a, b) => a.priceInr - b.priceInr);
    if (sortBy === 'price_desc') list.sort((a, b) => b.priceInr - a.priceInr);
    if (sortBy === 'alpha_asc') list.sort((a, b) => a.title.localeCompare(b.title));
    if (sortBy === 'discount_desc') {
      list.sort(
        (a, b) =>
          (b.mrpInr - b.priceInr) / b.mrpInr - (a.mrpInr - a.priceInr) / a.mrpInr
      );
    }
    return list;
  }, [allItems, selectedFilters, storePickupOnly, sortBy]);

  function toggleFilter(groupId: string, option: string) {
    setSelectedFilters((prev) => {
      const current = prev[groupId] || [];
      const next = current.includes(option)
        ? current.filter((v) => v !== option)
        : [...current, option];
      return { ...prev, [groupId]: next };
    });
  }

  function clearAllFilters() {
    setSelectedFilters({});
    setStorePickupOnly(false);
  }

  function toggleWishlist(id: string) {
    setWishlistIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  }

  const activeFilterCount = Object.values(selectedFilters).reduce(
    (sum, arr) => sum + arr.length,
    0
  );

  const filterSidebarContent = (
    <div className="divide-y divide-[#E8E5E1]">
      <div className="flex items-center justify-between pb-3.5">
        <span className="text-[15px] font-medium text-[#1F1F1F]">Filters</span>
        <button
          type="button"
          onClick={clearAllFilters}
          className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#5A413F] underline-offset-4 hover:underline"
        >
          CLEAR ALL
        </button>
      </div>

      {FILTER_GROUPS.map((group) => {
        const isOpen = !!openGroups[group.id];
        const selected = selectedFilters[group.id] || [];
        return (
          <div key={group.id} className="py-3.5">
            <button
              type="button"
              onClick={() =>
                setOpenGroups((prev) => ({ ...prev, [group.id]: !prev[group.id] }))
              }
              className="flex w-full items-center justify-between text-left text-[13.5px] font-medium text-[#1F1F1F]"
            >
              <span>
                {group.label}
                {selected.length > 0 ? ` (${selected.length})` : ''}
              </span>
              <ChevronDown
                className={`h-4 w-4 text-[#706A66] transition-transform duration-200 ${
                  isOpen ? 'rotate-180' : ''
                }`}
              />
            </button>
            {isOpen && (
              <div className="mt-3 space-y-2.5">
                {group.options.map((opt) => {
                  const checked = selected.includes(opt);
                  return (
                    <label
                      key={opt}
                      className="flex cursor-pointer items-center gap-2.5 text-[13px] text-[#3A3532] hover:text-[#111111]"
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleFilter(group.id, opt)}
                        className="h-3.5 w-3.5 rounded-[2px] border-[#C9C3BC] accent-[#5A413F]"
                      />
                      <span>{opt}</span>
                    </label>
                  );
                })}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );

  const firstRowCards = filteredItems.slice(0, 3);
  const remainingCards = filteredItems.slice(3);

  function renderProductCard(item: CollectionItem) {
    const isWished = wishlistIds.includes(item.id);
    const productHref = item.id.startsWith('live-') ? `/products/${item.slug}` : '/appointments';

    return (
      <article
        key={item.id}
        className="group flex flex-col bg-white font-sans"
      >
        {/* Product Image Container */}
        <div className="relative aspect-[4/4.2] overflow-hidden rounded-[6px] bg-[#F7F7F7]">
          <Link href={productHref} className="block h-full w-full p-5">
            <img
              src={item.image}
              alt={item.title}
              className="h-full w-full object-contain mix-blend-multiply transition-transform duration-300 group-hover:scale-105"
            />
          </Link>

          {/* Top-left badge */}
          <span className="absolute left-3 top-3 rounded-[4px] bg-[#EFE8DF] px-2.5 py-1 text-[11px] font-medium text-[#3A3532]">
            {item.badge}
          </span>

          {/* Top-right wishlist */}
          <button
            type="button"
            onClick={() => toggleWishlist(item.id)}
            aria-label="Toggle wishlist"
            className="absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-full bg-white/90 text-[#24211F] shadow-sm transition-colors hover:text-[#8C2F39]"
          >
            <Heart
              className={`h-4 w-4 ${isWished ? 'fill-[#8C2F39] text-[#8C2F39]' : ''}`}
            />
          </button>

          {/* Bottom-left rating pill */}
          <span className="absolute bottom-3 left-3 inline-flex items-center gap-1 rounded-full bg-white/95 px-2.5 py-1 text-[11.5px] font-semibold text-[#1F1F1F] shadow-sm">
            <span className="text-[#E5A00D]">★</span>
            <span>5.0</span>
          </span>

          {/* Bottom-right view/similar */}
          <Link
            href={productHref}
            aria-label="Quick view"
            className="absolute bottom-3 right-3 flex h-8 w-8 items-center justify-center rounded-full bg-white/95 text-[#24211F] shadow-sm transition-colors hover:text-[#5A413F]"
          >
            <Eye className="h-4 w-4" />
          </Link>
        </div>

        {/* Product Details */}
        <div className="mt-3 flex flex-1 flex-col">
          <div className="flex items-baseline gap-2">
            <span className="tabular-nums text-[16px] font-semibold text-[#111111]">
              {formatInrFromPaise(item.priceInr * 100)}
            </span>
            <span className="tabular-nums text-[13px] text-[#8E8883] line-through">
              {formatInrFromPaise(item.mrpInr * 100)}
            </span>
          </div>

          <Link
            href={productHref}
            className="mt-1 truncate text-[13.5px] font-normal text-[#24211F] hover:text-[#5A413F]"
          >
            {item.title}
          </Link>

          {/* Green Offer Pill */}
          <div className="mt-2 inline-flex w-fit items-center gap-1.5 rounded-[4px] bg-[#EDF7F1] px-2 py-1 text-[11px] font-medium text-[#1A7F4B]">
            <Percent className="h-3 w-3 shrink-0" />
            <span>{item.offerText}</span>
          </div>

          {/* Two Buttons: Left-to-right fill on hover, right-to-left unfill on mouse out */}
          <div className="mt-3 flex items-center gap-2 pt-1">
            <Link
              href="/appointments"
              className="relative flex h-[38px] flex-1 items-center justify-center gap-2 overflow-hidden rounded-[6px] border border-[#1F1F1F] bg-white px-3 text-[12.5px] font-medium text-[#1F1F1F] transition-colors duration-300 before:absolute before:inset-0 before:origin-left before:scale-x-0 before:bg-[#1F1F1F] before:transition-transform before:duration-300 before:ease-out hover:text-white hover:before:scale-x-100"
            >
              <Car className="relative z-10 h-4 w-4 shrink-0" />
              <span className="relative z-10 whitespace-nowrap">Book Store Ride</span>
            </Link>

            <Link
              href="/appointments"
              aria-label="Video Call Consultation"
              className="relative flex h-[38px] w-[42px] shrink-0 items-center justify-center overflow-hidden rounded-[6px] border border-[#1A7F4B] bg-white text-[#1A7F4B] transition-colors duration-300 before:absolute before:inset-0 before:origin-left before:scale-x-0 before:bg-[#1A7F4B] before:transition-transform before:duration-300 before:ease-out hover:text-white hover:before:scale-x-100"
            >
              <Video className="relative z-10 h-4 w-4 shrink-0" />
            </Link>
          </div>
        </div>
      </article>
    );
  }

  return (
    <div className="bg-white font-sans text-[#24211F]">
      {/* 1. Split Collection Hero Banner */}
      <section className="mb-7 grid overflow-hidden rounded-[8px] border border-[#E8E5E1] bg-[#F4ECE7] md:grid-cols-[1.2fr_0.8fr]">
        <div className="flex flex-col justify-center px-6 py-8 sm:px-10 sm:py-10">
          <h1 className="font-display text-[32px] font-normal leading-tight text-[#1F1F1F] sm:text-[40px]">
            {displayTitle}
          </h1>
          <div className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-2.5 text-[12.5px] text-[#3A3532]">
            <span className="inline-flex items-center gap-2">
              <Truck className="h-4 w-4 text-[#5A413F]" />
              Free &amp; secure shipping
            </span>
            <span className="inline-flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-[#5A413F]" />
              100% value guarantee
            </span>
            <span className="inline-flex items-center gap-2">
              <Undo2 className="h-4 w-4 text-[#5A413F]" />
              15-day Money Back Guarantee
            </span>
          </div>
        </div>
        <div className="relative hidden h-[210px] overflow-hidden md:block">
          <img
            src="/images/calliro/pendants-discount-banner.png"
            alt="Solitaire Pendants Collection Offer"
            className="h-full w-full object-cover object-center"
          />
        </div>
      </section>

      {/* 2. Top Toolbar */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-[#E8E5E1] pb-4">
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => setMobileFiltersOpen(true)}
            className="inline-flex h-9 items-center gap-1.5 rounded-[6px] border border-[#E8E5E1] bg-white px-3 text-[12px] font-medium text-[#1F1F1F] lg:hidden"
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            Filters {activeFilterCount > 0 ? `(${activeFilterCount})` : ''}
          </button>

          <span className="tabular-nums text-[13.5px] font-medium text-[#1F1F1F]">
            {filteredItems.length} {filteredItems.length === 1 ? 'item' : 'items'}
          </span>

          <button
            type="button"
            onClick={() => setStorePickupOnly((v) => !v)}
            className={`rounded-full border px-3.5 py-1 text-[12px] font-medium transition-colors ${
              storePickupOnly
                ? 'border-[#5A413F] bg-[#5A413F] text-white'
                : 'border-[#D5CFC9] bg-white text-[#24211F] hover:border-[#5A413F]'
            }`}
          >
            Store Pickup
          </button>

          <label className="hidden cursor-pointer items-center gap-2 text-[12.5px] text-[#57524E] sm:inline-flex">
            <span>Pick Up Today at: Calliro Experience Center</span>
            <input
              type="checkbox"
              checked={storePickupOnly}
              onChange={(e) => setStorePickupOnly(e.target.checked)}
              className="h-4 w-4 accent-[#5A413F]"
            />
          </label>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-[12.5px] text-[#706A66]">Sort by:</span>
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            aria-label="Sort pendants"
            className="h-9 rounded-[6px] border border-[#E8E5E1] bg-white px-3 text-[12.5px] font-medium text-[#1F1F1F] focus:border-[#5A413F] focus:outline-none"
          >
            <option value="featured">Featured</option>
            <option value="best_selling">Best selling</option>
            <option value="discount_desc">Discount: High to Low</option>
            <option value="newest">Date: New to Old</option>
            <option value="oldest">Date: Old to New</option>
            <option value="price_asc">Price: low to high</option>
            <option value="price_desc">Price: high to low</option>
            <option value="alpha_asc">Alphabetically: A-Z</option>
          </select>
        </div>
      </div>

      {/* 3. Main 2-Column Layout: Left Sidebar Filters + 3-Col Product Grid */}
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-[240px_1fr]">
        {/* Left Sidebar Filters (Desktop) */}
        <aside className="hidden lg:block">{filterSidebarContent}</aside>

        {/* Right Product Grid + In-between Discount Ad Banner */}
        <div>
          {filteredItems.length === 0 ? (
            <div className="rounded-[6px] border border-dashed border-[#E8E5E1] px-6 py-16 text-center">
              <p className="font-display text-2xl text-[#1F1F1F]">No pendants match those filters</p>
              <button
                type="button"
                onClick={clearAllFilters}
                className="mt-4 rounded-[6px] border border-[#5A413F] px-5 py-2 text-xs font-medium uppercase tracking-[0.06em] text-[#5A413F] hover:bg-[#5A413F] hover:text-white"
              >
                Clear All Filters
              </button>
            </div>
          ) : (
            <div className="space-y-8">
              <div className="grid grid-cols-1 gap-x-5 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
                {firstRowCards.map(renderProductCard)}
              </div>

              {/* In-Between Discount Ad Banner (docs/New folder/image copy 3.png) */}
              <div className="overflow-hidden rounded-[8px] border border-[#E8E5E1] bg-[#F6F1E5]">
                <Link href="/appointments" className="block">
                  <img
                    src="/images/calliro/pendants-discount-banner.png"
                    alt="Special Pendants Collection Offer"
                    className="h-[180px] w-full object-cover object-center sm:h-[220px]"
                  />
                </Link>
              </div>

              {remainingCards.length > 0 && (
                <div className="grid grid-cols-1 gap-x-5 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
                  {remainingCards.map(renderProductCard)}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* 4. Bottom SEO / Collection Internal-Link Directory */}
      <section className="mt-16 border-t border-[#E8E5E1] pt-10">
        <div className="space-y-4">
          {SEO_DIRECTORY.map((group) => (
            <div key={group.title} className="text-[12.5px] leading-relaxed">
              <span className="font-semibold text-[#1F1F1F]">{group.title}: </span>
              {group.links.map((link, idx) => (
                <span key={link.label}>
                  <Link
                    href={link.href}
                    className="text-[#57524E] transition-colors hover:text-[#5A413F]"
                  >
                    {link.label}
                  </Link>
                  {idx < group.links.length - 1 && (
                    <span className="mx-2 text-[#C9C3BC]">|</span>
                  )}
                </span>
              ))}
            </div>
          ))}
        </div>
      </section>

      {/* Mobile Filter Drawer */}
      {mobileFiltersOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="flex-1 bg-black/40"
            onClick={() => setMobileFiltersOpen(false)}
          />
          <div className="flex h-full w-80 max-w-full flex-col bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-[#E8E5E1] px-5 py-4">
              <span className="text-xs font-semibold uppercase tracking-[0.12em] text-[#1F1F1F]">
                Filter Pendants
              </span>
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(false)}
                aria-label="Close filters"
              >
                <X className="h-5 w-5 text-[#1F1F1F]" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-5">{filterSidebarContent}</div>
          </div>
        </div>
      )}
    </div>
  );
}
