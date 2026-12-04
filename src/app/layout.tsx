import type { Metadata, Viewport } from 'next';
import { Inter } from 'next/font/google';
import { NextIntlClientProvider } from 'next-intl';
import { getLocale, getMessages } from 'next-intl/server';
import { Providers } from '@/components/providers';
import { Navbar } from '@/components/layout/navbar';
import { getCurrentUser } from '@/lib/auth';
import { createAdminSupabase } from '@/lib/supabase/admin';
import 'leaflet/dist/leaflet.css';
import './globals.css';

const inter = Inter({ subsets: ['latin', 'cyrillic'] });

export const metadata: Metadata = {
  title: {
    default: 'Yordam — O‘zbekiston Xayriya va Yordam Xaritasi',
    template: '%s | Yordam',
  },
  description:
    'O‘zbekiston bo‘ylab yordamga muhtoj insonlarga tezkor va shaffof ko‘mak berish platformasi.',
  manifest: '/manifest.json',
  openGraph: {
    title: 'Yordam — Uzbekistan Charity & Donation Map',
    description:
      'Find verified people in need across Uzbekistan and donate directly.',
    type: 'website',
    locale: 'uz_UZ',
  },
};

export const viewport: Viewport = {
  themeColor: '#6366f1',
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
};

async function getSiteName(): Promise<string> {
  try {
    if (!process.env.SUPABASE_URL && !process.env.NEXT_PUBLIC_SUPABASE_URL) {
      return process.env.NEXT_PUBLIC_SITE_NAME || 'Yordam';
    }
    const supabase = createAdminSupabase();
    const { data } = await supabase
      .from('site_settings')
      .select('site_name')
      .eq('id', 1)
      .maybeSingle();
    return data?.site_name || process.env.NEXT_PUBLIC_SITE_NAME || 'Yordam';
  } catch {
    return process.env.NEXT_PUBLIC_SITE_NAME || 'Yordam';
  }
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const [locale, messages, user, siteName] = await Promise.all([
    getLocale(),
    getMessages(),
    getCurrentUser(),
    getSiteName(),
  ]);

  return (
    <html lang={locale} suppressHydrationWarning>
      <body className={`${inter.className} antialiased min-h-screen bg-slate-50 dark:bg-zinc-950 text-slate-900 dark:text-zinc-50`}>
        <NextIntlClientProvider locale={locale} messages={messages}>
          <Providers>
            <Navbar user={user} siteName={siteName} />
            <main className="pb-16 md:pb-0">{children}</main>
          </Providers>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
