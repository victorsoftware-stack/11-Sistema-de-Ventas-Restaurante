import { NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { asc } from 'drizzle-orm';
import { createUserSchema } from '@/domain/schemas';
import { getDb } from '@/infrastructure/db';
import { users } from '@/infrastructure/db/schema';
import {
  extractClientIp,
  requirePermission,
} from '@/infrastructure/auth/guards';
import { recordAuditLog } from '@/infrastructure/audit';

export async function GET() {
  const auth = await requirePermission('users:manage');
  if (!auth.ok) return auth.response;

  try {
    const db = getDb();
    const staff = await db
      .select({
        id: users.id,
        name: users.name,
        email: users.email,
        role: users.role,
        active: users.active,
        createdAt: users.createdAt,
      })
      .from(users)
      .orderBy(asc(users.id));

    return NextResponse.json({ users: staff });
  } catch (error) {
    console.error('[GET /api/users]', error);
    return NextResponse.json(
      { error: 'Error al consultar el personal.' },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  const auth = await requirePermission('users:manage');
  if (!auth.ok) return auth.response;

  try {
    const body = await request.json().catch(() => null);
    const parsed = createUserSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? 'Datos de usuario inválidos.' },
        { status: 400 }
      );
    }

    const passwordHash = await bcrypt.hash(parsed.data.password, 10);
    const db = getDb();

    const [created] = await db
      .insert(users)
      .values({
        name: parsed.data.name,
        email: parsed.data.email,
        passwordHash,
        role: parsed.data.role,
        active: true,
      })
      .returning({
        id: users.id,
        name: users.name,
        email: users.email,
        role: users.role,
        active: users.active,
        createdAt: users.createdAt,
      });

    await recordAuditLog({
      userId: auth.session.userId,
      action: 'USER_CREATED',
      entity: 'users',
      entityId: created.id,
      details: `${created.email} (${created.role})`,
      ipAddress: extractClientIp(request),
    });

    return NextResponse.json({ user: created }, { status: 201 });
  } catch (error: unknown) {
    const pgCode =
      typeof error === 'object' && error !== null && 'code' in error
        ? String((error as { code?: unknown }).code)
        : '';
    if (pgCode === '23505') {
      return NextResponse.json(
        { error: 'Ya existe un usuario registrado con ese correo.' },
        { status: 409 }
      );
    }
    console.error('[POST /api/users]', error);
    return NextResponse.json(
      { error: 'No fue posible crear el usuario.' },
      { status: 500 }
    );
  }
}
