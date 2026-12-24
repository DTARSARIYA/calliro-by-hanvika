export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-ivory px-6 text-center">
      <p className="text-[10px] font-medium uppercase tracking-[0.26em] text-champagne-dark">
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
        className="mt-6 bg-heritage px-6 py-3 text-[11px] font-medium uppercase tracking-[0.18em] text-ivory hover:bg-ink"
      >
        Try Again
      </button>
    </div>
  );
}
