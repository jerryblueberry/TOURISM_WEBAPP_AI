import { AppError } from '../../lib/errors.js';

export const PASSWORD_MIN = 12;
export const PASSWORD_MAX = 128;

/** New admin passwords. Login still accepts an older password until it is changed. */
export function assertNewPassword(password, { email } = {}) {
  const value = String(password || '');
  if (value.length < PASSWORD_MIN || value.length > PASSWORD_MAX) {
    throw new AppError(`Use a password with ${PASSWORD_MIN} to ${PASSWORD_MAX} characters.`, 400);
  }
  if (!/[A-Za-z]/.test(value) || !/[^A-Za-z]/.test(value)) {
    throw new AppError('Use a password with letters and at least one number or symbol.', 400);
  }
  const local = String(email || '').split('@')[0].toLowerCase();
  if (local && value.toLowerCase().includes(local)) {
    throw new AppError('Do not use the email name in the password.', 400);
  }
  return value;
}
