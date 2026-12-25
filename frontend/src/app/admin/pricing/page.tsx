import { useCallback, useEffect, useState } from 'react';
import { AdminShell } from '@/components/admin/AdminShell';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { apiFetch } from '@/lib/api';
import { useAdminAuth } from '@/context/AdminAuthContext';

interface PricingPayload {
  metalRates: Array<{ id: number; metal_type: string; purity: string; rate_per_gram_paise: number; approval_status: string }>;
  makingChargeRules: Array<{ id: number; name: string; rule_type: string; value: number; approval_status: string }>;
  gstConfigs: Array<{ id: number; name: string; hsn_code: string; rate_bps: number; approval_status: string }>;
  settings: Array<{ key: string; description: string; approval_status: string }>;
}

export default function AdminPricingPage() {
  const { token, admin } = useAdminAuth();
  const [data, setData] = useState<PricingPayload | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);

  const [metalType, setMetalType] = useState('yellow_gold');
  const [purity, setPurity] = useState('18K');
  const [rateInr, setRateInr] = useState('');

  const load = useCallback(async () => {
    if (!token || admin?.role !== 'super_admin') return;
    try {
      const res = await apiFetch<PricingPayload>('/admin/pricing', {
        headers: { Authorization: `Bearer ${token}` },
      });
      setData(res.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load pricing.');
    }
  }, [token, admin]);

  useEffect(() => {
    load();
  }, [load]);

  async function saveMetalRate(e: React.FormEvent) {
    e.preventDefault();
    if (!token) return;
    setMsg(null);
    setError(null);
    try {
      await apiFetch('/admin/pricing/metal-rates', {
        method: 'PUT',
        headers: { Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          metalType,
          purity,
          ratePerGramPaise: Math.round(Number(rateInr) * 100),
          approvalStatus: 'Pending Client Approval',
        }),
      });
      setRateInr('');
      setMsg('Metal rate saved as Pending Client Approval.');
      await load();
    } catch (e2) {
      setError(e2 instanceof Error ? e2.message : 'Unable to save metal rate.');
    }
  }

  return (
    <AdminShell title="Pricing & GST Configuration">
      {admin?.role !== 'super_admin' ? (
        <p className="text-sm text-crimson">Restricted to super_admin role.</p>
      ) : (
        <div className="space-y-6">
          {msg && <p className="rounded-sm border border-sage/40 bg-[#EDF5F0] px-3 py-2 text-xs text-sage">{msg}</p>}
          {error && <p className="rounded-sm border border-crimson/40 bg-[#FAEEEE] px-3 py-2 text-xs text-crimson">{error}</p>}

          <form onSubmit={saveMetalRate} className="rounded-sm border border-hairline bg-surface p-5">
            <p className="mb-3 text-[11px] font-semibold uppercase tracking-[0.14em] text-stone">
              Configure Metal Rate (Saved Pending Client Approval)
            </p>
            <div className="grid grid-cols-1 gap-3 md:grid-cols-4">
              <select value={metalType} onChange={(e) => setMetalType(e.target.value)} className="rounded-sm border border-hairline bg-ivory px-3 py-2 text-xs">
                <option value="yellow_gold">Yellow Gold</option>
                <option value="rose_gold">Rose Gold</option>
                <option value="white_gold">White Gold</option>
                <option value="platinum">Platinum</option>
              </select>
              <select value={purity} onChange={(e) => setPurity(e.target.value)} className="rounded-sm border border-hairline bg-ivory px-3 py-2 text-xs">
                <option value="14K">14K</option>
                <option value="18K">18K</option>
                <option value="22K">22K</option>
                <option value="950">950</option>
              </select>
              <input required type="number" min="1" step="0.01" value={rateInr} onChange={(e) => setRateInr(e.target.value)} placeholder="INR per gram" className="rounded-sm border border-hairline bg-ivory px-3 py-2 text-xs" />
              <Button type="submit" className="py-2">Save Rate (Pending)</Button>
            </div>
          </form>

          {!data ? (
            <p className="text-sm text-stone">Loading pricing configuration…</p>
          ) : (
            <>
              <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                <div className="rounded-sm border border-hairline bg-surface p-5">
                  <p className="text-[10px] uppercase tracking-[0.14em] text-stone">Metal Rates Configured</p>
                  <p className="mt-2 font-display text-3xl text-ink">{data.metalRates.length}</p>
                </div>
                <div className="rounded-sm border border-hairline bg-surface p-5">
                  <p className="text-[10px] uppercase tracking-[0.14em] text-stone">Making-Charge Rules</p>
                  <p className="mt-2 font-display text-3xl text-ink">{data.makingChargeRules.length}</p>
                </div>
                <div className="rounded-sm border border-hairline bg-surface p-5">
                  <p className="text-[10px] uppercase tracking-[0.14em] text-stone">GST Slabs / HSN</p>
                  <p className="mt-2 font-display text-3xl text-ink">{data.gstConfigs.length}</p>
                </div>
              </div>

              <section className="rounded-sm border border-hairline bg-surface p-5">
                <h2 className="mb-3 font-display text-2xl text-ink">Client Policy &amp; Config Settings</h2>
                <ul className="divide-y divide-hairline text-xs">
                  {data.settings.map((s) => (
                    <li key={s.key} className="flex flex-wrap items-center justify-between gap-2 py-3">
                      <div>
                        <p className="font-sans tabular-nums text-ink">{s.key}</p>
                        <p className="text-stone">{s.description}</p>
                      </div>
                      <Badge tone={s.approval_status === 'Approved' ? 'sage' : 'amber'}>
                        {s.approval_status}
                      </Badge>
                    </li>
                  ))}
                </ul>
              </section>
            </>
          )}
        </div>
      )}
    </AdminShell>
  );
}
