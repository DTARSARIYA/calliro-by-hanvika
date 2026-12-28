import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { apiFetch } from '@/lib/api';
import { useAuth } from '@/context/AuthContext';

export interface CartItemView {
  cartItemId: number;
  productId: number;
  variantId: number;
  slug: string;
  sku: string;
  title: string;
  metalPurity: string;
  metalType: string;
  ringSize: string | null;
  quantity: number;
  isDemo: boolean;
  stockQty: number;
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

interface CartContextValue {
  cart: CartState;
  loading: boolean;
  refreshCart: () => Promise<void>;
  addItem: (productId: number, variantId: number, quantity?: number) => Promise<void>;
  updateQuantity: (cartItemId: number, quantity: number) => Promise<void>;
  removeItem: (cartItemId: number) => Promise<void>;
  applyCoupon: (code: string) => Promise<void>;
  removeCoupon: () => Promise<void>;
}

const CartContext = createContext<CartContextValue | null>(null);
const GUEST_TOKEN_KEY = 'calliro_guest_cart_token';

const EMPTY_CART: CartState = {
  itemCount: 0,
  items: [],
  totals: null,
  blockingReasons: [],
  canProceedToPayment: false,
};

export function CartProvider({ children }: { children: ReactNode }) {
  const { token } = useAuth();
  const [cart, setCart] = useState<CartState>(EMPTY_CART);
  const [loading, setLoading] = useState(false);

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

  async function addItem(productId: number, variantId: number, quantity = 1) {
    const res = await apiFetch<CartState>('/cart/items', {
      method: 'POST',
      headers: buildHeaders(),
      body: JSON.stringify({ productId, variantId, quantity }),
    });
    applyResponse(res.data);
  }

  async function updateQuantity(cartItemId: number, quantity: number) {
    const res = await apiFetch<CartState>(`/cart/items/${cartItemId}`, {
      method: 'PATCH',
      headers: buildHeaders(),
      body: JSON.stringify({ quantity }),
    });
    applyResponse(res.data);
  }

  async function removeItem(cartItemId: number) {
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

  return (
    <CartContext.Provider
      value={{ cart, loading, refreshCart, addItem, updateQuantity, removeItem, applyCoupon, removeCoupon }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used inside CartProvider');
  return ctx;
}
