import Link from '@/compat/link';
import { Container } from '@/components/ui/Container';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { Reveal } from '@/components/ui/Reveal';

const SHAPES = [
  { name: 'Round', path: 'M24 6 A18 18 0 1 1 23.99 6 Z' },
  { name: 'Oval', path: 'M24 4 C33 4 38 13 38 24 C38 35 33 44 24 44 C15 44 10 35 10 24 C10 13 15 4 24 4 Z' },
  { name: 'Emerald', path: 'M14 6 L34 6 L40 12 L40 36 L34 42 L14 42 L8 36 L8 12 Z' },
  { name: 'Princess', path: 'M8 8 L40 8 L40 40 L8 40 Z' },
  { name: 'Pear', path: 'M24 5 C24 5 39 20 39 30 A15 15 0 0 1 9 30 C9 20 24 5 24 5 Z' },
  { name: 'Cushion', path: 'M14 7 L34 7 Q41 7 41 14 L41 34 Q41 41 34 41 L14 41 Q7 41 7 34 L7 14 Q7 7 14 7 Z' },
];

export function DiamondShapesSection() {
  return (
    <section className="border-b border-hairline bg-surface py-16">
      <Container>
        <Reveal>
          <SectionHeading
            eyebrow="Discover the Cut"
            title="Shop by Diamond Shape"
            subtitle="Explore lab-grown silhouettes matched directly to our live catalog filters."
          />
        </Reveal>
        <div className="mt-10 grid grid-cols-3 gap-4 sm:grid-cols-6">
          {SHAPES.map((s, idx) => (
            <Reveal key={s.name} delayMs={idx * 45}>
              <Link
                href={`/search?q=${encodeURIComponent(s.name)}`}
                className="group flex flex-col items-center gap-3 border border-hairline bg-ivory px-3 py-6 text-center transition-all duration-300 hover:border-heritage hover:bg-surface"
              >
                <svg
                  viewBox="0 0 48 48"
                  className="h-10 w-10 fill-none stroke-ink stroke-[1.2] transition-all duration-300 group-hover:scale-110 group-hover:stroke-heritage"
                  aria-hidden="true"
                >
                  <path d={s.path} />
                </svg>
                <span className="text-[11px] font-medium uppercase tracking-[0.14em] text-ink group-hover:text-heritage">
                  {s.name}
                </span>
              </Link>
            </Reveal>
          ))}
        </div>
      </Container>
    </section>
  );
}
