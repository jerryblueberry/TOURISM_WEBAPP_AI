import { describe, expect, it } from 'vitest';
import { allowedResetEmail, hashSecret, makeCode, secretsMatch } from './passwordReset.service.js';
import { assertNewPassword } from './passwordPolicy.js';

describe('admin password rules', () => {
  it('accepts a long password with letters and a symbol', () => {
    expect(assertNewPassword('Trail-Guide-48', { email: 'admin@example.com' })).toBe('Trail-Guide-48');
  });

  it('rejects a short password', () => {
    expect(() => assertNewPassword('Short1!')).toThrow(/12/);
  });

  it('rejects a password that contains the email name', () => {
    expect(() => assertNewPassword('admin-password-9', { email: 'admin@example.com' })).toThrow(/email name/);
  });
});

describe('reset codes', () => {
  it('makes a 6-digit code and stores only a hash', () => {
    const code = makeCode();
    expect(code).toMatch(/^\d{6}$/);
    expect(hashSecret(code)).not.toContain(code);
    expect(secretsMatch(code, hashSecret(code))).toBe(true);
    expect(secretsMatch('000000', hashSecret(code))).toBe(false);
  });

  it('sends a reset only to the locked admin email', () => {
    const previous = process.env.SEED_ADMIN_EMAIL;
    process.env.SEED_ADMIN_EMAIL = 'Admin@Example.com';
    expect(allowedResetEmail('admin@example.com')).toBe('admin@example.com');
    expect(allowedResetEmail('other@example.com')).toBe('');
    process.env.SEED_ADMIN_EMAIL = previous;
  });
});
