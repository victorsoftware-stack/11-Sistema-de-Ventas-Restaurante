import { asc, inArray } from 'drizzle-orm';
import { getDb } from '@/infrastructure/db';
import { diningTables, orders } from '@/infrastructure/db/schema';
import { requirePageUser } from '@/infrastructure/auth/page-auth';
import { AppShell } from '@/components/AppShell';
import { TablesClient } from '@/components/TablesClient';

export default async function MesasPage() {
  const user = await requirePageUser();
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

  const activeMap = new Map(
    activeOrders
      .filter((o) => o.tableId != null)
      .map((o) => [
        o.tableId!,
        {
          id: o.id,
          orderNumber: o.orderNumber,
          status: o.status,
          totalCop: o.totalCop,
          customerName: o.customerName,
          createdAt: o.createdAt.toISOString(),
        },
      ])
  );

  const initialTables = tablesList.map((t) => ({
    ...t,
    activeOrder: activeMap.get(t.id) ?? null,
  }));

  return (
    <AppShell user={user}>
      <TablesClient user={user} initialTables={initialTables} />
    </AppShell>
  );
}
