'use client';

import { useMemo, useState } from 'react';
import {
  Clock,
  CreditCard,
  Minus,
  Plus,
  Search,
  Send,
  ShoppingBag,
  Sparkles,
  Trash2,
  Utensils,
  X,
  Bike,
  Store,
  CheckCircle2,
} from 'lucide-react';
import type {
  AuthUser,
  CategoryDto,
  DiningTableDto,
  OrderDto,
  ProductDto,
} from '@/types/pos';
import type { PaymentMethod, ServiceType } from '@/infrastructure/db/schema';
import { calculateOrderTotals, formatCop } from '@/domain/pricing';
import { hasPermission } from '@/domain/rbac';
import { usePreferences } from './PreferencesProvider';
import { PaymentModal } from './PaymentModal';
import { ReceiptModal } from './ReceiptModal';

interface CartLine {
  product: ProductDto;
  quantity: number;
  kitchenNotes: string;
}

interface PosClientProps {
  user: AuthUser;
  initialCategories: CategoryDto[];
  initialProducts: ProductDto[];
  initialTables: DiningTableDto[];
  preselectedTableId?: number | null;
}

export function PosClient({
  user,
  initialCategories,
  initialProducts,
  initialTables,
  preselectedTableId = null,
}: PosClientProps) {
  const { t } = usePreferences();
  const [products] = useState<ProductDto[]>(initialProducts);
  const [tables, setTables] = useState<DiningTableDto[]>(initialTables);
  const [activeCategory, setActiveCategory] = useState<string>('all');
  const [search, setSearch] = useState('');

  const [cart, setCart] = useState<CartLine[]>([]);
  const [serviceType, setServiceType] = useState<ServiceType>('DINE_IN');
  const [selectedTableId, setSelectedTableId] = useState<number | null>(
    preselectedTableId ??
      initialTables.find((t) => t.status === 'FREE')?.id ??
      initialTables[0]?.id ??
      null
  );
  const [customerName, setCustomerName] = useState('');
  const [tipPercent, setTipPercent] = useState<number>(10);
  const [discountCop, setDiscountCop] = useState<number>(0);
  const [orderNotes, setOrderNotes] = useState('');

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [paymentModalOpen, setPaymentModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [receiptOrder, setReceiptOrder] = useState<OrderDto | null>(null);

  const canPay = hasPermission(user.role, 'pos:order:pay');

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      if (activeCategory !== 'all' && p.categorySlug !== activeCategory) {
        return false;
      }
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q)
      );
    });
  }, [products, activeCategory, search]);

  const cartQtyById = useMemo(() => {
    const m = new Map<number, number>();
    for (const line of cart) m.set(line.product.id, line.quantity);
    return m;
  }, [cart]);

  const totalItems = useMemo(
    () => cart.reduce((acc, l) => acc + l.quantity, 0),
    [cart]
  );

  const totals = useMemo(() => {
    if (cart.length === 0) {
      return {
        subtotalCop: 0,
        discountCop: 0,
        taxableBaseCop: 0,
        taxCop: 0,
        tipCop: 0,
        totalCop: 0,
      };
    }
    const rawSubtotal = cart.reduce(
      (sum, l) => sum + l.product.priceCop * l.quantity,
      0
    );
    const safeDiscount = Math.min(Math.max(0, discountCop), rawSubtotal);
    return calculateOrderTotals({
      items: cart.map((l) => ({
        unitPriceCop: l.product.priceCop,
        quantity: l.quantity,
      })),
      tipPercent,
      discountCop: safeDiscount,
    });
  }, [cart, tipPercent, discountCop]);

  function addToCart(product: ProductDto) {
    if (!product.isAvailable) return;
    setError(null);
    setCart((prev) => {
      const idx = prev.findIndex((l) => l.product.id === product.id);
      if (idx >= 0) {
        return prev.map((l, i) =>
          i === idx ? { ...l, quantity: l.quantity + 1 } : l
        );
      }
      return [...prev, { product, quantity: 1, kitchenNotes: '' }];
    });
  }

  function updateQty(productId: number, delta: number) {
    setCart((prev) =>
      prev
        .map((l) =>
          l.product.id === productId ? { ...l, quantity: l.quantity + delta } : l
        )
        .filter((l) => l.quantity > 0)
    );
  }

  function updateNote(productId: number, kitchenNotes: string) {
    setCart((prev) =>
      prev.map((l) =>
        l.product.id === productId ? { ...l, kitchenNotes } : l
      )
    );
  }

  function clearCart() {
    setCart([]);
    setCustomerName('');
    setDiscountCop(0);
    setOrderNotes('');
    setError(null);
  }

  async function refreshTables() {
    try {
      const res = await fetch('/api/tables');
      if (res.ok) {
        const data = await res.json();
        setTables(data.tables ?? []);
      }
    } catch {
      // ignore background refresh error
    }
  }

  async function submitOrder(options?: {
    payImmediately: boolean;
    paymentMethod?: PaymentMethod;
    amountPaidCop?: number;
  }) {
    if (cart.length === 0) return;
    if (serviceType === 'DINE_IN' && !selectedTableId) {
      setError(t.pos.selectTableError);
      return;
    }

    setSubmitting(true);
    setError(null);

    try {
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tableId: serviceType === 'DINE_IN' ? selectedTableId : null,
          customerName: customerName.trim() || null,
          serviceType,
          items: cart.map((l) => ({
            productId: l.product.id,
            quantity: l.quantity,
            kitchenNotes: l.kitchenNotes.trim() || null,
          })),
          tipPercent,
          discountCop: Math.min(Math.max(0, discountCop), totals.subtotalCop),
          notes: orderNotes.trim() || null,
          payImmediately: Boolean(options?.payImmediately),
          paymentMethod: options?.paymentMethod,
          amountPaidCop: options?.amountPaidCop,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? 'No se pudo procesar la orden.');
        return;
      }

      const selectedTable = tables.find((t) => t.id === selectedTableId);
      const enrichedOrder: OrderDto = {
        ...data.order,
        tableName: serviceType === 'DINE_IN' ? (selectedTable?.name ?? null) : null,
        tableCode: serviceType === 'DINE_IN' ? (selectedTable?.code ?? null) : null,
        createdByName: user.name,
        paidByName: options?.payImmediately ? user.name : null,
      };

      setPaymentModalOpen(false);
      setDrawerOpen(false);
      clearCart();
      await refreshTables();

      if (options?.payImmediately) {
        setReceiptOrder(enrichedOrder);
        setToast(`${enrichedOrder.orderNumber} ${t.pos.orderPaidToast}`);
      } else {
        setToast(
          `${enrichedOrder.orderNumber} ${t.pos.orderSentToast} (${
            enrichedOrder.tableName ?? t.pos.takeout
          }).`
        );
      }

      setTimeout(() => setToast(null), 4500);
    } catch {
      setError('Error de conexión con el servidor.');
    } finally {
      setSubmitting(false);
    }
  }

  const cartPanelContent = (
    <div className="flex flex-col h-full bg-white">
      <div className="px-4 py-3.5 border-b border-stone-200 flex items-center justify-between gap-2 bg-zinc-950 text-white lg:rounded-none rounded-t-2xl">
        <div className="flex items-center gap-2">
          <ShoppingBag className="h-4.5 w-4.5 text-orange-400" />
          <div>
            <h2 className="font-bold text-sm leading-tight">{t.pos.currentOrder}</h2>
            <p className="text-[11px] text-zinc-400">
              {totalItems}{' '}
              {totalItems === 1 ? t.pos.productSingular : t.pos.productPlural}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          {cart.length > 0 && (
            <button
              type="button"
              onClick={clearCart}
              title="Vaciar comanda"
              className="p-1.5 rounded-lg text-zinc-400 hover:text-red-400 hover:bg-zinc-900 cursor-pointer"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          )}
          <button
            type="button"
            onClick={() => setDrawerOpen(false)}
            aria-label="Cerrar panel de comanda"
            className="xl:hidden p-1.5 rounded-lg text-zinc-300 hover:bg-zinc-800 cursor-pointer"
          >
            <X className="h-4.5 w-4.5" />
          </button>
        </div>
      </div>

      {/* Modalidad + Mesa + Cliente */}
      <div className="p-3.5 border-b border-stone-200 space-y-2.5 bg-stone-50/70">
        <div className="grid grid-cols-3 gap-1.5 bg-stone-200/70 p-1 rounded-xl">
          {(
            [
              { id: 'DINE_IN', label: t.pos.dineIn, icon: Utensils },
              { id: 'TAKEOUT', label: t.pos.takeout, icon: Store },
              { id: 'DELIVERY', label: t.pos.delivery, icon: Bike },
            ] as const
          ).map((mode) => {
            const Icon = mode.icon;
            const active = serviceType === mode.id;
            return (
              <button
                key={mode.id}
                type="button"
                onClick={() => setServiceType(mode.id)}
                className={`flex items-center justify-center gap-1.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  active
                    ? 'bg-white text-orange-600 shadow-xs'
                    : 'text-stone-600 hover:text-slate-900'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{mode.label}</span>
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {serviceType === 'DINE_IN' && (
            <select
              aria-label={t.pos.selectTable}
              value={selectedTableId ?? ''}
              onChange={(e) => setSelectedTableId(Number(e.target.value) || null)}
              className="rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-orange-500"
            >
              {tables.map((tbl) => (
                <option key={tbl.id} value={tbl.id}>
                  {tbl.name} ({tbl.zone}) ·{' '}
                  {tbl.status === 'FREE'
                    ? t.pos.free
                    : tbl.status === 'OCCUPIED'
                      ? t.pos.occupied
                      : t.pos.reserved}
                </option>
              ))}
            </select>
          )}
          <input
            type="text"
            value={customerName}
            onChange={(e) => setCustomerName(e.target.value)}
            placeholder={t.pos.customerPlaceholder}
            maxLength={80}
            className={`rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-orange-500 ${
              serviceType !== 'DINE_IN' ? 'sm:col-span-2' : ''
            }`}
          />
        </div>
      </div>

      {/* Lista de productos en carrito */}
      <div className="flex-1 overflow-y-auto p-3.5 space-y-2.5">
        {cart.length === 0 ? (
          <div className="h-full min-h-[180px] flex flex-col items-center justify-center text-center px-4 text-stone-400">
            <ShoppingBag className="h-10 w-10 mb-2 text-stone-300" />
            <p className="text-sm font-bold text-stone-600">
              {t.pos.emptyCartTitle}
            </p>
            <p className="text-xs mt-1">{t.pos.emptyCartDesc}</p>
          </div>
        ) : (
          cart.map((line) => (
            <div
              key={line.product.id}
              className="rounded-xl border border-stone-200 bg-stone-50/60 p-2.5 space-y-2"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <img
                    src={line.product.imageUrl}
                    alt={line.product.name}
                    className="h-11 w-11 rounded-lg object-cover shrink-0 border border-stone-200"
                  />
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-slate-900 truncate">
                      {line.product.name}
                    </p>
                    <p className="text-[11px] font-mono text-stone-500">
                      {formatCop(line.product.priceCop)} {t.pos.each}
                    </p>
                  </div>
                </div>
                <p className="text-xs font-mono font-extrabold text-slate-950 shrink-0">
                  {formatCop(line.product.priceCop * line.quantity)}
                </p>
              </div>

              <div className="flex items-center justify-between gap-2">
                <input
                  type="text"
                  value={line.kitchenNotes}
                  onChange={(e) => updateNote(line.product.id, e.target.value)}
                  placeholder={t.pos.kitchenNotePlaceholder}
                  maxLength={120}
                  className="flex-1 rounded-lg border border-stone-200 bg-white px-2.5 py-1 text-[11px] text-slate-700 focus:outline-none focus:ring-1 focus:ring-orange-500"
                />
                <div className="flex items-center gap-1 bg-white border border-stone-200 rounded-lg p-0.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => updateQty(line.product.id, -1)}
                    aria-label={`Disminuir cantidad de ${line.product.name}`}
                    className="h-6 w-6 flex items-center justify-center rounded-md hover:bg-stone-100 text-stone-700 cursor-pointer"
                  >
                    <Minus className="h-3.5 w-3.5" />
                  </button>
                  <span className="w-6 text-center text-xs font-extrabold font-mono">
                    {line.quantity}
                  </span>
                  <button
                    type="button"
                    onClick={() => updateQty(line.product.id, 1)}
                    aria-label={`Aumentar cantidad de ${line.product.name}`}
                    className="h-6 w-6 flex items-center justify-center rounded-md hover:bg-orange-100 text-orange-700 cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Propina, totales y botones */}
      <div className="p-4 border-t border-stone-200 bg-stone-50 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-bold text-stone-600">
            {t.pos.tipLabel}
          </span>
          <div className="flex items-center gap-1">
            {[0, 10, 15].map((pct) => (
              <button
                key={pct}
                type="button"
                onClick={() => setTipPercent(pct)}
                className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                  tipPercent === pct
                    ? 'bg-orange-600 text-white'
                    : 'bg-white border border-stone-200 text-stone-700 hover:bg-stone-100'
                }`}
              >
                {pct}%
              </button>
            ))}
          </div>
        </div>

        {canPay && (
          <div className="flex items-center justify-between gap-2">
            <label htmlFor="pos-discount" className="text-xs font-bold text-stone-600">
              {t.pos.discountLabel}
            </label>
            <input
              id="pos-discount"
              type="number"
              min={0}
              step={1000}
              value={discountCop}
              onChange={(e) => setDiscountCop(Math.max(0, Number(e.target.value) || 0))}
              className="w-28 rounded-lg border border-stone-300 bg-white px-2.5 py-1 text-right text-xs font-mono font-bold text-slate-900"
            />
          </div>
        )}

        <div className="space-y-1 text-xs border-t border-stone-200 pt-2.5">
          <div className="flex justify-between text-stone-600">
            <span>{t.pos.subtotal}</span>
            <span className="font-mono font-semibold">{formatCop(totals.subtotalCop)}</span>
          </div>
          {totals.discountCop > 0 && (
            <div className="flex justify-between text-emerald-700">
              <span>{t.pos.discount}</span>
              <span className="font-mono font-semibold">
                -{formatCop(totals.discountCop)}
              </span>
            </div>
          )}
          <div className="flex justify-between text-stone-600">
            <span>{t.pos.tax}</span>
            <span className="font-mono font-semibold">{formatCop(totals.taxCop)}</span>
          </div>
          <div className="flex justify-between text-stone-600">
            <span>
              {t.pos.tip} ({tipPercent}%)
            </span>
            <span className="font-mono font-semibold">{formatCop(totals.tipCop)}</span>
          </div>
          <div className="flex justify-between text-base font-extrabold text-slate-950 pt-1.5 border-t border-stone-200">
            <span>{t.pos.totalCop}</span>
            <span className="font-mono text-orange-600">
              {formatCop(totals.totalCop)}
            </span>
          </div>
        </div>

        {error && (
          <p
            role="alert"
            className="text-xs font-semibold text-red-700 bg-red-50 border border-red-200 rounded-xl px-3 py-2"
          >
            {error}
          </p>
        )}

        <div className={`grid gap-2 ${canPay ? 'grid-cols-2' : 'grid-cols-1'}`}>
          <button
            type="button"
            disabled={cart.length === 0 || submitting}
            onClick={() => void submitOrder({ payImmediately: false })}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-white py-3 px-3 text-xs font-bold transition-colors disabled:opacity-45 cursor-pointer"
          >
            <Send className="h-4 w-4" />
            <span>{t.pos.sendToKitchen}</span>
          </button>

          {canPay && (
            <button
              type="button"
              disabled={cart.length === 0 || submitting}
              onClick={() => setPaymentModalOpen(true)}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-orange-600 hover:bg-orange-700 text-white py-3 px-3 text-xs font-bold shadow-md shadow-orange-600/20 transition-colors disabled:opacity-45 cursor-pointer"
            >
              <CreditCard className="h-4 w-4" />
              <span>{t.pos.payNow}</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-[calc(100vh-56px)] lg:min-h-screen">
      {/* Catálogo de Menú (Izquierda / Centro) */}
      <div className="flex-1 min-w-0 p-4 sm:p-6 space-y-5">
        {toast && (
          <div
            role="status"
            className="flex items-center gap-2 rounded-2xl bg-emerald-600 text-white px-4 py-3 text-xs sm:text-sm font-bold shadow-lg"
          >
            <CheckCircle2 className="h-5 w-5 shrink-0" />
            <span>{toast}</span>
          </div>
        )}

        {/* Encabezado y Buscador */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-slate-950">
              {t.pos.title}
            </h1>
            <p className="text-xs sm:text-sm text-stone-500">{t.pos.subtitle}</p>
          </div>

          <div className="relative w-full sm:w-72">
            <Search className="h-4 w-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t.common.searchPlaceholder}
              aria-label={t.pos.searchLabel}
              className="w-full rounded-xl border border-stone-300 bg-white pl-10 pr-4 py-2.5 text-sm text-slate-900 shadow-2xs focus:outline-none focus:ring-2 focus:ring-orange-500"
            />
          </div>
        </div>

        {/* Pills de Categorías con scroll horizontal en celular */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => setActiveCategory('all')}
            className={`shrink-0 px-4 py-2 rounded-full text-xs font-bold transition-all cursor-pointer ${
              activeCategory === 'all'
                ? 'bg-zinc-950 text-white shadow-sm'
                : 'bg-white text-stone-600 border border-stone-200 hover:border-orange-300'
            }`}
          >
            {t.pos.allCategories} ({products.length})
          </button>
          {initialCategories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setActiveCategory(cat.slug)}
              className={`shrink-0 px-4 py-2 rounded-full text-xs font-bold transition-all cursor-pointer ${
                activeCategory === cat.slug
                  ? 'bg-orange-600 text-white shadow-sm shadow-orange-600/25'
                  : 'bg-white text-stone-600 border border-stone-200 hover:border-orange-300'
              }`}
            >
              {cat.name}
            </button>
          ))}
        </div>

        {/* Grilla responsive de platillos con fotos reales */}
        {filteredProducts.length === 0 ? (
          <div className="rounded-2xl bg-white border border-stone-200 p-10 text-center text-stone-500">
            {t.pos.noResults} &ldquo;{search}&rdquo;.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 2xl:grid-cols-4 gap-4 pb-20 xl:pb-4">
            {filteredProducts.map((product, index) => {
              const qty = cartQtyById.get(product.id) ?? 0;
              return (
                <article
                  key={product.id}
                  className={`group rounded-2xl bg-white border transition-all overflow-hidden flex flex-col ${
                    qty > 0
                      ? 'border-orange-500 ring-2 ring-orange-500/15 shadow-md'
                      : 'border-stone-200 hover:border-orange-300 hover:shadow-md'
                  } ${!product.isAvailable ? 'opacity-60' : ''}`}
                >
                  <div className="relative aspect-[4/3] bg-stone-100 overflow-hidden">
                    <img
                      src={product.imageUrl}
                      alt={product.name}
                      loading={index < 6 ? 'eager' : 'lazy'}
                      decoding="async"
                      className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                    <div className="absolute top-2.5 left-2.5 flex items-center gap-1.5">
                      {product.isFeatured && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-zinc-950/85 text-amber-300 text-[10px] font-bold backdrop-blur-xs">
                          <Sparkles className="h-3 w-3" />
                          {t.pos.featured}
                        </span>
                      )}
                      {!product.isAvailable && (
                        <span className="px-2 py-0.5 rounded-full bg-red-600 text-white text-[10px] font-bold">
                          {t.pos.soldOut}
                        </span>
                      )}
                    </div>
                    {qty > 0 && (
                      <span className="absolute top-2.5 right-2.5 h-7 min-w-7 px-2 rounded-full bg-orange-600 text-white text-xs font-extrabold flex items-center justify-center shadow-lg">
                        {qty}
                      </span>
                    )}
                    <span className="absolute bottom-2 right-2 inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-black/65 text-white text-[10px] font-semibold backdrop-blur-xs">
                      <Clock className="h-3 w-3" />
                      {product.prepTimeMin} min
                    </span>
                  </div>

                  <div className="p-3.5 flex-1 flex flex-col justify-between gap-3">
                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-wider text-orange-600">
                        {product.categoryName}
                      </p>
                      <h3 className="font-extrabold text-sm text-slate-950 leading-snug mt-0.5">
                        {product.name}
                      </h3>
                      <p className="text-xs text-stone-500 line-clamp-2 mt-1">
                        {product.description}
                      </p>
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-2 border-t border-stone-100">
                      <p className="text-base font-extrabold font-mono text-slate-950">
                        {formatCop(product.priceCop)}
                      </p>
                      <button
                        type="button"
                        disabled={!product.isAvailable}
                        onClick={() => addToCart(product)}
                        className="inline-flex items-center gap-1 rounded-xl bg-orange-600 hover:bg-orange-700 text-white px-3 py-2 text-xs font-bold shadow-xs transition-colors disabled:bg-stone-300 cursor-pointer"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        <span>{t.pos.add}</span>
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      {/* Panel derecho fijo de Comanda en Desktop XL */}
      <aside className="hidden xl:block w-[390px] shrink-0 border-l border-stone-200 sticky top-0 h-screen">
        {cartPanelContent}
      </aside>

      {/* Botón flotante de Comanda en Celular & Tablet (< xl) */}
      <div className="xl:hidden fixed bottom-18 md:bottom-5 right-4 left-4 sm:left-auto sm:w-auto z-30">
        <button
          type="button"
          onClick={() => setDrawerOpen(true)}
          className="w-full sm:w-auto inline-flex items-center justify-between sm:justify-center gap-3 rounded-2xl bg-orange-600 hover:bg-orange-700 text-white px-5 py-3.5 text-sm font-extrabold shadow-xl shadow-orange-600/35 cursor-pointer"
        >
          <span className="inline-flex items-center gap-2">
            <ShoppingBag className="h-5 w-5" />
            <span>
              {t.pos.viewOrder} ({totalItems})
            </span>
          </span>
          <span className="font-mono bg-white/20 px-2.5 py-0.5 rounded-lg">
            {formatCop(totals.totalCop)}
          </span>
        </button>
      </div>

      {/* Bottom Sheet / Drawer de Comanda en Celular & Tablet */}
      {drawerOpen && (
        <div className="xl:hidden fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-end sm:items-stretch sm:justify-end">
          <div className="w-full sm:w-[410px] h-[88vh] sm:h-full rounded-t-2xl sm:rounded-none overflow-hidden shadow-2xl">
            {cartPanelContent}
          </div>
        </div>
      )}

      {/* Modal de Pago */}
      <PaymentModal
        open={paymentModalOpen}
        title={t.pos.chargeTitle}
        totalCop={totals.totalCop}
        submitting={submitting}
        error={error}
        onClose={() => setPaymentModalOpen(false)}
        onConfirm={(pay) =>
          void submitOrder({
            payImmediately: true,
            paymentMethod: pay.paymentMethod,
            amountPaidCop: pay.amountPaidCop,
          })
        }
      />

      {/* Comprobante Imprimible */}
      <ReceiptModal
        order={receiptOrder}
        onClose={() => setReceiptOrder(null)}
      />
    </div>
  );
}
