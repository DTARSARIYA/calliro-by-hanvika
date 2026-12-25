import { useEffect, useState } from 'react';
import Link from '@/compat/link';
import { Heart, Menu, ShoppingBag, User, X } from 'lucide-react';
import { Container } from '@/components/ui/Container';
import { SearchAutocomplete } from '@/components/catalog/SearchAutocomplete';
import { CartDrawer } from '@/components/checkout/CartDrawer';
import { useAuth } from '@/context/AuthContext';
import { useCart } from '@/context/CartContext';
import { buttonClasses } from '@/components/ui/Button';
import { BrandLogo } from '@/components/ui/BrandLogo';

const ANNOUNCEMENTS = [
  'Calliro by Harvika — Lab-Grown Diamond Fine Jewellery',
  'Full INR price breakup shown on every eligible design',
  'Book a private video appointment with our jewellery team',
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
  const [tickerPaused, setTickerPaused] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [megaOpen, setMegaOpen] = useState(false);
  const [cartOpen, setCartOpen] = useState(false);
  const { customer } = useAuth();
  const { cart } = useCart();

  useEffect(() => {
    if (tickerPaused) return;
    const timer = setInterval(() => {
      setTickerIdx((i) => (i + 1) % ANNOUNCEMENTS.length);
    }, 4000);
    return () => clearInterval(timer);
  }, [tickerPaused]);

  return (
    <header className="sticky top-0 z-40 w-full bg-white" onMouseLeave={() => setMegaOpen(false)}>
      {/* Tier 1: 35px Solid Black Announcement Carousel (auto-rotates every 4s) */}
      <div
        className="flex h-[35px] items-center justify-center overflow-hidden bg-black px-4 text-white"
        onMouseEnter={() => setTickerPaused(true)}
        onMouseLeave={() => setTickerPaused(false)}
      >
        <p
          key={tickerIdx}
          className="animate-fade-down truncate text-center text-[12px] font-medium tracking-[0.02em]"
        >
          {ANNOUNCEMENTS[tickerIdx]}
        </p>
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

            <BrandLogo href="/" tone="heritage" size="md" />

            <div className="hidden w-full max-w-sm md:block">
              <SearchAutocomplete />
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2.5 sm:gap-3.5">
            <Link
              href="/custom-ring-builder"
              className="hidden whitespace-nowrap px-2 py-1.5 text-[12px] font-medium text-ink transition-colors hover:text-heritage xl:inline-flex"
            >
              Custom Studio
            </Link>
            <div className="hidden xl:flex">
              <Link
                href="/appointments"
                className={buttonClasses('outline', 'sm')}
              >
                Book a Visit
              </Link>
            </div>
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
      <div
        className="relative hidden lg:block"
        onMouseLeave={() => setMegaOpen(false)}
      >
      <div className="flex h-[41px] items-center justify-center border-b border-hairline bg-white">
        <Container className="flex items-center justify-center gap-3.5 overflow-x-auto no-scrollbar xl:gap-5">
          {NAV_ITEMS.slice(0, 9).map((item) => (
            <Link
              key={item.href}
              href={item.href}
              onMouseEnter={() => setMegaOpen(item.href === '/jewelry')}
              className="link-underline whitespace-nowrap py-1.5 text-[10.5px] font-medium uppercase tracking-[0.06em] text-ink transition-colors duration-200 hover:text-heritage xl:text-[11px]"
            >
              {item.label}
            </Link>
          ))}
          <Link
            href="/style-quiz"
            onMouseEnter={() => setMegaOpen(false)}
            className="link-underline whitespace-nowrap py-1.5 text-[10.5px] font-medium uppercase tracking-[0.06em] text-heritage transition-colors duration-200 hover:text-ink xl:text-[11px]"
          >
            Style Guide
          </Link>
        </Container>
      </div>

      {/* Mega Menu (Overlay — prevents layout shift) */}
      {megaOpen && (
        <div className="animate-fade-down absolute left-0 right-0 top-full z-50 border-b border-hairline bg-white shadow-lg">
          <Container className="grid grid-cols-1 gap-8 py-8 lg:grid-cols-4">
            <div className="lg:col-span-3">
              <p className="mb-3 text-[11px] font-semibold uppercase tracking-[0.1em] text-stone">
                All Categories
              </p>
              <div className="grid grid-cols-2 gap-x-6 gap-y-2.5 text-sm lg:grid-cols-3">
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
              <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-stone">
                Services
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
      </div>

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
            <Link href="/custom-ring-builder" onClick={() => setMobileOpen(false)} className="rounded-sm border border-heritage/30 px-3 py-2.5 font-medium text-heritage">
              Custom Studio
            </Link>
            <Link href="/appointments" onClick={() => setMobileOpen(false)} className="rounded-sm border border-hairline px-3 py-2.5">
              Book a Visit
            </Link>
          </div>
        </nav>
      )}

      <CartDrawer open={cartOpen} onClose={() => setCartOpen(false)} />
    </header>
  );
}
