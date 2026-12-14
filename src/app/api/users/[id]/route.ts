import { NextRequest, NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { eq } from 'drizzle-orm';
import { updateUserSchema } from '@/domain/schemas';
import { getDb } from '@/infrastructure/db';
import { users } from '@/infrastructure/db/schema';
import {
  extractClientIp,
  requirePermission,
} from '@/infrastructure/auth/guards';
import { recordAuditLog } from '@/infrastructure/audit';

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requirePermission('users:manage');
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  const userId = Number(id);
  if (!Number.isInteger(userId) || userId <= 0) {
    return NextResponse.json({ error: 'ID de usuario inválido.' }, { status: 400 });
  }

  try {
    const body = await request.json().catch(() => null);
    const parsed = updateUserSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? 'Datos inválidos.' },
        { status: 400 }
      );
    }

    // Evitar que el admin se desactive o degrade a sí mismo accidentalmente
    if (userId === auth.session.userId) {
      if (parsed.data.active === false) {
        return NextResponse.json(
          { error: 'No puedes desactivar tu propia cuenta de administrador.' },
          { status: 400 }
        );
      }
      if (parsed.data.role && parsed.data.role !== 'ADMIN') {
        return NextResponse.json(
          { error: 'No puedes cambiar tu propio rol de administrador.' },
          { status: 400 }
        );
      }
    }

    const updateValues: Partial<typeof users.$inferInsert> = {
      updatedAt: new Date(),
    };
    if (parsed.data.name !== undefined) updateValues.name = parsed.data.name;
    if (parsed.data.role !== undefined) updateValues.role = parsed.data.role;
    if (parsed.data.active !== undefined) updateValues.active = parsed.data.active;
    if (parsed.data.password) {
      updateValues.passwordHash = await bcrypt.hash(parsed.data.password, 10);
    }

    const db = getDb();
    const [updated] = await db
      .update(users)
      .set(updateValues)
      .where(eq(users.id, userId))
      .returning({
        id: users.id,
        name: users.name,
        email: users.email,
        role: users.role,
        active: users.active,
        createdAt: users.createdAt,
      });

    if (!updated) {
      return NextResponse.json({ error: 'Usuario no encontrado.' }, { status: 404 });
    }

    await recordAuditLog({
      userId: auth.session.userId,
      action: 'USER_UPDATED',
      entity: 'users',
      entityId: updated.id,
      details: `${updated.email} -> role=${updated.role}, active=${updated.active}`,
      ipAddress: extractClientIp(request),
    });

    return NextResponse.json({ user: updated });
  } catch (error) {
    console.error('[PATCH /api/users/[id]]', error);
    return NextResponse.json(
      { error: 'No fue posible actualizar el usuario.' },
      { status: 500 }
    );
  }
}
