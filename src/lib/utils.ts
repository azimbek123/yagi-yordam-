import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import type { Category, Language } from '@/types/database';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatUZS(amount: number, locale: Language = 'uz'): string {
  const formatted = new Intl.NumberFormat('ru-RU').format(Math.round(amount));
  const suffix = locale === 'ru' ? 'сум' : locale === 'en' ? 'UZS' : "so'm";
  return `${formatted} ${suffix}`;
}

export function formatCardNumber(raw: string): string {
  const digits = raw.replace(/\D/g, '').slice(0, 16);
  return digits.replace(/(\d{4})(?=\d)/g, '$1 ');
}

export function formatPhone(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  if (digits.startsWith('998') && digits.length === 12) {
    return `+${digits.slice(0, 3)} ${digits.slice(3, 5)} ${digits.slice(5, 8)} ${digits.slice(8, 10)} ${digits.slice(10, 12)}`;
  }
  return raw.startsWith('+') ? raw : `+${digits}`;
}

export function sanitizeText(input: string): string {
  return input
    .replace(/[<>]/g, '')
    .trim();
}

export function getCategoryName(category: Category | undefined, locale: Language): string {
  if (!category) return '';
  if (locale === 'ru') return category.name_ru;
  if (locale === 'en') return category.name_en;
  return category.name_uz;
}

export function calculateProgress(collected: number, needed: number): number {
  if (needed <= 0 || collected <= 0) return 0;
  return Math.max(1, Math.min(100, Math.round((collected / needed) * 100)));
}

export function haversineDistanceKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export interface KindnessRankInfo {
  key: string;
  emoji: string;
  title_uz: string;
  title_ru: string;
  title_en: string;
  minDeeds: number;
  nextDeeds: number | null;
  color: string;
}

export const KINDNESS_RANKS: KindnessRankInfo[] = [
  {
    key: 'newcomer',
    emoji: '🤍',
    title_uz: 'Yangi qatnashchi',
    title_ru: 'Новичок добра',
    title_en: 'Kindness Newcomer',
    minDeeds: 0,
    nextDeeds: 1,
    color: 'from-slate-500 to-slate-600',
  },
  {
    key: 'growing',
    emoji: '🌱',
    title_uz: "Yaxshi bo'layotgan odam",
    title_ru: 'Начинающий добродетель',
    title_en: 'Growing Good Person',
    minDeeds: 1,
    nextDeeds: 10,
    color: 'from-emerald-500 to-teal-600',
  },
  {
    key: 'good',
    emoji: '🌟',
    title_uz: 'Yaxshi inson',
    title_ru: 'Хороший человек',
    title_en: 'Good Person',
    minDeeds: 10,
    nextDeeds: 30,
    color: 'from-sky-500 to-indigo-600',
  },
  {
    key: 'very_good',
    emoji: '💎',
    title_uz: 'Juda yaxshi odam',
    title_ru: 'Очень хороший человек',
    title_en: 'Very Good Person',
    minDeeds: 30,
    nextDeeds: 50,
    color: 'from-violet-500 to-purple-700',
  },
  {
    key: 'hero',
    emoji: '👑',
    title_uz: 'Xalq qahramoni',
    title_ru: 'Народный герой',
    title_en: "People's Hero",
    minDeeds: 50,
    nextDeeds: 100,
    color: 'from-amber-500 to-orange-600',
  },
  {
    key: 'legend',
    emoji: '🏆',
    title_uz: 'Yaxshilik afsonasi',
    title_ru: 'Легенда добра',
    title_en: 'Legend of Kindness',
    minDeeds: 100,
    nextDeeds: null,
    color: 'from-rose-500 to-pink-600',
  },
];

export function getKindnessRank(deedsCount: number): KindnessRankInfo {
  for (let i = KINDNESS_RANKS.length - 1; i >= 0; i--) {
    if (deedsCount >= KINDNESS_RANKS[i].minDeeds) {
      return KINDNESS_RANKS[i];
    }
  }
  return KINDNESS_RANKS[0];
}

