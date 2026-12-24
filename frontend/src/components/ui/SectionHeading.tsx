export function SectionHeading({
  eyebrow,
  title,
  subtitle,
  align = 'center',
}: {
  eyebrow?: string;
  title: string;
  subtitle?: string;
  align?: 'left' | 'center';
}) {
  const alignClass = align === 'center' ? 'text-center mx-auto' : 'text-left';
  return (
    <div className={`max-w-2xl ${alignClass}`}>
      {eyebrow && (
        <p className="mb-2.5 text-[10px] font-medium uppercase tracking-[0.26em] text-champagne-dark">
          {eyebrow}
        </p>
      )}
      <h2 className="font-display text-3xl font-normal text-ink sm:text-4xl lg:text-[42px] lg:leading-tight">
        {title}
      </h2>
      {subtitle && (
        <p className="mt-3 text-sm leading-relaxed text-stone">
          {subtitle}
        </p>
      )}
    </div>
  );
}
