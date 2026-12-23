import { SignJWT, jwtVerify } from "jose";

const JWT_SECRET = process.env.JWT_SECRET || "dev-shared-jwt-secret-change-in-production";
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || "7d";

// Convert secret to Uint8Array for jose
function getSecretKey() {
  return new TextEncoder().encode(JWT_SECRET);
}

/**
 * Generate JWT token for admin (Edge Runtime compatible)
 */
export async function generateToken(adminId) {
  const secretKey = getSecretKey();
  const expiresIn = JWT_EXPIRES_IN;
  
  const token = await new SignJWT({ adminId })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(expiresIn)
    .sign(secretKey);

  return token;
}

/**
 * Verify JWT token (Edge Runtime compatible)
 */
export async function verifyToken(token) {
  try {
    const secretKey = getSecretKey();
    const { payload } = await jwtVerify(token, secretKey);
    return payload;
  } catch (error) {
    return null;
  }
}
