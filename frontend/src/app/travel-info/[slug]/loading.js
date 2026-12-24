export default function TravelInfoGuideLoading() {
  return (
    <div className="bg-[var(--yh-snow)]">
      <div className="h-56 animate-pulse bg-[var(--yh-slate)] sm:h-72" />
      <div className="mx-auto grid max-w-6xl gap-6 px-4 py-10 sm:px-6 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          <div className="h-40 animate-pulse rounded-[var(--yh-radius-lg)] bg-white" />
          <div className="h-40 animate-pulse rounded-[var(--yh-radius-lg)] bg-white" />
        </div>
        <div className="h-48 animate-pulse rounded-[var(--yh-radius-lg)] bg-white" />
      </div>
    </div>
  );
}
