import { useCallback, useEffect, useState } from 'react';
import Link from '@/compat/link';
import { Trash2 } from 'lucide-react';
import { Header } from '@/components/layout/Header';
import { Footer } from '@/components/layout/Footer';
import { Container } from '@/components/ui/Container';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { AccountPageSkeleton } from '@/components/ui/Skeletons';
import { apiFetch } from '@/lib/api';
import { useAuth } from '@/context/AuthContext';

interface Address {
  id: number;
  label: string;
  recipientName: string;
  phone: string;
  line1: string;
  line2: string | null;
  city: string;
  state: string;
  stateCode: string | null;
  pincode: string;
  isDefault: boolean;
}

export default function AddressesPage() {
  const { token, customer, loading } = useAuth();
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [form, setForm] = useState({
    label: 'Home',
    recipientName: '',
    phone: '',
    line1: '',
    line2: '',
    city: '',
    state: '',
    stateCode: '',
    pincode: '',
    isDefault: false,
  });
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!successMsg) return;
    const timer = window.setTimeout(() => setSuccessMsg(null), 2000);
    return () => window.clearTimeout(timer);
  }, [successMsg]);

  const loadAddresses = useCallback(async () => {
    if (!token) return;
    const res = await apiFetch<Address[]>('/account/addresses', {
      headers: { Authorization: `Bearer ${token}` },
    });
    setAddresses(res.data);
  }, [token]);

  useEffect(() => {
    loadAddresses();
  }, [loadAddresses]);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!token) return;
    setError(null);
    setSuccessMsg(null);
    try {
      await apiFetch('/account/addresses', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body: JSON.stringify(form),
      });
      setForm({
        label: 'Home',
        recipientName: '',
        phone: '',
        line1: '',
        line2: '',
        city: '',
        state: '',
        stateCode: '',
        pincode: '',
        isDefault: false,
      });
      setSuccessMsg('Address Saved Successfully.');
      await loadAddresses();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save address.');
    }
  }

  async function handleDelete(id: number) {
    if (!token) return;
    await apiFetch(`/account/addresses/${id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    await loadAddresses();
  }

  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <main className="flex-1 py-12">
        <Container className="max-w-5xl">
          {loading ? (
            <AccountPageSkeleton cards={2} />
          ) : !customer ? (
            <div className="rounded-sm border border-hairline bg-surface p-10 text-center">
              <p className="font-display text-2xl text-ink">Please sign in to manage addresses.</p>
              <Link href="/login" className="mt-4 inline-block"><Button>Sign In</Button></Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
              <div className="space-y-4">
                <h1 className="font-display text-3xl text-ink">Saved Addresses</h1>
                {addresses.length === 0 ? (
                  <p className="rounded-sm border border-dashed border-hairline bg-surface p-6 text-xs text-stone">
                    No saved addresses yet.
                  </p>
                ) : (
                  addresses.map((addr) => (
                    <div key={addr.id} className="rounded-sm border border-hairline bg-surface p-5">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-semibold uppercase tracking-[0.1em] text-ink">
                              {addr.label}
                            </span>
                            {addr.isDefault && <Badge tone="sage">Default</Badge>}
                          </div>
                          <p className="mt-2 text-sm font-medium text-ink">{addr.recipientName}</p>
                          <p className="text-xs text-stone">
                            {addr.line1}
                            {addr.line2 ? `, ${addr.line2}` : ''}
                          </p>
                          <p className="text-xs text-stone">
                            {addr.city}, {addr.state} — {addr.pincode}
                          </p>
                          <p className="mt-1 text-xs text-stone">Phone: {addr.phone}</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleDelete(addr.id)}
                          aria-label="Delete address"
                          className="text-stone hover:text-crimson"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>

              <form onSubmit={handleCreate} className="space-y-3 rounded-sm border border-hairline bg-surface p-6">
                <h2 className="font-display text-2xl text-ink">Add New Address</h2>
                <div className="grid grid-cols-2 gap-3">
                  <input required placeholder="Label (Home/Office)" value={form.label} onChange={(e) => setForm({ ...form, label: e.target.value })} className="rounded-sm border border-hairline bg-ivory px-3 py-2 text-xs" />
                  <input required placeholder="Recipient Name" value={form.recipientName} onChange={(e) => setForm({ ...form, recipientName: e.target.value })} className="rounded-sm border border-hairline bg-ivory px-3 py-2 text-xs" />
                </div>
                <input required placeholder="10-digit Indian Phone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value.replace(/\D/g, '').slice(0, 10) })} className="w-full rounded-sm border border-hairline bg-ivory px-3 py-2 text-xs" />
                <input required placeholder="Address Line 1" value={form.line1} onChange={(e) => setForm({ ...form, line1: e.target.value })} className="w-full rounded-sm border border-hairline bg-ivory px-3 py-2 text-xs" />
                <input placeholder="Address Line 2 (Optional)" value={form.line2} onChange={(e) => setForm({ ...form, line2: e.target.value })} className="w-full rounded-sm border border-hairline bg-ivory px-3 py-2 text-xs" />
                <div className="grid grid-cols-2 gap-3">
                  <input required placeholder="City" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} className="rounded-sm border border-hairline bg-ivory px-3 py-2 text-xs" />
                  <input required placeholder="State" value={form.state} onChange={(e) => setForm({ ...form, state: e.target.value })} className="rounded-sm border border-hairline bg-ivory px-3 py-2 text-xs" />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <input placeholder="GST State Code (e.g. 27)" value={form.stateCode} onChange={(e) => setForm({ ...form, stateCode: e.target.value })} className="rounded-sm border border-hairline bg-ivory px-3 py-2 text-xs" />
                  <input required placeholder="6-digit Pincode" value={form.pincode} onChange={(e) => setForm({ ...form, pincode: e.target.value.replace(/\D/g, '').slice(0, 6) })} className="rounded-sm border border-hairline bg-ivory px-3 py-2 text-xs" />
                </div>
                <label className="flex items-center gap-2 text-xs text-ink">
                  <input type="checkbox" checked={form.isDefault} onChange={(e) => setForm({ ...form, isDefault: e.target.checked })} />
                  Set as default address
                </label>
                {error && <p className="text-xs text-crimson">{error}</p>}
                {successMsg && <p className="text-xs font-medium text-green-600">{successMsg}</p>}
                <Button type="submit" className="w-full">Save Address</Button>
              </form>
            </div>
          )}
        </Container>
      </main>
      <Footer />
    </div>
  );
}
