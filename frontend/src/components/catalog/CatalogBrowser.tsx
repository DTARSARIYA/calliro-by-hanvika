import { useCallback, useEffect, useState } from 'react';
import { SlidersHorizontal, X } from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { ProductCard } from '@/components/catalog/ProductCard';
import { Button } from '@/components/ui/Button';
import type { CatalogFacets, ProductListItem } from '@/types';

interface CatalogBrowserProps {
  initialCategory?: string;
  initialQuery?: string;
  initialPurity?: string;
  introImage?: string;
  heading: string;
  subheading?: string;
}

const DEFAULT_PURITIES = ['9KT', '14K', '18K', '22K'];

export function CatalogBrowser({
  initialCategory = '',
  initialQuery = '',
  initialPurity = '',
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

  // Filter state
  const [query, setQuery] = useState(initialQuery);
  const [selectedPurities, setSelectedPurities] = useState<string[]>(
    initialPurity ? [initialPurity.toUpperCase()] : []
  );
  const [selectedShapes, setSelectedShapes] = useState<string[]>([]);
  const [occasion, setOccasion] = useState('');
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [minCarat, setMinCarat] = useState('');
  const [maxCarat, setMaxCarat] = useState('');
  const [readyToShip, setReadyToShip] = useState(false);
  const [sort, setSort] = useState('featured');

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

  const purityChoices = [...new Set([...facets.purities, '9KT'])];

  const filterPanel = (
    <div className="space-y-6">
      <div className="flex items-center justify-between border-b border-hairline pb-3">
        <span className="text-[11px] font-semibold uppercase tracking-[0.16em] text-ink">
          Filters {activeFilterCount > 0 ? `(${activeFilterCount})` : ''}
        </span>
        {activeFilterCount > 0 && (
          <button
            type="button"
            onClick={clearFilters}
            className="text-[11px] font-medium text-champagne-dark hover:underline"
          >
            Clear All
          </button>
        )}
      </div>

      {/* Keyword */}
      <div>
        <label className="mb-2 block text-[11px] font-semibold uppercase tracking-[0.12em] text-stone">
          Keyword
        </label>
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Name, SKU, shape..."
          className="w-full rounded-sm border border-hairline bg-ivory px-3 py-2 text-xs text-ink focus:border-champagne focus:outline-none"
        />
      </div>

      {/* Ready to ship */}
      <label className="flex cursor-pointer items-center gap-2.5 text-xs text-ink">
        <input
          type="checkbox"
          checked={readyToShip}
          onChange={(e) => setReadyToShip(e.target.checked)}
          className="h-4 w-4 accent-heritage"
        />
        <span>Ready to Ship only</span>
      </label>

      {/* Metal Purity */}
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
                    : 'border-hairline bg-surface text-ink hover:border-champagne'
                }`}
              >
                {p}
              </button>
            );
          })}
        </div>
      </div>

      {/* Diamond Shape */}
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
                      : 'border-hairline bg-surface text-ink hover:border-champagne'
                  }`}
                >
                  {s}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Carat Range */}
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
            className="w-full rounded-sm border border-hairline bg-ivory px-2.5 py-2 text-xs text-ink focus:border-champagne focus:outline-none"
          />
          <input
            type="number"
            step="0.05"
            min="0"
            value={maxCarat}
            onChange={(e) => setMaxCarat(e.target.value)}
            placeholder="Max ct"
            className="w-full rounded-sm border border-hairline bg-ivory px-2.5 py-2 text-xs text-ink focus:border-champagne focus:outline-none"
          />
        </div>
      </div>

      {/* Price Range INR */}
      <div>
        <p className="mb-1 text-[11px] font-semibold uppercase tracking-[0.12em] text-stone">
          Price (INR ₹)
        </p>
        <p className="mb-2 text-[10px] text-stone/80">
          Applies once live client pricing is approved.
        </p>
        <div className="grid grid-cols-2 gap-2">
          <input
            type="number"
            min="0"
            value={minPrice}
            onChange={(e) => setMinPrice(e.target.value)}
            placeholder="Min ₹"
            className="w-full rounded-sm border border-hairline bg-ivory px-2.5 py-2 text-xs text-ink focus:border-champagne focus:outline-none"
          />
          <input
            type="number"
            min="0"
            value={maxPrice}
            onChange={(e) => setMaxPrice(e.target.value)}
            placeholder="Max ₹"
            className="w-full rounded-sm border border-hairline bg-ivory px-2.5 py-2 text-xs text-ink focus:border-champagne focus:outline-none"
          />
        </div>
      </div>

      {/* Occasion */}
      {facets.occasions.length > 0 && (
        <div>
          <label className="mb-2 block text-[11px] font-semibold uppercase tracking-[0.12em] text-stone">
            Occasion
          </label>
          <select
            value={occasion}
            onChange={(e) => setOccasion(e.target.value)}
            className="w-full rounded-sm border border-hairline bg-ivory px-3 py-2 text-xs text-ink focus:border-champagne focus:outline-none"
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
      {/* Header bar */}
      <section className={`mb-7 grid overflow-hidden bg-[#f4f0eb] sm:mb-9 ${introImage ? 'md:grid-cols-[1.15fr_0.85fr]' : ''}`}>
        <div className="flex flex-col justify-center px-5 py-7 sm:px-8 sm:py-9">
          <h1 className="font-display text-3xl font-medium leading-tight text-ink sm:text-4xl">{heading}</h1>
          {subheading && <p className="mt-2 max-w-2xl text-xs leading-relaxed text-stone sm:text-sm">{subheading}</p>}
          <div className="mt-5 flex flex-wrap gap-x-5 gap-y-2 border-t border-ink/10 pt-4 text-[9px] uppercase tracking-[0.07em] text-ink sm:text-[10px]">
            <span className="inline-flex items-center gap-1.5">Insured shipping</span>
            <span className="inline-flex items-center gap-1.5">Certified diamonds</span>
            <span className="inline-flex items-center gap-1.5">Easy assistance</span>
          </div>
        </div>
        {introImage && (
          <div className="hidden min-h-[205px] overflow-hidden md:block">
            <img src={introImage} alt="" className="h-full w-full object-cover" />
          </div>
        )}
      </section>

      <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-hairline pb-4">
        <div className="flex items-center gap-3">
          <span className="tabular-nums text-xs text-stone">
            {total} {total === 1 ? 'item' : 'items'}
          </span>
          <button
            type="button"
            onClick={() => setMobileFiltersOpen(true)}
            className="inline-flex items-center gap-1.5 text-[10px] font-medium uppercase tracking-[0.1em] text-ink lg:hidden"
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            Filters {activeFilterCount > 0 ? `(${activeFilterCount})` : ''}
          </button>
        </div>
        <select
          value={sort}
          onChange={(e) => setSort(e.target.value)}
          aria-label="Sort products"
          className="border-0 bg-transparent py-1 text-[10px] font-medium uppercase tracking-[0.08em] text-ink focus:outline-none"
        >
          <option value="featured">Sort: Featured</option>
          <option value="newest">Sort: Newest</option>
          <option value="carat_desc">Sort: Carat High to Low</option>
          <option value="price_asc">Sort: Price Low to High</option>
          <option value="price_desc">Sort: Price High to Low</option>
        </select>
      </div>

      {/* Main Layout */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-4 lg:gap-8">
        <aside className="hidden border-t border-hairline bg-white py-4 lg:block lg:self-start">
          {filterPanel}
        </aside>

        <div className="lg:col-span-3">
          {loading ? (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-5 2xl:grid-cols-4">
              {[1, 2, 3].map((n) => (
                <div key={n} className="aspect-square animate-pulse bg-[#f2f0ed]" />
              ))}
            </div>
          ) : error ? (
            <div className="border border-crimson/40 bg-[#FAEEEE] p-6 text-sm text-crimson">
              {error}
            </div>
          ) : products.length === 0 ? (
            <div className="border-t border-hairline px-4 py-16 text-center">
              <p className="font-display text-2xl text-ink">No designs to show just yet</p>
              <p className="mt-2 text-xs text-stone">New pieces will appear here when they are available in the Calliro collection.</p>
              <Button variant="outline" onClick={clearFilters} className="mt-5">
                Clear filters
              </Button>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-x-3 gap-y-7 sm:grid-cols-3 sm:gap-x-5 2xl:grid-cols-4">
              {products.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Mobile Filter Drawer */}
      {mobileFiltersOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="flex-1 bg-ink/40"
            onClick={() => setMobileFiltersOpen(false)}
          />
          <div className="flex h-full w-80 max-w-full flex-col bg-surface shadow-xl">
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
            <div className="flex-1 overflow-y-auto p-5">{filterPanel}</div>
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
