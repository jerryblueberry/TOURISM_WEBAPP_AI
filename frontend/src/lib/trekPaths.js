/** Public URL of a trek: /<country>/<region>/<trek>. Returns null until the trek has a country and region. */
export function trekPublicPath(trek) {
  if (!trek?.slug) return null;
  const country = typeof trek.country === 'object' ? trek.country?.slug : trek.country;
  const region = typeof trek.region === 'object' ? trek.region?.slug : trek.region;
  return country && region ? `/${country}/${region}/${trek.slug}` : null;
}
