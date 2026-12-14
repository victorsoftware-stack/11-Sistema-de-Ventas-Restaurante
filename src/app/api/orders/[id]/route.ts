import { NextRequest, NextResponse } from 'next/server';
import { and, eq, inArray, ne } from 'drizzle-orm';
import { metric } from '@vercel/functions';
import { updateOrderSchema } from '@/domain/schemas';
import { canTransitionOrderStatus } from '@/domain/order-rules';
import { calculateCashChange, calculateOrderTotals } from '@/domain/pricing';
import { hasPermission } from '@/domain/rbac';
import { getDb } from '@/infrastructure/db';
import { diningTables, orderItems, orders } from '@/infrastructure/db/schema';
import {
  extractClientIp,
  requireSession,
} from '@/infrastructure/auth/guards';
import { recordAuditLog } from '@/infrastructure/audit';

async function releaseTableIfNoActiveOrders(tableId: number, excludedOrderId: number) {
  const db = getDb();
  const others = await db
    .select({ id: orders.id })
    .from(orders)
    .where(
      and(
        eq(orders.tableId, tableId),
        ne(orders.id, excludedOrderId),
        inArray(orders.status, ['PENDING', 'PREPARING', 'READY'])
      )
    )
    .limit(1);

  if (others.length === 0) {
    await db
      .update(diningTables)
      .set({ status: 'FREE', updatedAt: new Date() })
      .where(eq(diningTables.id, tableId));
  }
}

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireSession();
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  const orderId = Number(id);
  if (!Number.isInteger(orderId) || orderId <= 0) {
    return NextResponse.json({ error: 'ID de orden inválido.' }, { status: 400 });
  }

  try {
    const db = getDb();
    const [order] = await db
      .select()
      .from(orders)
      .where(eq(orders.id, orderId))
      .limit(1);

    if (!order) {
      return NextResponse.json({ error: 'Orden no encontrada.' }, { status: 404 });
    }

    const items = await db
      .select()
      .from(orderItems)
      .where(eq(orderItems.orderId, orderId));

    return NextResponse.json({ order: { ...order, items } });
  } catch (error) {
    console.error('[GET /api/orders/[id]]', error);
    return NextResponse.json(
      { error: 'Error al consultar la orden.' },
      { status: 500 }
    );
  }
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireSession();
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  const orderId = Number(id);
  if (!Number.isInteger(orderId) || orderId <= 0) {
    return NextResponse.json({ error: 'ID de orden inválido.' }, { status: 400 });
  }

  const startedAt = performance.now();

  try {
    const body = await request.json().catch(() => null);
    const parsed = updateOrderSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? 'Solicitud inválida.' },
        { status: 400 }
      );
    }

    const db = getDb();
    const [existing] = await db
      .select()
      .from(orders)
      .where(eq(orders.id, orderId))
      .limit(1);

    if (!existing) {
      return NextResponse.json({ error: 'Orden no encontrada.' }, { status: 404 });
    }

    const payload = parsed.data;
    const ip = extractClientIp(request);

    if (payload.action === 'UPDATE_STATUS') {
      if (!hasPermission(auth.session.role, 'kitchen:update_status')) {
        return NextResponse.json(
          { error: 'Sin permiso para actualizar estado en cocina.' },
          { status: 403 }
        );
      }
      if (!payload.status) {
        return NextResponse.json(
          { error: 'Debes indicar el nuevo estado de cocina.' },
          { status: 400 }
        );
      }
      if (!canTransitionOrderStatus(existing.status, payload.status)) {
        return NextResponse.json(
          {
            error: `Transición inválida de ${existing.status} a ${payload.status}.`,
          },
          { status: 409 }
        );
      }

      const [updated] = await db
        .update(orders)
        .set({ status: payload.status, updatedAt: new Date() })
        .where(eq(orders.id, orderId))
        .returning();

      await recordAuditLog({
        userId: auth.session.userId,
        action: 'ORDER_STATUS_UPDATED',
        entity: 'orders',
        entityId: orderId,
        details: `${existing.orderNumber}: ${existing.status} -> ${payload.status}`,
        ipAddress: ip,
      });

      return NextResponse.json({ order: updated });
    }

    if (payload.action === 'PAY') {
      if (!hasPermission(auth.session.role, 'pos:order:pay')) {
        metric('orders.paid', 1, { outcome: 'forbidden' });
        return NextResponse.json(
          { error: 'Solo Caja o Administración pueden cobrar órdenes.' },
          { status: 403 }
        );
      }
      if (!canTransitionOrderStatus(existing.status, 'PAID')) {
        return NextResponse.json(
          { error: 'Esta orden ya fue pagada o anulada.' },
          { status: 409 }
        );
      }
      if (!payload.paymentMethod) {
        return NextResponse.json(
          { error: 'Debes seleccionar un método de pago.' },
          { status: 400 }
        );
      }

      const items = await db
        .select()
        .from(orderItems)
        .where(eq(orderItems.orderId, orderId));

      let totals = {
        subtotalCop: existing.subtotalCop,
        taxCop: existing.taxCop,
        tipCop: existing.tipCop,
        discountCop: existing.discountCop,
        totalCop: existing.totalCop,
      };

      if (payload.tipPercent !== undefined || payload.discountCop !== undefined) {
        const computed = calculateOrderTotals({
          items: items.map((i) => ({
            unitPriceCop: i.unitPriceCop,
            quantity: i.quantity,
          })),
          tipPercent: payload.tipPercent ?? 0,
          discountCop: payload.discountCop ?? existing.discountCop,
        });
        totals = {
          subtotalCop: computed.subtotalCop,
          taxCop: computed.taxCop,
          tipCop: computed.tipCop,
          discountCop: computed.discountCop,
          totalCop: computed.totalCop,
        };
      }

      const amountPaidCop =
        payload.paymentMethod === 'CASH'
          ? (payload.amountPaidCop ?? totals.totalCop)
          : totals.totalCop;

      let changeCop = 0;
      try {
        changeCop = calculateCashChange(totals.totalCop, amountPaidCop);
      } catch (err: unknown) {
        return NextResponse.json(
          { error: err instanceof Error ? err.message : 'Monto insuficiente.' },
          { status: 400 }
        );
      }

      const now = new Date();
      const [updated] = await db
        .update(orders)
        .set({
          status: 'PAID',
          paidById: auth.session.userId,
          paymentMethod: payload.paymentMethod,
          subtotalCop: totals.subtotalCop,
          taxCop: totals.taxCop,
          tipCop: totals.tipCop,
          discountCop: totals.discountCop,
          totalCop: totals.totalCop,
          amountPaidCop,
          changeCop,
          paidAt: now,
          updatedAt: now,
        })
        .where(eq(orders.id, orderId))
        .returning();

      if (existing.tableId) {
        await releaseTableIfNoActiveOrders(existing.tableId, orderId);
      }

      await recordAuditLog({
        userId: auth.session.userId,
        action: 'ORDER_PAID',
        entity: 'orders',
        entityId: orderId,
        details: `${existing.orderNumber} pagada con ${payload.paymentMethod} ($${updated.totalCop} COP)`,
        ipAddress: ip,
      });

      metric('orders.paid', 1, {
        outcome: 'success',
        paymentMethod: payload.paymentMethod,
      });

      return NextResponse.json({ order: { ...updated, items } });
    }

    if (payload.action === 'CANCEL') {
      if (!hasPermission(auth.session.role, 'pos:order:cancel')) {
        return NextResponse.json(
          { error: 'No tienes permisos para anular órdenes.' },
          { status: 403 }
        );
      }
      if (!canTransitionOrderStatus(existing.status, 'CANCELLED')) {
        return NextResponse.json(
          { error: 'No es posible anular una orden ya pagada o anulada.' },
          { status: 409 }
        );
      }

      const [updated] = await db
        .update(orders)
        .set({
          status: 'CANCELLED',
          notes: payload.reason
            ? `${existing.notes ? `${existing.notes} | ` : ''}Anulación: ${payload.reason}`
            : existing.notes,
          updatedAt: new Date(),
        })
        .where(eq(orders.id, orderId))
        .returning();

      if (existing.tableId) {
        await releaseTableIfNoActiveOrders(existing.tableId, orderId);
      }

      await recordAuditLog({
        userId: auth.session.userId,
        action: 'ORDER_CANCELLED',
        entity: 'orders',
        entityId: orderId,
        details: `${existing.orderNumber} anulada${payload.reason ? `: ${payload.reason}` : ''}`,
        ipAddress: ip,
      });

      metric('orders.cancelled', 1, { outcome: 'success' });
      return NextResponse.json({ order: updated });
    }

    return NextResponse.json({ error: 'Acción no soportada.' }, { status: 400 });
  } catch (error) {
    console.error('[PATCH /api/orders/[id]]', error);
    return NextResponse.json(
      { error: 'Error procesando la actualización de la orden.' },
      { status: 500 }
    );
  } finally {
    metric('orders.update_duration_ms', performance.now() - startedAt);
  }
}
