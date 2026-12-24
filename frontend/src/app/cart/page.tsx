import { useState } from 'react';
import Link from '@/compat/link';
import { BadgeCheck, LockKeyhole, PackageCheck, RefreshCw, ShieldCheck, Trash2 } from 'lucide-react';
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
    <div className="flex min-h-screen flex-col bg-white">
      <header className="border-b border-hairline bg-white">
        <Container className="flex min-h-[76px] items-center justify-between gap-5">
          <Link href="/" className="font-display text-[22px] tracking-[0.14em] text-heritage">CALLIRO</Link>
          <ol aria-label="Checkout progress" className="flex items-center gap-3 text-[9px] font-medium uppercase tracking-[0.1em] sm:gap-6 sm:text-[10px]">
            <li className="flex items-center gap-1.5 text-ink"><span className="flex h-5 w-5 items-center justify-center rounded-full bg-heritage text-[9px] text-white">1</span>Bag</li>
            <li className="flex items-center gap-1.5 text-stone"><span className="flex h-5 w-5 items-center justify-center rounded-full border border-hairline text-[9px]">2</span>Shipping</li>
            <li className="flex items-center gap-1.5 text-stone"><span className="flex h-5 w-5 items-center justify-center rounded-full border border-hairline text-[9px]">3</span>Payment</li>
          </ol>
          <span className="hidden items-center gap-1.5 text-[10px] text-stone sm:inline-flex"><LockKeyhole className="h-3.5 w-3.5" /> Secure</span>
        </Container>
      </header>
      <main className="flex-1 py-10 sm:py-14">
        <Container className="max-w-5xl">
          <h1 className="mb-7 font-display text-3xl font-medium text-ink sm:text-4xl">Your shopping bag</h1>

          {cart.items.length === 0 ? (
            <div className="mx-auto max-w-2xl border border-hairline bg-[#faf9f7] px-5 py-12 text-center sm:px-12 sm:py-16">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#f2ede7]">
                <PackageCheck className="h-6 w-6 text-heritage" strokeWidth={1.4} />
              </div>
              <p className="mt-5 font-display text-2xl text-ink">Your bag is empty</p>
              <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-stone">
                Take a look through the Calliro collection and find a piece to make your own.
              </p>
              <Link href="/jewelry" className="mt-6 inline-block">
                <Button>Explore jewellery</Button>
              </Link>
              <div className="mt-10 grid grid-cols-3 gap-3 border-t border-hairline pt-6 text-[9px] uppercase tracking-[0.06em] text-stone sm:text-[10px]">
                <span className="flex flex-col items-center gap-2"><BadgeCheck className="h-4 w-4 text-heritage" />Verified details</span>
                <span className="flex flex-col items-center gap-2"><PackageCheck className="h-4 w-4 text-heritage" />Insured delivery</span>
                <span className="flex flex-col items-center gap-2"><RefreshCw className="h-4 w-4 text-heritage" />Personal support</span>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
              <div className="space-y-4 lg:col-span-2">
                {cart.items.map((item) => (
                  <div key={item.cartItemId} className="flex flex-col justify-between gap-4 border-b border-hairline py-5 sm:flex-row sm:items-center">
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

              <aside className="space-y-4 border border-hairline bg-[#faf9f7] p-5 self-start sm:p-6">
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
                  <Button className="w-full">Continue to checkout</Button>
                </Link>
              </aside>
            </div>
          )}
        </Container>
      </main>
      <div className="border-t border-hairline bg-[#faf9f7] py-4">
        <Container className="flex flex-wrap justify-center gap-x-8 gap-y-3 text-[9px] uppercase tracking-[0.07em] text-stone sm:text-[10px]">
          <span className="inline-flex items-center gap-2"><ShieldCheck className="h-4 w-4 text-heritage" />Secure shopping</span>
          <span className="inline-flex items-center gap-2"><PackageCheck className="h-4 w-4 text-heritage" />Careful delivery</span>
          <span className="inline-flex items-center gap-2"><RefreshCw className="h-4 w-4 text-heritage" />Personal assistance</span>
        </Container>
      </div>
    </div>
  );
}
