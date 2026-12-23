/** Make Prisma BigInt / Decimal safe for Express res.json / JSON.stringify. */
export function installBigIntJson() {
  if (!Object.prototype.hasOwnProperty.call(BigInt.prototype, 'toJSON')) {
    // eslint-disable-next-line no-extend-native
    BigInt.prototype.toJSON = function toJSON() {
      const n = Number(this);
      return Number.isSafeInteger(n) ? n : this.toString();
    };
  }
}

export function jsonSafe(value) {
  return JSON.parse(
    JSON.stringify(value, (_key, v) =>
      typeof v === 'bigint' ? (Number.isSafeInteger(Number(v)) ? Number(v) : v.toString()) : v
    )
  );
}

/** Public company payload without secrets / unsafe types. */
export function publicCompany(company) {
  if (!company) return null;
  return {
    id: company.id,
    name: company.name,
    branding: company.branding,
    features: company.features,
    defaultLang: company.defaultLang,
    defaultCurrency: company.defaultCurrency,
    storageUsedBytes:
      company.storageUsedBytes == null ? undefined : Number(company.storageUsedBytes),
    storageQuotaBytes:
      company.storageQuotaBytes == null ? undefined : Number(company.storageQuotaBytes),
  };
}
