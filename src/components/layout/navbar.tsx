'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { HeartHandshake, MapPin, PlusCircle, User, ShieldCheck, LogIn } from 'lucide-react';
import { LanguageSwitcher } from './language-switcher';
import { ThemeToggle } from './theme-toggle';
import type { Profile } from '@/types/database';

interface NavbarProps {
  user: Profile | null;
  siteName?: string;
}

export function Navbar({ user, siteName = 'Yordam' }: NavbarProps) {
  const pathname = usePathname();
  const t = useTranslations('nav');
  const tc = useTranslations('common');

  // Hide public navbar on /admin routes (Admin has its own SaaS shell)
  if (pathname?.startsWith('/admin')) {
    return null;
  }

  const isAdmin = user?.role === 'admin' || user?.role === 'super_admin';

  return (
    <>
      {/* Top Header */}
      <header className="sticky top-0 z-40 h-14 bg-white/85 dark:bg-zinc-950/85 backdrop-blur-xl border-b border-slate-200/70 dark:border-zinc-800/80 px-3 sm:px-6 flex items-center justify-between">
        <Link href="/" className="flex items-center gap-2.5 group">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 flex items-center justify-center text-white shadow-md shadow-indigo-500/25 group-hover:scale-105 transition-transform">
            <HeartHandshake className="w-5 h-5" />
          </div>
          <span className="font-bold text-lg tracking-tight bg-gradient-to-r from-indigo-600 to-violet-600 dark:from-indigo-400 dark:to-violet-400 bg-clip-text text-transparent">
            {siteName}
          </span>
        </Link>

        {/* Desktop Nav Links */}
        <nav className="hidden md:flex items-center gap-1.5">
          <Link
            href="/"
            className={`px-3.5 py-2 rounded-xl text-sm font-medium transition-colors flex items-center gap-1.5 ${
              pathname === '/'
                ? 'bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400'
                : 'text-slate-600 dark:text-zinc-400 hover:bg-slate-100 dark:hover:bg-zinc-800'
            }`}
          >
            <MapPin className="w-4 h-4" />
            {t('map')}
          </Link>
          <Link
            href="/requests/new"
            className={`px-3.5 py-2 rounded-xl text-sm font-medium transition-colors flex items-center gap-1.5 ${
              pathname === '/requests/new'
                ? 'bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400'
                : 'text-slate-600 dark:text-zinc-400 hover:bg-slate-100 dark:hover:bg-zinc-800'
            }`}
          >
            <PlusCircle className="w-4 h-4" />
            {t('create')}
          </Link>
          {isAdmin && (
            <Link
              href="/admin"
              className="px-3.5 py-2 rounded-xl text-sm font-medium text-violet-600 dark:text-violet-400 hover:bg-violet-50 dark:hover:bg-violet-950/50 transition-colors flex items-center gap-1.5"
            >
              <ShieldCheck className="w-4 h-4" />
              {t('admin')}
            </Link>
          )}
        </nav>

        {/* Right Controls */}
        <div className="flex items-center gap-2">
          <LanguageSwitcher compact />
          <ThemeToggle />
          {user ? (
            <Link
              href="/profile"
              className="hidden sm:flex items-center gap-2 pl-2 pr-3 py-1.5 rounded-xl bg-slate-100 dark:bg-zinc-800 hover:bg-slate-200 dark:hover:bg-zinc-700 transition-colors text-sm font-medium"
            >
              <div className="w-6 h-6 rounded-lg bg-gradient-to-br from-indigo-500 to-violet-600 text-white text-xs font-bold flex items-center justify-center">
                {user.name.charAt(0).toUpperCase()}
              </div>
              <span className="max-w-[100px] truncate">{user.name}</span>
            </Link>
          ) : (
            <Link
              href="/login"
              className="hidden sm:flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 text-white text-sm font-semibold shadow-sm shadow-indigo-500/25 hover:opacity-95 transition-opacity"
            >
              <LogIn className="w-4 h-4" />
              {tc('login')}
            </Link>
          )}
        </div>
      </header>

      {/* Mobile Bottom Navigation */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 z-40 h-16 bg-white/95 dark:bg-zinc-950/95 backdrop-blur-xl border-t border-slate-200/80 dark:border-zinc-800/80 flex items-center justify-around px-2 pb-safe">
        <Link
          href="/"
          className={`flex flex-col items-center justify-center gap-0.5 px-3 py-1.5 rounded-xl text-[11px] font-medium ${
            pathname === '/' ? 'text-indigo-600 dark:text-indigo-400' : 'text-slate-500 dark:text-zinc-400'
          }`}
        >
          <MapPin className="w-5 h-5" />
          <span>{t('map')}</span>
        </Link>

        <Link
          href="/requests/new"
          className="flex flex-col items-center justify-center gap-0.5 -mt-5"
        >
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-indigo-600 to-violet-600 text-white flex items-center justify-center shadow-lg shadow-indigo-500/35">
            <PlusCircle className="w-6 h-6" />
          </div>
          <span className="text-[11px] font-semibold text-indigo-600 dark:text-indigo-400">{t('create')}</span>
        </Link>

        {isAdmin && (
          <Link
            href="/admin"
            className="flex flex-col items-center justify-center gap-0.5 px-3 py-1.5 rounded-xl text-[11px] font-medium text-violet-600 dark:text-violet-400"
          >
            <ShieldCheck className="w-5 h-5" />
            <span>{t('admin')}</span>
          </Link>
        )}

        <Link
          href={user ? '/profile' : '/login'}
          className={`flex flex-col items-center justify-center gap-0.5 px-3 py-1.5 rounded-xl text-[11px] font-medium ${
            pathname === '/profile' || pathname === '/login'
              ? 'text-indigo-600 dark:text-indigo-400'
              : 'text-slate-500 dark:text-zinc-400'
          }`}
        >
          {user ? <User className="w-5 h-5" /> : <LogIn className="w-5 h-5" />}
          <span>{user ? t('profile') : tc('login')}</span>
        </Link>
      </nav>
    </>
  );
}

