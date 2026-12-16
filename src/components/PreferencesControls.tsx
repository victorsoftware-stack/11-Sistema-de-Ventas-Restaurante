'use client';

import { Languages, Moon, Sun, Type } from 'lucide-react';
import { usePreferences } from './PreferencesProvider';

interface PreferencesControlsProps {
  variant?: 'sidebar' | 'topbar' | 'floating';
}

export function PreferencesControls({
  variant = 'topbar',
}: PreferencesControlsProps) {
  const { locale, toggleLocale, theme, toggleTheme, typography, cycleTypography, t } =
    usePreferences();

  const fontLabel =
    typography === 'sans'
      ? t.common.fontSans
      : typography === 'serif'
        ? t.common.fontSerif
        : t.common.fontMono;

  if (variant === 'sidebar') {
    return (
      <div className="grid grid-cols-3 gap-1.5" aria-label="Preferencias de interfaz">
        <button
          type="button"
          onClick={toggleLocale}
          title={t.common.language}
          className="flex items-center justify-center gap-1 px-2 py-2 rounded-xl text-[11px] font-bold bg-zinc-900 hover:bg-zinc-800 text-zinc-200 border border-zinc-800 cursor-pointer transition-colors"
        >
          <Languages className="h-3.5 w-3.5 text-orange-400 shrink-0" />
          <span>{locale.toUpperCase()}</span>
        </button>

        <button
          type="button"
          onClick={cycleTypography}
          title={`${t.common.typography}: ${fontLabel}`}
          className="flex items-center justify-center gap-1 px-2 py-2 rounded-xl text-[11px] font-bold bg-zinc-900 hover:bg-zinc-800 text-zinc-200 border border-zinc-800 cursor-pointer transition-colors"
        >
          <Type className="h-3.5 w-3.5 text-sky-400 shrink-0" />
          <span className="truncate">{fontLabel}</span>
        </button>

        <button
          type="button"
          onClick={toggleTheme}
          title={theme === 'day' ? t.common.nightMode : t.common.dayMode}
          className="flex items-center justify-center gap-1 px-2 py-2 rounded-xl text-[11px] font-bold bg-zinc-900 hover:bg-zinc-800 text-zinc-200 border border-zinc-800 cursor-pointer transition-colors"
        >
          {theme === 'day' ? (
            <>
              <Moon className="h-3.5 w-3.5 text-amber-300 shrink-0" />
              <span>{t.common.nightMode}</span>
            </>
          ) : (
            <>
              <Sun className="h-3.5 w-3.5 text-amber-400 shrink-0" />
              <span>{t.common.dayMode}</span>
            </>
          )}
        </button>
      </div>
    );
  }

  const isFloating = variant === 'floating';

  return (
    <div
      className={`inline-flex items-center gap-1.5 ${
        isFloating
          ? 'rounded-2xl bg-white/90 dark:bg-zinc-900/90 backdrop-blur border border-stone-200 dark:border-zinc-700 p-1.5 shadow-md'
          : ''
      }`}
    >
      <button
        type="button"
        onClick={toggleLocale}
        aria-label={t.common.language}
        className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-[11px] font-bold border transition-colors cursor-pointer ${
          isFloating
            ? 'bg-stone-100 hover:bg-stone-200 text-slate-800 border-stone-200'
            : 'bg-zinc-900 hover:bg-zinc-800 text-zinc-200 border-zinc-800'
        }`}
      >
        <Languages className="h-3.5 w-3.5 text-orange-500" />
        <span>{locale.toUpperCase()}</span>
      </button>

      <button
        type="button"
        onClick={cycleTypography}
        aria-label={t.common.typography}
        className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-[11px] font-bold border transition-colors cursor-pointer ${
          isFloating
            ? 'bg-stone-100 hover:bg-stone-200 text-slate-800 border-stone-200'
            : 'bg-zinc-900 hover:bg-zinc-800 text-zinc-200 border-zinc-800'
        }`}
      >
        <Type className="h-3.5 w-3.5 text-sky-500" />
        <span className="hidden sm:inline">{fontLabel}</span>
      </button>

      <button
        type="button"
        onClick={toggleTheme}
        aria-label={theme === 'day' ? t.common.nightMode : t.common.dayMode}
        className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-[11px] font-bold border transition-colors cursor-pointer ${
          isFloating
            ? 'bg-stone-100 hover:bg-stone-200 text-slate-800 border-stone-200'
            : 'bg-zinc-900 hover:bg-zinc-800 text-zinc-200 border-zinc-800'
        }`}
      >
        {theme === 'day' ? (
          <Moon className="h-3.5 w-3.5 text-amber-500" />
        ) : (
          <Sun className="h-3.5 w-3.5 text-amber-400" />
        )}
        <span className="hidden sm:inline">
          {theme === 'day' ? t.common.nightMode : t.common.dayMode}
        </span>
      </button>
    </div>
  );
}
