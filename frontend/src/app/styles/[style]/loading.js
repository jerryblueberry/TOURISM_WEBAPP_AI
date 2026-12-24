export default function StyleLoading() {
  return (
    <div className="bg-[var(--yh-snow)]" aria-hidden="true">
      <div className="min-h-[68vh] animate-pulse bg-[var(--yh-slate)] sm:min-h-[74vh]" />
      <div className="border-b border-[var(--yh-line)] bg-white">
        <div className="mx-auto grid max-w-7xl grid-cols-3 divide-x divide-[var(--yh-line)]">
          {[1, 2, 3].map((item) => (
            <div key={item} className="px-4 py-5 sm:px-6">
              <div className="h-6 w-10 rounded bg-[var(--yh-mist)]" />
              <div className="mt-2 h-3 w-16 rounded bg-[var(--yh-mist)]" />
            </div>
          ))}
        </div>
      </div>
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="mb-8 h-8 w-40 rounded bg-[var(--yh-mist)]" />
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((item) => (
            <div key={item} className="overflow-hidden rounded-xl border border-[var(--yh-line)] bg-white">
              <div className="aspect-[16/10] bg-[var(--yh-mist)]" />
              <div className="space-y-3 p-5">
                <div className="h-4 w-2/3 rounded bg-[var(--yh-mist)]" />
                <div className="h-3 w-full rounded bg-[var(--yh-mist)]" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
