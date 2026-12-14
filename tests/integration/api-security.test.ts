import { describe, expect, it } from 'vitest';

const BASE_URL = process.env.TEST_BASE_URL || 'http://127.0.0.1:3000';
const RUN_INTEGRATION = process.env.RUN_INTEGRATION_TESTS === 'true';

async function loginAs(email: string, password: string) {
  const res = await fetch(`${BASE_URL}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });
  const setCookie = res.headers.get('set-cookie') ?? '';
  const cookiePair = setCookie.split(';')[0] ?? '';
  return { res, cookie: cookiePair, setCookie };
}

describe.skipIf(!RUN_INTEGRATION)(
  'Integration: API Security, Headers, Auth & RBAC (Neon Postgres)',
  () => {
    it('GET /api/health responde 200 conectado a Neon y expone headers OWASP', async () => {
      const res = await fetch(`${BASE_URL}/api/health`);
      expect(res.status).toBe(200);
      const data = await res.json();
      expect(data.status).toBe('ok');
      expect(data.database).toBe('connected');
      expect(data.currency).toBe('COP');

      expect(res.headers.get('x-powered-by')).toBeNull();
      expect(res.headers.get('x-frame-options')).toBe('DENY');
      expect(res.headers.get('x-content-type-options')).toBe('nosniff');
      expect(res.headers.get('referrer-policy')).toBe(
        'strict-origin-when-cross-origin'
      );
      expect(res.headers.get('permissions-policy')).toContain('camera=()');
      expect(res.headers.get('content-security-policy')).toContain(
        "frame-ancestors 'none'"
      );
      expect(res.headers.get('content-security-policy')).not.toContain(
        "'unsafe-inline'"
      );
    });

    it('bloquea con 401 todos los endpoints protegidos sin sesión', async () => {
      const endpoints = [
        '/api/auth/me',
        '/api/products',
        '/api/tables',
        '/api/orders',
        '/api/reports/summary',
        '/api/users',
      ];
      for (const ep of endpoints) {
        const res = await fetch(`${BASE_URL}${ep}`);
        expect(res.status, `Esperado 401 en ${ep}`).toBe(401);
      }
    });

    it('emite cookie HttpOnly + SameSite=Lax y valida credenciales contra Neon', async () => {
      const bad = await loginAs('admin@btrestaurant.co', 'WrongPass999!');
      expect(bad.res.status).toBe(401);

      const good = await loginAs('admin@btrestaurant.co', 'BtRest2026!');
      expect(good.res.status).toBe(200);
      expect(good.setCookie.toLowerCase()).toContain('httponly');
      expect(good.setCookie.toLowerCase()).toContain('samesite=lax');
    });

    it('aplica RBAC estricto: Mesero recibe 403 en cobro, reportes, menú y usuarios', async () => {
      const waiter = await loginAs('mesero@btrestaurant.co', 'BtRest2026!');
      expect(waiter.res.status).toBe(200);

      const reportsRes = await fetch(`${BASE_URL}/api/reports/summary`, {
        headers: { Cookie: waiter.cookie },
      });
      expect(reportsRes.status).toBe(403);

      const usersRes = await fetch(`${BASE_URL}/api/users`, {
        headers: { Cookie: waiter.cookie },
      });
      expect(usersRes.status).toBe(403);

      const createProdRes = await fetch(`${BASE_URL}/api/products`, {
        method: 'POST',
        headers: {
          Cookie: waiter.cookie,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          categoryId: 1,
          sku: 'BT-HACK-01',
          name: 'No autorizado',
          description: 'Intento no autorizado por mesero',
          priceCop: 10000,
          imageUrl: '/images/menu/bandeja-bt.jpg',
        }),
      });
      expect(createProdRes.status).toBe(403);

      // Mesero intenta crear orden y cobrarla inmediatamente -> 403
      const payAttempt = await fetch(`${BASE_URL}/api/orders`, {
        method: 'POST',
        headers: {
          Cookie: waiter.cookie,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          serviceType: 'TAKEOUT',
          items: [{ productId: 1, quantity: 1 }],
          payImmediately: true,
          paymentMethod: 'CASH',
          amountPaidCop: 50000,
        }),
      });
      expect(payAttempt.status).toBe(403);
    });

    it('aplica RBAC estricto: Cajero accede a reportes (200) pero NO a usuarios (403)', async () => {
      const cashier = await loginAs('cajero@btrestaurant.co', 'BtRest2026!');
      expect(cashier.res.status).toBe(200);

      const reportsRes = await fetch(`${BASE_URL}/api/reports/summary`, {
        headers: { Cookie: cashier.cookie },
      });
      expect(reportsRes.status).toBe(200);

      const usersRes = await fetch(`${BASE_URL}/api/users`, {
        headers: { Cookie: cashier.cookie },
      });
      expect(usersRes.status).toBe(403);
    });

    it('resiste intentos de SQL Injection en búsqueda de productos', async () => {
      const admin = await loginAs('admin@btrestaurant.co', 'BtRest2026!');
      const sqliRes = await fetch(
        `${BASE_URL}/api/products?search=${encodeURIComponent("' OR 1=1; DROP TABLE users;--")}`,
        { headers: { Cookie: admin.cookie } }
      );
      expect(sqliRes.status).toBe(200);
      const body = await sqliRes.json();
      expect(Array.isArray(body.products)).toBe(true);
    });
  }
);
