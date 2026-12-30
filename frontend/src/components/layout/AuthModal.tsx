import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import { ShieldCheck, X } from 'lucide-react';
import { BrandLogo } from '@/components/ui/BrandLogo';
import { useCmsBootstrap } from '@/context/CmsBootstrapContext';
import { useAuth, type CustomerProfile } from '@/context/AuthContext';
import { apiFetch } from '@/lib/api';

const GUEST_TOKEN_KEY = 'calliro_guest_cart_token';

interface AuthModalProps {
  open: boolean;
  onClose: () => void;
}

export function AuthModal({ open, onClose }: AuthModalProps) {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [fullName, setFullName] = useState('');
  const [status, setStatus] = useState<string | null>(null);
  const [isSuccess, setIsSuccess] = useState(false);
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();
  const timerRef = useRef<number | null>(null);
  const { setSession } = useAuth();
  const { globalTemplate } = useCmsBootstrap();

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    };
  }, []);
  const headerCfg = (globalTemplate?.sections?.find((s) => s.type === 'header')?.config || {}) as {
    authModalImage?: string;
  };
  const authImageUrl =
    (typeof headerCfg.authModalImage === 'string' && headerCfg.authModalImage.trim()) ||
    '/images/calliro/occ-engagement.jpg';

  if (!open) return null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    const cleanEmail = email.trim().toLowerCase();

    if (mode === 'register') {
      if (!fullName.trim()) {
        setIsSuccess(false);
        setStatus('Please enter your full name.');
        return;
      }
      if (phone.replace(/\D/g, '').length < 10) {
        setIsSuccess(false);
        setStatus('Please enter a valid 10-digit mobile number.');
        return;
      }
      if (!cleanEmail || !cleanEmail.includes('@')) {
        setIsSuccess(false);
        setStatus('Please enter a valid email address.');
        return;
      }
      if (password.length < 8) {
        setIsSuccess(false);
        setStatus('Password must be at least 8 characters.');
        return;
      }

      setBusy(true);
      try {
        const guestToken =
          typeof window !== 'undefined' ? localStorage.getItem(GUEST_TOKEN_KEY) : null;
        await apiFetch<{ token: string; customer: CustomerProfile }>('/auth/register', {
          method: 'POST',
          headers: guestToken ? { 'x-cart-token': guestToken } : undefined,
          body: JSON.stringify({
            fullName: fullName.trim(),
            email: cleanEmail,
            phone: phone.replace(/\D/g, ''),
            password,
            ...(guestToken ? { guestCartToken: guestToken } : {}),
          }),
        });
        setIsSuccess(true);
        setStatus('Successfully registered');
        timerRef.current = window.setTimeout(() => {
          setStatus(null);
          setIsSuccess(false);
          setPassword('');
          setMode('login');
        }, 1500);
      } catch (err) {
        setIsSuccess(false);
        setStatus(err instanceof Error ? err.message : 'Unable to register. Please try again.');
      } finally {
        setBusy(false);
      }
      return;
    }

    // Login validation against real backend API
    if (!cleanEmail || !cleanEmail.includes('@')) {
      setIsSuccess(false);
      setStatus('Please enter a valid email address.');
      return;
    }
    if (!password) {
      setIsSuccess(false);
      setStatus('Please enter your password.');
      return;
    }

    setBusy(true);
    try {
      const guestToken =
        typeof window !== 'undefined' ? localStorage.getItem(GUEST_TOKEN_KEY) : null;
      const res = await apiFetch<{ token: string; customer: CustomerProfile }>('/auth/login', {
        method: 'POST',
        headers: guestToken ? { 'x-cart-token': guestToken } : undefined,
        body: JSON.stringify({
          email: cleanEmail,
          password,
          ...(guestToken ? { guestCartToken: guestToken } : {}),
        }),
      });
      if (guestToken && typeof window !== 'undefined') {
        localStorage.removeItem(GUEST_TOKEN_KEY);
      }
      setSession(res.data.token, res.data.customer);
      setIsSuccess(true);
      setStatus("Successfully Loggined, You'r Welcome.");
      timerRef.current = window.setTimeout(() => {
        setStatus(null);
        setIsSuccess(false);
        onClose();
        navigate('/');
      }, 1500);
    } catch (err) {
      setIsSuccess(false);
      setStatus(err instanceof Error ? err.message : 'Invalid email or password.');
    } finally {
      setBusy(false);
    }
  }

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={mode === 'login' ? 'Login' : 'Register'}
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-4 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        className="relative grid w-full max-w-[780px] grid-cols-1 overflow-hidden rounded-[8px] bg-white shadow-2xl md:grid-cols-2"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Close Button */}
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="absolute right-4 top-4 z-10 flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-ink transition-colors hover:bg-neutral-100"
        >
          <X className="h-5 w-5" />
        </button>

        {/* Left Editorial Image */}
        <div className="relative hidden min-h-[460px] overflow-hidden bg-[#F6F1E5] md:block">
          <img
            src={authImageUrl}
            alt="Calliro Fine Jewellery"
            className="h-full w-full object-cover object-center"
          />
        </div>

        {/* Right Form Panel */}
        <div className="flex flex-col items-center justify-center px-8 py-12 text-center sm:px-10">
          <BrandLogo tone="heritage" size="md" />

          <p className="mt-5 text-[13.5px] text-ink/80">
            {mode === 'login'
              ? 'Login to access your rewards & exclusive benefits'
              : 'Register to access your rewards & exclusive benefits'}
          </p>

          <form onSubmit={handleSubmit} className="mt-6 w-full space-y-4">
            {mode === 'register' && (
              <>
                <input
                  type="text"
                  value={fullName}
                  onChange={(e) => {
                    setFullName(e.target.value);
                    setStatus(null);
                  }}
                  placeholder="Full Name"
                  className="h-[44px] w-full rounded-[6px] border border-hairline bg-white px-4 text-[13.5px] text-ink placeholder:text-stone/70 focus:border-heritage focus:outline-none"
                />

                <div className="flex h-[44px] items-center overflow-hidden rounded-[6px] border border-hairline bg-white focus-within:border-heritage">
                  <span className="flex h-full items-center border-r border-hairline px-3.5 text-[13.5px] font-medium text-ink">
                    +91
                  </span>
                  <input
                    type="tel"
                    maxLength={10}
                    value={phone}
                    onChange={(e) => {
                      setPhone(e.target.value.replace(/\D/g, ''));
                      setStatus(null);
                    }}
                    placeholder="Mobile Number"
                    className="h-full flex-1 bg-transparent px-3.5 text-[13.5px] text-ink placeholder:text-stone/70 focus:outline-none"
                  />
                </div>
              </>
            )}

            <input
              type="email"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                setStatus(null);
              }}
              placeholder="Email Address"
              className="h-[44px] w-full rounded-[6px] border border-hairline bg-white px-4 text-[13.5px] text-ink placeholder:text-stone/70 focus:border-heritage focus:outline-none"
            />

            <input
              type="password"
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                setStatus(null);
              }}
              placeholder="Password"
              className="h-[44px] w-full rounded-[6px] border border-hairline bg-white px-4 text-[13.5px] text-ink placeholder:text-stone/70 focus:border-heritage focus:outline-none"
            />

            {status && (
              <p
                className={`text-[12px] font-medium ${
                  isSuccess ? 'text-[#1A7F4B]' : 'text-[#C5283D]'
                }`}
              >
                {status}
              </p>
            )}

            <button
              type="submit"
              disabled={busy}
              className="flex h-[44px] w-full cursor-pointer items-center justify-center rounded-[6px] bg-heritage text-[12.5px] font-semibold uppercase tracking-[0.08em] text-white transition-opacity hover:opacity-90 disabled:opacity-60"
            >
              {busy ? 'PLEASE WAIT…' : mode === 'login' ? 'LOGIN' : 'REGISTER'}
            </button>
          </form>

          <div className="mt-5 flex items-center gap-1.5 text-[12.5px] text-ink/80">
            <ShieldCheck className="h-4 w-4 text-[#1A7F4B]" />
            <span>100% Secured &amp; Spam Free</span>
          </div>

          <p className="mt-3 text-[13px] text-ink/80">
            {mode === 'login' ? (
              <>
                New user?{' '}
                <button
                  type="button"
                  onClick={() => {
                    setMode('register');
                    setStatus(null);
                  }}
                  className="cursor-pointer font-semibold text-ink underline underline-offset-2 hover:text-heritage"
                >
                  Register
                </button>
              </>
            ) : (
              <>
                Already have an account?{' '}
                <button
                  type="button"
                  onClick={() => {
                    setMode('login');
                    setStatus(null);
                  }}
                  className="cursor-pointer font-semibold text-ink underline underline-offset-2 hover:text-heritage"
                >
                  Login
                </button>
              </>
            )}
          </p>
        </div>
      </div>
    </div>,
    document.body
  );
}
