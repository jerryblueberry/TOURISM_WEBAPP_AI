export default function AboutLoading() {
  return (
    <div className="bg-[var(--yh-snow)]">
      <div className="border-b border-[var(--yh-line)] bg-white">
        <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
          <div className="h-4 w-28 animate-pulse rounded bg-[var(--yh-mist-deep)]" />
          <div className="mt-4 h-10 w-72 animate-pulse rounded bg-[var(--yh-mist-deep)]" />
          <div className="mt-4 h-5 w-full max-w-xl animate-pulse rounded bg-[var(--yh-mist)]" />
        </div>
      </div>
      <div className="mx-auto grid max-w-6xl gap-4 px-4 py-8 sm:grid-cols-2 sm:px-6 lg:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <div key={i} className="overflow-hidden rounded-[var(--yh-radius-lg)] bg-white">
            <div className="aspect-[4/5] animate-pulse bg-[var(--yh-mist)]" />
            <div className="space-y-2 p-4">
              <div className="h-5 w-2/3 animate-pulse rounded bg-[var(--yh-mist)]" />
              <div className="h-4 w-full animate-pulse rounded bg-[var(--yh-mist)]" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
