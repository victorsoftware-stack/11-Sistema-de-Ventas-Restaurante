import { NextResponse } from 'next/server';
import { eq } from 'drizzle-orm';
import { hasPermission, type Permission } from '@/domain/rbac';
import { getDb } from '@/infrastructure/db';
import { users } from '@/infrastructure/db/schema';
import { getServerSession, type SessionPayload } from './session';

export type GuardResult =
  | { ok: true; session: SessionPayload }
  | { ok: false; response: NextResponse };

export async function requireSession(): Promise<GuardResult> {
  const session = await getServerSession();
  if (!session) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: 'Sesión requerida. Por favor inicia sesión.' },
        { status: 401, headers: { 'Cache-Control': 'no-store' } }
      ),
    };
  }

  // Verificar que el usuario siga activo en Neon Postgres
  const db = getDb();
  const [userRecord] = await db
    .select({ id: users.id, active: users.active, role: users.role, name: users.name })
    .from(users)
    .where(eq(users.id, session.userId))
    .limit(1);

  if (!userRecord || !userRecord.active) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: 'Tu cuenta ha sido desactivada o ya no existe.' },
        { status: 401, headers: { 'Cache-Control': 'no-store' } }
      ),
    };
  }

  return {
    ok: true,
    session: {
      ...session,
      role: userRecord.role,
      name: userRecord.name,
    },
  };
}

export async function requirePermission(
  permission: Permission
): Promise<GuardResult> {
  const auth = await requireSession();
  if (!auth.ok) return auth;

  if (!hasPermission(auth.session.role, permission)) {
    return {
      ok: false,
      response: NextResponse.json(
        {
          error: 'No tienes permisos para realizar esta acción con tu rol actual.',
          requiredPermission: permission,
        },
        { status: 403, headers: { 'Cache-Control': 'no-store' } }
      ),
    };
  }

  return auth;
}

export function extractClientIp(request: Request): string {
  const forwarded = request.headers.get('x-forwarded-for');
  if (forwarded) {
    return forwarded.split(',')[0].trim();
  }
  return request.headers.get('x-real-ip') ?? 'unknown';
}
