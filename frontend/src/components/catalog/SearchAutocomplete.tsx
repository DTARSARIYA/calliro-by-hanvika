import { useEffect, useRef, useState } from 'react';
import Link from '@/compat/link';
import { useRouter } from '@/compat/navigation';
import { Search, X } from 'lucide-react';
import { Skeleton } from '@/components/ui/Skeleton';
import { apiFetch } from '@/lib/api';
import type { AutocompleteResult } from '@/types';

export function SearchAutocomplete({ className = '' }: { className?: string }) {
  const router = useRouter();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<AutocompleteResult | null>(null);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const wrapperRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      setResults(null);
      setLoading(false);
      setError(null);
      return;
    }

    const timer = setTimeout(async () => {
      setLoading(true);
      setError(null);
      try {
        const res = await apiFetch<AutocompleteResult>(
          `/search/autocomplete?q=${encodeURIComponent(trimmed)}`
        );
        setResults(res.data);
        setOpen(true);
      } catch {
        setResults(null);
        setError('Search is temporarily unavailable. Please try again.');
        setOpen(true);
      } finally {
        setLoading(false);
      }
    }, 220);

    return () => clearTimeout(timer);
  }, [query]);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = query.trim();
    if (!trimmed) return;
    setOpen(false);
    router.push(`/search?q=${encodeURIComponent(trimmed)}`);
  }

  return (
    <div ref={wrapperRef} className={`relative ${className}`}>
      <form onSubmit={handleSubmit} className="relative flex items-center">
        <Search className="pointer-events-none absolute left-3 h-4 w-4 text-stone" />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onFocus={() => {
            if (results) setOpen(true);
          }}
          placeholder="Search solitaires, 18K, oval..."
          aria-label="Search jewelry"
          className="w-full rounded-sm border border-hairline bg-ivory py-2 pl-9 pr-8 text-xs text-ink placeholder:text-stone/70 transition-colors hover:border-heritage/40 focus:border-champagne focus:outline-none"
        />
        {query && (
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setResults(null);
              setError(null);
              setOpen(false);
            }}
            aria-label="Clear search"
            className="absolute right-2.5 text-stone hover:text-ink"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        )}
      </form>

      {open && (loading || results || error) && (
        <div className="absolute left-0 right-0 top-full z-50 mt-1.5 max-h-96 overflow-y-auto rounded-sm border border-hairline bg-surface shadow-lg">
          {loading ? (
            <div role="status" aria-busy="true" className="space-y-2.5 p-3">
              <span className="sr-only">Searching...</span>
              {[1, 2, 3].map((n) => (
                <div key={n} className="flex items-center gap-3">
                  <Skeleton className="h-9 w-9 shrink-0" />
                  <div className="flex-1 space-y-1.5">
                    <Skeleton className="h-3 w-3/4" />
                    <Skeleton className="h-2.5 w-1/3" />
                  </div>
                </div>
              ))}
            </div>
          ) : error ? (
            <p role="status" className="px-4 py-3 text-xs text-crimson">{error}</p>
          ) : results && results.categories.length === 0 && results.products.length === 0 ? (
            <p className="px-4 py-3 text-xs text-stone">No matches found for “{query}”.</p>
          ) : (
            <div className="divide-y divide-hairline">
              {results && results.categories.length > 0 && (
                <div className="p-2">
                  <p className="px-2 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-stone">
                    Categories
                  </p>
                  {results.categories.map((cat) => (
                    <Link
                      key={cat.slug}
                      href={`/jewelry/${cat.slug}`}
                      onClick={() => setOpen(false)}
                      className="block rounded-sm px-2 py-1.5 text-xs text-ink hover:bg-ivory"
                    >
                      {cat.name}
                    </Link>
                  ))}
                </div>
              )}

              {results && results.products.length > 0 && (
                <div className="p-2">
                  <p className="px-2 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-stone">
                    Products
                  </p>
                  {results.products.map((prod) => (
                    <Link
                      key={prod.slug}
                      href={`/products/${prod.slug}`}
                      onClick={() => setOpen(false)}
                      className="flex items-center justify-between gap-2 rounded-sm px-2 py-1.5 text-xs hover:bg-ivory"
                    >
                      <span className="truncate text-ink">{prod.name}</span>
                      <span className="shrink-0 text-[10px] uppercase tracking-[0.08em] text-stone">
                        {prod.categoryName}
                      </span>
                    </Link>
                  ))}
                </div>
              )}

              <button
                type="button"
                onClick={handleSubmit}
                className="w-full px-4 py-2.5 text-left text-[11px] font-semibold uppercase tracking-[0.12em] text-champagne-dark hover:bg-ivory"
              >
                View all results for “{query.trim()}” →
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
