/** "5 regions · 11 treks · 3 tours", leaving out anything that is zero. */
export function tripFacts({ regions = 0, treks = 0, tours = 0 }, t) {
  return [
    [regions, 'region', 'regions'],
    [treks, 'trek', 'treks'],
    [tours, 'tour', 'tours'],
  ]
    .filter(([count]) => count > 0)
    .map(([count, one, many]) => `${count} ${t(`navbar.${count === 1 ? one : many}`)}`)
    .join(' · ');
}
