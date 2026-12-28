import Link from '@/compat/link';
import { Container } from '@/components/ui/Container';

interface EarringsMegaMenuProps {
  onClose: () => void;
}

const STYLE_ITEMS = [
  { label: 'Hoops', href: '/jewelry/earrings?q=Hoop', image: '/images/calliro/earring-style-hoops.jpg' },
  { label: 'Studs', href: '/jewelry/earrings?q=Stud', image: '/images/calliro/earring-style-studs.jpg' },
  { label: 'Infinity Earrings', href: '/jewelry/earrings?q=Infinity', image: '/images/calliro/earring-style-infinity.jpg' },
  { label: 'Sui Dhagas', href: '/jewelry/earrings?q=Sui+Dhaga', image: '/images/calliro/earring-style-sui-dhaga.jpg' },
  { label: 'Danglers', href: '/jewelry/earrings?q=Dangler', image: '/images/calliro/earring-style-danglers.svg' },
  { label: 'Heart Earrings', href: '/jewelry/earrings?q=Heart', image: '/images/calliro/earring-style-heart.jpg' },
  { label: 'Solitaire', href: '/jewelry/earrings?q=Solitaire', image: '/images/calliro/solitaire-cat-earrings.jpg' },
  { label: 'Halo', href: '/jewelry/earrings?q=Halo', image: '/images/calliro/earring-style-halo.svg' },
  { label: 'Butterfly Earrings', href: '/jewelry/earrings?q=Butterfly', image: '/images/calliro/earring-style-butterfly.svg' },
  { label: 'Gemstone', href: '/jewelry/earrings?q=Gemstone', image: '/images/calliro/earring-style-gemstone.svg' },
  { label: "Men's Earrings", href: '/jewelry/earrings?q=Men', image: '/images/calliro/earring-style-mens.svg' },
  { label: 'Evil Eye Earrings', href: '/jewelry/earrings?q=Evil+Eye', image: '/images/calliro/earring-style-evil-eye.svg' },
  { label: 'Gold Earrings', href: '/jewelry/earrings?q=Gold', image: '/images/calliro/earring-style-gold.svg' },
  { label: 'Kids Earrings', href: '/jewelry/earrings?q=Kids', image: '/images/calliro/earring-style-kids.svg' },
];

const SHAPE_ITEMS = [
  { label: 'Round', href: '/jewelry/earrings?shape=Round', image: '/images/calliro/shape-round.png' },
  { label: 'Emerald', href: '/jewelry/earrings?shape=Emerald', image: '/images/calliro/shape-emerald.png' },
  { label: 'Marquise', href: '/jewelry/earrings?shape=Marquise', image: '/images/calliro/shape-marquise.png' },
  { label: 'Cushion', href: '/jewelry/earrings?shape=Cushion', image: '/images/calliro/shape-cushion.png' },
  { label: 'Oval', href: '/jewelry/earrings?shape=Oval', image: '/images/calliro/shape-oval.png' },
  { label: 'Pear', href: '/jewelry/earrings?shape=Pear', image: '/images/calliro/shape-pear.png' },
  { label: 'Princess', href: '/jewelry/earrings?shape=Princess', image: '/images/calliro/shape-princess.png' },
  { label: 'Special Cuts', href: '/jewelry/earrings', image: '/images/calliro/shape-special-cuts.jpg' },
];

const MATERIAL_ITEMS = [
  {
    label: 'Yellow Gold',
    href: '/jewelry/earrings?q=yellow_gold',
    swatch:
      'radial-gradient(circle at 32% 30%, #F8E59E 0%, #DEC06A 50%, #B88F36 100%)',
  },
  {
    label: 'Rose Gold',
    href: '/jewelry/earrings?q=rose_gold',
    swatch:
      'radial-gradient(circle at 32% 30%, #FBE8E8 0%, #F0CACA 54%, #DBA3A5 100%)',
  },
  {
    label: 'White Gold',
    href: '/jewelry/earrings?q=white_gold',
    swatch:
      'radial-gradient(circle at 32% 30%, #FFFFFF 0%, #EAECEF 54%, #C8CCD2 100%)',
  },
  {
    label: 'Platinum',
    href: '/jewelry/earrings?q=platinum',
    swatch:
      'radial-gradient(circle at 32% 30%, #FBFBFB 0%, #DFE1E5 56%, #B6B9C0 100%)',
  },
  {
    label: 'Pearl',
    href: '/jewelry/earrings?q=Pearl',
    swatch:
      'radial-gradient(circle at 34% 28%, #FFFFFF 0%, #F6F1EB 48%, #DDD5CC 85%, #C9BFB5 100%)',
  },
];

const PRICE_ITEMS = [
  { label: 'Below 15k', href: '/jewelry/earrings?maxPrice=15000' },
  { label: '15k - 30k', href: '/jewelry/earrings?minPrice=15000&maxPrice=30000' },
  { label: '30k - 50k', href: '/jewelry/earrings?minPrice=30000&maxPrice=50000' },
  { label: '50k - 75k', href: '/jewelry/earrings?minPrice=50000&maxPrice=75000' },
  { label: '75k - 100k', href: '/jewelry/earrings?minPrice=75000&maxPrice=100000' },
  { label: '100k - 150k', href: '/jewelry/earrings?minPrice=100000&maxPrice=150000' },
  { label: '150k and above', href: '/jewelry/earrings?minPrice=150000' },
];

const FEATURED_ITEMS = [
  { label: 'BEST SELLING', href: '/jewelry/earrings?sort=featured' },
  { label: 'NEW ARRIVALS', href: '/jewelry/earrings?sort=newest' },
  { label: "MEN'S EARRINGS", href: '/jewelry/earrings?q=Men' },
];

export function EarringsMegaMenu({ onClose }: EarringsMegaMenuProps) {
  return (
    <div
      role="region"
      aria-label="Earrings navigation menu"
      className="animate-fade-down absolute left-0 right-0 top-full z-50 border-b border-hairline bg-white font-sans shadow-[0_14px_34px_rgba(36,33,31,0.08)]"
    >
      <Container className="py-6 pb-7">
        <div className="grid grid-cols-[2.55fr_1fr_1fr_1fr] gap-6 xl:gap-10">
          {/* Section 1: SHOP BY STYLE (3 sub-columns) */}
          <div>
            <p className="mb-4 text-[13.5px] font-medium uppercase tracking-[0.04em] text-[#3E2B2A]">
              SHOP BY STYLE
            </p>
            <ul className="grid grid-cols-3 gap-x-5 gap-y-3">
              {STYLE_ITEMS.map((item) => (
                <li key={item.label}>
                  <Link
                    href={item.href}
                    onClick={onClose}
                    className="group flex items-center gap-3 text-[15px] font-normal text-[#3E2B2A] transition-colors duration-150 hover:text-heritage"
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
            <ul className="space-y-3.5">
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

        {/* Bottom Featured Row */}
        <div className="mt-6 flex flex-wrap items-center gap-x-8 gap-y-2 pt-2">
          <span className="text-[12.5px] font-medium uppercase tracking-[0.04em] text-[#75605D]">
            FEATURED IN
          </span>
          {FEATURED_ITEMS.map((item) => (
            <Link
              key={item.label}
              href={item.href}
              onClick={onClose}
              className="text-[12.5px] font-medium uppercase tracking-[0.04em] text-[#3E2B2A] transition-colors duration-150 hover:text-heritage"
            >
              {item.label}
            </Link>
          ))}
        </div>
      </Container>
    </div>
  );
}
