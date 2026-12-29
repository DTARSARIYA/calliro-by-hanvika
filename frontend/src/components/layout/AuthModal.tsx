import { useState } from 'react';
import { createPortal } from 'react-dom';
import { ShieldCheck, X } from 'lucide-react';
import { BrandLogo } from '@/components/ui/BrandLogo';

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

  if (!open) return null;

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (mode === 'register' && phone.replace(/\D/g, '').length < 10) {
      setStatus('Please enter a valid 10-digit mobile number.');
      return;
    }
    if (!email.trim() || !email.includes('@')) {
      setStatus('Please enter a valid email address.');
      return;
    }
    if (password.length < 6) {
      setStatus('Password must be at least 6 characters.');
      return;
    }
    setStatus(
      mode === 'login'
        ? `Ready to sign in with ${email.trim()}.`
        : `Ready to register ${email.trim()}.`
    );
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
            src="/images/calliro/occ-engagement.jpg"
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
                  onChange={(e) => setFullName(e.target.value)}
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
              <p className="text-[12px] font-medium text-heritage">{status}</p>
            )}

            <button
              type="submit"
              className="flex h-[44px] w-full cursor-pointer items-center justify-center rounded-[6px] bg-heritage text-[12.5px] font-semibold uppercase tracking-[0.08em] text-white transition-opacity hover:opacity-90"
            >
              {mode === 'login' ? 'LOGIN' : 'REGISTER'}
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
