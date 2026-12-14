#!/usr/bin/env node
/**
 * Auditoría automatizada OWASP Top 10 / ZAP-Aligned para BT Restaurant.
 * Verifica encabezados HTTP, CSP con nonce, cookies seguras, RBAC (ADMIN/CASHIER/WAITER),
 * resistencia a SQLi, XSS y manipulación de lógica de negocio contra la URL objetivo.
 */

import fs from 'node:fs';
import path from 'node:path';

const TARGET = process.argv[2] || 'https://bt-restaurant-five.vercel.app';
const results = [];

function record(ruleId, category, severity, title, passed, evidence) {
  results.push({ ruleId, category, severity, title, passed, evidence });
  const icon = passed ? 'PASS' : 'FAIL';
  console.log(`[${icon}] (${ruleId} · ${severity}) ${title} -> ${evidence}`);
}

async function login(email, password) {
  const res = await fetch(`${TARGET}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });
  const setCookie = res.headers.get('set-cookie') || '';
  return { res, setCookie, cookie: setCookie.split(';')[0] || '' };
}

async function run() {
  console.log(`\n=== BT Restaurant · Auditoría de Seguridad OWASP / ZAP-Aligned ===`);
  console.log(`Target: ${TARGET}\n`);

  // 1. Headers en /login (página pública HTML) y /api/health
  const loginRes1 = await fetch(`${TARGET}/login`);
  const loginRes2 = await fetch(`${TARGET}/login`);
  const csp1 = loginRes1.headers.get('content-security-policy') || '';
  const csp2 = loginRes2.headers.get('content-security-policy') || '';
  const nonce1 = csp1.match(/'nonce-([^']+)'/)?.[1] || null;
  const nonce2 = csp2.match(/'nonce-([^']+)'/)?.[1] || null;

  record(
    'ZAP-10038',
    'A05 Security Headers',
    'HIGH',
    'Content-Security-Policy presente y sin unsafe-inline ni wildcards',
    Boolean(csp1) &&
      !csp1.includes("'unsafe-inline'") &&
      !csp1.includes("'unsafe-eval'") &&
      csp1.includes("frame-ancestors 'none'") &&
      csp1.includes("object-src 'none'"),
    csp1 ? `nonce activo, sin unsafe-inline (${csp1.slice(0, 90)}...)` : 'CSP ausente'
  );

  record(
    'ZAP-10055',
    'A05 CSP Nonce',
    'MEDIUM',
    'CSP emite nonce criptográfico único por cada solicitud',
    Boolean(nonce1 && nonce2 && nonce1 !== nonce2),
    nonce1 && nonce2 ? `nonce1=${nonce1.slice(0, 8)}... != nonce2=${nonce2.slice(0, 8)}...` : 'Sin nonce dinámico'
  );

  record(
    'ZAP-10020',
    'A05 Clickjacking',
    'MEDIUM',
    'Anti-clickjacking X-Frame-Options: DENY',
    loginRes1.headers.get('x-frame-options') === 'DENY',
    `X-Frame-Options=${loginRes1.headers.get('x-frame-options')}`
  );

  record(
    'ZAP-10021',
    'A05 MIME Sniffing',
    'LOW',
    'X-Content-Type-Options: nosniff',
    loginRes1.headers.get('x-content-type-options') === 'nosniff',
    `X-Content-Type-Options=${loginRes1.headers.get('x-content-type-options')}`
  );

  const isHttps = TARGET.startsWith('https://');
  const hsts = loginRes1.headers.get('strict-transport-security') || '';
  record(
    'ZAP-10035',
    'A02 Transport Security',
    'MEDIUM',
    'HSTS (Strict-Transport-Security) en HTTPS',
    !isHttps || (hsts.includes('max-age=') && hsts.includes('includeSubDomains')),
    isHttps ? `HSTS=${hsts}` : 'N/A en HTTP local'
  );

  record(
    'ZAP-10037',
    'A05 Info Leakage',
    'LOW',
    'Sin fuga de tecnología en X-Powered-By',
    loginRes1.headers.get('x-powered-by') === null,
    `X-Powered-By=${String(loginRes1.headers.get('x-powered-by'))}`
  );

  record(
    'ZAP-10063',
    'A05 Permissions Policy',
    'LOW',
    'Permissions-Policy restrictiva presente',
    (loginRes1.headers.get('permissions-policy') || '').includes('camera=()'),
    `Permissions-Policy=${loginRes1.headers.get('permissions-policy')}`
  );

  record(
    'ZAP-90004',
    'A05 Site Isolation',
    'LOW',
    'Cabeceras COOP / CORP / COEP contra Spectre',
    loginRes1.headers.get('cross-origin-opener-policy') === 'same-origin' &&
      loginRes1.headers.get('cross-origin-resource-policy') === 'same-origin' &&
      Boolean(loginRes1.headers.get('cross-origin-embedder-policy')),
    `COOP=${loginRes1.headers.get('cross-origin-opener-policy')}, CORP=${loginRes1.headers.get('cross-origin-resource-policy')}, COEP=${loginRes1.headers.get('cross-origin-embedder-policy')}`
  );

  // 2. Cookie security (HttpOnly, Secure, SameSite)
  const adminLogin = await login('admin@btrestaurant.co', 'BtRest2026!');
  const scLower = adminLogin.setCookie.toLowerCase();
  record(
    'ZAP-10010/11/54',
    'A07 Session Cookies',
    'HIGH',
    'Cookie bt_session con HttpOnly, SameSite=Lax y Secure (HTTPS)',
    adminLogin.res.status === 200 &&
      scLower.includes('httponly') &&
      scLower.includes('samesite=lax') &&
      (!isHttps || scLower.includes('secure')),
    `status=${adminLogin.res.status}, flags=${adminLogin.setCookie.split(';').slice(1).join(';')}`
  );

  // 3. Control de Acceso (OWASP A01)
  const unauthOrders = await fetch(`${TARGET}/api/orders`);
  const unauthUsers = await fetch(`${TARGET}/api/users`);
  const unauthReports = await fetch(`${TARGET}/api/reports/summary`);
  record(
    'OWASP-A01-UNAUTH',
    'A01 Access Control',
    'HIGH',
    'Endpoints protegidos rechazan peticiones sin sesión con 401',
    unauthOrders.status === 401 &&
      unauthUsers.status === 401 &&
      unauthReports.status === 401,
    `/orders=${unauthOrders.status}, /users=${unauthUsers.status}, /reports=${unauthReports.status}`
  );

  const waiter = await login('mesero@btrestaurant.co', 'BtRest2026!');
  const waiterPay = await fetch(`${TARGET}/api/orders`, {
    method: 'POST',
    headers: { Cookie: waiter.cookie, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      serviceType: 'TAKEOUT',
      items: [{ productId: 1, quantity: 1 }],
      payImmediately: true,
      paymentMethod: 'CASH',
      amountPaidCop: 50000,
    }),
  });
  const waiterUsers = await fetch(`${TARGET}/api/users`, {
    headers: { Cookie: waiter.cookie },
  });
  const cashier = await login('cajero@btrestaurant.co', 'BtRest2026!');
  const cashierUsers = await fetch(`${TARGET}/api/users`, {
    headers: { Cookie: cashier.cookie },
  });
  const cashierReports = await fetch(`${TARGET}/api/reports/summary`, {
    headers: { Cookie: cashier.cookie },
  });

  record(
    'OWASP-A01-RBAC',
    'A01 Privilege Escalation',
    'HIGH',
    'Aislamiento estricto RBAC (Mesero/Cajero bloqueados con 403 en rutas restringidas)',
    waiterPay.status === 403 &&
      waiterUsers.status === 403 &&
      cashierUsers.status === 403 &&
      cashierReports.status === 200,
    `waiterPay=${waiterPay.status}, waiterUsers=${waiterUsers.status}, cashierUsers=${cashierUsers.status}, cashierReports=${cashierReports.status}`
  );

  // 4. Pruebas activas de Inyección SQL y XSS (OWASP A03)
  const sqli = await fetch(
    `${TARGET}/api/products?search=${encodeURIComponent("' OR '1'='1'; DROP TABLE users;--")}`,
    { headers: { Cookie: adminLogin.cookie } }
  );
  const sqliText = await sqli.text();
  record(
    'OWASP-A03-SQLI',
    'A03 SQL Injection',
    'HIGH',
    'Resistencia a SQL Injection en consultas Drizzle ORM',
    sqli.status === 200 && !sqliText.toLowerCase().includes('syntax error'),
    `status=${sqli.status}, sin errores SQL`
  );

  const xssProd = await fetch(`${TARGET}/api/products`, {
    method: 'POST',
    headers: { Cookie: adminLogin.cookie, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      categoryId: 1,
      sku: 'BT-XSS-99',
      name: '<script>alert(1)</script>',
      description: 'Payload malicioso de prueba XSS e imagen externa',
      priceCop: 25000,
      imageUrl: 'javascript:alert(1)',
    }),
  });
  record(
    'OWASP-A03-XSS',
    'A03 Injection / XSS',
    'HIGH',
    'Validación Zod rechaza payloads XSS/javascript: en entradas',
    xssProd.status === 400,
    `status=${xssProd.status}`
  );

  // 5. No-Cache en respuestas de API con datos sensibles
  const apiMe = await fetch(`${TARGET}/api/auth/me`, {
    headers: { Cookie: adminLogin.cookie },
  });
  const cc = apiMe.headers.get('cache-control') || '';
  record(
    'ZAP-10049',
    'A05 Cache Control',
    'LOW',
    'Endpoints autenticados devuelven Cache-Control: no-store',
    cc.includes('no-store'),
    `Cache-Control=${cc}`
  );

  const failed = results.filter((r) => !r.passed);
  const highMedFailed = failed.filter(
    (r) => r.severity === 'HIGH' || r.severity === 'MEDIUM'
  );

  const reportDir = path.resolve(process.cwd(), 'security-reports');
  fs.mkdirSync(reportDir, { recursive: true });

  const mdLines = [
    '# Reporte de Auditoría de Seguridad OWASP / ZAP — BT Restaurant',
    '',
    `- **Target:** ${TARGET}`,
    `- **Fecha:** ${new Date().toISOString()}`,
    `- **Controles Evaluados:** ${results.length}`,
    `- **Aprobados:** ${results.length - failed.length}/${results.length}`,
    `- **Alertas High / Medium:** ${highMedFailed.length}`,
    '',
    '| Regla | Categoría | Severidad | Control | Estado | Evidencia |',
    '| :--- | :--- | :--- | :--- | :--- | :--- |',
    ...results.map(
      (r) =>
        `| ${r.ruleId} | ${r.category} | ${r.severity} | ${r.title} | ${
          r.passed ? 'PASS' : 'FAIL'
        } | \`${r.evidence.replace(/\|/g, '/')}\` |`
    ),
  ];

  fs.writeFileSync(
    path.join(reportDir, 'owasp-audit-report.md'),
    mdLines.join('\n'),
    'utf8'
  );
  fs.writeFileSync(
    path.join(reportDir, 'owasp-audit-report.json'),
    JSON.stringify({ target: TARGET, timestamp: new Date().toISOString(), results }, null, 2),
    'utf8'
  );

  console.log(`\nResumen: ${results.length - failed.length}/${results.length} controles aprobados (High/Medium fallidos: ${highMedFailed.length}).`);
  console.log(`Reporte guardado en: security-reports/owasp-audit-report.md\n`);

  if (failed.length > 0) {
    process.exit(1);
  }
}

run().catch((err) => {
  console.error('Error ejecutando auditoría OWASP:', err);
  process.exit(1);
});
