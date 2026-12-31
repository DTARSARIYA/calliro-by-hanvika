import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from '@/compat/link';
import {
  ArrowLeft,
  Calendar,
  Clock,
  ExternalLink,
  MapPin,
  MessageSquare,
  Plus,
  Video,
} from 'lucide-react';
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

interface CustomerAppointment {
  id: number;
  referenceCode: string;
  appointmentType: 'video_call' | 'experience_center' | string;
  fullName: string;
  phone: string;
  email: string | null;
  preferredDate: string;
  preferredSlot: string;
  locationLabel: string | null;
  topic: string | null;
  notes: string | null;
  status: string;
  meetingLink: string | null;
  adminNote: string | null;
  createdAt: string;
  updatedAt?: string;
}

function getStatusBadge(status: string): { label: string; className: string; hint: string } {
  const normalized = String(status || 'requested').toLowerCase();
  switch (normalized) {
    case 'confirmed':
      return {
        label: 'Confirmed',
        className: 'border-[#ABEFC6] bg-[#ECFDF3] text-[#067647]',
        hint: 'Your appointment is confirmed by our concierge team.',
      };
    case 'completed':
      return {
        label: 'Completed',
        className: 'border-[#99F6E4] bg-[#F0FDFA] text-[#0F766E]',
        hint: 'Thank you for meeting with Calliro.',
      };
    case 'cancelled':
      return {
        label: 'Cancelled',
        className: 'border-[#E3C6C9] bg-[#F9EEEE] text-[#991B1B]',
        hint: 'This request was cancelled. You may request a new slot anytime.',
      };
    case 'requested':
    default:
      return {
        label: 'Requested',
        className: 'border-[#E6D1AC] bg-[#F9F2E6] text-[#9A6700]',
        hint: 'Awaiting confirmation & response from our concierge team.',
      };
  }
}

function formatReadableDate(dateStr?: string | null): string {
  if (!dateStr) return '—';
  const d = new Date(dateStr.includes('T') ? dateStr : `${dateStr}T00:00:00`);
  if (Number.isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

function isSafeExternalUrl(url: string | null | undefined): boolean {
  if (!url) return false;
  return /^https?:\/\//i.test(url.trim());
}

export default function AccountAppointmentsPage() {
  const { token, customer, loading: authLoading } = useAuth();
  const { sections: templateSections, seo } = useThemeTemplate('account', 'appointments');
  const mainSection =
    templateSections.find((s) => s.id === 'account-appointments' || s.type === 'rich_text') || null;

  useDocumentMeta(
    seo?.metaTitle || 'My Appointments | Calliro by Hanvika',
    seo?.metaDescription || 'Track your Video Call and Store Visit consultation requests and concierge responses.'
  );

  const [appointments, setAppointments] = useState<CustomerAppointment[]>([]);
  const [fetching, setFetching] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [filterType, setFilterType] = useState<'all' | 'video_call' | 'experience_center'>('all');

  const loadAppointments = useCallback(async () => {
    if (!token) return;
    setFetching(true);
    setError(null);
    try {
      const res = await apiFetch<CustomerAppointment[]>('/account/appointments', {
        headers: { Authorization: `Bearer ${token}` },
      });
      setAppointments(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load appointments.');
    } finally {
      setFetching(false);
    }
  }, [token]);

  useEffect(() => {
    loadAppointments();
  }, [loadAppointments]);

  const counts = useMemo(() => {
    return {
      all: appointments.length,
      video_call: appointments.filter((a) => a.appointmentType === 'video_call').length,
      experience_center: appointments.filter((a) => a.appointmentType === 'experience_center').length,
    };
  }, [appointments]);

  const filtered = useMemo(() => {
    if (filterType === 'all') return appointments;
    return appointments.filter((a) => a.appointmentType === filterType);
  }, [appointments, filterType]);

  return (
    <div className="flex min-h-screen flex-col bg-white">
      <Header />
      <main className="flex-1 py-8 sm:py-12">
        <Container
          className="max-w-6xl"
          data-section-id={mainSection?.id || 'account-appointments'}
          data-section-type={mainSection?.type || 'rich_text'}
          data-section-label={mainSection?.label || 'Account Appointments'}
          style={
            mainSection?.style?.backgroundColor
              ? { backgroundColor: mainSection.style.backgroundColor }
              : undefined
          }
        >
          {authLoading ? (
            <AccountPageSkeleton cards={4} />
          ) : !customer ? (
            <div className="rounded-[16px] border border-[var(--color-hairline)] bg-[var(--color-surface-soft)] px-6 py-12 text-center">
              <Calendar className="mx-auto mb-3 h-9 w-9 text-[#003049]/60" />
              <h1 className="font-display text-3xl text-ink">Sign in to view your appointments</h1>
              <p className="mx-auto mt-2 max-w-md text-xs text-stone">
                Track your Video Call and Store Visit consultation requests along with responses from our team.
              </p>
              <Link href="/login?next=/account/appointments" className="mt-5 inline-block">
                <Button>Sign In</Button>
              </Link>
            </div>
          ) : (
            <div className="space-y-6 sm:space-y-8">
              {/* Header Bar */}
              <div className="flex flex-col justify-between gap-4 rounded-[16px] border border-[var(--color-hairline)] bg-[var(--color-surface-soft)] p-5 sm:flex-row sm:items-end sm:p-7">
                <div>
                  <Link
                    href="/account"
                    className="mb-3 inline-flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-[0.08em] text-[#003049]/75 transition-colors hover:text-[#003049]"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" />
                    Back to My Account
                  </Link>
                  <h1
                    style={
                      mainSection?.style?.headingColor
                        ? { color: mainSection.style.headingColor }
                        : undefined
                    }
                    className="font-display text-3xl font-normal text-ink sm:text-4xl"
                  >
                    {mainSection?.heading || 'My Appointments'}
                  </h1>
                  <p className="mt-1.5 max-w-xl text-xs leading-relaxed text-stone sm:text-sm">
                    {mainSection?.body ||
                      'Review all your Video Call and Store Visit requests, live confirmation status, and responses from our concierge team.'}
                  </p>
                </div>
                <Link href="/appointments" className="shrink-0">
                  <Button className="w-full sm:w-auto">
                    <Plus className="mr-1.5 h-4 w-4" />
                    {mainSection?.ctaLabel || 'Book New Consultation'}
                  </Button>
                </Link>
              </div>

              {/* Filter Pills */}
              <div className="flex flex-wrap items-center gap-2">
                {(
                  [
                    { id: 'all', label: `All (${counts.all})` },
                    { id: 'video_call', label: `Video Call (${counts.video_call})` },
                    { id: 'experience_center', label: `Store Visit (${counts.experience_center})` },
                  ] as const
                ).map((tab) => {
                  const active = filterType === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setFilterType(tab.id)}
                      className={`inline-flex cursor-pointer items-center rounded-full border px-4 py-1.5 text-xs font-medium transition-colors ${
                        active
                          ? 'border-[#003049] bg-[#003049] text-white'
                          : 'border-[var(--color-hairline)] bg-white text-[#003049] hover:border-[#003049]'
                      }`}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>

              {error && (
                <div className="rounded-[12px] border border-[#E3C6C9] bg-[#F9EEEE] p-4 text-xs text-[#991B1B]">
                  {error}
                </div>
              )}

              {fetching && appointments.length === 0 ? (
                <AccountPageSkeleton cards={2} />
              ) : filtered.length === 0 ? (
                <div className="rounded-[16px] border border-dashed border-[var(--color-hairline)] bg-[var(--color-surface-soft)] px-6 py-14 text-center">
                  <Calendar className="mx-auto mb-3 h-9 w-9 text-[#003049]/45" />
                  <h2 className="font-display text-2xl text-ink">
                    {filterType === 'all'
                      ? 'No appointments requested yet'
                      : filterType === 'video_call'
                        ? 'No video call requests yet'
                        : 'No store visit requests yet'}
                  </h2>
                  <p className="mx-auto mt-2 max-w-sm text-xs text-stone">
                    Schedule a personalized Video Call or in-person Store Visit with our diamond specialists.
                  </p>
                  <Link href="/appointments" className="mt-5 inline-block">
                    <Button>Request Consultation</Button>
                  </Link>
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:gap-5">
                  {filtered.map((apt) => {
                    const isVideo = apt.appointmentType === 'video_call';
                    const badge = getStatusBadge(apt.status);
                    const hasSafeMeetingUrl = isSafeExternalUrl(apt.meetingLink);

                    return (
                      <article
                        key={apt.id}
                        className="flex flex-col justify-between rounded-[16px] border border-[var(--color-hairline)] bg-white p-5 shadow-[0_6px_20px_rgba(0,48,73,0.05)] transition-[transform,border-color,box-shadow] duration-300 hover:border-[#003049]/30 hover:shadow-[0_12px_28px_rgba(0,48,73,0.08)] sm:p-6"
                      >
                        <div className="space-y-4">
                          {/* Top Row: Type + Status Badge */}
                          <div className="flex flex-wrap items-start justify-between gap-2">
                            <div className="flex items-center gap-2.5">
                              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--color-surface-soft)] text-[#003049]">
                                {isVideo ? (
                                  <Video className="h-4.5 w-4.5" />
                                ) : (
                                  <MapPin className="h-4.5 w-4.5" />
                                )}
                              </div>
                              <div>
                                <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[#003049]/70">
                                  {isVideo ? 'Video Call' : 'Store Visit'}
                                </p>
                                <p className="tabular-nums text-xs font-semibold text-ink">
                                  {apt.referenceCode}
                                </p>
                              </div>
                            </div>
                            <span
                              className={`inline-flex items-center rounded-full border px-3 py-1 text-[11px] font-semibold tracking-[0.03em] ${badge.className}`}
                            >
                              {badge.label}
                            </span>
                          </div>

                          {/* Date & Slot */}
                          <div className="grid grid-cols-1 gap-2 rounded-[12px] bg-[var(--color-surface-soft)] p-3.5 text-xs sm:grid-cols-2">
                            <div className="flex items-center gap-2 text-ink">
                              <Calendar className="h-3.5 w-3.5 shrink-0 text-[#003049]/70" />
                              <span className="font-medium">{formatReadableDate(apt.preferredDate)}</span>
                            </div>
                            <div className="flex items-center gap-2 text-ink">
                              <Clock className="h-3.5 w-3.5 shrink-0 text-[#003049]/70" />
                              <span className="font-medium">{apt.preferredSlot}</span>
                            </div>
                          </div>

                          {/* Details */}
                          <dl className="space-y-1.5 text-xs">
                            {apt.topic && (
                              <div className="flex flex-wrap justify-between gap-2">
                                <dt className="text-stone">Topic</dt>
                                <dd className="text-right font-medium text-ink">{apt.topic}</dd>
                              </div>
                            )}
                            {apt.locationLabel && (
                              <div className="flex flex-wrap justify-between gap-2">
                                <dt className="text-stone">Location</dt>
                                <dd className="text-right font-medium text-ink">{apt.locationLabel}</dd>
                              </div>
                            )}
                            <div className="flex flex-wrap justify-between gap-2">
                              <dt className="text-stone">Contact</dt>
                              <dd className="text-right text-ink">
                                {apt.fullName} • {apt.phone}
                              </dd>
                            </div>
                            {apt.notes && (
                              <div className="pt-1">
                                <dt className="text-stone">Your Note</dt>
                                <dd className="mt-0.5 rounded-[8px] border border-[var(--color-hairline)] px-3 py-2 text-ink/90">
                                  {apt.notes}
                                </dd>
                              </div>
                            )}
                          </dl>

                          {/* Admin Response Box */}
                          <div className="rounded-[12px] border border-[var(--color-hairline)] bg-[var(--color-surface-soft)]/70 p-3.5">
                            <div className="mb-1.5 flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.1em] text-[#003049]">
                              <MessageSquare className="h-3.5 w-3.5" />
                              Concierge Response
                            </div>
                            {apt.adminNote ? (
                              <p className="text-xs leading-relaxed text-ink">{apt.adminNote}</p>
                            ) : (
                              <p className="text-xs text-stone">{badge.hint}</p>
                            )}
                            {apt.meetingLink && (
                              <div className="mt-3">
                                {hasSafeMeetingUrl ? (
                                  <a
                                    href={apt.meetingLink}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center gap-1.5 rounded-full bg-[#003049] px-4 py-1.5 text-[11px] font-medium text-white transition-opacity hover:opacity-90"
                                  >
                                    <ExternalLink className="h-3.5 w-3.5" />
                                    {isVideo ? 'Join Video Call' : 'Open Directions / Link'}
                                  </a>
                                ) : (
                                  <p className="text-xs font-medium text-[#003049]">
                                    Details: {apt.meetingLink}
                                  </p>
                                )}
                              </div>
                            )}
                          </div>
                        </div>

                        <p className="mt-4 border-t border-[var(--color-hairline)] pt-3 text-[10px] text-stone">
                          Requested on {formatReadableDate(apt.createdAt)}
                        </p>
                      </article>
                    );
                  })}
                </div>
              )}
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
