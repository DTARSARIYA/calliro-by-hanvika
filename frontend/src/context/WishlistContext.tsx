import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { createPortal } from 'react-dom';
import { AlertCircle, Check, Heart } from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { useAuth } from '@/context/AuthContext';

export interface WishlistItem {
  id: number;
  productId: number;
  variantId?: number | null;
  name: string;
  slug: string;
  isDemo: boolean;
  occasion?: string | null;
  isReadyToShip?: boolean;
  requiresSizeSelection?: boolean;
  categoryName: string;
  categorySlug?: string;
  imageUrl?: string | null;
  defaultVariantId?: number | null;
  sku?: string;
  metalType?: string;
  metalPurity?: string | null;
  diamondCarat?: number | null;
  diamondShape?: string | null;
  stockQty?: number | null;
  displayPricePaise?: number | null;
  createdAt?: string;
}

type ToastTone = 'success' | 'info' | 'error';

interface ToastState {
  message: string;
  tone: ToastTone;
}

interface WishlistContextValue {
  items: WishlistItem[];
  wishlistedIds: Set<number>;
  loading: boolean;
  pendingIds: Set<number>;
  isWishlisted: (productId: number) => boolean;
  isPending: (productId: number) => boolean;
  refreshWishlist: () => Promise<void>;
  toggleWishlist: (productId: number, variantId?: number | null) => Promise<boolean>;
  removeFromWishlist: (productId: number) => Promise<void>;
  showWishlistToast: (message: string, tone?: ToastTone) => void;
}

const WishlistContext = createContext<WishlistContextValue | null>(null);

export function WishlistProvider({ children }: { children: ReactNode }) {
  const { token, customer } = useAuth();
  const [items, setItems] = useState<WishlistItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [pendingIds, setPendingIds] = useState<Set<number>>(new Set());
  const [toast, setToast] = useState<ToastState | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const showWishlistToast = useCallback((message: string, tone: ToastTone = 'success') => {
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    setToast({ message, tone });
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
      toastTimerRef.current = null;
    }, 2600);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
    };
  }, []);

  const refreshWishlist = useCallback(async () => {
    if (!token || !customer) {
      setItems([]);
      return;
    }
    setLoading(true);
    try {
      const res = await apiFetch<WishlistItem[]>('/account/wishlist', {
        headers: { Authorization: `Bearer ${token}` },
      });
      setItems(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      console.error('Failed to load wishlist:', err);
    } finally {
      setLoading(false);
    }
  }, [token, customer]);

  useEffect(() => {
    if (!token || !customer) {
      setItems([]);
      setPendingIds(new Set());
      return;
    }
    void refreshWishlist();
  }, [token, customer, refreshWishlist]);

  const wishlistedIds = useMemo(
    () => new Set(items.map((item) => item.productId)),
    [items]
  );

  const isWishlisted = useCallback(
    (productId: number) => wishlistedIds.has(productId),
    [wishlistedIds]
  );

  const isPending = useCallback(
    (productId: number) => pendingIds.has(productId),
    [pendingIds]
  );

  const setPending = useCallback((productId: number, busy: boolean) => {
    setPendingIds((prev) => {
      const next = new Set(prev);
      if (busy) next.add(productId);
      else next.delete(productId);
      return next;
    });
  }, []);

  const removeFromWishlist = useCallback(
    async (productId: number) => {
      if (!token) {
        showWishlistToast('Please login to manage your wishlist.', 'error');
        return;
      }
      setPending(productId, true);
      try {
        await apiFetch(`/account/wishlist/${productId}`, {
          method: 'DELETE',
          headers: { Authorization: `Bearer ${token}` },
        });
        setItems((prev) => prev.filter((item) => item.productId !== productId));
        showWishlistToast('Product removed from wishlist', 'info');
      } catch (err) {
        showWishlistToast(
          err instanceof Error ? err.message : 'Unable to remove product from wishlist.',
          'error'
        );
        throw err;
      } finally {
        setPending(productId, false);
      }
    },
    [token, setPending, showWishlistToast]
  );

  const toggleWishlist = useCallback(
    async (productId: number, variantId?: number | null): Promise<boolean> => {
      if (!token) {
        showWishlistToast('Please login to add products to your wishlist.', 'error');
        return false;
      }
      const alreadySaved = wishlistedIds.has(productId);
      setPending(productId, true);
      try {
        if (alreadySaved) {
          await apiFetch(`/account/wishlist/${productId}`, {
            method: 'DELETE',
            headers: { Authorization: `Bearer ${token}` },
          });
          setItems((prev) => prev.filter((item) => item.productId !== productId));
          showWishlistToast('Product removed from wishlist', 'info');
          return false;
        } else {
          await apiFetch('/account/wishlist', {
            method: 'POST',
            headers: { Authorization: `Bearer ${token}` },
            body: JSON.stringify({
              productId,
              ...(variantId ? { variantId } : {}),
            }),
          });
          // Immediately reflect filled state even while refetching full details
          setItems((prev) =>
            prev.some((i) => i.productId === productId)
              ? prev
              : [
                  {
                    id: -productId,
                    productId,
                    variantId: variantId || null,
                    name: '',
                    slug: '',
                    isDemo: false,
                    categoryName: '',
                  },
                  ...prev,
                ]
          );
          showWishlistToast('Product added into wishlist', 'success');
          void refreshWishlist();
          return true;
        }
      } catch (err) {
        showWishlistToast(
          err instanceof Error ? err.message : 'Unable to update wishlist. Please try again.',
          'error'
        );
        throw err;
      } finally {
        setPending(productId, false);
      }
    },
    [token, wishlistedIds, setPending, refreshWishlist, showWishlistToast]
  );

  const value = useMemo<WishlistContextValue>(
    () => ({
      items,
      wishlistedIds,
      loading,
      pendingIds,
      isWishlisted,
      isPending,
      refreshWishlist,
      toggleWishlist,
      removeFromWishlist,
      showWishlistToast,
    }),
    [
      items,
      wishlistedIds,
      loading,
      pendingIds,
      isWishlisted,
      isPending,
      refreshWishlist,
      toggleWishlist,
      removeFromWishlist,
      showWishlistToast,
    ]
  );

  return (
    <WishlistContext.Provider value={value}>
      {children}
      {toast &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            role="status"
            aria-live="polite"
            className={`fixed bottom-6 left-1/2 z-[120] flex -translate-x-1/2 items-center gap-2.5 rounded-full border px-5 py-3 text-[13px] font-medium shadow-xl transition-all ${
              toast.tone === 'error'
                ? 'border-[#C5283D]/30 bg-[#C5283D] text-white'
                : toast.tone === 'info'
                  ? 'border-[#003049]/20 bg-[#003049] text-white'
                  : 'border-[#1A7F4B]/30 bg-[#1A7F4B] text-white'
            }`}
          >
            {toast.tone === 'error' ? (
              <AlertCircle className="h-4 w-4 shrink-0" />
            ) : toast.tone === 'info' ? (
              <Heart className="h-4 w-4 shrink-0" />
            ) : (
              <Check className="h-4 w-4 shrink-0" />
            )}
            <span className="whitespace-nowrap">{toast.message}</span>
          </div>,
          document.body
        )}
    </WishlistContext.Provider>
  );
}

export function useWishlist(): WishlistContextValue {
  const ctx = useContext(WishlistContext);
  if (!ctx) {
    throw new Error('useWishlist must be used within WishlistProvider');
  }
  return ctx;
}
