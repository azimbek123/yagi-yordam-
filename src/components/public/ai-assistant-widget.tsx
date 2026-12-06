'use client';

import { useState, useRef, useEffect } from 'react';
import { useLocale } from 'next-intl';
import { Bot, Send, X, Sparkles } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import type { Language } from '@/types/database';

interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
}

export function AiAssistantWidget() {
  const locale = useLocale() as Language;
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState<Message[]>([
    {
      id: 'welcome',
      role: 'assistant',
      content:
        locale === 'ru'
          ? 'Привет! Я Yordam AI 🤖. Чем могу помочь? Спросите о срочных заявках, хашарах или званиях добра.'
          : locale === 'en'
            ? 'Hi! I am Yordam AI 🤖. Ask me about urgent requests, city callouts, or kindness ranks.'
            : 'Assalomu alaykum! Men Yordam AI 🤖. Eng shoshilinch murojaatlar, shahar hasharlari yoki yaxshilik unvonlari haqida so‘rashingiz mumkin!',
    },
  ]);

  const scrollRef = useRef<HTMLDivElement>(null);
  const nextIdRef = useRef(1);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
  }, [messages, loading]);

  const quickPrompts =
    locale === 'ru'
      ? ['Срочные заявки', 'Ближайшие хашары', 'Моё звание']
      : locale === 'en'
        ? ['Urgent requests', 'City callouts', 'My rank']
        : ['Eng shoshilinch yordam', 'Shahar hasharlari', 'Mening unvonim'];

  const sendMessage = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || loading) return;

    const userMsg: Message = { id: `u-${nextIdRef.current++}`, role: 'user', content: trimmed };
    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setInput('');
    setLoading(true);

    try {
      const res = await fetch('/api/ai', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          locale,
          messages: nextHistory.map((m) => ({ role: m.role, content: m.content })),
        }),
      });
      const data = await res.json();
      setMessages((prev) => [
        ...prev,
        {
          id: `a-${nextIdRef.current++}`,
          role: 'assistant',
          content: data.reply || 'Kechirasiz, javob olib bo‘lmadi.',
        },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        { id: `e-${nextIdRef.current++}`, role: 'assistant', content: 'Tarmoq xatoligi yuz berdi.' },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="fixed bottom-20 md:bottom-5 right-4 z-30 h-12 px-4 rounded-full bg-gradient-to-r from-indigo-600 to-violet-600 text-white font-bold text-xs shadow-xl shadow-indigo-500/35 flex items-center gap-2 hover:scale-105 active:scale-95 transition-transform cursor-pointer"
      >
        <Sparkles className="w-4 h-4" />
        <span>Yordam AI</span>
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.96 }}
            className="fixed bottom-36 md:bottom-20 right-4 z-40 w-[calc(100vw-2rem)] sm:w-96 h-[460px] rounded-3xl bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 shadow-2xl flex flex-col overflow-hidden"
          >
            <div className="px-4 py-3 bg-gradient-to-r from-indigo-600 to-violet-600 text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Bot className="w-5 h-5" />
                <div>
                  <div className="text-sm font-bold leading-none">Yordam AI</div>
                  <div className="text-[10px] text-indigo-100 mt-0.5">Online • Smart Assistant</div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="p-1 rounded-lg hover:bg-white/20 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div ref={scrollRef} className="flex-1 overflow-y-auto p-3.5 space-y-3 text-xs sm:text-sm">
              {messages.map((m) => (
                <div
                  key={m.id}
                  className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[85%] px-3.5 py-2.5 rounded-2xl whitespace-pre-line leading-relaxed ${
                      m.role === 'user'
                        ? 'bg-indigo-600 text-white rounded-br-sm'
                        : 'bg-slate-100 dark:bg-zinc-800 text-slate-800 dark:text-zinc-200 rounded-bl-sm'
                    }`}
                  >
                    {m.content}
                  </div>
                </div>
              ))}
              {loading && (
                <div className="flex justify-start">
                  <div className="px-3.5 py-2.5 rounded-2xl bg-slate-100 dark:bg-zinc-800 text-slate-500 text-xs animate-pulse">
                    Yozmoqda...
                  </div>
                </div>
              )}
            </div>

            <div className="px-3 pb-2 flex gap-1.5 overflow-x-auto no-scrollbar">
              {quickPrompts.map((qp) => (
                <button
                  key={qp}
                  type="button"
                  onClick={() => sendMessage(qp)}
                  className="px-2.5 py-1 rounded-full bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 text-[11px] font-semibold shrink-0 hover:opacity-80 cursor-pointer"
                >
                  {qp}
                </button>
              ))}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                sendMessage(input);
              }}
              className="p-2.5 border-t border-slate-200 dark:border-zinc-800 flex gap-2"
            >
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder={locale === 'ru' ? 'Напишите вопрос...' : locale === 'en' ? 'Ask anything...' : 'Savol yozing...'}
                className="flex-1 px-3 py-2 rounded-xl bg-slate-100 dark:bg-zinc-800 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
              <button
                type="submit"
                disabled={loading || !input.trim()}
                className="px-3 py-2 rounded-xl bg-indigo-600 text-white disabled:opacity-50 cursor-pointer"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

