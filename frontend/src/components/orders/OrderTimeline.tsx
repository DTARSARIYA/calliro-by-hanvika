import { Check } from 'lucide-react';

const STAGES = [
  { key: 'confirmed', label: 'Confirmed' },
  { key: 'crafting', label: 'Crafting' },
  { key: 'certified', label: 'Certified' },
  { key: 'shipped', label: 'Shipped' },
  { key: 'delivered', label: 'Delivered' },
];

export function OrderTimeline({ status }: { status: string }) {
  const currentIdx = STAGES.findIndex((s) => s.key === status);

  return (
    <div className="overflow-x-auto pb-2">
      <ol className="flex min-w-[460px] items-center justify-between gap-2">
        {STAGES.map((stage, idx) => {
          const completed = currentIdx >= 0 && idx < currentIdx;
          const current = idx === currentIdx;
          return (
            <li key={stage.key} className="flex flex-1 items-center gap-2">
              <div className="flex flex-col items-center">
                <div
                  className={`flex h-8 w-8 items-center justify-center rounded-full border text-xs font-semibold ${
                    completed
                      ? 'border-sage bg-sage text-surface'
                      : current
                      ? 'border-heritage bg-heritage text-ivory'
                      : 'border-hairline bg-surface text-stone'
                  }`}
                >
                  {completed ? <Check className="h-4 w-4" /> : idx + 1}
                </div>
                <span
                  className={`mt-2 text-[11px] uppercase tracking-[0.1em] ${
                    completed || current ? 'font-semibold text-ink' : 'text-stone'
                  }`}
                >
                  {stage.label}
                </span>
              </div>
              {idx < STAGES.length - 1 && (
                <div
                  className={`mb-5 h-[1px] flex-1 ${
                    completed ? 'bg-sage' : 'bg-hairline'
                  }`}
                />
              )}
            </li>
          );
        })}
      </ol>
    </div>
  );
}
