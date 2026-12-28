import { useEffect, useState } from 'react';
import Link from '@/compat/link';
import { ShieldCheck } from 'lucide-react';
import { Header } from '@/components/layout/Header';
import { Footer } from '@/components/layout/Footer';
import { Container } from '@/components/ui/Container';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { AccountPageSkeleton } from '@/components/ui/Skeletons';
import { apiFetch } from '@/lib/api';
import { useAuth } from '@/context/AuthContext';

interface CertRow {
  id: number;
  qrToken: string;
  certLab: string | null;
  certNumber: string | null;
  bisHallmarkCode: string | null;
  verificationStatus: string;
  productName: string | null;
}

export default function CertificateVaultPage() {
  const { token, customer, loading } = useAuth();
  const [certs, setCerts] = useState<CertRow[]>([]);
  const [buybackStatus, setBuybackStatus] = useState<string | null>(null);

  useEffect(() => {
    if (!token) return;
    apiFetch<CertRow[]>('/account/certificates', { headers: { Authorization: `Bearer ${token}` } })
      .then((res) => setCerts(res.data))
      .catch(() => setCerts([]));
    apiFetch<{ message?: string; status: string }>('/buyback/estimate?amountInr=50000')
      .then((res) => setBuybackStatus(res.data.message || res.data.status))
      .catch(() => {});
  }, [token]);

  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <main className="flex-1 py-12">
        <Container className="max-w-4xl space-y-6">
          <div>
            <Badge tone="gold" className="mb-2">IN-08 • Digital Vault</Badge>
            <h1 className="font-display text-4xl font-medium text-ink">Digital Certificate Vault</h1>
          </div>

          {loading ? (
            <AccountPageSkeleton cards={2} />
          ) : !customer ? (
            <div className="rounded-sm border border-hairline bg-surface p-10 text-center">
              <p className="font-display text-2xl text-ink">Sign in to view your certificates.</p>
              <Link href="/login" className="mt-4 inline-block"><Button>Sign In</Button></Link>
            </div>
          ) : (
            <>
              <div className="rounded-sm border border-[#DBE2E6] bg-[#FFFFFF] p-4 text-xs text-stone">
                <strong className="text-ink">Buyback Estimator:</strong>{' '}
                {buybackStatus || 'Contact our concierge for a personalized buyback valuation on your certified piece.'}
              </div>

              {certs.length === 0 ? (
                <div className="rounded-sm border border-dashed border-hairline bg-surface p-10 text-center text-sm text-stone">
                  No verified digital certificates are linked to your account yet.
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  {certs.map((c) => (
                    <div key={c.id} className="rounded-sm border border-hairline bg-surface p-5">
                      <div className="flex items-center justify-between">
                        <ShieldCheck className="h-5 w-5 text-sage" />
                        <Badge tone={c.verificationStatus === 'verified' ? 'sage' : 'amber'}>
                          {c.verificationStatus}
                        </Badge>
                      </div>
                      <p className="mt-3 font-display text-xl text-ink">{c.productName || 'Certified Piece'}</p>
                      <p className="mt-1 text-xs text-stone">Lab: {c.certLab || '—'} • #{c.certNumber || '—'}</p>
                      <p className="mt-1 font-sans tabular-nums text-[11px] text-ink">QR Ref: {c.qrToken}</p>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}
        </Container>
      </main>
      <Footer />
    </div>
  );
}
