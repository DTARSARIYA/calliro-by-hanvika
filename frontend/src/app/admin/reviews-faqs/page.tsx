import { useCallback, useEffect, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { AdminShell } from '@/components/admin/AdminShell';
import {
  PolarisButton,
  PolarisCard,
  StatusPill,
} from '@/components/admin/AdminPrimitives';
import { useAdminAuth } from '@/context/AdminAuthContext';
import { apiFetch } from '@/lib/api';

interface ReviewRow {
  id: number;
  productName: string | null;
  customerName: string;
  rating: number;
  title: string | null;
  body: string;
  status: 'pending' | 'approved' | 'hidden';
  isFeatured: boolean;
}

interface FaqRow {
  id: number;
  question: string;
  answer: string;
  category: string;
  displayOrder: number;
  isActive: boolean;
}

export default function AdminReviewsFaqsPage() {
  const { token } = useAdminAuth();
  const [tab, setTab] = useState<'reviews' | 'faqs'>('faqs');
  const [reviews, setReviews] = useState<ReviewRow[]>([]);
  const [faqs, setFaqs] = useState<FaqRow[]>([]);
  const [newFaq, setNewFaq] = useState({ question: '', answer: '', category: 'General' });

  const load = useCallback(async () => {
    if (!token) return;
    const [rRes, fRes] = await Promise.all([
      apiFetch<ReviewRow[]>('/admin/cms/reviews', { headers: { Authorization: `Bearer ${token}` } }),
      apiFetch<FaqRow[]>('/admin/cms/faqs', { headers: { Authorization: `Bearer ${token}` } }),
    ]);
    setReviews(rRes.data);
    setFaqs(fRes.data);
  }, [token]);

  useEffect(() => { load(); }, [load]);

  async function setReviewStatus(id: number, status: 'approved' | 'hidden') {
    if (!token) return;
    await apiFetch(`/admin/cms/reviews/${id}`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify({ status }),
    });
    await load();
  }

  async function addFaq(e: React.FormEvent) {
    e.preventDefault();
    if (!token) return;
    await apiFetch('/admin/cms/faqs', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify({ ...newFaq, displayOrder: faqs.length, isActive: true }),
    });
    setNewFaq({ question: '', answer: '', category: 'General' });
    await load();
  }

  async function deleteFaq(id: number) {
    if (!token) return;
    await apiFetch(`/admin/cms/faqs/${id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    await load();
  }

  return (
    <AdminShell title="Reviews & FAQs">
      <div className="mb-4 flex gap-2">
        <PolarisButton variant={tab === 'faqs' ? 'primary' : 'secondary'} size="sm" onClick={() => setTab('faqs')}>
          FAQs ({faqs.length})
        </PolarisButton>
        <PolarisButton variant={tab === 'reviews' ? 'primary' : 'secondary'} size="sm" onClick={() => setTab('reviews')}>
          Reviews ({reviews.length})
        </PolarisButton>
      </div>

      {tab === 'faqs' ? (
        <div className="space-y-4">
          <PolarisCard title="Add FAQ">
            <form onSubmit={addFaq} className="space-y-3">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <input required value={newFaq.question} onChange={(e) => setNewFaq((f) => ({ ...f, question: e.target.value }))} placeholder="Question" className="rounded-lg border border-[#D4D4D4] px-3 py-1.5 text-[13px] sm:col-span-2" />
                <input value={newFaq.category} onChange={(e) => setNewFaq((f) => ({ ...f, category: e.target.value }))} placeholder="Category (e.g. Shipping, Certificates)" className="rounded-lg border border-[#D4D4D4] px-3 py-1.5 text-[13px]" />
              </div>
              <textarea required rows={3} value={newFaq.answer} onChange={(e) => setNewFaq((f) => ({ ...f, answer: e.target.value }))} placeholder="Answer" className="w-full rounded-lg border border-[#D4D4D4] px-3 py-1.5 text-[13px]" />
              <PolarisButton type="submit" size="sm"><Plus className="h-3.5 w-3.5" /> Add FAQ</PolarisButton>
            </form>
          </PolarisCard>

          <PolarisCard title="Active FAQs" padding={false}>
            {faqs.length === 0 ? (
              <p className="p-6 text-center text-[13px] text-[#616161]">No FAQs added yet.</p>
            ) : (
              <div className="divide-y divide-[#F1F1F1]">
                {faqs.map((f) => (
                  <div key={f.id} className="flex items-start justify-between gap-4 px-5 py-3.5">
                    <div>
                      <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#616161]">{f.category}</p>
                      <p className="mt-0.5 text-[13.5px] font-medium text-[#1A1A1A]">{f.question}</p>
                      <p className="mt-1 text-[12.5px] text-[#4A4A4A]">{f.answer}</p>
                    </div>
                    <button type="button" onClick={() => deleteFaq(f.id)} className="cursor-pointer rounded p-1 text-[#616161] hover:text-[#C5283D]">
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </PolarisCard>
        </div>
      ) : (
        <PolarisCard title="Customer Reviews Moderation" padding={false}>
          {reviews.length === 0 ? (
            <p className="p-6 text-center text-[13px] text-[#616161]">No customer reviews submitted yet. Zero fabricated reviews are shown on the storefront.</p>
          ) : (
            <div className="divide-y divide-[#F1F1F1]">
              {reviews.map((r) => (
                <div key={r.id} className="flex flex-wrap items-start justify-between gap-4 px-5 py-4">
                  <div className="max-w-2xl">
                    <div className="flex items-center gap-2">
                      <span className="text-[13px] font-semibold text-[#1A1A1A]">{r.customerName}</span>
                      <span className="tabular-nums text-[12px] text-[#616161]">{r.rating}/5</span>
                      <StatusPill status={r.status} />
                    </div>
                    {r.productName && <p className="text-[11px] text-[#616161]">Product: {r.productName}</p>}
                    <p className="mt-1 text-[13px] text-[#303030]">{r.body}</p>
                  </div>
                  <div className="flex gap-2">
                    <PolarisButton size="sm" variant="secondary" onClick={() => setReviewStatus(r.id, 'approved')}>Approve</PolarisButton>
                    <PolarisButton size="sm" variant="ghost" onClick={() => setReviewStatus(r.id, 'hidden')}>Hide</PolarisButton>
                  </div>
                </div>
              ))}
            </div>
          )}
        </PolarisCard>
      )}
    </AdminShell>
  );
}
