'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useTranslations, useLocale } from 'next-intl';
import { X, Copy, Check, Upload, HeartHandshake, Phone, CreditCard } from 'lucide-react';
import { toast } from 'sonner';
import { formatCardNumber, formatPhone, formatUZS } from '@/lib/utils';
import type { HelpRequest, Language } from '@/types/database';

interface DonateModalProps {
  request: HelpRequest | null;
  onClose: () => void;
  onSuccess?: (requestId: string, amount: number) => void;
}

export function DonateModal({ request, onClose, onSuccess }: DonateModalProps) {
  const t = useTranslations('donate');
  const tc = useTranslations('common');
  const locale = useLocale() as Language;

  const [donorName, setDonorName] = useState('');
  const [amount, setAmount] = useState('50000');
  const [note, setNote] = useState('');
  const [receiptUrl, setReceiptUrl] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [copiedCard, setCopiedCard] = useState(false);

  if (!request) return null;

  const handleCopyCard = async () => {
    await navigator.clipboard.writeText(request.bank_card.replace(/\s+/g, ''));
    setCopiedCard(true);
    toast.success(tc('copied'));
    setTimeout(() => setCopiedCard(false), 2000);
  };

  const handleUploadReceipt = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      fd.append('bucket', 'receipts');
      const res = await fetch('/api/upload', { method: 'POST', body: fd });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Upload failed');
      setReceiptUrl(data.url);
      toast.success('Receipt uploaded');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Upload failed');
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const numericAmount = parseInt(amount.replace(/\D/g, ''), 10);
    if (!numericAmount || numericAmount < 1000) {
      toast.error('Minimum 1,000 UZS');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/donations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          request_id: request.id,
          donor_name: donorName || 'Anonim',
          amount: numericAmount,
          receipt_url: receiptUrl,
          note: note || null,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed');
      toast.success(t('success'));
      onSuccess?.(request.id, numericAmount);
      onClose();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/60 backdrop-blur-sm p-0 sm:p-4"
        onClick={onClose}
      >
        <motion.div
          initial={{ y: 40, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 40, opacity: 0 }}
          onClick={(e) => e.stopPropagation()}
          className="w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 shadow-2xl p-5 sm:p-6 max-h-[90vh] overflow-y-auto"
        >
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-indigo-100 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
                <HeartHandshake className="w-5 h-5" />
              </div>
              <h2 className="text-lg font-bold">{t('title')}</h2>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-zinc-800 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <p className="text-xs text-slate-600 dark:text-zinc-400 mb-4">{t('subtitle')}</p>

          {/* Bank Card & Phone Box */}
          <div className="rounded-2xl bg-gradient-to-br from-indigo-600 to-violet-700 text-white p-4 mb-4 shadow-lg shadow-indigo-500/20">
            <div className="flex items-center justify-between text-xs text-indigo-100 mb-1">
              <span className="flex items-center gap-1">
                <CreditCard className="w-3.5 h-3.5" /> Uzcard / Humo
              </span>
              <span>{formatUZS(request.amount_needed - request.amount_collected, locale)}</span>
            </div>
            <div className="flex items-center justify-between gap-2 my-2">
              <span className="font-mono text-lg font-bold tracking-wider">
                {formatCardNumber(request.bank_card)}
              </span>
              <button
                type="button"
                onClick={handleCopyCard}
                className="px-2.5 py-1.5 rounded-xl bg-white/20 hover:bg-white/30 text-xs font-semibold flex items-center gap-1 cursor-pointer transition-colors"
              >
                {copiedCard ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                {copiedCard ? tc('copied') : tc('copy')}
              </button>
            </div>
            <div className="flex items-center gap-1.5 text-xs text-indigo-100">
              <Phone className="w-3.5 h-3.5" />
              <span>{formatPhone(request.phone)}</span>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-3.5">
            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-zinc-400 mb-1">
                {t('amount')} *
              </label>
              <input
                type="number"
                required
                min={1000}
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-100 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
              <div className="flex gap-1.5 mt-1.5">
                {[20000, 50000, 100000, 500000].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setAmount(String(preset))}
                    className="px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-slate-100 dark:bg-zinc-800 hover:bg-indigo-100 dark:hover:bg-indigo-950 text-slate-700 dark:text-zinc-300 cursor-pointer"
                  >
                    {new Intl.NumberFormat('ru-RU').format(preset)}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-zinc-400 mb-1">
                {t('donorName')}
              </label>
              <input
                type="text"
                value={donorName}
                onChange={(e) => setDonorName(e.target.value)}
                placeholder="Anonim"
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-100 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-zinc-400 mb-1">
                {t('receipt')}
              </label>
              <label className="flex items-center justify-center gap-2 w-full py-2.5 px-4 rounded-xl border-2 border-dashed border-slate-300 dark:border-zinc-700 hover:border-indigo-500 cursor-pointer text-xs font-medium text-slate-600 dark:text-zinc-400">
                <Upload className="w-4 h-4" />
                {uploading ? tc('loading') : receiptUrl ? '✅ Chek yuklandi' : t('receipt')}
                <input
                  type="file"
                  accept="image/*,application/pdf"
                  className="hidden"
                  onChange={handleUploadReceipt}
                  disabled={uploading}
                />
              </label>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-zinc-400 mb-1">
                {t('note')}
              </label>
              <input
                type="text"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-100 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <button
              type="submit"
              disabled={submitting || uploading}
              className="w-full py-3 rounded-2xl bg-gradient-to-r from-indigo-600 to-violet-600 text-white font-bold text-sm shadow-lg shadow-indigo-500/25 hover:opacity-95 disabled:opacity-50 cursor-pointer"
            >
              {submitting ? tc('loading') : t('confirmBtn')}
            </button>
          </form>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}

