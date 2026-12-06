'use client';

import { useEffect, useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import {
  FileText,
  Clock,
  CheckCircle2,
  XCircle,
  Users,
  Wallet,
  Calendar as CalendarIcon,
  Activity,
} from 'lucide-react';
import { formatUZS } from '@/lib/utils';
import type { Language } from '@/types/database';

interface OverviewData {
  stats: {
    totalRequests: number;
    pendingRequests: number;
    approvedRequests: number;
    rejectedRequests: number;
    totalUsers: number;
    totalDonationsAmount: number;
    pendingDonationsCount: number;
  };
  charts: {
    byCategory: { id: string; name_uz: string; name_ru: string; name_en: string; color: string; count: number }[];
    byRegion: { region: string; count: number }[];
    byMonth: { month: string; requests: number; donations: number }[];
  };
  latestPending: { id: string; title: string; region: string; amount_needed: number; created_at: string }[];
  recentActivity: { id: string; action: string; entity_type: string; created_at: string; admin?: { name: string } }[];
}

export function OverviewSection({ onNavigate }: { onNavigate: (tab: string) => void }) {
  const locale = useLocale() as Language;
  const t = useTranslations('admin');
  const [data, setData] = useState<OverviewData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    fetch('/api/admin/overview')
      .then(async (r) => {
        const d = await r.json();
        if (!r.ok || !d?.stats || !d?.charts) {
          throw new Error(d?.error || 'Failed to load overview');
        }
        if (active) setData(d);
      })
      .catch(() => {
        if (active) setData(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  if (loading) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="h-32 rounded-3xl bg-white dark:bg-zinc-900 animate-pulse" />
        ))}
      </div>
    );
  }

  if (!data || !data.stats || !data.charts) {
    return (
      <div className="rounded-3xl bg-white dark:bg-zinc-900 border border-slate-200/80 dark:border-zinc-800 p-8 text-center text-sm text-slate-500">
        Ma&apos;lumotlarni yuklab bo&apos;lmadi. Sahifani yangilang.
      </div>
    );
  }

  const { stats, charts, latestPending, recentActivity } = data;
  const maxMonthReq = Math.max(1, ...charts.byMonth.map((m) => m.requests));
  const maxRegionCount = Math.max(1, ...charts.byRegion.map((r) => r.count));

  const today = new Date();
  const currentDay = today.getDate();
  const daysInMonth = new Date(today.getFullYear(), today.getMonth() + 1, 0).getDate();

  const statCards = [
    {
      label: t('totalRequests'),
      value: stats.totalRequests,
      icon: FileText,
      gradient: 'from-indigo-500 to-violet-600',
    },
    {
      label: t('pendingReview'),
      value: stats.pendingRequests,
      icon: Clock,
      gradient: 'from-amber-500 to-orange-500',
    },
    {
      label: t('approvedOnMap'),
      value: stats.approvedRequests,
      icon: CheckCircle2,
      gradient: 'from-emerald-500 to-teal-600',
    },
    {
      label: t('rejected'),
      value: stats.rejectedRequests,
      icon: XCircle,
      gradient: 'from-rose-500 to-pink-600',
    },
    {
      label: t('totalUsers'),
      value: stats.totalUsers,
      icon: Users,
      gradient: 'from-sky-500 to-blue-600',
    },
    {
      label: t('confirmedDonations'),
      value: formatUZS(stats.totalDonationsAmount, locale),
      icon: Wallet,
      gradient: 'from-violet-600 to-purple-700',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Gradient Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
        {statCards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              className={`rounded-3xl bg-gradient-to-br ${card.gradient} text-white p-5 shadow-lg shadow-indigo-500/10 flex items-center justify-between`}
            >
              <div>
                <div className="text-xs font-semibold uppercase tracking-wider text-white/80">
                  {card.label}
                </div>
                <div className="text-2xl sm:text-3xl font-extrabold mt-1">{card.value}</div>
              </div>
              <div className="w-12 h-12 rounded-2xl bg-white/20 backdrop-blur-sm flex items-center justify-center">
                <Icon className="w-6 h-6" />
              </div>
            </div>
          );
        })}
      </div>

      {/* Charts + Calendar Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Monthly Requests Bar Chart */}
        <div className="lg:col-span-2 rounded-3xl bg-white dark:bg-zinc-900 border border-slate-200/80 dark:border-zinc-800 p-6 shadow-sm">
          <h3 className="font-bold text-base mb-4">{t('requestsPerMonth')}</h3>
          <div className="h-52 flex items-end justify-between gap-3 pt-4">
            {charts.byMonth.map((m) => {
              const heightPct = Math.max(8, Math.round((m.requests / maxMonthReq) * 100));
              return (
                <div key={m.month} className="flex-1 flex flex-col items-center gap-2 h-full justify-end">
                  <span className="text-xs font-bold text-indigo-600 dark:text-indigo-400">
                    {m.requests}
                  </span>
                  <div className="w-full max-w-[44px] bg-slate-100 dark:bg-zinc-800 rounded-xl h-36 flex items-end overflow-hidden">
                    <div
                      className="w-full rounded-xl bg-gradient-to-t from-indigo-600 to-violet-500 transition-all duration-500"
                      style={{ height: `${heightPct}%` }}
                    />
                  </div>
                  <span className="text-[11px] font-medium text-slate-500">{m.month}</span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Mini Calendar Widget */}
        <div className="rounded-3xl bg-white dark:bg-zinc-900 border border-slate-200/80 dark:border-zinc-800 p-6 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-bold text-base flex items-center gap-2">
              <CalendarIcon className="w-4 h-4 text-indigo-500" />
              {today.toLocaleString(locale === 'ru' ? 'ru-RU' : locale === 'uz' ? 'uz-UZ' : 'en-US', {
                month: 'long',
                year: 'numeric',
              })}
            </h3>
          </div>
          <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-semibold text-slate-400 mb-2">
            {(locale === 'ru'
              ? ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс']
              : locale === 'uz'
                ? ['Du', 'Se', 'Ch', 'Pa', 'Ju', 'Sh', 'Ya']
                : ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su']
            ).map((d) => (
              <div key={d}>{d}</div>
            ))}
          </div>
          <div className="grid grid-cols-7 gap-1 text-center text-xs">
            {Array.from({ length: daysInMonth }, (_, i) => i + 1).map((day) => (
              <div
                key={day}
                className={`py-1.5 rounded-lg font-medium ${
                  day === currentDay
                    ? 'bg-indigo-600 text-white font-bold shadow-sm'
                    : 'text-slate-600 dark:text-zinc-300 hover:bg-slate-100 dark:hover:bg-zinc-800'
                }`}
              >
                {day}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Category & Region Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-3xl bg-white dark:bg-zinc-900 border border-slate-200/80 dark:border-zinc-800 p-6 shadow-sm space-y-3">
          <h3 className="font-bold text-base">{t('requestsByCategory')}</h3>
          <div className="space-y-2.5">
            {charts.byCategory.map((cat) => (
              <div key={cat.id} className="flex items-center justify-between text-sm">
                <div className="flex items-center gap-2.5">
                  <span className="w-3 h-3 rounded-full" style={{ backgroundColor: cat.color }} />
                  <span className="font-medium">
                    {locale === 'ru' ? cat.name_ru : locale === 'en' ? cat.name_en : cat.name_uz}
                  </span>
                </div>
                <span className="font-bold text-slate-700 dark:text-zinc-200">{cat.count}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-3xl bg-white dark:bg-zinc-900 border border-slate-200/80 dark:border-zinc-800 p-6 shadow-sm space-y-3">
          <h3 className="font-bold text-base">{t('topRegions')}</h3>
          <div className="space-y-2.5">
            {charts.byRegion.map((reg) => (
              <div key={reg.region} className="space-y-1">
                <div className="flex justify-between text-xs font-semibold">
                  <span>{reg.region}</span>
                  <span>{reg.count}</span>
                </div>
                <div className="w-full h-2 rounded-full bg-slate-100 dark:bg-zinc-800 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-indigo-500"
                    style={{ width: `${Math.round((reg.count / maxRegionCount) * 100)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Latest Pending & Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-3xl bg-white dark:bg-zinc-900 border border-slate-200/80 dark:border-zinc-800 p-6 shadow-sm space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-base">{t('latestPending')}</h3>
            <button
              type="button"
              onClick={() => onNavigate('requests')}
              className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
            >
              {t('viewAll')}
            </button>
          </div>
          {latestPending.length === 0 ? (
            <p className="text-sm text-slate-400">{t('noPending')}</p>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-zinc-800">
              {latestPending.map((req) => (
                <div key={req.id} className="py-2.5 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-sm font-semibold truncate">{req.title}</div>
                    <div className="text-xs text-slate-400">{req.region}</div>
                  </div>
                  <span className="text-xs font-bold text-amber-600 dark:text-amber-400 shrink-0">
                    {formatUZS(req.amount_needed, locale)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-3xl bg-white dark:bg-zinc-900 border border-slate-200/80 dark:border-zinc-800 p-6 shadow-sm space-y-3">
          <h3 className="font-bold text-base flex items-center gap-2">
            <Activity className="w-4 h-4 text-indigo-500" />
            {t('recentActivity')}
          </h3>
          {recentActivity.length === 0 ? (
            <p className="text-sm text-slate-400">{t('noActivity')}</p>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-zinc-800">
              {recentActivity.slice(0, 6).map((log) => (
                <div key={log.id} className="py-2.5 flex items-center justify-between gap-2 text-xs">
                  <div>
                    <span className="font-semibold text-indigo-600 dark:text-indigo-400">
                      {log.admin?.name || 'Admin'}
                    </span>{' '}
                    <span className="text-slate-600 dark:text-zinc-300">{log.action}</span>
                  </div>
                  <span className="text-slate-400 shrink-0">
                    {new Date(log.created_at).toLocaleDateString()}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

