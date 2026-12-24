import { useEffect, useState } from 'react';
import Link from '@/compat/link';
import { Header } from '@/components/layout/Header';
import { Footer } from '@/components/layout/Footer';
import { Container } from '@/components/ui/Container';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { apiFetch } from '@/lib/api';
import { formatInrFromPaise } from '@/lib/format';
import { useAuth } from '@/context/AuthContext';
import { useCart } from '@/context/CartContext';

interface Address {
  id: number;
  label: string;
  recipientName: string;
  line1: string;
  city: string;
  state: string;
  pincode: string;
  isDefault: boolean;
}

export default function CheckoutPage() {
  const { customer, token, loading } = useAuth();
  const { cart } = useCart();
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [selectedAddressId, setSelectedAddressId] = useState<number | null>(null);
  const [gstin, setGstin] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!token) return;
    apiFetch<Address[]>('/account/addresses', {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((res) => {
        setAddresses(res.data);
        const def = res.data.find((a) => a.isDefault) || res.data[0];
        if (def) setSelectedAddressId(def.id);
      })
      .catch(() => {});
  }, [token]);

  async function handlePlaceOrder() {
    setError(null);
    if (!token || !selectedAddressId) {
      setError('Please select a delivery address.');
      return;
    }
    try {
      await apiFetch('/checkout/razorpay/order', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          addressId: selectedAddressId,
          gstin: gstin.trim() || undefined,
          companyName: companyName.trim() || undefined,
        }),
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Checkout is currently blocked.');
    }
  }

  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <main className="flex-1 py-12">
        <Container className="max-w-5xl">
          <div className="mb-8 flex flex-wrap items-center justify-between gap-2">
            <h1 className="font-display text-4xl font-medium text-ink">Checkout</h1>
            <Badge tone="amber">Razorpay Sandbox Gate Active</Badge>
          </div>

          {loading ? (
            <p className="text-sm text-stone">Loading…</p>
          ) : !customer ? (
            <div className="rounded-sm border border-hairline bg-surface p-10 text-center">
              <p className="font-display text-2xl text-ink">Sign in to proceed with checkout.</p>
              <Link href="/login" className="mt-4 inline-block"><Button>Sign In with OTP</Button></Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
              <div className="space-y-6 lg:col-span-2">
                <section className="rounded-sm border border-hairline bg-surface p-6">
                  <div className="mb-4 flex items-center justify-between">
                    <h2 className="font-display text-2xl text-ink">1. Delivery Address</h2>
                    <Link href="/account/addresses" className="text-xs text-champagne-dark hover:underline">
                      Manage Addresses
                    </Link>
                  </div>
                  {addresses.length === 0 ? (
                    <p className="text-xs text-stone">No saved address. Add one to check delivery serviceability.</p>
                  ) : (
                    <div className="space-y-3">
                      {addresses.map((addr) => (
                        <label key={addr.id} className="flex cursor-pointer items-start gap-3 rounded-sm border border-hairline p-4">
                          <input
                            type="radio"
                            name="address"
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
                  )}
                </section>

                <section className="rounded-sm border border-hairline bg-surface p-6">
                  <h2 className="mb-3 font-display text-2xl text-ink">2. GSTIN Invoice (Optional)</h2>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <input
                      value={gstin}
                      onChange={(e) => setGstin(e.target.value.toUpperCase())}
                      placeholder="15-character GSTIN"
                      maxLength={15}
                      className="rounded-sm border border-hairline bg-ivory px-3 py-2 text-xs text-ink"
                    />
                    <input
                      value={companyName}
                      onChange={(e) => setCompanyName(e.target.value)}
                      placeholder="Company Legal Name"
                      className="rounded-sm border border-hairline bg-ivory px-3 py-2 text-xs text-ink"
                    />
                  </div>
                </section>
              </div>

              <aside className="space-y-4 rounded-sm border border-hairline bg-surface p-6 self-start">
                <h2 className="font-display text-2xl text-ink">Payment Summary</h2>
                <dl className="space-y-2 text-xs">
                  <div className="flex justify-between">
                    <dt className="text-stone">Metal</dt>
                    <dd className="tabular-nums text-ink">{formatInrFromPaise(cart.totals?.metalSubtotalPaise)}</dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-stone">Diamond</dt>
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
                    <dt className="text-ink">Final Payable (INR ₹)</dt>
                    <dd className="tabular-nums text-ink">{formatInrFromPaise(cart.totals?.finalTotalPaise)}</dd>
                  </div>
                </dl>

                {cart.blockingReasons.length > 0 && (
                  <div className="rounded-sm border border-amber/40 bg-[#FBF4E6] p-3 text-[11px] text-amber">
                    <p className="font-semibold uppercase tracking-[0.08em]">Payment Blocked:</p>
                    <ul className="mt-1 list-disc pl-4 space-y-1">
                      {cart.blockingReasons.map((r, i) => <li key={i}>{r}</li>)}
                    </ul>
                  </div>
                )}

                {error && (
                  <p className="rounded-sm border border-crimson/40 bg-[#FAEEEE] p-3 text-xs text-crimson">
                    {error}
                  </p>
                )}

                <Button
                  className="w-full"
                  disabled={!cart.canProceedToPayment || !selectedAddressId}
                  onClick={handlePlaceOrder}
                >
                  Pay with Razorpay (Sandbox)
                </Button>
              </aside>
            </div>
          )}
        </Container>
      </main>
      <Footer />
    </div>
  );
}
