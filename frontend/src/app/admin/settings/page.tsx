import { useCallback, useEffect, useState } from 'react';
import Link from '@/compat/link';
import { CheckCircle2, Clock, Lock, Save, ShieldCheck } from 'lucide-react';
import { AdminShell } from '@/components/admin/AdminShell';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { apiFetch } from '@/lib/api';
import { useAdminAuth } from '@/context/AdminAuthContext';
import { useDocumentMeta } from '@/lib/useDocumentMeta';

interface SettingItem {
  key: string;
  value: string;
  approvalStatus: 'Pending Client Approval' | 'Approved';
  description: string;
  updatedAt: string | null;
}

interface SettingsPayload {
  settings: SettingItem[];
  checklist: {
    publishedProducts: number;
    totalCategories: number;
    collectionsCount: number;
    metalRatesApproved: number;
    metalRatesTotal: number;
    gstApproved: number;
    gstTotal: number;
    makingApproved: number;
    makingTotal: number;
    pendingSettings: number;
    totalSettings: number;
  };
  integrations: {
    checkoutLiveEnabled: boolean;
    razorpay: { mode: string; configured: boolean };
    shipping: { provider: string; configured: boolean };
    otp: { provider: string; configured: boolean };
    storage: { provider?: string; mode?: string; configured?: boolean };
    whatsapp: { configured: boolean };
  };
}

const GROUPS: { title: string; subtitle: string; keys: string[] }[] = [
  {
    title: 'Company & Tax Identity',
    subtitle: 'Legal entity, GSTIN, state code, production domain, and showroom addresses.',
    keys: ['seller_legal_name', 'seller_gstin', 'seller_state_code', 'final_domain_name', 'experience_center_addresses'],
  },
  {
    title: 'Contact & Social Details',
    subtitle: 'Support email, phone, WhatsApp Business number, and official social handle.',
    keys: ['contact_email', 'contact_phone', 'whatsapp_number', 'brand_instagram'],
  },
  {
    title: 'Shipping, Policies & Pricing Rules',
    subtitle: 'Courier selection, free shipping threshold (in paise), returns, exchange & buyback policies.',
    keys: [
      'courier_partner',
      'free_shipping_threshold_paise',
      'return_window_days',
      'buyback_percentage',
      'lifetime_exchange_formula',
      'gst_policy_and_hsn',
      'making_charge_policy',
      'checkout_live_enabled',
    ],
  },
];

function labelFromKey(key: string) {
  return key
    .split('_')
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');
}

export default function AdminSettingsPage() {
  useDocumentMeta('Store Settings & Client Setup | Calliro Admin');
  const { token, admin } = useAdminAuth();
  const [data, setData] = useState<SettingsPayload | null>(null);
  const [drafts, setDrafts] = useState<Record<string, { value: string; approvalStatus: 'Pending Client Approval' | 'Approved' }>>({});
  const [savingKey, setSavingKey] = useState<string | null>(null);
  const [message, setMessage] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    if (!token || admin?.role !== 'super_admin') {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const res = await apiFetch<SettingsPayload>('/admin/settings', {
        headers: { Authorization: `Bearer ${token}` },
      });
      setData(res.data);
      const next: Record<string, { value: string; approvalStatus: 'Pending Client Approval' | 'Approved' }> = {};
      for (const s of res.data.settings) {
        next[s.key] = { value: s.value, approvalStatus: s.approvalStatus };
      }
      setDrafts(next);
    } catch (e) {
      setMessage({ type: 'err', text: e instanceof Error ? e.message : 'Unable to load settings.' });
    } finally {
      setLoading(false);
    }
  }, [token, admin]);

  useEffect(() => {
    load();
  }, [load]);

  async function saveSetting(item: SettingItem) {
    if (!token) return;
    const draft = drafts[item.key];
    if (!draft) return;
    setSavingKey(item.key);
    setMessage(null);
    try {
      await apiFetch('/admin/settings', {
        method: 'PUT',
        headers: { Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          key: item.key,
          value: draft.value,
          approvalStatus: draft.approvalStatus,
          description: item.description,
        }),
      });
      setMessage({ type: 'ok', text: `Saved "${labelFromKey(item.key)}".` });
      await load();
    } catch (e) {
      setMessage({ type: 'err', text: e instanceof Error ? e.message : 'Failed to save setting.' });
    } finally {
      setSavingKey(null);
    }
  }

  const byKey = new Map((data?.settings || []).map((s) => [s.key, s]));

  return (
    <AdminShell title="Store Settings & Client Setup">
      <div className="space-y-6">
        {message && (
          <div
            className={`rounded-sm border px-4 py-3 text-xs ${
              message.type === 'ok'
                ? 'border-emerald-300 bg-emerald-50 text-emerald-900'
                : 'border-red-300 bg-red-50 text-red-800'
            }`}
          >
            {message.text}
          </div>
        )}

        {admin?.role !== 'super_admin' ? (
          <div className="rounded-sm border border-hairline bg-surface p-6 text-sm text-stone">
            Only <strong>super_admin</strong> accounts can modify store settings and client approval details.
          </div>
        ) : loading || !data ? (
          <p className="text-sm text-stone">Loading client setup checklist…</p>
        ) : (
          <>
            {/* Launch Readiness Checklist */}
            <section className="rounded-sm border border-hairline bg-surface p-5">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="font-display text-2xl text-ink">Launch Readiness Checklist</h2>
                  <p className="text-xs text-stone">
                    Live database status of everything needed before opening live orders.
                  </p>
                </div>
                <Badge tone={data.integrations.checkoutLiveEnabled ? 'sage' : 'amber'}>
                  {data.integrations.checkoutLiveEnabled ? 'Live Checkout Enabled' : 'Checkout Safety Gate: OFF'}
                </Badge>
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {[
                  {
                    label: 'Published Products',
                    value: data.checklist.publishedProducts,
                    ok: data.checklist.publishedProducts > 0,
                    href: '/admin/products',
                    cta: 'Manage Products',
                  },
                  {
                    label: 'Approved Metal Rates',
                    value: `${data.checklist.metalRatesApproved} / ${data.checklist.metalRatesTotal}`,
                    ok: data.checklist.metalRatesApproved > 0,
                    href: '/admin/pricing',
                    cta: 'Configure Rates',
                  },
                  {
                    label: 'Approved GST / HSN',
                    value: `${data.checklist.gstApproved} / ${data.checklist.gstTotal}`,
                    ok: data.checklist.gstApproved > 0,
                    href: '/admin/pricing',
                    cta: 'Configure GST',
                  },
                  {
                    label: 'Approved Making Rules',
                    value: `${data.checklist.makingApproved} / ${data.checklist.makingTotal}`,
                    ok: data.checklist.makingApproved > 0,
                    href: '/admin/pricing',
                    cta: 'Configure Making',
                  },
                ].map((c) => (
                  <div key={c.label} className="flex flex-col justify-between rounded-sm border border-hairline bg-ivory/60 p-4">
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-[11px] uppercase tracking-[0.1em] text-stone">{c.label}</p>
                      {c.ok ? (
                        <CheckCircle2 className="h-4 w-4 text-emerald-700" />
                      ) : (
                        <Clock className="h-4 w-4 text-amber-600" />
                      )}
                    </div>
                    <p className="mt-2 font-display text-2xl text-ink">{c.value}</p>
                    <Link href={c.href} className="mt-3 text-[11px] font-medium uppercase tracking-[0.1em] text-heritage hover:underline">
                      {c.cta} →
                    </Link>
                  </div>
                ))}
              </div>
            </section>

            {/* Grouped Editable Client Settings */}
            {GROUPS.map((group) => (
              <section key={group.title} className="rounded-sm border border-hairline bg-surface p-5">
                <div className="mb-4 border-b border-hairline pb-3">
                  <h2 className="font-display text-2xl text-ink">{group.title}</h2>
                  <p className="text-xs text-stone">{group.subtitle}</p>
                </div>
                <div className="space-y-4">
                  {group.keys.map((key) => {
                    const item = byKey.get(key);
                    if (!item) return null;
                    const draft = drafts[key] || { value: '', approvalStatus: 'Pending Client Approval' as const };
                    const isLockedGate = key === 'checkout_live_enabled' && !data.integrations.checkoutLiveEnabled;

                    return (
                      <div key={key} className="grid grid-cols-1 gap-3 rounded-sm border border-hairline bg-ivory/35 p-4 lg:grid-cols-12 lg:items-end">
                        <div className="lg:col-span-5">
                          <div className="mb-1 flex items-center gap-2">
                            <label htmlFor={`set-${key}`} className="text-xs font-semibold text-ink">
                              {labelFromKey(key)}
                            </label>
                            {isLockedGate && (
                              <span className="inline-flex items-center gap-1 text-[10px] text-stone">
                                <Lock className="h-3 w-3" /> Server Locked
                              </span>
                            )}
                          </div>
                          <p className="mb-2 text-[11px] text-stone">{item.description}</p>
                          <input
                            id={`set-${key}`}
                            type="text"
                            value={draft.value}
                            disabled={isLockedGate}
                            placeholder={`Enter ${labelFromKey(key).toLowerCase()}…`}
                            onChange={(e) =>
                              setDrafts((prev) => ({
                                ...prev,
                                [key]: { ...draft, value: e.target.value },
                              }))
                            }
                            className="h-10 w-full rounded-sm border border-hairline bg-surface px-3 text-xs text-ink outline-none focus:border-heritage disabled:opacity-60"
                          />
                        </div>
                        <div className="lg:col-span-4">
                          <label htmlFor={`st-${key}`} className="mb-1 block text-[11px] uppercase tracking-[0.08em] text-stone">
                            Approval Status
                          </label>
                          <select
                            id={`st-${key}`}
                            value={draft.approvalStatus}
                            disabled={isLockedGate}
                            onChange={(e) =>
                              setDrafts((prev) => ({
                                ...prev,
                                [key]: {
                                  ...draft,
                                  approvalStatus: e.target.value as 'Pending Client Approval' | 'Approved',
                                },
                              }))
                            }
                            className="h-10 w-full rounded-sm border border-hairline bg-surface px-3 text-xs text-ink outline-none focus:border-heritage disabled:opacity-60"
                          >
                            <option value="Pending Client Approval">Pending Client Approval</option>
                            <option value="Approved">Approved</option>
                          </select>
                        </div>
                        <div className="flex items-center gap-2 lg:col-span-3 lg:justify-end">
                          <Button
                            type="button"
                            disabled={isLockedGate || savingKey === key}
                            onClick={() => saveSetting(item)}
                          >
                            <Save className="mr-1.5 h-3.5 w-3.5" />
                            {savingKey === key ? 'Saving…' : 'Save'}
                          </Button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            ))}

            {/* Safe Read-Only External Integration Status */}
            <section className="rounded-sm border border-hairline bg-surface p-5">
              <div className="mb-4 flex items-center gap-2">
                <ShieldCheck className="h-5 w-5 text-heritage" />
                <div>
                  <h2 className="font-display text-2xl text-ink">External Integrations Status</h2>
                  <p className="text-xs text-stone">
                    API secrets are configured securely in server environment variables (<code>backend/.env</code>), never stored in browser UI.
                  </p>
                </div>
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {[
                  {
                    name: 'Razorpay Payments',
                    status: data.integrations.razorpay.configured ? `Configured (${data.integrations.razorpay.mode})` : `Pending Keys (${data.integrations.razorpay.mode})`,
                    ok: data.integrations.razorpay.configured,
                  },
                  {
                    name: 'Shipping Partner',
                    status: data.integrations.shipping.configured ? `Active (${data.integrations.shipping.provider})` : `Pending (${data.integrations.shipping.provider})`,
                    ok: data.integrations.shipping.configured,
                  },
                  {
                    name: 'SMS / Email OTP',
                    status: data.integrations.otp.configured ? `Configured (${data.integrations.otp.provider})` : `Local Adapter (${data.integrations.otp.provider})`,
                    ok: data.integrations.otp.configured,
                  },
                  {
                    name: 'Media Storage (S3 / R2)',
                    status: data.integrations.storage.configured
                      ? `Cloud (${data.integrations.storage.provider || 'S3'})`
                      : `Local Fallback (${data.integrations.storage.provider || 'local_dev_fallback'})`,
                    ok: Boolean(data.integrations.storage.configured),
                  },
                  {
                    name: 'WhatsApp Business',
                    status: data.integrations.whatsapp.configured ? 'Configured' : 'Pending Token',
                    ok: data.integrations.whatsapp.configured,
                  },
                  {
                    name: 'Live Checkout Gate',
                    status: data.integrations.checkoutLiveEnabled ? 'LIVE' : 'Locked OFF (Safe)',
                    ok: data.integrations.checkoutLiveEnabled,
                  },
                ].map((intg) => (
                  <div key={intg.name} className="flex items-center justify-between rounded-sm border border-hairline bg-ivory/40 px-4 py-3 text-xs">
                    <span className="font-medium text-ink">{intg.name}</span>
                    <Badge tone={intg.ok ? 'sage' : 'neutral'}>{intg.status}</Badge>
                  </div>
                ))}
              </div>
            </section>
          </>
        )}
      </div>
    </AdminShell>
  );
}
