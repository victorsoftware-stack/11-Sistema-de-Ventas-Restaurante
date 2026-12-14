import { NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { eq } from 'drizzle-orm';
import { metric } from '@vercel/functions';
import { loginSchema } from '@/domain/schemas';
import { getPermissionsForRole } from '@/domain/rbac';
import { getDb } from '@/infrastructure/db';
import { users } from '@/infrastructure/db/schema';
import {
  createSessionToken,
  getSessionCookieOptions,
} from '@/infrastructure/auth/session';
import {
  checkLoginRateLimit,
  resetLoginRateLimit,
} from '@/infrastructure/auth/rate-limit';
import { extractClientIp } from '@/infrastructure/auth/guards';
import { recordAuditLog } from '@/infrastructure/audit';

export async function POST(request: Request) {
  const startedAt = performance.now();
  const ip = extractClientIp(request);

  try {
    const body = await request.json().catch(() => null);
    const parsed = loginSchema.safeParse(body);

    if (!parsed.success) {
      metric('auth.login', 1, { outcome: 'validation_error' });
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? 'Datos de acceso inválidos.' },
        { status: 400 }
      );
    }

    const { email, password } = parsed.data;
    const rateKey = `${ip}:${email}`;
    const rate = checkLoginRateLimit(rateKey);

    if (!rate.allowed) {
      metric('auth.login', 1, { outcome: 'rate_limited' });
      await recordAuditLog({
        action: 'LOGIN_RATE_LIMITED',
        entity: 'users',
        details: `Bloqueo temporal para ${email}`,
        ipAddress: ip,
      });
      return NextResponse.json(
        {
          error: `Demasiados intentos fallidos. Intenta de nuevo en ${rate.retryAfterSec} segundos.`,
        },
        {
          status: 429,
          headers: { 'Retry-After': String(rate.retryAfterSec) },
        }
      );
    }

    const db = getDb();
    const [user] = await db
      .select()
      .from(users)
      .where(eq(users.email, email))
      .limit(1);

    // Tiempo constante aproximado ante usuario inexistente
    const validPassword = user
      ? await bcrypt.compare(password, user.passwordHash)
      : false;

    if (!user || !validPassword) {
      metric('auth.login', 1, { outcome: 'invalid_credentials' });
      await recordAuditLog({
        userId: user?.id ?? null,
        action: 'LOGIN_FAILED',
        entity: 'users',
        details: `Intento fallido para ${email}`,
        ipAddress: ip,
      });
      return NextResponse.json(
        { error: 'Correo o contraseña incorrectos.' },
        { status: 401 }
      );
    }

    if (!user.active) {
      metric('auth.login', 1, { outcome: 'inactive_account' });
      return NextResponse.json(
        { error: 'Esta cuenta se encuentra desactivada. Contacta al administrador.' },
        { status: 403 }
      );
    }

    resetLoginRateLimit(rateKey);

    const token = await createSessionToken({
      userId: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
    });

    await recordAuditLog({
      userId: user.id,
      action: 'LOGIN_SUCCESS',
      entity: 'users',
      entityId: user.id,
      details: `Inicio de sesión (${user.role})`,
      ipAddress: ip,
    });

    metric('auth.login', 1, { outcome: 'success', role: user.role });

    const response = NextResponse.json(
      {
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
          permissions: getPermissionsForRole(user.role),
        },
      },
      { status: 200 }
    );

    const cookieOpts = getSessionCookieOptions();
    response.cookies.set(cookieOpts.name, token, {
      httpOnly: cookieOpts.httpOnly,
      sameSite: cookieOpts.sameSite,
      secure: cookieOpts.secure,
      path: cookieOpts.path,
      maxAge: cookieOpts.maxAge,
    });

    return response;
  } catch (error) {
    console.error('[POST /api/auth/login]', error);
    metric('auth.login', 1, { outcome: 'error' });
    return NextResponse.json(
      { error: 'No fue posible procesar el inicio de sesión.' },
      { status: 500 }
    );
  } finally {
    metric('auth.login_duration_ms', performance.now() - startedAt);
  }
}
