import { useState } from 'react';
import { useRouter, useSearchParams } from '@/compat/navigation';
import { Header } from '@/components/layout/Header';
import { Footer } from '@/components/layout/Footer';
import { Container } from '@/components/ui/Container';
import { Button } from '@/components/ui/Button';
import { apiFetch } from '@/lib/api';
import { useAuth, type CustomerProfile } from '@/context/AuthContext';
import { useDocumentMeta } from '@/lib/useDocumentMeta';

const GUEST_TOKEN_KEY = 'calliro_guest_cart_token';

function getSafeNextPath(raw: string | null): string {
  if (!raw) return '/account';
  if (raw.startsWith('/') && !raw.startsWith('//') && !raw.startsWith('/\\')) {
    return raw;
  }
  return '/account';
}

export default function LoginPage() {
  useDocumentMeta('Sign In or Create Account | Calliro by Hanvika');
  const router = useRouter();
  const searchParams = useSearchParams();
  const safeNext = getSafeNextPath(searchParams.get('next'));
  const initialMode = searchParams.get('mode') === 'register' ? 'register' : 'login';

  const { setSession } = useAuth();
  const [authMode, setAuthMode] = useState<'login' | 'register'>(initialMode);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  function switchMode(next: 'login' | 'register') {
    setAuthMode(next);
    setError(null);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      const endpoint = authMode === 'register' ? '/auth/register' : '/auth/login';
      const guestToken =
        typeof window !== 'undefined' ? localStorage.getItem(GUEST_TOKEN_KEY) : null;
      const headers: Record<string, string> = {};
      if (guestToken) {
        headers['x-cart-token'] = guestToken;
      }

      const body =
        authMode === 'register'
          ? {
              fullName: fullName.trim(),
              email: email.trim(),
              phone: phone.trim(),
              password,
              ...(guestToken ? { guestCartToken: guestToken } : {}),
            }
          : {
              email: email.trim(),
              password,
              ...(guestToken ? { guestCartToken: guestToken } : {}),
            };

      const res = await apiFetch<{ token: string; customer: CustomerProfile }>(endpoint, {
        method: 'POST',
        headers,
        body: JSON.stringify(body),
      });
      if (guestToken && typeof window !== 'undefined') {
        localStorage.removeItem(GUEST_TOKEN_KEY);
      }
      setSession(res.data.token, res.data.customer);
      router.push(safeNext);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : authMode === 'register'
            ? 'Unable to create account.'
            : 'Unable to sign in.'
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col bg-ivory">
      <Header />
      <main className="flex-1 py-16">
        <Container className="max-w-md">
          <div className="rounded-[2px] border border-hairline bg-surface p-8">
            <h1 className="font-display text-3xl font-normal text-ink">
              {authMode === 'login' ? 'Sign In' : 'Create Account'}
            </h1>
            <p className="mt-1.5 text-xs text-stone">
              {safeNext === '/checkout'
                ? 'Please sign in or create an account to complete your order. Your shopping bag will be preserved.'
                : authMode === 'login'
                  ? 'Sign in with your email address and password.'
                  : 'Create your Calliro account to save addresses, wishlist, and orders.'}
            </p>

            {/* Sign In / Create Account Switcher */}
            <div className="mt-6 flex border-b border-hairline">
              {(
                [
                  { id: 'login', label: 'Sign In' },
                  { id: 'register', label: 'Create Account' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => switchMode(tab.id)}
                  className={`flex-1 cursor-pointer border-b-2 pb-2.5 text-xs font-medium transition-colors ${
                    authMode === tab.id
                      ? 'border-heritage text-heritage'
                      : 'border-transparent text-stone hover:text-ink'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              {authMode === 'register' && (
                <div>
                  <label htmlFor="auth-name" className="mb-1.5 block text-[11px] font-medium text-stone">
                    Full Name
                  </label>
                  <input
                    id="auth-name"
                    type="text"
                    required
                    minLength={2}
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Enter your full name"
                    className="w-full rounded-[2px] border border-hairline bg-ivory px-3 py-2.5 text-sm text-ink focus:border-heritage focus:outline-none"
                  />
                </div>
              )}

              <div>
                <label htmlFor="auth-email" className="mb-1.5 block text-[11px] font-medium text-stone">
                  Email Address
                </label>
                <input
                  id="auth-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full rounded-[2px] border border-hairline bg-ivory px-3 py-2.5 text-sm text-ink focus:border-heritage focus:outline-none"
                />
              </div>

              {authMode === 'register' && (
                <div>
                  <label htmlFor="auth-phone" className="mb-1.5 block text-[11px] font-medium text-stone">
                    Mobile Number
                  </label>
                  <input
                    id="auth-phone"
                    type="tel"
                    inputMode="numeric"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').slice(0, 12))}
                    placeholder="10-digit Indian mobile number"
                    className="w-full rounded-[2px] border border-hairline bg-ivory px-3 py-2.5 text-sm text-ink focus:border-heritage focus:outline-none"
                  />
                </div>
              )}

              <div>
                <label htmlFor="auth-password" className="mb-1.5 block text-[11px] font-medium text-stone">
                  Password
                </label>
                <input
                  id="auth-password"
                  type="password"
                  required
                  minLength={authMode === 'register' ? 8 : 1}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={authMode === 'register' ? 'Minimum 8 characters' : 'Enter your password'}
                  className="w-full rounded-[2px] border border-hairline bg-ivory px-3 py-2.5 text-sm text-ink focus:border-heritage focus:outline-none"
                />
              </div>

              <Button type="submit" className="w-full" disabled={busy}>
                {busy
                  ? authMode === 'register'
                    ? 'Creating Account…'
                    : 'Signing In…'
                  : authMode === 'register'
                    ? 'Create Account'
                    : 'Sign In'}
              </Button>
            </form>

            {error && (
              <p className="mt-4 rounded-[2px] border border-crimson/40 bg-[#FAEEEE] p-3 text-xs text-crimson">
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
