'use client';

import { useState } from 'react';
import {
  CheckCircle2,
  ChefHat,
  Clock,
  CreditCard,
  Flame,
  RefreshCw,
} from 'lucide-react';
import type { AuthUser, OrderDto } from '@/types/pos';
import { formatCop } from '@/domain/pricing';
import { SERVICE_TYPE_LABELS } from '@/domain/order-rules';
import { hasPermission } from '@/domain/rbac';
import { usePreferences } from './PreferencesProvider';
import { PaymentModal } from './PaymentModal';
import { ReceiptModal } from './ReceiptModal';

interface KitchenClientProps {
  user: AuthUser;
  initialOrders: OrderDto[];
}

export function KitchenClient({ user, initialOrders }: KitchenClientProps) {
  const { t } = usePreferences();
  const [orders, setOrders] = useState<OrderDto[]>(initialOrders);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [payingOrder, setPayingOrder] = useState<OrderDto | null>(null);
  const [paying, setPaying] = useState(false);
  const [payError, setPayError] = useState<string | null>(null);
  const [receiptOrder, setReceiptOrder] = useState<OrderDto | null>(null);

  const canPay = hasPermission(user.role, 'pos:order:pay');

  async function refresh() {
    const res = await fetch('/api/orders?scope=active');
    if (res.ok) {
      const data = await res.json();
      setOrders(data.orders ?? []);
    }
  }

  async function moveStatus(orderId: number, status: 'PREPARING' | 'READY') {
    setBusyId(orderId);
    try {
      const res = await fetch(`/api/orders/${orderId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'UPDATE_STATUS', status }),
      });
      if (res.ok) {
        await refresh();
      }
    } finally {
      setBusyId(null);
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
        setPayError(data.error ?? 'Error al cobrar.');
        return;
      }
      setReceiptOrder({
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

  const columns: {
    status: 'PENDING' | 'PREPARING' | 'READY';
    title: string;
    accent: string;
    badge: string;
  }[] = [
    {
      status: 'PENDING',
      title: t.kitchen.pending,
      accent: 'border-t-amber-500',
      badge: 'bg-amber-100 text-amber-800',
    },
    {
      status: 'PREPARING',
      title: t.kitchen.preparing,
      accent: 'border-t-orange-600',
      badge: 'bg-orange-100 text-orange-800',
    },
    {
      status: 'READY',
      title: t.kitchen.ready,
      accent: 'border-t-emerald-600',
      badge: 'bg-emerald-100 text-emerald-800',
    },
  ];

  return (
    <div className="p-4 sm:p-6 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="h-11 w-11 rounded-2xl bg-zinc-950 text-orange-400 flex items-center justify-center">
            <ChefHat className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-slate-950">
              {t.kitchen.title}
            </h1>
            <p className="text-xs sm:text-sm text-stone-500">
              {orders.length} {t.kitchen.activeOrders}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => void refresh()}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-white border border-stone-200 hover:border-orange-400 px-4 py-2 text-xs font-bold text-slate-800 cursor-pointer"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          <span>{t.kitchen.refreshBtn}</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {columns.map((col) => {
          const list = orders.filter((o) => o.status === col.status);
          return (
            <section
              key={col.status}
              className="rounded-2xl bg-stone-100/80 border border-stone-200 p-3.5 space-y-3"
            >
              <div className="flex items-center justify-between px-1">
                <h2 className="font-extrabold text-sm text-slate-900">
                  {col.title}
                </h2>
                <span
                  className={`text-xs font-extrabold px-2.5 py-0.5 rounded-full ${col.badge}`}
                >
                  {list.length}
                </span>
              </div>

              {list.length === 0 ? (
                <div className="rounded-xl bg-white/70 border border-dashed border-stone-300 p-6 text-center text-xs text-stone-500">
                  {t.kitchen.emptyStage}
                </div>
              ) : (
                list.map((order) => {
                  const elapsedMin = Math.max(
                    1,
                    Math.round(
                      (Date.now() - new Date(order.createdAt).getTime()) / 60000
                    )
                  );

                  return (
                    <article
                      key={order.id}
                      className={`rounded-2xl bg-white border border-stone-200 border-t-4 ${col.accent} p-4 shadow-2xs space-y-3`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="font-mono text-xs font-bold text-stone-500">
                            {order.orderNumber}
                          </p>
                          <p className="text-base font-extrabold text-slate-950">
                            {order.tableName ??
                              SERVICE_TYPE_LABELS[order.serviceType]}
                          </p>
                          {order.customerName && (
                            <p className="text-xs text-stone-500">
                              Cliente: {order.customerName}
                            </p>
                          )}
                        </div>
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-stone-100 text-stone-700 text-[11px] font-bold">
                          <Clock className="h-3 w-3" />
                          {elapsedMin} min
                        </span>
                      </div>

                      <ul className="space-y-2 border-y border-stone-100 py-2.5">
                        {order.items.map((item) => (
                          <li key={item.id} className="text-xs">
                            <div className="flex items-start gap-2">
                              <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-md bg-orange-100 text-orange-800 font-extrabold font-mono px-1">
                                {item.quantity}
                              </span>
                              <div className="min-w-0">
                                <p className="font-bold text-slate-900">
                                  {item.productNameSnapshot}
                                </p>
                                {item.kitchenNotes && (
                                  <p className="mt-0.5 inline-block rounded bg-amber-100 text-amber-900 px-1.5 py-0.5 text-[11px] font-semibold">
                                    Nota: {item.kitchenNotes}
                                  </p>
                                )}
                              </div>
                            </div>
                          </li>
                        ))}
                      </ul>

                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-mono font-extrabold text-slate-900">
                          {formatCop(order.totalCop)}
                        </span>

                        <div className="flex items-center gap-1.5">
                          {order.status === 'PENDING' && (
                            <button
                              type="button"
                              disabled={busyId === order.id}
                              onClick={() => void moveStatus(order.id, 'PREPARING')}
                              className="inline-flex items-center gap-1 rounded-xl bg-orange-600 hover:bg-orange-700 text-white px-3 py-2 text-xs font-bold cursor-pointer disabled:opacity-50"
                            >
                              <Flame className="h-3.5 w-3.5" />
                              <span>{t.kitchen.startPrep}</span>
                            </button>
                          )}
                          {order.status === 'PREPARING' && (
                            <button
                              type="button"
                              disabled={busyId === order.id}
                              onClick={() => void moveStatus(order.id, 'READY')}
                              className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white px-3 py-2 text-xs font-bold cursor-pointer disabled:opacity-50"
                            >
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              <span>{t.kitchen.markReady}</span>
                            </button>
                          )}
                          {canPay && (
                            <button
                              type="button"
                              onClick={() => {
                                setPayError(null);
                                setPayingOrder(order);
                              }}
                              className="inline-flex items-center gap-1 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-white px-3 py-2 text-xs font-bold cursor-pointer"
                            >
                              <CreditCard className="h-3.5 w-3.5" />
                              <span>{t.kitchen.charge}</span>
                            </button>
                          )}
                        </div>
                      </div>
                    </article>
                  );
                })
              )}
            </section>
          );
        })}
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

      <ReceiptModal order={receiptOrder} onClose={() => setReceiptOrder(null)} />
    </div>
  );
}
