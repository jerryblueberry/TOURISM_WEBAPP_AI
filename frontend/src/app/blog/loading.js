export default function BlogLoading() {
  return (
    <div className="bg-[var(--yh-snow)]">
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <div className="h-4 w-28 animate-pulse rounded bg-[var(--yh-mist-deep)]" />
        <div className="mt-4 h-10 w-64 animate-pulse rounded bg-[var(--yh-mist-deep)]" />
        <div className="mt-4 h-5 w-full max-w-xl animate-pulse rounded bg-[var(--yh-mist)]" />
        <div className="mt-8 h-64 animate-pulse rounded-[var(--yh-radius-lg)] bg-white" />
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <div key={i} className="overflow-hidden rounded-[var(--yh-radius-lg)] bg-white">
              <div className="aspect-[16/9] animate-pulse bg-[var(--yh-mist)]" />
              <div className="space-y-2 p-4">
                <div className="h-4 w-1/3 animate-pulse rounded bg-[var(--yh-mist)]" />
                <div className="h-5 w-4/5 animate-pulse rounded bg-[var(--yh-mist)]" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
