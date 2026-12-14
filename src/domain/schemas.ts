import { z } from 'zod';
import { MAX_TIP_PERCENT } from './pricing';

const safeMenuImagePath = z
  .string()
  .trim()
  .regex(/^\/images\/menu\/[a-z0-9-]+\.(png|jpg|jpeg|webp)$/i, {
    message: 'La imagen debe ser una ruta local válida dentro de /images/menu/.',
  });

export const loginSchema = z.object({
  email: z.string().trim().email('Correo electrónico inválido.').toLowerCase(),
  password: z.string().min(6, 'La contraseña debe tener al menos 6 caracteres.').max(128),
});

export const createUserSchema = z.object({
  name: z.string().trim().min(2, 'Nombre muy corto.').max(80),
  email: z.string().trim().email('Correo inválido.').toLowerCase().max(120),
  password: z
    .string()
    .min(8, 'La contraseña debe tener al menos 8 caracteres.')
    .max(128)
    .regex(/[A-Z]/, 'Debe incluir al menos una letra mayúscula.')
    .regex(/[0-9]/, 'Debe incluir al menos un número.'),
  role: z.enum(['ADMIN', 'CASHIER', 'WAITER']),
});

export const updateUserSchema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  role: z.enum(['ADMIN', 'CASHIER', 'WAITER']).optional(),
  active: z.boolean().optional(),
  password: z
    .string()
    .min(8)
    .max(128)
    .regex(/[A-Z]/, 'Debe incluir al menos una mayúscula.')
    .regex(/[0-9]/, 'Debe incluir al menos un número.')
    .optional(),
});

export const createProductSchema = z.object({
  categoryId: z.coerce.number().int().positive(),
  sku: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z0-9-]{3,24}$/, 'SKU inválido (use letras, números y guiones).'),
  name: z.string().trim().min(3, 'Nombre mínimo 3 caracteres.').max(90),
  description: z.string().trim().min(10, 'Descripción mínima 10 caracteres.').max(320),
  priceCop: z.coerce.number().int().min(1000, 'Precio mínimo $1.000 COP').max(5000000),
  imageUrl: safeMenuImagePath,
  isAvailable: z.boolean().optional().default(true),
  isFeatured: z.boolean().optional().default(false),
  prepTimeMin: z.coerce.number().int().min(1).max(120).optional().default(12),
});

export const updateProductSchema = z.object({
  categoryId: z.coerce.number().int().positive().optional(),
  name: z.string().trim().min(3).max(90).optional(),
  description: z.string().trim().min(10).max(320).optional(),
  priceCop: z.coerce.number().int().min(1000).max(5000000).optional(),
  imageUrl: safeMenuImagePath.optional(),
  isAvailable: z.boolean().optional(),
  isFeatured: z.boolean().optional(),
  prepTimeMin: z.coerce.number().int().min(1).max(120).optional(),
});

export const updateTableSchema = z.object({
  status: z.enum(['FREE', 'OCCUPIED', 'RESERVED']),
});

export const orderItemInputSchema = z.object({
  productId: z.coerce.number().int().positive(),
  quantity: z.coerce.number().int().min(1).max(50),
  kitchenNotes: z.string().trim().max(160).optional().nullable(),
});

export const createOrderSchema = z.object({
  tableId: z.coerce.number().int().positive().optional().nullable(),
  customerName: z.string().trim().max(80).optional().nullable(),
  serviceType: z.enum(['DINE_IN', 'TAKEOUT', 'DELIVERY']).default('DINE_IN'),
  items: z.array(orderItemInputSchema).min(1, 'Agrega al menos un producto.').max(40),
  tipPercent: z.coerce.number().min(0).max(MAX_TIP_PERCENT).default(10),
  discountCop: z.coerce.number().int().min(0).max(5000000).default(0),
  notes: z.string().trim().max(250).optional().nullable(),
  payImmediately: z.boolean().optional().default(false),
  paymentMethod: z
    .enum(['CASH', 'CARD', 'TRANSFER', 'NEQUI_DAVIPLATA'])
    .optional(),
  amountPaidCop: z.coerce.number().int().min(0).max(50000000).optional(),
});

export const updateOrderSchema = z.object({
  action: z.enum(['UPDATE_STATUS', 'PAY', 'CANCEL']),
  status: z.enum(['PENDING', 'PREPARING', 'READY']).optional(),
  paymentMethod: z
    .enum(['CASH', 'CARD', 'TRANSFER', 'NEQUI_DAVIPLATA'])
    .optional(),
  amountPaidCop: z.coerce.number().int().min(0).max(50000000).optional(),
  tipPercent: z.coerce.number().min(0).max(MAX_TIP_PERCENT).optional(),
  discountCop: z.coerce.number().int().min(0).max(5000000).optional(),
  reason: z.string().trim().max(180).optional(),
});
