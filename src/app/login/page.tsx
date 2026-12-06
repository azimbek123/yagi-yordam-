'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { Send, KeyRound, ExternalLink, ShieldCheck } from 'lucide-react';
import { toast } from 'sonner';

declare global {
  interface Window {
    onTelegramAuth?: (user: Record<string, unknown>) => void;
  }
}

export default function LoginPage() {
  const t = useTranslations('auth');
  const tc = useTranslations('common');
  const router = useRouter();

  const [code, setCode] = useState('');
  const [loading, setLoading] = useState(false);
  const widgetContainerRef = useRef<HTMLDivElement>(null);

  const botUsername = process.env.NEXT_PUBLIC_TELEGRAM_BOT_USERNAME || 'yagi_yordam_bot';
  const showWidget = process.env.NEXT_PUBLIC_ENABLE_TELEGRAM_WIDGET === 'true';

  // Load Telegram Login Widget dynamically only if explicitly enabled
  useEffect(() => {
    if (!showWidget || !widgetContainerRef.current || !botUsername) return;

    window.onTelegramAuth = async (tgUser: Record<string, unknown>) => {
      try {
        const res = await fetch('/api/auth/telegram/widget', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(tgUser),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Login failed');
        toast.success(`Xush kelibsiz, ${data.user.name}!`);
        const isAdmin = data.user.role === 'admin' || data.user.role === 'super_admin';
        router.push(isAdmin ? '/admin' : '/profile');
        router.refresh();
      } catch (err) {
        toast.error(err instanceof Error ? err.message : 'Telegram auth failed');
      }
    };

    const script = document.createElement('script');
    script.src = 'https://telegram.org/js/telegram-widget.js?22';
    script.setAttribute('data-telegram-login', botUsername);
    script.setAttribute('data-size', 'large');
    script.setAttribute('data-radius', '12');
    script.setAttribute('data-onauth', 'onTelegramAuth(user)');
    script.setAttribute('data-request-access', 'write');
    script.async = true;

    widgetContainerRef.current.innerHTML = '';
    widgetContainerRef.current.appendChild(script);
  }, [showWidget, botUsername, router]);

  const handleVerifyCode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^\d{6}$/.test(code.trim())) {
      toast.error('Please enter a 6-digit code');
      return;
    }

    setLoading(true);
    try {
      const res = await fetch('/api/auth/telegram/token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: code.trim() }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Invalid code');

      toast.success(`Xush kelibsiz, ${data.user.name}!`);
      const isAdmin = data.user.role === 'admin' || data.user.role === 'super_admin';
      router.push(isAdmin ? '/admin' : '/profile');
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-3.5rem)] flex items-center justify-center p-4 bg-gradient-to-br from-slate-50 via-indigo-50/30 to-violet-50/40 dark:from-zinc-950 dark:via-zinc-950 dark:to-indigo-950/20">
      <div className="w-full max-w-md rounded-3xl bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 shadow-2xl p-6 sm:p-8 space-y-6">
        <div className="text-center space-y-2">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-sky-500 to-indigo-600 text-white mx-auto flex items-center justify-center shadow-lg shadow-sky-500/25">
            <Send className="w-7 h-7" />
          </div>
          <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">{t('title')}</h1>
          <p className="text-sm text-slate-500 dark:text-zinc-400">{t('subtitle')}</p>
        </div>

        <a
          href={`https://t.me/${botUsername}?start=login`}
          target="_blank"
          rel="noreferrer"
          className="w-full py-3.5 px-5 rounded-2xl bg-[#229ED9] hover:bg-[#1d8ec4] text-white font-bold text-sm shadow-lg shadow-sky-500/25 flex items-center justify-center gap-2 transition-colors"
        >
          <Send className="w-4 h-4" />
          {t('openBot')} (@{botUsername})
          <ExternalLink className="w-4 h-4 opacity-80" />
        </a>

        {/* 6-digit code form */}
        <form onSubmit={handleVerifyCode} className="space-y-3">
          <label className="block text-xs font-semibold text-slate-500 dark:text-zinc-400">
            {t('codeLabel')}
          </label>
          <div className="flex gap-2">
            <div className="relative flex-1">
              <KeyRound className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                inputMode="numeric"
                maxLength={6}
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
                placeholder="123456"
                className="w-full pl-10 pr-4 py-3 rounded-xl bg-slate-100 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 font-mono text-base font-bold tracking-widest focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
            <button
              type="submit"
              disabled={loading || code.length !== 6}
              className="px-5 py-3 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 text-white font-bold text-sm disabled:opacity-50 cursor-pointer"
            >
              {loading ? tc('loading') : t('verifyCode')}
            </button>
          </div>
        </form>

        {/* Contact / Optional Widget */}
        <div className="pt-2 border-t border-slate-200 dark:border-zinc-800 text-center space-y-3">
          {showWidget && (
            <>
              <div className="text-xs font-medium text-slate-400 flex items-center justify-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5" />
                {t('orWidget')}
              </div>
              <div ref={widgetContainerRef} className="flex justify-center min-h-[40px]" />
            </>
          )}
          <div className="pt-1 text-xs text-slate-500 dark:text-zinc-400 flex flex-wrap items-center justify-center gap-x-3 gap-y-1">
            <a href="mailto:ishazimbek@gmail.com" className="hover:text-indigo-500">ishazimbek@gmail.com</a>
            <span>•</span>
            <a href="tel:+998981234567" className="hover:text-indigo-500">+998 98 123 45 67</a>
          </div>
        </div>
      </div>
    </div>
  );
}

