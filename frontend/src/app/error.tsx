import { buttonClasses } from '@/components/ui/Button';

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-ivory px-6 text-center">
      <p className="text-[11px] font-medium uppercase tracking-[0.1em] text-champagne-dark">
        Unexpected Error
      </p>
      <h1 className="mt-3 font-display text-4xl font-normal text-ink">
        Something went wrong
      </h1>
      <p className="mt-3 max-w-md text-sm text-stone">
        Please try again. If the issue persists, contact the Calliro team.
      </p>
      <button
        type="button"
        onClick={reset}
        className={buttonClasses('primary', 'md', 'mt-6')}
      >
        Try Again
      </button>
    </div>
  );
}
