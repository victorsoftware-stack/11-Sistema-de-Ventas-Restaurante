import { asc, inArray } from 'drizzle-orm';
import { getDb } from '@/infrastructure/db';
import {
  categories,
  diningTables,
  orders,
  products,
} from '@/infrastructure/db/schema';
import { requirePageUser } from '@/infrastructure/auth/page-auth';
import { AppShell } from '@/components/AppShell';
import { PosClient } from '@/components/PosClient';

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ mesa?: string }>;
}) {
  const user = await requirePageUser();
  const params = await searchParams;
  const preselectedTableId = params.mesa ? Number(params.mesa) || null : null;

  const db = getDb();
  const [allCategories, allProducts, allTables, activeOrders] =
    await Promise.all([
      db.select().from(categories).orderBy(asc(categories.displayOrder)),
      db.select().from(products).orderBy(asc(products.id)),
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

  const catMap = new Map(allCategories.map((c) => [c.id, c]));
  const productsDto = allProducts.map((p) => {
    const cat = catMap.get(p.categoryId);
    return {
      ...p,
      categoryName: cat?.name ?? 'General',
      categorySlug: cat?.slug ?? 'general',
    };
  });

  const activeByTable = new Map(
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

  const tablesDto = allTables.map((t) => ({
    ...t,
    activeOrder: activeByTable.get(t.id) ?? null,
  }));

  return (
    <AppShell user={user}>
      <PosClient
        user={user}
        initialCategories={allCategories}
        initialProducts={productsDto}
        initialTables={tablesDto}
        preselectedTableId={preselectedTableId}
      />
    </AppShell>
  );
}
