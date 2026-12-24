import { useState } from 'react';
import Link from '@/compat/link';
import { ChevronDown, Heart, Menu, ShoppingBag, User, X } from 'lucide-react';
import { Container } from '@/components/ui/Container';
import { SearchAutocomplete } from '@/components/catalog/SearchAutocomplete';
import { CartDrawer } from '@/components/checkout/CartDrawer';
import { useAuth } from '@/context/AuthContext';
import { useCart } from '@/context/CartContext';

const ALL_CATEGORIES = [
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

const ANNOUNCEMENTS = [
  'Calliro by Harvika • Fine Lab-Grown Diamonds',
  'Transparent INR (₹) Price Breakup',
  'Private Video Consultations Available',
  'Contemporary Indian Heritage Design',
];

export function Header() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [megaOpen, setMegaOpen] = useState(false);
  const [cartOpen, setCartOpen] = useState(false);
  const { customer } = useAuth();
  const { cart } = useCart();

  const marqueeItems = [...ANNOUNCEMENTS, ...ANNOUNCEMENTS];

  return (
    <header
      className="sticky top-0 z-40 border-b border-hairline bg-ivory/95 backdrop-blur-sm transition-shadow duration-300"
      onMouseLeave={() => setMegaOpen(false)}
    >
      {/* Smooth Luxury Announcement Ticker */}
      <div className="overflow-hidden bg-heritage py-2 text-[10px] font-normal uppercase tracking-[0.22em] text-ivory/95">
        <div className="animate-marquee">
          {marqueeItems.map((text, idx) => (
            <span key={idx} className="mx-8 inline-flex items-center whitespace-nowrap">
              <span>{text}</span>
              <span className="ml-8 text-champagne">◆</span>
            </span>
          ))}
        </div>
      </div>

      <Container className="flex h-[70px] items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label="Toggle navigation menu"
            className="text-ink transition-transform duration-200 hover:scale-105 lg:hidden"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>

          <Link href="/" className="group flex items-baseline gap-2.5">
            <span className="font-display text-[26px] font-normal tracking-[0.14em] text-heritage transition-opacity group-hover:opacity-80">
              CALLIRO
            </span>
            <span className="hidden text-[9px] uppercase tracking-[0.28em] text-stone sm:inline">
              by Harvika
            </span>
          </Link>
        </div>

        <nav className="hidden items-center gap-6 text-[10px] font-medium uppercase tracking-[0.16em] text-stone lg:flex">
          <button
            type="button"
            onMouseEnter={() => setMegaOpen(true)}
            onClick={() => setMegaOpen((v) => !v)}
            className="link-underline flex items-center gap-1 whitespace-nowrap uppercase transition-colors hover:text-heritage"
          >
            Jewellery{' '}
            <ChevronDown
              className={`h-3 w-3 transition-transform duration-300 ${megaOpen ? 'rotate-180' : ''}`}
            />
          </button>
          <Link href="/custom-ring-builder" className="link-underline whitespace-nowrap transition-colors hover:text-heritage">
            Bespoke
          </Link>
          <Link href="/style-quiz" className="link-underline whitespace-nowrap transition-colors hover:text-heritage">
            Style Guide
          </Link>
          <Link href="/appointments" className="link-underline whitespace-nowrap transition-colors hover:text-heritage">
            Consultation
          </Link>
          <Link href="/about" className="link-underline whitespace-nowrap transition-colors hover:text-heritage">
            About
          </Link>
          <Link href="/track-order" className="link-underline whitespace-nowrap transition-colors hover:text-heritage">
            Track Order
          </Link>
        </nav>

        <div className="flex items-center gap-4">
          <div className="hidden w-48 xl:block">
            <SearchAutocomplete />
          </div>
          <Link
            href="/account/wishlist"
            aria-label="Wishlist"
            className="text-ink transition-transform duration-200 hover:scale-110 hover:text-rose"
          >
            <Heart className="h-[18px] w-[18px] stroke-[1.4]" />
          </Link>
          <Link
            href={customer ? '/account' : '/login'}
            aria-label="Account"
            className="text-ink transition-transform duration-200 hover:scale-110 hover:text-heritage"
          >
            <User className="h-[18px] w-[18px] stroke-[1.4]" />
          </Link>
          <button
            type="button"
            onClick={() => setCartOpen(true)}
            aria-label="Open Shopping Bag"
            className="relative text-ink transition-transform duration-200 hover:scale-110 hover:text-heritage"
          >
            <ShoppingBag className="h-[18px] w-[18px] stroke-[1.4]" />
            {cart.itemCount > 0 && (
              <span className="absolute -right-2 -top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-heritage px-1 text-[9px] font-medium text-ivory">
                {cart.itemCount}
              </span>
            )}
          </button>
        </div>
      </Container>

      {megaOpen && (
        <div className="animate-fade-down hidden border-t border-hairline bg-surface shadow-sm lg:block">
          <Container className="grid grid-cols-4 gap-10 py-10">
            <div className="col-span-3">
              <p className="mb-4 text-[10px] font-medium uppercase tracking-[0.22em] text-champagne-dark">
                Categories
              </p>
              <div className="grid grid-cols-3 gap-x-8 gap-y-3 text-sm">
                {ALL_CATEGORIES.map((cat) => (
                  <Link
                    key={cat.slug}
                    href={`/jewelry/${cat.slug}`}
                    onClick={() => setMegaOpen(false)}
                    className="font-display text-lg text-ink transition-all duration-200 hover:translate-x-1 hover:text-heritage"
                  >
                    {cat.name}
                  </Link>
                ))}
              </div>
            </div>
            <div className="space-y-3 border-l border-hairline pl-8 text-xs">
              <p className="text-[10px] font-medium uppercase tracking-[0.22em] text-champagne-dark">
                Services
              </p>
              <Link href="/jewelry" onClick={() => setMegaOpen(false)} className="block font-medium text-heritage hover:underline">
                View All Jewellery →
              </Link>
              <Link href="/custom-ring-builder" onClick={() => setMegaOpen(false)} className="block text-stone transition-colors hover:text-ink">
                Custom Ring Builder
              </Link>
              <Link href="/compare" onClick={() => setMegaOpen(false)} className="block text-stone transition-colors hover:text-ink">
                Compare Pieces
              </Link>
              <Link href="/appointments" onClick={() => setMegaOpen(false)} className="block text-stone transition-colors hover:text-ink">
                Book Consultation
              </Link>
              <Link href="/account/certificates" onClick={() => setMegaOpen(false)} className="block text-stone transition-colors hover:text-ink">
                Certificate Vault
              </Link>
            </div>
          </Container>
        </div>
      )}

      <div className="border-t border-hairline px-4 py-2 xl:hidden">
        <SearchAutocomplete />
      </div>

      {mobileOpen && (
        <nav className="animate-fade-down max-h-[75vh] overflow-y-auto border-t border-hairline bg-surface px-4 py-5 lg:hidden">
          <p className="mb-2.5 text-[10px] font-medium uppercase tracking-[0.2em] text-stone">
            Categories
          </p>
          <div className="grid grid-cols-2 gap-2 text-xs text-ink">
            {ALL_CATEGORIES.map((cat) => (
              <Link
                key={cat.slug}
                href={`/jewelry/${cat.slug}`}
                onClick={() => setMobileOpen(false)}
                className="border border-hairline px-3 py-2.5 transition-colors hover:border-heritage"
              >
                {cat.name}
              </Link>
            ))}
          </div>
          <p className="mb-2.5 mt-5 text-[10px] font-medium uppercase tracking-[0.2em] text-stone">
            Discover
          </p>
          <div className="grid grid-cols-2 gap-2 text-xs text-ink">
            <Link href="/custom-ring-builder" onClick={() => setMobileOpen(false)} className="border border-hairline px-3 py-2.5">Custom Ring</Link>
            <Link href="/style-quiz" onClick={() => setMobileOpen(false)} className="border border-hairline px-3 py-2.5">Style Guide</Link>
            <Link href="/appointments" onClick={() => setMobileOpen(false)} className="border border-hairline px-3 py-2.5">Consultation</Link>
            <Link href="/compare" onClick={() => setMobileOpen(false)} className="border border-hairline px-3 py-2.5">Compare</Link>
            <Link href="/about" onClick={() => setMobileOpen(false)} className="border border-hairline px-3 py-2.5">About Us</Link>
            <Link href="/contact" onClick={() => setMobileOpen(false)} className="border border-hairline px-3 py-2.5">Contact</Link>
          </div>
        </nav>
      )}
      <CartDrawer open={cartOpen} onClose={() => setCartOpen(false)} />
    </header>
  );
}
