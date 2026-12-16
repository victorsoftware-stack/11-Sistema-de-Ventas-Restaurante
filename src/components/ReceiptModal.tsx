'use client';

import { Printer, X, CheckCircle2 } from 'lucide-react';
import type { OrderDto } from '@/types/pos';
import { formatCop } from '@/domain/pricing';
import {
  ORDER_STATUS_LABELS,
  PAYMENT_METHOD_LABELS,
  SERVICE_TYPE_LABELS,
} from '@/domain/order-rules';
import { usePreferences } from './PreferencesProvider';

interface ReceiptModalProps {
  order: OrderDto | null;
  onClose: () => void;
}

export function ReceiptModal({ order, onClose }: ReceiptModalProps) {
  const { t, dateLocale } = usePreferences();
  if (!order) return null;

  const createdDate = new Date(order.createdAt).toLocaleString(dateLocale, {
    dateStyle: 'medium',
    timeStyle: 'short',
  });

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="receipt-title"
    >
      <div className="bg-white w-full max-w-md rounded-2xl shadow-2xl border border-stone-200 overflow-hidden flex flex-col max-h-[90vh]">
        <div className="flex items-center justify-between px-5 py-3.5 bg-zinc-950 text-white">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-5 w-5 text-emerald-400" />
            <h2 id="receipt-title" className="font-bold text-sm">
              {t.receipt.title} · {order.orderNumber}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.common.close}
            className="p-1 rounded-lg hover:bg-zinc-800 text-zinc-300 cursor-pointer"
          >
            <X className="h-4.5 w-4.5" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto printable-receipt font-mono text-xs text-slate-800 space-y-4">
          <div className="text-center border-b border-dashed border-stone-300 pb-3">
            <p className="text-base font-extrabold tracking-tight text-slate-950 font-sans">
              BT RESTAURANT
            </p>
            <p className="text-[11px] text-stone-500">{t.receipt.taxId}</p>
            <p className="text-[11px] text-stone-500">{t.receipt.address}</p>
            <p className="mt-1.5 font-bold text-slate-900">
              {t.receipt.orderLabel}: {order.orderNumber}
            </p>
            <p className="text-[11px] text-stone-500">{createdDate}</p>
          </div>

          <div className="grid grid-cols-2 gap-1.5 text-[11px] border-b border-dashed border-stone-300 pb-3">
            <div>
              <span className="text-stone-500">{t.receipt.mode}: </span>
              <span className="font-semibold">
                {SERVICE_TYPE_LABELS[order.serviceType]}
              </span>
            </div>
            <div>
              <span className="text-stone-500">{t.receipt.status}: </span>
              <span className="font-semibold">
                {ORDER_STATUS_LABELS[order.status]}
              </span>
            </div>
            {order.tableName && (
              <div>
                <span className="text-stone-500">{t.receipt.table}: </span>
                <span className="font-semibold">{order.tableName}</span>
              </div>
            )}
            {order.customerName && (
              <div>
                <span className="text-stone-500">{t.receipt.customer}: </span>
                <span className="font-semibold">{order.customerName}</span>
              </div>
            )}
            <div>
              <span className="text-stone-500">{t.receipt.servedBy}: </span>
              <span className="font-semibold">{order.createdByName}</span>
            </div>
            {order.paymentMethod && (
              <div>
                <span className="text-stone-500">{t.receipt.payment}: </span>
                <span className="font-semibold">
                  {PAYMENT_METHOD_LABELS[order.paymentMethod]}
                </span>
              </div>
            )}
          </div>

          <div className="space-y-2 border-b border-dashed border-stone-300 pb-3">
            <div className="flex justify-between font-bold text-stone-500 uppercase text-[10px]">
              <span>{t.receipt.qtyProduct}</span>
              <span>{t.receipt.total}</span>
            </div>
            {order.items.map((item) => (
              <div key={item.id} className="space-y-0.5">
                <div className="flex justify-between gap-2">
                  <span className="font-semibold text-slate-900">
                    {item.quantity}x {item.productNameSnapshot}
                  </span>
                  <span className="font-semibold shrink-0">
                    {formatCop(item.lineTotalCop)}
                  </span>
                </div>
                {item.kitchenNotes && (
                  <p className="text-[10px] text-amber-700 pl-4">
                    {t.receipt.note}: {item.kitchenNotes}
                  </p>
                )}
              </div>
            ))}
          </div>

          <div className="space-y-1.5">
            <div className="flex justify-between">
              <span className="text-stone-600">{t.receipt.subtotal}</span>
              <span>{formatCop(order.subtotalCop)}</span>
            </div>
            {order.discountCop > 0 && (
              <div className="flex justify-between text-emerald-700">
                <span>{t.receipt.discount}</span>
                <span>-{formatCop(order.discountCop)}</span>
              </div>
            )}
            <div className="flex justify-between">
              <span className="text-stone-600">{t.receipt.tax}</span>
              <span>{formatCop(order.taxCop)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-stone-600">{t.receipt.tip}</span>
              <span>{formatCop(order.tipCop)}</span>
            </div>
            <div className="flex justify-between text-sm font-extrabold text-slate-950 border-t border-stone-300 pt-2">
              <span>TOTAL COP</span>
              <span>{formatCop(order.totalCop)}</span>
            </div>

            {order.status === 'PAID' && (
              <div className="pt-2 border-t border-dashed border-stone-300 space-y-1 text-[11px]">
                <div className="flex justify-between">
                  <span className="text-stone-600">{t.receipt.received}</span>
                  <span>{formatCop(order.amountPaidCop)}</span>
                </div>
                <div className="flex justify-between font-bold text-emerald-700">
                  <span>{t.receipt.change}</span>
                  <span>{formatCop(order.changeCop)}</span>
                </div>
              </div>
            )}
          </div>

          <p className="text-center text-[10px] text-stone-500 pt-2">
            {t.receipt.footer}
          </p>
        </div>

        <div className="px-5 py-3.5 bg-stone-50 border-t border-stone-200 flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-white text-xs font-bold cursor-pointer"
          >
            <Printer className="h-4 w-4" />
            <span>{t.receipt.print}</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-xs font-bold cursor-pointer"
          >
            {t.common.done}
          </button>
        </div>
      </div>
    </div>
  );
}
