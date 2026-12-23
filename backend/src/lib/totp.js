import { createHmac, randomBytes } from 'crypto';

const BASE32 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';

function base32Encode(buf) {
  let bits = 0;
  let value = 0;
  let output = '';
  for (const byte of buf) {
    value = (value << 8) | byte;
    bits += 8;
    while (bits >= 5) {
      output += BASE32[(value >>> (bits - 5)) & 31];
      bits -= 5;
    }
  }
  if (bits > 0) output += BASE32[(value << (5 - bits)) & 31];
  return output;
}

function base32Decode(str) {
  const cleaned = String(str).replace(/=+$/, '').toUpperCase();
  let bits = 0;
  let value = 0;
  const out = [];
  for (const ch of cleaned) {
    const idx = BASE32.indexOf(ch);
    if (idx === -1) continue;
    value = (value << 5) | idx;
    bits += 5;
    if (bits >= 8) {
      out.push((value >>> (bits - 8)) & 255);
      bits -= 8;
    }
  }
  return Buffer.from(out);
}

function hotp(secret, counter) {
  const key = base32Decode(secret);
  const buf = Buffer.alloc(8);
  for (let i = 7; i >= 0; i -= 1) {
    buf[i] = counter & 0xff;
    counter = Math.floor(counter / 256);
  }
  const hmac = createHmac('sha1', key).update(buf).digest();
  const offset = hmac[hmac.length - 1] & 0x0f;
  const code = (hmac.readUInt32BE(offset) & 0x7fffffff) % 1_000_000;
  return String(code).padStart(6, '0');
}

export function generateTotpSecret() {
  return base32Encode(randomBytes(20));
}

export function otpauthUrl({ label, issuer, secret }) {
  const enc = (s) => encodeURIComponent(s);
  return `otpauth://totp/${enc(issuer)}:${enc(label)}?secret=${secret}&issuer=${enc(issuer)}&algorithm=SHA1&digits=6&period=30`;
}

export function verifyTotp(secret, token, window = 1) {
  if (!secret || !token) return false;
  const now = Math.floor(Date.now() / 1000 / 30);
  const submitted = String(token).replace(/\s/g, '');
  for (let w = -window; w <= window; w += 1) {
    if (hotp(secret, now + w) === submitted.padStart(6, '0')) return true;
  }
  return false;
}

/** Minimal SVG QR (no qrcode dep) — use otpauth URL in authenticator apps manually if needed. */
export function qrDataUrlPlaceholder(otpauth) {
  const text = encodeURIComponent(otpauth.slice(0, 120));
  return `https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${text}`;
}