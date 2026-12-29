import { useEffect, useMemo, useRef, useState } from 'react';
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
import { ProductGridSkeleton } from '@/components/ui/Skeletons';
import type { ProductListItem } from '@/types';
import type { ThemeSection } from '@/types/theme';

interface PendantsCollectionViewProps {
  category?: string;
  categoryName?: string;
  initialQuery?: string;
  initialPurity?: string;
  initialShape?: string;
  initialMinPrice?: string;
  initialMaxPrice?: string;
  initialSort?: string;
<<<<<<< HEAD
  bannerSection?: ThemeSection | null;
  gridSection?: ThemeSection | null;
=======
  themeSection?: ThemeSection | null;
>>>>>>> 1762b06e6fb047883a5b5241c4298d657eeffddb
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

const SORT_OPTIONS = [
  { value: 'featured', label: 'Featured' },
  { value: 'best_selling', label: 'Best selling' },
  { value: 'discount_desc', label: 'Discount: High to Low' },
  { value: 'newest', label: 'Date: New to Old' },
  { value: 'oldest', label: 'Date: Old to New' },
  { value: 'price_asc', label: 'Price: Low to High' },
  { value: 'price_desc', label: 'Price: High to Low' },
  { value: 'alpha_asc', label: 'Alphabetically: A-Z' },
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
<<<<<<< HEAD
  bannerSection = null,
  gridSection = null,
=======
  themeSection,
>>>>>>> 1762b06e6fb047883a5b5241c4298d657eeffddb
}: PendantsCollectionViewProps) {
  const cfg = (themeSection?.config || {}) as {
    showBanner?: boolean;
    bannerImageUrl?: string;
    bannerHeightPx?: number;
    bannerOverlayOpacity?: number;
    bannerHeadingOverride?: string;
    bannerSubtitle?: string;
    bannerTextAlign?: 'left' | 'center';
    desktopCols?: 3 | 4;
    mobileCols?: 1 | 2;
    showCount?: boolean;
    showSort?: boolean;
    showFilters?: boolean;
    showChips?: boolean;
    showSeoDirectory?: boolean;
    hiddenFilterIds?: string[];
    emptyHeading?: string;
    emptyCtaLabel?: string;
  };
  const showBanner = cfg.showBanner !== false;
  const bannerImageUrl = cfg.bannerImageUrl || themeSection?.mediaUrl || '/images/calliro/pendants-discount-banner.png';
  const bannerHeightPx =
    typeof cfg.bannerHeightPx === 'number' && cfg.bannerHeightPx >= 140
      ? Math.min(420, cfg.bannerHeightPx)
      : 210;
  const bannerOverlayOpacity =
    typeof cfg.bannerOverlayOpacity === 'number'
      ? Math.max(0, Math.min(80, cfg.bannerOverlayOpacity))
      : 0;
  const bannerAlignCenter = cfg.bannerTextAlign === 'center';
  const desktopColsCls = cfg.desktopCols === 3 ? 'lg:grid-cols-3' : 'lg:grid-cols-4';
  const mobileColsCls = cfg.mobileCols === 1 ? 'grid-cols-1' : 'grid-cols-2';
  const gridColsClass = `grid ${mobileColsCls} gap-x-4 gap-y-8 md:grid-cols-3 ${desktopColsCls} lg:gap-x-6 lg:gap-y-10`;
  const showCount = cfg.showCount !== false;
  const showSort = cfg.showSort !== false;
  const showFilters = cfg.showFilters !== false;
  const showChips = cfg.showChips !== false;
  const showSeoDirectory = cfg.showSeoDirectory !== false;
  const hiddenFilterSet = useMemo(
    () => new Set(Array.isArray(cfg.hiddenFilterIds) ? cfg.hiddenFilterIds : []),
    [cfg.hiddenFilterIds]
  );
  const visibleFilterGroups = useMemo(
    () => FILTER_GROUPS.filter((g) => !hiddenFilterSet.has(g.id)),
    [hiddenFilterSet]
  );
  const emptyHeading = cfg.emptyHeading || 'No pieces match those filters';
  const emptyCtaLabel = cfg.emptyCtaLabel || 'Clear All Filters';

  const displayTitle =
    cfg.bannerHeadingOverride?.trim() ||
    categoryName ||
    category.replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());

  const [liveProducts, setLiveProducts] = useState<ProductListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [selectedFilters, setSelectedFilters] = useState<Record<string, string[]>>(() => ({
    ...(displayTitle ? { productCategory: [displayTitle] } : {}),
    ...(initialPurity ? { metalPurity: [initialPurity.toUpperCase()] } : {}),
    ...(initialShape ? { diamondShapes: [initialShape] } : {}),
  }));
  const [openDropdownId, setOpenDropdownId] = useState<string | null>(null);
  const [alignRightId, setAlignRightId] = useState<string | null>(null);
  const [openMobileGroups, setOpenMobileGroups] = useState<Record<string, boolean>>({
    price: true,
    metalPurity: !!initialPurity,
    diamondShapes: !!initialShape,
  });
  const [sortBy, setSortBy] = useState(initialSort || 'featured');
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const filterBarRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setSelectedFilters((prev) => ({
      ...prev,
      productCategory: displayTitle ? [displayTitle] : [],
    }));
  }, [displayTitle]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setLoadError(null);
    const params = new URLSearchParams();
    if (category) params.set('category', category);
    if (initialQuery) params.set('q', initialQuery);
    params.set('limit', '24');
    apiFetch<ProductListItem[]>(`/products?${params.toString()}`)
      .then((res) => {
        if (!cancelled) setLiveProducts(Array.isArray(res.data) ? res.data : []);
      })
      .catch((err) => {
        if (!cancelled) {
          setLiveProducts([]);
          setLoadError(err instanceof Error ? err.message : 'Unable to load pieces right now.');
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [category, initialQuery]);

  // Keep URL query params synced for purity, shape & sort
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const url = new URL(window.location.href);
    const purities = selectedFilters.metalPurity || [];
    const shapes = selectedFilters.diamondShapes || [];
    if (purities.length > 0) url.searchParams.set('purity', purities.join(','));
    else url.searchParams.delete('purity');
    if (shapes.length > 0) url.searchParams.set('shape', shapes.join(','));
    else url.searchParams.delete('shape');
    if (sortBy && sortBy !== 'featured') url.searchParams.set('sort', sortBy);
    else url.searchParams.delete('sort');
    window.history.replaceState({}, '', `${url.pathname}${url.search}${url.hash}`);
  }, [selectedFilters.metalPurity, selectedFilters.diamondShapes, sortBy]);

  // Close open dropdown on outside click or Escape
  useEffect(() => {
    if (!openDropdownId) return;
    const onPointerDown = (e: MouseEvent) => {
      if (filterBarRef.current && !filterBarRef.current.contains(e.target as Node)) {
        setOpenDropdownId(null);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpenDropdownId(null);
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [openDropdownId]);

  function handleToggleDropdown(id: string, buttonEl: HTMLButtonElement | null) {
    if (openDropdownId === id) {
      setOpenDropdownId(null);
      return;
    }
    if (buttonEl && filterBarRef.current) {
      const btnRect = buttonEl.getBoundingClientRect();
      const barRect = filterBarRef.current.getBoundingClientRect();
      // Flip popover right-aligned if opening near the right edge of the bar
      if (barRect.right - btnRect.left < 300) {
        setAlignRightId(id);
      } else {
        setAlignRightId(null);
      }
    }
    setOpenDropdownId(id);
  }

  const filteredItems = useMemo(() => {
    let list = [...liveProducts];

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
  }, [liveProducts, selectedFilters, sortBy]);

  function toggleFilter(groupId: string, option: string) {
    setSelectedFilters((prev) => {
      const current = prev[groupId] || [];
      const next = current.includes(option)
        ? current.filter((v) => v !== option)
        : [...current, option];
      return { ...prev, [groupId]: next };
    });
  }

  function resetGroup(groupId: string) {
    setSelectedFilters((prev) => ({ ...prev, [groupId]: [] }));
  }

  function clearAllFilters() {
    setSelectedFilters({});
    setOpenDropdownId(null);
  }

  const activeChips = useMemo(() => {
    const chips: { groupId: string; groupLabel: string; value: string }[] = [];
    for (const group of FILTER_GROUPS) {
      const values = selectedFilters[group.id] || [];
      for (const value of values) {
        chips.push({ groupId: group.id, groupLabel: group.label, value });
      }
    }
    return chips;
  }, [selectedFilters]);

  const activeFilterCount = activeChips.length;
  const activeSortLabel = SORT_OPTIONS.find((s) => s.value === sortBy)?.label || 'Featured';

  const firstRowCards = filteredItems.slice(0, 4);
  const remainingCards = filteredItems.slice(4);

<<<<<<< HEAD
  const bannerHeading = bannerSection?.heading?.trim() || displayTitle;
  const bannerBody = bannerSection?.body?.trim() || '';
  const bannerImage = bannerSection?.mediaUrl?.trim() || '/images/calliro/pendants-discount-banner.png';
  const bannerBg = bannerSection?.style?.backgroundColor || undefined;
  const bannerHeadingColor = bannerSection?.style?.headingColor || undefined;

  const gridCfg = (gridSection?.config || {}) as {
    filterLayout?: 'horizontal' | 'vertical';
    gridColumns?: number;
    showFilters?: boolean;
    showSort?: boolean;
    showItemCount?: boolean;
    showPromoBanner?: boolean;
    showSeoDirectory?: boolean;
    filterLabel?: string;
    clearAllLabel?: string;
    sortLabel?: string;
    emptyHeading?: string;
    emptyButtonLabel?: string;
  };
  const filterLayout = gridCfg.filterLayout === 'vertical' ? 'vertical' : 'horizontal';
  const gridCols = gridCfg.gridColumns === 2 ? 2 : gridCfg.gridColumns === 3 ? 3 : 4;
  const showFilters = gridCfg.showFilters ?? true;
  const showSort = gridCfg.showSort ?? true;
  const showItemCount = gridCfg.showItemCount ?? true;
  const showPromoBanner = gridCfg.showPromoBanner ?? true;
  const showSeoDirectory = gridCfg.showSeoDirectory ?? true;
  const filterLabel = gridCfg.filterLabel ?? 'Filters:';
  const clearAllLabel = gridCfg.clearAllLabel ?? 'CLEAR ALL';
  const sortLabel = gridCfg.sortLabel ?? 'Sort by:';
  const emptyHeading = gridCfg.emptyHeading ?? 'No pieces match those filters';
  const emptyButtonLabel = gridCfg.emptyButtonLabel ?? 'Clear All Filters';
  const promoBannerImage =
    gridSection?.mediaUrl?.trim() || '/images/calliro/pendants-discount-banner.png';
  const gridColsClass =
    gridCols === 2
      ? 'grid grid-cols-2 gap-x-5 gap-y-8'
      : gridCols === 3
        ? 'grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-3 lg:gap-x-6 lg:gap-y-10'
        : 'grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-3 lg:grid-cols-4 lg:gap-x-6 lg:gap-y-10';

  const verticalFilterSidebar = (
    <div className="divide-y divide-[color:var(--color-hairline)]">
      <div className="flex items-center justify-between pb-3.5">
        <span className="text-[14px] font-semibold text-[#003049]">
          {filterLabel.replace(/:$/, '')}
        </span>
        {activeFilterCount > 0 && (
          <button
            type="button"
            onClick={clearAllFilters}
            className="cursor-pointer text-[11px] font-semibold uppercase tracking-[0.06em] text-[#003049] underline-offset-4 hover:underline"
          >
            {clearAllLabel}
          </button>
        )}
      </div>
      {FILTER_GROUPS.map((group) => {
        const isOpen = !!openMobileGroups[group.id];
        const selected = selectedFilters[group.id] || [];
        return (
          <div key={group.id} className="py-3.5">
=======
  return (
    <div className="overflow-x-clip bg-[#FFFFFF] font-sans text-[#003049]">
      {/* 1. Split Collection Hero Banner */}
      {showBanner && (
      <section
        data-block-id="col-banner"
        data-block-label="Collection Banner"
        className="mb-7 grid overflow-hidden rounded-[12px] border border-[color:var(--color-hairline)] bg-[var(--color-surface-soft)] md:grid-cols-[1.2fr_0.8fr]"
      >
        <div
          className={`flex flex-col justify-center px-6 py-8 sm:px-10 sm:py-10 ${
            bannerAlignCenter ? 'items-center text-center' : ''
          }`}
        >
          <h1 className="font-display text-[32px] font-normal leading-tight text-[#003049] sm:text-[40px]">
            {displayTitle}
          </h1>
          {cfg.bannerSubtitle && (
            <p className="mt-2 max-w-xl text-[13.5px] leading-relaxed text-[#003049]/75">
              {cfg.bannerSubtitle}
            </p>
          )}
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
        <div
          style={{ height: `${bannerHeightPx}px` }}
          className="relative hidden overflow-hidden md:block"
        >
          <img
            src={bannerImageUrl}
            alt={`${displayTitle} Collection`}
            className="h-full w-full object-cover object-center"
          />
          {bannerOverlayOpacity > 0 && (
            <div
              aria-hidden="true"
              style={{ backgroundColor: `rgba(0, 48, 73, ${bannerOverlayOpacity / 100})` }}
              className="pointer-events-none absolute inset-0"
            />
          )}
        </div>
      </section>
      )}

      {/* 2. Horizontal Dropdown Filter Bar */}
      <div
        ref={filterBarRef}
        data-block-id="col-filters"
        data-block-label="Filter & Sort Bar"
        className="relative z-30 border-y border-[color:var(--color-hairline)] bg-[#FFFFFF] py-3.5"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          {/* Mobile / Tablet (< 1024px): Filters Drawer Trigger */}
          <div className="flex items-center gap-3 lg:hidden">
            <button
              type="button"
              onClick={() => setMobileFiltersOpen(true)}
              className="inline-flex h-10 items-center gap-2 rounded-full border border-[color:var(--color-hairline)] bg-[#FFFFFF] px-4 text-[13.5px] font-medium text-[#003049] transition-colors hover:border-[#003049]"
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              <span>Filters</span>
              {activeFilterCount > 0 && (
                <span className="inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-[#003049] px-1.5 text-[11px] font-semibold tabular-nums text-[#FFFFFF]">
                  {activeFilterCount}
                </span>
              )}
            </button>
          </div>

          {/* Desktop (>= 1024px): Inline Dropdown Triggers */}
          {showFilters ? (
          <div className="hidden min-w-0 flex-1 flex-wrap items-center gap-2 lg:flex">
            {visibleFilterGroups.map((group) => {
              const selected = selectedFilters[group.id] || [];
              const isOpen = openDropdownId === group.id;
              const isRightAligned = alignRightId === group.id;
              const hasActive = selected.length > 0;
              return (
                <div key={group.id} className="relative">
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={(e) => handleToggleDropdown(group.id, e.currentTarget)}
                    className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-4 py-2 text-[13.5px] font-medium transition-colors ${
                      hasActive || isOpen
                        ? 'border-[#003049] bg-[var(--color-surface-soft)] text-[#003049]'
                        : 'border-[color:var(--color-hairline)] bg-[#FFFFFF] text-[#003049] hover:border-[#003049]/50'
                    }`}
                  >
                    <span className="whitespace-nowrap">
                      {group.label}
                      {hasActive ? ` (${selected.length})` : ''}
                    </span>
                    <ChevronDown
                      className={`h-3.5 w-3.5 shrink-0 transition-transform duration-200 ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>

                  {isOpen && (
                    <div
                      role="dialog"
                      aria-label={`${group.label} filter options`}
                      className={`absolute top-full z-40 mt-2 min-w-[240px] max-w-[320px] rounded-[12px] border border-[color:var(--color-hairline)] bg-[#FFFFFF] p-4 shadow-[0_14px_36px_rgba(0,48,73,0.12)] ${
                        isRightAligned ? 'right-0' : 'left-0'
                      }`}
                    >
                      <div className="max-h-[280px] space-y-2.5 overflow-y-auto pr-1">
                        {group.options.map((opt) => {
                          const checked = selected.includes(opt);
                          return (
                            <label
                              key={opt}
                              className="flex cursor-pointer items-center gap-2.5 text-[13.5px] text-[#000000] transition-colors hover:text-[#003049]"
                            >
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={() => toggleFilter(group.id, opt)}
                                className="h-4 w-4 rounded-[3px] border-[color:var(--color-hairline)] accent-[#003049]"
                              />
                              <span className={checked ? 'font-medium text-[#003049]' : ''}>
                                {opt}
                              </span>
                            </label>
                          );
                        })}
                      </div>
                      <div className="mt-3 flex items-center justify-between border-t border-[color:var(--color-hairline)] pt-2.5 text-[12px]">
                        <button
                          type="button"
                          onClick={() => resetGroup(group.id)}
                          disabled={!hasActive}
                          className="cursor-pointer font-medium text-[#003049]/65 underline-offset-4 hover:text-[#003049] hover:underline disabled:cursor-not-allowed disabled:opacity-40"
                        >
                          Reset
                        </button>
                        <button
                          type="button"
                          onClick={() => setOpenDropdownId(null)}
                          className="cursor-pointer font-semibold text-[#003049] underline-offset-4 hover:underline"
                        >
                          Done
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
          ) : (
            <div className="hidden flex-1 lg:block" />
          )}

          {/* Right Side: Total Results Count + Sort Dropdown */}
          <div className="flex shrink-0 items-center gap-3">
            {showCount && (
              <span className="tabular-nums text-[13px] font-medium text-[#003049]/65">
                {filteredItems.length} {filteredItems.length === 1 ? 'piece' : 'pieces'}
              </span>
            )}

            {showSort && (
            <div className="relative">
              <button
                type="button"
                aria-expanded={openDropdownId === '__sort__'}
                onClick={() =>
                  setOpenDropdownId((prev) => (prev === '__sort__' ? null : '__sort__'))
                }
                className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-4 py-2 text-[13.5px] font-medium transition-colors ${
                  openDropdownId === '__sort__'
                    ? 'border-[#003049] bg-[var(--color-surface-soft)] text-[#003049]'
                    : 'border-[color:var(--color-hairline)] bg-[#FFFFFF] text-[#003049] hover:border-[#003049]/50'
                }`}
              >
                <span className="whitespace-nowrap">Sort: {activeSortLabel}</span>
                <ChevronDown
                  className={`h-3.5 w-3.5 shrink-0 transition-transform duration-200 ${
                    openDropdownId === '__sort__' ? 'rotate-180' : ''
                  }`}
                />
              </button>

              {openDropdownId === '__sort__' && (
                <div
                  role="menu"
                  aria-label="Sort products"
                  className="absolute right-0 top-full z-40 mt-2 min-w-[230px] rounded-[12px] border border-[color:var(--color-hairline)] bg-[#FFFFFF] p-2 shadow-[0_14px_36px_rgba(0,48,73,0.12)]"
                >
                  {SORT_OPTIONS.map((opt) => {
                    const selected = sortBy === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setSortBy(opt.value);
                          setOpenDropdownId(null);
                        }}
                        className={`flex w-full cursor-pointer items-center justify-between rounded-[8px] px-3 py-2 text-left text-[13.5px] transition-colors ${
                          selected
                            ? 'bg-[var(--color-surface-soft)] font-semibold text-[#003049]'
                            : 'font-normal text-[#000000] hover:bg-[var(--color-surface-soft)]'
                        }`}
                      >
                        <span>{opt.label}</span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
            )}
          </div>
        </div>
      </div>

      {/* 3. Active Filter Chips Row */}
      {showChips && activeChips.length > 0 && (
        <div className="mt-4 flex flex-wrap items-center gap-2">
          {activeChips.map((chip) => (
>>>>>>> 1762b06e6fb047883a5b5241c4298d657eeffddb
            <button
              type="button"
              onClick={() =>
                setOpenMobileGroups((prev) => ({
                  ...prev,
                  [group.id]: !prev[group.id],
                }))
              }
              className="flex w-full cursor-pointer items-center justify-between text-left text-[13.5px] font-medium text-[#003049]"
            >
              <span>
                {group.label}
                {selected.length > 0 ? ` (${selected.length})` : ''}
              </span>
              <ChevronDown
                className={`h-4 w-4 text-[#003049]/60 transition-transform duration-200 ${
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
                      className="flex cursor-pointer items-center gap-2.5 text-[13px] text-[#002235]"
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleFilter(group.id, opt)}
                        className="h-3.5 w-3.5 rounded-[2px] border-[color:var(--color-hairline)] accent-[#003049]"
                      />
                      <span className={checked ? 'font-medium text-[#003049]' : ''}>{opt}</span>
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

  const productGridInner = (
    <>
      {loading ? (
        <ProductGridSkeleton count={gridCols === 2 ? 4 : 8} />
      ) : loadError ? (
        <div className="rounded-[12px] border border-[color:var(--color-hairline)] bg-[var(--color-surface-soft)] px-6 py-16 text-center">
          <p className="font-display text-2xl text-[#003049]">Unable to load pieces</p>
          <p className="mx-auto mt-2 max-w-md text-sm text-[#003049]/70">{loadError}</p>
        </div>
      ) : filteredItems.length === 0 ? (
        <div className="rounded-[12px] border border-dashed border-[color:var(--color-hairline)] px-6 py-16 text-center">
          <p className="font-display text-2xl text-[#003049]">{emptyHeading}</p>
          <button
            type="button"
            onClick={clearAllFilters}
            className="mt-5 cursor-pointer rounded-full border border-[#003049] px-6 py-2.5 text-[12px] font-medium uppercase tracking-[0.08em] text-[#003049] transition-colors hover:bg-[#003049] hover:text-[#FFFFFF]"
          >
            {emptyButtonLabel}
          </button>
        </div>
<<<<<<< HEAD
      ) : (
        <div className="space-y-10">
          <div className={gridColsClass}>
            {firstRowCards.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
=======
      )}

      {/* 4. Full-Width Product Grid (sidebar width reclaimed!) */}
      <div data-block-id="col-grid-items" data-block-label="Product Grid" className="mt-7">
        {loading ? (
          <ProductGridSkeleton count={8} />
        ) : loadError ? (
          <div className="rounded-[12px] border border-[color:var(--color-hairline)] bg-[var(--color-surface-soft)] px-6 py-16 text-center">
            <p className="font-display text-2xl text-[#003049]">Unable to load pieces</p>
            <p className="mx-auto mt-2 max-w-md text-sm text-[#003049]/70">{loadError}</p>
          </div>
        ) : filteredItems.length === 0 ? (
          <div className="rounded-[12px] border border-dashed border-[color:var(--color-hairline)] px-6 py-16 text-center">
            <p className="font-display text-2xl text-[#003049]">
              {emptyHeading}
            </p>
            <button
              type="button"
              onClick={clearAllFilters}
              className="mt-5 cursor-pointer rounded-full border border-[#003049] px-6 py-2.5 text-[12px] font-medium uppercase tracking-[0.08em] text-[#003049] transition-colors hover:bg-[#003049] hover:text-[#FFFFFF]"
            >
              {emptyCtaLabel}
            </button>
          </div>
        ) : (
          <div className="space-y-10">
            <div className={gridColsClass}>
              {firstRowCards.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
>>>>>>> 1762b06e6fb047883a5b5241c4298d657eeffddb

          {showPromoBanner && (
            <div className="overflow-hidden rounded-[12px] border border-[color:var(--color-hairline)] bg-[var(--color-surface-soft)]">
              <Link href="/appointments" className="block">
                <img
<<<<<<< HEAD
                  src={promoBannerImage}
=======
                  src={bannerImageUrl}
>>>>>>> 1762b06e6fb047883a5b5241c4298d657eeffddb
                  alt="Special Collection Offer"
                  className="h-[180px] w-full object-cover object-center sm:h-[220px]"
                />
              </Link>
            </div>
          )}

<<<<<<< HEAD
          {remainingCards.length > 0 && (
            <div className={gridColsClass}>
              {remainingCards.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          )}
        </div>
      )}
    </>
  );

  return (
    <div className="overflow-x-clip bg-[#FFFFFF] font-sans text-[#003049]">
      {/* 1. Split Collection Hero Banner (directly editable in Theme Customizer) */}
      {bannerSection?.visible !== false && (
        <section
          data-section-id={bannerSection?.id || 'col-hero'}
          data-section-type={bannerSection?.type || 'editorial_banner'}
          data-section-label={bannerSection?.label || 'Collection Banner'}
          style={bannerBg ? { backgroundColor: bannerBg } : undefined}
          className="mb-7 grid overflow-hidden rounded-[12px] border border-[color:var(--color-hairline)] bg-[var(--color-surface-soft)] md:grid-cols-[1.2fr_0.8fr]"
        >
          <div className="flex flex-col justify-center px-6 py-8 sm:px-10 sm:py-10">
            <h1
              style={bannerHeadingColor ? { color: bannerHeadingColor } : undefined}
              className="font-display text-[32px] font-normal leading-tight text-[#003049] sm:text-[40px]"
            >
              {bannerHeading}
            </h1>
            {bannerBody && (
              <p className="mt-2 max-w-2xl text-[13.5px] leading-relaxed text-[#527283]">
                {bannerBody}
              </p>
            )}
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
              src={bannerImage}
              alt={bannerHeading}
              className="h-full w-full object-cover object-center"
            />
          </div>
        </section>
      )}

      {/* 2. Editable Filters & Product Grid Section */}
      <div
        data-section-id={gridSection?.id || 'col-grid'}
        data-section-type={gridSection?.type || 'product_grid'}
        data-section-label={gridSection?.label || 'Filters & Product Grid'}
      >
        {gridSection?.heading && (
          <h2 className="mb-4 font-display text-[26px] font-normal text-[#003049]">
            {gridSection.heading}
          </h2>
        )}

        {/* Top Toolbar */}
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-[#DBE2E6] pb-4">
          <div className="flex flex-wrap items-center gap-3">
            {showFilters && (
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(true)}
                className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-[6px] border border-[#DBE2E6] bg-white px-3 text-[12px] font-medium text-[#002235] lg:hidden"
              >
                <SlidersHorizontal className="h-3.5 w-3.5" />
                {filterLabel.replace(/:$/, '')} {activeFilterCount > 0 ? `(${activeFilterCount})` : ''}
              </button>
            )}

            {showItemCount && (
              <span className="tabular-nums text-[13.5px] font-medium text-[#002235]">
                {filteredItems.length} {filteredItems.length === 1 ? 'item' : 'items'}
              </span>
=======
            {remainingCards.length > 0 && (
              <div className={gridColsClass}>
                {remainingCards.map((product) => (
                  <ProductCard key={product.id} product={product} />
                ))}
              </div>
>>>>>>> 1762b06e6fb047883a5b5241c4298d657eeffddb
            )}
          </div>

          {showSort && (
            <div className="flex items-center gap-2">
              <span className="text-[12.5px] text-[#527283]">{sortLabel}</span>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                aria-label="Sort products"
                className="h-9 cursor-pointer rounded-[6px] border border-[#DBE2E6] bg-white px-3 text-[12.5px] font-medium text-[#002235] focus:border-[#003049] focus:outline-none"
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
          )}
        </div>

        {/* Horizontal Filter Bar (when filterLayout === 'horizontal') */}
        {showFilters && filterLayout === 'horizontal' && (
          <div
            ref={filterBarRef}
            className="mb-6 hidden flex-wrap items-center gap-2 border-b border-[#DBE2E6] pb-4 lg:flex"
          >
            <span className="mr-1 text-[13px] font-medium text-[#002235]">{filterLabel}</span>
            {FILTER_GROUPS.map((group) => {
              const isOpen = openDropdownId === group.id;
              const selected = selectedFilters[group.id] || [];
              return (
                <div key={group.id} className="relative">
                  <button
                    type="button"
                    onClick={() =>
                      setOpenDropdownId((prev) => (prev === group.id ? null : group.id))
                    }
                    className={`inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-[6px] border px-3 text-[12.5px] font-medium transition-colors ${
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
                className="ml-2 cursor-pointer text-[11.5px] font-semibold uppercase tracking-[0.06em] text-[#003049] underline-offset-4 hover:underline"
              >
                {clearAllLabel}
              </button>
            )}
          </div>
        )}

        {/* Active Filter Chips Row */}
        {activeChips.length > 0 && (
          <div className="mb-5 flex flex-wrap items-center gap-2">
            {activeChips.map((chip) => (
              <button
                key={`${chip.groupId}-${chip.value}`}
                type="button"
                onClick={() => toggleFilter(chip.groupId, chip.value)}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#003049]/20 bg-[var(--color-surface-soft)] px-3 py-1 text-[12.5px] font-medium text-[#003049] transition-colors hover:border-[#003049]"
              >
                <span>{chip.value}</span>
                <X className="h-3.5 w-3.5 stroke-[2]" />
              </button>
            ))}
            <button
              type="button"
              onClick={clearAllFilters}
              className="ml-1 cursor-pointer text-[12.5px] font-medium text-[#003049] underline underline-offset-4 transition-opacity hover:opacity-75"
            >
              {clearAllLabel}
            </button>
          </div>
        )}

        {/* Product Grid: Full-width (horizontal) OR Sidebar + Grid (vertical) */}
        {showFilters && filterLayout === 'vertical' ? (
          <div className="mt-5 grid grid-cols-1 gap-8 lg:grid-cols-[240px_1fr]">
            <aside className="hidden lg:block">{verticalFilterSidebar}</aside>
            <div>{productGridInner}</div>
          </div>
        ) : (
          <div className="mt-6">{productGridInner}</div>
        )}
      </div>

      {/* 5. Bottom SEO / Collection Internal-Link Directory */}
      {showSeoDirectory && (
<<<<<<< HEAD
        <section className="mt-16 border-t border-[color:var(--color-hairline)] pt-10">
          <div className="space-y-4">
            {SEO_DIRECTORY.map((group) => (
              <div key={group.title} className="text-[12.5px] leading-relaxed">
                <span className="font-semibold text-[#003049]">{group.title}: </span>
                {group.links.map((link, idx) => (
                  <span key={link.label}>
                    <Link
                      href={link.href}
                      className="text-[#003049]/65 transition-colors hover:text-[#003049]"
                    >
                      {link.label}
                    </Link>
                    {idx < group.links.length - 1 && (
                      <span className="mx-2 text-[color:var(--color-hairline)]">|</span>
                    )}
                  </span>
                ))}
              </div>
            ))}
          </div>
        </section>
=======
      <section
        data-block-id="col-seo"
        data-block-label="SEO Directory"
        className="mt-16 border-t border-[color:var(--color-hairline)] pt-10"
      >
        <div className="space-y-4">
          {SEO_DIRECTORY.map((group) => (
            <div key={group.title} className="text-[12.5px] leading-relaxed">
              <span className="font-semibold text-[#003049]">{group.title}: </span>
              {group.links.map((link, idx) => (
                <span key={link.label}>
                  <Link
                    href={link.href}
                    className="text-[#003049]/65 transition-colors hover:text-[#003049]"
                  >
                    {link.label}
                  </Link>
                  {idx < group.links.length - 1 && (
                    <span className="mx-2 text-[color:var(--color-hairline)]">|</span>
                  )}
                </span>
              ))}
            </div>
          ))}
        </div>
      </section>
>>>>>>> 1762b06e6fb047883a5b5241c4298d657eeffddb
      )}

      {/* Mobile / Tablet Filter Drawer (no Store Pickup) */}
      {mobileFiltersOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="flex-1 bg-black/40"
            onClick={() => setMobileFiltersOpen(false)}
          />
          <div className="flex h-full w-80 max-w-full flex-col bg-[#FFFFFF] shadow-xl">
            <div className="flex items-center justify-between border-b border-[color:var(--color-hairline)] px-5 py-4">
              <span className="text-[12px] font-semibold uppercase tracking-[0.12em] text-[#003049]">
                Filters{activeFilterCount > 0 ? ` (${activeFilterCount})` : ''}
              </span>
              <div className="flex items-center gap-3">
                {activeFilterCount > 0 && (
                  <button
                    type="button"
                    onClick={clearAllFilters}
                    className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#003049] underline underline-offset-4"
                  >
                    Clear all
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setMobileFiltersOpen(false)}
                  aria-label="Close filters"
                >
                  <X className="h-5 w-5 text-[#003049]" />
                </button>
              </div>
            </div>
            <div className="flex-1 divide-y divide-[color:var(--color-hairline)] overflow-y-auto px-5 py-2">
              {FILTER_GROUPS.map((group) => {
                const isOpen = !!openMobileGroups[group.id];
                const selected = selectedFilters[group.id] || [];
                return (
                  <div key={group.id} className="py-3.5">
                    <button
                      type="button"
                      onClick={() =>
                        setOpenMobileGroups((prev) => ({
                          ...prev,
                          [group.id]: !prev[group.id],
                        }))
                      }
                      className="flex w-full items-center justify-between text-left text-[13.5px] font-medium text-[#003049]"
                    >
                      <span>
                        {group.label}
                        {selected.length > 0 ? ` (${selected.length})` : ''}
                      </span>
                      <ChevronDown
                        className={`h-4 w-4 text-[#003049]/60 transition-transform duration-200 ${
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
                              className="flex cursor-pointer items-center gap-2.5 text-[13px] text-[#000000]"
                            >
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={() => toggleFilter(group.id, opt)}
                                className="h-4 w-4 rounded-[3px] border-[color:var(--color-hairline)] accent-[#003049]"
                              />
                              <span className={checked ? 'font-medium text-[#003049]' : ''}>
                                {opt}
                              </span>
                            </label>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
            <div className="border-t border-[color:var(--color-hairline)] p-4">
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(false)}
                className="w-full rounded-full bg-[#003049] px-5 py-3 text-[12px] font-semibold uppercase tracking-[0.08em] text-[#FFFFFF]"
              >
                Show {filteredItems.length} {filteredItems.length === 1 ? 'Piece' : 'Pieces'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
