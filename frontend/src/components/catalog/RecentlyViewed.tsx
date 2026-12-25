import { useEffect, useState } from 'react';
import { ProductCard } from '@/components/catalog/ProductCard';
import type { ProductListItem } from '@/types';

interface RecentItem {
  slug: string;
  name: string;
  categorySlug: string;
  categoryName: string;
  imageUrl: string | null;
}

const STORAGE_KEY = 'calliro_recently_viewed';

export function recordRecentlyViewed(item: RecentItem) {
  if (typeof window === 'undefined') return;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const list: RecentItem[] = raw ? JSON.parse(raw) : [];
    const next = [item, ...list.filter((i) => i.slug !== item.slug)].slice(0, 4);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // ignore storage quota errors
  }
}

export function RecentlyViewed({ currentSlug }: { currentSlug: string }) {
  const [items, setItems] = useState<RecentItem[]>([]);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      const list: RecentItem[] = raw ? JSON.parse(raw) : [];
      setItems(list.filter((i) => i.slug !== currentSlug).slice(0, 4));
    } catch {
      setItems([]);
    }
  }, [currentSlug]);

  if (items.length === 0) return null;

  return (
    <section className="border-t border-hairline pt-12">
      <h2 className="mb-6 font-display text-3xl font-normal text-ink">Recently Viewed</h2>
      <div className="grid grid-cols-2 gap-4 sm:gap-5 lg:grid-cols-4 lg:gap-6">
        {items.map((item, idx) => {
          const cardItem: ProductListItem = {
            id: -(idx + 1),
            name: item.name,
            slug: item.slug,
            shortDescription: null,
            category: { name: item.categoryName, slug: item.categorySlug },
            collection: null,
            occasion: null,
            gender: null,
            isReadyToShip: false,
            isFeatured: false,
            isDemo: false,
            status: 'active',
            certifications: { hasIgiCert: false, hasSglCert: false, bisHallmarkCode: null },
            primaryImage: item.imageUrl ? { url: item.imageUrl, altText: item.name } : null,
            defaultVariant: null,
            availablePurities: [],
            availableShapes: [],
            caratRange: null,
            priceBreakup: null,
            displayPricePaise: null,
          };
          return <ProductCard key={item.slug} product={cardItem} variant="compact" />;
        })}
      </div>
    </section>
  );
}
