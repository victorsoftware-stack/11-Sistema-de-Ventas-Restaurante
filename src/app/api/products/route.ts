import { NextResponse } from 'next/server';
import { asc, eq } from 'drizzle-orm';
import { metric } from '@vercel/functions';
import { createProductSchema } from '@/domain/schemas';
import { getDb } from '@/infrastructure/db';
import { categories, products } from '@/infrastructure/db/schema';
import {
  extractClientIp,
  requirePermission,
} from '@/infrastructure/auth/guards';
import { recordAuditLog } from '@/infrastructure/audit';

export async function GET(request: Request) {
  const auth = await requirePermission('menu:view');
  if (!auth.ok) return auth.response;

  try {
    const db = getDb();
    const { searchParams } = new URL(request.url);
    const categorySlug = searchParams.get('category')?.trim();
    const search = searchParams.get('search')?.trim().toLowerCase();
    const availableOnly = searchParams.get('availableOnly') === 'true';

    const [allCategories, allProducts] = await Promise.all([
      db.select().from(categories).orderBy(asc(categories.displayOrder)),
      db.select().from(products).orderBy(asc(products.id)),
    ]);

    const categoryMap = new Map(allCategories.map((c) => [c.id, c]));

    let filtered = allProducts.map((p) => {
      const cat = categoryMap.get(p.categoryId);
      return {
        ...p,
        categoryName: cat?.name ?? 'Sin categoría',
        categorySlug: cat?.slug ?? 'general',
      };
    });

    if (categorySlug && categorySlug !== 'all') {
      filtered = filtered.filter((p) => p.categorySlug === categorySlug);
    }

    if (availableOnly) {
      filtered = filtered.filter((p) => p.isAvailable);
    }

    if (search) {
      filtered = filtered.filter(
        (p) =>
          p.name.toLowerCase().includes(search) ||
          p.description.toLowerCase().includes(search) ||
          p.sku.toLowerCase().includes(search)
      );
    }

    return NextResponse.json({
      categories: allCategories,
      products: filtered,
    });
  } catch (error) {
    console.error('[GET /api/products]', error);
    return NextResponse.json(
      { error: 'Error al consultar el catálogo de productos.' },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  const auth = await requirePermission('menu:manage');
  if (!auth.ok) return auth.response;

  const startedAt = performance.now();
  try {
    const body = await request.json().catch(() => null);
    const parsed = createProductSchema.safeParse(body);

    if (!parsed.success) {
      metric('menu.product_created', 1, { outcome: 'validation_error' });
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? 'Datos de producto inválidos.' },
        { status: 400 }
      );
    }

    const db = getDb();
    const [existingCat] = await db
      .select({ id: categories.id })
      .from(categories)
      .where(eq(categories.id, parsed.data.categoryId))
      .limit(1);

    if (!existingCat) {
      return NextResponse.json(
        { error: 'La categoría seleccionada no existe.' },
        { status: 404 }
      );
    }

    const [created] = await db
      .insert(products)
      .values(parsed.data)
      .returning();

    await recordAuditLog({
      userId: auth.session.userId,
      action: 'PRODUCT_CREATED',
      entity: 'products',
      entityId: created.id,
      details: `${created.name} ($${created.priceCop} COP)`,
      ipAddress: extractClientIp(request),
    });

    metric('menu.product_created', 1, { outcome: 'success' });
    return NextResponse.json({ product: created }, { status: 201 });
  } catch (error: unknown) {
    const pgCode =
      typeof error === 'object' && error !== null && 'code' in error
        ? String((error as { code?: unknown }).code)
        : '';
    if (pgCode === '23505') {
      return NextResponse.json(
        { error: 'Ya existe un producto registrado con ese SKU.' },
        { status: 409 }
      );
    }
    console.error('[POST /api/products]', error);
    metric('menu.product_created', 1, { outcome: 'error' });
    return NextResponse.json(
      { error: 'No fue posible crear el producto.' },
      { status: 500 }
    );
  } finally {
    metric('menu.product_create_duration_ms', performance.now() - startedAt);
  }
}
