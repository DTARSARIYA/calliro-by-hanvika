import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import { Check, X } from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { useAuth } from '@/context/AuthContext';

export interface CartItemView {
  cartItemId: number;
  productId: number;
  variantId: number;
  slug: string;
  sku: string;
  title: string;
  imageUrl?: string | null;
  metalPurity: string;
  metalType: string;
  ringSize: string | null;
  engravingText?: string | null;
  quantity: number;
  isDemo: boolean;
  stockQty: number;
  unitPricePaise?: number | null;
  lineTotalPaise: number | null;
}

export interface CartState {
  cartId?: number;
  guestToken?: string | null;
  couponCode?: string | null;
  itemCount: number;
  items: CartItemView[];
  totals: {
    metalSubtotalPaise: number | null;
    diamondSubtotalPaise: number | null;
    makingSubtotalPaise: number | null;
    discountPaise: number | null;
    taxableAmountPaise: number | null;
    gstPaise: number | null;
    cgstPaise: number | null;
    sgstPaise: number | null;
    igstPaise: number | null;
    shippingPaise: number | null;
    finalTotalPaise: number | null;
  } | null;
  blockingReasons: string[];
  canProceedToPayment: boolean;
}

export interface BatchCartItemInput {
  productId: number;
  variantId: number;
  quantity?: number;
}

export interface BatchCartResult {
  addedCount: number;
  failedCount: number;
}

interface CartContextValue {
  cart: CartState;
  loading: boolean;
  drawerOpen: boolean;
  openCartDrawer: () => void;
  closeCartDrawer: () => void;
  showCartToast: (message: string) => void;
  refreshCart: () => Promise<void>;
  addItem: (
    productId: number,
    variantId: number,
    quantity?: number,
    engravingText?: string,
    options?: { openDrawer?: boolean }
  ) => Promise<void>;
  addMultipleToCart: (items: BatchCartItemInput[]) => Promise<BatchCartResult>;
  addCustomItem: (item: {
    title: string;
    metalPurity: string;
    metalType: string;
    ringSize?: string | null;
    lineTotalPaise: number;
    studioType?: 'bracelet' | 'necklace' | 'ring';
    charms?: Array<{ id?: string; name?: string; quantity?: number }>;
  }) => Promise<void>;
  updateQuantity: (cartItemId: number, quantity: number) => Promise<void>;
  removeItem: (cartItemId: number) => Promise<void>;
  applyCoupon: (code: string) => Promise<void>;
  removeCoupon: () => Promise<void>;
}

const CartContext = createContext<CartContextValue | null>(null);
const GUEST_TOKEN_KEY = 'calliro_guest_cart_token';
const CUSTOM_ITEMS_KEY = 'calliro_custom_cart_items';

function readCustomItems(): CartItemView[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(CUSTOM_ITEMS_KEY);
    return raw ? (JSON.parse(raw) as CartItemView[]) : [];
  } catch {
    return [];
  }
}

function writeCustomItems(items: CartItemView[]) {
  if (typeof window !== 'undefined') {
    localStorage.setItem(CUSTOM_ITEMS_KEY, JSON.stringify(items));
  }
}

const EMPTY_CART: CartState = {
  itemCount: 0,
  items: [],
  totals: null,
  blockingReasons: [],
  canProceedToPayment: false,
};

export function CartProvider({ children }: { children: ReactNode }) {
  const { token } = useAuth();
  const navigate = useNavigate();
  const [cart, setCart] = useState<CartState>(EMPTY_CART);
  const [customItems, setCustomItems] = useState<CartItemView[]>(() => readCustomItems());
  const [loading, setLoading] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const openCartDrawer = useCallback(() => {
    setDrawerOpen(true);
  }, []);
  const closeCartDrawer = useCallback(() => setDrawerOpen(false), []);
  const showCartToast = useCallback((message: string) => {
    setToastMsg(message);
    window.setTimeout(() => {
      setToastMsg((curr) => (curr === message ? null : curr));
    }, 3500);
  }, []);

  const buildHeaders = useCallback((): HeadersInit => {
    const headers: Record<string, string> = {};
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    } else if (typeof window !== 'undefined') {
      const guest = localStorage.getItem(GUEST_TOKEN_KEY);
      if (guest) headers['x-cart-token'] = guest;
    }
    return headers;
  }, [token]);

  const applyResponse = useCallback(
    (data: CartState) => {
      if (!token && data.guestToken && typeof window !== 'undefined') {
        localStorage.setItem(GUEST_TOKEN_KEY, data.guestToken);
      }
      setCart(data);
    },
    [token]
  );

  const refreshCart = useCallback(async () => {
    setLoading(true);
    try {
      const guest = typeof window !== 'undefined' ? localStorage.getItem(GUEST_TOKEN_KEY) : null;
      if (token && guest) {
        const merged = await apiFetch<CartState>('/cart/merge', {
          method: 'POST',
          headers: { Authorization: `Bearer ${token}`, 'x-cart-token': guest },
          body: JSON.stringify({ guestCartToken: guest }),
        });
        localStorage.removeItem(GUEST_TOKEN_KEY);
        setCart(merged.data);
        return;
      }
      const res = await apiFetch<CartState>('/cart', { headers: buildHeaders() });
      applyResponse(res.data);
    } catch {
      // keep current state quietly if backend is offline
    } finally {
      setLoading(false);
    }
  }, [token, buildHeaders, applyResponse]);

  useEffect(() => {
    refreshCart();
  }, [refreshCart]);

  const requireLoginForCart = useCallback(() => {
    showCartToast('Please login to add products to your cart.');
    navigate('/login');
  }, [navigate, showCartToast]);

  async function addItem(
    productId: number,
    variantId: number,
    quantity = 1,
    engravingText = '',
    options?: { openDrawer?: boolean }
  ) {
    if (!token) {
      requireLoginForCart();
      return;
    }
    const res = await apiFetch<CartState>('/cart/items', {
      method: 'POST',
      headers: buildHeaders(),
      body: JSON.stringify({
        productId,
        variantId,
        quantity,
        engravingText: engravingText.trim().slice(0, 18),
      }),
    });
    applyResponse(res.data);
    if (options?.openDrawer !== false) {
      openCartDrawer();
      showCartToast('Item Added Into Bag');
    }
  }

  /**
   * Adds multiple items sequentially using the live guest token so
   * zero items are lost to race conditions or stale React closures.
   */
  async function addMultipleToCart(items: BatchCartItemInput[]): Promise<BatchCartResult> {
    if (!token) {
      requireLoginForCart();
      return { addedCount: 0, failedCount: items.length };
    }
    let addedCount = 0;
    let failedCount = 0;
    let activeGuestToken =
      !token && typeof window !== 'undefined' ? localStorage.getItem(GUEST_TOKEN_KEY) : null;
    let latestState: CartState | null = null;

    for (const item of items) {
      const headers: Record<string, string> = {};
      if (token) {
        headers.Authorization = `Bearer ${token}`;
      } else if (activeGuestToken) {
        headers['x-cart-token'] = activeGuestToken;
      }

      try {
        const res = await apiFetch<CartState>('/cart/items', {
          method: 'POST',
          headers,
          body: JSON.stringify({
            productId: item.productId,
            variantId: item.variantId,
            quantity: item.quantity ?? 1,
          }),
        });
        latestState = res.data;
        if (!token && res.data.guestToken) {
          activeGuestToken = res.data.guestToken;
          if (typeof window !== 'undefined') {
            localStorage.setItem(GUEST_TOKEN_KEY, res.data.guestToken);
          }
        }
        addedCount += 1;
      } catch {
        failedCount += 1;
      }
    }

    if (latestState) {
      setCart(latestState);
      if (addedCount > 0) {
        openCartDrawer();
        showCartToast('Item Added Into Bag');
      }
    }

    return { addedCount, failedCount };
  }

  const addCustomItem = useCallback(
    async (item: {
      title: string;
      metalPurity: string;
      metalType: string;
      ringSize?: string | null;
      lineTotalPaise: number;
      studioType?: 'bracelet' | 'necklace' | 'ring';
      charms?: Array<{ id?: string; name?: string; quantity?: number }>;
    }) => {
      if (!token) {
        requireLoginForCart();
        return;
      }
      try {
        const res = await apiFetch<CartState>('/cart/custom-items', {
          method: 'POST',
          headers: buildHeaders(),
          body: JSON.stringify({
            title: item.title,
            studioType: item.studioType,
            metalPurity: item.metalPurity,
            metalType: item.metalType,
            ringSize: item.ringSize ?? null,
            charms: item.charms,
          }),
        });
        setCart(res.data);
        setCustomItems([]);
        writeCustomItems([]);
        openCartDrawer();
        showCartToast('Item Added Into Bag');
      } catch (err) {
        showCartToast(err instanceof Error ? err.message : 'Could not save custom piece to bag');
      }
    },
    [token, buildHeaders, requireLoginForCart, openCartDrawer, showCartToast]
  );

  async function updateQuantity(cartItemId: number, quantity: number) {
    if (cartItemId < 0) {
      const serverCustomId = Math.abs(cartItemId);
      const isServerCustom = cart.items.some((i) => i.cartItemId === cartItemId);
      if (isServerCustom) {
        if (quantity <= 0) {
          const res = await apiFetch<CartState>(`/cart/custom-items/${serverCustomId}`, {
            method: 'DELETE',
            headers: buildHeaders(),
          });
          setCart(res.data);
          return;
        }
        const res = await apiFetch<CartState>(`/cart/custom-items/${serverCustomId}`, {
          method: 'PATCH',
          headers: buildHeaders(),
          body: JSON.stringify({ quantity }),
        });
        setCart(res.data);
        return;
      }
      setCustomItems((prev) => {
        const next =
          quantity <= 0
            ? prev.filter((i) => i.cartItemId !== cartItemId)
            : prev.map((i) => {
              if (i.cartItemId !== cartItemId) return i;
              const unit = i.lineTotalPaise ? Math.round(i.lineTotalPaise / i.quantity) : 0;
              return { ...i, quantity, lineTotalPaise: unit * quantity };
            });
        writeCustomItems(next);
        return next;
      });
      return;
    }
    const res = await apiFetch<CartState>(`/cart/items/${cartItemId}`, {
      method: 'PATCH',
      headers: buildHeaders(),
      body: JSON.stringify({ quantity }),
    });
    applyResponse(res.data);
  }

  async function removeItem(cartItemId: number) {
    if (cartItemId < 0) {
      const serverCustomId = Math.abs(cartItemId);
      const isServerCustom = cart.items.some((i) => i.cartItemId === cartItemId);
      if (isServerCustom) {
        const res = await apiFetch<CartState>(`/cart/custom-items/${serverCustomId}`, {
          method: 'DELETE',
          headers: buildHeaders(),
        });
        setCart(res.data);
        return;
      }
      setCustomItems((prev) => {
        const next = prev.filter((i) => i.cartItemId !== cartItemId);
        writeCustomItems(next);
        return next;
      });
      return;
    }
    const res = await apiFetch<CartState>(`/cart/items/${cartItemId}`, {
      method: 'DELETE',
      headers: buildHeaders(),
    });
    applyResponse(res.data);
  }

  async function applyCoupon(code: string) {
    const res = await apiFetch<CartState>('/cart/coupon', {
      method: 'POST',
      headers: buildHeaders(),
      body: JSON.stringify({ code }),
    });
    applyResponse(res.data);
  }

  async function removeCoupon() {
    const res = await apiFetch<CartState>('/cart/coupon', {
      method: 'DELETE',
      headers: buildHeaders(),
    });
    applyResponse(res.data);
  }

  const mergedCart: CartState = {
    ...cart,
    itemCount: cart.itemCount + customItems.reduce((sum, i) => sum + i.quantity, 0),
    items: [...customItems, ...cart.items],
    totals: {
      metalSubtotalPaise: cart.totals?.metalSubtotalPaise ?? null,
      diamondSubtotalPaise: cart.totals?.diamondSubtotalPaise ?? null,
      makingSubtotalPaise: cart.totals?.makingSubtotalPaise ?? null,
      discountPaise: cart.totals?.discountPaise ?? null,
      taxableAmountPaise: cart.totals?.taxableAmountPaise ?? null,
      gstPaise: cart.totals?.gstPaise ?? null,
      cgstPaise: cart.totals?.cgstPaise ?? null,
      sgstPaise: cart.totals?.sgstPaise ?? null,
      igstPaise: cart.totals?.igstPaise ?? null,
      shippingPaise: cart.totals?.shippingPaise ?? null,
      finalTotalPaise:
        (cart.totals?.finalTotalPaise ?? 0) +
        customItems.reduce((sum, i) => sum + (i.lineTotalPaise ?? 0), 0),
    },
  };

  return (
    <CartContext.Provider
      value={{
        cart: mergedCart,
        loading,
        drawerOpen,
        openCartDrawer,
        closeCartDrawer,
        showCartToast,
        refreshCart,
        addItem,
        addMultipleToCart,
        addCustomItem,
        updateQuantity,
        removeItem,
        applyCoupon,
        removeCoupon,
      }}
    >
      {children}
      {toastMsg &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            role="status"
            aria-live="polite"
            className="fixed bottom-5 left-1/2 z-[200] flex w-[calc(100%-2rem)] max-w-md -translate-x-1/2 items-center justify-between gap-3 rounded-full border border-[#003049]/15 bg-[#003049] px-4 py-2.5 text-[#FFFFFF] shadow-xl"
          >
            <div className="flex min-w-0 items-center gap-2 text-xs font-medium">
              <Check className="h-4 w-4 shrink-0" />
              <span className="truncate">{toastMsg}</span>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              {token ? (
                <button
                  type="button"
                  onClick={openCartDrawer}
                  className="cursor-pointer rounded-full bg-[#FFFFFF] px-3 py-1 text-[11px] font-semibold text-[#003049] hover:opacity-90"
                >
                  View Bag
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setToastMsg(null);
                    navigate('/login');
                  }}
                  className="cursor-pointer rounded-full bg-[#FFFFFF] px-3 py-1 text-[11px] font-semibold text-[#003049] hover:opacity-90"
                >
                  Login
                </button>
              )}
              <button
                type="button"
                onClick={() => setToastMsg(null)}
                aria-label="Dismiss notification"
                className="cursor-pointer text-white/80 hover:text-white"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>,
          document.body
        )}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used inside CartProvider');
  return ctx;
}
