import { useState } from 'react';
import Link from '@/compat/link';
import { Container } from '@/components/ui/Container';
import { apiFetch } from '@/lib/api';

const FOOTER_CATEGORIES = [
  { name: 'Solitaires', slug: 'solitaires' },
  { name: 'Engagement Rings', slug: 'engagement-rings' },
  { name: 'Cocktail Rings', slug: 'cocktail-rings' },
  { name: 'Mangalsutras', slug: 'mangalsutras' },
  { name: 'Earrings', slug: 'earrings' },
  { name: 'Bracelets', slug: 'bracelets' },
  { name: 'Pendants', slug: 'pendants' },
  { name: 'Necklaces', slug: 'necklaces' },
  { name: 'Nose Pins', slug: 'nose-pins' },
  { name: "Men's Bands", slug: 'mens-bands' },
  { name: "Women's Bands", slug: 'womens-bands' },
];

export function Footer() {
  const [email, setEmail] = useState('');
  const [status, setStatus] = useState<string | null>(null);

  async function subscribe(e: React.FormEvent) {
    e.preventDefault();
    setStatus(null);
    try {
      await apiFetch('/newsletter', {
        method: 'POST',
        body: JSON.stringify({ email, source: 'footer' }),
      });
      setEmail('');
      setStatus('Thank you for joining Calliro.');
    } catch {
      setStatus('Unable to save subscription right now.');
    }
  }

  return (
    <footer className="mt-20 bg-heritage text-ivory">
      <Container className="py-16">
        <div className="grid grid-cols-1 gap-12 md:grid-cols-4">
          <div className="space-y-5">
            <div>
              <p className="font-display text-3xl font-normal tracking-[0.14em]">CALLIRO</p>
              <p className="mt-1 text-[9px] uppercase tracking-[0.26em] text-ivory/65">
                by Harvika • Contemporary Indian Luxury
              </p>
            </div>
            <p className="text-xs leading-relaxed text-ivory/75">
              Lab-grown diamond fine jewellery presented with quiet craftsmanship and honest
              transparency.
            </p>
            <form onSubmit={subscribe} className="space-y-2 pt-1">
              <div className="flex">
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Your email address"
                  className="min-w-0 flex-1 border border-ivory/25 bg-transparent px-3 py-2.5 text-xs text-ivory placeholder:text-ivory/45 focus:border-champagne focus:outline-none"
                />
                <button
                  type="submit"
                  className="border border-champagne bg-champagne px-4 py-2.5 text-[10px] font-medium uppercase tracking-[0.16em] text-surface transition-colors hover:bg-champagne-dark"
                >
                  Join
                </button>
              </div>
              {status && <p className="text-[11px] text-ivory/80">{status}</p>}
            </form>
          </div>

          <div>
            <p className="mb-4 text-[10px] font-medium uppercase tracking-[0.22em] text-ivory/60">
              Jewellery
            </p>
            <ul className="grid grid-cols-1 gap-2 text-xs text-ivory/80">
              {FOOTER_CATEGORIES.map((cat) => (
                <li key={cat.slug}>
                  <Link href={`/jewelry/${cat.slug}`} className="transition-colors hover:text-ivory">
                    {cat.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <p className="mb-4 text-[10px] font-medium uppercase tracking-[0.22em] text-ivory/60">
              Maison
            </p>
            <ul className="space-y-2.5 text-xs text-ivory/80">
              <li><Link href="/about" className="hover:text-ivory">About Us</Link></li>
              <li><Link href="/contact" className="hover:text-ivory">Contact &amp; Concierge</Link></li>
              <li><Link href="/faqs" className="hover:text-ivory">FAQs</Link></li>
              <li><Link href="/custom-ring-builder" className="hover:text-ivory">Custom Ring Builder</Link></li>
              <li><Link href="/appointments" className="hover:text-ivory">Appointments</Link></li>
              <li><Link href="/style-quiz" className="hover:text-ivory">Style Guide</Link></li>
              <li><Link href="/track-order" className="hover:text-ivory">Track Order</Link></li>
            </ul>
          </div>

          <div>
            <p className="mb-4 text-[10px] font-medium uppercase tracking-[0.22em] text-ivory/60">
              Policies
            </p>
            <ul className="space-y-2.5 text-xs text-ivory/80">
              <li><Link href="/policies/shipping" className="hover:text-ivory">Shipping Policy</Link></li>
              <li><Link href="/policies/returns-exchange" className="hover:text-ivory">Returns &amp; Exchange</Link></li>
              <li><Link href="/policies/buyback" className="hover:text-ivory">Buyback Policy</Link></li>
              <li><Link href="/policies/privacy" className="hover:text-ivory">Privacy Policy</Link></li>
              <li><Link href="/policies/terms" className="hover:text-ivory">Terms &amp; Conditions</Link></li>
            </ul>
          </div>
        </div>

        <div className="mt-14 flex flex-col justify-between gap-2 border-t border-ivory/15 pt-6 text-[10px] uppercase tracking-[0.18em] text-ivory/55 sm:flex-row">
          <span>© {new Date().getFullYear()} Calliro by Harvika (India)</span>
          <span>INR (₹) • Fine Lab-Grown Diamonds</span>
        </div>
      </Container>
    </footer>
  );
}
