export default function ContactLoading() {
  return (
    <div className="bg-[var(--yh-snow)]">
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <div className="h-4 w-28 animate-pulse rounded bg-[var(--yh-mist-deep)]" />
        <div className="mt-4 h-10 w-56 animate-pulse rounded bg-[var(--yh-mist-deep)]" />
        <div className="mt-4 h-5 w-full max-w-xl animate-pulse rounded bg-[var(--yh-mist)]" />
        <div className="mt-10 grid gap-6 lg:grid-cols-2">
          <div className="h-80 animate-pulse rounded-[var(--yh-radius-lg)] bg-white" />
          <div className="h-80 animate-pulse rounded-[var(--yh-radius-lg)] bg-white" />
        </div>
      </div>
    </div>
  );
}
