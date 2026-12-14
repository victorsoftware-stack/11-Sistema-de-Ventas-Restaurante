import { describe, expect, it } from 'vitest';
import { hasPermission } from '@/domain/rbac';
import { canTransitionOrderStatus, generateOrderNumber } from '@/domain/order-rules';
import {
  createOrderSchema,
  createProductSchema,
  createUserSchema,
} from '@/domain/schemas';

describe('RBAC Permissions Matrix (ADMIN / CASHIER / WAITER)', () => {
  it('ADMIN tiene todos los permisos críticos', () => {
    expect(hasPermission('ADMIN', 'users:manage')).toBe(true);
    expect(hasPermission('ADMIN', 'menu:manage')).toBe(true);
    expect(hasPermission('ADMIN', 'pos:order:pay')).toBe(true);
    expect(hasPermission('ADMIN', 'reports:view')).toBe(true);
    expect(hasPermission('ADMIN', 'audit:view')).toBe(true);
  });

  it('CASHIER puede cobrar y ver reportes pero NO administrar usuarios ni menú', () => {
    expect(hasPermission('CASHIER', 'pos:order:pay')).toBe(true);
    expect(hasPermission('CASHIER', 'pos:order:cancel')).toBe(true);
    expect(hasPermission('CASHIER', 'reports:view')).toBe(true);
    expect(hasPermission('CASHIER', 'users:manage')).toBe(false);
    expect(hasPermission('CASHIER', 'menu:manage')).toBe(false);
    expect(hasPermission('CASHIER', 'audit:view')).toBe(false);
  });

  it('WAITER puede crear comandas y mover cocina, pero NO cobrar ni anular ni ver reportes', () => {
    expect(hasPermission('WAITER', 'pos:order:create')).toBe(true);
    expect(hasPermission('WAITER', 'kitchen:update_status')).toBe(true);
    expect(hasPermission('WAITER', 'pos:order:pay')).toBe(false);
    expect(hasPermission('WAITER', 'pos:order:cancel')).toBe(false);
    expect(hasPermission('WAITER', 'reports:view')).toBe(false);
    expect(hasPermission('WAITER', 'users:manage')).toBe(false);
  });
});

describe('Order State Machine', () => {
  it('permite flujo normal PENDING -> PREPARING -> READY -> PAID', () => {
    expect(canTransitionOrderStatus('PENDING', 'PREPARING')).toBe(true);
    expect(canTransitionOrderStatus('PREPARING', 'READY')).toBe(true);
    expect(canTransitionOrderStatus('READY', 'PAID')).toBe(true);
  });

  it('bloquea cambios sobre órdenes ya PAID o CANCELLED', () => {
    expect(canTransitionOrderStatus('PAID', 'CANCELLED')).toBe(false);
    expect(canTransitionOrderStatus('PAID', 'PENDING')).toBe(false);
    expect(canTransitionOrderStatus('CANCELLED', 'PAID')).toBe(false);
  });

  it('genera folios BT con formato estándar', () => {
    const folio = generateOrderNumber(new Date('2026-12-14T10:00:00Z'), '4321');
    expect(folio).toBe('BT-20261214-4321');
  });
});

describe('Security Input Validation Schemas (Zod)', () => {
  it('bloquea URLs de imagen externas o XSS en creación de productos', () => {
    const xssImage = createProductSchema.safeParse({
      categoryId: 1,
      sku: 'BT-XSS-01',
      name: 'Plato de Prueba',
      description: 'Descripción suficientemente larga para validación.',
      priceCop: 25000,
      imageUrl: 'javascript:alert(1)',
    });
    expect(xssImage.success).toBe(false);

    const externalImage = createProductSchema.safeParse({
      categoryId: 1,
      sku: 'BT-EXT-01',
      name: 'Plato Externo',
      description: 'Descripción suficientemente larga para validación.',
      priceCop: 25000,
      imageUrl: 'https://evil.example.com/pixel.png',
    });
    expect(externalImage.success).toBe(false);

    const validProduct = createProductSchema.safeParse({
      categoryId: 1,
      sku: 'BT-OK-01',
      name: 'Cazuela BT',
      description: 'Deliciosa cazuela colombiana con mariscos frescos.',
      priceCop: 48000,
      imageUrl: '/images/menu/bandeja-bt.jpg',
    });
    expect(validProduct.success).toBe(true);
  });

  it('exige contraseñas fuertes al crear usuarios', () => {
    const weak = createUserSchema.safeParse({
      name: 'Juan Mesero',
      email: 'juan@btrestaurant.co',
      password: 'password',
      role: 'WAITER',
    });
    expect(weak.success).toBe(false);

    const strong = createUserSchema.safeParse({
      name: 'Juan Mesero',
      email: 'juan@btrestaurant.co',
      password: 'Mesero2026!',
      role: 'WAITER',
    });
    expect(strong.success).toBe(true);
  });

  it('rechaza cantidades negativas o cero en órdenes', () => {
    const invalidOrder = createOrderSchema.safeParse({
      serviceType: 'TAKEOUT',
      items: [{ productId: 1, quantity: -2 }],
    });
    expect(invalidOrder.success).toBe(false);
  });
});
