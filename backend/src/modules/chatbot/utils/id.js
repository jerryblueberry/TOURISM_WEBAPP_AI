import { createHash, randomBytes } from 'node:crypto';

export function createId() {
  return `ck_${randomBytes(12).toString('hex')}`;
}

export function hashText(text) {
  return createHash('sha256').update(String(text)).digest('hex');
}
