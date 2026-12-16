'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  BarChart3,
  ChefHat,
  ClipboardList,
  Flame,
  LayoutGrid,
  LogOut,
  Menu,
  ReceiptText,
  ShieldCheck,
  Users,
  UtensilsCrossed,
  X,
} from 'lucide-react';
import type { AuthUser } from '@/types/pos';
import { hasPermission } from '@/domain/rbac';
import { usePreferences } from './PreferencesProvider';
import { PreferencesControls } from './PreferencesControls';

interface AppShellProps {
  user: AuthUser;
  children: React.ReactNode;
}

interface NavItem {
  href: string;
  label: string;
  shortLabel: string;
  icon: React.ComponentType<{ className?: string }>;
  visible: boolean;
}

export function AppShell({ user, children }: AppShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { t } = usePreferences();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const navItems: NavItem[] = [
    {
      href: '/',
      label: t.nav.pos,
      shortLabel: t.nav.posShort,
      icon: UtensilsCrossed,
      visible: true,
    },
    {
      href: '/mesas',
      label: t.nav.tables,
      shortLabel: t.nav.tablesShort,
      icon: LayoutGrid,
      visible: hasPermission(user.role, 'tables:view'),
    },
    {
      href: '/cocina',
      label: t.nav.kitchen,
      shortLabel: t.nav.kitchenShort,
      icon: ChefHat,
      visible: hasPermission(user.role, 'kitchen:view'),
    },
    {
      href: '/historial',
      label: t.nav.history,
      shortLabel: t.nav.historyShort,
      icon: ReceiptText,
      visible: hasPermission(user.role, 'history:view'),
    },
    {
      href: '/reportes',
      label: t.nav.reports,
      shortLabel: t.nav.reportsShort,
      icon: BarChart3,
      visible: hasPermission(user.role, 'reports:view'),
    },
    {
      href: '/menu-admin',
      label: t.nav.menuAdmin,
      shortLabel: t.nav.menuAdminShort,
      icon: ClipboardList,
      visible: hasPermission(user.role, 'menu:manage'),
    },
    {
      href: '/usuarios',
      label: t.nav.users,
      shortLabel: t.nav.usersShort,
      icon: Users,
      visible: hasPermission(user.role, 'users:manage'),
    },
  ].filter((item) => item.visible);

  async function handleLogout() {
    setLoggingOut(true);
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
      router.push('/login');
      router.refresh();
    } finally {
      setLoggingOut(false);
    }
  }

  const roleBadgeClass =
    user.role === 'ADMIN'
      ? 'bg-indigo-500/20 text-indigo-200 border-indigo-400/30'
      : user.role === 'CASHIER'
        ? 'bg-emerald-500/20 text-emerald-200 border-emerald-400/30'
        : 'bg-amber-500/20 text-amber-200 border-amber-400/30';

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-stone-50 text-slate-900">
      {/* Sidebar fijo Desktop (lg+) */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 bg-zinc-950 text-zinc-100 border-r border-zinc-800 z-30">
        <div className="flex items-center gap-3 px-5 py-5 border-b border-zinc-800/80">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-orange-500 to-orange-700 text-white shadow-lg shadow-orange-600/25">
            <Flame className="h-5 w-5" />
          </div>
          <div>
            <p className="font-extrabold tracking-tight text-white leading-tight">
              BT Restaurant
            </p>
            <p className="text-xs text-zinc-400 font-medium">
              {t.common.brandSubtitle}
            </p>
          </div>
        </div>

        <nav
          className="flex-1 px-3 py-4 space-y-1 overflow-y-auto"
          aria-label="Navegación principal"
        >
          {navItems.map((item) => {
            const Icon = item.icon;
            const active =
              item.href === '/'
                ? pathname === '/'
                : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-all ${
                  active
                    ? 'bg-orange-600 text-white shadow-md shadow-orange-600/25'
                    : 'text-zinc-400 hover:text-white hover:bg-zinc-900'
                }`}
              >
                <Icon className="h-4.5 w-4.5 shrink-0" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="p-4 border-t border-zinc-800/80 space-y-3">
          <PreferencesControls variant="sidebar" />

          <div className="rounded-xl bg-zinc-900/90 p-3 border border-zinc-800">
            <div className="flex items-center justify-between gap-2 mb-1">
              <p className="text-xs font-bold text-white truncate">{user.name}</p>
              <span
                className={`inline-flex items-center gap-1 text-[10px] font-bold uppercase px-2 py-0.5 rounded-full border ${roleBadgeClass}`}
              >
                <ShieldCheck className="h-3 w-3" />
                {t.roles[user.role]}
              </span>
            </div>
            <p className="text-[11px] text-zinc-400 truncate">{user.email}</p>
          </div>

          <button
            type="button"
            onClick={handleLogout}
            disabled={loggingOut}
            className="w-full flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl text-xs font-semibold text-zinc-300 hover:text-white bg-zinc-900 hover:bg-red-600/90 border border-zinc-800 hover:border-red-500 transition-colors cursor-pointer disabled:opacity-50"
          >
            <LogOut className="h-4 w-4" />
            <span>{loggingOut ? t.common.loggingOut : t.common.logout}</span>
          </button>
        </div>
      </aside>

      {/* Topbar Tablet & Mobile (< lg) */}
      <header className="lg:hidden sticky top-0 z-30 bg-zinc-950 text-white border-b border-zinc-800 px-4 py-3 flex items-center justify-between gap-2">
        <Link href="/" className="flex items-center gap-2.5 min-w-0">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-orange-500 to-orange-700 text-white shadow shrink-0">
            <Flame className="h-4.5 w-4.5" />
          </div>
          <div className="min-w-0">
            <p className="font-extrabold text-sm leading-tight truncate">
              BT Restaurant
            </p>
            <p className="text-[11px] text-zinc-400 truncate">
              {user.name} · {t.roles[user.role]}
            </p>
          </div>
        </Link>

        <div className="flex items-center gap-1.5 shrink-0">
          <PreferencesControls variant="topbar" />
          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-label={t.nav.menuTitle}
            className="p-2 rounded-xl bg-zinc-900 border border-zinc-800 text-zinc-200 hover:text-white cursor-pointer"
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </header>

      {/* Drawer desplegable para Tablet / Mobile */}
      {mobileMenuOpen && (
        <div className="lg:hidden fixed inset-0 z-40 bg-black/60 backdrop-blur-xs">
          <div className="absolute right-0 top-0 bottom-0 w-72 max-w-[85vw] bg-zinc-950 text-zinc-100 p-4 flex flex-col justify-between shadow-2xl border-l border-zinc-800">
            <div>
              <div className="flex items-center justify-between pb-4 border-b border-zinc-800">
                <p className="font-bold text-white">{t.nav.menuTitle}</p>
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  aria-label={t.common.close}
                  className="p-1.5 rounded-lg bg-zinc-900 text-zinc-300 cursor-pointer"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <nav className="mt-4 space-y-1">
                {navItems.map((item) => {
                  const Icon = item.icon;
                  const active =
                    item.href === '/'
                      ? pathname === '/'
                      : pathname.startsWith(item.href);
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setMobileMenuOpen(false)}
                      className={`flex items-center gap-3 px-3.5 py-3 rounded-xl text-sm font-semibold ${
                        active
                          ? 'bg-orange-600 text-white'
                          : 'text-zinc-300 hover:bg-zinc-900'
                      }`}
                    >
                      <Icon className="h-4.5 w-4.5" />
                      <span>{item.label}</span>
                    </Link>
                  );
                })}
              </nav>
            </div>

            <div className="pt-4 border-t border-zinc-800 space-y-3">
              <PreferencesControls variant="sidebar" />
              <div className="px-2">
                <p className="text-xs font-bold text-white">{user.name}</p>
                <p className="text-xs text-zinc-400">{user.email}</p>
              </div>
              <button
                type="button"
                onClick={handleLogout}
                disabled={loggingOut}
                className="w-full flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl text-sm font-semibold bg-red-600/90 hover:bg-red-600 text-white cursor-pointer"
              >
                <LogOut className="h-4 w-4" />
                <span>{t.common.logout}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Contenido principal */}
      <main className="flex-1 lg:pl-64 pb-20 md:pb-6 min-w-0">{children}</main>

      {/* Barra de navegación inferior fija en Celular (< md) */}
      <nav
        aria-label="Navegación rápida móvil"
        className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-white/95 backdrop-blur border-t border-stone-200 px-1 py-1.5 flex items-center justify-around shadow-lg"
      >
        {navItems.slice(0, 5).map((item) => {
          const Icon = item.icon;
          const active =
            item.href === '/'
              ? pathname === '/'
              : pathname.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex flex-col items-center justify-center gap-0.5 px-2 py-1 rounded-xl min-w-[56px] transition-colors ${
                active ? 'text-orange-600 font-bold' : 'text-stone-500 font-medium'
              }`}
            >
              <Icon className="h-5 w-5" />
              <span className="text-[10px] leading-none">{item.shortLabel}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
