import Link from '@/compat/link';
import { Container } from '@/components/ui/Container';

interface SolitairesMegaMenuProps {
  onClose: () => void;
}

const CATEGORY_ITEMS = [
  {
    label: 'Rings',
    href: '/jewelry/engagement-rings',
    image: '/images/calliro/solitaire-cat-rings.jpg',
  },
  {
    label: 'Earrings',
    href: '/jewelry/earrings',
    image: '/images/calliro/solitaire-cat-earrings.jpg',
  },
  {
    label: 'Bracelets',
    href: '/jewelry/bracelets',
    image: '/images/calliro/solitaire-cat-bracelets.jpg',
  },
  {
    label: 'Necklaces',
    href: '/jewelry/necklaces',
    image: '/images/calliro/solitaire-cat-necklaces.jpg',
  },
  {
    label: 'Pendants',
    href: '/jewelry/pendants',
    image: '/images/calliro/solitaire-cat-pendants.jpg',
  },
  {
    label: "Men's Solitaires",
    href: '/jewelry/mens-bands',
    image: '/images/calliro/solitaire-cat-mens.jpg',
  },
  {
    label: 'Solitaire Essentials',
    href: '/jewelry/solitaires',
    image: '/images/calliro/solitaire-cat-essentials.jpg',
  },
];

const SHAPE_ITEMS = [
  { label: 'Round', href: '/jewelry/solitaires?shape=Round', image: '/images/calliro/shape-round.png' },
  { label: 'Heart', href: '/jewelry/solitaires?shape=Heart', image: '/images/calliro/shape-heart.png' },
  { label: 'Oval', href: '/jewelry/solitaires?shape=Oval', image: '/images/calliro/shape-oval.png' },
  { label: 'Marquise', href: '/jewelry/solitaires?shape=Marquise', image: '/images/calliro/shape-marquise.png' },
  { label: 'Princess', href: '/jewelry/solitaires?shape=Princess', image: '/images/calliro/shape-princess.png' },
  { label: 'Emerald', href: '/jewelry/solitaires?shape=Emerald', image: '/images/calliro/shape-emerald.png' },
  { label: 'Pear', href: '/jewelry/solitaires?shape=Pear', image: '/images/calliro/shape-pear.png' },
  { label: 'Cushion', href: '/jewelry/solitaires?shape=Cushion', image: '/images/calliro/shape-cushion.png' },
  { label: 'Special Cuts', href: '/jewelry/solitaires', image: '/images/calliro/shape-special-cuts.jpg' },
];

const MATERIAL_ITEMS = [
  {
    label: 'Yellow Gold',
    href: '/jewelry/solitaires?q=yellow_gold',
    swatch:
      'radial-gradient(circle at 32% 30%, #F8E59E 0%, #DEC06A 50%, #B88F36 100%)',
  },
  {
    label: 'Rose Gold',
    href: '/jewelry/solitaires?q=rose_gold',
    swatch:
      'radial-gradient(circle at 32% 30%, #FBE8E8 0%, #F0CACA 54%, #DBA3A5 100%)',
  },
  {
    label: 'White Gold',
    href: '/jewelry/solitaires?q=white_gold',
    swatch:
      'radial-gradient(circle at 32% 30%, #FFFFFF 0%, #EAECEF 54%, #C8CCD2 100%)',
  },
  {
    label: 'Platinum',
    href: '/jewelry/solitaires?q=platinum',
    swatch:
      'radial-gradient(circle at 32% 30%, #FBFBFB 0%, #DFE1E5 56%, #B6B9C0 100%)',
  },
];

const PRICE_ITEMS = [
  { label: 'Below 50K', href: '/jewelry/solitaires?maxPrice=50000' },
  { label: '50K - 100K', href: '/jewelry/solitaires?minPrice=50000&maxPrice=100000' },
  { label: '100K-150K', href: '/jewelry/solitaires?minPrice=100000&maxPrice=150000' },
  { label: '150K-200K', href: '/jewelry/solitaires?minPrice=150000&maxPrice=200000' },
  { label: '200K - 300K', href: '/jewelry/solitaires?minPrice=200000&maxPrice=300000' },
  { label: '300k and above', href: '/jewelry/solitaires?minPrice=300000' },
];

const EDUCATION_ITEMS = [
  { label: 'The Ultimate Showdown', href: '/style-quiz' },
  { label: 'Lab Grown vs. Mined', href: '/about' },
  { label: 'Solitaire Diamond Ring Buying Guide', href: '/custom-ring-builder' },
  { label: 'How to Maintain Solitaire Jewelry', href: '/faqs' },
  { label: 'Diamond Shape Guide', href: '/style-quiz' },
  { label: 'Solitaire Diamond Ring Price Guide', href: '/faqs' },
];

export function SolitairesMegaMenu({ onClose }: SolitairesMegaMenuProps) {
  return (
    <div
      role="region"
      aria-label="Solitaires navigation menu"
      className="animate-fade-down absolute left-0 right-0 top-full z-50 border-b border-hairline bg-white font-sans shadow-[0_14px_34px_rgba(36,33,31,0.08)]"
    >
      <Container className="py-7 pb-9">
        <div className="grid grid-cols-5 gap-6 xl:gap-10">
          {/* Column 1: SHOP BY CATEGORY */}
          <div>
            <p className="mb-6 text-[14px] font-medium uppercase tracking-[0.04em] text-[#002235]">
              SHOP BY CATEGORY
            </p>
            <ul className="space-y-4">
              {CATEGORY_ITEMS.map((item) => (
                <li key={item.label}>
                  <Link
                    href={item.href}
                    onClick={onClose}
                    className="group flex items-center gap-4 text-[15.5px] font-normal text-[#002235] transition-colors duration-150 hover:text-heritage"
                  >
                    <span className="flex h-11 w-12 shrink-0 items-center justify-center overflow-hidden bg-white">
                      <img
                        src={item.image}
                        alt={item.label}
                        className="h-full w-full object-contain mix-blend-multiply brightness-[1.03] contrast-[1.03] transition-transform duration-200 group-hover:scale-105"
                      />
                    </span>
                    <span>{item.label}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Column 2: SHOP BY SHAPE */}
          <div>
            <p className="mb-6 text-[14px] font-medium uppercase tracking-[0.04em] text-[#002235]">
              SHOP BY SHAPE
            </p>
            <ul className="space-y-3.5">
              {SHAPE_ITEMS.map((item) => (
                <li key={item.label}>
                  <Link
                    href={item.href}
                    onClick={onClose}
                    className="group flex items-center gap-4 text-[15.5px] font-normal text-[#002235] transition-colors duration-150 hover:text-heritage"
                  >
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center bg-white">
                      <img
                        src={item.image}
                        alt={item.label}
                        className="h-full w-full object-contain mix-blend-multiply transition-transform duration-200 group-hover:scale-110"
                      />
                    </span>
                    <span>{item.label}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Column 3: SHOP BY MATERIAL */}
          <div>
            <p className="mb-6 text-[14px] font-medium uppercase tracking-[0.04em] text-[#002235]">
              SHOP BY MATERIAL
            </p>
            <ul className="space-y-5">
              {MATERIAL_ITEMS.map((item) => (
                <li key={item.label}>
                  <Link
                    href={item.href}
                    onClick={onClose}
                    className="group flex items-center gap-4 text-[15.5px] font-normal text-[#002235] transition-colors duration-150 hover:text-heritage"
                  >
                    <span
                      aria-hidden="true"
                      style={{ background: item.swatch }}
                      className="h-[28px] w-[28px] shrink-0 rounded-full shadow-[inset_0_1px_2px_rgba(255,255,255,0.85),0_1px_2px_rgba(0,0,0,0.08)] transition-transform duration-200 group-hover:scale-105"
                    />
                    <span>{item.label}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Column 4: SHOP BY PRICE */}
          <div>
            <p className="mb-6 text-[14px] font-medium uppercase tracking-[0.04em] text-[#002235]">
              SHOP BY PRICE
            </p>
            <ul className="space-y-5">
              {PRICE_ITEMS.map((item) => (
                <li key={item.label}>
                  <Link
                    href={item.href}
                    onClick={onClose}
                    className="block text-[15.5px] font-normal text-[#002235] transition-colors duration-150 hover:text-heritage"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Column 5: EDUCATION */}
          <div>
            <p className="mb-6 text-[14px] font-medium uppercase tracking-[0.04em] text-[#002235]">
              EDUCATION
            </p>
            <ul className="space-y-5">
              {EDUCATION_ITEMS.map((item) => (
                <li key={item.label}>
                  <Link
                    href={item.href}
                    onClick={onClose}
                    className="block text-[15.5px] font-normal text-[#002235] transition-colors duration-150 hover:text-heritage"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </Container>
    </div>
  );
}
