import { SignJWT, jwtVerify } from 'jose';
import { cookies } from 'next/headers';
import type { UserRole } from '@/infrastructure/db/schema';

export const SESSION_COOKIE_NAME = 'bt_session';
const SESSION_DURATION_SECONDS = 60 * 60 * 10; // Turno de 10 horas

export interface SessionPayload {
  userId: number;
  email: string;
  name: string;
  role: UserRole;
}

function getSecretKey(): Uint8Array {
  const secret =
    process.env.AUTH_SECRET ||
    (process.env.NODE_ENV === 'test'
      ? 'bt-restaurant-test-secret-minimum-32-chars-key'
      : undefined);

  if (!secret || secret.length < 32) {
    throw new Error(
      'AUTH_SECRET debe estar definida con al menos 32 caracteres.'
    );
  }
  return new TextEncoder().encode(secret);
}

export async function createSessionToken(payload: SessionPayload): Promise<string> {
  return new SignJWT({
    email: payload.email,
    name: payload.name,
    role: payload.role,
  })
    .setProtectedHeader({ alg: 'HS256', typ: 'JWT' })
    .setSubject(String(payload.userId))
    .setIssuedAt()
    .setIssuer('bt-restaurant')
    .setAudience('bt-restaurant-pos')
    .setExpirationTime(`${SESSION_DURATION_SECONDS}s`)
    .sign(getSecretKey());
}

export async function verifySessionToken(
  token: string
): Promise<SessionPayload | null> {
  try {
    const { payload } = await jwtVerify(token, getSecretKey(), {
      issuer: 'bt-restaurant',
      audience: 'bt-restaurant-pos',
      algorithms: ['HS256'],
    });

    const userId = Number(payload.sub);
    const email = payload.email;
    const name = payload.name;
    const role = payload.role;

    if (
      !Number.isInteger(userId) ||
      userId <= 0 ||
      typeof email !== 'string' ||
      typeof name !== 'string' ||
      (role !== 'ADMIN' && role !== 'CASHIER' && role !== 'WAITER')
    ) {
      return null;
    }

    return { userId, email, name, role };
  } catch {
    return null;
  }
}

export async function getServerSession(): Promise<SessionPayload | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return null;
  return verifySessionToken(token);
}

export function getSessionCookieOptions() {
  const isProd = process.env.NODE_ENV === 'production';
  return {
    name: SESSION_COOKIE_NAME,
    httpOnly: true,
    sameSite: 'lax' as const,
    secure: isProd,
    path: '/',
    maxAge: SESSION_DURATION_SECONDS,
  };
}
