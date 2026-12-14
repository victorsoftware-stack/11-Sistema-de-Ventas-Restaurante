import { desc, inArray } from 'drizzle-orm';
import { getDb } from '@/infrastructure/db';
import {
  diningTables,
  orderItems,
  orders,
  users,
} from '@/infrastructure/db/schema';
import { requirePageUser } from '@/infrastructure/auth/page-auth';
import { AppShell } from '@/components/AppShell';
import { KitchenClient } from '@/components/KitchenClient';
import type { OrderDto } from '@/types/pos';

export default async function CocinaPage() {
  const user = await requirePageUser();
  const db = getDb();

  const orderRows = await db
    .select()
    .from(orders)
    .where(inArray(orders.status, ['PENDING', 'PREPARING', 'READY']))
    .orderBy(desc(orders.createdAt));

  let enriched: OrderDto[] = [];
  if (orderRows.length > 0) {
    const ids = orderRows.map((o) => o.id);
    const [itemsList, tablesList, usersList] = await Promise.all([
      db.select().from(orderItems).where(inArray(orderItems.orderId, ids)),
      db.select().from(diningTables),
      db.select({ id: users.id, name: users.name }).from(users),
    ]);

    const tableMap = new Map(tablesList.map((t) => [t.id, t]));
    const userMap = new Map(usersList.map((u) => [u.id, u]));
    const itemsByOrder = new Map<number, (typeof itemsList)[number][]>();
    for (const item of itemsList) {
      const list = itemsByOrder.get(item.orderId) ?? [];
      list.push(item);
      itemsByOrder.set(item.orderId, list);
    }

    enriched = orderRows.map((o) => ({
      ...o,
      tableName: o.tableId ? (tableMap.get(o.tableId)?.name ?? null) : null,
      tableCode: o.tableId ? (tableMap.get(o.tableId)?.code ?? null) : null,
      createdByName: userMap.get(o.createdById)?.name ?? 'Personal',
      paidByName: o.paidById ? (userMap.get(o.paidById)?.name ?? null) : null,
      paidAt: o.paidAt ? o.paidAt.toISOString() : null,
      createdAt: o.createdAt.toISOString(),
      items: itemsByOrder.get(o.id) ?? [],
    }));
  }

  return (
    <AppShell user={user}>
      <KitchenClient user={user} initialOrders={enriched} />
    </AppShell>
  );
}
