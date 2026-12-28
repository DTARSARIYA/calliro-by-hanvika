import { useState } from 'react';
import { useRouter } from '@/compat/navigation';
import { Button } from '@/components/ui/Button';
import { apiFetch } from '@/lib/api';
import { useAdminAuth, type AdminUser } from '@/context/AdminAuthContext';

export default function AdminLoginPage() {
  const router = useRouter();
  const { setSession } = useAdminAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      const res = await apiFetch<{ token: string; admin: AdminUser }>('/admin/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      });
      setSession(res.data.token, res.data.admin);
      router.push('/admin');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Admin login failed.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-ivory px-4">
      <div className="w-full max-w-md rounded-sm border border-hairline bg-surface p-8">
        <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-champagne-dark">
          Calliro by Hanvika • India
        </p>
        <h1 className="mt-1 font-display text-3xl font-medium text-ink">Admin Sign In</h1>
        <p className="mt-2 text-xs text-stone">
          Protected by server-side RBAC. Create an admin account via CLI before signing in.
        </p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Admin email"
            className="w-full rounded-sm border border-hairline bg-ivory px-3 py-2.5 text-sm"
          />
          <input
            type="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Password"
            className="w-full rounded-sm border border-hairline bg-ivory px-3 py-2.5 text-sm"
          />
          {error && (
            <p className="rounded-sm border border-crimson/40 bg-[#FAEEEE] p-3 text-xs text-crimson">
              {error}
            </p>
          )}
          <Button type="submit" className="w-full" disabled={busy}>
            {busy ? 'Signing in…' : 'Sign In to Admin Panel'}
          </Button>
        </form>
      </div>
    </div>
  );
}
