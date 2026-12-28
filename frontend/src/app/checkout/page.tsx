import { useEffect, useState } from 'react';
import { CheckCircle2, CreditCard, LockKeyhole, ShoppingBag, Truck } from 'lucide-react';
import Link from '@/compat/link';
import { Header } from '@/components/layout/Header';
import { Footer } from '@/components/layout/Footer';
import { Container } from '@/components/ui/Container';
import { Button, buttonClasses } from '@/components/ui/Button';
import { apiFetch } from '@/lib/api';
import { formatInrFromPaise } from '@/lib/format';
import { useAuth } from '@/context/AuthContext';
import { useCart } from '@/context/CartContext';

interface SavedAddress {
  id: number;
  label: string;
  recipientName: string;
  line1: string;
  city: string;
  state: string;
  pincode: string;
  isDefault: boolean;
}

interface OrderConfirmation {
  orderNumber: string;
  status: string;
  paymentMethod: 'cod' | 'test_online';
  paymentStatus: 'paid' | 'pending';
  totalPaise: number;
  shippingAddress: {
    recipientName: string;
    phone: string;
    line1: string;
    city: string;
    state: string;
    pincode: string;
  };
  items: Array<{ title: string; sku: string; quantity: number; lineTotalPaise: number | null }>;
}

export default function CheckoutPage() {
  const { customer, token, loading: authLoading } = useAuth();
  const { cart, refreshCart, removeItem } = useCart();
  const [removingId, setRemovingId] = useState<number | null>(null);

  const [addresses, setAddresses] = useState<SavedAddress[]>([]);
  const [selectedAddressId, setSelectedAddressId] = useState<number | null>(null);
  const [useInlineAddress, setUseInlineAddress] = useState(true);

  const [recipientName, setRecipientName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [line1, setLine1] = useState('');
  const [line2, setLine2] = useState('');
  const [city, setCity] = useState('');
  const [stateName, setStateName] = useState('');
  const [pincode, setPincode] = useState('');

  const [gstin, setGstin] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'cod' | 'test_online'>('cod');
  const [placing, setPlacing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmation, setConfirmation] = useState<OrderConfirmation | null>(null);

  useEffect(() => {
    if (customer) {
      if (customer.fullName && !recipientName) setRecipientName(customer.fullName);
      if (customer.email && !email) setEmail(customer.email);
      if (customer.phone && !phone) setPhone(customer.phone);
    }
  }, [customer, recipientName, email, phone]);

  useEffect(() => {
    if (!token) return;
    apiFetch<SavedAddress[]>('/account/addresses', {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((res) => {
        setAddresses(res.data);
        const def = res.data.find((a) => a.isDefault) || res.data[0];
        if (def) {
          setSelectedAddressId(def.id);
          setUseInlineAddress(false);
        }
      })
      .catch(() => {});
  }, [token]);

  const hasUnpricedItem = cart.items.some(
    (item) => item.lineTotalPaise === null || item.lineTotalPaise === undefined || item.lineTotalPaise <= 0
  );

  async function handleRemoveCartItem(cartItemId: number) {
    setRemovingId(cartItemId);
    setError(null);
    try {
      await removeItem(cartItemId);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to remove item.');
    } finally {
      setRemovingId(null);
    }
  }

  async function handlePlaceOrder(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (cart.items.length === 0) {
      setError('Your bag is empty. Add a jewellery piece first.');
      return;
    }
    if (hasUnpricedItem) {
      setError('Price is currently unavailable for an item in your bag. Please remove it or contact our concierge.');
      return;
    }

    if (!token || !customer) {
      setError('Please sign in to place your order.');
      return;
    }

    const headers: Record<string, string> = {
      Authorization: `Bearer ${token}`,
    };

    const body: Record<string, unknown> = {
      paymentMethod,
      gstin: gstin.trim() || undefined,
      companyName: companyName.trim() || undefined,
    };

    if (!useInlineAddress && selectedAddressId && token) {
      body.addressId = selectedAddressId;
    } else {
      if (!recipientName.trim() || !phone.trim() || !line1.trim() || !city.trim() || !stateName.trim()) {
        setError('Please complete all required delivery address fields.');
        return;
      }
      if (!/^[1-9][0-9]{5}$/.test(pincode.trim())) {
        setError('Please enter a valid 6-digit Indian pincode.');
        return;
      }
      body.shippingAddress = {
        recipientName: recipientName.trim(),
        phone: phone.trim(),
        email: email.trim() || undefined,
        line1: line1.trim(),
        line2: line2.trim() || undefined,
        city: city.trim(),
        state: stateName.trim(),
        pincode: pincode.trim(),
      };
    }

    setPlacing(true);
    try {
      const res = await apiFetch<OrderConfirmation>('/checkout/place-order', {
        method: 'POST',
        headers,
        body: JSON.stringify(body),
      });
      setConfirmation(res.data);
      await refreshCart();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to place order.');
    } finally {
      setPlacing(false);
    }
  }

  if (confirmation) {
    return (
      <div className="flex min-h-screen flex-col bg-white">
        <Header />
        <main className="flex-1 py-16">
          <Container className="max-w-2xl">
            <div className="rounded-[6px] border border-[#E5DDD6] bg-[#FAF7F0] p-8 text-center sm:p-10">
              <CheckCircle2 className="mx-auto h-12 w-12 text-[#5A413F]" />
              <p className="mt-4 font-sans text-[11px] font-medium uppercase tracking-[0.12em] text-champagne-dark">
                Order Confirmed
              </p>
              <h1 className="mt-1 font-display text-4xl font-normal text-ink">
                Thank you for your order
              </h1>
              <p className="mt-2 font-sans text-sm text-stone">
                Order Number:{' '}
                <strong className="tabular-nums text-ink">{confirmation.orderNumber}</strong>
              </p>

              <div className="mt-6 space-y-2 border-y border-[#E5DDD6] py-5 text-left text-xs">
                {confirmation.items.map((item, i) => (
                  <div key={i} className="flex justify-between gap-4">
                    <span className="text-ink">
                      {item.title} × {item.quantity}
                    </span>
                    <span className="tabular-nums font-medium text-ink">
                      {formatInrFromPaise(item.lineTotalPaise)}
                    </span>
                  </div>
                ))}
                <div className="flex justify-between border-t border-[#E5DDD6] pt-3 text-sm font-semibold text-ink">
                  <span>Total Payable</span>
                  <span className="tabular-nums">{formatInrFromPaise(confirmation.totalPaise)}</span>
                </div>
                <div className="flex justify-between text-stone">
                  <span>Payment</span>
                  <span>
                    {confirmation.paymentMethod === 'test_online'
                      ? 'Test Online Payment (Paid)'
                      : 'Cash on Delivery (Pending)'}
                  </span>
                </div>
                <div className="flex justify-between text-stone">
                  <span>Deliver To</span>
                  <span className="text-right">
                    {confirmation.shippingAddress.recipientName}, {confirmation.shippingAddress.city} — {confirmation.shippingAddress.pincode}
                  </span>
                </div>
              </div>

              <div className="mt-7 flex flex-wrap justify-center gap-3">
                <Link href={`/track-order?order=${encodeURIComponent(confirmation.orderNumber)}`}>
                  <Button variant="primary">Track Order</Button>
                </Link>
                <Link href="/jewelry">
                  <Button variant="outline">Continue Shopping</Button>
                </Link>
              </div>
            </div>
          </Container>
        </main>
        <Footer />
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-white">
      <Header />
      <main className="flex-1 py-12">
        <Container className="max-w-5xl">
          <div className="mb-8 flex flex-wrap items-center justify-between gap-3">
            <h1 className="font-display text-4xl font-normal text-ink">Checkout</h1>
            {!customer && (
              <Link href="/login" className="text-xs font-medium text-heritage hover:underline">
                Already have an account? Sign in
              </Link>
            )}
          </div>

          {cart.items.length === 0 ? (
            <div className="rounded-[6px] border border-[#E5DDD6] bg-[#FAF7F0] p-12 text-center">
              <ShoppingBag className="mx-auto h-9 w-9 text-stone/50" />
              <p className="mt-3 font-display text-2xl text-ink">Your shopping bag is empty</p>
              <Link href="/jewelry" className="mt-5 inline-block">
                <Button>Explore Jewellery</Button>
              </Link>
            </div>
          ) : !authLoading && !customer ? (
            <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
              <section className="rounded-[6px] border border-[#E5DDD6] bg-[#FAF7F0] p-8 lg:col-span-2 sm:p-10">
                <div className="flex items-center gap-2 text-champagne-dark">
                  <LockKeyhole className="h-5 w-5 stroke-[1.5]" />
                  <span className="font-sans text-[11px] font-medium uppercase tracking-[0.14em]">
                    Customer Account Required
                  </span>
                </div>
                <h2 className="mt-3 font-display text-3xl font-normal text-ink">
                  Sign in to complete your order
                </h2>
                <p className="mt-2 max-w-lg text-sm leading-relaxed text-stone">
                  For insured delivery, invoice accuracy, and real-time order tracking, orders can only be placed with a Calliro customer account. Your shopping bag items will be saved when you sign in or register.
                </p>
                <div className="mt-7 flex flex-wrap gap-3">
                  <Link
                    href="/login?next=/checkout"
                    className={buttonClasses('primary', 'lg')}
                  >
                    Sign In to Continue
                  </Link>
                  <Link
                    href="/login?next=/checkout&mode=register"
                    className={buttonClasses('outline', 'lg')}
                  >
                    Create Account
                  </Link>
                </div>
              </section>

              <aside className="space-y-4 self-start rounded-[6px] border border-[#E5DDD6] bg-[#FAF7F0] p-6">
                <h2 className="font-display text-2xl font-normal text-ink">Order Summary</h2>
                <ul className="divide-y divide-[#E5DDD6] text-xs">
                  {cart.items.map((item) => {
                    const unpriced =
                      item.lineTotalPaise === null ||
                      item.lineTotalPaise === undefined ||
                      item.lineTotalPaise <= 0;
                    return (
                      <li key={item.cartItemId} className="flex items-start justify-between gap-2 py-2.5">
                        <div className="min-w-0">
                          <p className="text-ink">{item.title} × {item.quantity}</p>
                          <button
                            type="button"
                            disabled={removingId === item.cartItemId}
                            onClick={() => handleRemoveCartItem(item.cartItemId)}
                            className="mt-0.5 cursor-pointer text-[11px] font-medium text-stone underline-offset-2 hover:text-crimson hover:underline disabled:opacity-50"
                          >
                            {removingId === item.cartItemId ? 'Removing…' : 'Remove'}
                          </button>
                        </div>
                        <span
                          className={`tabular-nums shrink-0 font-medium ${
                            unpriced ? 'text-amber' : 'text-ink'
                          }`}
                        >
                          {formatInrFromPaise(item.lineTotalPaise)}
                        </span>
                      </li>
                    );
                  })}
                </ul>
                <dl className="space-y-2 border-t border-[#E5DDD6] pt-3 text-xs">
                  <div className="flex justify-between">
                    <dt className="text-stone">GST</dt>
                    <dd className="tabular-nums text-ink">{formatInrFromPaise(cart.totals?.gstPaise ?? 0)}</dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-stone">Shipping</dt>
                    <dd className="tabular-nums text-ink">{(cart.totals?.shippingPaise ?? 0) === 0 ? 'FREE' : formatInrFromPaise(cart.totals?.shippingPaise)}</dd>
                  </div>
                  <div className="flex justify-between border-t border-[#E5DDD6] pt-2 text-sm font-semibold">
                    <dt className="text-ink">Total (INR ₹)</dt>
                    <dd className="tabular-nums text-ink">{formatInrFromPaise(cart.totals?.finalTotalPaise)}</dd>
                  </div>
                </dl>
                <p className="text-[11px] text-stone">
                  Sign in on the left to choose your delivery address and place your order.
                </p>
              </aside>
            </div>
          ) : (
            <form onSubmit={handlePlaceOrder} className="grid grid-cols-1 gap-8 lg:grid-cols-3">
              <div className="space-y-6 lg:col-span-2">
                {/* 1. Delivery Address */}
                <section className="rounded-[6px] border border-[#E5DDD6] bg-white p-6">
                  <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                    <h2 className="font-display text-2xl font-normal text-ink">1. Delivery Address</h2>
                    {addresses.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setUseInlineAddress((p) => !p)}
                        className="cursor-pointer text-xs font-medium text-heritage hover:underline"
                      >
                        {useInlineAddress ? 'Use saved address' : 'Enter a new address'}
                      </button>
                    )}
                  </div>

                  {!useInlineAddress && addresses.length > 0 ? (
                    <div className="space-y-3">
                      {addresses.map((addr) => (
                        <label key={addr.id} className="flex cursor-pointer items-start gap-3 rounded-[4px] border border-[#E5DDD6] p-4 hover:border-heritage/60">
                          <input
                            type="radio"
                            name="savedAddress"
                            checked={selectedAddressId === addr.id}
                            onChange={() => setSelectedAddressId(addr.id)}
                            className="mt-1 accent-heritage"
                          />
                          <div className="text-xs">
                            <p className="font-semibold text-ink">{addr.label} — {addr.recipientName}</p>
                            <p className="text-stone">{addr.line1}, {addr.city}, {addr.state} — {addr.pincode}</p>
                          </div>
                        </label>
                      ))}
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 text-xs">
                      <input required value={recipientName} onChange={(e) => setRecipientName(e.target.value)} placeholder="Full Name *" className="rounded-[4px] border border-[#E5DDD6] bg-[#FAF7F0] px-3.5 py-2.5 text-ink focus:border-heritage focus:outline-none" />
                      <input required value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="Mobile Number *" className="rounded-[4px] border border-[#E5DDD6] bg-[#FAF7F0] px-3.5 py-2.5 text-ink focus:border-heritage focus:outline-none" />
                      <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email Address (for order updates)" className="rounded-[4px] border border-[#E5DDD6] bg-[#FAF7F0] px-3.5 py-2.5 text-ink focus:border-heritage focus:outline-none sm:col-span-2" />
                      <input required value={line1} onChange={(e) => setLine1(e.target.value)} placeholder="Street Address / Flat / Building *" className="rounded-[4px] border border-[#E5DDD6] bg-[#FAF7F0] px-3.5 py-2.5 text-ink focus:border-heritage focus:outline-none sm:col-span-2" />
                      <input value={line2} onChange={(e) => setLine2(e.target.value)} placeholder="Landmark / Area (Optional)" className="rounded-[4px] border border-[#E5DDD6] bg-[#FAF7F0] px-3.5 py-2.5 text-ink focus:border-heritage focus:outline-none sm:col-span-2" />
                      <input required value={city} onChange={(e) => setCity(e.target.value)} placeholder="City *" className="rounded-[4px] border border-[#E5DDD6] bg-[#FAF7F0] px-3.5 py-2.5 text-ink focus:border-heritage focus:outline-none" />
                      <input required value={stateName} onChange={(e) => setStateName(e.target.value)} placeholder="State *" className="rounded-[4px] border border-[#E5DDD6] bg-[#FAF7F0] px-3.5 py-2.5 text-ink focus:border-heritage focus:outline-none" />
                      <input required maxLength={6} inputMode="numeric" value={pincode} onChange={(e) => setPincode(e.target.value.replace(/\D/g, ''))} placeholder="6-Digit Pincode *" className="tabular-nums rounded-[4px] border border-[#E5DDD6] bg-[#FAF7F0] px-3.5 py-2.5 text-ink focus:border-heritage focus:outline-none" />
                    </div>
                  )}
                </section>

                {/* 2. Payment Method */}
                <section className="rounded-[6px] border border-[#E5DDD6] bg-white p-6">
                  <h2 className="mb-4 font-display text-2xl font-normal text-ink">2. Payment Method</h2>
                  <div className="space-y-3">
                    <label className={`flex cursor-pointer items-start gap-3 rounded-[4px] border p-4 transition-colors ${paymentMethod === 'cod' ? 'border-heritage bg-[#FAF7F0]/60' : 'border-[#E5DDD6]'}`}>
                      <input
                        type="radio"
                        name="paymentMethod"
                        checked={paymentMethod === 'cod'}
                        onChange={() => setPaymentMethod('cod')}
                        className="mt-1 accent-heritage"
                      />
                      <div className="flex-1 text-xs">
                        <p className="flex items-center gap-2 font-semibold text-ink">
                          <Truck className="h-4 w-4 text-champagne-dark" /> Cash on Delivery (COD)
                        </p>
                        <p className="mt-0.5 text-stone">Pay at the time of insured delivery. Creates a real order immediately.</p>
                      </div>
                    </label>

                    <label className={`flex cursor-pointer items-start gap-3 rounded-[4px] border p-4 transition-colors ${paymentMethod === 'test_online' ? 'border-heritage bg-[#FAF7F0]/60' : 'border-[#E5DDD6]'}`}>
                      <input
                        type="radio"
                        name="paymentMethod"
                        checked={paymentMethod === 'test_online'}
                        onChange={() => setPaymentMethod('test_online')}
                        className="mt-1 accent-heritage"
                      />
                      <div className="flex-1 text-xs">
                        <p className="flex items-center gap-2 font-semibold text-ink">
                          <CreditCard className="h-4 w-4 text-champagne-dark" /> Test Online Payment (Instant Demo)
                        </p>
                        <p className="mt-0.5 text-stone">Simulates instant online payment approval while live Razorpay keys are unset.</p>
                      </div>
                    </label>
                  </div>
                </section>

                {/* 3. Optional GSTIN */}
                <section className="rounded-[6px] border border-[#E5DDD6] bg-white p-6">
                  <h2 className="mb-3 font-display text-2xl font-normal text-ink">3. GSTIN Invoice (Optional)</h2>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 text-xs">
                    <input value={gstin} onChange={(e) => setGstin(e.target.value.toUpperCase())} placeholder="15-character GSTIN" maxLength={15} className="tabular-nums rounded-[4px] border border-[#E5DDD6] bg-[#FAF7F0] px-3.5 py-2.5 text-ink" />
                    <input value={companyName} onChange={(e) => setCompanyName(e.target.value)} placeholder="Company Legal Name" className="rounded-[4px] border border-[#E5DDD6] bg-[#FAF7F0] px-3.5 py-2.5 text-ink" />
                  </div>
                </section>
              </div>

              {/* Order Summary Sidebar */}
              <aside className="space-y-4 self-start rounded-[6px] border border-[#E5DDD6] bg-[#FAF7F0] p-6">
                <h2 className="font-display text-2xl font-normal text-ink">Order Summary</h2>
                <ul className="divide-y divide-[#E5DDD6] text-xs">
                  {cart.items.map((item) => {
                    const unpriced =
                      item.lineTotalPaise === null ||
                      item.lineTotalPaise === undefined ||
                      item.lineTotalPaise <= 0;
                    return (
                      <li key={item.cartItemId} className="flex items-start justify-between gap-2 py-2.5">
                        <div className="min-w-0">
                          <p className="text-ink">{item.title} × {item.quantity}</p>
                          <button
                            type="button"
                            disabled={removingId === item.cartItemId}
                            onClick={() => handleRemoveCartItem(item.cartItemId)}
                            className="mt-0.5 cursor-pointer text-[11px] font-medium text-stone underline-offset-2 hover:text-crimson hover:underline disabled:opacity-50"
                          >
                            {removingId === item.cartItemId ? 'Removing…' : 'Remove'}
                          </button>
                        </div>
                        <span
                          className={`tabular-nums shrink-0 font-medium ${
                            unpriced ? 'text-amber' : 'text-ink'
                          }`}
                        >
                          {formatInrFromPaise(item.lineTotalPaise)}
                        </span>
                      </li>
                    );
                  })}
                </ul>

                <dl className="space-y-2 border-t border-[#E5DDD6] pt-3 text-xs">
                  <div className="flex justify-between">
                    <dt className="text-stone">GST</dt>
                    <dd className="tabular-nums text-ink">{formatInrFromPaise(cart.totals?.gstPaise ?? 0)}</dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-stone">Shipping</dt>
                    <dd className="tabular-nums text-ink">{(cart.totals?.shippingPaise ?? 0) === 0 ? 'FREE' : formatInrFromPaise(cart.totals?.shippingPaise)}</dd>
                  </div>
                  <div className="flex justify-between border-t border-[#E5DDD6] pt-2 text-sm font-semibold">
                    <dt className="text-ink">Total (INR ₹)</dt>
                    <dd className="tabular-nums text-ink">{formatInrFromPaise(cart.totals?.finalTotalPaise)}</dd>
                  </div>
                </dl>

                {hasUnpricedItem && (
                  <p className="rounded-[4px] border border-amber/40 bg-[#FBF4E6] p-3 text-xs text-ink">
                    Price is currently unavailable for one or more items. Remove the unavailable item above or contact our concierge to continue.
                  </p>
                )}

                {error && (
                  <div role="alert" className="rounded-[4px] border border-crimson/35 bg-[#FAEEEE] p-3 text-xs text-crimson">
                    <p>{error}</p>
                    {error.toLowerCase().includes('sign in') && (
                      <Link
                        href="/login?next=/checkout"
                        className="mt-1.5 inline-block font-semibold underline underline-offset-2 hover:text-heritage"
                      >
                        Sign in to continue
                      </Link>
                    )}
                  </div>
                )}

                <Button type="submit" className="w-full" disabled={placing || hasUnpricedItem}>
                  {placing ? 'Placing Order…' : paymentMethod === 'test_online' ? 'Pay & Place Order (Test)' : 'Place COD Order'}
                </Button>
              </aside>
            </form>
          )}
        </Container>
      </main>
      <Footer />
    </div>
  );
}
