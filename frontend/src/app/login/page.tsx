import { useState } from 'react';
import { useRouter } from '@/compat/navigation';
import { Header } from '@/components/layout/Header';
import { Footer } from '@/components/layout/Footer';
import { Container } from '@/components/ui/Container';
import { Button } from '@/components/ui/Button';
import { apiFetch } from '@/lib/api';
import { useAuth, type CustomerProfile } from '@/context/AuthContext';

export default function LoginPage() {
  const router = useRouter();
  const { setSession } = useAuth();
  const [channel, setChannel] = useState<'phone' | 'email'>('phone');
  const [target, setTarget] = useState('');
  const [fullName, setFullName] = useState('');
  const [code, setCode] = useState('');
  const [step, setStep] = useState<'request' | 'verify'>('request');
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function handleRequestOtp(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setNotice(null);
    setBusy(true);
    try {
      const res = await apiFetch<{ adapterNotice: string | null }>('/auth/otp/request', {
        method: 'POST',
        body: JSON.stringify({ channel, target }),
      });
      setNotice(
        res.data.adapterNotice ||
          `OTP sent to your ${channel === 'email' ? 'email address' : 'mobile number'}.`
      );
      setStep('verify');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to request OTP.');
    } finally {
      setBusy(false);
    }
  }

  async function handleVerifyOtp(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      const res = await apiFetch<{ token: string; customer: CustomerProfile }>('/auth/otp/verify', {
        method: 'POST',
        body: JSON.stringify({
          channel,
          target,
          code,
          fullName: fullName.trim() || undefined,
        }),
      });
      setSession(res.data.token, res.data.customer);
      router.push('/account');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'OTP verification failed.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <main className="flex-1 py-16">
        <Container className="max-w-md">
          <div className="rounded-sm border border-hairline bg-surface p-8">
            <h1 className="font-display text-3xl font-medium text-ink">Customer Sign In</h1>
            <p className="mt-2 text-xs text-stone">
              Sign in securely with your Indian mobile number or email OTP.
            </p>

            <div className="mt-6 grid grid-cols-2 gap-2">
              {(['phone', 'email'] as const).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => {
                    setChannel(mode);
                    setStep('request');
                    setError(null);
                    setNotice(null);
                  }}
                  className={`rounded-sm border py-2 text-xs font-semibold uppercase tracking-[0.1em] ${
                    channel === mode
                      ? 'border-heritage bg-heritage text-ivory'
                      : 'border-hairline text-stone hover:border-champagne'
                  }`}
                >
                  {mode === 'phone' ? 'Phone OTP' : 'Email OTP'}
                </button>
              ))}
            </div>

            {step === 'request' ? (
              <form onSubmit={handleRequestOtp} className="mt-6 space-y-4">
                <div>
                  <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.12em] text-stone">
                    {channel === 'phone' ? 'Indian Mobile Number' : 'Email Address'}
                  </label>
                  <input
                    type={channel === 'email' ? 'email' : 'tel'}
                    required
                    value={target}
                    onChange={(e) => setTarget(e.target.value)}
                    placeholder={channel === 'phone' ? '10-digit mobile number' : 'you@example.com'}
                    className="w-full rounded-sm border border-hairline bg-ivory px-3 py-2.5 text-sm text-ink focus:border-champagne focus:outline-none"
                  />
                </div>
                <Button type="submit" className="w-full" disabled={busy}>
                  {busy ? 'Sending…' : 'Send OTP'}
                </Button>
              </form>
            ) : (
              <form onSubmit={handleVerifyOtp} className="mt-6 space-y-4">
                <div>
                  <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.12em] text-stone">
                    6-Digit OTP
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    required
                    value={code}
                    onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
                    placeholder="Enter 6-digit code"
                    className="w-full rounded-sm border border-hairline bg-ivory px-3 py-2.5 text-sm tracking-[0.25em] text-ink focus:border-champagne focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.12em] text-stone">
                    Full Name (optional for new accounts)
                  </label>
                  <input
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Your name"
                    className="w-full rounded-sm border border-hairline bg-ivory px-3 py-2.5 text-sm text-ink focus:border-champagne focus:outline-none"
                  />
                </div>
                <Button type="submit" className="w-full" disabled={busy}>
                  {busy ? 'Verifying…' : 'Verify & Sign In'}
                </Button>
                <button
                  type="button"
                  onClick={() => setStep('request')}
                  className="w-full text-center text-xs text-stone hover:text-ink"
                >
                  Change {channel} or resend OTP
                </button>
              </form>
            )}

            {notice && (
              <p className="mt-4 rounded-sm border border-hairline bg-ivory p-3 text-xs text-stone">
                {notice}
              </p>
            )}
            {error && (
              <p className="mt-4 rounded-sm border border-crimson/40 bg-[#FAEEEE] p-3 text-xs text-crimson">
                {error}
              </p>
            )}
          </div>
        </Container>
      </main>
      <Footer />
    </div>
  );
}
