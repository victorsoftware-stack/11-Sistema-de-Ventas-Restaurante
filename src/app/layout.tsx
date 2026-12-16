import type { Metadata, Viewport } from 'next';
import {
  JetBrains_Mono,
  Lora,
  Plus_Jakarta_Sans,
} from 'next/font/google';
import { connection } from 'next/server';
import { PreferencesProvider } from '@/components/PreferencesProvider';
import './globals.css';

const plusJakarta = Plus_Jakarta_Sans({
  variable: '--font-jakarta',
  subsets: ['latin'],
  weight: ['400', '500', '600', '700', '800'],
});

const loraEditorial = Lora({
  variable: '--font-lora',
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
});

const jetbrainsMono = JetBrains_Mono({
  variable: '--font-mono-code',
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
});

export const metadata: Metadata = {
  title: 'BT Restaurant | Sistema POS & Gestión de Ventas',
  description:
    'Plataforma moderna de punto de venta, comandas en cocina, mesas y reportes financieros para BT Restaurant (Colombia - COP).',
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#18181b',
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  await connection();

  return (
    <html
      lang="es"
      className={`${plusJakarta.variable} ${loraEditorial.variable} ${jetbrainsMono.variable} font-mode-sans h-full antialiased`}
    >
      <body className="min-h-full bg-stone-50 text-slate-900 font-sans selection:bg-orange-200 selection:text-orange-950">
        <PreferencesProvider>{children}</PreferencesProvider>
      </body>
    </html>
  );
}
