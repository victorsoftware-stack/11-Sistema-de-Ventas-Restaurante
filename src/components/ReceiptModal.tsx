'use client';

import { Printer, X, CheckCircle2 } from 'lucide-react';
import type { OrderDto } from '@/types/pos';
import { formatCop } from '@/domain/pricing';
import {
  ORDER_STATUS_LABELS,
  PAYMENT_METHOD_LABELS,
  SERVICE_TYPE_LABELS,
} from '@/domain/order-rules';

interface ReceiptModalProps {
  order: OrderDto | null;
  onClose: () => void;
}

export function ReceiptModal({ order, onClose }: ReceiptModalProps) {
  if (!order) return null;

  const createdDate = new Date(order.createdAt).toLocaleString('es-CO', {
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
              Comprobante · {order.orderNumber}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar comprobante"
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
            <p className="text-[11px] text-stone-500">
              NIT 901.842.510-3 · Régimen Común
            </p>
            <p className="text-[11px] text-stone-500">
              Cra 15 # 85-42 · Colombia · Tel (601) 555-0192
            </p>
            <p className="mt-1.5 font-bold text-slate-900">
              Orden: {order.orderNumber}
            </p>
            <p className="text-[11px] text-stone-500">{createdDate}</p>
          </div>

          <div className="grid grid-cols-2 gap-1.5 text-[11px] border-b border-dashed border-stone-300 pb-3">
            <div>
              <span className="text-stone-500">Modalidad: </span>
              <span className="font-semibold">
                {SERVICE_TYPE_LABELS[order.serviceType]}
              </span>
            </div>
            <div>
              <span className="text-stone-500">Estado: </span>
              <span className="font-semibold">
                {ORDER_STATUS_LABELS[order.status]}
              </span>
            </div>
            {order.tableName && (
              <div>
                <span className="text-stone-500">Mesa: </span>
                <span className="font-semibold">{order.tableName}</span>
              </div>
            )}
            {order.customerName && (
              <div>
                <span className="text-stone-500">Cliente: </span>
                <span className="font-semibold">{order.customerName}</span>
              </div>
            )}
            <div>
              <span className="text-stone-500">Atendió: </span>
              <span className="font-semibold">{order.createdByName}</span>
            </div>
            {order.paymentMethod && (
              <div>
                <span className="text-stone-500">Pago: </span>
                <span className="font-semibold">
                  {PAYMENT_METHOD_LABELS[order.paymentMethod]}
                </span>
              </div>
            )}
          </div>

          <div className="space-y-2 border-b border-dashed border-stone-300 pb-3">
            <div className="flex justify-between font-bold text-stone-500 uppercase text-[10px]">
              <span>Cant / Producto</span>
              <span>Total</span>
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
                    Nota: {item.kitchenNotes}
                  </p>
                )}
              </div>
            ))}
          </div>

          <div className="space-y-1.5">
            <div className="flex justify-between">
              <span className="text-stone-600">Subtotal</span>
              <span>{formatCop(order.subtotalCop)}</span>
            </div>
            {order.discountCop > 0 && (
              <div className="flex justify-between text-emerald-700">
                <span>Descuento</span>
                <span>-{formatCop(order.discountCop)}</span>
              </div>
            )}
            <div className="flex justify-between">
              <span className="text-stone-600">Impoconsumo (8%)</span>
              <span>{formatCop(order.taxCop)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-stone-600">Propina voluntaria</span>
              <span>{formatCop(order.tipCop)}</span>
            </div>
            <div className="flex justify-between text-sm font-extrabold text-slate-950 border-t border-stone-300 pt-2">
              <span>TOTAL COP</span>
              <span>{formatCop(order.totalCop)}</span>
            </div>

            {order.status === 'PAID' && (
              <div className="pt-2 border-t border-dashed border-stone-300 space-y-1 text-[11px]">
                <div className="flex justify-between">
                  <span className="text-stone-600">Recibido</span>
                  <span>{formatCop(order.amountPaidCop)}</span>
                </div>
                <div className="flex justify-between font-bold text-emerald-700">
                  <span>Cambio / Vueltas</span>
                  <span>{formatCop(order.changeCop)}</span>
                </div>
              </div>
            )}
          </div>

          <p className="text-center text-[10px] text-stone-500 pt-2">
            ¡Gracias por elegir BT Restaurant! Propina voluntaria conforme a Ley 1935 de 2018.
          </p>
        </div>

        <div className="px-5 py-3.5 bg-stone-50 border-t border-stone-200 flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-white text-xs font-bold cursor-pointer"
          >
            <Printer className="h-4 w-4" />
            <span>Imprimir Ticket</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-xs font-bold cursor-pointer"
          >
            Listo
          </button>
        </div>
      </div>
    </div>
  );
}
