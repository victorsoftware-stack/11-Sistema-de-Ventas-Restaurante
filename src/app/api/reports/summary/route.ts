import { NextResponse } from 'next/server';
import { desc, eq, inArray } from 'drizzle-orm';
import { metric } from '@vercel/functions';
import { getDb } from '@/infrastructure/db';
import {
  auditLogs,
  categories,
  orderItems,
  orders,
  products,
  users,
} from '@/infrastructure/db/schema';
import { requirePermission } from '@/infrastructure/auth/guards';

export async function GET() {
  const auth = await requirePermission('reports:view');
  if (!auth.ok) return auth.response;

  const startedAt = performance.now();

  try {
    const db = getDb();

    const [paidOrders, activeOrders, allProducts, allCategories] =
      await Promise.all([
        db
          .select()
          .from(orders)
          .where(eq(orders.status, 'PAID'))
          .orderBy(desc(orders.paidAt)),
        db
          .select({ id: orders.id, totalCop: orders.totalCop, status: orders.status })
          .from(orders)
          .where(inArray(orders.status, ['PENDING', 'PREPARING', 'READY'])),
        db.select().from(products),
        db.select().from(categories),
      ]);

    const paidIds = paidOrders.map((o) => o.id);
    const paidItems =
      paidIds.length > 0
        ? await db
            .select()
            .from(orderItems)
            .where(inArray(orderItems.orderId, paidIds))
        : [];

    const totalRevenueCop = paidOrders.reduce((acc, o) => acc + o.totalCop, 0);
    const totalSubtotalCop = paidOrders.reduce((acc, o) => acc + o.subtotalCop, 0);
    const totalTaxCop = paidOrders.reduce((acc, o) => acc + o.taxCop, 0);
    const totalTipCop = paidOrders.reduce((acc, o) => acc + o.tipCop, 0);
    const averageTicketCop =
      paidOrders.length > 0 ? Math.round(totalRevenueCop / paidOrders.length) : 0;

    const activeTotalCop = activeOrders.reduce((acc, o) => acc + o.totalCop, 0);

    // Desglose por método de pago
    const paymentMap = new Map<string, { method: string; count: number; totalCop: number }>();
    for (const o of paidOrders) {
      const m = o.paymentMethod ?? 'CASH';
      const entry = paymentMap.get(m) ?? { method: m, count: 0, totalCop: 0 };
      entry.count += 1;
      entry.totalCop += o.totalCop;
      paymentMap.set(m, entry);
    }

    // Top productos vendidos y ventas por categoría
    const productCatMap = new Map(allProducts.map((p) => [p.id, p.categoryId]));
    const catNameMap = new Map(allCategories.map((c) => [c.id, c.name]));

    const productSales = new Map<
      string,
      { name: string; quantity: number; revenueCop: number }
    >();
    const categorySales = new Map<
      string,
      { category: string; quantity: number; revenueCop: number }
    >();

    for (const item of paidItems) {
      const pEntry = productSales.get(item.productNameSnapshot) ?? {
        name: item.productNameSnapshot,
        quantity: 0,
        revenueCop: 0,
      };
      pEntry.quantity += item.quantity;
      pEntry.revenueCop += item.lineTotalCop;
      productSales.set(item.productNameSnapshot, pEntry);

      const catId = item.productId ? productCatMap.get(item.productId) : undefined;
      const catName = (catId ? catNameMap.get(catId) : null) ?? 'Otros';
      const cEntry = categorySales.get(catName) ?? {
        category: catName,
        quantity: 0,
        revenueCop: 0,
      };
      cEntry.quantity += item.quantity;
      cEntry.revenueCop += item.lineTotalCop;
      categorySales.set(catName, cEntry);
    }

    const topProducts = Array.from(productSales.values())
      .sort((a, b) => b.revenueCop - a.revenueCop)
      .slice(0, 6);

    const salesByCategory = Array.from(categorySales.values()).sort(
      (a, b) => b.revenueCop - a.revenueCop
    );

    const salesByPaymentMethod = Array.from(paymentMap.values()).sort(
      (a, b) => b.totalCop - a.totalCop
    );

    // Solo ADMIN recibe los logs recientes de auditoría de seguridad
    let recentAudit: {
      id: number;
      action: string;
      entity: string;
      details: string | null;
      userName: string;
      createdAt: Date;
    }[] = [];

    if (auth.session.role === 'ADMIN') {
      const [logs, staff] = await Promise.all([
        db.select().from(auditLogs).orderBy(desc(auditLogs.createdAt)).limit(15),
        db.select({ id: users.id, name: users.name }).from(users),
      ]);
      const staffMap = new Map(staff.map((u) => [u.id, u.name]));
      recentAudit = logs.map((l) => ({
        id: l.id,
        action: l.action,
        entity: l.entity,
        details: l.details,
        userName: l.userId ? (staffMap.get(l.userId) ?? 'Sistema') : 'Anónimo',
        createdAt: l.createdAt,
      }));
    }

    metric('reports.summary_generated', 1, { outcome: 'success' });

    return NextResponse.json({
      kpis: {
        totalRevenueCop,
        totalSubtotalCop,
        totalTaxCop,
        totalTipCop,
        paidOrdersCount: paidOrders.length,
        averageTicketCop,
        activeOrdersCount: activeOrders.length,
        activeOrdersTotalCop: activeTotalCop,
      },
      salesByPaymentMethod,
      salesByCategory,
      topProducts,
      recentAudit,
    });
  } catch (error) {
    console.error('[GET /api/reports/summary]', error);
    metric('reports.summary_generated', 1, { outcome: 'error' });
    return NextResponse.json(
      { error: 'Error al generar el resumen de ventas.' },
      { status: 500 }
    );
  } finally {
    metric('reports.summary_duration_ms', performance.now() - startedAt);
  }
}
