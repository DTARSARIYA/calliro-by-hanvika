import { useEffect, useMemo, useState } from 'react';
import Link from '@/compat/link';
import {
  ChevronDown,
  ShieldCheck,
  SlidersHorizontal,
  Truck,
  Undo2,
  X,
} from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { ProductCard } from '@/components/catalog/ProductCard';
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

  const filteredItems = useMemo(() => {
    let list = [...liveProducts];
    if (storePickupOnly) {
      list = list.filter((p) => p.isReadyToShip);
    }

    const sf = selectedFilters.shopFor || [];
    if (sf.length > 0) {
      list = list.filter((p) => sf.includes(p.gender === 'men' ? 'Men' : 'Women'));
    }

    const shapes = selectedFilters.diamondShapes || [];
    if (shapes.length > 0) {
      list = list.filter((p) => {
        const shape = p.defaultVariant?.diamondShape || '';
        return shapes.some((s) => s.toLowerCase() === shape.toLowerCase());
      });
    }

    const purities = selectedFilters.metalPurity || [];
    if (purities.length > 0) {
      list = list.filter((p) => {
        const available = (p.availablePurities || []).map((v) => v.toUpperCase());
        const defPurity = (p.defaultVariant?.metalPurity || '').toUpperCase();
        return purities.some(
          (val) => available.includes(val.toUpperCase()) || defPurity === val.toUpperCase()
        );
      });
    }

    const prices = selectedFilters.price || [];
    if (prices.length > 0) {
      list = list.filter((p) => {
        const priceInr = p.displayPricePaise ? p.displayPricePaise / 100 : 0;
        return prices.some((range) => {
          if (range === 'Below ₹25,000') return priceInr > 0 && priceInr < 25000;
          if (range === '₹25,000 - ₹50,000') return priceInr >= 25000 && priceInr <= 50000;
          if (range === '₹50,000 - ₹1,00,000') return priceInr > 50000 && priceInr <= 100000;
          if (range === 'Above ₹1,00,000') return priceInr > 100000;
          return true;
        });
      });
    }

    if (sortBy === 'price_asc') {
      list.sort(
        (a, b) =>
          (a.displayPricePaise ?? Number.MAX_SAFE_INTEGER) -
          (b.displayPricePaise ?? Number.MAX_SAFE_INTEGER)
      );
    }
    if (sortBy === 'price_desc') {
      list.sort((a, b) => (b.displayPricePaise ?? 0) - (a.displayPricePaise ?? 0));
    }
    if (sortBy === 'alpha_asc') {
      list.sort((a, b) => a.name.localeCompare(b.name));
    }
    if (sortBy === 'discount_desc') {
      const discountRatio = (p: ProductListItem) => {
        const price = p.displayPricePaise ?? 0;
        const cmp = p.compareAtPricePaise ?? 0;
        return cmp > price && price > 0 ? (cmp - price) / cmp : 0;
      };
      list.sort((a, b) => discountRatio(b) - discountRatio(a));
    }
    return list;
  }, [liveProducts, selectedFilters, storePickupOnly, sortBy]);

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

  const activeFilterCount = Object.values(selectedFilters).reduce(
    (sum, arr) => sum + arr.length,
    0
  );

  const filterSidebarContent = (
    <div className="divide-y divide-[#DBE2E6]">
      <div className="flex items-center justify-between pb-3.5">
        <span className="text-[15px] font-medium text-[#002235]">Filters</span>
        <button
          type="button"
          onClick={clearAllFilters}
          className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#003049] underline-offset-4 hover:underline"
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
              className="flex w-full items-center justify-between text-left text-[13.5px] font-medium text-[#002235]"
            >
              <span>
                {group.label}
                {selected.length > 0 ? ` (${selected.length})` : ''}
              </span>
              <ChevronDown
                className={`h-4 w-4 text-[#527283] transition-transform duration-200 ${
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
                      className="flex cursor-pointer items-center gap-2.5 text-[13px] text-[#003049] hover:text-[#002235]"
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleFilter(group.id, opt)}
                        className="h-3.5 w-3.5 rounded-[2px] border-[#DBE2E6] accent-[#003049]"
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

  return (
    <div className="bg-white font-sans text-[#002235]">
      {/* 1. Split Collection Hero Banner */}
      <section className="mb-7 grid overflow-hidden rounded-[8px] border border-[#DBE2E6] bg-[#FFFFFF] md:grid-cols-[1.2fr_0.8fr]">
        <div className="flex flex-col justify-center px-6 py-8 sm:px-10 sm:py-10">
          <h1 className="font-display text-[32px] font-normal leading-tight text-[#002235] sm:text-[40px]">
            {displayTitle}
          </h1>
          <div className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-2.5 text-[12.5px] text-[#003049]">
            <span className="inline-flex items-center gap-2">
              <Truck className="h-4 w-4 text-[#003049]" />
              Free &amp; secure shipping
            </span>
            <span className="inline-flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-[#003049]" />
              100% value guarantee
            </span>
            <span className="inline-flex items-center gap-2">
              <Undo2 className="h-4 w-4 text-[#003049]" />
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
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-[#DBE2E6] pb-4">
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => setMobileFiltersOpen(true)}
            className="inline-flex h-9 items-center gap-1.5 rounded-[6px] border border-[#DBE2E6] bg-white px-3 text-[12px] font-medium text-[#002235] lg:hidden"
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            Filters {activeFilterCount > 0 ? `(${activeFilterCount})` : ''}
          </button>

          <span className="tabular-nums text-[13.5px] font-medium text-[#002235]">
            {filteredItems.length} {filteredItems.length === 1 ? 'item' : 'items'}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-[12.5px] text-[#527283]">Sort by:</span>
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            aria-label="Sort pendants"
            className="h-9 rounded-[6px] border border-[#DBE2E6] bg-white px-3 text-[12.5px] font-medium text-[#002235] focus:border-[#003049] focus:outline-none"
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

      {/* 3. Horizontal Filter Bar (Desktop) */}
      <div className="mb-6 hidden flex-wrap items-center gap-2 border-b border-[#DBE2E6] pb-4 lg:flex">
        <span className="mr-1 text-[13px] font-medium text-[#002235]">Filters:</span>
        {FILTER_GROUPS.map((group) => {
          const isOpen = !!openGroups[group.id];
          const selected = selectedFilters[group.id] || [];
          return (
            <div key={group.id} className="relative">
              <button
                type="button"
                onClick={() =>
                  setOpenGroups((prev) => {
                    const next: Record<string, boolean> = {};
                    Object.keys(prev).forEach((k) => {
                      next[k] = false;
                    });
                    next[group.id] = !isOpen;
                    return next;
                  })
                }
                className={`inline-flex h-9 items-center gap-1.5 rounded-[6px] border px-3 text-[12.5px] font-medium transition-colors ${
                  selected.length > 0 || isOpen
                    ? 'border-[#003049] bg-[#F5F8FA] text-[#003049]'
                    : 'border-[#DBE2E6] bg-white text-[#002235] hover:border-[#003049]'
                }`}
              >
                <span>
                  {group.label}
                  {selected.length > 0 ? ` (${selected.length})` : ''}
                </span>
                <ChevronDown
                  className={`h-3.5 w-3.5 text-[#527283] transition-transform duration-200 ${
                    isOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>

              {isOpen && (
                <div className="absolute left-0 top-full z-30 mt-1.5 min-w-[210px] rounded-[6px] border border-[#DBE2E6] bg-white p-3 shadow-lg">
                  <div className="space-y-2">
                    {group.options.map((opt) => {
                      const checked = selected.includes(opt);
                      return (
                        <label
                          key={opt}
                          className="flex cursor-pointer items-center gap-2.5 text-[13px] text-[#002235] hover:text-[#003049]"
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleFilter(group.id, opt)}
                            className="h-3.5 w-3.5 rounded-[2px] border-[#C9C3BC] accent-[#003049]"
                          />
                          <span>{opt}</span>
                        </label>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          );
        })}

        {activeFilterCount > 0 && (
          <button
            type="button"
            onClick={clearAllFilters}
            className="ml-2 text-[11.5px] font-semibold uppercase tracking-[0.06em] text-[#003049] underline-offset-4 hover:underline"
          >
            CLEAR ALL
          </button>
        )}
      </div>

      {/* 4. Full-Width Product Grid */}
      <div>
        <div>
          {filteredItems.length === 0 ? (
            <div className="rounded-[6px] border border-dashed border-[#DBE2E6] px-6 py-16 text-center">
              <p className="font-display text-2xl text-[#002235]">No pendants match those filters</p>
              <button
                type="button"
                onClick={clearAllFilters}
                className="mt-4 rounded-[6px] border border-[#003049] px-5 py-2 text-xs font-medium uppercase tracking-[0.06em] text-[#003049] hover:bg-[#003049] hover:text-white"
              >
                Clear All Filters
              </button>
            </div>
          ) : (
            <div className="space-y-10">
              <div className="grid grid-cols-2 gap-x-4 gap-y-8 lg:grid-cols-3 lg:gap-x-6 lg:gap-y-12">
                {firstRowCards.map((product) => (
                  <ProductCard key={product.id} product={product} />
                ))}
              </div>

              {/* In-Between Editorial Banner */}
              <div className="overflow-hidden rounded-[6px] border border-[#DBE2E6] bg-[#FFFFFF]">
                <Link href="/appointments" className="block">
                  <img
                    src="/images/calliro/pendants-discount-banner.png"
                    alt="Special Pendants Collection Offer"
                    className="h-[180px] w-full object-cover object-center sm:h-[220px]"
                  />
                </Link>
              </div>

              {remainingCards.length > 0 && (
                <div className="grid grid-cols-2 gap-x-4 gap-y-8 lg:grid-cols-3 lg:gap-x-6 lg:gap-y-12">
                  {remainingCards.map((product) => (
                    <ProductCard key={product.id} product={product} />
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* 4. Bottom SEO / Collection Internal-Link Directory */}
      <section className="mt-16 border-t border-[#DBE2E6] pt-10">
        <div className="space-y-4">
          {SEO_DIRECTORY.map((group) => (
            <div key={group.title} className="text-[12.5px] leading-relaxed">
              <span className="font-semibold text-[#002235]">{group.title}: </span>
              {group.links.map((link, idx) => (
                <span key={link.label}>
                  <Link
                    href={link.href}
                    className="text-[#527283] transition-colors hover:text-[#003049]"
                  >
                    {link.label}
                  </Link>
                  {idx < group.links.length - 1 && (
                    <span className="mx-2 text-[#DBE2E6]">|</span>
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
            <div className="flex items-center justify-between border-b border-[#DBE2E6] px-5 py-4">
              <span className="text-xs font-semibold uppercase tracking-[0.12em] text-[#002235]">
                Filter Pendants
              </span>
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(false)}
                aria-label="Close filters"
              >
                <X className="h-5 w-5 text-[#002235]" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-5">{filterSidebarContent}</div>
          </div>
        </div>
      )}
    </div>
  );
}
