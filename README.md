# BT Restaurant — Sistema POS & Gestión de Ventas (Colombia · COP)

Aplicación web moderna y 100% responsive (**celular, tablet y computador**) para la gestión integral de ventas de **BT Restaurant**, con fotografías gastronómicas reales, precios realistas en **pesos colombianos (COP)**, autenticación segura por roles (**Administrador, Cajero y Mesero**), base de datos **Neon Serverless PostgreSQL**, despliegue en **Vercel**, suite completa de pruebas automatizadas (**Vitest + Playwright**) y auditoría de seguridad **OWASP ZAP**.

- **Producción (Vercel):** https://bt-restaurant-five.vercel.app
- **Repositorio (GitHub):** https://github.com/victorsoftware-stack/11-Sistema-de-Ventas-Restaurante

---

## Arquitectura de Software

Arquitectura **Modular en Capas (Clean Layered Monolith)** sobre **Next.js 16 (App Router) + TypeScript**:

- `src/domain/` — Reglas financieras puras en COP (Impoconsumo 8%, propina voluntaria Ley 1935, descuentos, cambio en efectivo), matriz de permisos **RBAC**, máquina de estados de pedidos y esquemas de validación **Zod**.
- `src/infrastructure/db/` — Conexión serverless **lazy** a **Neon Postgres** (`@neondatabase/serverless`) + **Drizzle ORM** con llaves primarias `BIGINT IDENTITY`, índices en todas las llaves foráneas y migraciones versionadas en `drizzle/`.
- `src/infrastructure/auth/` — Autenticación con `bcryptjs`, JWT HS256 (`jose`) en cookies `HttpOnly`, `SameSite=Lax`, `Secure` (producción), rate limiting contra fuerza bruta y registro en `audit_logs`.
- `src/proxy.ts` — Proxy de Next.js 16 encargado de emitir encabezados de seguridad OWASP y **CSP estricto con nonce por solicitud** (sin `'unsafe-inline'` en producción) además de protección de rutas por rol.
- `src/app/api/` — Endpoints REST validados con Zod, RBAC estricto en servidor y cálculo autoritativo de precios desde Neon Postgres (previene manipulación de precios desde el cliente).
- `src/components/` & `src/app/` — Interfaz moderna *"Bistro Contemporáneo"* adaptada a celular (barra inferior + drawer de comanda), tablet y escritorio (estación POS completa).

---

## Roles y Credenciales de Demostración

| Rol | Correo | Contraseña | Permisos |
| :--- | :--- | :--- | :--- |
| **Administrador** (`ADMIN`) | `admin@btrestaurant.co` | `BtRest2026!` | Control total: POS, cobros, mesas, cocina, gestión de menú, reportes COP, usuarios y bitácora de auditoría |
| **Cajero** (`CASHIER`) | `cajero@btrestaurant.co` | `BtRest2026!` | POS, cobros (Efectivo, Tarjeta, Nequi/Daviplata, Transferencia), cierre de mesas, tickets y reportes |
| **Mesero** (`WAITER`) | `mesero@btrestaurant.co` | `BtRest2026!` | Toma de comandas en mesa, envío a cocina (KDS) y gestión de ocupación de mesas |

---

## Puesta en Marcha Local

```bash
# 1. Instalar dependencias
npm install

# 2. Descargar variables de entorno desde Vercel + Neon
vercel link
vercel env pull .env.local --yes

# 3. Aplicar esquema en Neon Postgres y poblar catálogo inicial
npm run db:push
npm run db:seed

# 4. Iniciar en desarrollo
npm run dev
```

---

## Testing de Pruebas y Calidad

```bash
# Pruebas unitarias y cobertura (Vitest)
npm run test:coverage

# Pruebas de integración API + RBAC + Seguridad contra servidor local
$env:RUN_INTEGRATION_TESTS="true"; npm run test:integration

# Pruebas E2E multi-dispositivo (Desktop 1440x900, Tablet 768x1024, Mobile 390x844)
npm run test:e2e

# Validación de tipos y linter
npm run typecheck
npm run lint
```

---

## Seguridad y Auditoría con OWASP ZAP

### Controles implementados (OWASP Top 10)
- **A01 Broken Access Control:** RBAC verificado en cada Route Handler (`401`/`403`) y en Server Components.
- **A03 Injection:** Consultas 100% parametrizadas con Drizzle ORM y validación estricta con Zod.
- **A05 Security Misconfiguration:** `Content-Security-Policy` con nonce dinámico, `Strict-Transport-Security`, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Permissions-Policy`, `COOP`, `CORP`, `COEP` y `poweredByHeader: false`.
- **A07 Auth Failures:** Hashing `bcryptjs`, JWT HS256 en cookies `HttpOnly` + `SameSite=Lax` + `Secure`, verificación de usuario activo en Neon y rate limiting (`429`) en `/api/auth/login`.
- **A09 Security Logging:** Bitácora persistente `audit_logs` visible para el Administrador.

### Ejecutar OWASP ZAP localmente (Docker)

```powershell
# Auditar instancia desplegada en Vercel o local (Baseline + OpenAPI Active Scan)
npm run security:zap -- -TargetUrl "https://bt-restaurant-five.vercel.app" -Mode both

# Auditoría rápida automatizada alineada a OWASP / ZAP (sin Docker)
npm run security:audit -- https://bt-restaurant-five.vercel.app
```

### Resultados verificados con OWASP ZAP (Docker `ghcr.io/zaproxy/zaproxy:stable`)
- **OpenAPI Active Scan (producción Vercel, 253 endpoints atacados):** `0 High`, `0 Medium`, `FAIL: 0`, `WARN: 0`, **`PASS: 120/120`** (SQLi, PostgreSQL Time-Based SQLi, XSS, Path Traversal, RCE, SSTI y `.env` leak).
- **Baseline Scan (post-remediación):** `0 High`, `0 Low`, `FAIL: 0`, **`PASS: 62`**.

Los reportes HTML, Markdown y JSON se generan en `security-reports/` y las plantillas de GitHub Actions están disponibles en `security/github-workflows/`.
