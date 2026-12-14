import { NextResponse } from 'next/server';
import { desc, eq, inArray } from 'drizzle-orm';
import { metric } from '@vercel/functions';
import { createOrderSchema } from '@/domain/schemas';
import { calculateCashChange, calculateOrderTotals } from '@/domain/pricing';
import { generateOrderNumber } from '@/domain/order-rules';
import { hasPermission } from '@/domain/rbac';
import { getDb } from '@/infrastructure/db';
import {
  diningTables,
  orderItems,
  orders,
  products,
  users,
} from '@/infrastructure/db/schema';
import {
  extractClientIp,
  requirePermission,
} from '@/infrastructure/auth/guards';
import { recordAuditLog } from '@/infrastructure/audit';

export async function GET(request: Request) {
  const auth = await requirePermission('history:view');
  if (!auth.ok) return auth.response;

  try {
    const db = getDb();
    const { searchParams } = new URL(request.url);
    const scope = searchParams.get('scope'); // 'active' | 'history' | null

    const whereClause =
      scope === 'active'
        ? inArray(orders.status, ['PENDING', 'PREPARING', 'READY'])
        : scope === 'history'
          ? inArray(orders.status, ['PAID', 'CANCELLED'])
          : undefined;

    const orderRows = await (whereClause
      ? db.select().from(orders).where(whereClause).orderBy(desc(orders.createdAt)).limit(100)
      : db.select().from(orders).orderBy(desc(orders.createdAt)).limit(100));

    if (orderRows.length === 0) {
      return NextResponse.json({ orders: [] });
    }

    const orderIds = orderRows.map((o) => o.id);
    const [itemsList, tablesList, usersList] = await Promise.all([
      db.select().from(orderItems).where(inArray(orderItems.orderId, orderIds)),
      db.select().from(diningTables),
      db
        .select({ id: users.id, name: users.name, role: users.role })
        .from(users),
    ]);

    const tableMap = new Map(tablesList.map((t) => [t.id, t]));
    const userMap = new Map(usersList.map((u) => [u.id, u]));
    const itemsByOrder = new Map<number, (typeof itemsList)[number][]>();

    for (const item of itemsList) {
      const arr = itemsByOrder.get(item.orderId) ?? [];
      arr.push(item);
      itemsByOrder.set(item.orderId, arr);
    }

    const enriched = orderRows.map((o) => {
      const table = o.tableId ? tableMap.get(o.tableId) : null;
      const createdBy = userMap.get(o.createdById);
      const paidBy = o.paidById ? userMap.get(o.paidById) : null;
      return {
        ...o,
        tableName: table?.name ?? null,
        tableCode: table?.code ?? null,
        createdByName: createdBy?.name ?? 'Personal BT',
        paidByName: paidBy?.name ?? null,
        items: itemsByOrder.get(o.id) ?? [],
      };
    });

    return NextResponse.json({ orders: enriched });
  } catch (error) {
    console.error('[GET /api/orders]', error);
    return NextResponse.json(
      { error: 'Error al consultar las órdenes.' },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  const auth = await requirePermission('pos:order:create');
  if (!auth.ok) return auth.response;

  const startedAt = performance.now();

  try {
    const body = await request.json().catch(() => null);
    const parsed = createOrderSchema.safeParse(body);

    if (!parsed.success) {
      metric('orders.created', 1, { outcome: 'validation_error' });
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? 'Datos de pedido inválidos.' },
        { status: 400 }
      );
    }

    const data = parsed.data;

    // RBAC estricto: un Mesero no puede cobrar ni cerrar una orden directamente
    if (data.payImmediately && !hasPermission(auth.session.role, 'pos:order:pay')) {
      metric('orders.created', 1, { outcome: 'forbidden_payment' });
      return NextResponse.json(
        {
          error:
            'Tu rol de Mesero solo permite enviar pedidos a cocina. El cobro lo realiza Caja o Administración.',
        },
        { status: 403 }
      );
    }

    if (data.serviceType === 'DINE_IN' && !data.tableId) {
      return NextResponse.json(
        { error: 'Selecciona una mesa para órdenes en salón.' },
        { status: 400 }
      );
    }

    const db = getDb();

    // Validar mesa si aplica
    if (data.tableId) {
      const [table] = await db
        .select()
        .from(diningTables)
        .where(eq(diningTables.id, data.tableId))
        .limit(1);
      if (!table) {
        return NextResponse.json(
          { error: 'La mesa seleccionada no existe.' },
          { status: 404 }
        );
      }
    }

    // Obtener precios autoritativos desde Neon Postgres (previene manipulación de precios en cliente)
    const uniqueProductIds = Array.from(new Set(data.items.map((i) => i.productId)));
    const dbProducts = await db
      .select()
      .from(products)
      .where(inArray(products.id, uniqueProductIds));

    const productMap = new Map(dbProducts.map((p) => [p.id, p]));
    const resolvedItems: {
      productId: number;
      productNameSnapshot: string;
      unitPriceCop: number;
      quantity: number;
      lineTotalCop: number;
      kitchenNotes: string | null;
    }[] = [];

    for (const item of data.items) {
      const prod = productMap.get(item.productId);
      if (!prod) {
        return NextResponse.json(
          { error: `Producto #${item.productId} no encontrado.` },
          { status: 404 }
        );
      }
      if (!prod.isAvailable) {
        return NextResponse.json(
          { error: `El platillo "${prod.name}" está agotado actualmente.` },
          { status: 409 }
        );
      }
      resolvedItems.push({
        productId: prod.id,
        productNameSnapshot: prod.name,
        unitPriceCop: prod.priceCop,
        quantity: item.quantity,
        lineTotalCop: prod.priceCop * item.quantity,
        kitchenNotes: item.kitchenNotes?.trim() || null,
      });
    }

    let totals;
    try {
      totals = calculateOrderTotals({
        items: resolvedItems.map((i) => ({
          unitPriceCop: i.unitPriceCop,
          quantity: i.quantity,
        })),
        tipPercent: data.tipPercent,
        discountCop: data.discountCop,
      });
    } catch (domainErr: unknown) {
      const msg =
        domainErr instanceof Error ? domainErr.message : 'Error calculando totales.';
      return NextResponse.json({ error: msg }, { status: 400 });
    }

    let amountPaidCop = 0;
    let changeCop = 0;
    const isPaidNow = Boolean(data.payImmediately);

    if (isPaidNow) {
      if (!data.paymentMethod) {
        return NextResponse.json(
          { error: 'Selecciona un método de pago para cobrar.' },
          { status: 400 }
        );
      }
      amountPaidCop =
        data.paymentMethod === 'CASH'
          ? (data.amountPaidCop ?? totals.totalCop)
          : totals.totalCop;
      try {
        changeCop = calculateCashChange(totals.totalCop, amountPaidCop);
      } catch (err: unknown) {
        return NextResponse.json(
          { error: err instanceof Error ? err.message : 'Monto recibido inválido.' },
          { status: 400 }
        );
      }
    }

    const orderNumber = generateOrderNumber(
      new Date(),
      String(Date.now()).slice(-4) + String(Math.floor(Math.random() * 10))
    );

    const now = new Date();
    const [createdOrder] = await db
      .insert(orders)
      .values({
        orderNumber,
        tableId: data.serviceType === 'DINE_IN' ? (data.tableId ?? null) : null,
        createdById: auth.session.userId,
        paidById: isPaidNow ? auth.session.userId : null,
        customerName: data.customerName?.trim() || null,
        serviceType: data.serviceType,
        status: isPaidNow ? 'PAID' : 'PENDING',
        subtotalCop: totals.subtotalCop,
        taxCop: totals.taxCop,
        tipCop: totals.tipCop,
        discountCop: totals.discountCop,
        totalCop: totals.totalCop,
        paymentMethod: isPaidNow ? (data.paymentMethod ?? null) : null,
        amountPaidCop,
        changeCop,
        notes: data.notes?.trim() || null,
        paidAt: isPaidNow ? now : null,
        createdAt: now,
        updatedAt: now,
      })
      .returning();

    const createdItems = await db
      .insert(orderItems)
      .values(
        resolvedItems.map((ri) => ({
          orderId: createdOrder.id,
          ...ri,
        }))
      )
      .returning();

    if (data.serviceType === 'DINE_IN' && data.tableId) {
      await db
        .update(diningTables)
        .set({
          status: isPaidNow ? 'FREE' : 'OCCUPIED',
          updatedAt: now,
        })
        .where(eq(diningTables.id, data.tableId));
    }

    await recordAuditLog({
      userId: auth.session.userId,
      action: isPaidNow ? 'ORDER_CREATED_AND_PAID' : 'ORDER_CREATED',
      entity: 'orders',
      entityId: createdOrder.id,
      details: `${createdOrder.orderNumber} | Total: $${createdOrder.totalCop} COP | ${createdOrder.serviceType}`,
      ipAddress: extractClientIp(request),
    });

    metric('orders.created', 1, {
      outcome: 'success',
      serviceType: createdOrder.serviceType,
      paidImmediately: String(isPaidNow),
    });

    return NextResponse.json(
      {
        order: {
          ...createdOrder,
          items: createdItems,
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error('[POST /api/orders]', error);
    metric('orders.created', 1, { outcome: 'error' });
    return NextResponse.json(
      { error: 'Error al registrar la orden.' },
      { status: 500 }
    );
  } finally {
    metric('orders.create_duration_ms', performance.now() - startedAt);
  }
}
