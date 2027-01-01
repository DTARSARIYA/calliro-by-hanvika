import { useState } from 'react';
import Link from '@/compat/link';
import { BadgeCheck, Gem, LockKeyhole, PackageCheck, RefreshCw, ShieldCheck, Trash2, X } from 'lucide-react';
import { Container } from '@/components/ui/Container';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { BrandLogo } from '@/components/ui/BrandLogo';
import { useAuth } from '@/context/AuthContext';
import { useCart } from '@/context/CartContext';
import { resolveMediaUrl } from '@/lib/api';
import { formatInrFromPaise, formatMetalType } from '@/lib/format';
import { TemplateRenderer } from '@/components/theme/TemplateRenderer';
import { useThemeTemplate } from '@/lib/useThemeTemplate';

export default function CartPage() {
  const { customer } = useAuth();
  const { cart, updateQuantity, removeItem, applyCoupon, removeCoupon } = useCart();
  const { sections: templateSections } = useThemeTemplate('cart');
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
          <BrandLogo href="/" tone="heritage" size="sm" />
          <ol aria-label="Checkout progress" className="flex items-center gap-2.5 text-[10px] font-medium sm:gap-7 sm:text-[11px]">
            <li className="border-b border-heritage pb-0.5 text-ink">01 Bag</li>
            <li className="text-stone">02 Shipping</li>
            <li className="text-stone">03 Payment</li>
          </ol>
          <span className="hidden items-center gap-1.5 text-[10px] text-stone sm:inline-flex"><LockKeyhole className="h-3.5 w-3.5" /> Secure</span>
        </Container>
      </header>
      <main className="flex-1 py-10 sm:py-14">
        <Container className="max-w-5xl">
          <h1 className="mb-7 font-display text-3xl font-medium text-ink sm:text-4xl">Your shopping bag</h1>

          {cart.items.length === 0 ? (
            <div className="mx-auto max-w-2xl border-y border-hairline bg-transparent px-5 py-14 text-center sm:px-12 sm:py-16">
              <p className="font-display text-3xl font-normal text-ink">Your bag is empty</p>
              <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-stone">
                Take a look through the Calliro collection and find a piece to make your own.
              </p>
              <Link href="/jewelry" className="mt-6 inline-block">
                <Button>Shop Jewellery</Button>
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
                {cart.items.map((item) => {
                  const imgSrc = resolveMediaUrl(item.imageUrl);
                  const unitPrice =
                    item.unitPricePaise ??
                    (item.lineTotalPaise && item.quantity > 0
                      ? Math.round(item.lineTotalPaise / item.quantity)
                      : null);
                  return (
                    <div
                      key={item.cartItemId}
                      className="flex flex-col justify-between gap-4 border-b border-hairline py-5 sm:flex-row sm:items-start"
                    >
                      <div className="flex min-w-0 flex-1 gap-4">
                        <div className="h-20 w-20 shrink-0 overflow-hidden rounded-[10px] border border-hairline bg-[var(--color-surface-soft)] sm:h-24 sm:w-24">
                          {imgSrc ? (
                            <img
                              src={imgSrc}
                              alt={item.title}
                              className="h-full w-full object-cover object-center"
                            />
                          ) : (
                            <div className="flex h-full w-full items-center justify-center text-[#003049]/40">
                              <Gem className="h-6 w-6 stroke-[1.2]" />
                            </div>
                          )}
                        </div>
                        <div className="min-w-0 space-y-1">
                          <Link
                            href={`/products/${item.slug}`}
                            className="line-clamp-2 font-display text-xl leading-snug text-ink hover:text-[#003049] sm:text-2xl"
                          >
                            {item.title}
                          </Link>
                          <div className="flex flex-wrap gap-x-3 gap-y-0.5 text-xs text-stone">
                            <span>
                              Metal Type: <strong className="font-medium text-ink">{item.metalPurity}</strong>
                            </span>
                            {!/^(platinum|silver)$/i.test(String(item.metalPurity || '').trim()) && (
                              <span>
                                Metal Color:{' '}
                                <strong className="font-medium text-ink">{formatMetalType(item.metalType)}</strong>
                              </span>
                            )}
                            {item.ringSize && (
                              <span>
                                Size: <strong className="font-medium text-ink">{item.ringSize}</strong>
                              </span>
                            )}
                          </div>
                          {item.engravingText && (
                            <p className="inline-flex items-center rounded-full border border-[#003049]/15 bg-[var(--color-surface-soft)] px-2.5 py-0.5 text-[11px] text-[#003049]">
                              Engraving: &ldquo;{item.engravingText}&rdquo;
                            </p>
                          )}
                          <p className="text-[11px] text-stone">
                            SKU: {item.sku}
                            {unitPrice ? ` • Unit Price: ${formatInrFromPaise(unitPrice)}` : ''}
                          </p>
                          {item.isDemo && (
                            <div className="pt-1">
                              <Badge tone="amber">DEMO DATA • Blocked from checkout</Badge>
                            </div>
                          )}
                        </div>
                      </div>
                      <div className="flex shrink-0 items-center justify-between gap-4 sm:flex-col sm:items-end">
                        <div className="text-right">
                          <p className="tabular-nums text-sm font-bold text-ink">
                            {item.lineTotalPaise && item.lineTotalPaise > 0
                              ? formatInrFromPaise(item.lineTotalPaise)
                              : 'Price on request'}
                          </p>
                          {item.quantity > 1 && unitPrice && (
                            <p className="tabular-nums text-[10.5px] text-stone">
                              {formatInrFromPaise(unitPrice)} × {item.quantity}
                            </p>
                          )}
                        </div>
                        <div className="flex items-center gap-3">
                          <select
                            value={item.quantity}
                            onChange={(e) => updateQuantity(item.cartItemId, Number(e.target.value))}
                            className="cursor-pointer rounded-sm border border-hairline bg-white px-2.5 py-1.5 text-xs"
                          >
                            {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => (
                              <option key={n} value={n}>Qty {n}</option>
                            ))}
                          </select>
                          <button
                            type="button"
                            onClick={() => removeItem(item.cartItemId)}
                            aria-label="Remove item"
                            className="cursor-pointer text-stone transition-colors hover:text-crimson"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              <aside className="space-y-4 self-start rounded-[12px] border border-[var(--color-hairline)] bg-[var(--color-surface-soft)] p-5 sm:p-6">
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
                  {(cart.totals?.discountPaise ?? 0) > 0 && (
                    <div className="flex justify-between text-green-700">
                      <dt className="font-medium">
                        Coupon Discount{cart.couponCode ? ` (${cart.couponCode})` : ''}
                      </dt>
                      <dd className="tabular-nums font-medium">
                        −{formatInrFromPaise(cart.totals?.discountPaise)}
                      </dd>
                    </div>
                  )}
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
                      className="flex-1 rounded-sm border border-hairline bg-white px-3 py-2 text-xs text-ink focus:border-[#003049] focus:outline-none"
                    />
                    <Button type="submit" variant="outline" className="px-4 py-2">Apply</Button>
                  </div>
                  {cart.couponCode && (
                    <button
                      type="button"
                      onClick={removeCoupon}
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-crimson/35 bg-white px-3 py-1.5 text-[11px] font-medium text-crimson transition-colors hover:border-crimson hover:bg-crimson/5"
                    >
                      <X className="h-3.5 w-3.5" />
                      <span>Remove coupon ({cart.couponCode})</span>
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

                <Link href={customer ? '/checkout' : '/login?next=/checkout'} className="block">
                  <Button className="w-full">Continue to checkout</Button>
                </Link>
              </aside>
            </div>
          )}
        </Container>
        <TemplateRenderer sections={templateSections} excludeTypes={['rich_text']} />
      </main>
      <div className="border-t border-[var(--color-hairline)] bg-[var(--color-surface-soft)] py-4">
        <Container className="flex flex-wrap justify-center gap-x-8 gap-y-3 text-[9px] uppercase tracking-[0.07em] text-stone sm:text-[10px]">
          <span className="inline-flex items-center gap-2"><ShieldCheck className="h-4 w-4 text-heritage" />Secure shopping</span>
          <span className="inline-flex items-center gap-2"><PackageCheck className="h-4 w-4 text-heritage" />Careful delivery</span>
          <span className="inline-flex items-center gap-2"><RefreshCw className="h-4 w-4 text-heritage" />Personal assistance</span>
        </Container>
      </div>
    </div>
  );
}
