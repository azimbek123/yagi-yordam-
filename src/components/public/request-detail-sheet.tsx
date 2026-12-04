'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useTranslations, useLocale } from 'next-intl';
import {
  X,
  BadgeCheck,
  MapPin,
  Calendar,
  Phone,
  CreditCard,
  Copy,
  Check,
  Share2,
  HeartHandshake,
  ChevronLeft,
  ChevronRight,
  FileText,
  ExternalLink,
  Mail,
} from 'lucide-react';
import { toast } from 'sonner';
import {
  calculateProgress,
  formatCardNumber,
  formatPhone,
  formatUZS,
  getCategoryName,
} from '@/lib/utils';
import { CategoryIcon } from '@/components/ui/category-icon';
import type { HelpRequest, Language } from '@/types/database';

interface RequestDetailSheetProps {
  request: HelpRequest | null;
  onClose: () => void;
  onDonate: (request: HelpRequest) => void;
}

export function RequestDetailSheet({ request, onClose, onDonate }: RequestDetailSheetProps) {
  const t = useTranslations('detail');
  const tc = useTranslations('common');
  const th = useTranslations('home');
  const locale = useLocale() as Language;

  const [photoIdx, setPhotoIdx] = useState(0);
  const [copiedCard, setCopiedCard] = useState(false);

  if (!request) return null;

  const photos = (request.images || []).filter((img) => img.type === 'photo');
  const proofs = (request.images || []).filter((img) => img.type === 'proof');
  const progress = calculateProgress(request.amount_collected, request.amount_needed);
  const categoryName = getCategoryName(request.category, locale);

  const handleCopyCard = async () => {
    await navigator.clipboard.writeText(request.bank_card.replace(/\s+/g, ''));
    setCopiedCard(true);
    toast.success(tc('copied'));
    setTimeout(() => setCopiedCard(false), 2000);
  };

  const handleShare = async () => {
    const shareUrl = `${window.location.origin}/?request=${request.id}`;
    if (navigator.share) {
      try {
        await navigator.share({
          title: request.title,
          text: `${request.title} — ${request.region}`,
          url: shareUrl,
        });
        return;
      } catch {
        // Fallback to clipboard
      }
    }
    await navigator.clipboard.writeText(shareUrl);
    toast.success(tc('copied'));
  };

  const urgencyColors: Record<string, string> = {
    low: 'bg-slate-100 text-slate-700 dark:bg-zinc-800 dark:text-zinc-300',
    medium: 'bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300',
    high: 'bg-orange-100 text-orange-700 dark:bg-orange-950 dark:text-orange-300',
    critical: 'bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-300 animate-pulse',
  };

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-40 bg-slate-950/40 backdrop-blur-[2px] md:bg-transparent md:pointer-events-none"
        onClick={onClose}
      >
        <motion.aside
          initial={{ y: '100%', x: 0 }}
          animate={{ y: 0, x: 0 }}
          exit={{ y: '100%' }}
          transition={{ type: 'spring', damping: 28, stiffness: 300 }}
          onClick={(e) => e.stopPropagation()}
          className="pointer-events-auto fixed bottom-0 left-0 right-0 md:top-16 md:bottom-4 md:right-4 md:left-auto md:w-[430px] max-h-[88vh] md:max-h-none rounded-t-3xl md:rounded-3xl bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 shadow-2xl flex flex-col overflow-hidden"
        >
          {/* Mobile drag handle */}
          <div className="md:hidden flex justify-center pt-2.5 pb-1">
            <div className="w-10 h-1 rounded-full bg-slate-300 dark:bg-zinc-700" />
          </div>

          {/* Photo Gallery */}
          <div className="relative h-52 sm:h-56 bg-slate-200 dark:bg-zinc-800 shrink-0">
            {photos.length > 0 ? (
              <>
                <img
                  src={photos[photoIdx % photos.length].url}
                  alt={request.title}
                  className="w-full h-full object-cover"
                />
                {photos.length > 1 && (
                  <>
                    <button
                      type="button"
                      onClick={() => setPhotoIdx((p) => (p - 1 + photos.length) % photos.length)}
                      className="absolute left-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-black/50 text-white flex items-center justify-center cursor-pointer"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setPhotoIdx((p) => (p + 1) % photos.length)}
                      className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-black/50 text-white flex items-center justify-center cursor-pointer"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                    <div className="absolute bottom-2 left-1/2 -translate-x-1/2 flex gap-1.5">
                      {photos.map((_, idx) => (
                        <span
                          key={idx}
                          className={`w-2 h-2 rounded-full ${idx === photoIdx % photos.length ? 'bg-white' : 'bg-white/50'
                            }`}
                        />
                      ))}
                    </div>
                  </>
                )}
              </>
            ) : (
              <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-indigo-500/20 to-violet-500/20 text-indigo-500">
                <CategoryIcon name={request.category?.icon || 'heart'} className="w-14 h-14 opacity-50" />
              </div>
            )}

            <button
              type="button"
              onClick={onClose}
              aria-label={tc('close')}
              className="absolute top-3 right-3 w-9 h-9 rounded-full bg-black/55 text-white hover:bg-black/75 flex items-center justify-center backdrop-blur-sm cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <button
              type="button"
              onClick={handleShare}
              aria-label={t('shareBtn')}
              className="absolute top-3 left-3 w-9 h-9 rounded-full bg-black/55 text-white hover:bg-black/75 flex items-center justify-center backdrop-blur-sm cursor-pointer"
            >
              <Share2 className="w-4 h-4" />
            </button>
          </div>

          {/* Scrollable Body */}
          <div className="flex-1 overflow-y-auto p-5 space-y-4">
            {/* Badges */}
            <div className="flex flex-wrap items-center gap-2">
              {request.category && (
                <span
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold text-white"
                  style={{ backgroundColor: request.category.color }}
                >
                  <CategoryIcon name={request.category.icon} className="w-3.5 h-3.5" />
                  {categoryName}
                </span>
              )}
              <span className={`px-2.5 py-1 rounded-full text-xs font-semibold ${urgencyColors[request.urgency]}`}>
                {th(`urgency.${request.urgency}`)}
              </span>
              {request.is_verified && (
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
                  <BadgeCheck className="w-3.5 h-3.5" />
                  {tc('verified')}
                </span>
              )}
            </div>

            <h2 className="text-xl font-bold leading-snug text-slate-900 dark:text-white">
              {request.title}
            </h2>

            {/* Progress Card */}
            <div className="p-4 rounded-2xl bg-slate-50 dark:bg-zinc-800/70 border border-slate-200/70 dark:border-zinc-700/60 space-y-2.5">
              <div className="flex items-end justify-between">
                <div>
                  <div className="text-xs text-slate-500 dark:text-zinc-400">{t('collected')}</div>
                  <div className="text-lg font-extrabold text-indigo-600 dark:text-indigo-400">
                    {formatUZS(request.amount_collected, locale)}
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-xs text-slate-500 dark:text-zinc-400">{t('needed')}</div>
                  <div className="text-sm font-bold text-slate-800 dark:text-zinc-200">
                    {formatUZS(request.amount_needed, locale)}
                  </div>
                </div>
              </div>
              <div className="w-full h-2.5 rounded-full bg-slate-200 dark:bg-zinc-700 overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-violet-500 transition-all duration-500"
                  style={{ width: `${progress}%` }}
                />
              </div>
              <div className="text-right text-xs font-semibold text-slate-500 dark:text-zinc-400">
                {progress}%
              </div>
            </div>

            {/* Bank Card & Phone */}
            <div className="grid grid-cols-1 gap-2.5">
              <div className="flex items-center justify-between p-3 rounded-2xl bg-indigo-50/70 dark:bg-indigo-950/40 border border-indigo-200/60 dark:border-indigo-900/60">
                <div className="flex items-center gap-2.5">
                  <CreditCard className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0" />
                  <div>
                    <div className="text-[11px] text-slate-500 dark:text-zinc-400">{t('bankCard')}</div>
                    <div className="font-mono text-sm font-bold text-slate-900 dark:text-white">
                      {formatCardNumber(request.bank_card)}
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleCopyCard}
                  className="px-3 py-1.5 rounded-xl bg-indigo-600 text-white text-xs font-semibold flex items-center gap-1 hover:bg-indigo-700 cursor-pointer"
                >
                  {copiedCard ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  {copiedCard ? tc('copied') : tc('copy')}
                </button>
              </div>

              <a
                href={`tel:${request.phone}`}
                className="flex items-center justify-between p-3 rounded-2xl bg-slate-50 dark:bg-zinc-800/60 border border-slate-200/70 dark:border-zinc-700/60 hover:bg-slate-100 dark:hover:bg-zinc-800 transition-colors"
              >
                <div className="flex items-center gap-2.5">
                  <Phone className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                  <div>
                    <div className="text-[11px] text-slate-500 dark:text-zinc-400">{t('phone')}</div>
                    <div className="text-sm font-semibold text-slate-900 dark:text-white">
                      {formatPhone(request.phone)}
                    </div>
                  </div>
                </div>
              </a>
            </div>

            {/* Meta info */}
            <div className="flex flex-wrap gap-3 text-xs text-slate-500 dark:text-zinc-400">
              <span className="inline-flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5 text-indigo-500" />
                {request.region}, {request.address}
              </span>
              <span className="inline-flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5 text-indigo-500" />
                {new Date(request.created_at).toLocaleDateString()}
              </span>
            </div>

            {/* Story */}
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                {t('story')}
              </h3>
              <p className="text-sm text-slate-700 dark:text-zinc-300 leading-relaxed whitespace-pre-line">
                {request.description}
              </p>
            </div>

            {/* Social / Reference Links */}
            {(request.instagram_url || request.telegram_url || request.other_url) && (
              <div className="flex flex-wrap gap-2">
                {request.instagram_url && (
                  <a
                    href={request.instagram_url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-pink-50 dark:bg-pink-950/40 text-pink-600 dark:text-pink-400 text-xs font-semibold hover:opacity-80"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    Instagram
                  </a>
                )}
                {request.telegram_url && (
                  <a
                    href={request.telegram_url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-sky-50 dark:bg-sky-950/40 text-sky-600 dark:text-sky-400 text-xs font-semibold hover:opacity-80"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    Telegram
                  </a>
                )}
                {request.other_url && (
                  <a
                    href={request.other_url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-zinc-800 text-slate-700 dark:text-zinc-300 text-xs font-semibold hover:opacity-80"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    Havola
                  </a>
                )}
              </div>
            )}

            {/* Proofs */}
            {proofs.length > 0 && (
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
                  {t('proofs')}
                </h3>
                <div className="flex flex-wrap gap-2">
                  {proofs.map((p, idx) => (
                    <a
                      key={p.id}
                      href={p.url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-zinc-800 text-xs font-medium hover:bg-slate-200 dark:hover:bg-zinc-700"
                    >
                      <FileText className="w-3.5 h-3.5 text-indigo-500" />
                      Document #{idx + 1}
                    </a>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Sticky Bottom Action */}
          <div className="p-4 border-t border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 space-y-2.5">
            <button
              type="button"
              onClick={() => onDonate(request)}
              className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-indigo-600 to-violet-600 text-white font-bold text-sm shadow-lg shadow-indigo-500/30 hover:opacity-95 active:scale-[0.99] transition-all flex items-center justify-center gap-2 cursor-pointer"
            >
              <HeartHandshake className="w-5 h-5" />
              {t('donateBtn')}
            </button>
            <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-[11px] text-slate-500 dark:text-zinc-400">
              <a href="mailto:ishazimbek@gmail.com" className="inline-flex items-center gap-1 hover:text-indigo-500">
                <Mail className="w-3 h-3" />
                ishazimbek@gmail.com
              </a>
              <a href="tel:+998981234567" className="inline-flex items-center gap-1 hover:text-indigo-500">
                <Phone className="w-3 h-3" />
                +998 98 123 45 67
              </a>
            </div>
          </div>
        </motion.aside>
      </motion.div>
    </AnimatePresence>
  );
}

