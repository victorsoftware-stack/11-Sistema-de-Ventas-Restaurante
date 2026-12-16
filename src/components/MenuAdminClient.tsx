'use client';

import { useState } from 'react';
import { CheckCircle2, Plus, Save, X } from 'lucide-react';
import type { CategoryDto, ProductDto } from '@/types/pos';
import { formatCop } from '@/domain/pricing';
import { usePreferences } from './PreferencesProvider';

interface MenuAdminClientProps {
  initialCategories: CategoryDto[];
  initialProducts: ProductDto[];
}

const AVAILABLE_IMAGES = [
  { label: 'Bandeja BT Especial', url: '/images/menu/bandeja-bt.jpg' },
  { label: 'Lomo Fino a la Pimienta', url: '/images/menu/lomo-pimienta.jpg' },
  { label: 'Salmón en Maracuyá', url: '/images/menu/salmon-maracuya.jpg' },
  { label: 'Pechuga Parrilla', url: '/images/menu/pechuga-parrilla.jpg' },
  { label: 'Double Smash Burger', url: '/images/menu/burger-bt-doble.jpg' },
  { label: 'Costillas BBQ', url: '/images/menu/costillas-bbq.jpg' },
  { label: 'Churrasco 300g', url: '/images/menu/churrasco-300g.jpg' },
  { label: 'Empanadas Criollas', url: '/images/menu/empanadas-criollas.jpg' },
  { label: 'Patacones con Hogao', url: '/images/menu/patacones-hogao.jpg' },
  { label: 'Chicharrón Crocante', url: '/images/menu/chicharron-crocante.jpg' },
  { label: 'Limonada de Coco', url: '/images/menu/limonada-coco.jpg' },
  { label: 'Limonada Cerezada', url: '/images/menu/limonada-cerezada.jpg' },
  { label: 'Jugo de Lulo', url: '/images/menu/jugo-lulo.jpg' },
  { label: 'Capuccino Origen', url: '/images/menu/cafe-origen.jpg' },
  { label: 'Cheesecake Frutos Rojos', url: '/images/menu/cheesecake-frutos-rojos.jpg' },
  { label: 'Brownie con Helado', url: '/images/menu/brownie-helado.jpg' },
];

export function MenuAdminClient({
  initialCategories,
  initialProducts,
}: MenuAdminClientProps) {
  const { t } = usePreferences();
  const [products, setProducts] = useState<ProductDto[]>(initialProducts);
  const [showModal, setShowModal] = useState(false);
  const [savingId, setSavingId] = useState<number | null>(null);
  const [priceDrafts, setPriceDrafts] = useState<Record<number, string>>({});
  const [toast, setToast] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const [newSku, setNewSku] = useState('');
  const [newName, setNewName] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [newPrice, setNewPrice] = useState('28000');
  const [newCategoryId, setNewCategoryId] = useState<number>(
    initialCategories[0]?.id ?? 1
  );
  const [newImageUrl, setNewImageUrl] = useState(AVAILABLE_IMAGES[0].url);
  const [creating, setCreating] = useState(false);

  async function refresh() {
    const res = await fetch('/api/products');
    if (res.ok) {
      const data = await res.json();
      setProducts(data.products ?? []);
    }
  }

  async function toggleAvailability(product: ProductDto) {
    setSavingId(product.id);
    try {
      const res = await fetch(`/api/products/${product.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isAvailable: !product.isAvailable }),
      });
      if (res.ok) {
        await refresh();
      }
    } finally {
      setSavingId(null);
    }
  }

  async function savePrice(product: ProductDto) {
    const raw = priceDrafts[product.id];
    const parsed = Number(raw);
    if (!Number.isInteger(parsed) || parsed < 1000) return;

    setSavingId(product.id);
    try {
      const res = await fetch(`/api/products/${product.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ priceCop: parsed }),
      });
      if (res.ok) {
        await refresh();
        setToast(`Precio de "${product.name}" actualizado a ${formatCop(parsed)}.`);
        setTimeout(() => setToast(null), 3500);
      }
    } finally {
      setSavingId(null);
    }
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setCreating(true);
    setFormError(null);
    try {
      const res = await fetch('/api/products', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sku: newSku,
          name: newName,
          description: newDesc,
          priceCop: Number(newPrice),
          categoryId: newCategoryId,
          imageUrl: newImageUrl,
          isAvailable: true,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFormError(data.error ?? 'Error al crear platillo.');
        return;
      }
      setShowModal(false);
      setNewSku('');
      setNewName('');
      setNewDesc('');
      await refresh();
      setToast(`Platillo "${data.product.name}" creado en Neon Postgres.`);
      setTimeout(() => setToast(null), 3500);
    } finally {
      setCreating(false);
    }
  }

  return (
    <div className="p-4 sm:p-6 space-y-5">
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
            {t.menuAdmin.title}
          </h1>
          <p className="text-xs sm:text-sm text-stone-500">
            {t.menuAdmin.subtitle}
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setFormError(null);
            setShowModal(true);
          }}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-orange-600 hover:bg-orange-700 text-white px-4 py-2.5 text-xs font-bold shadow cursor-pointer"
        >
          <Plus className="h-4 w-4" />
          <span>{t.menuAdmin.newDish}</span>
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {products.map((p) => {
          const draft = priceDrafts[p.id] ?? String(p.priceCop);
          const dirty = Number(draft) !== p.priceCop;
          return (
            <div
              key={p.id}
              className="rounded-2xl bg-white border border-stone-200 p-4 flex gap-3.5 shadow-2xs"
            >
              <img
                src={p.imageUrl}
                alt={p.name}
                className="h-20 w-20 rounded-xl object-cover shrink-0 border border-stone-200"
              />
              <div className="flex-1 min-w-0 space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-[10px] font-bold uppercase text-orange-600">
                      {p.categoryName} · {p.sku}
                    </p>
                    <h2 className="text-sm font-extrabold text-slate-950 truncate">
                      {p.name}
                    </h2>
                  </div>
                  <button
                    type="button"
                    disabled={savingId === p.id}
                    onClick={() => void toggleAvailability(p)}
                    className={`shrink-0 px-2.5 py-1 rounded-full text-[10px] font-bold border cursor-pointer ${
                      p.isAvailable
                        ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                        : 'bg-red-50 text-red-800 border-red-200'
                    }`}
                  >
                    {p.isAvailable ? t.menuAdmin.available : t.menuAdmin.soldOut}
                  </button>
                </div>

                <div className="flex items-center gap-1.5">
                  <input
                    type="number"
                    min={1000}
                    step={500}
                    aria-label={`Precio de ${p.name}`}
                    value={draft}
                    onChange={(e) =>
                      setPriceDrafts((prev) => ({ ...prev, [p.id]: e.target.value }))
                    }
                    className="w-28 rounded-lg border border-stone-300 px-2.5 py-1.5 text-xs font-mono font-bold text-slate-900"
                  />
                  {dirty && (
                    <button
                      type="button"
                      disabled={savingId === p.id}
                      onClick={() => void savePrice(p)}
                      className="inline-flex items-center gap-1 rounded-lg bg-zinc-900 text-white px-2.5 py-1.5 text-xs font-bold cursor-pointer"
                    >
                      <Save className="h-3.5 w-3.5" />
                      <span>{t.menuAdmin.save}</span>
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {showModal && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={handleCreate}
            className="bg-white w-full max-w-lg rounded-2xl shadow-2xl border border-stone-200 overflow-hidden"
          >
            <div className="px-5 py-4 bg-zinc-950 text-white flex items-center justify-between">
              <h2 className="font-bold text-sm">Agregar Nuevo Platillo</h2>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="p-1 rounded-lg hover:bg-zinc-800 cursor-pointer"
              >
                <X className="h-4.5 w-4.5" />
              </button>
            </div>

            <div className="p-5 space-y-3.5 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">SKU</label>
                  <input
                    required
                    value={newSku}
                    onChange={(e) => setNewSku(e.target.value.toUpperCase())}
                    placeholder="BT-ESP-01"
                    className="w-full rounded-xl border border-stone-300 px-3 py-2 font-mono"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Precio (COP)
                  </label>
                  <input
                    type="number"
                    required
                    min={1000}
                    step={500}
                    value={newPrice}
                    onChange={(e) => setNewPrice(e.target.value)}
                    className="w-full rounded-xl border border-stone-300 px-3 py-2 font-mono font-bold"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Nombre del platillo
                </label>
                <input
                  required
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="Ej. Cazuela de Mariscos BT"
                  className="w-full rounded-xl border border-stone-300 px-3 py-2"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Descripción
                </label>
                <textarea
                  required
                  rows={2}
                  value={newDesc}
                  onChange={(e) => setNewDesc(e.target.value)}
                  placeholder="Ingredientes y preparación (mínimo 10 caracteres)"
                  className="w-full rounded-xl border border-stone-300 px-3 py-2"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Categoría
                  </label>
                  <select
                    value={newCategoryId}
                    onChange={(e) => setNewCategoryId(Number(e.target.value))}
                    className="w-full rounded-xl border border-stone-300 px-3 py-2 bg-white"
                  >
                    {initialCategories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Fotografía real
                  </label>
                  <select
                    value={newImageUrl}
                    onChange={(e) => setNewImageUrl(e.target.value)}
                    className="w-full rounded-xl border border-stone-300 px-3 py-2 bg-white"
                  >
                    {AVAILABLE_IMAGES.map((img) => (
                      <option key={img.url} value={img.url}>
                        {img.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {formError && (
                <p
                  role="alert"
                  className="rounded-xl bg-red-50 border border-red-200 px-3 py-2 text-red-700 font-semibold"
                >
                  {formError}
                </p>
              )}
            </div>

            <div className="px-5 py-3.5 bg-stone-50 border-t border-stone-200 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="px-4 py-2 rounded-xl text-xs font-bold text-stone-700 hover:bg-stone-200 cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={creating}
                className="px-5 py-2 rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-xs font-bold cursor-pointer disabled:opacity-50"
              >
                {creating ? 'Guardando...' : 'Crear Platillo'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
