import { useState } from 'react';
import { Header } from '@/components/layout/Header';
import { Footer } from '@/components/layout/Footer';
import { Container } from '@/components/ui/Container';
import { Button } from '@/components/ui/Button';
import { OrderTimeline } from '@/components/orders/OrderTimeline';
import { apiFetch } from '@/lib/api';

interface TrackData {
  orderNumber: string;
  status: string;
  history: Array<{ status: string; note: string | null; createdAt: string }>;
  shipment: { courierPartner: string | null; awbTrackingId: string | null } | null;
}

function getOrderStageBadge(status: string): {
  label: string;
  className: string;
} {
  const normalized = String(status || '').toLowerCase();
  const label = normalized.replace(/_/g, ' ');
  switch (normalized) {
    case 'delivered':
      return {
        label,
        className: 'border-[#ABEFC6] bg-[#ECFDF3] text-[#067647]',
      };
    case 'shipped':
      return {
        label,
        className: 'border-[#B8D8E8] bg-[#EEF6FA] text-[#00557A]',
      };
    case 'certified':
      return {
        label,
        className: 'border-[#C7D2FE] bg-[#EEF2FF] text-[#3730A3]',
      };
    case 'crafting':
      return {
        label,
        className: 'border-[#E4D1D2] bg-[#F7F0F0] text-[#7D5153]',
      };
    case 'pending_payment':
      return {
        label,
        className: 'border-[#E6D1AC] bg-[#F9F2E6] text-amber',
      };
    case 'cancelled':
      return {
        label,
        className: 'border-[#E3C6C9] bg-[#F9EEEE] text-crimson',
      };
    case 'confirmed':
    default:
      return {
        label,
        className: 'border-[#DFD1B8] bg-[#F5EFE6] text-champagne-dark',
      };
  }
}

export default function TrackOrderPage() {
  const [orderNumber, setOrderNumber] = useState('');
  const [contact, setContact] = useState('');
  const [result, setResult] = useState<TrackData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function handleLookup(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setResult(null);
    setBusy(true);
    try {
      const res = await apiFetch<TrackData>(
        `/orders/track?orderNumber=${encodeURIComponent(orderNumber)}&contact=${encodeURIComponent(contact)}`
      );
      setResult(res.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to find order.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <main className="flex-1 py-14">
        <Container className="max-w-3xl">
          <div className="rounded-sm border border-hairline bg-surface p-8">
            <h1 className="font-display text-4xl font-medium text-ink">Track Your Order</h1>
            <p className="mt-2 text-xs text-stone">
              Enter your order number and the registered email or Indian mobile number.
            </p>

            <form onSubmit={handleLookup} className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-3">
              <input
                required
                value={orderNumber}
                onChange={(e) => setOrderNumber(e.target.value)}
                placeholder="Order # (e.g. CBH-...)"
                className="rounded-sm border border-hairline bg-ivory px-3 py-2.5 text-xs text-ink"
              />
              <input
                required
                value={contact}
                onChange={(e) => setContact(e.target.value)}
                placeholder="Email or 10-digit phone"
                className="rounded-sm border border-hairline bg-ivory px-3 py-2.5 text-xs text-ink"
              />
              <Button type="submit" disabled={busy}>
                {busy ? 'Searching…' : 'Track Order'}
              </Button>
            </form>

            {error && (
              <p className="mt-4 rounded-sm border border-crimson/40 bg-[#FAEEEE] p-3 text-xs text-crimson">
                {error}
              </p>
            )}

            {result && (
              <div className="mt-8 space-y-6 border-t border-hairline pt-6">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-semibold text-ink">{result.orderNumber}</p>
                  {(() => {
                    const stage = getOrderStageBadge(result.status);
                    return (
                      <span
                        className={`inline-flex items-center rounded-full border px-3 py-1 text-[11px] font-semibold capitalize tracking-[0.04em] ${stage.className}`}
                      >
                        {stage.label}
                      </span>
                    );
                  })()}
                </div>
                <OrderTimeline status={result.status} />
                {result.shipment?.awbTrackingId && (
                  <p className="text-xs text-stone">
                    Tracking ID ({result.shipment.courierPartner || 'Courier'}):{' '}
                    <span className="font-medium text-ink">{result.shipment.awbTrackingId}</span>
                  </p>
                )}
              </div>
            )}
          </div>
        </Container>
      </main>
      <Footer />
    </div>
  );
}
