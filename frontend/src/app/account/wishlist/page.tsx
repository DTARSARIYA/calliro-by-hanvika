import { useCallback, useEffect, useState } from 'react';
import Link from '@/compat/link';
import { Trash2 } from 'lucide-react';
import { Header } from '@/components/layout/Header';
import { Footer } from '@/components/layout/Footer';
import { Container } from '@/components/ui/Container';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { apiFetch } from '@/lib/api';
import { useAuth } from '@/context/AuthContext';

interface WishlistItem {
  id: number;
  productId: number;
  name: string;
  slug: string;
  isDemo: boolean;
  categoryName: string;
}

export default function WishlistPage() {
  const { token, customer, loading } = useAuth();
  const [items, setItems] = useState<WishlistItem[]>([]);

  const loadWishlist = useCallback(async () => {
    if (!token) return;
    const res = await apiFetch<WishlistItem[]>('/account/wishlist', {
      headers: { Authorization: `Bearer ${token}` },
    });
    setItems(res.data);
  }, [token]);

  useEffect(() => {
    loadWishlist();
  }, [loadWishlist]);

  async function remove(productId: number) {
    if (!token) return;
    await apiFetch(`/account/wishlist/${productId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    await loadWishlist();
  }

  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <main className="flex-1 py-12">
        <Container className="max-w-4xl">
          <h1 className="mb-6 font-display text-4xl font-medium text-ink">Saved Wishlist</h1>
          {loading ? (
            <p className="text-sm text-stone">Loading…</p>
          ) : !customer ? (
            <div className="rounded-sm border border-hairline bg-surface p-10 text-center">
              <p className="font-display text-2xl text-ink">Sign in to access your persistent wishlist.</p>
              <Link href="/login" className="mt-4 inline-block"><Button>Sign In</Button></Link>
            </div>
          ) : items.length === 0 ? (
            <div className="rounded-sm border border-dashed border-hairline bg-surface p-10 text-center text-sm text-stone">
              Your wishlist is empty.
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {items.map((item) => (
                <div key={item.id} className="flex items-center justify-between rounded-sm border border-hairline bg-surface p-5">
                  <div>
                    <p className="text-[10px] uppercase tracking-[0.14em] text-stone">{item.categoryName}</p>
                    <Link href={`/products/${item.slug}`} className="font-display text-xl text-ink hover:text-champagne-dark">
                      {item.name}
                    </Link>
                    {item.isDemo && <div className="mt-1"><Badge tone="amber">DEMO DATA</Badge></div>}
                  </div>
                  <button type="button" onClick={() => remove(item.productId)} aria-label="Remove from wishlist" className="text-stone hover:text-crimson">
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </Container>
      </main>
      <Footer />
    </div>
  );
}
