'use client';

import { useState, useSyncExternalStore } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useTranslations } from 'next-intl';
import { HeartHandshake, MapPin, ShieldCheck, CreditCard, ArrowRight } from 'lucide-react';
import { LanguageSwitcher } from '@/components/layout/language-switcher';

const STORAGE_KEY = 'yordam_onboarded_v1';

const subscribe = (cb: () => void) => {
  window.addEventListener('storage', cb);
  return () => window.removeEventListener('storage', cb);
};

export function OnboardingModal({ siteName = 'Yordam' }: { siteName?: string }) {
  const shouldShow = useSyncExternalStore(
    subscribe,
    () => !localStorage.getItem(STORAGE_KEY),
    () => false
  );
  const [dismissed, setDismissed] = useState(false);
  const open = shouldShow && !dismissed;
  const t = useTranslations('onboarding');

  const handleStart = () => {
    localStorage.setItem(STORAGE_KEY, '1');
    setDismissed(true);
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-md"
        >
          <motion.div
            initial={{ scale: 0.92, y: 24, opacity: 0 }}
            animate={{ scale: 1, y: 0, opacity: 1 }}
            exit={{ scale: 0.94, y: 16, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 320, damping: 28 }}
            className="relative w-full max-w-md rounded-3xl bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 shadow-2xl overflow-hidden p-6 sm:p-8"
          >
            {/* Decorative gradient glow */}
            <div className="absolute -top-24 -right-24 w-48 h-48 rounded-full bg-indigo-500/20 blur-3xl pointer-events-none" />
            <div className="absolute -bottom-24 -left-24 w-48 h-48 rounded-full bg-violet-500/20 blur-3xl pointer-events-none" />

            <div className="relative flex flex-col items-center text-center">
              <motion.div
                animate={{ scale: [1, 1.06, 1] }}
                transition={{ repeat: Infinity, duration: 2.8 }}
                className="w-16 h-16 rounded-2xl bg-gradient-to-br from-indigo-500 to-violet-600 flex items-center justify-center text-white shadow-xl shadow-indigo-500/30 mb-4"
              >
                <HeartHandshake className="w-8 h-8" />
              </motion.div>

              <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold bg-indigo-50 dark:bg-indigo-950/70 text-indigo-600 dark:text-indigo-400 mb-3">
                {siteName} • {t('badge')}
              </span>

              <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white mb-2">
                {t('title')}
              </h1>
              <p className="text-sm text-slate-600 dark:text-zinc-400 leading-relaxed mb-5">
                {t('subtitle')}
              </p>

              <div className="w-full space-y-2.5 text-left mb-6">
                <div className="flex items-center gap-3 p-2.5 rounded-2xl bg-slate-50 dark:bg-zinc-800/60">
                  <div className="w-8 h-8 rounded-xl bg-indigo-100 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
                    <MapPin className="w-4 h-4" />
                  </div>
                  <span className="text-xs sm:text-sm font-medium text-slate-700 dark:text-zinc-200">
                    {t('feature1')}
                  </span>
                </div>
                <div className="flex items-center gap-3 p-2.5 rounded-2xl bg-slate-50 dark:bg-zinc-800/60">
                  <div className="w-8 h-8 rounded-xl bg-emerald-100 dark:bg-emerald-950 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                    <ShieldCheck className="w-4 h-4" />
                  </div>
                  <span className="text-xs sm:text-sm font-medium text-slate-700 dark:text-zinc-200">
                    {t('feature2')}
                  </span>
                </div>
                <div className="flex items-center gap-3 p-2.5 rounded-2xl bg-slate-50 dark:bg-zinc-800/60">
                  <div className="w-8 h-8 rounded-xl bg-violet-100 dark:bg-violet-950 text-violet-600 dark:text-violet-400 flex items-center justify-center shrink-0">
                    <CreditCard className="w-4 h-4" />
                  </div>
                  <span className="text-xs sm:text-sm font-medium text-slate-700 dark:text-zinc-200">
                    {t('feature3')}
                  </span>
                </div>
              </div>

              <div className="w-full flex items-center justify-between gap-3 mb-5 px-1">
                <span className="text-xs font-semibold text-slate-500 dark:text-zinc-400">
                  {t('selectLanguage')}
                </span>
                <LanguageSwitcher />
              </div>

              <button
                type="button"
                onClick={handleStart}
                className="w-full py-3.5 px-6 rounded-2xl bg-gradient-to-r from-indigo-600 to-violet-600 text-white font-bold text-base shadow-lg shadow-indigo-500/30 hover:opacity-95 active:scale-[0.99] transition-all flex items-center justify-center gap-2 cursor-pointer"
              >
                {t('start')}
                <ArrowRight className="w-5 h-5" />
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

