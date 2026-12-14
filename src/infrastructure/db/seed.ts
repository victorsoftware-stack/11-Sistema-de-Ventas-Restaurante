import bcrypt from 'bcryptjs';
import { eq } from 'drizzle-orm';
import { getDb } from './index';
import {
  categories,
  diningTables,
  orderItems,
  orders,
  products,
  users,
} from './schema';
import { calculateOrderTotals } from '@/domain/pricing';

async function seed() {
  const db = getDb();
  console.log('🌱 Iniciando seed de BT Restaurant en Neon Postgres...');

  // 1. Usuarios con roles reales (Admin, Cajero, Mesero)
  const defaultPasswordHash = await bcrypt.hash('BtRest2026!', 10);

  const seedUsers = [
    {
      name: 'Víctor González',
      email: 'admin@btrestaurant.co',
      passwordHash: defaultPasswordHash,
      role: 'ADMIN' as const,
      active: true,
    },
    {
      name: 'Camila Rojas',
      email: 'cajero@btrestaurant.co',
      passwordHash: defaultPasswordHash,
      role: 'CASHIER' as const,
      active: true,
    },
    {
      name: 'Andrés Morales',
      email: 'mesero@btrestaurant.co',
      passwordHash: defaultPasswordHash,
      role: 'WAITER' as const,
      active: true,
    },
  ];

  for (const u of seedUsers) {
    await db
      .insert(users)
      .values(u)
      .onConflictDoUpdate({
        target: users.email,
        set: {
          name: u.name,
          role: u.role,
          active: u.active,
        },
      });
  }

  const allUsers = await db.select().from(users);
  const adminUser = allUsers.find((u) => u.email === 'admin@btrestaurant.co')!;
  const cashierUser = allUsers.find((u) => u.email === 'cajero@btrestaurant.co')!;
  const waiterUser = allUsers.find((u) => u.email === 'mesero@btrestaurant.co')!;
  console.log(`✓ ${allUsers.length} usuarios configurados (ADMIN, CASHIER, WAITER)`);

  // 2. Categorías gastronómicas
  const seedCategories = [
    {
      name: 'Entradas',
      slug: 'entradas',
      description: 'Para abrir el apetito y compartir en la mesa',
      displayOrder: 1,
    },
    {
      name: 'Platos Fuertes',
      slug: 'platos-fuertes',
      description: 'Especialidades de la casa con ingredientes colombianos',
      displayOrder: 2,
    },
    {
      name: 'Hamburguesas & Grill',
      slug: 'hamburguesas-grill',
      description: 'Cortes al carbón, costillas ahumadas y smash burgers',
      displayOrder: 3,
    },
    {
      name: 'Bebidas Artesanales',
      slug: 'bebidas',
      description: 'Limonadas frappé, jugos naturales y café de origen',
      displayOrder: 4,
    },
    {
      name: 'Postres',
      slug: 'postres',
      description: 'Repostería artesanal para cerrar con broche de oro',
      displayOrder: 5,
    },
  ];

  for (const cat of seedCategories) {
    await db
      .insert(categories)
      .values(cat)
      .onConflictDoUpdate({
        target: categories.slug,
        set: {
          name: cat.name,
          description: cat.description,
          displayOrder: cat.displayOrder,
        },
      });
  }

  const allCategories = await db.select().from(categories);
  const catBySlug = new Map(allCategories.map((c) => [c.slug, c.id]));
  console.log(`✓ ${allCategories.length} categorías listas`);

  // 3. Productos con precios realistas en COP y fotografías reales locales
  const seedProducts = [
    // Entradas
    {
      categorySlug: 'entradas',
      sku: 'BT-ENT-01',
      name: 'Empanadas Criollas x4',
      description:
        'Cuatro empanadas doradas de maíz rellenas de carne desmechada y papa criolla, acompañadas de ají cilantro y limón.',
      priceCop: 16000,
      imageUrl: '/images/menu/empanadas-criollas.jpg',
      prepTimeMin: 8,
      isFeatured: true,
    },
    {
      categorySlug: 'entradas',
      sku: 'BT-ENT-02',
      name: 'Patacones con Hogao y Guacamole',
      description:
        'Patacones crocantes de plátano verde coronados con hogao tradicional, guacamole fresco y queso costeño rallado.',
      priceCop: 19000,
      imageUrl: '/images/menu/patacones-hogao.jpg',
      prepTimeMin: 10,
      isFeatured: false,
    },
    {
      categorySlug: 'entradas',
      sku: 'BT-ENT-03',
      name: 'Chicharrón Crocante en Guacamole',
      description:
        'Trozos de chicharrón carnudo súper crocante sobre cama de guacamole artesanal con arepitas amarillas asadas.',
      priceCop: 26000,
      imageUrl: '/images/menu/chicharron-crocante.jpg',
      prepTimeMin: 12,
      isFeatured: true,
    },
    // Platos Fuertes
    {
      categorySlug: 'platos-fuertes',
      sku: 'BT-FUE-01',
      name: 'Bandeja BT Especial',
      description:
        'Nuestra versión bistró con carne a la parrilla, chicharrón, fríjoles antioqueños, arroz, maduro, huevo, arepa y aguacate.',
      priceCop: 42000,
      imageUrl: '/images/menu/bandeja-bt.jpg',
      prepTimeMin: 18,
      isFeatured: true,
    },
    {
      categorySlug: 'platos-fuertes',
      sku: 'BT-FUE-02',
      name: 'Lomo Fino a la Pimienta',
      description:
        '250g de lomo de res a la brasa en salsa cremosa de pimienta negra, puré rústico de papa criolla y vegetales salteados.',
      priceCop: 58000,
      imageUrl: '/images/menu/lomo-pimienta.jpg',
      prepTimeMin: 20,
      isFeatured: true,
    },
    {
      categorySlug: 'platos-fuertes',
      sku: 'BT-FUE-03',
      name: 'Salmón Sellado en Maracuyá',
      description:
        'Filete de salmón noruego con piel crocante, glaseado cítrico de maracuyá colombiano, arroz con coco y espárragos.',
      priceCop: 54000,
      imageUrl: '/images/menu/salmon-maracuya.jpg',
      prepTimeMin: 18,
      isFeatured: true,
    },
    {
      categorySlug: 'platos-fuertes',
      sku: 'BT-FUE-04',
      name: 'Pechuga a la Parrilla Chimichurri',
      description:
        'Pechuga de pollo marinada en hierbas al carbón con chimichurri fresco, cascos de papa rústica y ensalada verde.',
      priceCop: 36000,
      imageUrl: '/images/menu/pechuga-parrilla.jpg',
      prepTimeMin: 15,
      isFeatured: false,
    },
    // Hamburguesas & Grill
    {
      categorySlug: 'hamburguesas-grill',
      sku: 'BT-GRL-01',
      name: 'BT Double Smash Burger',
      description:
        'Doble carne Angus artesanal smash, queso cheddar fundido, tocineta ahumada, cebolla caramelizada en brioche y papas.',
      priceCop: 32000,
      imageUrl: '/images/menu/burger-bt-doble.jpg',
      prepTimeMin: 14,
      isFeatured: true,
    },
    {
      categorySlug: 'hamburguesas-grill',
      sku: 'BT-GRL-02',
      name: 'Costillas BBQ Café & Panela',
      description:
        '450g de costillas de cerdo a fuego lento en BBQ de café colombiano, acompañadas de mazorca asada y papa criolla.',
      priceCop: 49000,
      imageUrl: '/images/menu/costillas-bbq.jpg',
      prepTimeMin: 20,
      isFeatured: true,
    },
    {
      categorySlug: 'hamburguesas-grill',
      sku: 'BT-GRL-03',
      name: 'Churrasco Argentino 300g',
      description:
        'Corte jugoso de chatas al carbón con mantequilla de ajo, chimichurri de la casa, arepa con queso y ensalada criolla.',
      priceCop: 52000,
      imageUrl: '/images/menu/churrasco-300g.jpg',
      prepTimeMin: 18,
      isFeatured: false,
    },
    // Bebidas Artesanales
    {
      categorySlug: 'bebidas',
      sku: 'BT-BEB-01',
      name: 'Limonada de Coco Cremosa',
      description:
        'Mezcla frappé refrescante de crema de coco natural y limón tahití recién exprimido con borde de coco tostado.',
      priceCop: 14000,
      imageUrl: '/images/menu/limonada-coco.jpg',
      prepTimeMin: 4,
      isFeatured: true,
    },
    {
      categorySlug: 'bebidas',
      sku: 'BT-BEB-02',
      name: 'Limonada Cerezada Natural',
      description:
        'Limonada frappé con cerezas dulces, limón fresco y hojas de hierbabuena orgánica.',
      priceCop: 13000,
      imageUrl: '/images/menu/limonada-cerezada.jpg',
      prepTimeMin: 4,
      isFeatured: false,
    },
    {
      categorySlug: 'bebidas',
      sku: 'BT-BEB-03',
      name: 'Jugo Natural de Lulo',
      description:
        'Pulpa 100% natural de lulo colombiano batido al instante con hielo frappé.',
      priceCop: 10000,
      imageUrl: '/images/menu/jugo-lulo.jpg',
      prepTimeMin: 4,
      isFeatured: false,
    },
    {
      categorySlug: 'bebidas',
      sku: 'BT-BEB-04',
      name: 'Capuccino Café de Origen',
      description:
        'Espresso doble de café de especialidad del Eje Cafetero con leche vaporizada cremosa y arte latte.',
      priceCop: 9500,
      imageUrl: '/images/menu/cafe-origen.jpg',
      prepTimeMin: 5,
      isFeatured: false,
    },
    // Postres
    {
      categorySlug: 'postres',
      sku: 'BT-POS-01',
      name: 'Cheesecake de Frutos Rojos',
      description:
        'Tarta cremosa de queso horneada sobre galleta crocante con coulis artesanal de mora, fresa y arándanos.',
      priceCop: 18000,
      imageUrl: '/images/menu/cheesecake-frutos-rojos.jpg',
      prepTimeMin: 5,
      isFeatured: true,
    },
    {
      categorySlug: 'postres',
      sku: 'BT-POS-02',
      name: 'Brownie Tibio con Helado',
      description:
        'Brownie artesanal 70% cacao colombiano tibio con helado de vainilla de Madagascar y salsa de arequipe.',
      priceCop: 17000,
      imageUrl: '/images/menu/brownie-helado.jpg',
      prepTimeMin: 6,
      isFeatured: false,
    },
  ];

  for (const p of seedProducts) {
    const categoryId = catBySlug.get(p.categorySlug)!;
    await db
      .insert(products)
      .values({
        categoryId,
        sku: p.sku,
        name: p.name,
        description: p.description,
        priceCop: p.priceCop,
        imageUrl: p.imageUrl,
        prepTimeMin: p.prepTimeMin,
        isFeatured: p.isFeatured,
        isAvailable: true,
      })
      .onConflictDoUpdate({
        target: products.sku,
        set: {
          categoryId,
          name: p.name,
          description: p.description,
          priceCop: p.priceCop,
          imageUrl: p.imageUrl,
          prepTimeMin: p.prepTimeMin,
          isFeatured: p.isFeatured,
        },
      });
  }

  const allProducts = await db.select().from(products);
  const prodBySku = new Map(allProducts.map((p) => [p.sku, p]));
  console.log(`✓ ${allProducts.length} platillos con precios reales COP cargados`);

  // 4. Mesas del restaurante
  const seedTables = [
    { code: 'M-01', name: 'Mesa 1', zone: 'Salón Principal', capacity: 4, status: 'FREE' as const },
    { code: 'M-02', name: 'Mesa 2', zone: 'Salón Principal', capacity: 4, status: 'OCCUPIED' as const },
    { code: 'M-03', name: 'Mesa 3', zone: 'Salón Principal', capacity: 6, status: 'FREE' as const },
    { code: 'M-04', name: 'Mesa 4', zone: 'Salón Principal', capacity: 2, status: 'RESERVED' as const },
    { code: 'M-05', name: 'Mesa 5', zone: 'Salón Principal', capacity: 4, status: 'FREE' as const },
    { code: 'M-06', name: 'Mesa 6', zone: 'Salón Principal', capacity: 8, status: 'FREE' as const },
    { code: 'T-01', name: 'Terraza 1', zone: 'Terraza', capacity: 4, status: 'OCCUPIED' as const },
    { code: 'T-02', name: 'Terraza 2', zone: 'Terraza', capacity: 4, status: 'FREE' as const },
    { code: 'T-03', name: 'Terraza 3', zone: 'Terraza', capacity: 6, status: 'FREE' as const },
    { code: 'B-01', name: 'Barra 1', zone: 'Barra', capacity: 2, status: 'FREE' as const },
    { code: 'B-02', name: 'Barra 2', zone: 'Barra', capacity: 2, status: 'FREE' as const },
  ];

  for (const t of seedTables) {
    await db
      .insert(diningTables)
      .values(t)
      .onConflictDoUpdate({
        target: diningTables.code,
        set: {
          name: t.name,
          zone: t.zone,
          capacity: t.capacity,
        },
      });
  }

  const allTables = await db.select().from(diningTables);
  const tableByCode = new Map(allTables.map((t) => [t.code, t]));
  console.log(`✓ ${allTables.length} mesas configuradas`);

  // 5. Órdenes iniciales realistas (solo si no existen órdenes aún)
  const existingOrders = await db.select({ id: orders.id }).from(orders).limit(1);
  if (existingOrders.length === 0) {
    const now = new Date();
    const hoursAgo = (h: number) => new Date(now.getTime() - h * 60 * 60 * 1000);

    const demoOrders = [
      {
        orderNumber: 'BT-20261214-1001',
        tableCode: 'M-01',
        createdById: waiterUser.id,
        paidById: cashierUser.id,
        customerName: 'Familia Restrepo',
        serviceType: 'DINE_IN' as const,
        status: 'PAID' as const,
        paymentMethod: 'CARD' as const,
        tipPercent: 10,
        createdAt: hoursAgo(5),
        items: [
          { sku: 'BT-ENT-01', qty: 1, notes: 'Ají aparte' },
          { sku: 'BT-FUE-01', qty: 2, notes: 'Carne término medio' },
          { sku: 'BT-BEB-01', qty: 2, notes: '' },
          { sku: 'BT-POS-01', qty: 1, notes: '' },
        ],
      },
      {
        orderNumber: 'BT-20261214-1002',
        tableCode: 'T-02',
        createdById: waiterUser.id,
        paidById: cashierUser.id,
        customerName: 'Laura Méndez',
        serviceType: 'DINE_IN' as const,
        status: 'PAID' as const,
        paymentMethod: 'NEQUI_DAVIPLATA' as const,
        tipPercent: 10,
        createdAt: hoursAgo(3),
        items: [
          { sku: 'BT-FUE-03', qty: 1, notes: 'Sin espárragos' },
          { sku: 'BT-GRL-01', qty: 1, notes: 'Sin cebolla' },
          { sku: 'BT-BEB-02', qty: 2, notes: '' },
        ],
      },
      {
        orderNumber: 'BT-20261214-1003',
        tableCode: null,
        createdById: cashierUser.id,
        paidById: cashierUser.id,
        customerName: 'Carlos Ospina',
        serviceType: 'TAKEOUT' as const,
        status: 'PAID' as const,
        paymentMethod: 'CASH' as const,
        tipPercent: 0,
        createdAt: hoursAgo(2),
        items: [
          { sku: 'BT-GRL-02', qty: 1, notes: 'Salsa BBQ extra' },
          { sku: 'BT-ENT-03', qty: 1, notes: '' },
          { sku: 'BT-BEB-03', qty: 2, notes: 'Bajo en azúcar' },
        ],
      },
      {
        orderNumber: 'BT-20261214-1004',
        tableCode: 'M-03',
        createdById: adminUser.id,
        paidById: adminUser.id,
        customerName: 'Mesa Corporativa Bancolombia',
        serviceType: 'DINE_IN' as const,
        status: 'PAID' as const,
        paymentMethod: 'TRANSFER' as const,
        tipPercent: 10,
        createdAt: hoursAgo(1.5),
        items: [
          { sku: 'BT-FUE-02', qty: 2, notes: 'Término 3/4' },
          { sku: 'BT-GRL-03', qty: 1, notes: '' },
          { sku: 'BT-BEB-04', qty: 3, notes: '' },
          { sku: 'BT-POS-02', qty: 2, notes: '' },
        ],
      },
      {
        orderNumber: 'BT-20261214-1005',
        tableCode: 'M-02',
        createdById: waiterUser.id,
        paidById: null,
        customerName: 'Sofía Vargas',
        serviceType: 'DINE_IN' as const,
        status: 'PREPARING' as const,
        paymentMethod: null,
        tipPercent: 10,
        createdAt: hoursAgo(0.4),
        items: [
          { sku: 'BT-ENT-02', qty: 1, notes: '' },
          { sku: 'BT-GRL-01', qty: 2, notes: 'Una sin tocineta' },
          { sku: 'BT-BEB-01', qty: 2, notes: '' },
        ],
      },
      {
        orderNumber: 'BT-20261214-1006',
        tableCode: 'T-01',
        createdById: waiterUser.id,
        paidById: null,
        customerName: 'Julián Torres',
        serviceType: 'DINE_IN' as const,
        status: 'READY' as const,
        paymentMethod: null,
        tipPercent: 10,
        createdAt: hoursAgo(0.2),
        items: [
          { sku: 'BT-FUE-04', qty: 1, notes: '' },
          { sku: 'BT-FUE-02', qty: 1, notes: 'Bien asado' },
          { sku: 'BT-BEB-02', qty: 1, notes: '' },
          { sku: 'BT-BEB-03', qty: 1, notes: '' },
        ],
      },
    ];

    for (const d of demoOrders) {
      const resolvedItems = d.items.map((it) => {
        const prod = prodBySku.get(it.sku)!;
        return {
          productId: prod.id,
          productNameSnapshot: prod.name,
          unitPriceCop: prod.priceCop,
          quantity: it.qty,
          lineTotalCop: prod.priceCop * it.qty,
          kitchenNotes: it.notes || null,
        };
      });

      const totals = calculateOrderTotals({
        items: resolvedItems.map((i) => ({
          unitPriceCop: i.unitPriceCop,
          quantity: i.quantity,
        })),
        tipPercent: d.tipPercent,
        discountCop: 0,
      });

      const table = d.tableCode ? tableByCode.get(d.tableCode) : null;
      const isPaid = d.status === 'PAID';
      const amountPaid = isPaid
        ? d.paymentMethod === 'CASH'
          ? Math.ceil(totals.totalCop / 10000) * 10000
          : totals.totalCop
        : 0;
      const changeCop = isPaid ? amountPaid - totals.totalCop : 0;

      const [createdOrder] = await db
        .insert(orders)
        .values({
          orderNumber: d.orderNumber,
          tableId: table ? table.id : null,
          createdById: d.createdById,
          paidById: d.paidById,
          customerName: d.customerName,
          serviceType: d.serviceType,
          status: d.status,
          subtotalCop: totals.subtotalCop,
          taxCop: totals.taxCop,
          tipCop: totals.tipCop,
          discountCop: totals.discountCop,
          totalCop: totals.totalCop,
          paymentMethod: d.paymentMethod,
          amountPaidCop: amountPaid,
          changeCop,
          paidAt: isPaid ? d.createdAt : null,
          createdAt: d.createdAt,
          updatedAt: d.createdAt,
        })
        .returning();

      await db.insert(orderItems).values(
        resolvedItems.map((ri) => ({
          orderId: createdOrder.id,
          ...ri,
        }))
      );

      if (!isPaid && table) {
        await db
          .update(diningTables)
          .set({ status: 'OCCUPIED', updatedAt: new Date() })
          .where(eq(diningTables.id, table.id));
      }
    }
    console.log(`✓ ${demoOrders.length} órdenes iniciales (4 pagadas + 2 activas en cocina) creadas`);
  }

  console.log('🎉 Seed de BT Restaurant completado con éxito.');
}

seed()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error('❌ Error ejecutando seed:', err);
    process.exit(1);
  });
