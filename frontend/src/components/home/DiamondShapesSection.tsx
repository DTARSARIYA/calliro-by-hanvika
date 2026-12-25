import Link from '@/compat/link';
import { Container } from '@/components/ui/Container';

const SHAPES = [
  { name: 'EMERALD', q: 'Emerald', image: '/images/calliro/shape-emerald.png' },
  { name: 'OVAL', q: 'Oval', image: '/images/calliro/shape-oval.png' },
  { name: 'CUSHION', q: 'Cushion', image: '/images/calliro/shape-cushion.png' },
  { name: 'ROUND', q: 'Round', image: '/images/calliro/shape-round.png' },
  { name: 'PRINCESS', q: 'Princess', image: '/images/calliro/shape-princess.png' },
  { name: 'PEAR', q: 'Pear', image: '/images/calliro/shape-pear.png' },
  { name: 'MARQUISE', q: 'Marquise', image: '/images/calliro/shape-marquise.png' },
  { name: 'HEART', q: 'Heart', image: '/images/calliro/shape-heart.png' },
];

export function DiamondShapesSection() {
  return (
    <section className="bg-[#F6F1E5] py-12 sm:py-16">
      <Container>
        <div className="mb-8 text-center sm:mb-12">
          <h2 className="font-display text-[30px] font-normal leading-tight tracking-[-0.01em] text-ink sm:text-[38px]">
            Diamond by Shapes and Cuts
          </h2>
          <p className="mt-2 text-sm text-ink/75">
            Round, oval, pear, heart and more diamond cuts
          </p>
        </div>

        <div className="grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-4 lg:grid-cols-8">
          {SHAPES.map((s) => (
            <Link
              key={s.name}
              href={`/search?q=${encodeURIComponent(s.q)}`}
              className="group flex flex-col items-center gap-3 text-center"
            >
              <div className="flex h-[88px] w-[88px] items-center justify-center transition-transform duration-300 group-hover:-translate-y-1 group-hover:scale-110 sm:h-[108px] sm:w-[108px]">
                <img
                  src={s.image}
                  alt={`${s.name} cut lab-grown diamond`}
                  loading="lazy"
                  className="h-full w-full object-contain"
                />
              </div>
              <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-ink transition-colors group-hover:text-heritage">
                {s.name}
              </span>
            </Link>
          ))}
        </div>
      </Container>
    </section>
  );
}
