function seasonLabel(value) {
  if (Array.isArray(value)) return value.join(', ');
  if (value && typeof value === 'object') {
    return Object.entries(value)
      .filter(([, v]) => v)
      .map(([k]) => k)
      .join(', ');
  }
  return value || null;
}

const MONTH_NAMES = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];

export default function TrekQuickFacts({ trek }) {
  const pricing = trek?.pricing || {};
  const content = trek?.content || {};
  const industry = trek?.industry || {};
  const months =
    Array.isArray(trek?.bestMonths) && trek.bestMonths.length
      ? trek.bestMonths.map((m) => MONTH_NAMES[m - 1]).filter(Boolean).join(', ')
      : seasonLabel(industry.bestSeason || content.bestSeason);
  const facts = [
    { label: 'Duration', value: trek?.durationDays || content.duration || pricing.duration || trek?.duration || '—' },
    { label: 'Max altitude', value: trek?.maxAltitudeM ? `${trek.maxAltitudeM} m` : content.maxAltitude || industry.maxAltitude || '—' },
    { label: 'Daily gain', value: trek?.altitudeGainM ? `${trek.altitudeGainM} m` : industry.dailyAltitudeGain ? `${industry.dailyAltitudeGain} m` : null },
    { label: 'Difficulty', value: trek?.difficulty || content.difficulty || '—' },
    { label: 'Best months', value: months || '—' },
    { label: 'Permits', value: industry.permits || industry.permitFees || null },
    { label: 'Acclimatization', value: industry.acclimatization || null },
    {
      label: 'Price from',
      value: trek?.priceFrom
        ? `${trek.currency || 'USD'} ${trek.priceFrom}`
        : pricing.priceFrom
          ? `${pricing.currency || 'USD'} ${pricing.priceFrom}`
          : trek?.pricePrivate || pricing.privatePrice
            ? `Private ${trek?.currency || pricing.currency || 'USD'} ${trek?.pricePrivate || pricing.privatePrice}`
            : '—',
    },
    { label: 'Group size', value: trek?.groupSizeMax || content.groupSize?.max || content.groupSize || industry.groupSize || '—' },
  ].filter((f) => f.value != null);

  return (
    <section aria-label="Quick facts" className="theme-surface mx-auto max-w-7xl px-4 py-6">
      <h2 className="theme-heading mb-3 text-lg font-semibold">At a glance</h2>
      <dl className="grid grid-cols-2 gap-3 rounded-2xl border border-[var(--tenant-mist)] bg-white/80 p-4 md:grid-cols-3">
        {facts.map((f) => (
          <div key={f.label}>
            <dt className="text-xs uppercase tracking-wide text-slate-500">{f.label}</dt>
            <dd className="text-sm font-semibold text-slate-900">{String(f.value)}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
