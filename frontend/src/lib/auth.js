import { cache } from 'react';
import { cookies } from 'next/headers';
import { apiGet } from './apiClient';
import { generateToken as generateJWTToken, verifyToken as verifyJWTToken } from './jwt';

export async function generateToken(adminId) {
  return generateJWTToken(adminId);
}

export async function verifyToken(token) {
  return verifyJWTToken(token);
}

export async function setAuthCookie(token) {
  const cookieStore = await cookies();
  cookieStore.set('admin_token', token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 60 * 60 * 24 * 7,
    path: '/',
  });
}

export async function getAuthToken() {
  const cookieStore = await cookies();
  return cookieStore.get('admin_token')?.value;
}

export async function removeAuthCookie() {
  const cookieStore = await cookies();
  cookieStore.delete('admin_token');
}

/** Signed-in admin, or null. Looked up once per page render, however many components ask. */
export const getCurrentAdmin = cache(async () => {
  try {
    const token = await getAuthToken();
    if (!token) return null;

    const data = await apiGet('/auth/me', undefined, {
      headers: { Cookie: `admin_token=${token}`, Authorization: `Bearer ${token}` },
    });
    return data.admin || null;
  } catch (error) {
    console.error('Error getting current admin:', error.message);
    return null;
  }
});

export async function isAuthenticated() {
  const admin = await getCurrentAdmin();
  return admin !== null;
}
