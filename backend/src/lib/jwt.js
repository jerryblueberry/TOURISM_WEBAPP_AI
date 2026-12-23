import { SignJWT, jwtVerify } from 'jose';
import { env } from '../config/env.js';

function getSecretKey() {
  return new TextEncoder().encode(env.jwtSecret);
}

export async function signAdminToken({ adminId }) {
  return new SignJWT({ adminId, role: 'admin' })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime(env.jwtExpiresIn)
    .sign(getSecretKey());
}

export async function verifyAdminToken(token) {
  const { payload } = await jwtVerify(token, getSecretKey());
  return payload;
}
