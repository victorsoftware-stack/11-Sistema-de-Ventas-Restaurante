'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  Flame,
  Lock,
  Mail,
  ShieldCheck,
  UserCheck,
  Utensils,
  Wallet,
  ArrowRight,
  Eye,
  EyeOff,
} from 'lucide-react';

const DEMO_ACCOUNTS = [
  {
    role: 'Administrador',
    email: 'admin@btrestaurant.co',
    pass: 'BtRest2026!',
    desc: 'Control total, menú, usuarios, reportes y auditoría',
    icon: ShieldCheck,
    badge: 'bg-indigo-100 text-indigo-800 border-indigo-200',
  },
  {
    role: 'Cajero',
    email: 'cajero@btrestaurant.co',
    pass: 'BtRest2026!',
    desc: 'POS, cobro en caja, cierre de mesas y reportes',
    icon: Wallet,
    badge: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  },
  {
    role: 'Mesero',
    email: 'mesero@btrestaurant.co',
    pass: 'BtRest2026!',
    desc: 'Toma de comandas en mesa y seguimiento en cocina',
    icon: Utensils,
    badge: 'bg-amber-100 text-amber-800 border-amber-200',
  },
] as const;

export function LoginForm() {
  const router = useRouter();
  const [email, setEmail] = useState('admin@btrestaurant.co');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submitCredentials(targetEmail: string, targetPassword: string) {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: targetEmail, password: targetPassword }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? 'Credenciales inválidas.');
        return;
      }

      router.push('/');
      router.refresh();
    } catch {
      setError('No fue posible conectar con el servidor.');
    } finally {
      setLoading(false);
    }
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    void submitCredentials(email, password);
  }

  return (
    <div className="min-h-screen grid lg:grid-cols-2 bg-stone-50">
      {/* Panel visual gastronómico (visible en Desktop/Tablet) */}
      <div className="hidden lg:flex relative flex-col justify-between bg-zinc-950 text-white p-10 overflow-hidden">
        <img
          src="/images/menu/lomo-pimienta.jpg"
          alt="Lomo Fino a la Pimienta de BT Restaurant"
          className="absolute inset-0 h-full w-full object-cover opacity-35"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-zinc-950 via-zinc-950/75 to-zinc-950/50" />

        <div className="relative z-10 flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-orange-500 to-orange-700 shadow-lg shadow-orange-600/30">
            <Flame className="h-6 w-6 text-white" />
          </div>
          <div>
            <p className="text-xl font-extrabold tracking-tight">BT Restaurant</p>
            <p className="text-xs text-zinc-300 font-medium">
              Sistema Inteligente de Ventas · Colombia (COP)
            </p>
          </div>
        </div>

        <div className="relative z-10 space-y-6 max-w-lg">
          <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-orange-600/20 border border-orange-500/40 text-orange-300 text-xs font-bold uppercase tracking-wider">
            <UserCheck className="h-3.5 w-3.5" />
            Control por Roles RBAC & Seguridad OWASP
          </span>
          <h1 className="text-4xl font-extrabold tracking-tight leading-tight">
            Gestiona salón, cocina y caja en tiempo real desde cualquier dispositivo.
          </h1>
          <p className="text-zinc-300 text-sm leading-relaxed">
            Precios reales en pesos colombianos con Impoconsumo (8%), propina
            voluntaria, pagos en efectivo, tarjeta o Nequi/Daviplata y respaldo
            instantáneo en Neon Postgres.
          </p>

          <div className="grid grid-cols-3 gap-3 pt-2">
            <div className="rounded-2xl overflow-hidden border border-white/10 bg-white/5 backdrop-blur-xs">
              <img
                src="/images/menu/bandeja-bt.jpg"
                alt="Bandeja BT Especial"
                className="h-24 w-full object-cover"
              />
              <p className="p-2 text-[11px] font-semibold text-zinc-200 truncate">
                Bandeja BT · $42.000
              </p>
            </div>
            <div className="rounded-2xl overflow-hidden border border-white/10 bg-white/5 backdrop-blur-xs">
              <img
                src="/images/menu/burger-bt-doble.jpg"
                alt="BT Double Smash Burger"
                className="h-24 w-full object-cover"
              />
              <p className="p-2 text-[11px] font-semibold text-zinc-200 truncate">
                Smash Burger · $32.000
              </p>
            </div>
            <div className="rounded-2xl overflow-hidden border border-white/10 bg-white/5 backdrop-blur-xs">
              <img
                src="/images/menu/salmon-maracuya.jpg"
                alt="Salmón en Maracuyá"
                className="h-24 w-full object-cover"
              />
              <p className="p-2 text-[11px] font-semibold text-zinc-200 truncate">
                Salmón · $54.000
              </p>
            </div>
          </div>
        </div>

        <p className="relative z-10 text-xs text-zinc-400">
          © {new Date().getFullYear()} BT Restaurant · Arquitectura Next.js + Neon Postgres + Vercel
        </p>
      </div>

      {/* Panel de formulario de inicio de sesión */}
      <div className="flex flex-col justify-center px-5 py-8 sm:px-10 md:px-16 lg:px-14">
        <div className="w-full max-w-md mx-auto space-y-6">
          {/* Header móvil */}
          <div className="lg:hidden flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-orange-500 to-orange-700 text-white shadow-md">
              <Flame className="h-5.5 w-5.5" />
            </div>
            <div>
              <p className="text-lg font-extrabold text-slate-950">BT Restaurant</p>
              <p className="text-xs text-stone-500">Punto de Venta · Colombia (COP)</p>
            </div>
          </div>

          <div>
            <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-950">
              Iniciar sesión
            </h2>
            <p className="mt-1 text-sm text-stone-600">
              Ingresa con tu cuenta de Administrador, Cajero o Mesero.
            </p>
          </div>

          <form
            method="post"
            action="/api/auth/login"
            onSubmit={handleSubmit}
            className="bg-white rounded-2xl border border-stone-200 p-6 shadow-sm space-y-4"
          >
            <div>
              <label
                htmlFor="login-email"
                className="block text-xs font-bold text-slate-700 mb-1.5"
              >
                Correo electrónico
              </label>
              <div className="relative">
                <Mail className="h-4 w-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="login-email"
                  name="email"
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="usuario@btrestaurant.co"
                  className="w-full rounded-xl border border-stone-300 bg-stone-50/60 pl-10 pr-3.5 py-2.5 text-sm text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-orange-500"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="login-password"
                className="block text-xs font-bold text-slate-700 mb-1.5"
              >
                Contraseña
              </label>
              <div className="relative">
                <Lock className="h-4 w-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="login-password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Ingresa tu contraseña"
                  className="w-full rounded-xl border border-stone-300 bg-stone-50/60 pl-10 pr-10 py-2.5 text-sm text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-orange-500"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label="Mostrar u ocultar contraseña"
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-700 cursor-pointer"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>

            {error && (
              <div
                role="alert"
                className="rounded-xl bg-red-50 border border-red-200 px-3.5 py-2.5 text-xs font-semibold text-red-700"
              >
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-orange-600 hover:bg-orange-700 text-white py-3 text-sm font-bold shadow-md shadow-orange-600/25 transition-all disabled:opacity-60 cursor-pointer"
            >
              <span>{loading ? 'Verificando acceso...' : 'Ingresar a BT Restaurant'}</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>

          {/* Accesos rápidos de demostración por rol */}
          <div className="space-y-2.5">
            <p className="text-xs font-bold uppercase tracking-wider text-stone-500">
              Acceso rápido por rol (Cuentas de demostración)
            </p>
            <div className="grid gap-2">
              {DEMO_ACCOUNTS.map((acc) => {
                const Icon = acc.icon;
                return (
                  <button
                    key={acc.email}
                    type="button"
                    disabled={loading}
                    onClick={() => {
                      setEmail(acc.email);
                      setPassword(acc.pass);
                    }}
                    className="flex items-center justify-between gap-3 rounded-xl bg-white border border-stone-200 hover:border-orange-400 hover:bg-orange-50/40 px-3.5 py-2.5 text-left transition-all cursor-pointer disabled:opacity-50"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="h-9 w-9 rounded-xl bg-stone-100 flex items-center justify-center text-slate-700 shrink-0">
                        <Icon className="h-4.5 w-4.5" />
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-extrabold text-slate-900">
                            {acc.role}
                          </span>
                          <span
                            className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${acc.badge}`}
                          >
                            {acc.email}
                          </span>
                        </div>
                        <p className="text-[11px] text-stone-500 truncate mt-0.5">
                          {acc.desc}
                        </p>
                      </div>
                    </div>
                    <span className="text-[11px] font-bold text-orange-600 shrink-0">
                      Cargar
                    </span>
                  </button>
                );
              })}
            </div>
            <p className="text-[11px] text-stone-500 text-center">
              Contraseña demo para los 3 roles:{' '}
              <code className="font-mono font-bold text-slate-700 bg-stone-200/70 px-1.5 py-0.5 rounded">
                BtRest2026!
              </code>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
