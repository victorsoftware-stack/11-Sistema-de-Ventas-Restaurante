import { asc } from 'drizzle-orm';
import { getDb } from '@/infrastructure/db';
import { categories, products } from '@/infrastructure/db/schema';
import { requirePageUser } from '@/infrastructure/auth/page-auth';
import { AppShell } from '@/components/AppShell';
import { MenuAdminClient } from '@/components/MenuAdminClient';

export default async function MenuAdminPage() {
  const user = await requirePageUser(['ADMIN']);
  const db = getDb();

  const [allCategories, allProducts] = await Promise.all([
    db.select().from(categories).orderBy(asc(categories.displayOrder)),
    db.select().from(products).orderBy(asc(products.id)),
  ]);

  const catMap = new Map(allCategories.map((c) => [c.id, c]));
  const productsDto = allProducts.map((p) => ({
    ...p,
    categoryName: catMap.get(p.categoryId)?.name ?? 'General',
    categorySlug: catMap.get(p.categoryId)?.slug ?? 'general',
  }));

  return (
    <AppShell user={user}>
      <MenuAdminClient
        initialCategories={allCategories}
        initialProducts={productsDto}
      />
    </AppShell>
  );
}
