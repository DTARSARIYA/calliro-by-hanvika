import Link from '@/compat/link';
import { Container } from '@/components/ui/Container';

interface NecklacesMegaMenuProps {
  onClose: () => void;
}

const STYLE_ITEMS = [
  { label: 'Statement Necklaces', href: '/jewelry/necklaces?q=Statement', image: '/images/calliro/necklace-style-statement.svg' },
  { label: 'Infinity Necklaces', href: '/jewelry/necklaces?q=Infinity', image: '/images/calliro/necklace-style-infinity.svg' },
  { label: 'Chain Necklaces', href: '/jewelry/necklaces?q=Chain', image: '/images/calliro/solitaire-cat-necklaces.jpg' },
  { label: 'Heart Pendants', href: '/jewelry/pendants?q=Heart', image: '/images/calliro/necklace-style-heart.svg' },
  { label: 'Pendant Necklaces', href: '/jewelry/pendants', image: '/images/calliro/necklace-style-pendant.svg' },
  { label: 'Butterfly Pendants', href: '/jewelry/pendants?q=Butterfly', image: '/images/calliro/necklace-style-butterfly.svg' },
  { label: 'Tennis Necklaces', href: '/jewelry/necklaces?q=Tennis', image: '/images/calliro/necklace-style-tennis.svg' },
  { label: 'Evil Eye Pendants', href: '/jewelry/pendants?q=Evil+Eye', image: '/images/calliro/necklace-style-evil-eye.svg' },
  { label: 'Gold Necklaces', href: '/jewelry/necklaces?q=Gold', image: '/images/calliro/necklace-style-gold.svg' },
  { label: 'Kids Pendants', href: '/jewelry/pendants?q=Kids', image: '/images/calliro/necklace-style-kids.svg' },
];

const SHAPE_ITEMS = [
  { label: 'Round', href: '/jewelry/necklaces?shape=Round', image: '/images/calliro/shape-round.png' },
  { label: 'Emerald', href: '/jewelry/necklaces?shape=Emerald', image: '/images/calliro/shape-emerald.png' },
  { label: 'Marquise', href: '/jewelry/necklaces?shape=Marquise', image: '/images/calliro/shape-marquise.png' },
  { label: 'Cushion', href: '/jewelry/necklaces?shape=Cushion', image: '/images/calliro/shape-cushion.png' },
  { label: 'Oval', href: '/jewelry/necklaces?shape=Oval', image: '/images/calliro/shape-oval.png' },
  { label: 'Pear', href: '/jewelry/necklaces?shape=Pear', image: '/images/calliro/shape-pear.png' },
  { label: 'Princess', href: '/jewelry/necklaces?shape=Princess', image: '/images/calliro/shape-princess.png' },
  { label: 'Heart', href: '/jewelry/necklaces?shape=Heart', image: '/images/calliro/shape-heart.png' },
  { label: 'Special Cuts', href: '/jewelry/necklaces', image: '/images/calliro/shape-special-cuts.jpg' },
];

const MATERIAL_ITEMS = [
  {
    label: 'Yellow Gold',
    href: '/jewelry/necklaces?q=yellow_gold',
    swatch:
      'radial-gradient(circle at 32% 30%, #F8E59E 0%, #DEC06A 50%, #B88F36 100%)',
  },
  {
    label: 'Rose Gold',
    href: '/jewelry/necklaces?q=rose_gold',
    swatch:
      'radial-gradient(circle at 32% 30%, #FBE8E8 0%, #F0CACA 54%, #DBA3A5 100%)',
  },
  {
    label: 'White Gold',
    href: '/jewelry/necklaces?q=white_gold',
    swatch:
      'radial-gradient(circle at 32% 30%, #FFFFFF 0%, #EAECEF 54%, #C8CCD2 100%)',
  },
];

const PRICE_ITEMS = [
  { label: 'Below 50k', href: '/jewelry/necklaces?maxPrice=50000' },
  { label: '50k - 75k', href: '/jewelry/necklaces?minPrice=50000&maxPrice=75000' },
  { label: '75k - 100k', href: '/jewelry/necklaces?minPrice=75000&maxPrice=100000' },
  { label: '100k - 150k', href: '/jewelry/necklaces?minPrice=100000&maxPrice=150000' },
  { label: '150k - 200k', href: '/jewelry/necklaces?minPrice=150000&maxPrice=200000' },
  { label: '200k - 300k', href: '/jewelry/necklaces?minPrice=200000&maxPrice=300000' },
  { label: '300k - 500k', href: '/jewelry/necklaces?minPrice=300000&maxPrice=500000' },
  { label: '500k and above', href: '/jewelry/necklaces?minPrice=500000' },
];

export function NecklacesMegaMenu({ onClose }: NecklacesMegaMenuProps) {
  return (
    <div
      role="region"
      aria-label="Necklaces navigation menu"
      className="animate-fade-down absolute left-0 right-0 top-full z-50 border-b border-hairline bg-white font-sans shadow-[0_14px_34px_rgba(36,33,31,0.08)]"
    >
      <Container className="py-6 pb-8">
        <div className="grid grid-cols-[1.95fr_1fr_1fr_1fr] gap-6 xl:gap-10">
          {/* Section 1: SHOP BY STYLE (2 sub-columns) */}
          <div>
            <p className="mb-4 text-[13.5px] font-medium uppercase tracking-[0.04em] text-[#3E2B2A]">
              SHOP BY STYLE
            </p>
            <ul className="grid grid-cols-2 gap-x-6 gap-y-3.5">
              {STYLE_ITEMS.map((item) => (
                <li key={item.label}>
                  <Link
                    href={item.href}
                    onClick={onClose}
                    className="group flex items-center gap-3.5 text-[15px] font-normal text-[#3E2B2A] transition-colors duration-150 hover:text-heritage"
                  >
                    <span className="flex h-10 w-11 shrink-0 items-center justify-center overflow-hidden bg-white">
                      <img
                        src={item.image}
                        alt={item.label}
                        className="h-full w-full object-contain mix-blend-multiply brightness-[1.03] contrast-[1.03] transition-transform duration-200 group-hover:scale-105"
                      />
                    </span>
                    <span className="leading-tight">{item.label}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Section 2: SHOP BY SHAPE */}
          <div>
            <p className="mb-4 text-[13.5px] font-medium uppercase tracking-[0.04em] text-[#3E2B2A]">
              SHOP BY SHAPE
            </p>
            <ul className="space-y-2.5">
              {SHAPE_ITEMS.map((item) => (
                <li key={item.label}>
                  <Link
                    href={item.href}
                    onClick={onClose}
                    className="group flex items-center gap-3.5 text-[15px] font-normal text-[#3E2B2A] transition-colors duration-150 hover:text-heritage"
                  >
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center bg-white">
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

          {/* Section 3: SHOP BY MATERIAL */}
          <div>
            <p className="mb-4 text-[13.5px] font-medium uppercase tracking-[0.04em] text-[#3E2B2A]">
              SHOP BY MATERIAL
            </p>
            <ul className="space-y-4">
              {MATERIAL_ITEMS.map((item) => (
                <li key={item.label}>
                  <Link
                    href={item.href}
                    onClick={onClose}
                    className="group flex items-center gap-3.5 text-[15px] font-normal text-[#3E2B2A] transition-colors duration-150 hover:text-heritage"
                  >
                    <span
                      aria-hidden="true"
                      style={{ background: item.swatch }}
                      className="h-[26px] w-[26px] shrink-0 rounded-full shadow-[inset_0_1px_2px_rgba(255,255,255,0.85),0_1px_2px_rgba(0,0,0,0.08)] transition-transform duration-200 group-hover:scale-105"
                    />
                    <span>{item.label}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Section 4: SHOP BY PRICE */}
          <div>
            <p className="mb-4 text-[13.5px] font-medium uppercase tracking-[0.04em] text-[#3E2B2A]">
              SHOP BY PRICE
            </p>
            <ul className="space-y-3">
              {PRICE_ITEMS.map((item) => (
                <li key={item.label}>
                  <Link
                    href={item.href}
                    onClick={onClose}
                    className="block text-[15px] font-normal text-[#3E2B2A] transition-colors duration-150 hover:text-heritage"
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
