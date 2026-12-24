export default function GalleryLoading() {
  return (
    <div className="bg-[var(--yh-snow)]">
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <div className="h-4 w-36 animate-pulse rounded bg-[var(--yh-mist-deep)]" />
        <div className="mt-4 h-10 w-56 animate-pulse rounded bg-[var(--yh-mist-deep)]" />
        <div className="mt-4 h-5 w-full max-w-xl animate-pulse rounded bg-[var(--yh-mist)]" />
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="overflow-hidden rounded-[var(--yh-radius-lg)] bg-white">
              <div className="aspect-[4/3] animate-pulse bg-[var(--yh-mist)]" />
              <div className="space-y-2 p-4">
                <div className="h-5 w-3/4 animate-pulse rounded bg-[var(--yh-mist)]" />
                <div className="h-4 w-1/2 animate-pulse rounded bg-[var(--yh-mist)]" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
