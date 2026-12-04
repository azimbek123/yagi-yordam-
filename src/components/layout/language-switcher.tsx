'use client';

import { useRouter } from 'next/navigation';
import { useLocale } from 'next-intl';
import { LOCALE_COOKIE_NAME } from '@/lib/constants';
import type { Language } from '@/types/database';

const LANGUAGES: { code: Language; label: string; flag: string }[] = [
  { code: 'uz', label: 'O‘z', flag: '🇺🇿' },
  { code: 'ru', label: 'Ру', flag: '🇷🇺' },
  { code: 'en', label: 'En', flag: '🇬🇧' },
];

function setLocaleCookie(nextLocale: Language) {
  document.cookie = `${LOCALE_COOKIE_NAME}=${nextLocale}; path=/; max-age=31536000; SameSite=Lax`;
}

export function LanguageSwitcher({ compact = false }: { compact?: boolean }) {
  const locale = useLocale() as Language;
  const router = useRouter();

  const changeLocale = (nextLocale: Language) => {
    setLocaleCookie(nextLocale);
    router.refresh();
  };

  return (
    <div className="inline-flex items-center rounded-xl bg-slate-100 dark:bg-zinc-800/80 p-0.5 border border-slate-200/70 dark:border-zinc-700/60">
      {LANGUAGES.map((lang) => {
        const active = locale === lang.code;
        return (
          <button
            key={lang.code}
            type="button"
            onClick={() => changeLocale(lang.code)}
            className={`px-2 py-1 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
              active
                ? 'bg-white dark:bg-zinc-900 text-indigo-600 dark:text-indigo-400 shadow-sm'
                : 'text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-zinc-200'
            }`}
          >
            {compact ? lang.label : `${lang.flag} ${lang.label}`}
          </button>
        );
      })}
    </div>
  );
}

