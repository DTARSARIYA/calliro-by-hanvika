import { useCallback, useEffect, useState } from 'react';
import { AdminShell } from '@/components/admin/AdminShell';
import { apiFetch } from '@/lib/api';
import { useAdminAuth } from '@/context/AdminAuthContext';

interface Appointment {
  id: number;
  referenceCode: string;
  appointmentType: string;
  fullName: string;
  phone: string;
  email: string | null;
  preferredDate: string;
  preferredSlot: string;
  topic: string | null;
  notes: string | null;
  status: string;
  meetingLink: string | null;
  adminNote: string | null;
}

function getStatusPillClass(status: string): string {
  switch (String(status || '').toLowerCase()) {
    case 'confirmed':
      return 'border-[#ABEFC6] bg-[#ECFDF3] text-[#067647]';
    case 'completed':
      return 'border-[#99F6E4] bg-[#F0FDFA] text-[#0F766E]';
    case 'cancelled':
      return 'border-[#E3C6C9] bg-[#F9EEEE] text-[#991B1B]';
    case 'requested':
    default:
      return 'border-[#E6D1AC] bg-[#F9F2E6] text-[#9A6700]';
  }
}

export default function AdminAppointmentsPage() {
  const { token } = useAdminAuth();
  const [rows, setRows] = useState<Appointment[]>([]);
  const [drafts, setDrafts] = useState<
    Record<number, { status: string; meetingLink: string; adminNote: string }>
  >({});
  const [savingId, setSavingId] = useState<number | null>(null);
  const [savedId, setSavedId] = useState<number | null>(null);

  const load = useCallback(async () => {
    if (!token) return;
    const res = await apiFetch<Appointment[]>('/admin/appointments', {
      headers: { Authorization: `Bearer ${token}` },
    });
    const list = Array.isArray(res.data) ? res.data : [];
    setRows(list);
    setDrafts(
      Object.fromEntries(
        list.map((r) => [
          r.id,
          {
            status: r.status || 'requested',
            meetingLink: r.meetingLink || '',
            adminNote: r.adminNote || '',
          },
        ])
      )
    );
  }, [token]);

  useEffect(() => {
    load();
  }, [load]);

  async function handleSave(id: number) {
    if (!token) return;
    const d = drafts[id];
    if (!d) return;
    setSavingId(id);
    try {
      await apiFetch(`/admin/appointments/${id}`, {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          status: d.status,
          meetingLink: d.meetingLink.trim() || null,
          adminNote: d.adminNote.trim() || null,
        }),
      });
      setSavedId(id);
      window.setTimeout(() => setSavedId((cur) => (cur === id ? null : cur)), 2000);
      await load();
    } finally {
      setSavingId(null);
    }
  }

  return (
    <AdminShell title="Video & Store Appointments">
      <div className="space-y-3 sm:space-y-4">
        {rows.length === 0 ? (
          <div className="rounded-xl border border-hairline bg-surface px-4 py-8 text-center text-xs text-stone">
            No appointments booked yet.
          </div>
        ) : (
          rows.map((r) => {
            const d = drafts[r.id] || {
              status: r.status,
              meetingLink: r.meetingLink || '',
              adminNote: r.adminNote || '',
            };
            return (
              <div
                key={r.id}
                className="rounded-xl border border-hairline bg-surface p-4 shadow-sm sm:p-5"
              >
                <div className="flex flex-wrap items-start justify-between gap-2 border-b border-hairline pb-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="tabular-nums text-xs font-semibold text-ink">
                        {r.referenceCode}
                      </span>
                      <span className="rounded-full border border-[#DBE2E6] bg-white px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.08em] text-[#003049]">
                        {r.appointmentType === 'video_call' ? 'Video Call' : 'Store Visit'}
                      </span>
                      <span
                        className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[10px] font-semibold capitalize ${getStatusPillClass(
                          r.status
                        )}`}
                      >
                        {r.status}
                      </span>
                    </div>
                    <p className="mt-1.5 text-[13.5px] font-semibold text-ink sm:text-sm sm:font-medium">
                      {r.fullName} — <span className="font-normal text-stone">{r.phone}</span>
                      {r.email ? <span className="font-normal text-stone"> • {r.email}</span> : null}
                    </p>
                    <p className="text-[12px] text-stone">
                      {r.preferredDate} • {r.preferredSlot}
                      {r.topic ? ` • Topic: ${r.topic}` : ''}
                    </p>
                    {r.notes && (
                      <p className="mt-1.5 rounded-lg bg-ivory px-2.5 py-1.5 text-xs text-ink/85">
                        Client Note: {r.notes}
                      </p>
                    )}
                  </div>
                </div>

                <div className="mt-3.5 grid grid-cols-1 gap-3 md:grid-cols-12 md:items-end">
                  <div className="md:col-span-2">
                    <label className="mb-1 block text-[10px] font-semibold uppercase tracking-[0.08em] text-stone">
                      Status
                    </label>
                    <select
                      value={d.status}
                      onChange={(e) =>
                        setDrafts((prev) => ({
                          ...prev,
                          [r.id]: { ...d, status: e.target.value },
                        }))
                      }
                      className="h-9 w-full rounded-lg border border-hairline bg-white px-2.5 text-xs text-ink"
                    >
                      <option value="requested">Requested</option>
                      <option value="confirmed">Confirmed</option>
                      <option value="completed">Completed</option>
                      <option value="cancelled">Cancelled</option>
                    </select>
                  </div>

                  <div className="md:col-span-4">
                    <label className="mb-1 block text-[10px] font-semibold uppercase tracking-[0.08em] text-stone">
                      Meeting Link / Location Note
                    </label>
                    <input
                      value={d.meetingLink}
                      onChange={(e) =>
                        setDrafts((prev) => ({
                          ...prev,
                          [r.id]: { ...d, meetingLink: e.target.value },
                        }))
                      }
                      placeholder="https://meet.google.com/... or Showroom Address"
                      className="h-9 w-full rounded-lg border border-hairline bg-white px-3 text-xs text-ink"
                    />
                  </div>

                  <div className="md:col-span-4">
                    <label className="mb-1 block text-[10px] font-semibold uppercase tracking-[0.08em] text-stone">
                      Response to Customer
                    </label>
                    <input
                      value={d.adminNote}
                      onChange={(e) =>
                        setDrafts((prev) => ({
                          ...prev,
                          [r.id]: { ...d, adminNote: e.target.value },
                        }))
                      }
                      placeholder="e.g. Confirmed! Our specialist will join 5 mins early."
                      className="h-9 w-full rounded-lg border border-hairline bg-white px-3 text-xs text-ink"
                    />
                  </div>

                  <div className="flex items-center gap-2 md:col-span-2">
                    <button
                      type="button"
                      disabled={savingId === r.id}
                      onClick={() => handleSave(r.id)}
                      className="h-9 w-full cursor-pointer rounded-lg bg-[#003049] px-4 text-xs font-medium text-white transition-opacity hover:opacity-90 disabled:opacity-60"
                    >
                      {savingId === r.id
                        ? 'Saving…'
                        : savedId === r.id
                          ? 'Saved ✓'
                          : 'Send Response'}
                    </button>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </AdminShell>
  );
}
