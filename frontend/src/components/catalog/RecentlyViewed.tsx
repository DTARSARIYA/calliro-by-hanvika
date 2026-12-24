import { useEffect, useState } from 'react';
import Link from '@/compat/link';
import { getCategoryImage } from '@/lib/assets';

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
      <div className="grid grid-cols-2 gap-5 lg:grid-cols-4">
        {items.map((item) => (
          <Link key={item.slug} href={`/products/${item.slug}`} className="group block">
            <div className="aspect-[4/5] overflow-hidden border border-hairline bg-surface">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={item.imageUrl || getCategoryImage(item.categorySlug)}
                alt={item.name}
                loading="lazy"
                className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
              />
            </div>
            <p className="mt-2.5 text-[10px] uppercase tracking-[0.14em] text-stone">
              {item.categoryName}
            </p>
            <p className="font-display text-lg text-ink group-hover:text-heritage">{item.name}</p>
          </Link>
        ))}
      </div>
    </section>
  );
}
