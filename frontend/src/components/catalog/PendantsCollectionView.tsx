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
import { apiFetch, resolveMediaUrl } from '@/lib/api';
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
  bannerSection?: ThemeSection | null;
  gridSection?: ThemeSection | null;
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
    id: 'metalPurity',
    label: 'Metal Purity',
    options: ['14K', '18K', '22K', '9KT'],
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
  bannerSection = null,
  gridSection = null,
}: PendantsCollectionViewProps) {
  const cfg = (gridSection?.config || {}) as {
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
  const showBanner = cfg.showBanner !== false && bannerSection?.visible !== false;
  const bannerImageUrl =
    cfg.bannerImageUrl?.trim() ||
    bannerSection?.mediaUrl?.trim() ||
    '/images/calliro/pendants-discount-banner.png';
  const bannerHeightPx =
    typeof cfg.bannerHeightPx === 'number' && cfg.bannerHeightPx >= 160
      ? Math.min(480, cfg.bannerHeightPx)
      : 240;
  const bannerOverlayOpacity =
    typeof cfg.bannerOverlayOpacity === 'number'
      ? Math.max(0, Math.min(85, cfg.bannerOverlayOpacity))
      : 55;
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

  const isAllJewellery = !category || category.trim() === '';

  const displayTitle =
    cfg.bannerHeadingOverride?.trim() ||
    categoryName ||
    (isAllJewellery
      ? 'All Fine Jewellery'
      : category.replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()));

  const [liveProducts, setLiveProducts] = useState<ProductListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [selectedFilters, setSelectedFilters] = useState<Record<string, string[]>>(() => ({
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
  const heroBannerRef = useRef<HTMLElement | null>(null);
  const heroImgRef = useRef<HTMLImageElement | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mqReduce = window.matchMedia('(prefers-reduced-motion: reduce)');
    let rafId = 0;

    const applyParallax = () => {
      rafId = 0;
      const section = heroBannerRef.current;
      const img = heroImgRef.current;
      if (!section || !img || mqReduce.matches) {
        if (img) img.style.transform = '';
        return;
      }
      const rect = section.getBoundingClientRect();
      const vh = window.innerHeight || 1;
      const centerDist = vh * 0.5 - (rect.top + rect.height * 0.5);
      const maxRange = (vh + rect.height) * 0.5;
      const normalized = Math.max(-1, Math.min(1, centerDist / Math.max(1, maxRange)));
      const y = normalized * 14;
      img.style.transform = `translate3d(0, ${y.toFixed(2)}px, 0) scale(1.06)`;
    };

    const schedule = () => {
      if (rafId !== 0) return;
      rafId = window.requestAnimationFrame(applyParallax);
    };

    applyParallax();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule, { passive: true });
    return () => {
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
      if (rafId !== 0) window.cancelAnimationFrame(rafId);
    };
  }, [showBanner, bannerImageUrl]);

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

    const getProductSearchText = (p: ProductListItem) =>
      `${p.name || ''} ${p.shortDescription || ''} ${p.category?.name || ''} ${p.collection?.name || ''} ${p.occasion || ''}`.toLowerCase();

    const materialTypes = selectedFilters.materialType || [];
    if (materialTypes.length > 0) {
      list = list.filter((p) => {
        const metals = (p.availableMetalTypes || []).join(' ').toLowerCase();
        const defMetal = (p.defaultVariant?.metalType || '').toLowerCase();
        const text = `${metals} ${defMetal} ${getProductSearchText(p)}`;
        return materialTypes.some((mt) => {
          if (mt === 'Platinum & Diamond') return text.includes('platinum');
          if (mt === 'Gold & Colour Diamond') return text.includes('colour') || text.includes('color') || text.includes('fancy');
          if (mt === 'Gold, Diamond & Gemstone') return text.includes('gemstone') || text.includes('emerald') || text.includes('ruby') || text.includes('sapphire');
          if (mt === 'Gold & Diamond') return text.includes('gold') || text.includes('yellow') || text.includes('white') || text.includes('rose');
          return text.includes(mt.toLowerCase());
        });
      });
    }

    const sf = selectedFilters.shopFor || [];
    if (sf.length > 0) {
      list = list.filter((p) => {
        const g = (p.gender || '').toLowerCase();
        if (sf.includes('Unisex') && g === 'unisex') return true;
        if (sf.includes('Kids') && g === 'kids') return true;
        if (sf.includes('Men') && (g === 'men' || g === 'male')) return true;
        if (sf.includes('Women') && (!g || g === 'women' || g === 'female')) return true;
        return false;
      });
    }

    const caratRanges = selectedFilters.caratRange || [];
    if (caratRanges.length > 0) {
      list = list.filter((p) => {
        const minC = p.caratRange?.min ?? p.defaultVariant?.diamondCarat ?? null;
        const maxC = p.caratRange?.max ?? p.defaultVariant?.diamondCarat ?? null;
        if (minC === null || maxC === null) return false;
        return caratRanges.some((range) => {
          if (range === 'Under 0.5 ct') return minC < 0.5;
          if (range === '0.5 - 1.0 ct') return maxC >= 0.5 && minC <= 1.0;
          if (range === 'Above 1.0 ct') return maxC > 1.0;
          return true;
        });
      });
    }

    const shapes = selectedFilters.diamondShapes || [];
    if (shapes.length > 0) {
      list = list.filter((p) => {
        const avail = (p.availableShapes || []).map((s) => s.toLowerCase());
        const defShape = (p.defaultVariant?.diamondShape || '').toLowerCase();
        return shapes.some((s) => {
          const sl = s.toLowerCase();
          return avail.includes(sl) || defShape === sl;
        });
      });
    }

    const purities = selectedFilters.metalPurity || [];
    if (purities.length > 0) {
      list = list.filter((p) => {
        const available = (p.availablePurities || []).map((v) => v.toUpperCase().replace(/KT$/, 'K'));
        const defPurity = (p.defaultVariant?.metalPurity || '').toUpperCase().replace(/KT$/, 'K');
        return purities.some((val) => {
          const norm = val.toUpperCase().replace(/KT$/, 'K');
          return available.includes(norm) || defPurity === norm;
        });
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
    if (sortBy === 'newest') {
      list.sort((a, b) => b.id - a.id);
    }
    if (sortBy === 'oldest') {
      list.sort((a, b) => a.id - b.id);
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

  const rawBannerHeading = bannerSection?.heading?.trim() || '';
  const isGenericSeedHeading = rawBannerHeading.toLowerCase() === 'collection showcase';
  const bannerHeading =
    cfg.bannerHeadingOverride?.trim() ||
    (!isGenericSeedHeading && rawBannerHeading ? rawBannerHeading : displayTitle);
  const bannerBody = cfg.bannerSubtitle?.trim() || bannerSection?.body?.trim() || '';
  const bannerImage = bannerImageUrl;
  const bannerBg = bannerSection?.style?.backgroundColor || undefined;
  const bannerHeadingColor = bannerSection?.style?.headingColor || undefined;

  const gridCfg = (gridSection?.config || {}) as {
    filterLayout?: 'horizontal' | 'vertical';
    gridColumns?: number;
    showItemCount?: boolean;
    showPromoBanner?: boolean;
    promoBannerImage?: string;
    promoBannerHref?: string;
    promoBannerAlt?: string;
    filterLabel?: string;
    clearAllLabel?: string;
    sortLabel?: string;
    emptyButtonLabel?: string;
  };
  const filterLayout = gridCfg.filterLayout === 'vertical' ? 'vertical' : 'horizontal';
  const gridCols = gridCfg.gridColumns === 2 ? 2 : gridCfg.gridColumns === 3 ? 3 : 4;
  const showItemCount = gridCfg.showItemCount ?? showCount;
  const showPromoBanner = gridCfg.showPromoBanner ?? true;
  const filterLabel = gridCfg.filterLabel ?? 'Filters:';
  const clearAllLabel = gridCfg.clearAllLabel ?? 'CLEAR ALL';
  const sortLabel = gridCfg.sortLabel ?? 'Sort by:';
  const emptyButtonLabel = gridCfg.emptyButtonLabel ?? emptyCtaLabel;
  const promoBannerImage = gridCfg.promoBannerImage?.trim() || '/images/calliro/pendants-discount-banner.png';
  const promoBannerHref = gridCfg.promoBannerHref?.trim() || '/appointments';
  const promoBannerAlt = gridCfg.promoBannerAlt?.trim() || 'Special Collection Offer';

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
      {visibleFilterGroups.map((group) => {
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
              className="flex w-full cursor-pointer items-center justify-between text-left text-[13.5px] font-medium text-[#003049]"
            >
              <span>
                {group.label}
                {selected.length > 0 ? ` (${selected.length})` : ''}
              </span>
              <ChevronDown
                className={`h-4 w-4 text-[#003049]/60 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''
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
      ) : (
        <div className="space-y-10">
          <div className={gridColsClass}>
            {firstRowCards.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>

          {showPromoBanner && (
            <div className="overflow-hidden rounded-[12px] border border-[color:var(--color-hairline)] bg-[var(--color-surface-soft)]">
              <Link href={promoBannerHref} className="block">
                <img
                  src={resolveMediaUrl(promoBannerImage)}
                  alt={promoBannerAlt}
                  className="h-[180px] w-full object-cover object-center sm:h-[220px]"
                />
              </Link>
            </div>
          )}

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
    <div className="bg-[#FFFFFF] font-sans text-[#003049]">
      {/* 1. Edge-to-Edge Full-Width Collection Hero Banner with Black Overlay */}
      {showBanner && (
        <section
          ref={heroBannerRef}
          data-section-id={bannerSection?.id || 'col-hero'}
          data-section-type={bannerSection?.type || 'editorial_banner'}
          data-section-label={bannerSection?.label || 'Collection Banner'}
          style={{
            minHeight: `${bannerHeightPx}px`,
            ...(bannerBg ? { backgroundColor: bannerBg } : {}),
          }}
          className="group relative left-1/2 -mt-8 mb-7 flex w-screen -translate-x-1/2 items-center overflow-hidden rounded-none bg-black"
        >
          {/* Full-bleed background image with gentle scroll parallax & slow scale drift */}
          <div className="pointer-events-none absolute inset-0 overflow-hidden transition-transform duration-[2600ms] ease-out group-hover:scale-[1.04] motion-reduce:transition-none">
            <img
              ref={heroImgRef}
              src={resolveMediaUrl(bannerImage)}
              alt={bannerHeading}
              className="absolute inset-0 h-full w-full object-cover object-center will-change-transform"
            />
          </div>

          {/* Configurable black overlay + subtle directional gradient for crisp text contrast */}
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-black"
            style={{ opacity: bannerOverlayOpacity / 100 }}
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-t from-black/45 via-black/15 to-transparent"
          />

          {/* Top hairline accent */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 z-10 h-px bg-gradient-to-r from-transparent via-white/30 to-transparent"
          />

          {/* Foreground text & trust badges aligned inside normal max-width container */}
          <div
            className={`relative z-10 mx-auto flex w-full max-w-7xl flex-col justify-center px-4 py-10 sm:px-6 sm:py-12 lg:px-10 ${
              bannerAlignCenter ? 'items-center text-center' : 'items-start text-left'
            }`}
          >
            <p className="mb-2.5 text-[11px] font-medium uppercase tracking-[0.22em] text-white/70">
              {isAllJewellery ? 'Certified Lab-Grown' : 'Collection'}
            </p>
            <h1
              style={bannerHeadingColor ? { color: bannerHeadingColor } : undefined}
              className="font-display text-[32px] font-normal leading-tight text-white sm:text-[40px]"
            >
              {bannerHeading}
            </h1>
            {bannerBody && (
              <p className="mt-2 max-w-2xl text-[13.5px] leading-relaxed text-white/85">
                {bannerBody}
              </p>
            )}
            <div
              className={`mt-5 flex flex-wrap items-center gap-2.5 text-[12px] text-white/95 sm:gap-3 ${
                bannerAlignCenter ? 'justify-center' : ''
              }`}
            >
              <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3.5 py-1.5 backdrop-blur-sm transition-transform duration-200 hover:-translate-y-0.5 motion-reduce:transition-none">
                <Truck className="h-3.5 w-3.5 text-white" />
                Free &amp; secure shipping
              </span>
              <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3.5 py-1.5 backdrop-blur-sm transition-transform duration-200 hover:-translate-y-0.5 motion-reduce:transition-none">
                <ShieldCheck className="h-3.5 w-3.5 text-white" />
                100% value guarantee
              </span>
              <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3.5 py-1.5 backdrop-blur-sm transition-transform duration-200 hover:-translate-y-0.5 motion-reduce:transition-none">
                <Undo2 className="h-3.5 w-3.5 text-white" />
                15-day Money Back Guarantee
              </span>
            </div>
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
                className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full border border-[#DBE2E6] bg-white px-4 text-[12px] font-medium text-[#002235] lg:hidden"
              >
                <SlidersHorizontal className="h-3.5 w-3.5" />
                {filterLabel.replace(/:$/, '')} {activeFilterCount > 0 ? `(${activeFilterCount})` : ''}
              </button>
            )}

            {showItemCount && (
              <span className="tabular-nums text-[13.5px] font-medium text-[#002235]">
                {filteredItems.length} {filteredItems.length === 1 ? 'item' : 'items'}
              </span>
            )}
          </div>

          {showSort && (
            <div className="flex items-center gap-2">
              <span className="text-[12.5px] text-[#527283]">{sortLabel}</span>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                aria-label="Sort products"
                className="h-9 cursor-pointer rounded-full border border-[#DBE2E6] bg-white px-4 text-[12.5px] font-medium text-[#002235] focus:border-[#003049] focus:outline-none"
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
            {visibleFilterGroups.map((group) => {
              const isOpen = openDropdownId === group.id;
              const selected = selectedFilters[group.id] || [];
              return (
                <div key={group.id} className="relative">
                  <button
                    type="button"
                    onClick={(e) => handleToggleDropdown(group.id, e.currentTarget)}
                    className={`inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full border px-4 text-[12.5px] font-medium transition-colors ${selected.length > 0 || isOpen
                      ? 'border-[#003049] bg-[#F5F8FA] text-[#003049]'
                      : 'border-[#DBE2E6] bg-white text-[#002235] hover:border-[#003049]'
                      }`}
                  >
                    <span>
                      {group.label}
                      {selected.length > 0 ? ` (${selected.length})` : ''}
                    </span>
                    <ChevronDown
                      className={`h-3.5 w-3.5 text-[#527283] transition-transform duration-200 ${isOpen ? 'rotate-180' : ''
                        }`}
                    />
                  </button>

                  {isOpen && (
                    <div
                      className={`absolute top-full z-30 mt-1.5 min-w-[210px] rounded-[16px] border border-[#DBE2E6] bg-white p-3 shadow-lg ${alignRightId === group.id ? 'right-0' : 'left-0'
                        }`}
                    >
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
              {visibleFilterGroups.map((group) => {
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
                        className={`h-4 w-4 text-[#003049]/60 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''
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
