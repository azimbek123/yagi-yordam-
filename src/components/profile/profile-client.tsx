'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useTranslations, useLocale } from 'next-intl';
import {
  User,
  Phone,
  LogOut,
  PlusCircle,
  Edit3,
  Trash2,
  Clock,
  CheckCircle2,
  XCircle,
  AlertCircle,
} from 'lucide-react';
import { toast } from 'sonner';
import { LanguageSwitcher } from '@/components/layout/language-switcher';
import { ThemeToggle } from '@/components/layout/theme-toggle';
import { calculateProgress, formatUZS, getCategoryName } from '@/lib/utils';
import type { HelpRequest, Language, Profile } from '@/types/database';

interface ProfileClientProps {
  user: Profile;
  initialRequests: HelpRequest[];
  maxRequests: number;
}

export function ProfileClient({ user, initialRequests, maxRequests }: ProfileClientProps) {
  const t = useTranslations('profile');
  const tc = useTranslations('common');
  const locale = useLocale() as Language;
  const router = useRouter();

  const [name, setName] = useState(user.name);
  const [phone, setPhone] = useState(user.phone || '');
  const [saving, setSaving] = useState(false);
  const [requests, setRequests] = useState<HelpRequest[]>(initialRequests);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch('/api/auth/me', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, phone }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed');
      toast.success('Profile updated');
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Error');
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    router.push('/');
    router.refresh();
  };

  const handleDeleteRequest = async (id: string) => {
    if (!confirm('Are you sure you want to delete this request?')) return;
    try {
      const res = await fetch(`/api/requests/${id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Delete failed');
      setRequests((prev) => prev.filter((r) => r.id !== id));
      toast.success('Deleted');
    } catch {
      toast.error('Failed to delete');
    }
  };

  const statusBadge = (status: string) => {
    if (status === 'approved') {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
          <CheckCircle2 className="w-3.5 h-3.5" />
          {t('status.approved')}
        </span>
      );
    }
    if (status === 'rejected') {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-300">
          <XCircle className="w-3.5 h-3.5" />
          {t('status.rejected')}
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300">
        <Clock className="w-3.5 h-3.5" />
        {t('status.pending')}
      </span>
    );
  };

  const isAdmin = user.role === 'admin' || user.role === 'super_admin';

  return (
    <div className="max-w-5xl mx-auto p-4 sm:p-6 pb-24 space-y-6">
      {/* Profile Header & Settings */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <form
          onSubmit={handleSaveProfile}
          className="lg:col-span-2 rounded-3xl bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 p-6 shadow-sm space-y-4"
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white text-xl font-bold flex items-center justify-center shadow-md shadow-indigo-500/20">
                {user.name.charAt(0).toUpperCase()}
              </div>
              <div>
                <h1 className="text-xl font-bold">{t('title')}</h1>
                <p className="text-xs text-slate-500 dark:text-zinc-400">
                  @{user.username || `tg_${user.telegram_id}`} • {user.role.toUpperCase()}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              className="px-3 py-2 rounded-xl bg-red-50 dark:bg-red-950/50 text-red-600 dark:text-red-400 text-xs font-semibold flex items-center gap-1.5 hover:bg-red-100 cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              {tc('logout')}
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
            <div>
              <label className="block text-xs font-semibold text-slate-500 dark:text-zinc-400 mb-1">
                {t('name')}
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-slate-100 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-500 dark:text-zinc-400 mb-1">
                {t('phone')}
              </label>
              <div className="relative">
                <Phone className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-slate-100 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 text-sm"
                />
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-slate-100 dark:border-zinc-800">
            <div className="flex items-center gap-3">
              <span className="text-xs font-semibold text-slate-500">{t('language')}:</span>
              <LanguageSwitcher />
              <span className="text-xs font-semibold text-slate-500 ml-2">{t('theme')}:</span>
              <ThemeToggle />
            </div>

            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2.5 rounded-xl bg-indigo-600 text-white text-sm font-semibold hover:bg-indigo-700 disabled:opacity-50 cursor-pointer"
            >
              {saving ? tc('loading') : tc('save')}
            </button>
          </div>
        </form>

        {/* Quota & Quick Action Card */}
        <div className="rounded-3xl bg-gradient-to-br from-indigo-600 to-violet-700 text-white p-6 shadow-xl shadow-indigo-500/20 flex flex-col justify-between space-y-4">
          <div>
            <div className="text-xs font-semibold uppercase tracking-wider text-indigo-200">
              {t('myRequests')}
            </div>
            <div className="text-3xl font-extrabold mt-1">
              {isAdmin ? `${requests.length} / ∞` : `${requests.length} / ${maxRequests}`}
            </div>
            <p className="text-xs text-indigo-100 mt-1">
              {t('limitCounter', { used: requests.length, max: isAdmin ? '∞' : maxRequests })}
            </p>
          </div>

          <Link
            href="/requests/new"
            className="w-full py-3 rounded-2xl bg-white text-indigo-700 font-bold text-sm flex items-center justify-center gap-2 hover:bg-indigo-50 transition-colors shadow"
          >
            <PlusCircle className="w-4 h-4" />
            {t('newRequest')}
          </Link>
        </div>
      </div>

      {/* User's Help Requests List */}
      <div className="space-y-3">
        <h2 className="text-lg font-bold">{t('myRequests')}</h2>

        {requests.length === 0 ? (
          <div className="rounded-3xl bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 p-10 text-center text-slate-500 dark:text-zinc-400 text-sm">
            Hozircha murojaatlaringiz yo‘q.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {requests.map((req) => {
              const progress = calculateProgress(req.amount_collected, req.amount_needed);
              return (
                <div
                  key={req.id}
                  className="rounded-3xl bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 p-5 shadow-sm space-y-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="space-y-1">
                      {req.category && (
                        <span
                          className="inline-block px-2.5 py-0.5 rounded-full text-[11px] font-semibold text-white"
                          style={{ backgroundColor: req.category.color }}
                        >
                          {getCategoryName(req.category, locale)}
                        </span>
                      )}
                      <h3 className="font-bold text-base line-clamp-1">{req.title}</h3>
                    </div>
                    {statusBadge(req.status)}
                  </div>

                  {req.status === 'rejected' && req.rejection_reason && (
                    <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/60 text-xs text-red-700 dark:text-red-300 flex items-start gap-2">
                      <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                      <div>
                        <span className="font-semibold">{t('rejectionReason')}: </span>
                        {req.rejection_reason}
                      </div>
                    </div>
                  )}

                  <div className="space-y-1">
                    <div className="flex justify-between text-xs font-semibold">
                      <span className="text-indigo-600 dark:text-indigo-400">
                        {formatUZS(req.amount_collected, locale)}
                      </span>
                      <span className="text-slate-500">{formatUZS(req.amount_needed, locale)}</span>
                    </div>
                    <div className="w-full h-2 rounded-full bg-slate-100 dark:bg-zinc-800 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-violet-500"
                        style={{ width: `${progress}%` }}
                      />
                    </div>
                  </div>

                  <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100 dark:border-zinc-800">
                    <Link
                      href={`/requests/${req.id}/edit`}
                      className="px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-zinc-800 text-xs font-semibold flex items-center gap-1 hover:bg-slate-200 dark:hover:bg-zinc-700"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      {tc('edit')}
                    </Link>
                    <button
                      type="button"
                      onClick={() => handleDeleteRequest(req.id)}
                      className="px-3 py-1.5 rounded-xl bg-red-50 dark:bg-red-950/50 text-red-600 dark:text-red-400 text-xs font-semibold flex items-center gap-1 hover:bg-red-100 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      {tc('delete')}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

