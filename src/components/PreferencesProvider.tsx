'use client';

import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useSyncExternalStore,
} from 'react';
import {
  DICTIONARY,
  type Locale,
  type ThemeMode,
  type Translations,
  type TypographyMode,
} from '@/i18n/translations';

interface PreferencesSnapshot {
  locale: Locale;
  theme: ThemeMode;
  typography: TypographyMode;
}

interface PreferencesContextValue extends PreferencesSnapshot {
  setLocale: (l: Locale) => void;
  toggleLocale: () => void;
  setTheme: (t: ThemeMode) => void;
  toggleTheme: () => void;
  setTypography: (f: TypographyMode) => void;
  cycleTypography: () => void;
  t: Translations;
  dateLocale: string;
}

const PreferencesContext = createContext<PreferencesContextValue | null>(null);

const STORAGE_LOCALE = 'bt_locale';
const STORAGE_THEME = 'bt_theme';
const STORAGE_FONT = 'bt_typography';

const DEFAULT_SNAPSHOT: PreferencesSnapshot = {
  locale: 'es',
  theme: 'day',
  typography: 'sans',
};

let cachedSnapshot: PreferencesSnapshot | null = null;
const listeners = new Set<() => void>();

function readSnapshotFromStorage(): PreferencesSnapshot {
  if (typeof window === 'undefined') return DEFAULT_SNAPSHOT;
  if (cachedSnapshot) return cachedSnapshot;

  try {
    const savedLocale = localStorage.getItem(STORAGE_LOCALE);
    const savedTheme = localStorage.getItem(STORAGE_THEME);
    const savedFont = localStorage.getItem(STORAGE_FONT);

    const locale: Locale = savedLocale === 'en' ? 'en' : 'es';
    const theme: ThemeMode =
      savedTheme === 'night' ||
      (!savedTheme &&
        window.matchMedia?.('(prefers-color-scheme: dark)').matches)
        ? 'night'
        : 'day';
    const typography: TypographyMode =
      savedFont === 'serif' || savedFont === 'mono' ? savedFont : 'sans';

    cachedSnapshot = { locale, theme, typography };
    return cachedSnapshot;
  } catch {
    cachedSnapshot = DEFAULT_SNAPSHOT;
    return cachedSnapshot;
  }
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function getServerSnapshot(): PreferencesSnapshot {
  return DEFAULT_SNAPSHOT;
}

function updateSnapshot(patch: Partial<PreferencesSnapshot>) {
  const current = readSnapshotFromStorage();
  const next: PreferencesSnapshot = { ...current, ...patch };
  cachedSnapshot = next;
  try {
    localStorage.setItem(STORAGE_LOCALE, next.locale);
    localStorage.setItem(STORAGE_THEME, next.theme);
    localStorage.setItem(STORAGE_FONT, next.typography);
  } catch {}
  for (const l of listeners) l();
}

function applyToDocument(
  locale: Locale,
  theme: ThemeMode,
  typography: TypographyMode
) {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  root.lang = locale;
  root.classList.toggle('dark', theme === 'night');
  root.classList.remove('font-mode-sans', 'font-mode-serif', 'font-mode-mono');
  root.classList.add(`font-mode-${typography}`);
}

export function PreferencesProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const snapshot = useSyncExternalStore(
    subscribe,
    readSnapshotFromStorage,
    getServerSnapshot
  );

  useEffect(() => {
    applyToDocument(snapshot.locale, snapshot.theme, snapshot.typography);
  }, [snapshot.locale, snapshot.theme, snapshot.typography]);

  const value = useMemo<PreferencesContextValue>(
    () => ({
      locale: snapshot.locale,
      theme: snapshot.theme,
      typography: snapshot.typography,
      setLocale: (locale) => updateSnapshot({ locale }),
      toggleLocale: () =>
        updateSnapshot({ locale: snapshot.locale === 'es' ? 'en' : 'es' }),
      setTheme: (theme) => updateSnapshot({ theme }),
      toggleTheme: () =>
        updateSnapshot({ theme: snapshot.theme === 'day' ? 'night' : 'day' }),
      setTypography: (typography) => updateSnapshot({ typography }),
      cycleTypography: () => {
        const order: TypographyMode[] = ['sans', 'serif', 'mono'];
        const next =
          order[(order.indexOf(snapshot.typography) + 1) % order.length];
        updateSnapshot({ typography: next });
      },
      t: DICTIONARY[snapshot.locale],
      dateLocale: snapshot.locale === 'en' ? 'en-US' : 'es-CO',
    }),
    [snapshot.locale, snapshot.theme, snapshot.typography]
  );

  return (
    <PreferencesContext.Provider value={value}>
      {children}
    </PreferencesContext.Provider>
  );
}

export function usePreferences(): PreferencesContextValue {
  const ctx = useContext(PreferencesContext);
  if (!ctx) {
    throw new Error('usePreferences debe usarse dentro de PreferencesProvider');
  }
  return ctx;
}
