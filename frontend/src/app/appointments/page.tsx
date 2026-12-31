import { useEffect, useState } from 'react';
import Link from '@/compat/link';
import { Header } from '@/components/layout/Header';
import { Footer } from '@/components/layout/Footer';
import { Container } from '@/components/ui/Container';
import { Button } from '@/components/ui/Button';
import { TemplateRenderer } from '@/components/theme/TemplateRenderer';
import { useThemeTemplate } from '@/lib/useThemeTemplate';
import { useAuth } from '@/context/AuthContext';
import { apiFetch } from '@/lib/api';

export default function AppointmentsPage() {
  const { token, customer } = useAuth();
  const { sections: templateSections } = useThemeTemplate('page', 'appointments');
  const mainSection =
    templateSections.find((s) => s.id === 'page-content' || s.type === 'rich_text') || null;
  const [form, setForm] = useState({
    appointmentType: 'video_call',
    fullName: '',
    phone: '',
    email: '',
    preferredDate: '',
    preferredSlot: '11:00 AM - 12:00 PM IST',
    locationLabel: '',
    topic: 'Solitaires & Engagement Rings',
    notes: '',
  });
  const [result, setResult] = useState<{ referenceCode: string; notificationStatus: string } | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!customer) return;
    setForm((prev) => ({
      ...prev,
      fullName: prev.fullName || customer.fullName || '',
      phone: prev.phone || customer.phone || '',
      email: prev.email || customer.email || '',
    }));
  }, [customer]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setResult(null);
    try {
      const headers: Record<string, string> = {};
      if (token) headers.Authorization = `Bearer ${token}`;
      const res = await apiFetch<{ referenceCode: string; notificationStatus: string }>('/appointments', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          ...form,
          email: form.email || undefined,
          locationLabel: form.locationLabel || undefined,
          notes: form.notes || undefined,
        }),
      });
      setResult(res.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to book appointment.');
    }
  }

  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <main className="flex-1 py-14">
        <Container className="max-w-2xl">
          <div
            data-section-id={mainSection?.id || 'page-content'}
            data-section-type={mainSection?.type || 'rich_text'}
            data-section-label={mainSection?.label || 'Page Content'}
            className="rounded-sm border border-hairline bg-surface p-8"
          >
            <h1 className="font-display text-4xl font-medium text-ink">
              {mainSection?.heading || 'Book a Private Consultation'}
            </h1>
            <p className="mt-2 text-xs text-stone">
              {mainSection?.body ||
                'Schedule a Video Call or Experience Center visit. Store addresses are finalized upon client approval.'}
            </p>

            <form onSubmit={submit} className="mt-6 space-y-4">
              <div className="grid grid-cols-2 gap-3">
                {(['video_call', 'experience_center'] as const).map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setForm({ ...form, appointmentType: t })}
                    className={`rounded-sm border py-2.5 text-xs font-semibold uppercase tracking-[0.1em] ${
                      form.appointmentType === t ? 'border-heritage bg-heritage text-ivory' : 'border-hairline text-stone'
                    }`}
                  >
                    {t === 'video_call' ? 'Video Call' : 'Store Visit'}
                  </button>
                ))}
              </div>
              <input required placeholder="Full Name" value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} className="w-full rounded-sm border border-hairline bg-ivory px-3 py-2.5 text-xs" />
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <input required placeholder="10-digit Indian Mobile" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value.replace(/\D/g, '').slice(0, 10) })} className="rounded-sm border border-hairline bg-ivory px-3 py-2.5 text-xs" />
                <input type="email" placeholder="Email (optional)" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="rounded-sm border border-hairline bg-ivory px-3 py-2.5 text-xs" />
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <input required type="date" value={form.preferredDate} onChange={(e) => setForm({ ...form, preferredDate: e.target.value })} className="rounded-sm border border-hairline bg-ivory px-3 py-2.5 text-xs" />
                <select value={form.preferredSlot} onChange={(e) => setForm({ ...form, preferredSlot: e.target.value })} className="rounded-sm border border-hairline bg-ivory px-3 py-2.5 text-xs">
                  <option>11:00 AM - 12:00 PM IST</option>
                  <option>02:00 PM - 03:00 PM IST</option>
                  <option>05:00 PM - 06:00 PM IST</option>
                </select>
              </div>
              <input placeholder="Preferred Topic (e.g. Engagement Ring)" value={form.topic} onChange={(e) => setForm({ ...form, topic: e.target.value })} className="w-full rounded-sm border border-hairline bg-ivory px-3 py-2.5 text-xs" />
              <textarea rows={2} placeholder="Any special requests or designs you'd like to view (optional)" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} className="w-full rounded-sm border border-hairline bg-ivory px-3 py-2.5 text-xs" />
              <Button type="submit" className="w-full">Request Consultation</Button>
            </form>

            {error && <p className="mt-4 text-xs text-crimson">{error}</p>}
            {result && (
              <div className="mt-6 rounded-[12px] border border-[#ABEFC6] bg-[#ECFDF3] p-4 text-xs text-[#067647]">
                <p className="font-semibold">Booking Received — Ref: {result.referenceCode}</p>
                <p className="mt-1 text-[#067647]/80">
                  Our concierge team will confirm your slot and send a response in your dashboard.
                </p>
                {customer && (
                  <Link
                    href="/account/appointments"
                    className="mt-3 inline-flex items-center font-semibold underline underline-offset-4 hover:opacity-80"
                  >
                    View My Appointments →
                  </Link>
                )}
              </div>
            )}
          </div>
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
