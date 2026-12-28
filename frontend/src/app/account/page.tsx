import { useEffect, useState } from 'react';
import Link from '@/compat/link';
import { Header } from '@/components/layout/Header';
import { Footer } from '@/components/layout/Footer';
import { Container } from '@/components/ui/Container';
import { Button } from '@/components/ui/Button';
import { AccountPageSkeleton } from '@/components/ui/Skeletons';
import { apiFetch } from '@/lib/api';
import { useAuth } from '@/context/AuthContext';

export default function AccountPage() {
  const { customer, token, loading, refreshProfile, logout } = useAuth();
  const [fullName, setFullName] = useState('');
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  useEffect(() => {
    if (customer?.fullName) setFullName(customer.fullName);
  }, [customer?.fullName]);

  async function saveProfile(e: React.FormEvent) {
    e.preventDefault();
    if (!token) return;
    setStatusMsg(null);
    await apiFetch('/account/profile', {
      method: 'PUT',
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify({ fullName }),
    });
    await refreshProfile();
    setStatusMsg('Profile updated.');
  }

  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <main className="flex-1 py-12">
        <Container className="max-w-4xl">
          {loading ? (
            <AccountPageSkeleton cards={4} />
          ) : !customer ? (
            <div className="rounded-sm border border-hairline bg-surface p-10 text-center">
              <h1 className="font-display text-3xl text-ink">Sign in to view your account</h1>
              <p className="mt-2 text-xs text-stone">
                Manage addresses, saved wishlist, digital certificates, and order tracking.
              </p>
              <Link href="/login" className="mt-5 inline-block">
                <Button>Sign In with OTP</Button>
              </Link>
            </div>
          ) : (
            <div className="space-y-8">
              <div className="flex flex-col justify-between gap-4 border-b border-hairline pb-5 sm:flex-row sm:items-end">
                <div>
                  <h1 className="font-display text-4xl font-medium text-ink">My Account</h1>
                  <p className="mt-1 text-xs text-stone">{customer.email || customer.phone}</p>
                </div>
                <Button variant="outline" onClick={logout}>Sign Out</Button>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <Link href="/account/orders" className="rounded-sm border border-hairline bg-surface p-5 hover:border-champagne">
                  <p className="font-display text-2xl text-ink">Orders</p>
                  <p className="mt-1 text-xs text-stone">History &amp; tracking timeline</p>
                </Link>
                <Link href="/account/addresses" className="rounded-sm border border-hairline bg-surface p-5 hover:border-champagne">
                  <p className="font-display text-2xl text-ink">Addresses</p>
                  <p className="mt-1 text-xs text-stone">Saved Indian addresses</p>
                </Link>
                <Link href="/account/wishlist" className="rounded-sm border border-hairline bg-surface p-5 hover:border-champagne">
                  <p className="font-display text-2xl text-ink">Wishlist</p>
                  <p className="mt-1 text-xs text-stone">Saved lab-grown pieces</p>
                </Link>
                <Link href="/account/certificates" className="rounded-sm border border-hairline bg-surface p-5 hover:border-champagne">
                  <p className="font-display text-2xl text-ink">Certificate Vault</p>
                  <p className="mt-1 text-xs text-stone">QR ownership &amp; PDFs</p>
                </Link>
              </div>

              <form onSubmit={saveProfile} className="max-w-md space-y-4 rounded-sm border border-hairline bg-surface p-6">
                <h2 className="font-display text-2xl text-ink">Profile Details</h2>
                <div>
                  <label className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.12em] text-stone">
                    Full Name
                  </label>
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Enter full name"
                    className="w-full rounded-sm border border-hairline bg-ivory px-3 py-2 text-sm text-ink focus:border-champagne focus:outline-none"
                  />
                </div>
                <Button type="submit">Save Profile</Button>
                {statusMsg && <p className="text-xs text-sage">{statusMsg}</p>}
              </form>
            </div>
          )}
        </Container>
      </main>
      <Footer />
    </div>
  );
}
