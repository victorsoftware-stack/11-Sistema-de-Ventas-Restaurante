'use client';

import {
  Award,
  Banknote,
  Receipt,
  ShieldAlert,
  TrendingUp,
  Utensils,
} from 'lucide-react';
import type { AuthUser } from '@/types/pos';
import { formatCop } from '@/domain/pricing';
import { PAYMENT_METHOD_LABELS } from '@/domain/order-rules';
import type { PaymentMethod } from '@/infrastructure/db/schema';

export interface ReportsSummaryData {
  kpis: {
    totalRevenueCop: number;
    totalSubtotalCop: number;
    totalTaxCop: number;
    totalTipCop: number;
    paidOrdersCount: number;
    averageTicketCop: number;
    activeOrdersCount: number;
    activeOrdersTotalCop: number;
  };
  salesByPaymentMethod: { method: string; count: number; totalCop: number }[];
  salesByCategory: { category: string; quantity: number; revenueCop: number }[];
  topProducts: { name: string; quantity: number; revenueCop: number }[];
  recentAudit: {
    id: number;
    action: string;
    entity: string;
    details: string | null;
    userName: string;
    createdAt: string;
  }[];
}

interface ReportsClientProps {
  user: AuthUser;
  data: ReportsSummaryData;
}

export function ReportsClient({ user, data }: ReportsClientProps) {
  const maxCategoryRevenue = Math.max(
    1,
    ...data.salesByCategory.map((c) => c.revenueCop)
  );
  const maxPaymentRevenue = Math.max(
    1,
    ...data.salesByPaymentMethod.map((p) => p.totalCop)
  );

  return (
    <div className="p-4 sm:p-6 space-y-6">
      <div>
        <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-slate-950">
          Reportes Financieros & KPIs
        </h1>
        <p className="text-xs sm:text-sm text-stone-500">
          Indicadores reales de facturación en pesos colombianos (COP) · BT Restaurant
        </p>
      </div>

      {/* 4 Tarjetas KPI */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="rounded-2xl bg-zinc-950 text-white p-5 shadow-md">
          <div className="flex items-center justify-between text-zinc-400">
            <span className="text-xs font-bold uppercase tracking-wider">
              Ventas Totales Pagadas
            </span>
            <TrendingUp className="h-4.5 w-4.5 text-orange-400" />
          </div>
          <p className="text-2xl sm:text-3xl font-extrabold font-mono mt-2">
            {formatCop(data.kpis.totalRevenueCop)}
          </p>
          <p className="text-xs text-zinc-400 mt-1">
            {data.kpis.paidOrdersCount} facturas cobradas
          </p>
        </div>

        <div className="rounded-2xl bg-white border border-stone-200 p-5 shadow-2xs">
          <div className="flex items-center justify-between text-stone-500">
            <span className="text-xs font-bold uppercase tracking-wider">
              Ticket Promedio
            </span>
            <Receipt className="h-4.5 w-4.5 text-orange-600" />
          </div>
          <p className="text-2xl sm:text-3xl font-extrabold font-mono text-slate-950 mt-2">
            {formatCop(data.kpis.averageTicketCop)}
          </p>
          <p className="text-xs text-stone-500 mt-1">
            Subtotal neto: {formatCop(data.kpis.totalSubtotalCop)}
          </p>
        </div>

        <div className="rounded-2xl bg-white border border-stone-200 p-5 shadow-2xs">
          <div className="flex items-center justify-between text-stone-500">
            <span className="text-xs font-bold uppercase tracking-wider">
              Impoconsumo + Propinas
            </span>
            <Banknote className="h-4.5 w-4.5 text-emerald-600" />
          </div>
          <p className="text-2xl sm:text-3xl font-extrabold font-mono text-slate-950 mt-2">
            {formatCop(data.kpis.totalTaxCop + data.kpis.totalTipCop)}
          </p>
          <p className="text-xs text-stone-500 mt-1">
            Imp 8%: {formatCop(data.kpis.totalTaxCop)} · Prop:{' '}
            {formatCop(data.kpis.totalTipCop)}
          </p>
        </div>

        <div className="rounded-2xl bg-white border border-stone-200 p-5 shadow-2xs">
          <div className="flex items-center justify-between text-stone-500">
            <span className="text-xs font-bold uppercase tracking-wider">
              En Cocina / Por Cobrar
            </span>
            <Utensils className="h-4.5 w-4.5 text-amber-600" />
          </div>
          <p className="text-2xl sm:text-3xl font-extrabold font-mono text-slate-950 mt-2">
            {formatCop(data.kpis.activeOrdersTotalCop)}
          </p>
          <p className="text-xs text-stone-500 mt-1">
            {data.kpis.activeOrdersCount} mesas / comandas activas
          </p>
        </div>
      </div>

      {/* Gráficos de barras SVG (100% libres de inline styles para CSP estricto) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <section className="rounded-2xl bg-white border border-stone-200 p-5 space-y-4">
          <h2 className="font-extrabold text-base text-slate-950">
            Ingresos por Método de Pago
          </h2>
          {data.salesByPaymentMethod.length === 0 ? (
            <p className="text-xs text-stone-500">Aún no hay ventas cobradas.</p>
          ) : (
            <div className="space-y-3.5">
              {data.salesByPaymentMethod.map((entry) => {
                const pct = Math.max(
                  4,
                  Math.round((entry.totalCop / maxPaymentRevenue) * 100)
                );
                const label =
                  PAYMENT_METHOD_LABELS[entry.method as PaymentMethod] ??
                  entry.method;
                return (
                  <div key={entry.method} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-slate-800">
                        {label} ({entry.count})
                      </span>
                      <span className="font-mono font-extrabold text-slate-950">
                        {formatCop(entry.totalCop)}
                      </span>
                    </div>
                    <svg
                      viewBox="0 0 100 6"
                      preserveAspectRatio="none"
                      className="w-full h-2.5 rounded-full overflow-hidden"
                      aria-hidden="true"
                    >
                      <rect width="100" height="6" className="fill-stone-100" />
                      <rect width={pct} height="6" className="fill-emerald-600" />
                    </svg>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        <section className="rounded-2xl bg-white border border-stone-200 p-5 space-y-4">
          <h2 className="font-extrabold text-base text-slate-950">
            Ventas por Categoría del Menú
          </h2>
          {data.salesByCategory.length === 0 ? (
            <p className="text-xs text-stone-500">Sin datos de categorías.</p>
          ) : (
            <div className="space-y-3.5">
              {data.salesByCategory.map((cat) => {
                const pct = Math.max(
                  4,
                  Math.round((cat.revenueCop / maxCategoryRevenue) * 100)
                );
                return (
                  <div key={cat.category} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-slate-800">
                        {cat.category} ({cat.quantity} uds)
                      </span>
                      <span className="font-mono font-extrabold text-slate-950">
                        {formatCop(cat.revenueCop)}
                      </span>
                    </div>
                    <svg
                      viewBox="0 0 100 6"
                      preserveAspectRatio="none"
                      className="w-full h-2.5 rounded-full overflow-hidden"
                      aria-hidden="true"
                    >
                      <rect width="100" height="6" className="fill-stone-100" />
                      <rect width={pct} height="6" className="fill-orange-600" />
                    </svg>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {/* Top Platillos Más Vendidos */}
      <section className="rounded-2xl bg-white border border-stone-200 p-5 space-y-4">
        <div className="flex items-center gap-2">
          <Award className="h-5 w-5 text-orange-600" />
          <h2 className="font-extrabold text-base text-slate-950">
            Platillos Más Vendidos
          </h2>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-stone-200 text-stone-500 uppercase text-[10px]">
                <th className="py-2.5 pr-4">#</th>
                <th className="py-2.5 pr-4">Platillo</th>
                <th className="py-2.5 pr-4 text-right">Unidades</th>
                <th className="py-2.5 text-right">Ingresos COP</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {data.topProducts.map((p, idx) => (
                <tr key={p.name}>
                  <td className="py-3 pr-4 font-mono font-bold text-orange-600">
                    0{idx + 1}
                  </td>
                  <td className="py-3 pr-4 font-bold text-slate-900">{p.name}</td>
                  <td className="py-3 pr-4 text-right font-mono font-semibold text-stone-700">
                    {p.quantity}
                  </td>
                  <td className="py-3 text-right font-mono font-extrabold text-slate-950">
                    {formatCop(p.revenueCop)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Bitácora de Auditoría de Seguridad (Solo ADMIN) */}
      {user.role === 'ADMIN' && (
        <section className="rounded-2xl bg-white border border-stone-200 p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <ShieldAlert className="h-5 w-5 text-indigo-600" />
              <h2 className="font-extrabold text-base text-slate-950">
                Bitácora de Auditoría y Seguridad (Solo Administrador)
              </h2>
            </div>
            <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200">
              OWASP Logging
            </span>
          </div>

          <div className="space-y-2">
            {data.recentAudit.length === 0 ? (
              <p className="text-xs text-stone-500">
                Sin eventos de auditoría registrados aún.
              </p>
            ) : (
              data.recentAudit.map((log) => (
                <div
                  key={log.id}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 rounded-xl bg-stone-50 border border-stone-200/80 px-3.5 py-2.5 text-xs"
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono font-bold text-[11px] px-2 py-0.5 rounded bg-zinc-900 text-white">
                      {log.action}
                    </span>
                    <span className="font-semibold text-slate-800">
                      {log.userName}
                    </span>
                    {log.details && (
                      <span className="text-stone-600">{log.details}</span>
                    )}
                  </div>
                  <span className="text-[11px] font-mono text-stone-400 shrink-0">
                    {new Date(log.createdAt).toLocaleString('es-CO', {
                      dateStyle: 'short',
                      timeStyle: 'short',
                    })}
                  </span>
                </div>
              ))
            )}
          </div>
        </section>
      )}
    </div>
  );
}
