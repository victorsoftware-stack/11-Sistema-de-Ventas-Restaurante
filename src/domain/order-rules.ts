import type { OrderStatus } from '@/infrastructure/db/schema';

const ALLOWED_TRANSITIONS: Record<OrderStatus, readonly OrderStatus[]> = {
  PENDING: ['PREPARING', 'READY', 'PAID', 'CANCELLED'],
  PREPARING: ['READY', 'PAID', 'CANCELLED'],
  READY: ['PAID', 'CANCELLED'],
  PAID: [],
  CANCELLED: [],
};

export function canTransitionOrderStatus(
  from: OrderStatus,
  to: OrderStatus
): boolean {
  if (from === to) return true;
  return ALLOWED_TRANSITIONS[from].includes(to);
}

export function isActiveOrderStatus(status: OrderStatus): boolean {
  return status === 'PENDING' || status === 'PREPARING' || status === 'READY';
}

export function generateOrderNumber(date = new Date(), randomSuffix?: string): string {
  const yyyy = date.getUTCFullYear();
  const mm = String(date.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(date.getUTCDate()).padStart(2, '0');
  const suffix =
    randomSuffix ??
    String(Math.floor(1000 + Math.random() * 9000));
  return `BT-${yyyy}${mm}${dd}-${suffix}`;
}

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  PENDING: 'Pendiente',
  PREPARING: 'En preparación',
  READY: 'Listo para servir',
  PAID: 'Pagado',
  CANCELLED: 'Anulado',
};

export const SERVICE_TYPE_LABELS = {
  DINE_IN: 'En Mesa',
  TAKEOUT: 'Para Llevar',
  DELIVERY: 'Domicilio',
} as const;

export const PAYMENT_METHOD_LABELS = {
  CASH: 'Efectivo',
  CARD: 'Tarjeta Débito/Crédito',
  TRANSFER: 'Transferencia Bancaria',
  NEQUI_DAVIPLATA: 'Nequi / Daviplata',
} as const;
