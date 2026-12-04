'use client';

import { useState } from 'react';
import dynamic from 'next/dynamic';
import { useRouter } from 'next/navigation';
import { useTranslations, useLocale } from 'next-intl';
import { Upload, X, MapPin, FileText, ArrowLeft } from 'lucide-react';
import { toast } from 'sonner';
import Link from 'next/link';
import { UZBEKISTAN_REGIONS } from '@/lib/constants';
import { formatCardNumber, getCategoryName } from '@/lib/utils';
import type { Category, HelpRequest, Language, RequestUrgency } from '@/types/database';

const LocationPickerMap = dynamic(() => import('./location-picker-map'), {
  ssr: false,
  loading: () => <div className="w-full h-64 rounded-2xl bg-slate-100 dark:bg-zinc-800 animate-pulse" />,
});

interface RequestFormProps {
  categories: Category[];
  initialData?: HelpRequest;
  defaultPhone?: string | null;
}

export function RequestForm({ categories, initialData, defaultPhone }: RequestFormProps) {
  const t = useTranslations('requestForm');
  const th = useTranslations('home');
  const tc = useTranslations('common');
  const locale = useLocale() as Language;
  const router = useRouter();

  const isEdit = Boolean(initialData);

  const [title, setTitle] = useState(initialData?.title || '');
  const [description, setDescription] = useState(initialData?.description || '');
  const [categoryId, setCategoryId] = useState(initialData?.category_id || categories[0]?.id || '');
  const [region, setRegion] = useState(initialData?.region || 'Tashkent');
  const [address, setAddress] = useState(initialData?.address || '');
  const [lat, setLat] = useState(initialData?.lat || 41.2995);
  const [lng, setLng] = useState(initialData?.lng || 69.2401);
  const [phone, setPhone] = useState(initialData?.phone || defaultPhone || '+998');
  const [bankCard, setBankCard] = useState(
    initialData?.bank_card ? formatCardNumber(initialData.bank_card) : ''
  );
  const [amountNeeded, setAmountNeeded] = useState(
    initialData?.amount_needed ? String(initialData.amount_needed) : ''
  );
  const [urgency, setUrgency] = useState<RequestUrgency>(initialData?.urgency || 'medium');
  const [instagramUrl, setInstagramUrl] = useState(initialData?.instagram_url || '');
  const [telegramUrl, setTelegramUrl] = useState(initialData?.telegram_url || '');
  const [otherUrl, setOtherUrl] = useState(initialData?.other_url || '');

  const [photos, setPhotos] = useState<string[]>(
    (initialData?.images || []).filter((i) => i.type === 'photo').map((i) => i.url)
  );
  const [proofs, setProofs] = useState<string[]>(
    (initialData?.images || []).filter((i) => i.type === 'proof').map((i) => i.url)
  );

  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const handleRegionChange = (regId: string) => {
    setRegion(regId);
    const found = UZBEKISTAN_REGIONS.find((r) => r.id === regId);
    if (found && !isEdit) {
      setLat(found.lat);
      setLng(found.lng);
    }
  };

  const handleFileUpload = async (
    e: React.ChangeEvent<HTMLInputElement>,
    target: 'photos' | 'proofs'
  ) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    if (target === 'photos' && photos.length + files.length > 5) {
      toast.error('Maximum 5 photos allowed');
      return;
    }

    setUploading(true);
    try {
      const uploadedUrls: string[] = [];
      for (const file of files) {
        const fd = new FormData();
        fd.append('file', file);
        fd.append('bucket', 'request-media');
        const res = await fetch('/api/upload', { method: 'POST', body: fd });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Upload failed');
        uploadedUrls.push(data.url);
      }
      if (target === 'photos') {
        setPhotos((prev) => [...prev, ...uploadedUrls].slice(0, 5));
      } else {
        setProofs((prev) => [...prev, ...uploadedUrls].slice(0, 5));
      }
      toast.success('Uploaded');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Upload failed');
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const payload = {
        title,
        description,
        category_id: categoryId,
        region,
        address,
        lat,
        lng,
        phone,
        bank_card: bankCard.replace(/\s+/g, ''),
        amount_needed: parseInt(amountNeeded, 10),
        urgency,
        instagram_url: instagramUrl.trim() || null,
        telegram_url: telegramUrl.trim() || null,
        other_url: otherUrl.trim() || null,
        photos,
        proofs,
      };

      const url = isEdit ? `/api/requests/${initialData!.id}` : '/api/requests';
      const method = isEdit ? 'PATCH' : 'POST';

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to save request');

      toast.success(isEdit ? 'Updated!' : 'Submitted for moderation!');
      router.push('/profile');
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto p-4 sm:p-6 pb-24">
      <div className="mb-5 flex items-center gap-3">
        <Link
          href="/profile"
          className="p-2 rounded-xl bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 hover:bg-slate-100 dark:hover:bg-zinc-800"
        >
          <ArrowLeft className="w-5 h-5" />
        </Link>
        <h1 className="text-2xl font-extrabold">{isEdit ? t('editTitle') : t('createTitle')}</h1>
      </div>

      <form
        onSubmit={handleSubmit}
        className="rounded-3xl bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 shadow-sm p-5 sm:p-7 space-y-5"
      >
        <div>
          <label className="block text-xs font-semibold text-slate-600 dark:text-zinc-400 mb-1.5">
            {t('title')} *
          </label>
          <input
            type="text"
            required
            minLength={5}
            maxLength={140}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="w-full px-4 py-2.5 rounded-xl bg-slate-100 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-zinc-400 mb-1.5">
              {t('category')} *
            </label>
            <select
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl bg-slate-100 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {getCategoryName(cat, locale)}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-zinc-400 mb-1.5">
              {t('urgency')} *
            </label>
            <select
              value={urgency}
              onChange={(e) => setUrgency(e.target.value as RequestUrgency)}
              className="w-full px-4 py-2.5 rounded-xl bg-slate-100 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              <option value="low">{th('urgency.low')}</option>
              <option value="medium">{th('urgency.medium')}</option>
              <option value="high">{th('urgency.high')}</option>
              <option value="critical">{th('urgency.critical')}</option>
            </select>
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-600 dark:text-zinc-400 mb-1.5">
            {t('description')} *
          </label>
          <textarea
            required
            minLength={20}
            maxLength={3000}
            rows={4}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="w-full px-4 py-2.5 rounded-xl bg-slate-100 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-zinc-400 mb-1.5">
              {t('region')} *
            </label>
            <select
              value={region}
              onChange={(e) => handleRegionChange(e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl bg-slate-100 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              {UZBEKISTAN_REGIONS.map((reg) => (
                <option key={reg.id} value={reg.id}>
                  {locale === 'ru' ? reg.name_ru : locale === 'en' ? reg.name_en : reg.name_uz}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-zinc-400 mb-1.5">
              {t('address')} *
            </label>
            <input
              type="text"
              required
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl bg-slate-100 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
        </div>

        {/* Map Location Picker */}
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label className="text-xs font-semibold text-slate-600 dark:text-zinc-400 flex items-center gap-1">
              <MapPin className="w-3.5 h-3.5 text-indigo-500" />
              {t('pickLocation')}
            </label>
            <span className="text-[11px] font-mono text-slate-400">
              {lat.toFixed(4)}, {lng.toFixed(4)}
            </span>
          </div>
          <LocationPickerMap
            lat={lat}
            lng={lng}
            onChange={(newLat, newLng) => {
              setLat(newLat);
              setLng(newLng);
            }}
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-zinc-400 mb-1.5">
              {t('phone')} *
            </label>
            <input
              type="tel"
              required
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+998901234567"
              className="w-full px-4 py-2.5 rounded-xl bg-slate-100 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-zinc-400 mb-1.5">
              {t('bankCard')} *
            </label>
            <input
              type="text"
              required
              maxLength={19}
              value={bankCard}
              onChange={(e) => setBankCard(formatCardNumber(e.target.value))}
              placeholder="8600 0000 0000 0000"
              className="w-full px-4 py-2.5 rounded-xl bg-slate-100 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 font-mono text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-zinc-400 mb-1.5">
              {t('amountNeeded')} *
            </label>
            <input
              type="number"
              required
              min={10000}
              value={amountNeeded}
              onChange={(e) => setAmountNeeded(e.target.value)}
              placeholder="15000000"
              className="w-full px-4 py-2.5 rounded-xl bg-slate-100 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
        </div>

        {/* Photos Upload (up to 5) */}
        <div>
          <label className="block text-xs font-semibold text-slate-600 dark:text-zinc-400 mb-2">
            {t('photos')} ({photos.length}/5)
          </label>
          <div className="flex flex-wrap gap-2.5">
            {photos.map((url, idx) => (
              <div key={url} className="relative w-20 h-20 rounded-xl overflow-hidden border border-slate-200 dark:border-zinc-700">
                <img src={url} alt="" className="w-full h-full object-cover" />
                <button
                  type="button"
                  onClick={() => setPhotos((p) => p.filter((_, i) => i !== idx))}
                  className="absolute top-1 right-1 w-5 h-5 rounded-full bg-black/70 text-white flex items-center justify-center cursor-pointer"
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
            ))}
            {photos.length < 5 && (
              <label className="w-20 h-20 rounded-xl border-2 border-dashed border-slate-300 dark:border-zinc-700 hover:border-indigo-500 flex flex-col items-center justify-center gap-1 text-slate-400 cursor-pointer">
                <Upload className="w-5 h-5" />
                <span className="text-[10px]">Photo</span>
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  className="hidden"
                  onChange={(e) => handleFileUpload(e, 'photos')}
                  disabled={uploading}
                />
              </label>
            )}
          </div>
        </div>

        {/* Proofs Upload */}
        <div>
          <label className="block text-xs font-semibold text-slate-600 dark:text-zinc-400 mb-2">
            {t('proofs')} ({proofs.length}/5)
          </label>
          <div className="flex flex-wrap gap-2">
            {proofs.map((url, idx) => (
              <div
                key={url}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-zinc-800 text-xs font-medium"
              >
                <FileText className="w-3.5 h-3.5 text-indigo-500" />
                Doc #{idx + 1}
                <button
                  type="button"
                  onClick={() => setProofs((p) => p.filter((_, i) => i !== idx))}
                  className="text-red-500 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
            {proofs.length < 5 && (
              <label className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-dashed border-slate-300 dark:border-zinc-700 hover:border-indigo-500 text-xs font-semibold text-slate-600 dark:text-zinc-300 cursor-pointer">
                <Upload className="w-3.5 h-3.5" />
                Upload PDF / Image
                <input
                  type="file"
                  accept="image/*,application/pdf"
                  multiple
                  className="hidden"
                  onChange={(e) => handleFileUpload(e, 'proofs')}
                  disabled={uploading}
                />
              </label>
            )}
          </div>
        </div>

        {/* Optional Social / Reference URLs */}
        <div className="space-y-3 pt-2 border-t border-slate-200 dark:border-zinc-800">
          <div className="text-xs font-semibold text-slate-600 dark:text-zinc-400">
            Ijtimoiy tarmoq yoki havolalar (ixtiyoriy)
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <input
              type="url"
              value={instagramUrl}
              onChange={(e) => setInstagramUrl(e.target.value)}
              placeholder="Instagram URL"
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-100 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
            <input
              type="url"
              value={telegramUrl}
              onChange={(e) => setTelegramUrl(e.target.value)}
              placeholder="Telegram URL"
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-100 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
            <input
              type="url"
              value={otherUrl}
              onChange={(e) => setOtherUrl(e.target.value)}
              placeholder="Boshqa havola (URL)"
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-100 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={submitting || uploading}
          className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-indigo-600 to-violet-600 text-white font-bold text-sm shadow-lg shadow-indigo-500/25 hover:opacity-95 disabled:opacity-50 cursor-pointer"
        >
          {submitting ? tc('loading') : isEdit ? tc('save') : t('submit')}
        </button>
      </form>
    </div>
  );
}

