import Link from '@/compat/link';
import { Container } from '@/components/ui/Container';

export function Footer() {
  return (
    <footer className="bg-heritage text-white">
      <Container className="py-14">
        <div className="grid grid-cols-2 gap-8 md:grid-cols-3 lg:grid-cols-6">
          <div className="col-span-2 md:col-span-3 lg:col-span-1">
            <p className="font-display text-3xl font-semibold tracking-[0.08em]">C</p>
            <p className="mt-2 text-xs text-white/75">Calliro by Harvika</p>
            <p className="mt-1 text-[11px] text-white/60">Contemporary Indian Fine Jewellery</p>
          </div>

          <div>
            <h4 className="mb-3 font-display text-[15px] font-semibold">Shop All</h4>
            <ul className="space-y-2 text-xs text-white/75">
              <li><Link href="/jewelry" className="hover:text-white">All Jewellery</Link></li>
              <li><Link href="/jewelry/solitaires" className="hover:text-white">Solitaires</Link></li>
              <li><Link href="/jewelry/engagement-rings" className="hover:text-white">Engagement Rings</Link></li>
              <li><Link href="/jewelry/cocktail-rings" className="hover:text-white">Cocktail Rings</Link></li>
              <li><Link href="/jewelry/earrings" className="hover:text-white">Earrings</Link></li>
              <li><Link href="/jewelry/necklaces" className="hover:text-white">Necklaces</Link></li>
              <li><Link href="/jewelry/bracelets" className="hover:text-white">Bracelets</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="mb-3 font-display text-[15px] font-semibold">More Categories</h4>
            <ul className="space-y-2 text-xs text-white/75">
              <li><Link href="/jewelry/mangalsutras" className="hover:text-white">Mangalsutras</Link></li>
              <li><Link href="/jewelry/pendants" className="hover:text-white">Pendants</Link></li>
              <li><Link href="/jewelry/nose-pins" className="hover:text-white">Nose Pins</Link></li>
              <li><Link href="/jewelry/mens-bands" className="hover:text-white">Men&apos;s Bands</Link></li>
              <li><Link href="/jewelry/womens-bands" className="hover:text-white">Women&apos;s Bands</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="mb-3 font-display text-[15px] font-semibold">About Calliro</h4>
            <ul className="space-y-2 text-xs text-white/75">
              <li><Link href="/about" className="hover:text-white">Our Story</Link></li>
              <li><Link href="/style-quiz" className="hover:text-white">Style Guide Quiz</Link></li>
              <li><Link href="/faqs" className="hover:text-white">FAQs</Link></li>
              <li><Link href="/contact" className="hover:text-white">Contact Us</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="mb-3 font-display text-[15px] font-semibold">Help &amp; Policies</h4>
            <ul className="space-y-2 text-xs text-white/75">
              <li><Link href="/track-order" className="hover:text-white">Track Order</Link></li>
              <li><Link href="/policies/shipping" className="hover:text-white">Shipping Policy</Link></li>
              <li><Link href="/policies/returns-exchange" className="hover:text-white">Returns &amp; Exchange</Link></li>
              <li><Link href="/policies/buyback" className="hover:text-white">Buyback Policy</Link></li>
              <li><Link href="/policies/privacy" className="hover:text-white">Privacy Policy</Link></li>
              <li><Link href="/policies/terms" className="hover:text-white">Terms of Service</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="mb-3 font-display text-[15px] font-semibold">Experience Calliro</h4>
            <ul className="space-y-2 text-xs text-white/75">
              <li><Link href="/custom-ring-builder" className="hover:text-white">Custom Ring Builder</Link></li>
              <li><Link href="/appointments" className="hover:text-white">Book Consultation</Link></li>
              <li><Link href="/compare" className="hover:text-white">Compare Jewellery</Link></li>
              <li><Link href="/account/certificates" className="hover:text-white">Certificate Vault</Link></li>
              <li><Link href="/virtual-try-on" className="hover:text-white">Virtual Try-On</Link></li>
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-center justify-between gap-3 border-t border-white/15 pt-6 text-[11px] text-white/65 sm:flex-row">
          <p>Copyright © {new Date().getFullYear()} Calliro by Harvika (India)</p>
          <div className="flex gap-4">
            <Link href="/policies/privacy" className="hover:text-white">Privacy Policy</Link>
            <Link href="/policies/terms" className="hover:text-white">Terms of Service</Link>
          </div>
        </div>
      </Container>
    </footer>
  );
}
