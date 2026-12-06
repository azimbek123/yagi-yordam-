'use client';

import { useEffect, useState } from 'react';
import { useLocale } from 'next-intl';
import { X, Megaphone, Calendar, Clock, MapPin, Users, Trophy, Sparkles, Plus } from 'lucide-react';
import { toast } from 'sonner';
import { UZBEKISTAN_REGIONS } from '@/lib/constants';
import { KINDNESS_RANKS, formatUZS, type KindnessRankInfo } from '@/lib/utils';
import type { CityCallout, Language } from '@/types/database';

/* ============================================================================
 * 1. CITY CALLOUTS (SHAHARGA CHAQIRISH — MAX 2/MONTH)
 * ============================================================================ */
export function CalloutsModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const locale = useLocale() as Language;
  const [callouts, setCallouts] = useState<CityCallout[]>([]);
  const [joinedIds, setJoinedIds] = useState<string[]>([]);
  const [usedThisMonth, setUsedThisMonth] = useState(0);
  const [showCreate, setShowCreate] = useState(false);

  const [title, setTitle] = useState('');
  const [reason, setReason] = useState('');
  const [region, setRegion] = useState('Tashkent');
  const [address, setAddress] = useState('');
  const [eventDate, setEventDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [eventTime, setEventTime] = useState('10:00');
  const [submitting, setSubmitting] = useState(false);

  const reload = async () => {
    const res = await fetch('/api/callouts');
    const data = await res.json();
    setCallouts(data.callouts || []);
    setJoinedIds(data.joinedIds || []);
    setUsedThisMonth(data.usedThisMonth || 0);
  };

  useEffect(() => {
    if (!open) return;
    let active = true;
    fetch('/api/callouts')
      .then((r) => r.json())
      .then((data) => {
        if (!active) return;
        setCallouts(data.callouts || []);
        setJoinedIds(data.joinedIds || []);
        setUsedThisMonth(data.usedThisMonth || 0);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [open]);

  if (!open) return null;

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const reg = UZBEKISTAN_REGIONS.find((r) => r.id === region) || UZBEKISTAN_REGIONS[0];
      const res = await fetch('/api/callouts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title,
          reason,
          region,
          address,
          lat: reg.lat,
          lng: reg.lng,
          event_date: eventDate,
          event_time: eventTime,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed');
      toast.success('Shaharga chaqiruv e’lon qilindi va yaqin atrofdagilarga Telegram xabar yuborildi!');
      setTitle('');
      setReason('');
      setAddress('');
      setShowCreate(false);
      reload();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Xatolik');
    } finally {
      setSubmitting(false);
    }
  };

  const toggleJoin = async (id: string) => {
    const joined = joinedIds.includes(id);
    const res = await fetch('/api/callouts', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ callout_id: id, action: joined ? 'leave' : 'join' }),
    });
    if (res.status === 401) {
      toast.error('Avval tizimga kiring');
      return;
    }
    if (res.ok) {
      toast.success(joined ? 'Bekor qilindi' : 'Siz ham ro‘yxatga qo‘shildingiz! 🤝');
      reload();
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl max-h-[88vh] rounded-3xl bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 shadow-2xl flex flex-col overflow-hidden"
      >
        <div className="px-5 py-4 border-b border-slate-200 dark:border-zinc-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-emerald-100 dark:bg-emerald-950 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
              <Megaphone className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-bold text-base">
                {locale === 'ru' ? 'Городские сборы (Хашар)' : locale === 'en' ? 'City Callouts' : 'Shaharga chaqiruv / Hashar'}
              </h2>
              <p className="text-[11px] text-slate-500">
                1 oyda ko‘pi bilan 2 marta ({usedThisMonth}/2) • Yaqin atrofdagilarga Telegram’ga boradi
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowCreate((v) => !v)}
              className="px-3 py-1.5 rounded-xl bg-emerald-600 text-white text-xs font-bold flex items-center gap-1 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Chaqirish
            </button>
            <button type="button" onClick={onClose} className="p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-zinc-800 cursor-pointer">
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="p-5 overflow-y-auto space-y-4">
          {showCreate && (
            <form onSubmit={handleCreate} className="p-4 rounded-2xl bg-slate-50 dark:bg-zinc-800/60 border border-slate-200 dark:border-zinc-700 space-y-3">
              <input
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Nima tadbir? (Masalan: Mahalla hashar / Daraxt ekish)"
                className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-700 text-sm"
              />
              <textarea
                required
                rows={2}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="Nega chaqiryapsiz? Batafsil yozing..."
                className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-700 text-sm"
              />
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                <input
                  type="date"
                  required
                  value={eventDate}
                  onChange={(e) => setEventDate(e.target.value)}
                  className="px-3 py-2 rounded-xl bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-700 text-xs"
                />
                <input
                  type="time"
                  required
                  value={eventTime}
                  onChange={(e) => setEventTime(e.target.value)}
                  className="px-3 py-2 rounded-xl bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-700 text-xs"
                />
                <select
                  value={region}
                  onChange={(e) => setRegion(e.target.value)}
                  className="px-3 py-2 rounded-xl bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-700 text-xs"
                >
                  {UZBEKISTAN_REGIONS.map((r) => (
                    <option key={r.id} value={r.id}>{r.id}</option>
                  ))}
                </select>
                <input
                  required
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="Aniq manzil"
                  className="px-3 py-2 rounded-xl bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-700 text-xs"
                />
              </div>
              <button
                type="submit"
                disabled={submitting}
                className="w-full py-2.5 rounded-xl bg-emerald-600 text-white text-xs font-bold cursor-pointer disabled:opacity-50"
              >
                {submitting ? 'Yuborilmoqda...' : 'Shaharga chaqiruvni e’lon qilish'}
              </button>
            </form>
          )}

          {callouts.length === 0 ? (
            <div className="py-12 text-center text-sm text-slate-400">
              Hozircha faol shahar chaqiruvlari yo‘q. Birinchi bo‘lib e’lon qiling!
            </div>
          ) : (
            <div className="space-y-3">
              {callouts.map((c) => {
                const joined = joinedIds.includes(c.id);
                return (
                  <div key={c.id} className="p-4 rounded-2xl border border-slate-200 dark:border-zinc-800 space-y-2">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <h3 className="font-bold text-sm">{c.title}</h3>
                        <p className="text-xs text-slate-600 dark:text-zinc-400 mt-1">{c.reason}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => toggleJoin(c.id)}
                        className={`px-3 py-1.5 rounded-xl text-xs font-bold shrink-0 cursor-pointer ${
                          joined
                            ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'
                            : 'bg-indigo-600 text-white'
                        }`}
                      >
                        {joined ? '✓ Boraman' : 'Qo‘shilish'}
                      </button>
                    </div>
                    <div className="flex flex-wrap gap-3 text-[11px] text-slate-500">
                      <span className="inline-flex items-center gap-1"><Calendar className="w-3.5 h-3.5 text-indigo-500" /> {c.event_date}</span>
                      <span className="inline-flex items-center gap-1"><Clock className="w-3.5 h-3.5 text-indigo-500" /> {c.event_time}</span>
                      <span className="inline-flex items-center gap-1"><MapPin className="w-3.5 h-3.5 text-emerald-500" /> {c.region}, {c.address}</span>
                      <span className="inline-flex items-center gap-1"><Users className="w-3.5 h-3.5 text-violet-500" /> {c.participants_count} kishi</span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
 * 2. KINDNESS RANKS & LEADERBOARD MODAL
 * ============================================================================ */
interface LeaderItem {
  id: string;
  name: string;
  deeds: number;
  amount: number;
  rank: KindnessRankInfo;
}

export function KindnessRankModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const locale = useLocale() as Language;
  const [leaders, setLeaders] = useState<LeaderItem[]>([]);
  const [me, setMe] = useState<{ deeds: number; amount: number; rank: KindnessRankInfo } | null>(null);

  useEffect(() => {
    if (!open) return;
    let active = true;
    fetch('/api/leaderboard')
      .then((r) => r.json())
      .then((data) => {
        if (!active) return;
        setLeaders(data.leaders || []);
        setMe(data.me || null);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [open]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-xl max-h-[88vh] rounded-3xl bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 shadow-2xl flex flex-col overflow-hidden"
      >
        <div className="px-5 py-4 border-b border-slate-200 dark:border-zinc-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-amber-100 dark:bg-amber-950 text-amber-600 dark:text-amber-400 flex items-center justify-center">
              <Trophy className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-bold text-base">Yaxshilik Unvonlari & Reyting</h2>
              <p className="text-[11px] text-slate-500">Har bir yaxshilik sizni yuqori darajaga olib chiqadi</p>
            </div>
          </div>
          <button type="button" onClick={onClose} className="p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-zinc-800 cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto space-y-5">
          {me && (
            <div className={`p-4 rounded-2xl bg-gradient-to-r ${me.rank.color} text-white space-y-2`}>
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase opacity-90">Sizning unvoningiz</span>
                <span className="text-xs font-bold">{me.deeds} ta yaxshilik</span>
              </div>
              <div className="text-xl font-extrabold flex items-center gap-2">
                <span>{me.rank.emoji}</span>
                <span>{locale === 'ru' ? me.rank.title_ru : locale === 'en' ? me.rank.title_en : me.rank.title_uz}</span>
              </div>
              {me.rank.nextDeeds && (
                <div className="text-xs opacity-90">
                  Keyingi unvongacha yana {me.rank.nextDeeds - me.deeds} ta yaxshilik qoldi!
                </div>
              )}
            </div>
          )}

          {/* Rank Ladder */}
          <div className="space-y-2">
            <h3 className="text-xs font-bold uppercase text-slate-400 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-amber-500" />
              Unvonlar jadvali
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {KINDNESS_RANKS.filter((r) => r.minDeeds > 0).map((r) => (
                <div key={r.key} className="p-2.5 rounded-xl bg-slate-50 dark:bg-zinc-800/60 flex items-center justify-between text-xs">
                  <span className="font-semibold">
                    {r.emoji} {locale === 'ru' ? r.title_ru : locale === 'en' ? r.title_en : r.title_uz}
                  </span>
                  <span className="font-bold text-indigo-500">{r.minDeeds}+</span>
                </div>
              ))}
            </div>
          </div>

          {/* Leaderboard */}
          <div className="space-y-2">
            <h3 className="text-xs font-bold uppercase text-slate-400">Top Xayriyachilar</h3>
            {leaders.length === 0 ? (
              <p className="text-xs text-slate-400">Hali tasdiqlangan yaxshiliklar yo‘q. Birinchi bo‘ling!</p>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-zinc-800">
                {leaders.map((u, idx) => (
                  <div key={u.id} className="py-2.5 flex items-center justify-between text-sm">
                    <div className="flex items-center gap-2.5">
                      <span className="w-6 text-xs font-extrabold text-slate-400">#{idx + 1}</span>
                      <div>
                        <div className="font-bold text-xs sm:text-sm">
                          {u.rank.emoji} {u.name}
                        </div>
                        <div className="text-[11px] text-slate-500">
                          {locale === 'ru' ? u.rank.title_ru : locale === 'en' ? u.rank.title_en : u.rank.title_uz}
                        </div>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-xs font-bold text-indigo-600 dark:text-indigo-400">{u.deeds} ta</div>
                      {u.amount > 0 && <div className="text-[11px] text-slate-400">{formatUZS(u.amount, locale)}</div>}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

