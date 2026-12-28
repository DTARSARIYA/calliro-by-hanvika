import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import Link from '@/compat/link';
import { FormLoadingState } from '@/components/ui/Skeletons';
import {
  Building2,
  CheckCircle2,
  Clock,
  FileText,
  Lock,
  Plus,
  ShieldCheck,
  Store,
  Trash2,
  Truck,
} from 'lucide-react';
import { AdminShell } from '@/components/admin/AdminShell';
import {
  PolarisButton,
  PolarisCard,
  SaveBar,
  StatusPill,
} from '@/components/admin/AdminPrimitives';
import { apiFetch } from '@/lib/api';
import { useAdminAuth } from '@/context/AdminAuthContext';
import { useDocumentMeta } from '@/lib/useDocumentMeta';

interface SettingItem {
  key: string;
  value: string;
  approvalStatus: 'Pending Client Approval' | 'Approved';
  description: string;
}

interface SettingsPayload {
  settings: SettingItem[];
  checklist: {
    publishedProducts: number;
    metalRatesApproved: number;
    gstApproved: number;
    makingApproved: number;
  };
  integrations: {
    checkoutLiveEnabled: boolean;
    razorpay: { mode: string; configured: boolean };
    shipping: { provider: string; configured: boolean };
    otp: { provider: string; configured: boolean };
    storage: { provider?: string; configured?: boolean };
    whatsapp: { configured: boolean };
  };
}

interface StoreAddress {
  id: string;
  name: string;
  street: string;
  city: string;
  state: string;
  pincode: string;
  phone: string;
  hours: string;
}

type SettingsTab = 'store' | 'business' | 'checkout' | 'shipping' | 'policies';

const INDIAN_STATES: Array<{ code: string; name: string }> = [
  { code: '01', name: 'Jammu & Kashmir' },
  { code: '03', name: 'Punjab' },
  { code: '06', name: 'Haryana' },
  { code: '07', name: 'Delhi' },
  { code: '08', name: 'Rajasthan' },
  { code: '09', name: 'Uttar Pradesh' },
  { code: '10', name: 'Bihar' },
  { code: '19', name: 'West Bengal' },
  { code: '24', name: 'Gujarat' },
  { code: '27', name: 'Maharashtra' },
  { code: '29', name: 'Karnataka' },
  { code: '32', name: 'Kerala' },
  { code: '33', name: 'Tamil Nadu' },
  { code: '36', name: 'Telangana' },
  { code: '37', name: 'Andhra Pradesh' },
  { code: '23', name: 'Madhya Pradesh' },
  { code: '22', name: 'Chhattisgarh' },
  { code: '21', name: 'Odisha' },
  { code: '18', name: 'Assam' },
  { code: '30', name: 'Goa' },
  { code: '04', name: 'Chandigarh' },
];

const TABS: Array<{ id: SettingsTab; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: 'store', label: 'Store Details', icon: Store },
  { id: 'business', label: 'Business & Tax', icon: Building2 },
  { id: 'checkout', label: 'Checkout & Status', icon: ShieldCheck },
  { id: 'shipping', label: 'Shipping & Delivery', icon: Truck },
  { id: 'policies', label: 'Policies', icon: FileText },
];

function parseAddresses(raw: string): StoreAddress[] {
  if (!raw?.trim()) return [];
  try {
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) return parsed;
  } catch {
    // Fallback if plain text was previously stored
    return [
      { id: 'addr-1', name: 'Primary Showroom', street: raw, city: '', state: '', pincode: '', phone: '', hours: '' },
    ];
  }
  return [];
}

function FieldBadge({ hasValue }: { hasValue: boolean }) {
  return hasValue ? (
    <StatusPill status="active" label="Configured" />
  ) : (
    <StatusPill status="draft" label="Not set" />
  );
}

export default function AdminSettingsPage() {
  useDocumentMeta('Settings | Calliro Admin');
  const [searchParams, setSearchParams] = useSearchParams();
  const initialTab = (searchParams.get('tab') as SettingsTab) || 'store';
  const [activeTab, setActiveTab] = useState<SettingsTab>(
    TABS.some((t) => t.id === initialTab) ? initialTab : 'store'
  );

  const { token, admin } = useAdminAuth();
  const [data, setData] = useState<SettingsPayload | null>(null);
  const [values, setValues] = useState<Record<string, string>>({});
  const [shippingRupees, setShippingRupees] = useState('');
  const [addresses, setAddresses] = useState<StoreAddress[]>([]);
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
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
      const map: Record<string, string> = {};
      for (const s of res.data.settings) map[s.key] = s.value || '';
      setValues(map);

      // Convert stored paise -> rupees for merchant-friendly editing
      const rawPaise = map['free_shipping_threshold_paise'];
      if (rawPaise && !Number.isNaN(Number(rawPaise)) && Number(rawPaise) > 0) {
        setShippingRupees(String(Number(rawPaise) / 100));
      } else {
        setShippingRupees('');
      }
      setAddresses(parseAddresses(map['experience_center_addresses'] || ''));
      setDirty(false);
    } catch (e) {
      setMsg({ type: 'err', text: e instanceof Error ? e.message : 'Unable to load settings.' });
    } finally {
      setLoading(false);
    }
  }, [token, admin]);

  useEffect(() => {
    load();
  }, [load]);

  function switchTab(id: SettingsTab) {
    setActiveTab(id);
    setSearchParams({ tab: id });
  }

  function setField(key: string, val: string) {
    setValues((prev) => ({ ...prev, [key]: val }));
    setDirty(true);
  }

  async function saveSettings() {
    if (!token) return;
    setMsg(null);

    // Inline validations
    const gstin = (values['seller_gstin'] || '').trim().toUpperCase();
    if (gstin && gstin.length !== 15) {
      setMsg({ type: 'err', text: 'Company GSTIN must be exactly 15 characters.' });
      return;
    }
    const buyback = values['buyback_percentage'];
    if (buyback !== '' && buyback !== undefined) {
      const n = Number(buyback);
      if (Number.isNaN(n) || n < 0 || n > 100) {
        setMsg({ type: 'err', text: 'Buyback value must be between 0% and 100%.' });
        return;
      }
    }

    // Convert rupees -> paise internally before saving
    const thresholdPaise =
      shippingRupees.trim() !== '' && Number(shippingRupees) >= 0
        ? String(Math.round(Number(shippingRupees) * 100))
        : '';

    const toSave: Record<string, string> = {
      ...values,
      seller_gstin: gstin,
      free_shipping_threshold_paise: thresholdPaise,
      experience_center_addresses: addresses.length > 0 ? JSON.stringify(addresses) : '',
    };

    const keys = [
      'final_domain_name',
      'contact_email',
      'contact_phone',
      'whatsapp_number',
      'brand_instagram',
      'experience_center_addresses',
      'seller_legal_name',
      'seller_gstin',
      'seller_state_code',
      'courier_partner',
      'free_shipping_threshold_paise',
      'return_window_days',
      'buyback_percentage',
      'lifetime_exchange_formula',
    ];

    setSaving(true);
    try {
      for (const key of keys) {
        const val = (toSave[key] || '').trim();
        await apiFetch('/admin/settings', {
          method: 'PUT',
          headers: { Authorization: `Bearer ${token}` },
          body: JSON.stringify({
            key,
            value: val,
            approvalStatus: val ? 'Approved' : 'Pending Client Approval',
          }),
        });
      }
      setMsg({ type: 'ok', text: 'Store settings saved.' });
      await load();
    } catch (e) {
      setMsg({ type: 'err', text: e instanceof Error ? e.message : 'Unable to save settings.' });
    } finally {
      setSaving(false);
    }
  }

  function addAddress() {
    setAddresses((prev) => [
      ...prev,
      { id: `addr-${Date.now()}`, name: '', street: '', city: '', state: '', pincode: '', phone: '', hours: '' },
    ]);
    setDirty(true);
  }

  function updateAddress(idx: number, patch: Partial<StoreAddress>) {
    setAddresses((prev) => prev.map((a, i) => (i === idx ? { ...a, ...patch } : a)));
    setDirty(true);
  }

  function removeAddress(idx: number) {
    setAddresses((prev) => prev.filter((_, i) => i !== idx));
    setDirty(true);
  }

  const prerequisites = data
    ? [
        { label: 'Registered Legal Name', ok: Boolean(values['seller_legal_name']?.trim()) },
        { label: 'Company GSTIN (15 chars)', ok: (values['seller_gstin'] || '').trim().length === 15 },
        { label: 'Seller State for GST', ok: Boolean(values['seller_state_code']?.trim()) },
        { label: 'Production Domain', ok: Boolean(values['final_domain_name']?.trim()) },
        { label: 'Courier Partner', ok: Boolean(values['courier_partner']?.trim()) },
        { label: 'Verified Metal Rates', ok: data.checklist.metalRatesApproved > 0 },
        { label: 'GST & HSN Configuration', ok: data.checklist.gstApproved > 0 },
        { label: 'Making Charge Rule', ok: data.checklist.makingApproved > 0 },
        { label: 'Active Published Products', ok: data.checklist.publishedProducts > 0 },
      ]
    : [];

  return (
    <AdminShell
      title="Settings"
      actions={
        admin?.role === 'super_admin' && (
          <PolarisButton size="sm" disabled={saving || !dirty} onClick={saveSettings}>
            {saving ? 'Saving…' : 'Save Changes'}
          </PolarisButton>
        )
      }
    >
      <SaveBar
        dirty={dirty}
        saving={saving}
        message="Unsaved store settings"
        onDiscard={load}
        onSave={saveSettings}
      />

      {msg && (
        <div
          className={`mb-4 rounded-lg border px-4 py-2 text-[12.5px] font-medium ${
            msg.type === 'ok'
              ? 'border-[#0C5132]/20 bg-[#CDFEE1] text-[#0C5132]'
              : 'border-[#C5283D]/25 bg-[#FEE8EB] text-[#8E1F2E]'
          }`}
        >
          {msg.text}
        </div>
      )}

      {admin?.role !== 'super_admin' ? (
        <PolarisCard>
          <p className="text-[13px] text-[#8E1F2E]">
            Only Owner / Super Admin accounts can modify store settings.
          </p>
        </PolarisCard>
      ) : loading || !data ? (
        <FormLoadingState fields={5} />
      ) : (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-[220px_1fr]">
          {/* Left Settings Sub-Nav (horizontal scrollable tabs on mobile) */}
          <nav className="flex gap-1 overflow-x-auto lg:flex-col">
            {TABS.map((t) => {
              const Icon = t.icon;
              const active = activeTab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => switchTab(t.id)}
                  className={`flex shrink-0 cursor-pointer items-center gap-2.5 rounded-lg px-3 py-2 text-[13px] font-medium transition-colors ${
                    active
                      ? 'bg-white text-[#1A1A1A] shadow-[0_1px_2px_rgba(0,0,0,0.06)] border border-[#E3E3E3]'
                      : 'text-[#616161] hover:bg-[#E3E3E3]/60 hover:text-[#1A1A1A]'
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span className="whitespace-nowrap">{t.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Active Tab Content */}
          <div className="space-y-5">
            {activeTab === 'store' && (
              <>
                <PolarisCard
                  title="Store Details"
                  description="Your live storefront domain and customer contact channels."
                >
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 text-[13px]">
                    <label className="block sm:col-span-2">
                      <div className="mb-1 flex items-center justify-between">
                        <span className="font-medium text-[#303030]">Production Domain Name</span>
                        <FieldBadge hasValue={Boolean(values['final_domain_name']?.trim())} />
                      </div>
                      <input
                        type="url"
                        value={values['final_domain_name'] || ''}
                        onChange={(e) => setField('final_domain_name', e.target.value)}
                        placeholder="https://www.callirobyharvika.in"
                        className="w-full rounded-lg border border-[#D4D4D4] px-3 py-2"
                      />
                    </label>
                    <label className="block">
                      <span className="mb-1 block font-medium text-[#303030]">Support Email</span>
                      <input
                        type="email"
                        value={values['contact_email'] || ''}
                        onChange={(e) => setField('contact_email', e.target.value)}
                        placeholder="care@calliro.in"
                        className="w-full rounded-lg border border-[#D4D4D4] px-3 py-2"
                      />
                    </label>
                    <label className="block">
                      <span className="mb-1 block font-medium text-[#303030]">Contact Phone</span>
                      <input
                        value={values['contact_phone'] || ''}
                        onChange={(e) => setField('contact_phone', e.target.value)}
                        placeholder="+91 98XXXXXXXX"
                        className="w-full rounded-lg border border-[#D4D4D4] px-3 py-2"
                      />
                    </label>
                    <label className="block">
                      <span className="mb-1 block font-medium text-[#303030]">WhatsApp Business Number</span>
                      <input
                        value={values['whatsapp_number'] || ''}
                        onChange={(e) => setField('whatsapp_number', e.target.value)}
                        placeholder="+91 98XXXXXXXX"
                        className="w-full rounded-lg border border-[#D4D4D4] px-3 py-2"
                      />
                    </label>
                    <label className="block">
                      <span className="mb-1 block font-medium text-[#303030]">Instagram Handle</span>
                      <input
                        value={values['brand_instagram'] || ''}
                        onChange={(e) => setField('brand_instagram', e.target.value)}
                        placeholder="@callirobyharvika"
                        className="w-full rounded-lg border border-[#D4D4D4] px-3 py-2"
                      />
                    </label>
                  </div>
                </PolarisCard>

                <PolarisCard
                  title="Experience Centers & Store Addresses"
                  description="Showrooms listed on your Contact & Book a Visit pages."
                  action={
                    <PolarisButton size="sm" variant="secondary" onClick={addAddress}>
                      <Plus className="h-3.5 w-3.5" /> Add Address
                    </PolarisButton>
                  }
                >
                  {addresses.length === 0 ? (
                    <p className="rounded-lg border border-dashed border-[#D4D4D4] bg-[#FAFAFA] py-8 text-center text-[13px] text-[#616161]">
                      No showroom addresses added yet. Click Add Address to list an experience center.
                    </p>
                  ) : (
                    <div className="space-y-4">
                      {addresses.map((addr, idx) => (
                        <div key={addr.id} className="rounded-lg border border-[#E3E3E3] bg-[#FAFAFA] p-4">
                          <div className="mb-3 flex items-center justify-between">
                            <span className="text-[12px] font-semibold text-[#1A1A1A]">
                              Location {idx + 1}
                            </span>
                            <button
                              type="button"
                              onClick={() => removeAddress(idx)}
                              className="cursor-pointer text-[#616161] hover:text-[#C5283D]"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 text-[12.5px]">
                            <input value={addr.name} onChange={(e) => updateAddress(idx, { name: e.target.value })} placeholder="Center name (e.g. Mumbai Flagship)" className="rounded-lg border border-[#D4D4D4] bg-white px-3 py-1.5" />
                            <input value={addr.phone} onChange={(e) => updateAddress(idx, { phone: e.target.value })} placeholder="Phone number" className="rounded-lg border border-[#D4D4D4] bg-white px-3 py-1.5" />
                            <input value={addr.street} onChange={(e) => updateAddress(idx, { street: e.target.value })} placeholder="Street address" className="rounded-lg border border-[#D4D4D4] bg-white px-3 py-1.5 sm:col-span-2" />
                            <input value={addr.city} onChange={(e) => updateAddress(idx, { city: e.target.value })} placeholder="City" className="rounded-lg border border-[#D4D4D4] bg-white px-3 py-1.5" />
                            <input value={addr.state} onChange={(e) => updateAddress(idx, { state: e.target.value })} placeholder="State" className="rounded-lg border border-[#D4D4D4] bg-white px-3 py-1.5" />
                            <input value={addr.pincode} onChange={(e) => updateAddress(idx, { pincode: e.target.value })} placeholder="Pincode" className="tabular-nums rounded-lg border border-[#D4D4D4] bg-white px-3 py-1.5" />
                            <input value={addr.hours} onChange={(e) => updateAddress(idx, { hours: e.target.value })} placeholder="Opening hours (e.g. 11 AM – 8 PM)" className="rounded-lg border border-[#D4D4D4] bg-white px-3 py-1.5" />
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </PolarisCard>
              </>
            )}

            {activeTab === 'business' && (
              <PolarisCard
                title="Business & Tax Invoice Identity"
                description="Printed on customer GST invoices and used to compute intra-state (CGST+SGST) vs inter-state (IGST) tax."
              >
                <div className="space-y-4 text-[13px]">
                  <label className="block">
                    <div className="mb-1 flex items-center justify-between">
                      <span className="font-medium text-[#303030]">Registered Legal Name</span>
                      <FieldBadge hasValue={Boolean(values['seller_legal_name']?.trim())} />
                    </div>
                    <input
                      value={values['seller_legal_name'] || ''}
                      onChange={(e) => setField('seller_legal_name', e.target.value)}
                      placeholder="e.g. Hanvika Fine Jewels Pvt. Ltd."
                      className="w-full rounded-lg border border-[#D4D4D4] px-3 py-2"
                    />
                  </label>

                  <label className="block">
                    <div className="mb-1 flex items-center justify-between">
                      <span className="font-medium text-[#303030]">Company GSTIN</span>
                      <FieldBadge hasValue={(values['seller_gstin'] || '').trim().length === 15} />
                    </div>
                    <input
                      value={values['seller_gstin'] || ''}
                      maxLength={15}
                      onChange={(e) => setField('seller_gstin', e.target.value.toUpperCase())}
                      placeholder="15-character GSTIN (e.g. 27AABCU9603R1ZM)"
                      className="tabular-nums w-full rounded-lg border border-[#D4D4D4] px-3 py-2 uppercase"
                    />
                  </label>

                  <label className="block">
                    <div className="mb-1 flex items-center justify-between">
                      <span className="font-medium text-[#303030]">Seller State</span>
                      <FieldBadge hasValue={Boolean(values['seller_state_code']?.trim())} />
                    </div>
                    <select
                      value={values['seller_state_code'] || ''}
                      onChange={(e) => setField('seller_state_code', e.target.value)}
                      className="w-full rounded-lg border border-[#D4D4D4] bg-white px-3 py-2"
                    >
                      <option value="">Select registered GST state…</option>
                      {INDIAN_STATES.map((st) => (
                        <option key={st.code} value={st.code}>
                          {st.name} ({st.code})
                        </option>
                      ))}
                    </select>
                  </label>
                </div>
              </PolarisCard>
            )}

            {activeTab === 'checkout' && (
              <>
                <PolarisCard
                  title="Live Checkout Safety Gate"
                  description="Protects your store from accepting real transactions before legal, tax, and pricing details are verified."
                >
                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#E3E3E3] bg-[#FAFAFA] p-4">
                    <div>
                      <p className="text-[13.5px] font-semibold text-[#1A1A1A]">
                        Live Checkout Status
                      </p>
                      <p className="mt-0.5 text-[12px] text-[#616161]">
                        {data.integrations.checkoutLiveEnabled
                          ? 'Live payments are enabled on the server.'
                          : 'Locked OFF via server environment variable (CHECKOUT_LIVE_ENABLED=false).'}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      {!data.integrations.checkoutLiveEnabled && (
                        <Lock className="h-4 w-4 text-[#616161]" />
                      )}
                      <StatusPill
                        status={data.integrations.checkoutLiveEnabled ? 'active' : 'draft'}
                        label={data.integrations.checkoutLiveEnabled ? 'Live' : 'Safety Gate OFF'}
                      />
                    </div>
                  </div>
                </PolarisCard>

                <PolarisCard
                  title="Go-Live Prerequisite Checklist"
                  description="Complete every item below before enabling live customer checkout."
                >
                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 text-[12.5px]">
                    {prerequisites.map((p) => (
                      <div
                        key={p.label}
                        className="flex items-center justify-between rounded-lg border border-[#E3E3E3] px-3.5 py-2.5"
                      >
                        <span className="text-[#303030]">{p.label}</span>
                        {p.ok ? (
                          <span className="inline-flex items-center gap-1 font-medium text-[#0C5132]">
                            <CheckCircle2 className="h-4 w-4" /> Ready
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 font-medium text-[#616161]">
                            <Clock className="h-4 w-4" /> Pending
                          </span>
                        )}
                      </div>
                    ))}
                  </div>
                  <div className="mt-4 flex justify-end">
                    <Link href="/admin/pricing">
                      <PolarisButton size="sm" variant="secondary">
                        Configure Pricing &amp; GST
                      </PolarisButton>
                    </Link>
                  </div>
                </PolarisCard>
              </>
            )}

            {activeTab === 'shipping' && (
              <PolarisCard
                title="Shipping & Insured Delivery"
                description="Choose your logistics partner and free insured delivery threshold."
              >
                <div className="space-y-4 text-[13px]">
                  <label className="block">
                    <div className="mb-1 flex items-center justify-between">
                      <span className="font-medium text-[#303030]">Courier Partner</span>
                      <FieldBadge hasValue={Boolean(values['courier_partner']?.trim())} />
                    </div>
                    <select
                      value={values['courier_partner'] || ''}
                      onChange={(e) => setField('courier_partner', e.target.value)}
                      className="w-full rounded-lg border border-[#D4D4D4] bg-white px-3 py-2"
                    >
                      <option value="">Select courier partner…</option>
                      <option value="Shiprocket">Shiprocket</option>
                      <option value="Delhivery">Delhivery</option>
                      <option value="BlueDart">BlueDart</option>
                      <option value="Sequel Logistics">Sequel Logistics (Insured Jewellery)</option>
                      <option value="Custom">Custom Partner</option>
                    </select>
                  </label>

                  <label className="block">
                    <div className="mb-1 flex items-center justify-between">
                      <span className="font-medium text-[#303030]">Free Shipping Above</span>
                      <FieldBadge hasValue={Boolean(shippingRupees.trim())} />
                    </div>
                    <div className="relative">
                      <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[13px] text-[#616161]">
                        ₹
                      </span>
                      <input
                        type="number"
                        min="0"
                        step="1"
                        value={shippingRupees}
                        onChange={(e) => {
                          setShippingRupees(e.target.value);
                          setDirty(true);
                        }}
                        placeholder="e.g. 5000"
                        className="tabular-nums w-full rounded-lg border border-[#D4D4D4] py-2 pl-7 pr-3"
                      />
                    </div>
                    <p className="mt-1 text-[11.5px] text-[#616161]">
                      Enter in whole Rupees (₹). Saved automatically in paise for exact cart calculations.
                    </p>
                  </label>
                </div>
              </PolarisCard>
            )}

            {activeTab === 'policies' && (
              <PolarisCard
                title="Returns, Buyback & Lifetime Exchange"
                description="Customer-facing policy rules shown on product pages and policy documents."
              >
                <div className="space-y-4 text-[13px]">
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <label className="block">
                      <div className="mb-1 flex items-center justify-between">
                        <span className="font-medium text-[#303030]">Return Window</span>
                        <FieldBadge hasValue={Boolean(values['return_window_days']?.trim())} />
                      </div>
                      <div className="relative">
                        <input
                          type="number"
                          min="0"
                          max="365"
                          value={values['return_window_days'] || ''}
                          onChange={(e) => setField('return_window_days', e.target.value)}
                          placeholder="e.g. 15"
                          className="tabular-nums w-full rounded-lg border border-[#D4D4D4] py-2 pl-3 pr-14"
                        />
                        <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[12px] text-[#616161]">
                          days
                        </span>
                      </div>
                    </label>

                    <label className="block">
                      <div className="mb-1 flex items-center justify-between">
                        <span className="font-medium text-[#303030]">Buyback Value</span>
                        <FieldBadge hasValue={Boolean(values['buyback_percentage']?.trim())} />
                      </div>
                      <div className="relative">
                        <input
                          type="number"
                          min="0"
                          max="100"
                          value={values['buyback_percentage'] || ''}
                          onChange={(e) => setField('buyback_percentage', e.target.value)}
                          placeholder="e.g. 90"
                          className="tabular-nums w-full rounded-lg border border-[#D4D4D4] py-2 pl-3 pr-8"
                        />
                        <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[12px] text-[#616161]">
                          %
                        </span>
                      </div>
                    </label>
                  </div>

                  <label className="block">
                    <div className="mb-1 flex items-center justify-between">
                      <span className="font-medium text-[#303030]">Lifetime Exchange Formula</span>
                      <FieldBadge hasValue={Boolean(values['lifetime_exchange_formula']?.trim())} />
                    </div>
                    <textarea
                      rows={3}
                      value={values['lifetime_exchange_formula'] || ''}
                      onChange={(e) => setField('lifetime_exchange_formula', e.target.value)}
                      placeholder="Explain in plain English how gold & diamond values are credited during lifetime exchange."
                      className="w-full rounded-lg border border-[#D4D4D4] px-3 py-2"
                    />
                  </label>
                </div>
              </PolarisCard>
            )}
          </div>
        </div>
      )}
    </AdminShell>
  );
}
