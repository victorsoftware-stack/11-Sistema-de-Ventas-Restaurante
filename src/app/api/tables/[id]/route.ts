import { NextRequest, NextResponse } from 'next/server';
import { eq } from 'drizzle-orm';
import { updateTableSchema } from '@/domain/schemas';
import { getDb } from '@/infrastructure/db';
import { diningTables } from '@/infrastructure/db/schema';
import {
  extractClientIp,
  requirePermission,
} from '@/infrastructure/auth/guards';
import { recordAuditLog } from '@/infrastructure/audit';

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requirePermission('tables:manage');
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  const tableId = Number(id);
  if (!Number.isInteger(tableId) || tableId <= 0) {
    return NextResponse.json({ error: 'ID de mesa inválido.' }, { status: 400 });
  }

  try {
    const body = await request.json().catch(() => null);
    const parsed = updateTableSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? 'Estado de mesa inválido.' },
        { status: 400 }
      );
    }

    const db = getDb();
    const [updated] = await db
      .update(diningTables)
      .set({ status: parsed.data.status, updatedAt: new Date() })
      .where(eq(diningTables.id, tableId))
      .returning();

    if (!updated) {
      return NextResponse.json({ error: 'Mesa no encontrada.' }, { status: 404 });
    }

    await recordAuditLog({
      userId: auth.session.userId,
      action: 'TABLE_STATUS_UPDATED',
      entity: 'dining_tables',
      entityId: updated.id,
      details: `${updated.name} -> ${updated.status}`,
      ipAddress: extractClientIp(request),
    });

    return NextResponse.json({ table: updated });
  } catch (error) {
    console.error('[PATCH /api/tables/[id]]', error);
    return NextResponse.json(
      { error: 'Error al actualizar el estado de la mesa.' },
      { status: 500 }
    );
  }
}
