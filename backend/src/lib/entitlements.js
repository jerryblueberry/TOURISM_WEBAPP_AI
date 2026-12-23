import { prisma } from './prisma.js';
import { AppError } from './errors.js';

/** Soft storage quota check against CompanySettings (no SaaS plan limits). */
export async function assertStorageQuota(additionalBytes = 0) {
  const company = await prisma.companySettings.findUnique({ where: { id: 'company' } });
  if (!company) return;
  const used = BigInt(company.storageUsedBytes || 0);
  const quota = BigInt(company.storageQuotaBytes || 0);
  if (quota > 0n && used + BigInt(additionalBytes) > quota) {
    throw new AppError('Storage quota exceeded', 403);
  }
}

export async function bumpStorageUsed(deltaBytes) {
  await prisma.companySettings.update({
    where: { id: 'company' },
    data: { storageUsedBytes: { increment: BigInt(deltaBytes) } },
  });
}
