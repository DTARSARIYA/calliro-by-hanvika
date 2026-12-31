import { useEffect, useState } from 'react';
import { ArrowLeft, CheckCircle2, KeyRound, Mail, Phone, User, UserCog } from 'lucide-react';
import Link from '@/compat/link';
import { Header } from '@/components/layout/Header';
import { Footer } from '@/components/layout/Footer';
import { Container } from '@/components/ui/Container';
import { Button } from '@/components/ui/Button';
import { AccountPageSkeleton } from '@/components/ui/Skeletons';
import { TemplateRenderer } from '@/components/theme/TemplateRenderer';
import { useThemeTemplate } from '@/lib/useThemeTemplate';
import { useDocumentMeta } from '@/lib/useDocumentMeta';
import { useAuth } from '@/context/AuthContext';
import { apiFetch } from '@/lib/api';

export default function AccountProfilePage() {
  const { token, customer, loading, refreshProfile } = useAuth();
  const { sections: templateSections, seo } = useThemeTemplate('account', 'profile');
  const mainSection =
    templateSections.find((s) => s.id === 'account-profile' || s.type === 'rich_text') || null;

  useDocumentMeta(
    seo?.metaTitle || 'Update Profile | Calliro by Hanvika',
    seo?.metaDescription || 'Update your Calliro account details, email, mobile number, and password.'
  );

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileError, setProfileError] = useState<string | null>(null);
  const [profileSuccess, setProfileSuccess] = useState<string | null>(null);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [savingPassword, setSavingPassword] = useState(false);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [passwordSuccess, setPasswordSuccess] = useState<string | null>(null);

  useEffect(() => {
    if (!customer) return;
    setFullName(customer.fullName || '');
    setEmail(customer.email || '');
    setPhone(customer.phone || '');
  }, [customer]);

  useEffect(() => {
    if (!profileSuccess) return;
    const t = window.setTimeout(() => setProfileSuccess(null), 2500);
    return () => window.clearTimeout(t);
  }, [profileSuccess]);

  useEffect(() => {
    if (!passwordSuccess) return;
    const t = window.setTimeout(() => setPasswordSuccess(null), 2500);
    return () => window.clearTimeout(t);
  }, [passwordSuccess]);

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    if (!token) return;
    setProfileError(null);
    setProfileSuccess(null);

    if (fullName.trim().length < 2) {
      setProfileError('Please enter your full name (at least 2 characters).');
      return;
    }
    if (phone.trim() && !/^[6-9][0-9]{9}$/.test(phone.trim())) {
      setProfileError('Please enter a valid 10-digit Indian mobile number.');
      return;
    }

    setSavingProfile(true);
    try {
      await apiFetch('/account/profile', {
        method: 'PUT',
        headers: { Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          fullName: fullName.trim(),
          email: email.trim() || null,
          phone: phone.trim() || null,
        }),
      });
      await refreshProfile();
      setProfileSuccess('Profile Updated Successfully.');
    } catch (err) {
      setProfileError(err instanceof Error ? err.message : 'Unable to update profile.');
    } finally {
      setSavingProfile(false);
    }
  }

  async function handleChangePassword(e: React.FormEvent) {
    e.preventDefault();
    if (!token) return;
    setPasswordError(null);
    setPasswordSuccess(null);

    if (newPassword.length < 6) {
      setPasswordError('New password must be at least 6 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordError('New password and confirm password do not match.');
      return;
    }

    setSavingPassword(true);
    try {
      await apiFetch('/account/password', {
        method: 'PUT',
        headers: { Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          currentPassword,
          newPassword,
        }),
      });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setPasswordSuccess('Password Updated Successfully.');
    } catch (err) {
      setPasswordError(err instanceof Error ? err.message : 'Unable to update password.');
    } finally {
      setSavingPassword(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col bg-white">
      <Header />
      <main className="flex-1 py-8 sm:py-12">
        <Container
          className="max-w-5xl"
          data-section-id={mainSection?.id || 'account-profile'}
          data-section-type={mainSection?.type || 'rich_text'}
          data-section-label={mainSection?.label || 'Update Profile'}
        >
          {loading ? (
            <AccountPageSkeleton cards={2} />
          ) : !customer ? (
            <div className="mx-auto max-w-lg rounded-[18px] border border-[var(--color-hairline)] bg-[var(--color-surface-soft)] px-6 py-12 text-center">
              <UserCog className="mx-auto mb-3 h-9 w-9 text-[#003049]/60" />
              <h1 className="font-display text-3xl text-ink">Sign in to update your profile</h1>
              <p className="mt-2 text-xs text-stone">
                Manage your personal contact information and password securely.
              </p>
              <Link href="/login?next=/account/profile" className="mt-5 inline-block">
                <Button>Sign In</Button>
              </Link>
            </div>
          ) : (
            <div className="space-y-6 sm:space-y-8">
              {/* Header Banner */}
              <div className="rounded-[18px] border border-[var(--color-hairline)] bg-[var(--color-surface-soft)] p-5 sm:p-7">
                <Link
                  href="/account"
                  className="mb-3 inline-flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-[0.08em] text-[#003049]/75 transition-colors hover:text-[#003049]"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  Back to My Account
                </Link>
                <h1 className="font-display text-3xl font-normal text-ink sm:text-4xl">
                  {mainSection?.heading || 'Update Profile'}
                </h1>
                <p className="mt-1.5 text-xs text-stone sm:text-sm">
                  {mainSection?.body ||
                    'Keep your name, email address, mobile number, and password up to date.'}
                </p>
              </div>

              <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                {/* Personal Details Form */}
                <form
                  onSubmit={handleSaveProfile}
                  className="space-y-4 rounded-[18px] border border-[var(--color-hairline)] bg-white p-5 shadow-[0_6px_22px_rgba(0,48,73,0.05)] sm:p-7"
                >
                  <div className="flex items-center gap-2.5 border-b border-[var(--color-hairline)] pb-3.5">
                    <div className="flex h-9 w-9 items-center justify-center rounded-[10px] bg-[var(--color-surface-soft)] text-[#003049]">
                      <User className="h-4.5 w-4.5" />
                    </div>
                    <div>
                      <h2 className="font-display text-2xl font-normal text-ink">
                        Personal Details
                      </h2>
                      <p className="text-[11px] text-stone">
                        Shown on orders, invoices, and consultations
                      </p>
                    </div>
                  </div>

                  <div>
                    <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.08em] text-[#003049]">
                      Full Name
                    </label>
                    <div className="relative">
                      <User className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone" />
                      <input
                        required
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder="Enter your full name"
                        className="h-10 w-full rounded-[8px] border border-[var(--color-hairline)] bg-white pl-10 pr-3 text-xs text-ink focus:border-[#003049] focus:outline-none sm:text-sm"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.08em] text-[#003049]">
                      Email Address
                    </label>
                    <div className="relative">
                      <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone" />
                      <input
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="you@example.com"
                        className="h-10 w-full rounded-[8px] border border-[var(--color-hairline)] bg-white pl-10 pr-3 text-xs text-ink focus:border-[#003049] focus:outline-none sm:text-sm"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.08em] text-[#003049]">
                      Mobile Number (10-digit Indian)
                    </label>
                    <div className="relative">
                      <Phone className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone" />
                      <input
                        value={phone}
                        onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                        placeholder="9876543210"
                        className="h-10 w-full rounded-[8px] border border-[var(--color-hairline)] bg-white pl-10 pr-3 text-xs text-ink focus:border-[#003049] focus:outline-none sm:text-sm"
                      />
                    </div>
                  </div>

                  {profileError && (
                    <p className="rounded-[8px] border border-[#E3C6C9] bg-[#F9EEEE] px-3 py-2 text-xs text-[#991B1B]">
                      {profileError}
                    </p>
                  )}
                  {profileSuccess && (
                    <p className="inline-flex w-full items-center gap-1.5 rounded-[8px] border border-[#ABEFC6] bg-[#ECFDF3] px-3 py-2 text-xs font-medium text-[#067647]">
                      <CheckCircle2 className="h-4 w-4 shrink-0" />
                      {profileSuccess}
                    </p>
                  )}

                  <Button
                    type="submit"
                    disabled={savingProfile}
                    className="w-full cursor-pointer justify-center"
                  >
                    {savingProfile ? 'Saving Changes…' : 'Save Changes'}
                  </Button>
                </form>

                {/* Change Password Form */}
                <form
                  onSubmit={handleChangePassword}
                  className="space-y-4 rounded-[18px] border border-[var(--color-hairline)] bg-white p-5 shadow-[0_6px_22px_rgba(0,48,73,0.05)] sm:p-7"
                >
                  <div className="flex items-center gap-2.5 border-b border-[var(--color-hairline)] pb-3.5">
                    <div className="flex h-9 w-9 items-center justify-center rounded-[10px] bg-[var(--color-surface-soft)] text-[#003049]">
                      <KeyRound className="h-4.5 w-4.5" />
                    </div>
                    <div>
                      <h2 className="font-display text-2xl font-normal text-ink">
                        Change Password
                      </h2>
                      <p className="text-[11px] text-stone">
                        Leave blank unless you want to change your password
                      </p>
                    </div>
                  </div>

                  <div>
                    <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.08em] text-[#003049]">
                      Current Password
                    </label>
                    <input
                      type="password"
                      required
                      value={currentPassword}
                      onChange={(e) => setCurrentPassword(e.target.value)}
                      placeholder="Enter current password"
                      className="h-10 w-full rounded-[8px] border border-[var(--color-hairline)] bg-white px-3 text-xs text-ink focus:border-[#003049] focus:outline-none sm:text-sm"
                    />
                  </div>

                  <div>
                    <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.08em] text-[#003049]">
                      New Password
                    </label>
                    <input
                      type="password"
                      required
                      minLength={6}
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="Minimum 6 characters"
                      className="h-10 w-full rounded-[8px] border border-[var(--color-hairline)] bg-white px-3 text-xs text-ink focus:border-[#003049] focus:outline-none sm:text-sm"
                    />
                  </div>

                  <div>
                    <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.08em] text-[#003049]">
                      Confirm New Password
                    </label>
                    <input
                      type="password"
                      required
                      minLength={6}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Re-enter new password"
                      className="h-10 w-full rounded-[8px] border border-[var(--color-hairline)] bg-white px-3 text-xs text-ink focus:border-[#003049] focus:outline-none sm:text-sm"
                    />
                  </div>

                  {passwordError && (
                    <p className="rounded-[8px] border border-[#E3C6C9] bg-[#F9EEEE] px-3 py-2 text-xs text-[#991B1B]">
                      {passwordError}
                    </p>
                  )}
                  {passwordSuccess && (
                    <p className="inline-flex w-full items-center gap-1.5 rounded-[8px] border border-[#ABEFC6] bg-[#ECFDF3] px-3 py-2 text-xs font-medium text-[#067647]">
                      <CheckCircle2 className="h-4 w-4 shrink-0" />
                      {passwordSuccess}
                    </p>
                  )}

                  <Button
                    type="submit"
                    variant="outline"
                    disabled={savingPassword}
                    className="w-full cursor-pointer justify-center"
                  >
                    {savingPassword ? 'Updating Password…' : 'Update Password'}
                  </Button>
                </form>
              </div>
            </div>
          )}
        </Container>
        <TemplateRenderer
          sections={templateSections}
          excludeTypes={mainSection ? ['rich_text'] : []}
        />
      </main>
      <Footer />
    </div>
  );
}
