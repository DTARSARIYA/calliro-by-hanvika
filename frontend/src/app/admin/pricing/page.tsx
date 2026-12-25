import { useCallback, useEffect, useState } from 'react';
import Link from '@/compat/link';
import { ArrowRight, CheckCircle2, Clock } from 'lucide-react';
import { AdminShell } from '@/components/admin/AdminShell';
import {
  PolarisButton,
  PolarisCard,
  StatusPill,
} from '@/components/admin/AdminPrimitives';
import { apiFetch } from '@/lib/api';
import { formatInrFromPaise } from '@/lib/format';
import { useAdminAuth } from '@/context/AdminAuthContext';

interface PricingPayload {
  metalRates: Array<{ id: number; metal_type: string; purity: string; rate_per_gram_paise: number; approval_status: string }>;
  makingChargeRules: Array<{ id: number; name: string; rule_type: string; value: number; approval_status: string }>;
  gstConfigs: Array<{ id: number; name: string; hsn_code: string; rate_bps: number; approval_status: string }>;
  settings: Array<{ key: string; value_json: string | null; approval_status: string }>;
}

const METAL_LABELS: Record<string, string> = {
  yellow_gold: 'Yellow Gold',
  rose_gold: 'Rose Gold',
  white_gold: 'White Gold',
  platinum: 'Platinum',
};

function parseSettingValue(raw: string | null | undefined): string {
  if (!raw) return '';
  try {
    const parsed = JSON.parse(raw);
    return typeof parsed === 'string' ? parsed : JSON.stringify(parsed);
  } catch {
    return String(raw);
  }
}

export default function AdminPricingPage() {
  const { token, admin } = useAdminAuth();
  const [data, setData] = useState<PricingPayload | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);

  // Metal rate form
  const [metalType, setMetalType] = useState<'yellow_gold' | 'rose_gold' | 'white_gold' | 'platinum'>('yellow_gold');
  const [purity, setPurity] = useState<'14K' | '18K' | '22K' | '950'>('18K');
  const [rateInr, setRateInr] = useState('');
  const [savingMetal, setSavingMetal] = useState(false);

  // Making charge rule form
  const [makingName, setMakingName] = useState('Standard Jewellery Making Charge');
  const [makingType, setMakingType] = useState<'percentage' | 'per_gram' | 'fixed'>('percentage');
  const [makingValue, setMakingValue] = useState('');
  const [makingNote, setMakingNote] = useState('');
  const [savingMaking, setSavingMaking] = useState(false);

  // GST / HSN form
  const [gstName, setGstName] = useState('Gold & Diamond Jewellery GST');
  const [hsnCode, setHsnCode] = useState('');
  const [gstPercent, setGstPercent] = useState('');
  const [savingGst, setSavingGst] = useState(false);

  const load = useCallback(async () => {
    if (!token || admin?.role !== 'super_admin') return;
    try {
      const res = await apiFetch<PricingPayload>('/admin/pricing', {
        headers: { Authorization: `Bearer ${token}` },
      });
      setData(res.data);
      const makingPolicy = res.data.settings.find((s) => s.key === 'making_charge_policy');
      if (makingPolicy) setMakingNote(parseSettingValue(makingPolicy.value_json));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load pricing.');
    }
  }, [token, admin]);

  useEffect(() => {
    load();
  }, [load]);

  function notify(text: string) {
    setMsg(text);
    setError(null);
    window.setTimeout(() => setMsg(null), 3000);
  }

  async function saveMetalRate(e: React.FormEvent) {
    e.preventDefault();
    if (!token || !rateInr || Number(rateInr) <= 0) return;
    setSavingMetal(true);
    setError(null);
    try {
      await apiFetch('/admin/pricing/metal-rates', {
        method: 'PUT',
        headers: { Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          metalType,
          purity,
          ratePerGramPaise: Math.round(Number(rateInr) * 100),
          approvalStatus: 'Approved',
        }),
      });
      setRateInr('');
      notify(`Saved ${METAL_LABELS[metalType]} (${purity}) rate.`);
      await load();
    } catch (e2) {
      setError(e2 instanceof Error ? e2.message : 'Unable to save metal rate.');
    } finally {
      setSavingMetal(false);
    }
  }

  async function saveMakingRule(e: React.FormEvent) {
    e.preventDefault();
    if (!token) return;
    setSavingMaking(true);
    setError(null);
    try {
      if (makingValue && Number(makingValue) > 0) {
        await apiFetch('/admin/pricing/making-charges', {
          method: 'POST',
          headers: { Authorization: `Bearer ${token}` },
          body: JSON.stringify({
            name: makingName.trim() || 'Making Charge Rule',
            ruleType: makingType,
            value: Number(makingValue),
            approvalStatus: 'Approved',
          }),
        });
        setMakingValue('');
      }
      if (makingNote.trim()) {
        await apiFetch('/admin/settings', {
          method: 'PUT',
          headers: { Authorization: `Bearer ${token}` },
          body: JSON.stringify({
            key: 'making_charge_policy',
            value: makingNote.trim(),
            approvalStatus: 'Approved',
            description: 'Storefront making charge policy description',
          }),
        });
      }
      notify('Making charges configuration saved.');
      await load();
    } catch (e2) {
      setError(e2 instanceof Error ? e2.message : 'Unable to save making charge rule.');
    } finally {
      setSavingMaking(false);
    }
  }

  async function saveGstConfig(e: React.FormEvent) {
    e.preventDefault();
    if (!token || !hsnCode.trim() || gstPercent === '') return;
    setSavingGst(true);
    setError(null);
    try {
      const rateBps = Math.round(Number(gstPercent) * 100);
      await apiFetch('/admin/pricing/gst-configs', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          name: gstName.trim() || 'Jewellery GST',
          hsnCode: hsnCode.trim(),
          rateBps,
          approvalStatus: 'Approved',
        }),
      });
      await apiFetch('/admin/settings', {
        method: 'PUT',
        headers: { Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          key: 'gst_policy_and_hsn',
          value: `HSN ${hsnCode.trim()} • ${gstPercent}% GST`,
          approvalStatus: 'Approved',
          description: 'Active GST rate and HSN code summary',
        }),
      });
      setHsnCode('');
      setGstPercent('');
      notify('GST & HSN rule saved.');
      await load();
    } catch (e2) {
      setError(e2 instanceof Error ? e2.message : 'Unable to save GST configuration.');
    } finally {
      setSavingGst(false);
    }
  }

  const settingMap = new Map((data?.settings || []).map((s) => [s.key, parseSettingValue(s.value_json)]));
  const hasLegalName = Boolean(settingMap.get('seller_legal_name')?.trim());
  const hasGstin = Boolean(settingMap.get('seller_gstin')?.trim());
  const hasState = Boolean(settingMap.get('seller_state_code')?.trim());

  return (
    <AdminShell
      title="Pricing & GST"
      actions={
        <Link href="/admin/settings">
          <PolarisButton size="sm" variant="secondary">
            Store Settings <ArrowRight className="h-3.5 w-3.5" />
          </PolarisButton>
        </Link>
      }
    >
      {admin?.role !== 'super_admin' ? (
        <PolarisCard>
          <p className="text-[13px] text-[#8E1F2E]">
            Pricing &amp; GST configuration is restricted to Owner / Super Admin accounts.
          </p>
        </PolarisCard>
      ) : (
        <div className="space-y-5">
          {msg && (
            <div className="rounded-lg border border-[#0C5132]/20 bg-[#CDFEE1] px-4 py-2 text-[12.5px] font-medium text-[#0C5132]">
              {msg}
            </div>
          )}
          {error && (
            <div className="rounded-lg border border-[#C5283D]/25 bg-[#FEE8EB] px-4 py-2 text-[12.5px] text-[#8E1F2E]">
              {error}
            </div>
          )}

          {/* Summary Row */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <PolarisCard>
              <p className="text-[12px] font-medium text-[#616161]">Metal Rates</p>
              <p className="tabular-nums mt-1 text-[22px] font-semibold text-[#1A1A1A]">
                {data ? data.metalRates.length : '—'}
              </p>
              <p className="mt-0.5 text-[11px] text-[#8A8A8A]">Active per-gram gold &amp; platinum rates</p>
            </PolarisCard>
            <PolarisCard>
              <p className="text-[12px] font-medium text-[#616161]">Making Charge Rules</p>
              <p className="tabular-nums mt-1 text-[22px] font-semibold text-[#1A1A1A]">
                {data ? data.makingChargeRules.length : '—'}
              </p>
              <p className="mt-0.5 text-[11px] text-[#8A8A8A]">Used in transparent INR price breakup</p>
            </PolarisCard>
            <PolarisCard>
              <p className="text-[12px] font-medium text-[#616161]">GST &amp; HSN Slabs</p>
              <p className="tabular-nums mt-1 text-[22px] font-semibold text-[#1A1A1A]">
                {data ? data.gstConfigs.length : '—'}
              </p>
              <p className="mt-0.5 text-[11px] text-[#8A8A8A]">Applied automatically on invoices</p>
            </PolarisCard>
          </div>

          {/* Card 1: Metal Rates */}
          <PolarisCard
            title="Live Metal Rates (INR per gram)"
            description="Set verified per-gram bullion rates used to calculate product price breakups."
          >
            <form onSubmit={saveMetalRate} className="grid grid-cols-1 gap-3 sm:grid-cols-4">
              <select value={metalType} onChange={(e) => setMetalType(e.target.value as typeof metalType)} className="rounded-lg border border-[#D4D4D4] bg-white px-3 py-2 text-[13px]">
                <option value="yellow_gold">Yellow Gold</option>
                <option value="rose_gold">Rose Gold</option>
                <option value="white_gold">White Gold</option>
                <option value="platinum">Platinum</option>
              </select>
              <select value={purity} onChange={(e) => setPurity(e.target.value as typeof purity)} className="rounded-lg border border-[#D4D4D4] bg-white px-3 py-2 text-[13px]">
                <option value="14K">14K</option>
                <option value="18K">18K</option>
                <option value="22K">22K</option>
                <option value="950">950</option>
              </select>
              <div className="relative">
                <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[13px] text-[#616161]">₹</span>
                <input
                  required
                  type="number"
                  min="1"
                  step="0.01"
                  value={rateInr}
                  onChange={(e) => setRateInr(e.target.value)}
                  placeholder="Rate per gram"
                  className="tabular-nums w-full rounded-lg border border-[#D4D4D4] py-2 pl-7 pr-3 text-[13px]"
                />
              </div>
              <PolarisButton type="submit" disabled={savingMetal}>
                {savingMetal ? 'Saving…' : 'Save Rate'}
              </PolarisButton>
            </form>

            {data && data.metalRates.length > 0 ? (
              <div className="mt-4 overflow-x-auto border-t border-[#EFEFEF] pt-3">
                <table className="w-full text-left text-[12.5px]">
                  <thead className="text-[11px] uppercase tracking-[0.04em] text-[#616161]">
                    <tr>
                      <th className="py-1.5">Metal</th>
                      <th className="py-1.5">Purity</th>
                      <th className="py-1.5">Rate / gram</th>
                      <th className="py-1.5 text-right">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F1F1F1]">
                    {data.metalRates.map((r) => (
                      <tr key={r.id}>
                        <td className="py-2 font-medium text-[#1A1A1A]">{METAL_LABELS[r.metal_type] || r.metal_type}</td>
                        <td className="py-2 text-[#4A4A4A]">{r.purity}</td>
                        <td className="tabular-nums py-2 font-medium text-[#1A1A1A]">{formatInrFromPaise(r.rate_per_gram_paise)}</td>
                        <td className="py-2 text-right">
                          <StatusPill status="active" label="Configured" />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="mt-4 rounded-lg border border-dashed border-[#D4D4D4] bg-[#FAFAFA] px-4 py-3 text-[12.5px] text-[#616161]">
                No metal rates configured yet. Add a verified rate per gram above to enable live INR price calculation.
              </p>
            )}
          </PolarisCard>

          {/* Card 2: Making Charges Rule */}
          <PolarisCard
            title="Making Charges Rule"
            description="Define how crafting charges are calculated and displayed in the Clear INR Price Breakup."
          >
            <form onSubmit={saveMakingRule} className="space-y-3">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <input
                  value={makingName}
                  onChange={(e) => setMakingName(e.target.value)}
                  placeholder="Rule label"
                  className="rounded-lg border border-[#D4D4D4] px-3 py-2 text-[13px]"
                />
                <select value={makingType} onChange={(e) => setMakingType(e.target.value as typeof makingType)} className="rounded-lg border border-[#D4D4D4] bg-white px-3 py-2 text-[13px]">
                  <option value="percentage">Percentage of metal value (%)</option>
                  <option value="per_gram">Flat INR per gram (₹/g)</option>
                  <option value="fixed">Fixed INR per piece (₹)</option>
                </select>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={makingValue}
                  onChange={(e) => setMakingValue(e.target.value)}
                  placeholder={makingType === 'percentage' ? 'e.g. 14' : 'Amount in ₹'}
                  className="tabular-nums rounded-lg border border-[#D4D4D4] px-3 py-2 text-[13px]"
                />
              </div>
              <label className="block">
                <span className="mb-1 block text-[12px] font-medium text-[#303030]">
                  Customer-Facing Making Charge Note
                </span>
                <input
                  value={makingNote}
                  onChange={(e) => setMakingNote(e.target.value)}
                  placeholder="Plain-language summary shown on product pages (optional)"
                  className="w-full rounded-lg border border-[#D4D4D4] px-3 py-2 text-[13px]"
                />
              </label>
              <div className="flex justify-end">
                <PolarisButton type="submit" disabled={savingMaking}>
                  {savingMaking ? 'Saving…' : 'Save Making Charges'}
                </PolarisButton>
              </div>
            </form>

            {data && data.makingChargeRules.length > 0 && (
              <div className="mt-4 divide-y divide-[#F1F1F1] border-t border-[#EFEFEF] pt-2 text-[12.5px]">
                {data.makingChargeRules.map((m) => (
                  <div key={m.id} className="flex items-center justify-between py-2">
                    <div>
                      <p className="font-medium text-[#1A1A1A]">{m.name}</p>
                      <p className="text-[11px] text-[#616161]">
                        {m.rule_type === 'percentage' ? `${m.value}%` : m.rule_type === 'per_gram' ? `₹${m.value} / gram` : `₹${m.value} fixed`}
                      </p>
                    </div>
                    <StatusPill status="active" label="Configured" />
                  </div>
                ))}
              </div>
            )}
          </PolarisCard>

          {/* Card 3: GST & HSN Settings */}
          <PolarisCard
            title="GST & HSN Settings"
            description="Configure your CA-approved GST rate and HSN code for fine jewellery invoices. No tax rates are assumed by default."
          >
            <form onSubmit={saveGstConfig} className="grid grid-cols-1 gap-3 sm:grid-cols-4">
              <input
                value={gstName}
                onChange={(e) => setGstName(e.target.value)}
                placeholder="Tax label"
                className="rounded-lg border border-[#D4D4D4] px-3 py-2 text-[13px]"
              />
              <input
                required
                value={hsnCode}
                onChange={(e) => setHsnCode(e.target.value)}
                placeholder="HSN Code (e.g. 7113)"
                className="tabular-nums rounded-lg border border-[#D4D4D4] px-3 py-2 text-[13px]"
              />
              <div className="relative">
                <input
                  required
                  type="number"
                  min="0"
                  max="50"
                  step="0.01"
                  value={gstPercent}
                  onChange={(e) => setGstPercent(e.target.value)}
                  placeholder="GST Rate %"
                  className="tabular-nums w-full rounded-lg border border-[#D4D4D4] py-2 pl-3 pr-7 text-[13px]"
                />
                <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[13px] text-[#616161]">%</span>
              </div>
              <PolarisButton type="submit" disabled={savingGst}>
                {savingGst ? 'Saving…' : 'Save GST Rule'}
              </PolarisButton>
            </form>

            {data && data.gstConfigs.length > 0 ? (
              <div className="mt-4 divide-y divide-[#F1F1F1] border-t border-[#EFEFEF] pt-2 text-[12.5px]">
                {data.gstConfigs.map((g) => (
                  <div key={g.id} className="flex items-center justify-between py-2">
                    <div>
                      <p className="font-medium text-[#1A1A1A]">{g.name}</p>
                      <p className="tabular-nums text-[11px] text-[#616161]">
                        HSN {g.hsn_code} • {(g.rate_bps / 100).toFixed(2)}% GST
                      </p>
                    </div>
                    <StatusPill status="active" label="Configured" />
                  </div>
                ))}
              </div>
            ) : (
              <p className="mt-4 rounded-lg border border-dashed border-[#D4D4D4] bg-[#FAFAFA] px-4 py-3 text-[12.5px] text-[#616161]">
                Not configured yet. Add your verified HSN code and GST rate above before enabling live checkout.
              </p>
            )}
          </PolarisCard>

          {/* Card 4: Link to Tax Invoice Identity in Settings */}
          <PolarisCard
            title="Tax Invoice Details"
            description="Legal entity name, GSTIN, and seller state are managed under Store Settings."
            action={
              <Link href="/admin/settings?tab=business">
                <PolarisButton size="sm" variant="secondary">
                  Edit in Settings <ArrowRight className="h-3.5 w-3.5" />
                </PolarisButton>
              </Link>
            }
          >
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 text-[12.5px]">
              {[
                { label: 'Registered Legal Name', ok: hasLegalName },
                { label: 'Company GSTIN', ok: hasGstin },
                { label: 'Seller State (CGST/IGST)', ok: hasState },
              ].map((item) => (
                <div key={item.label} className="flex items-center justify-between rounded-lg border border-[#E3E3E3] bg-[#FAFAFA] px-3.5 py-2.5">
                  <span className="text-[#303030]">{item.label}</span>
                  {item.ok ? (
                    <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#0C5132]">
                      <CheckCircle2 className="h-3.5 w-3.5" /> Configured
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#616161]">
                      <Clock className="h-3.5 w-3.5" /> Not set
                    </span>
                  )}
                </div>
              ))}
            </div>
          </PolarisCard>
        </div>
      )}
    </AdminShell>
  );
}
