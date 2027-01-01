import Link from '@/compat/link';
import { Container } from '@/components/ui/Container';
import { BrandLogo } from '@/components/ui/BrandLogo';
import { useCmsBootstrap } from '@/context/CmsBootstrapContext';

const FALLBACK_COL_1 = [
  { label: 'All Jewellery', href: '/jewelry' },
  { label: 'Solitaires', href: '/jewelry/solitaires' },
  { label: 'Engagement Rings', href: '/jewelry/engagement-rings' },
  { label: 'Cocktail Rings', href: '/jewelry/cocktail-rings' },
  { label: 'Earrings', href: '/jewelry/earrings' },
  { label: 'Necklaces', href: '/jewelry/necklaces' },
  { label: 'Bracelets', href: '/jewelry/bracelets' },
];

const FALLBACK_COL_2 = [
  { label: 'Our Story', href: '/about' },
  { label: 'Style Guide Quiz', href: '/style-quiz' },
  { label: 'FAQs', href: '/faqs' },
  { label: 'Contact Us', href: '/contact' },
];

export function Footer() {
  const { menus, globalTemplate, publicSettings } = useCmsBootstrap();
  const footerSection = globalTemplate?.sections?.find((s) => s.type === 'footer');
  if (footerSection && footerSection.visible === false) return null;

  const col1Title = (menus.footer_col_1?.title || 'Shop All').replace(/^Footer\s*[—–-]?\s*/i, '');
  const col1Items = (menus.footer_col_1?.items || []).filter((i) => i.visible !== false && i.label && i.href);
  const resolvedCol1 = col1Items.length > 0 ? col1Items : FALLBACK_COL_1;

  const col2Title = (menus.footer_col_2?.title || 'About Calliro').replace(/^Footer\s*[—–-]?\s*/i, '');
  const col2Items = (menus.footer_col_2?.items || []).filter((i) => i.visible !== false && i.label && i.href);
  const resolvedCol2 = col2Items.length > 0 ? col2Items : FALLBACK_COL_2;

  const tagline =
    footerSection?.body || 'Contemporary Indian Fine Jewellery';
  const bg = footerSection?.style?.backgroundColor || undefined;
  const textColor = footerSection?.style?.headingColor || undefined;
  const brandName =
    (typeof publicSettings.seller_legal_name === 'string' && publicSettings.seller_legal_name.trim()) ||
    'Calliro by Hanvika (India)';
  const copyrightText =
    footerSection?.eyebrow || `Copyright © ${new Date().getFullYear()} ${brandName}`;

  return (
    <footer
      data-section-id="sec-footer"
      data-section-type="footer"
      data-section-label="Footer"
      style={{
        ...(bg ? { backgroundColor: bg } : undefined),
        ...(textColor ? { color: textColor } : undefined),
      }}
      className="bg-heritage text-white"
    >
      <Container className="pt-10 pb-6 sm:pt-12 sm:pb-6">
        <div className="grid grid-cols-2 gap-x-6 gap-y-8 md:grid-cols-3 lg:grid-cols-6">
          <div className="col-span-2 md:col-span-3 lg:col-span-1">
            <BrandLogo href="/" tone="ivory" size="md" />
            <p className="mt-2.5 text-[11px] text-white/65">{tagline}</p>
          </div>

          <div>
            <h4 className="mb-3 font-display text-[15px] font-semibold">{col1Title}</h4>
            <ul className="space-y-2 text-xs text-white/75">
              {resolvedCol1.map((item) => (
                <li key={`${item.href}-${item.label}`}>
                  <Link href={item.href} className="hover:text-white">
                    {item.label}
                  </Link>
                </li>
              ))}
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
            <h4 className="mb-3 font-display text-[15px] font-semibold">{col2Title}</h4>
            <ul className="space-y-2 text-xs text-white/75">
              {resolvedCol2.map((item) => (
                <li key={`${item.href}-${item.label}`}>
                  <Link href={item.href} className="hover:text-white">
                    {item.label}
                  </Link>
                </li>
              ))}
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
          <p>
            {copyrightText}
            <span className="mx-2 text-white/40">|</span>
            <span>crafted by Firevy.Co</span>
          </p>
          <div className="flex gap-4">
            <Link href="/policies/privacy" className="hover:text-white">Privacy Policy</Link>
            <Link href="/policies/terms" className="hover:text-white">Terms of Service</Link>
          </div>
        </div>
      </Container>
    </footer>
  );
}
