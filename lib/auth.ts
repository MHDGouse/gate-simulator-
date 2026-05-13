import { SignJWT, jwtVerify } from 'jose';

// Define the shape of our JWT payload
export interface JwtPayload {
  id: string;
  email: string;
  role: string;
}

// Ensure JWT_SECRET is set, default to a robust fallback for development only
const secretKey = process.env.JWT_SECRET || 'my-super-secret-key-that-is-at-least-32-bytes-long';
const key = new TextEncoder().encode(secretKey);

export async function signJwt(payload: JwtPayload): Promise<string> {
  return await new SignJWT({ ...payload })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime('7d') // 7 days expiration
    .sign(key);
}

export async function verifyJwt(token: string): Promise<JwtPayload | null> {
  try {
    const { payload } = await jwtVerify(token, key, {
      algorithms: ['HS256'],
    });
    return payload as unknown as JwtPayload;
  } catch (error) {
    return null;
  }
}
