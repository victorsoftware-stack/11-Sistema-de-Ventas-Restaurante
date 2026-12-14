import { describe, expect, it } from 'vitest';
import {
  calculateCashChange,
  calculateOrderTotals,
  formatCop,
  IMPOCONSUMO_RATE,
} from '@/domain/pricing';

describe('Domain Pricing (Colombia - COP)', () => {
  it('calcula subtotal, Impoconsumo 8%, propina 10% y total exacto en COP', () => {
    const result = calculateOrderTotals({
      items: [
        { unitPriceCop: 42000, quantity: 2 }, // 84.000
        { unitPriceCop: 14000, quantity: 1 }, // 14.000
      ],
      tipPercent: 10,
      discountCop: 0,
    });

    expect(result.subtotalCop).toBe(98000);
    expect(result.taxableBaseCop).toBe(98000);
    expect(result.taxCop).toBe(Math.round(98000 * IMPOCONSUMO_RATE)); // 7.840
    expect(result.tipCop).toBe(9800);
    expect(result.totalCop).toBe(98000 + 7840 + 9800);
  });

  it('aplica descuento antes de impuestos y propina', () => {
    const result = calculateOrderTotals({
      items: [{ unitPriceCop: 50000, quantity: 2 }], // 100.000
      tipPercent: 10,
      discountCop: 20000,
    });

    expect(result.taxableBaseCop).toBe(80000);
    expect(result.taxCop).toBe(6400);
    expect(result.tipCop).toBe(8000);
    expect(result.totalCop).toBe(94400);
  });

  it('rechaza listas vacías, descuentos superiores al subtotal o propinas fuera de rango', () => {
    expect(() => calculateOrderTotals({ items: [] })).toThrow();
    expect(() =>
      calculateOrderTotals({
        items: [{ unitPriceCop: 10000, quantity: 1 }],
        discountCop: 15000,
      })
    ).toThrow();
    expect(() =>
      calculateOrderTotals({
        items: [{ unitPriceCop: 10000, quantity: 1 }],
        tipPercent: 40,
      })
    ).toThrow();
  });

  it('calcula vueltas en efectivo y rechaza montos insuficientes', () => {
    expect(calculateCashChange(87500, 100000)).toBe(12500);
    expect(calculateCashChange(50000, 50000)).toBe(0);
    expect(() => calculateCashChange(50000, 49000)).toThrow();
  });

  it('formatea pesos colombianos sin decimales con separador de miles', () => {
    expect(formatCop(42000)).toBe('$42.000');
    expect(formatCop(1250500)).toBe('$1.250.500');
    expect(formatCop(0)).toBe('$0');
    expect(formatCop(-5000)).toBe('-$5.000');
  });
});
