import {
  bigint,
  boolean,
  index,
  integer,
  pgEnum,
  pgTable,
  text,
  timestamp,
} from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm';

export const userRoleEnum = pgEnum('user_role', ['ADMIN', 'CASHIER', 'WAITER']);

export const tableStatusEnum = pgEnum('table_status', [
  'FREE',
  'OCCUPIED',
  'RESERVED',
]);

export const serviceTypeEnum = pgEnum('service_type', [
  'DINE_IN',
  'TAKEOUT',
  'DELIVERY',
]);

export const orderStatusEnum = pgEnum('order_status', [
  'PENDING',
  'PREPARING',
  'READY',
  'PAID',
  'CANCELLED',
]);

export const paymentMethodEnum = pgEnum('payment_method', [
  'CASH',
  'CARD',
  'TRANSFER',
  'NEQUI_DAVIPLATA',
]);

export const users = pgTable(
  'users',
  {
    id: bigint('id', { mode: 'number' }).primaryKey().generatedAlwaysAsIdentity(),
    name: text('name').notNull(),
    email: text('email').notNull().unique(),
    passwordHash: text('password_hash').notNull(),
    role: userRoleEnum('role').notNull().default('WAITER'),
    active: boolean('active').notNull().default(true),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index('users_role_active_idx').on(table.role, table.active),
  ]
);

export const categories = pgTable(
  'categories',
  {
    id: bigint('id', { mode: 'number' }).primaryKey().generatedAlwaysAsIdentity(),
    name: text('name').notNull(),
    slug: text('slug').notNull().unique(),
    description: text('description'),
    displayOrder: integer('display_order').notNull().default(0),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index('categories_display_order_idx').on(table.displayOrder),
  ]
);

export const products = pgTable(
  'products',
  {
    id: bigint('id', { mode: 'number' }).primaryKey().generatedAlwaysAsIdentity(),
    categoryId: bigint('category_id', { mode: 'number' })
      .notNull()
      .references(() => categories.id, { onDelete: 'restrict' }),
    sku: text('sku').notNull().unique(),
    name: text('name').notNull(),
    description: text('description').notNull(),
    priceCop: integer('price_cop').notNull(),
    imageUrl: text('image_url').notNull(),
    isAvailable: boolean('is_available').notNull().default(true),
    isFeatured: boolean('is_featured').notNull().default(false),
    prepTimeMin: integer('prep_time_min').notNull().default(12),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index('products_category_id_idx').on(table.categoryId),
    index('products_category_available_idx').on(table.categoryId, table.isAvailable),
  ]
);

export const diningTables = pgTable(
  'dining_tables',
  {
    id: bigint('id', { mode: 'number' }).primaryKey().generatedAlwaysAsIdentity(),
    code: text('code').notNull().unique(),
    name: text('name').notNull(),
    zone: text('zone').notNull(),
    capacity: integer('capacity').notNull().default(4),
    status: tableStatusEnum('status').notNull().default('FREE'),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index('dining_tables_zone_status_idx').on(table.zone, table.status),
  ]
);

export const orders = pgTable(
  'orders',
  {
    id: bigint('id', { mode: 'number' }).primaryKey().generatedAlwaysAsIdentity(),
    orderNumber: text('order_number').notNull().unique(),
    tableId: bigint('table_id', { mode: 'number' }).references(
      () => diningTables.id,
      { onDelete: 'set null' }
    ),
    createdById: bigint('created_by_id', { mode: 'number' })
      .notNull()
      .references(() => users.id, { onDelete: 'restrict' }),
    paidById: bigint('paid_by_id', { mode: 'number' }).references(
      () => users.id,
      { onDelete: 'set null' }
    ),
    customerName: text('customer_name'),
    serviceType: serviceTypeEnum('service_type').notNull().default('DINE_IN'),
    status: orderStatusEnum('status').notNull().default('PENDING'),
    subtotalCop: integer('subtotal_cop').notNull(),
    taxCop: integer('tax_cop').notNull(),
    tipCop: integer('tip_cop').notNull().default(0),
    discountCop: integer('discount_cop').notNull().default(0),
    totalCop: integer('total_cop').notNull(),
    paymentMethod: paymentMethodEnum('payment_method'),
    amountPaidCop: integer('amount_paid_cop').notNull().default(0),
    changeCop: integer('change_cop').notNull().default(0),
    notes: text('notes'),
    paidAt: timestamp('paid_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index('orders_table_id_idx').on(table.tableId),
    index('orders_created_by_id_idx').on(table.createdById),
    index('orders_paid_by_id_idx').on(table.paidById),
    index('orders_status_created_idx').on(table.status, table.createdAt),
    index('orders_created_at_idx').on(table.createdAt),
  ]
);

export const orderItems = pgTable(
  'order_items',
  {
    id: bigint('id', { mode: 'number' }).primaryKey().generatedAlwaysAsIdentity(),
    orderId: bigint('order_id', { mode: 'number' })
      .notNull()
      .references(() => orders.id, { onDelete: 'cascade' }),
    productId: bigint('product_id', { mode: 'number' }).references(
      () => products.id,
      { onDelete: 'set null' }
    ),
    productNameSnapshot: text('product_name_snapshot').notNull(),
    unitPriceCop: integer('unit_price_cop').notNull(),
    quantity: integer('quantity').notNull(),
    lineTotalCop: integer('line_total_cop').notNull(),
    kitchenNotes: text('kitchen_notes'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index('order_items_order_id_idx').on(table.orderId),
    index('order_items_product_id_idx').on(table.productId),
  ]
);

export const auditLogs = pgTable(
  'audit_logs',
  {
    id: bigint('id', { mode: 'number' }).primaryKey().generatedAlwaysAsIdentity(),
    userId: bigint('user_id', { mode: 'number' }).references(() => users.id, {
      onDelete: 'set null',
    }),
    action: text('action').notNull(),
    entity: text('entity').notNull(),
    entityId: text('entity_id'),
    details: text('details'),
    ipAddress: text('ip_address'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index('audit_logs_user_id_idx').on(table.userId),
    index('audit_logs_created_at_idx').on(table.createdAt),
  ]
);

export const categoriesRelations = relations(categories, ({ many }) => ({
  products: many(products),
}));

export const productsRelations = relations(products, ({ one }) => ({
  category: one(categories, {
    fields: [products.categoryId],
    references: [categories.id],
  }),
}));

export const ordersRelations = relations(orders, ({ one, many }) => ({
  table: one(diningTables, {
    fields: [orders.tableId],
    references: [diningTables.id],
  }),
  createdBy: one(users, {
    fields: [orders.createdById],
    references: [users.id],
    relationName: 'ordersCreated',
  }),
  paidBy: one(users, {
    fields: [orders.paidById],
    references: [users.id],
    relationName: 'ordersPaid',
  }),
  items: many(orderItems),
}));

export const orderItemsRelations = relations(orderItems, ({ one }) => ({
  order: one(orders, {
    fields: [orderItems.orderId],
    references: [orders.id],
  }),
  product: one(products, {
    fields: [orderItems.productId],
    references: [products.id],
  }),
}));

export type User = typeof users.$inferSelect;
export type UserRole = (typeof userRoleEnum.enumValues)[number];
export type Category = typeof categories.$inferSelect;
export type Product = typeof products.$inferSelect;
export type DiningTable = typeof diningTables.$inferSelect;
export type TableStatus = (typeof tableStatusEnum.enumValues)[number];
export type ServiceType = (typeof serviceTypeEnum.enumValues)[number];
export type OrderStatus = (typeof orderStatusEnum.enumValues)[number];
export type PaymentMethod = (typeof paymentMethodEnum.enumValues)[number];
export type Order = typeof orders.$inferSelect;
export type OrderItem = typeof orderItems.$inferSelect;
