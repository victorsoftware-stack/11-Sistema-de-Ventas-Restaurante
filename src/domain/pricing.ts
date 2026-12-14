/**
 * Reglas financieras puras para BT Restaurant (Colombia - COP).
 * Todos los valores monetarios se operan en pesos colombianos enteros (sin decimales)
 * para evitar imprecisiones de punto flotante.
 */

export const IMPOCONSUMO_RATE = 0.08; // 8% Impuesto Nacional al Consumo en Colombia
export const DEFAULT_TIP_PERCENT = 10; // 10% propina voluntaria sugerida
export const MAX_TIP_PERCENT = 25;

export interface PricedLineInput {
  unitPriceCop: number;
  quantity: number;
}

export interface OrderTotalsInput {
  items: PricedLineInput[];
  tipPercent?: number;
  discountCop?: number;
}

export interface OrderTotalsResult {
  subtotalCop: number;
  discountCop: number;
  taxableBaseCop: number;
  taxCop: number;
  tipCop: number;
  totalCop: number;
}

export function calculateOrderTotals(input: OrderTotalsInput): OrderTotalsResult {
  if (!input.items.length) {
    throw new Error('La orden debe contener al menos un producto.');
  }

  let subtotalCop = 0;
  for (const item of input.items) {
    if (!Number.isInteger(item.unitPriceCop) || item.unitPriceCop < 0) {
      throw new Error('El precio unitario debe ser un entero positivo en COP.');
    }
    if (!Number.isInteger(item.quantity) || item.quantity <= 0) {
      throw new Error('La cantidad de cada producto debe ser un entero mayor a 0.');
    }
    subtotalCop += item.unitPriceCop * item.quantity;
  }

  const discountCop = Math.round(input.discountCop ?? 0);
  if (discountCop < 0 || discountCop > subtotalCop) {
    throw new Error('El descuento no puede ser negativo ni superar el subtotal.');
  }

  const tipPercent = input.tipPercent ?? 0;
  if (tipPercent < 0 || tipPercent > MAX_TIP_PERCENT) {
    throw new Error(`La propina debe estar entre 0% y ${MAX_TIP_PERCENT}%.`);
  }

  const taxableBaseCop = subtotalCop - discountCop;
  const taxCop = Math.round(taxableBaseCop * IMPOCONSUMO_RATE);
  const tipCop = Math.round(taxableBaseCop * (tipPercent / 100));
  const totalCop = taxableBaseCop + taxCop + tipCop;

  return {
    subtotalCop,
    discountCop,
    taxableBaseCop,
    taxCop,
    tipCop,
    totalCop,
  };
}

export function calculateCashChange(totalCop: number, amountPaidCop: number): number {
  if (!Number.isInteger(totalCop) || totalCop < 0) {
    throw new Error('Total inválido.');
  }
  if (!Number.isInteger(amountPaidCop) || amountPaidCop < totalCop) {
    throw new Error('El monto recibido es insuficiente para cubrir el total.');
  }
  return amountPaidCop - totalCop;
}

export function formatCop(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.round(amount) : 0;
  const sign = safe < 0 ? '-' : '';
  const abs = Math.abs(safe).toString();
  const formatted = abs.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return `${sign}$${formatted}`;
}
