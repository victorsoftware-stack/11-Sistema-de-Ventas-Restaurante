import { describe, expect, it } from 'vitest';
import {
  createSessionToken,
  getSessionCookieOptions,
  verifySessionToken,
} from '@/infrastructure/auth/session';
import {
  checkLoginRateLimit,
  resetLoginRateLimit,
} from '@/infrastructure/auth/rate-limit';

describe('JWT Session & Cookie Security', () => {
  it('firma y verifica sesiones válidas con rol y usuario exactos', async () => {
    const token = await createSessionToken({
      userId: 7,
      email: 'cajero@btrestaurant.co',
      name: 'Camila Rojas',
      role: 'CASHIER',
    });

    const verified = await verifySessionToken(token);
    expect(verified).toEqual({
      userId: 7,
      email: 'cajero@btrestaurant.co',
      name: 'Camila Rojas',
      role: 'CASHIER',
    });
  });

  it('rechaza tokens alterados o malformados', async () => {
    const token = await createSessionToken({
      userId: 1,
      email: 'admin@btrestaurant.co',
      name: 'Víctor',
      role: 'ADMIN',
    });

    const tampered = `${token.slice(0, -4)}AAAA`;
    expect(await verifySessionToken(tampered)).toBeNull();
    expect(await verifySessionToken('invalid.jwt.token')).toBeNull();
  });

  it('configura cookie de sesión con HttpOnly y SameSite=Lax', () => {
    const opts = getSessionCookieOptions();
    expect(opts.httpOnly).toBe(true);
    expect(opts.sameSite).toBe('lax');
    expect(opts.path).toBe('/');
    expect(opts.maxAge).toBeGreaterThan(3600);
  });
});

describe('Login Brute-Force Rate Limiter', () => {
  it('bloquea tras exceder intentos permitidos y se reinicia al limpiar', () => {
    const key = 'test-ip:bruteforce@btrestaurant.co';
    resetLoginRateLimit(key);

    for (let i = 0; i < 15; i += 1) {
      expect(checkLoginRateLimit(key).allowed).toBe(true);
    }

    const blocked = checkLoginRateLimit(key);
    expect(blocked.allowed).toBe(false);
    expect(blocked.retryAfterSec).toBeGreaterThan(0);

    resetLoginRateLimit(key);
    expect(checkLoginRateLimit(key).allowed).toBe(true);
  });
});
