'use client';

import { useState } from 'react';
import {
  Banknote,
  CreditCard,
  Landmark,
  Smartphone,
  X,
  CheckCircle2,
} from 'lucide-react';
import type { PaymentMethod } from '@/infrastructure/db/schema';
import { formatCop } from '@/domain/pricing';
import { usePreferences } from './PreferencesProvider';

interface PaymentModalProps {
  open: boolean;
  title: string;
  totalCop: number;
  submitting: boolean;
  error: string | null;
  onClose: () => void;
  onConfirm: (payment: {
    paymentMethod: PaymentMethod;
    amountPaidCop: number;
  }) => void;
}

const QUICK_BILLS = [20000, 50000, 100000, 200000];

export function PaymentModal({
  open,
  title,
  totalCop,
  submitting,
  error,
  onClose,
  onConfirm,
}: PaymentModalProps) {
  const { t } = usePreferences();
  const [method, setMethod] = useState<PaymentMethod>('CASH');
  const [cashReceived, setCashReceived] = useState<string>(String(totalCop));

  if (!open) return null;

  const methods: {
    id: PaymentMethod;
    label: string;
    sub: string;
    icon: React.ComponentType<{ className?: string }>;
  }[] = [
    { id: 'CASH', label: t.payment.cash, sub: t.payment.cashSub, icon: Banknote },
    { id: 'CARD', label: t.payment.card, sub: t.payment.cardSub, icon: CreditCard },
    {
      id: 'NEQUI_DAVIPLATA',
      label: t.payment.nequi,
      sub: t.payment.nequiSub,
      icon: Smartphone,
    },
    {
      id: 'TRANSFER',
      label: t.payment.transfer,
      sub: t.payment.transferSub,
      icon: Landmark,
    },
  ];

  const parsedReceived = Number(cashReceived) || 0;
  const effectivePaid = method === 'CASH' ? parsedReceived : totalCop;
  const changeCop = Math.max(0, effectivePaid - totalCop);
  const insufficient = method === 'CASH' && parsedReceived < totalCop;

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (insufficient) return;
    onConfirm({
      paymentMethod: method,
      amountPaidCop: effectivePaid,
    });
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pay-modal-title"
    >
      <form
        onSubmit={handleSubmit}
        className="bg-white w-full max-w-md rounded-2xl shadow-2xl border border-stone-200 overflow-hidden"
      >
        <div className="flex items-center justify-between px-5 py-4 bg-zinc-950 text-white">
          <div>
            <h2 id="pay-modal-title" className="font-bold text-base">
              {title}
            </h2>
            <p className="text-xs text-zinc-400">{t.payment.subtitle}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.common.close}
            className="p-1.5 rounded-lg hover:bg-zinc-800 text-zinc-300 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="p-5 space-y-5">
          <div className="rounded-2xl bg-orange-50 border border-orange-200/80 p-4 text-center">
            <p className="text-xs font-semibold uppercase tracking-wider text-orange-700">
              {t.payment.totalToCharge}
            </p>
            <p className="text-3xl font-extrabold text-slate-950 font-mono mt-0.5">
              {formatCop(totalCop)}{' '}
              <span className="text-sm font-semibold text-stone-500">COP</span>
            </p>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            {methods.map((m) => {
              const Icon = m.icon;
              const selected = method === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => {
                    setMethod(m.id);
                    if (m.id === 'CASH' && parsedReceived < totalCop) {
                      setCashReceived(String(totalCop));
                    }
                  }}
                  className={`flex items-center gap-2.5 p-3 rounded-xl border text-left transition-all cursor-pointer ${
                    selected
                      ? 'border-orange-600 bg-orange-50/70 text-slate-950 ring-2 ring-orange-600/20'
                      : 'border-stone-200 hover:border-stone-300 text-stone-700'
                  }`}
                >
                  <Icon
                    className={`h-5 w-5 shrink-0 ${
                      selected ? 'text-orange-600' : 'text-stone-400'
                    }`}
                  />
                  <div className="min-w-0">
                    <p className="text-xs font-bold truncate">{m.label}</p>
                    <p className="text-[10px] text-stone-500 truncate">{m.sub}</p>
                  </div>
                </button>
              );
            })}
          </div>

          {method === 'CASH' && (
            <div className="space-y-3">
              <div>
                <label
                  htmlFor="cash-received"
                  className="block text-xs font-bold text-slate-700 mb-1.5"
                >
                  {t.payment.cashReceivedLabel}
                </label>
                <input
                  id="cash-received"
                  type="number"
                  min={0}
                  step={500}
                  value={cashReceived}
                  onChange={(e) => setCashReceived(e.target.value)}
                  className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-base font-mono font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-orange-500"
                />
              </div>

              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => setCashReceived(String(totalCop))}
                  className="px-2.5 py-1.5 rounded-lg text-xs font-bold bg-stone-100 hover:bg-stone-200 text-slate-800 cursor-pointer"
                >
                  {t.payment.exact}
                </button>
                {QUICK_BILLS.map((bill) => (
                  <button
                    key={bill}
                    type="button"
                    onClick={() => setCashReceived(String(bill))}
                    className="px-2.5 py-1.5 rounded-lg text-xs font-mono font-semibold bg-stone-100 hover:bg-orange-100 hover:text-orange-800 text-stone-700 cursor-pointer"
                  >
                    {formatCop(bill)}
                  </button>
                ))}
              </div>

              <div
                className={`flex items-center justify-between rounded-xl px-4 py-3 text-sm font-bold ${
                  insufficient
                    ? 'bg-red-50 text-red-700 border border-red-200'
                    : 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                }`}
              >
                <span>
                  {insufficient ? t.payment.missingAmount : t.payment.change}
                </span>
                <span className="font-mono text-base">
                  {insufficient
                    ? formatCop(totalCop - parsedReceived)
                    : formatCop(changeCop)}
                </span>
              </div>
            </div>
          )}

          {error && (
            <p
              role="alert"
              className="text-xs font-semibold text-red-700 bg-red-50 border border-red-200 rounded-xl px-3.5 py-2.5"
            >
              {error}
            </p>
          )}
        </div>

        <div className="px-5 py-4 bg-stone-50 border-t border-stone-200 flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2.5 rounded-xl text-xs font-bold text-stone-700 hover:bg-stone-200 cursor-pointer"
          >
            {t.common.cancel}
          </button>
          <button
            type="submit"
            disabled={submitting || insufficient}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-md shadow-emerald-600/20 disabled:opacity-50 cursor-pointer"
          >
            <CheckCircle2 className="h-4 w-4" />
            <span>{submitting ? t.payment.processing : t.payment.confirmPay}</span>
          </button>
        </div>
      </form>
    </div>
  );
}
