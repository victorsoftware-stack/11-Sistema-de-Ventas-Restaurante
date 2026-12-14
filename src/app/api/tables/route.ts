import { NextResponse } from 'next/server';
import { asc, inArray } from 'drizzle-orm';
import { getDb } from '@/infrastructure/db';
import { diningTables, orders } from '@/infrastructure/db/schema';
import { requirePermission } from '@/infrastructure/auth/guards';

export async function GET() {
  const auth = await requirePermission('tables:view');
  if (!auth.ok) return auth.response;

  try {
    const db = getDb();
    const [tablesList, activeOrders] = await Promise.all([
      db.select().from(diningTables).orderBy(asc(diningTables.id)),
      db
        .select({
          id: orders.id,
          orderNumber: orders.orderNumber,
          tableId: orders.tableId,
          status: orders.status,
          totalCop: orders.totalCop,
          customerName: orders.customerName,
          createdAt: orders.createdAt,
        })
        .from(orders)
        .where(inArray(orders.status, ['PENDING', 'PREPARING', 'READY'])),
    ]);

    const orderByTable = new Map<number, (typeof activeOrders)[number]>();
    for (const o of activeOrders) {
      if (o.tableId) {
        orderByTable.set(o.tableId, o);
      }
    }

    const enriched = tablesList.map((t) => ({
      ...t,
      activeOrder: orderByTable.get(t.id) ?? null,
    }));

    return NextResponse.json({ tables: enriched });
  } catch (error) {
    console.error('[GET /api/tables]', error);
    return NextResponse.json(
      { error: 'Error al consultar las mesas.' },
      { status: 500 }
    );
  }
}
