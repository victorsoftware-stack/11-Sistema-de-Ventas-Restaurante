'use client';

import { useState } from 'react';
import { CheckCircle2, ShieldCheck, UserPlus, X } from 'lucide-react';
import type { AuthUser, StaffUserDto } from '@/types/pos';
import type { UserRole } from '@/infrastructure/db/schema';
import { usePreferences } from './PreferencesProvider';

interface UsersAdminClientProps {
  currentUser: AuthUser;
  initialUsers: StaffUserDto[];
}

export function UsersAdminClient({
  currentUser,
  initialUsers,
}: UsersAdminClientProps) {
  const { t } = usePreferences();
  const [staff, setStaff] = useState<StaffUserDto[]>(initialUsers);
  const [showModal, setShowModal] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<UserRole>('WAITER');
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  async function refresh() {
    const res = await fetch('/api/users');
    if (res.ok) {
      const data = await res.json();
      setStaff(data.users ?? []);
    }
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setCreating(true);
    setError(null);
    try {
      const res = await fetch('/api/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, password, role }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? 'Error al crear colaborador.');
        return;
      }
      setShowModal(false);
      setName('');
      setEmail('');
      setPassword('');
      await refresh();
      setToast(`${data.user.name} (${t.roles[data.user.role as UserRole]}).`);
      setTimeout(() => setToast(null), 4000);
    } finally {
      setCreating(false);
    }
  }

  async function updateUser(
    id: number,
    patch: { role?: UserRole; active?: boolean }
  ) {
    const res = await fetch(`/api/users/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(patch),
    });
    if (res.ok) {
      await refresh();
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
            {t.usersAdmin.title}
          </h1>
          <p className="text-xs sm:text-sm text-stone-500">
            {t.usersAdmin.subtitle}
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setError(null);
            setShowModal(true);
          }}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-orange-600 hover:bg-orange-700 text-white px-4 py-2.5 text-xs font-bold shadow cursor-pointer"
        >
          <UserPlus className="h-4 w-4" />
          <span>{t.usersAdmin.newStaff}</span>
        </button>
      </div>

      {/* Guía de Roles */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        {(['ADMIN', 'CASHIER', 'WAITER'] as const).map((r) => (
          <div
            key={r}
            className="rounded-2xl bg-white border border-stone-200 p-4 space-y-1"
          >
            <div className="flex items-center gap-1.5 text-xs font-extrabold text-slate-950">
              <ShieldCheck className="h-4 w-4 text-orange-600" />
              <span>{t.roles[r]}</span>
            </div>
            <p className="text-xs text-stone-500">{t.roles[`${r}_DESC`]}</p>
          </div>
        ))}
      </div>

      {/* Listado de personal */}
      <div className="space-y-2.5">
        {staff.map((u) => {
          const isSelf = u.id === currentUser.id;
          return (
            <div
              key={u.id}
              className="rounded-2xl bg-white border border-stone-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div className="space-y-0.5">
                <div className="flex items-center gap-2">
                  <p className="font-extrabold text-sm text-slate-950">{u.name}</p>
                  {isSelf && (
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-indigo-100 text-indigo-800">
                      {t.usersAdmin.yourAccount}
                    </span>
                  )}
                  <span
                    className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                      u.active
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-red-100 text-red-800'
                    }`}
                  >
                    {u.active ? t.usersAdmin.active : t.usersAdmin.inactive}
                  </span>
                </div>
                <p className="text-xs text-stone-500">{u.email}</p>
              </div>

              <div className="flex items-center gap-2">
                <select
                  aria-label={`Rol de ${u.name}`}
                  disabled={isSelf}
                  value={u.role}
                  onChange={(e) =>
                    void updateUser(u.id, { role: e.target.value as UserRole })
                  }
                  className="rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs font-bold text-slate-900 disabled:opacity-50"
                >
                  <option value="ADMIN">Administrador</option>
                  <option value="CASHIER">Cajero</option>
                  <option value="WAITER">Mesero</option>
                </select>

                <button
                  type="button"
                  disabled={isSelf}
                  onClick={() => void updateUser(u.id, { active: !u.active })}
                  className={`px-3 py-2 rounded-xl text-xs font-bold border cursor-pointer disabled:opacity-40 ${
                    u.active
                      ? 'border-red-200 bg-red-50 text-red-700 hover:bg-red-100'
                      : 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                  }`}
                >
                  {u.active ? t.usersAdmin.deactivate : t.usersAdmin.reactivate}
                </button>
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
            className="bg-white w-full max-w-md rounded-2xl shadow-2xl border border-stone-200 overflow-hidden"
          >
            <div className="px-5 py-4 bg-zinc-950 text-white flex items-center justify-between">
              <h2 className="font-bold text-sm">Registrar Nuevo Colaborador</h2>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="p-1 rounded-lg hover:bg-zinc-800 cursor-pointer"
              >
                <X className="h-4.5 w-4.5" />
              </button>
            </div>

            <div className="p-5 space-y-3.5 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Nombre completo
                </label>
                <input
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Ej. Laura Gómez"
                  className="w-full rounded-xl border border-stone-300 px-3 py-2.5"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Correo electrónico
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="laura@btrestaurant.co"
                  className="w-full rounded-xl border border-stone-300 px-3 py-2.5"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Contraseña segura (mín. 8 chars, 1 mayúscula y 1 número)
                </label>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Ej. Mesero2026!"
                  className="w-full rounded-xl border border-stone-300 px-3 py-2.5"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Rol</label>
                <select
                  value={role}
                  onChange={(e) => setRole(e.target.value as UserRole)}
                  className="w-full rounded-xl border border-stone-300 px-3 py-2.5 bg-white font-semibold"
                >
                  <option value="WAITER">Mesero</option>
                  <option value="CASHIER">Cajero</option>
                  <option value="ADMIN">Administrador</option>
                </select>
              </div>

              {error && (
                <p
                  role="alert"
                  className="rounded-xl bg-red-50 border border-red-200 px-3 py-2 text-red-700 font-semibold"
                >
                  {error}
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
                {creating ? 'Creando...' : 'Crear Cuenta'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
