import { NextRequest, NextResponse } from 'next/server';
import { eq } from 'drizzle-orm';
import { updateProductSchema } from '@/domain/schemas';
import { getDb } from '@/infrastructure/db';
import { products } from '@/infrastructure/db/schema';
import {
  extractClientIp,
  requirePermission,
} from '@/infrastructure/auth/guards';
import { recordAuditLog } from '@/infrastructure/audit';

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requirePermission('menu:manage');
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  const productId = Number(id);
  if (!Number.isInteger(productId) || productId <= 0) {
    return NextResponse.json({ error: 'ID de producto inválido.' }, { status: 400 });
  }

  try {
    const body = await request.json().catch(() => null);
    const parsed = updateProductSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? 'Datos inválidos.' },
        { status: 400 }
      );
    }

    const db = getDb();
    const [updated] = await db
      .update(products)
      .set({ ...parsed.data, updatedAt: new Date() })
      .where(eq(products.id, productId))
      .returning();

    if (!updated) {
      return NextResponse.json({ error: 'Producto no encontrado.' }, { status: 404 });
    }

    await recordAuditLog({
      userId: auth.session.userId,
      action: 'PRODUCT_UPDATED',
      entity: 'products',
      entityId: updated.id,
      details: `Actualizado ${updated.name} ($${updated.priceCop} COP, disponible: ${updated.isAvailable})`,
      ipAddress: extractClientIp(request),
    });

    return NextResponse.json({ product: updated });
  } catch (error) {
    console.error('[PATCH /api/products/[id]]', error);
    return NextResponse.json(
      { error: 'Error al actualizar el producto.' },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requirePermission('menu:manage');
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  const productId = Number(id);
  if (!Number.isInteger(productId) || productId <= 0) {
    return NextResponse.json({ error: 'ID de producto inválido.' }, { status: 400 });
  }

  try {
    const db = getDb();
    const [deleted] = await db
      .delete(products)
      .where(eq(products.id, productId))
      .returning();

    if (!deleted) {
      return NextResponse.json({ error: 'Producto no encontrado.' }, { status: 404 });
    }

    await recordAuditLog({
      userId: auth.session.userId,
      action: 'PRODUCT_DELETED',
      entity: 'products',
      entityId: deleted.id,
      details: `Eliminado ${deleted.name}`,
      ipAddress: extractClientIp(request),
    });

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error('[DELETE /api/products/[id]]', error);
    return NextResponse.json(
      { error: 'No fue posible eliminar el producto.' },
      { status: 500 }
    );
  }
}
