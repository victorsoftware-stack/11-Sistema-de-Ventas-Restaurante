'use client';

import { useMemo, useState } from 'react';
import {
  Ban,
  CreditCard,
  ReceiptText,
  Search,
  RefreshCw,
} from 'lucide-react';
import type { AuthUser, OrderDto } from '@/types/pos';
import { formatCop } from '@/domain/pricing';
import {
  ORDER_STATUS_LABELS,
  PAYMENT_METHOD_LABELS,
  SERVICE_TYPE_LABELS,
} from '@/domain/order-rules';
import { hasPermission } from '@/domain/rbac';
import { usePreferences } from './PreferencesProvider';
import { PaymentModal } from './PaymentModal';
import { ReceiptModal } from './ReceiptModal';

interface HistoryClientProps {
  user: AuthUser;
  initialOrders: OrderDto[];
}

export function HistoryClient({ user, initialOrders }: HistoryClientProps) {
  const { t, dateLocale } = usePreferences();
  const [orders, setOrders] = useState<OrderDto[]>(initialOrders);
  const [filter, setFilter] = useState<'ALL' | 'ACTIVE' | 'PAID' | 'CANCELLED'>('ALL');
  const [query, setQuery] = useState('');
  const [selectedReceipt, setSelectedReceipt] = useState<OrderDto | null>(null);
  const [payingOrder, setPayingOrder] = useState<OrderDto | null>(null);
  const [paying, setPaying] = useState(false);
  const [payError, setPayError] = useState<string | null>(null);

  const canPay = hasPermission(user.role, 'pos:order:pay');
  const canCancel = hasPermission(user.role, 'pos:order:cancel');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return orders.filter((o) => {
      if (filter === 'ACTIVE' && !['PENDING', 'PREPARING', 'READY'].includes(o.status)) {
        return false;
      }
      if (filter === 'PAID' && o.status !== 'PAID') return false;
      if (filter === 'CANCELLED' && o.status !== 'CANCELLED') return false;
      if (!q) return true;
      return (
        o.orderNumber.toLowerCase().includes(q) ||
        (o.customerName?.toLowerCase().includes(q) ?? false) ||
        (o.tableName?.toLowerCase().includes(q) ?? false)
      );
    });
  }, [orders, filter, query]);

  async function refresh() {
    const res = await fetch('/api/orders');
    if (res.ok) {
      const data = await res.json();
      setOrders(data.orders ?? []);
    }
  }

  async function handlePay(payment: {
    paymentMethod: 'CASH' | 'CARD' | 'TRANSFER' | 'NEQUI_DAVIPLATA';
    amountPaidCop: number;
  }) {
    if (!payingOrder) return;
    setPaying(true);
    setPayError(null);
    try {
      const res = await fetch(`/api/orders/${payingOrder.id}`, {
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
        setPayError(data.error ?? 'Error al registrar pago.');
        return;
      }
      setSelectedReceipt({
        ...data.order,
        tableName: payingOrder.tableName,
        tableCode: payingOrder.tableCode,
        createdByName: payingOrder.createdByName,
        paidByName: user.name,
      });
      setPayingOrder(null);
      await refresh();
    } finally {
      setPaying(false);
    }
  }

  async function handleCancel(orderId: number) {
    const res = await fetch(`/api/orders/${orderId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'CANCEL',
        reason: 'Anulada desde historial por operador',
      }),
    });
    if (res.ok) {
      await refresh();
    }
  }

  function statusBadge(status: OrderDto['status']) {
    if (status === 'PAID') return 'bg-emerald-100 text-emerald-800 border-emerald-200';
    if (status === 'CANCELLED') return 'bg-red-100 text-red-800 border-red-200';
    if (status === 'READY') return 'bg-sky-100 text-sky-800 border-sky-200';
    return 'bg-amber-100 text-amber-800 border-amber-200';
  }

  return (
    <div className="p-4 sm:p-6 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-slate-950">
            {t.history.title}
          </h1>
          <p className="text-xs sm:text-sm text-stone-500">
            {t.history.subtitle}
          </p>
        </div>

        <button
          type="button"
          onClick={() => void refresh()}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-white border border-stone-200 hover:border-orange-400 px-4 py-2 text-xs font-bold text-slate-800 cursor-pointer"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          <span>{t.common.refresh}</span>
        </button>
      </div>

      <div className="flex flex-col sm:flex-row gap-3 justify-between">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {(
            [
              { id: 'ALL', label: t.history.all },
              { id: 'ACTIVE', label: t.history.active },
              { id: 'PAID', label: t.history.paid },
              { id: 'CANCELLED', label: t.history.cancelled },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`shrink-0 px-3.5 py-2 rounded-full text-xs font-bold cursor-pointer ${
                filter === tab.id
                  ? 'bg-zinc-950 text-white'
                  : 'bg-white border border-stone-200 text-stone-600'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="h-4 w-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t.history.searchPlaceholder}
            className="w-full rounded-xl border border-stone-300 bg-white pl-9 pr-3 py-2 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-orange-500"
          />
        </div>
      </div>

      {/* Lista responsive: tarjetas en móvil, tabla limpia en desktop */}
      <div className="space-y-3">
        {filtered.length === 0 ? (
          <div className="rounded-2xl bg-white border border-stone-200 p-10 text-center text-sm text-stone-500">
            {t.history.empty}
          </div>
        ) : (
          filtered.map((order) => {
            const isActive = ['PENDING', 'PREPARING', 'READY'].includes(
              order.status
            );
            return (
              <div
                key={order.id}
                className="rounded-2xl bg-white border border-stone-200 p-4 shadow-2xs flex flex-col md:flex-row md:items-center justify-between gap-4"
              >
                <div className="space-y-1.5 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-extrabold text-slate-950">
                      {order.orderNumber}
                    </span>
                    <span
                      className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full border ${statusBadge(
                        order.status
                      )}`}
                    >
                      {ORDER_STATUS_LABELS[order.status]}
                    </span>
                    <span className="text-xs text-stone-500">
                      {order.tableName ?? SERVICE_TYPE_LABELS[order.serviceType]}
                    </span>
                    {order.paymentMethod && (
                      <span className="text-[11px] font-semibold bg-stone-100 text-stone-700 px-2 py-0.5 rounded-md">
                        {PAYMENT_METHOD_LABELS[order.paymentMethod]}
                      </span>
                    )}
                  </div>

                  <p className="text-xs text-stone-600">
                    {order.items
                      .map((i) => `${i.quantity}x ${i.productNameSnapshot}`)
                      .join(' · ')}
                  </p>

                  <p className="text-[11px] text-stone-400">
                    {new Date(order.createdAt).toLocaleString(dateLocale, {
                      dateStyle: 'medium',
                      timeStyle: 'short',
                    })}{' '}
                    · {t.history.servedBy} {order.createdByName}
                    {order.customerName
                      ? ` · ${t.history.customer} ${order.customerName}`
                      : ''}
                  </p>
                </div>

                <div className="flex items-center justify-between md:justify-end gap-3 shrink-0 pt-2 md:pt-0 border-t md:border-t-0 border-stone-100">
                  <div className="text-left md:text-right">
                    <p className="text-base font-extrabold font-mono text-slate-950">
                      {formatCop(order.totalCop)}
                    </p>
                    <p className="text-[10px] text-stone-500">
                      Imp: {formatCop(order.taxCop)} · Prop: {formatCop(order.tipCop)}
                    </p>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setSelectedReceipt(order)}
                      className="inline-flex items-center gap-1 rounded-xl bg-stone-100 hover:bg-stone-200 text-slate-800 px-3 py-2 text-xs font-bold cursor-pointer"
                    >
                      <ReceiptText className="h-3.5 w-3.5" />
                      <span>{t.history.ticket}</span>
                    </button>

                    {isActive && canPay && (
                      <button
                        type="button"
                        onClick={() => {
                          setPayError(null);
                          setPayingOrder(order);
                        }}
                        className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white px-3 py-2 text-xs font-bold cursor-pointer"
                      >
                        <CreditCard className="h-3.5 w-3.5" />
                        <span>{t.history.charge}</span>
                      </button>
                    )}

                    {isActive && canCancel && (
                      <button
                        type="button"
                        onClick={() => void handleCancel(order.id)}
                        title="Anular orden"
                        className="p-2 rounded-xl bg-red-50 hover:bg-red-100 text-red-700 cursor-pointer"
                      >
                        <Ban className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      <PaymentModal
        open={Boolean(payingOrder)}
        title={`Cobrar ${payingOrder?.orderNumber ?? ''}`}
        totalCop={payingOrder?.totalCop ?? 0}
        submitting={paying}
        error={payError}
        onClose={() => setPayingOrder(null)}
        onConfirm={(p) => void handlePay(p)}
      />

      <ReceiptModal
        order={selectedReceipt}
        onClose={() => setSelectedReceipt(null)}
      />
    </div>
  );
}
