import { useState } from 'react';
import Link from '@/compat/link';
import { Trash2 } from 'lucide-react';
import { Header } from '@/components/layout/Header';
import { Footer } from '@/components/layout/Footer';
import { Container } from '@/components/ui/Container';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { useCart } from '@/context/CartContext';
import { formatInrFromPaise, formatMetalType } from '@/lib/format';

export default function CartPage() {
  const { cart, updateQuantity, removeItem, applyCoupon, removeCoupon } = useCart();
  const [couponInput, setCouponInput] = useState('');
  const [couponError, setCouponError] = useState<string | null>(null);

  async function handleCoupon(e: React.FormEvent) {
    e.preventDefault();
    setCouponError(null);
    try {
      await applyCoupon(couponInput);
      setCouponInput('');
    } catch (err) {
      setCouponError(err instanceof Error ? err.message : 'Unable to apply coupon.');
    }
  }

  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <main className="flex-1 py-12">
        <Container className="max-w-5xl">
          <h1 className="mb-8 font-display text-4xl font-medium text-ink">Shopping Bag</h1>

          {cart.items.length === 0 ? (
            <div className="rounded-sm border border-dashed border-hairline bg-surface p-12 text-center">
              <p className="font-display text-2xl text-ink">Your bag is empty</p>
              <Link href="/jewelry" className="mt-5 inline-block">
                <Button>Explore Jewelry</Button>
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
              <div className="space-y-4 lg:col-span-2">
                {cart.items.map((item) => (
                  <div key={item.cartItemId} className="flex flex-col justify-between gap-4 rounded-sm border border-hairline bg-surface p-5 sm:flex-row sm:items-center">
                    <div>
                      <Link href={`/products/${item.slug}`} className="font-display text-2xl text-ink hover:text-champagne-dark">
                        {item.title}
                      </Link>
                      <p className="mt-1 text-xs text-stone">
                        {item.metalPurity} {formatMetalType(item.metalType)}
                        {item.ringSize ? ` • Size ${item.ringSize}` : ''} • SKU: {item.sku}
                      </p>
                      {item.isDemo && <div className="mt-2"><Badge tone="amber">DEMO DATA • Blocked from checkout</Badge></div>}
                    </div>
                    <div className="flex items-center gap-4">
                      <select
                        value={item.quantity}
                        onChange={(e) => updateQuantity(item.cartItemId, Number(e.target.value))}
                        className="rounded-sm border border-hairline bg-ivory px-2.5 py-1.5 text-xs"
                      >
                        {[1, 2, 3, 4, 5].map((n) => (
                          <option key={n} value={n}>Qty {n}</option>
                        ))}
                      </select>
                      <button type="button" onClick={() => removeItem(item.cartItemId)} aria-label="Remove item" className="text-stone hover:text-crimson">
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              <aside className="space-y-4 rounded-sm border border-hairline bg-surface p-6 self-start">
                <h2 className="font-display text-2xl text-ink">Order Summary</h2>
                <dl className="space-y-2 text-xs">
                  <div className="flex justify-between">
                    <dt className="text-stone">Metal Subtotal</dt>
                    <dd className="tabular-nums text-ink">{formatInrFromPaise(cart.totals?.metalSubtotalPaise)}</dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-stone">Diamond Subtotal</dt>
                    <dd className="tabular-nums text-ink">{formatInrFromPaise(cart.totals?.diamondSubtotalPaise)}</dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-stone">Making Charges</dt>
                    <dd className="tabular-nums text-ink">{formatInrFromPaise(cart.totals?.makingSubtotalPaise)}</dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-stone">GST</dt>
                    <dd className="tabular-nums text-ink">{formatInrFromPaise(cart.totals?.gstPaise)}</dd>
                  </div>
                  <div className="flex justify-between border-t border-hairline pt-2 text-sm font-semibold">
                    <dt className="text-ink">Total (INR ₹)</dt>
                    <dd className="tabular-nums text-ink">{formatInrFromPaise(cart.totals?.finalTotalPaise)}</dd>
                  </div>
                </dl>

                <form onSubmit={handleCoupon} className="space-y-2 pt-2">
                  <div className="flex gap-2">
                    <input
                      value={couponInput}
                      onChange={(e) => setCouponInput(e.target.value)}
                      placeholder="Coupon code"
                      className="flex-1 rounded-sm border border-hairline bg-ivory px-3 py-2 text-xs"
                    />
                    <Button type="submit" variant="outline" className="px-4 py-2">Apply</Button>
                  </div>
                  {cart.couponCode && (
                    <button type="button" onClick={removeCoupon} className="text-[11px] text-champagne-dark hover:underline">
                      Remove coupon {cart.couponCode}
                    </button>
                  )}
                  {couponError && <p className="text-xs text-crimson">{couponError}</p>}
                </form>

                {cart.blockingReasons.length > 0 && (
                  <div className="rounded-sm border border-amber/40 bg-[#FBF4E6] p-3 text-[11px] text-amber">
                    <p className="font-semibold uppercase tracking-[0.08em]">Checkout Pending:</p>
                    <ul className="mt-1 list-disc pl-4 space-y-1">
                      {cart.blockingReasons.map((r, i) => <li key={i}>{r}</li>)}
                    </ul>
                  </div>
                )}

                <Link href="/checkout" className="block">
                  <Button className="w-full">Proceed to Checkout</Button>
                </Link>
              </aside>
            </div>
          )}
        </Container>
      </main>
      <Footer />
    </div>
  );
}
