'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
  CheckCircle2,
  CreditCard,
  PlusCircle,
  RefreshCw,
  Users,
} from 'lucide-react';
import type { AuthUser, DiningTableDto, OrderDto } from '@/types/pos';
import type { TableStatus } from '@/infrastructure/db/schema';
import { formatCop } from '@/domain/pricing';
import { ORDER_STATUS_LABELS } from '@/domain/order-rules';
import { hasPermission } from '@/domain/rbac';
import { usePreferences } from './PreferencesProvider';
import { PaymentModal } from './PaymentModal';
import { ReceiptModal } from './ReceiptModal';

interface TablesClientProps {
  user: AuthUser;
  initialTables: DiningTableDto[];
}

const STATUS_META: Record<
  TableStatus,
  { label: string; badge: string; cardBorder: string }
> = {
  FREE: {
    label: 'Libre',
    badge: 'bg-emerald-100 text-emerald-800 border-emerald-200',
    cardBorder: 'border-emerald-200 hover:border-emerald-400',
  },
  OCCUPIED: {
    label: 'Ocupada',
    badge: 'bg-red-100 text-red-800 border-red-200',
    cardBorder: 'border-red-200 hover:border-red-400',
  },
  RESERVED: {
    label: 'Reservada',
    badge: 'bg-amber-100 text-amber-800 border-amber-200',
    cardBorder: 'border-amber-200 hover:border-amber-400',
  },
};

export function TablesClient({ user, initialTables }: TablesClientProps) {
  const { t } = usePreferences();
  const [tables, setTables] = useState<DiningTableDto[]>(initialTables);
  const [zoneFilter, setZoneFilter] = useState<string>('ALL');
  const [loadingId, setLoadingId] = useState<number | null>(null);
  const [payingTable, setPayingTable] = useState<DiningTableDto | null>(null);
  const [paying, setPaying] = useState(false);
  const [payError, setPayError] = useState<string | null>(null);
  const [receiptOrder, setReceiptOrder] = useState<OrderDto | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const canPay = hasPermission(user.role, 'pos:order:pay');
  const zones = Array.from(new Set(tables.map((t) => t.zone)));

  const visibleTables =
    zoneFilter === 'ALL' ? tables : tables.filter((t) => t.zone === zoneFilter);

  const freeCount = tables.filter((t) => t.status === 'FREE').length;
  const occupiedCount = tables.filter((t) => t.status === 'OCCUPIED').length;
  const reservedCount = tables.filter((t) => t.status === 'RESERVED').length;

  async function refreshTables() {
    const res = await fetch('/api/tables');
    if (res.ok) {
      const data = await res.json();
      setTables(data.tables ?? []);
    }
  }

  async function changeStatus(tableId: number, status: TableStatus) {
    setLoadingId(tableId);
    try {
      const res = await fetch(`/api/tables/${tableId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status }),
      });
      if (res.ok) {
        await refreshTables();
      }
    } finally {
      setLoadingId(null);
    }
  }

  async function confirmTablePayment(payment: {
    paymentMethod: 'CASH' | 'CARD' | 'TRANSFER' | 'NEQUI_DAVIPLATA';
    amountPaidCop: number;
  }) {
    if (!payingTable?.activeOrder) return;
    setPaying(true);
    setPayError(null);
    try {
      const res = await fetch(`/api/orders/${payingTable.activeOrder.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'PAY',
          paymentMethod: payment.paymentMethod,
          amountPaidCop: payment.amountPaidCop,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setPayError(data.error ?? 'Error al registrar el pago.');
        return;
      }

      setReceiptOrder({
        ...data.order,
        tableName: payingTable.name,
        tableCode: payingTable.code,
        createdByName: user.name,
        paidByName: user.name,
      });
      setPayingTable(null);
      await refreshTables();
      setToast(`${payingTable.name} ${t.tables.paidToast}`);
      setTimeout(() => setToast(null), 4000);
    } catch {
      setPayError('Error de red al procesar el pago.');
    } finally {
      setPaying(false);
    }
  }

  return (
    <div className="p-4 sm:p-6 space-y-6">
      {toast && (
        <div
          role="status"
          className="flex items-center gap-2 rounded-2xl bg-emerald-600 text-white px-4 py-3 text-xs sm:text-sm font-bold shadow"
        >
          <CheckCircle2 className="h-5 w-5" />
          <span>{toast}</span>
        </div>
      )}

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-slate-950">
            {t.tables.title}
          </h1>
          <p className="text-xs sm:text-sm text-stone-500">{t.tables.subtitle}</p>
        </div>

        <button
          type="button"
          onClick={() => void refreshTables()}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-white border border-stone-200 hover:border-orange-400 px-4 py-2 text-xs font-bold text-slate-800 shadow-2xs cursor-pointer"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          <span>{t.tables.refreshBtn}</span>
        </button>
      </div>

      {/* Resumen rápido */}
      <div className="grid grid-cols-3 gap-3">
        <div className="rounded-2xl bg-white border border-stone-200 p-4">
          <p className="text-xs font-bold text-emerald-700">{t.tables.free}</p>
          <p className="text-2xl font-extrabold font-mono text-slate-950 mt-1">
            {freeCount}
          </p>
        </div>
        <div className="rounded-2xl bg-white border border-stone-200 p-4">
          <p className="text-xs font-bold text-red-700">{t.tables.occupied}</p>
          <p className="text-2xl font-extrabold font-mono text-slate-950 mt-1">
            {occupiedCount}
          </p>
        </div>
        <div className="rounded-2xl bg-white border border-stone-200 p-4">
          <p className="text-xs font-bold text-amber-700">{t.tables.reserved}</p>
          <p className="text-2xl font-extrabold font-mono text-slate-950 mt-1">
            {reservedCount}
          </p>
        </div>
      </div>

      {/* Filtro de zonas */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        <button
          type="button"
          onClick={() => setZoneFilter('ALL')}
          className={`shrink-0 px-4 py-2 rounded-full text-xs font-bold cursor-pointer ${
            zoneFilter === 'ALL'
              ? 'bg-zinc-950 text-white'
              : 'bg-white border border-stone-200 text-stone-600'
          }`}
        >
          {t.tables.allZones} ({tables.length})
        </button>
        {zones.map((zone) => (
          <button
            key={zone}
            type="button"
            onClick={() => setZoneFilter(zone)}
            className={`shrink-0 px-4 py-2 rounded-full text-xs font-bold cursor-pointer ${
              zoneFilter === zone
                ? 'bg-orange-600 text-white'
                : 'bg-white border border-stone-200 text-stone-600'
            }`}
          >
            {zone}
          </button>
        ))}
      </div>

      {/* Grilla de Mesas */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {visibleTables.map((table) => {
          const meta = STATUS_META[table.status];
          return (
            <div
              key={table.id}
              className={`rounded-2xl bg-white border-2 p-4 shadow-2xs transition-all flex flex-col justify-between gap-4 ${meta.cardBorder}`}
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-wider text-stone-500">
                      {table.zone} · {table.code}
                    </p>
                    <h2 className="text-lg font-extrabold text-slate-950">
                      {table.name}
                    </h2>
                  </div>
                  <span
                    className={`text-[11px] font-bold px-2.5 py-1 rounded-full border ${meta.badge}`}
                  >
                    {meta.label}
                  </span>
                </div>

                <div className="flex items-center gap-1.5 text-xs text-stone-500 font-medium">
                  <Users className="h-3.5 w-3.5" />
                  <span>
                    {t.tables.capacity} {table.capacity} {t.tables.people}
                  </span>
                </div>

                {table.activeOrder ? (
                  <div className="rounded-xl bg-orange-50 border border-orange-200/80 p-3 space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-mono font-bold text-slate-800">
                        {table.activeOrder.orderNumber}
                      </span>
                      <span className="font-bold text-orange-700">
                        {ORDER_STATUS_LABELS[table.activeOrder.status]}
                      </span>
                    </div>
                    {table.activeOrder.customerName && (
                      <p className="text-xs text-stone-600">
                        Cliente: {table.activeOrder.customerName}
                      </p>
                    )}
                    <p className="text-base font-extrabold font-mono text-slate-950">
                      {formatCop(table.activeOrder.totalCop)} COP
                    </p>
                  </div>
                ) : (
                  <div className="rounded-xl bg-stone-50 border border-dashed border-stone-200 p-3 text-xs text-stone-500">
                    {t.tables.noActiveOrder}
                  </div>
                )}
              </div>

              <div className="space-y-2 pt-2 border-t border-stone-100">
                <div className="flex gap-2">
                  <Link
                    href={`/?mesa=${table.id}`}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-white py-2 px-3 text-xs font-bold"
                  >
                    <PlusCircle className="h-3.5 w-3.5" />
                    <span>{t.tables.takeOrder}</span>
                  </Link>

                  {table.activeOrder && canPay && (
                    <button
                      type="button"
                      onClick={() => {
                        setPayError(null);
                        setPayingTable(table);
                      }}
                      className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white py-2 px-3 text-xs font-bold cursor-pointer"
                    >
                      <CreditCard className="h-3.5 w-3.5" />
                      <span>{t.tables.charge}</span>
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-3 gap-1">
                  {(['FREE', 'OCCUPIED', 'RESERVED'] as const).map((st) => (
                    <button
                      key={st}
                      type="button"
                      disabled={loadingId === table.id || table.status === st}
                      onClick={() => void changeStatus(table.id, st)}
                      className={`py-1 rounded-lg text-[10px] font-bold border transition-colors cursor-pointer disabled:opacity-40 ${
                        table.status === st
                          ? 'bg-stone-200 border-stone-300 text-slate-900'
                          : 'bg-white border-stone-200 text-stone-600 hover:bg-stone-50'
                      }`}
                    >
                      {STATUS_META[st].label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <PaymentModal
        open={Boolean(payingTable?.activeOrder)}
        title={`Cobrar ${payingTable?.name ?? ''}`}
        totalCop={payingTable?.activeOrder?.totalCop ?? 0}
        submitting={paying}
        error={payError}
        onClose={() => setPayingTable(null)}
        onConfirm={(p) => void confirmTablePayment(p)}
      />

      <ReceiptModal order={receiptOrder} onClose={() => setReceiptOrder(null)} />
    </div>
  );
}
