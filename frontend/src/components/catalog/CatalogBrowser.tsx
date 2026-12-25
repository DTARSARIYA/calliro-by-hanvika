import { useCallback, useEffect, useState } from 'react';
import { ChevronDown, Search, SlidersHorizontal, X } from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { ProductCard } from '@/components/catalog/ProductCard';
import { ProductGridSkeleton } from '@/components/ui/Skeletons';
import { Button } from '@/components/ui/Button';
import type { CatalogFacets, ProductListItem } from '@/types';

interface CatalogBrowserProps {
  initialCategory?: string;
  initialQuery?: string;
  initialPurity?: string;
  initialShape?: string;
  initialMinPrice?: string;
  initialMaxPrice?: string;
  initialSort?: string;
  introImage?: string;
  heading: string;
  subheading?: string;
}

const DEFAULT_PURITIES = ['9KT', '14K', '18K', '22K'];

export function CatalogBrowser({
  initialCategory = '',
  initialQuery = '',
  initialPurity = '',
  initialShape = '',
  initialMinPrice = '',
  initialMaxPrice = '',
  initialSort = 'featured',
  introImage,
  heading,
  subheading,
}: CatalogBrowserProps) {
  const [products, setProducts] = useState<ProductListItem[]>([]);
  const [facets, setFacets] = useState<CatalogFacets>({
    purities: DEFAULT_PURITIES,
    shapes: [],
    occasions: [],
    caratRange: { min: null, max: null },
  });
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);

  // Filter state
  const [query, setQuery] = useState(initialQuery);
  const [selectedPurities, setSelectedPurities] = useState<string[]>(
    initialPurity ? [initialPurity.toUpperCase()] : []
  );
  const [selectedShapes, setSelectedShapes] = useState<string[]>(
    initialShape ? [initialShape] : []
  );
  const [occasion, setOccasion] = useState('');
  const [minPrice, setMinPrice] = useState(initialMinPrice);
  const [maxPrice, setMaxPrice] = useState(initialMaxPrice);
  const [minCarat, setMinCarat] = useState('');
  const [maxCarat, setMaxCarat] = useState('');
  const [readyToShip, setReadyToShip] = useState(false);
  const [sort, setSort] = useState(initialSort || 'featured');

  const fetchProducts = useCallback(async () => {
    setLoading(true);
    setError(null);
    const params = new URLSearchParams();
    if (initialCategory) params.set('category', initialCategory);
    if (query.trim()) params.set('q', query.trim());
    if (selectedPurities.length > 0) params.set('purity', selectedPurities.join(','));
    if (selectedShapes.length > 0) params.set('shape', selectedShapes.join(','));
    if (occasion) params.set('occasion', occasion);
    if (minPrice) params.set('minPrice', minPrice);
    if (maxPrice) params.set('maxPrice', maxPrice);
    if (minCarat) params.set('minCarat', minCarat);
    if (maxCarat) params.set('maxCarat', maxCarat);
    if (readyToShip) params.set('readyToShip', 'true');
    if (sort) params.set('sort', sort);
    params.set('limit', '24');

    try {
      const res = await apiFetch<ProductListItem[]>(`/products?${params.toString()}`);
      setProducts(res.data);
      const meta = res.meta as { total?: number; facets?: CatalogFacets } | undefined;
      setTotal(meta?.total ?? res.data.length);
      if (meta?.facets) {
        setFacets({
          purities: meta.facets.purities.length > 0 ? meta.facets.purities : DEFAULT_PURITIES,
          shapes: meta.facets.shapes,
          occasions: meta.facets.occasions,
          caratRange: meta.facets.caratRange,
        });
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load products.');
      setProducts([]);
    } finally {
      setLoading(false);
    }
  }, [
    initialCategory,
    query,
    selectedPurities,
    selectedShapes,
    occasion,
    minPrice,
    maxPrice,
    minCarat,
    maxCarat,
    readyToShip,
    sort,
  ]);

  useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);

  function toggleValue(list: string[], value: string, setter: (v: string[]) => void) {
    setter(list.includes(value) ? list.filter((i) => i !== value) : [...list, value]);
  }

  function clearFilters() {
    setQuery(initialQuery);
    setSelectedPurities([]);
    setSelectedShapes([]);
    setOccasion('');
    setMinPrice('');
    setMaxPrice('');
    setMinCarat('');
    setMaxCarat('');
    setReadyToShip(false);
    setSort('featured');
  }

  const activeFilterCount =
    selectedPurities.length +
    selectedShapes.length +
    (occasion ? 1 : 0) +
    (minPrice ? 1 : 0) +
    (maxPrice ? 1 : 0) +
    (minCarat ? 1 : 0) +
    (maxCarat ? 1 : 0) +
    (readyToShip ? 1 : 0);

  const moreFilterCount =
    selectedShapes.length +
    (occasion ? 1 : 0) +
    (minPrice ? 1 : 0) +
    (maxPrice ? 1 : 0) +
    (minCarat ? 1 : 0) +
    (maxCarat ? 1 : 0);

  const purityChoices = [...new Set([...facets.purities, '9KT'])];

  const mobileFilterPanel = (
    <div className="space-y-6">
      <div>
        <label className="mb-2 block text-[11px] font-semibold uppercase tracking-[0.12em] text-stone">
          Keyword
        </label>
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Name, SKU, shape..."
          className="w-full rounded-sm border border-hairline bg-ivory px-3 py-2 text-xs text-ink focus:border-heritage focus:outline-none"
        />
      </div>

      <label className="flex cursor-pointer items-center gap-2.5 text-xs text-ink">
        <input
          type="checkbox"
          checked={readyToShip}
          onChange={(e) => setReadyToShip(e.target.checked)}
          className="h-4 w-4 accent-heritage"
        />
        <span>Ready to Ship only</span>
      </label>

      <div>
        <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-stone">
          Metal Purity
        </p>
        <div className="flex flex-wrap gap-2">
          {purityChoices.map((p) => {
            const active = selectedPurities.includes(p);
            return (
              <button
                key={p}
                type="button"
                onClick={() => toggleValue(selectedPurities, p, setSelectedPurities)}
                aria-pressed={active}
                className={`rounded-sm border px-3 py-1.5 text-xs font-medium transition-colors ${
                  active
                    ? 'border-heritage bg-heritage text-ivory'
                    : 'border-hairline bg-surface text-ink hover:border-heritage'
                }`}
              >
                {p}
              </button>
            );
          })}
        </div>
      </div>

      {facets.shapes.length > 0 && (
        <div>
          <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-stone">
            Diamond Shape
          </p>
          <div className="flex flex-wrap gap-2">
            {facets.shapes.map((s) => {
              const active = selectedShapes.includes(s);
              return (
                <button
                  key={s}
                  type="button"
                  onClick={() => toggleValue(selectedShapes, s, setSelectedShapes)}
                  aria-pressed={active}
                  className={`rounded-sm border px-2.5 py-1.5 text-xs transition-colors ${
                    active
                      ? 'border-heritage bg-heritage text-ivory'
                      : 'border-hairline bg-surface text-ink hover:border-heritage'
                  }`}
                >
                  {s}
                </button>
              );
            })}
          </div>
        </div>
      )}

      <div>
        <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-stone">
          Diamond Carat
        </p>
        <div className="grid grid-cols-2 gap-2">
          <input
            type="number"
            step="0.05"
            min="0"
            value={minCarat}
            onChange={(e) => setMinCarat(e.target.value)}
            placeholder="Min ct"
            className="w-full rounded-sm border border-hairline bg-ivory px-2.5 py-2 text-xs text-ink focus:border-heritage focus:outline-none"
          />
          <input
            type="number"
            step="0.05"
            min="0"
            value={maxCarat}
            onChange={(e) => setMaxCarat(e.target.value)}
            placeholder="Max ct"
            className="w-full rounded-sm border border-hairline bg-ivory px-2.5 py-2 text-xs text-ink focus:border-heritage focus:outline-none"
          />
        </div>
      </div>

      <div>
        <p className="mb-1 text-[11px] font-semibold uppercase tracking-[0.12em] text-stone">
          Price (INR ₹)
        </p>
        <div className="grid grid-cols-2 gap-2">
          <input
            type="number"
            min="0"
            value={minPrice}
            onChange={(e) => setMinPrice(e.target.value)}
            placeholder="Min ₹"
            className="w-full rounded-sm border border-hairline bg-ivory px-2.5 py-2 text-xs text-ink focus:border-heritage focus:outline-none"
          />
          <input
            type="number"
            min="0"
            value={maxPrice}
            onChange={(e) => setMaxPrice(e.target.value)}
            placeholder="Max ₹"
            className="w-full rounded-sm border border-hairline bg-ivory px-2.5 py-2 text-xs text-ink focus:border-heritage focus:outline-none"
          />
        </div>
      </div>

      {facets.occasions.length > 0 && (
        <div>
          <label className="mb-2 block text-[11px] font-semibold uppercase tracking-[0.12em] text-stone">
            Occasion
          </label>
          <select
            value={occasion}
            onChange={(e) => setOccasion(e.target.value)}
            className="w-full rounded-sm border border-hairline bg-ivory px-3 py-2 text-xs text-ink focus:border-heritage focus:outline-none"
          >
            <option value="">All Occasions</option>
            {facets.occasions.map((occ) => (
              <option key={occ} value={occ}>
                {occ}
              </option>
            ))}
          </select>
        </div>
      )}
    </div>
  );

  return (
    <div>
      {/* Clean Category Intro Banner */}
      <section className={`mb-7 grid overflow-hidden rounded-sm border border-hairline bg-[#f4f0eb] ${introImage ? 'md:grid-cols-[1.2fr_0.8fr]' : ''}`}>
        <div className="flex flex-col justify-center px-6 py-7 sm:px-9 sm:py-9">
          <h1 className="font-display text-3xl font-medium leading-tight text-ink sm:text-4xl">{heading}</h1>
          {subheading && <p className="mt-2 max-w-2xl text-xs leading-relaxed text-stone sm:text-sm">{subheading}</p>}
          <div className="mt-5 flex flex-wrap gap-x-5 gap-y-2 border-t border-ink/10 pt-4 text-[10px] uppercase tracking-[0.09em] text-ink">
            <span>Insured shipping</span>
            <span>•</span>
            <span>Certified diamonds</span>
            <span>•</span>
            <span>Easy assistance</span>
          </div>
        </div>
        {introImage && (
          <div className="hidden h-[220px] overflow-hidden md:block">
            <img src={introImage} alt={heading} className="h-full w-full object-cover object-center" />
          </div>
        )}
      </section>

      {/* Horizontal Filter Bar (Desktop + Tablet) */}
      <div className="mb-6 rounded-sm border border-hairline bg-surface">
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-5">
          {/* Mobile filter trigger */}
          <div className="flex items-center gap-3 lg:hidden">
            <button
              type="button"
              onClick={() => setMobileFiltersOpen(true)}
              className="inline-flex h-9 items-center gap-1.5 rounded-sm border border-hairline bg-ivory px-3 text-[11px] font-medium uppercase tracking-[0.08em] text-ink"
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              Filters {activeFilterCount > 0 ? `(${activeFilterCount})` : ''}
            </button>
            <span className="tabular-nums text-xs text-stone">
              {total} {total === 1 ? 'item' : 'items'}
            </span>
          </div>

          {/* Desktop horizontal controls */}
          <div className="hidden flex-1 flex-wrap items-center gap-2.5 lg:flex">
            {/* Search keyword */}
            <div className="relative w-52">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-stone" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search name, SKU..."
                className="h-9 w-full rounded-sm border border-hairline bg-ivory pl-8 pr-3 text-xs text-ink placeholder:text-stone/75 focus:border-heritage focus:outline-none"
              />
            </div>

            {/* Metal Purity chips inline */}
            <div className="flex items-center gap-1.5">
              {purityChoices.map((p) => {
                const active = selectedPurities.includes(p);
                return (
                  <button
                    key={p}
                    type="button"
                    onClick={() => toggleValue(selectedPurities, p, setSelectedPurities)}
                    aria-pressed={active}
                    className={`h-9 rounded-sm border px-3 text-[11px] font-medium transition-colors ${
                      active
                        ? 'border-heritage bg-heritage text-ivory'
                        : 'border-hairline bg-surface text-ink hover:border-heritage'
                    }`}
                  >
                    {p}
                  </button>
                );
              })}
            </div>

            {/* Ready to Ship toggle pill */}
            <button
              type="button"
              onClick={() => setReadyToShip((v) => !v)}
              aria-pressed={readyToShip}
              className={`h-9 rounded-sm border px-3 text-[11px] font-medium transition-colors ${
                readyToShip
                  ? 'border-heritage bg-heritage text-ivory'
                  : 'border-hairline bg-surface text-ink hover:border-heritage'
              }`}
            >
              Ready to Ship
            </button>

            {/* Expandable More Filters button */}
            <button
              type="button"
              onClick={() => setMoreOpen((v) => !v)}
              className={`inline-flex h-9 items-center gap-1.5 rounded-sm border px-3 text-[11px] font-medium transition-colors ${
                moreOpen || moreFilterCount > 0
                  ? 'border-heritage bg-ivory text-heritage'
                  : 'border-hairline bg-surface text-ink hover:border-heritage'
              }`}
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              More Filters{moreFilterCount > 0 ? ` (${moreFilterCount})` : ''}
              <ChevronDown className={`h-3.5 w-3.5 transition-transform ${moreOpen ? 'rotate-180' : ''}`} />
            </button>

            {activeFilterCount > 0 && (
              <button
                type="button"
                onClick={clearFilters}
                className="text-[11px] font-medium text-heritage underline underline-offset-4 hover:text-ink"
              >
                Clear All
              </button>
            )}
          </div>

          {/* Right side: Count + Sort */}
          <div className="flex items-center gap-4">
            <span className="hidden tabular-nums text-xs text-stone lg:inline">
              {total} {total === 1 ? 'item' : 'items'}
            </span>
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value)}
              aria-label="Sort products"
              className="h-9 rounded-sm border border-hairline bg-ivory px-3 text-[11px] font-medium uppercase tracking-[0.06em] text-ink focus:border-heritage focus:outline-none"
            >
              <option value="featured">Sort: Featured</option>
              <option value="newest">Sort: Newest</option>
              <option value="carat_desc">Sort: Carat High to Low</option>
              <option value="price_asc">Sort: Price Low to High</option>
              <option value="price_desc">Sort: Price High to Low</option>
            </select>
          </div>
        </div>

        {/* Expandable Horizontal Secondary Filters Row */}
        {moreOpen && (
          <div className="hidden grid-cols-1 gap-4 border-t border-hairline bg-ivory/45 px-5 py-4 lg:grid lg:grid-cols-4">
            {/* Carat Range */}
            <div>
              <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-stone">
                Diamond Carat
              </p>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="number"
                  step="0.05"
                  min="0"
                  value={minCarat}
                  onChange={(e) => setMinCarat(e.target.value)}
                  placeholder="Min ct"
                  className="h-9 w-full rounded-sm border border-hairline bg-surface px-2.5 text-xs text-ink focus:border-heritage focus:outline-none"
                />
                <input
                  type="number"
                  step="0.05"
                  min="0"
                  value={maxCarat}
                  onChange={(e) => setMaxCarat(e.target.value)}
                  placeholder="Max ct"
                  className="h-9 w-full rounded-sm border border-hairline bg-surface px-2.5 text-xs text-ink focus:border-heritage focus:outline-none"
                />
              </div>
            </div>

            {/* Price Range */}
            <div>
              <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-stone">
                Price (INR ₹)
              </p>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="number"
                  min="0"
                  value={minPrice}
                  onChange={(e) => setMinPrice(e.target.value)}
                  placeholder="Min ₹"
                  className="h-9 w-full rounded-sm border border-hairline bg-surface px-2.5 text-xs text-ink focus:border-heritage focus:outline-none"
                />
                <input
                  type="number"
                  min="0"
                  value={maxPrice}
                  onChange={(e) => setMaxPrice(e.target.value)}
                  placeholder="Max ₹"
                  className="h-9 w-full rounded-sm border border-hairline bg-surface px-2.5 text-xs text-ink focus:border-heritage focus:outline-none"
                />
              </div>
            </div>

            {/* Occasion */}
            <div>
              <label className="mb-1.5 block text-[10px] font-semibold uppercase tracking-[0.12em] text-stone">
                Occasion
              </label>
              <select
                value={occasion}
                onChange={(e) => setOccasion(e.target.value)}
                className="h-9 w-full rounded-sm border border-hairline bg-surface px-3 text-xs text-ink focus:border-heritage focus:outline-none"
              >
                <option value="">All Occasions</option>
                {facets.occasions.map((occ) => (
                  <option key={occ} value={occ}>
                    {occ}
                  </option>
                ))}
              </select>
            </div>

            {/* Diamond Shape */}
            <div>
              <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-stone">
                Diamond Shape
              </p>
              {facets.shapes.length > 0 ? (
                <div className="flex flex-wrap gap-1.5">
                  {facets.shapes.map((s) => {
                    const active = selectedShapes.includes(s);
                    return (
                      <button
                        key={s}
                        type="button"
                        onClick={() => toggleValue(selectedShapes, s, setSelectedShapes)}
                        aria-pressed={active}
                        className={`rounded-sm border px-2.5 py-1 text-[11px] transition-colors ${
                          active
                            ? 'border-heritage bg-heritage text-ivory'
                            : 'border-hairline bg-surface text-ink hover:border-heritage'
                        }`}
                      >
                        {s}
                      </button>
                    );
                  })}
                </div>
              ) : (
                <p className="pt-2 text-[11px] text-stone">Shapes populate once products are published.</p>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Full-Width Product Grid / Empty State */}
      {loading ? (
        <ProductGridSkeleton count={4} />
      ) : error ? (
        <div className="rounded-sm border border-crimson/40 bg-[#FAEEEE] p-6 text-sm text-crimson">
          {error}
        </div>
      ) : products.length === 0 ? (
        <div className="rounded-sm border border-dashed border-hairline bg-surface/60 px-6 py-20 text-center">
          <p className="font-display text-3xl text-ink">No designs to show just yet</p>
          <p className="mx-auto mt-2 max-w-md text-xs text-stone">
            New pieces will appear here automatically when they are published from the Calliro Admin Panel.
          </p>
          {activeFilterCount > 0 || query.trim() ? (
            <Button variant="outline" onClick={clearFilters} className="mt-6">
              Clear filters
            </Button>
          ) : null}
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-3 lg:grid-cols-4 lg:gap-x-6">
          {products.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      )}

      {/* Mobile Filter Drawer */}
      {mobileFiltersOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="anim-backdrop flex-1 bg-ink/40" onClick={() => setMobileFiltersOpen(false)} />
          <div className="anim-drawer-left flex h-full w-80 max-w-full flex-col bg-surface shadow-xl">
            <div className="flex items-center justify-between border-b border-hairline px-5 py-4">
              <span className="text-xs font-semibold uppercase tracking-[0.14em] text-ink">
                Filter Jewelry
              </span>
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(false)}
                aria-label="Close filters"
              >
                <X className="h-5 w-5 text-ink" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-5">{mobileFilterPanel}</div>
            <div className="border-t border-hairline p-4">
              <Button
                variant="primary"
                onClick={() => setMobileFiltersOpen(false)}
                className="w-full"
              >
                View {total} Results
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
