import { useState } from 'react';
import Link from '@/compat/link';
import { ChevronDown, ChevronLeft, ChevronRight, Heart, Menu, ShoppingBag, Sparkles, User, X } from 'lucide-react';
import { Container } from '@/components/ui/Container';
import { SearchAutocomplete } from '@/components/catalog/SearchAutocomplete';
import { CartDrawer } from '@/components/checkout/CartDrawer';
import { useAuth } from '@/context/AuthContext';
import { useCart } from '@/context/CartContext';

const ANNOUNCEMENTS = [
  'Calliro by Harvika • Lab-Grown Diamond Fine Jewellery',
  'Transparent INR (₹) Price Breakup on Every Eligible Piece',
  'Book a Private Video Consultation with Our Specialists',
];

const NAV_ITEMS = [
  { label: 'All Jewellery', href: '/jewelry' },
  { label: 'Solitaires', href: '/jewelry/solitaires' },
  { label: 'Engagement Rings', href: '/jewelry/engagement-rings' },
  { label: 'Cocktail Rings', href: '/jewelry/cocktail-rings' },
  { label: 'Earrings', href: '/jewelry/earrings' },
  { label: 'Necklaces', href: '/jewelry/necklaces' },
  { label: 'Bracelets', href: '/jewelry/bracelets' },
  { label: 'Pendants', href: '/jewelry/pendants' },
  { label: 'Mangalsutras', href: '/jewelry/mangalsutras' },
  { label: "Men's Bands", href: '/jewelry/mens-bands' },
  { label: "Women's Bands", href: '/jewelry/womens-bands' },
];

export function Header() {
  const [tickerIdx, setTickerIdx] = useState(0);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [megaOpen, setMegaOpen] = useState(false);
  const [cartOpen, setCartOpen] = useState(false);
  const { customer } = useAuth();
  const { cart } = useCart();

  return (
    <header className="sticky top-0 z-40 w-full bg-white" onMouseLeave={() => setMegaOpen(false)}>
      {/* Tier 1: 35px Solid Black Announcement Carousel */}
      <div className="flex h-[35px] items-center justify-between bg-black px-4 text-white">
        <button
          type="button"
          onClick={() => setTickerIdx((i) => (i - 1 + ANNOUNCEMENTS.length) % ANNOUNCEMENTS.length)}
          aria-label="Previous announcement"
          className="text-white/75 hover:text-white"
        >
          <ChevronLeft className="h-3.5 w-3.5" />
        </button>
        <p className="truncate px-3 text-center text-[12px] font-medium tracking-[0.02em]">
          {ANNOUNCEMENTS[tickerIdx]}
        </p>
        <button
          type="button"
          onClick={() => setTickerIdx((i) => (i + 1) % ANNOUNCEMENTS.length)}
          aria-label="Next announcement"
          className="text-white/75 hover:text-white"
        >
          <ChevronRight className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Tier 2: 64px Main Utility Bar */}
      <div className="border-b border-neutral-100 bg-white">
        <Container className="flex h-[64px] items-center justify-between gap-4">
          <div className="flex min-w-0 flex-1 items-center gap-4">
            <button
              type="button"
              onClick={() => setMobileOpen((v) => !v)}
              aria-label="Toggle menu"
              className="text-ink lg:hidden"
            >
              {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>

            <Link href="/" className="shrink-0 leading-none">
              <span className="font-display text-[26px] font-semibold tracking-[0.1em] text-heritage">
                Calliro
              </span>
              <span className="ml-1.5 hidden text-[9px] uppercase tracking-[0.22em] text-stone sm:inline">
                by Harvika
              </span>
            </Link>

            <div className="hidden w-full max-w-sm md:block">
              <SearchAutocomplete />
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2.5 sm:gap-3.5">
            <Link
              href="/custom-ring-builder"
              className="hidden items-center gap-1.5 rounded-full bg-[#F6F1E5] px-3.5 py-1.5 text-[11px] font-medium text-heritage transition-colors hover:bg-[#ECE3CF] xl:inline-flex"
            >
              <Sparkles className="h-3.5 w-3.5" /> Build Your Jewelry
            </Link>
            <Link
              href="/appointments"
              className="hidden rounded-full border border-hairline px-3.5 py-1.5 text-[11px] font-medium text-ink transition-colors hover:border-heritage xl:inline-flex"
            >
              Book Consultation
            </Link>
            <Link
              href={customer ? '/account' : '/login'}
              aria-label="Account"
              className="p-1 text-ink hover:text-heritage"
            >
              <User className="h-[19px] w-[19px] stroke-[1.6]" />
            </Link>
            <Link
              href="/account/wishlist"
              aria-label="Wishlist"
              className="p-1 text-ink hover:text-heritage"
            >
              <Heart className="h-[19px] w-[19px] stroke-[1.6]" />
            </Link>
            <button
              type="button"
              onClick={() => setCartOpen(true)}
              aria-label="Open Bag"
              className="relative p-1 text-ink hover:text-heritage"
            >
              <ShoppingBag className="h-[19px] w-[19px] stroke-[1.6]" />
              {cart.itemCount > 0 && (
                <span className="absolute -right-1 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-heritage px-1 text-[9px] font-semibold text-white">
                  {cart.itemCount}
                </span>
              )}
            </button>
          </div>
        </Container>
      </div>

      {/* Tier 3: 41px Centered Single-Line Category Navigation Bar */}
      <div className="hidden h-[41px] items-center justify-center border-b border-hairline bg-white lg:flex">
        <Container className="flex items-center justify-center gap-5 overflow-x-auto no-scrollbar">
          {NAV_ITEMS.slice(0, 9).map((item) => (
            <Link
              key={item.href}
              href={item.href}
              onMouseEnter={() => item.href === '/jewelry' && setMegaOpen(true)}
              className="whitespace-nowrap text-[11px] font-medium uppercase tracking-[0.06em] text-ink transition-colors hover:text-heritage"
            >
              {item.label}
            </Link>
          ))}
          <button
            type="button"
            onClick={() => setMegaOpen((v) => !v)}
            className="flex items-center gap-1 whitespace-nowrap text-[11px] font-medium uppercase tracking-[0.06em] text-ink hover:text-heritage"
          >
            More <ChevronDown className="h-3 w-3" />
          </button>
          <Link
            href="/style-quiz"
            className="whitespace-nowrap rounded-full bg-[#F6F1E5] px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.08em] text-heritage hover:bg-[#ECE3CF]"
          >
            Style Quiz
          </Link>
        </Container>
      </div>

      {/* Mega Menu */}
      {megaOpen && (
        <div className="animate-fade-down hidden border-b border-hairline bg-white shadow-lg lg:block">
          <Container className="grid grid-cols-4 gap-8 py-8">
            <div className="col-span-3">
              <p className="mb-3 text-[10px] font-semibold uppercase tracking-[0.18em] text-stone">
                All Categories
              </p>
              <div className="grid grid-cols-3 gap-x-6 gap-y-2.5 text-sm">
                {NAV_ITEMS.map((cat) => (
                  <Link
                    key={cat.href}
                    href={cat.href}
                    onClick={() => setMegaOpen(false)}
                    className="text-ink hover:text-heritage"
                  >
                    {cat.label}
                  </Link>
                ))}
              </div>
            </div>
            <div className="space-y-2.5 border-l border-hairline pl-6 text-xs">
              <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-stone">
                Experiences
              </p>
              <Link href="/custom-ring-builder" onClick={() => setMegaOpen(false)} className="block text-ink hover:text-heritage">Custom Ring Builder</Link>
              <Link href="/appointments" onClick={() => setMegaOpen(false)} className="block text-ink hover:text-heritage">Video Consultation</Link>
              <Link href="/compare" onClick={() => setMegaOpen(false)} className="block text-ink hover:text-heritage">Compare Jewellery</Link>
              <Link href="/account/certificates" onClick={() => setMegaOpen(false)} className="block text-ink hover:text-heritage">Certificate Vault</Link>
              <Link href="/track-order" onClick={() => setMegaOpen(false)} className="block text-ink hover:text-heritage">Track Order</Link>
            </div>
          </Container>
        </div>
      )}

      {/* Mobile Search */}
      <div className="border-b border-hairline px-4 py-2 md:hidden">
        <SearchAutocomplete />
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <nav className="animate-fade-down max-h-[75vh] overflow-y-auto border-b border-hairline bg-white px-4 py-4 lg:hidden">
          <div className="grid grid-cols-2 gap-2 text-xs text-ink">
            {NAV_ITEMS.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className="border border-hairline px-3 py-2.5 hover:border-heritage"
              >
                {item.label}
              </Link>
            ))}
            <Link href="/custom-ring-builder" onClick={() => setMobileOpen(false)} className="border border-hairline bg-[#FEF5F1] px-3 py-2.5 font-medium text-heritage">
              Build Your Jewelry
            </Link>
            <Link href="/appointments" onClick={() => setMobileOpen(false)} className="border border-hairline px-3 py-2.5">
              Book Consultation
            </Link>
          </div>
        </nav>
      )}

      <CartDrawer open={cartOpen} onClose={() => setCartOpen(false)} />
    </header>
  );
}
