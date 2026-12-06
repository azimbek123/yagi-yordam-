'use client';

import { useMemo, useState } from 'react';
import dynamic from 'next/dynamic';
import { useSearchParams } from 'next/navigation';
import { useTranslations, useLocale } from 'next-intl';
import {
  Search,
  Map as MapIcon,
  List as ListIcon,
  LocateFixed,
  BadgeCheck,
  MapPin,
  Megaphone,
  Filter,
  Trophy,
} from 'lucide-react';
import { toast } from 'sonner';
import { UZBEKISTAN_REGIONS } from '@/lib/constants';
import {
  calculateProgress,
  formatUZS,
  getCategoryName,
  haversineDistanceKm,
} from '@/lib/utils';
import { CategoryIcon } from '@/components/ui/category-icon';
import { OnboardingModal } from './onboarding-modal';
import { RequestDetailSheet } from './request-detail-sheet';
import { DonateModal } from './donate-modal';
import { AiAssistantWidget } from './ai-assistant-widget';
import { CalloutsModal, KindnessRankModal } from './community-modals';
import type { Category, HelpRequest, Language, SiteSettings } from '@/types/database';

const UzbekistanMap = dynamic(() => import('./uzbekistan-map'), {
  ssr: false,
  loading: () => (
    <div className="w-full h-full flex items-center justify-center bg-slate-100 dark:bg-zinc-900">
      <div className="w-10 h-10 rounded-full border-4 border-indigo-500 border-t-transparent animate-spin" />
    </div>
  ),
});

interface HomeExplorerProps {
  initialRequests: HelpRequest[];
  categories: Category[];
  settings: SiteSettings | null;
}

export function HomeExplorer({ initialRequests, categories, settings }: HomeExplorerProps) {
  const t = useTranslations('home');
  const tc = useTranslations('common');
  const locale = useLocale() as Language;
  const searchParams = useSearchParams();
  const [fundingTab, setFundingTab] = useState<'active' | 'completed'>('active');

  const [viewMode, setViewMode] = useState<'map' | 'list'>('map');
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedRegion, setSelectedRegion] = useState<string>('all');
  const [selectedUrgency, setSelectedUrgency] = useState<string>('all');
  const [userLocation, setUserLocation] = useState<[number, number] | null>(null);
  const [showFilters, setShowFilters] = useState(false);

  const [manualSelected, setSelectedRequest] = useState<HelpRequest | null>(null);
  const [dismissedUrlReq, setDismissedUrlReq] = useState<string | null>(null);
  const [donateRequest, setDonateRequest] = useState<HelpRequest | null>(null);
  const [calloutsOpen, setCalloutsOpen] = useState(false);
  const [ranksOpen, setRanksOpen] = useState(false);

  const urlReqId = searchParams.get('request');
  const urlRequest = useMemo(() => {
    if (!urlReqId || urlReqId === dismissedUrlReq) return null;
    return initialRequests.find((r) => r.id === urlReqId) ?? null;
  }, [urlReqId, dismissedUrlReq, initialRequests]);

  const selectedRequest = manualSelected ?? urlRequest;

  const handleNearMe = () => {
    if (!navigator.geolocation) {
      toast.error('Geolocation is not supported by your browser');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const coords: [number, number] = [pos.coords.latitude, pos.coords.longitude];
        setUserLocation(coords);
        fetch('/api/auth/me', {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ lat: coords[0], lng: coords[1], notify_nearby: true }),
        }).catch(() => {});
        toast.success('📍 Joylashuv saqlandi — yaqin atrofdagi yordam xabarlari Telegramga keladi!');
      },
      () => {
        toast.error('Unable to access your location');
      }
    );
  };

  const completedCount = useMemo(
    () => initialRequests.filter((r) => r.amount_collected >= r.amount_needed).length,
    [initialRequests]
  );

  const filteredRequests = useMemo(() => {
    const q = search.trim().toLowerCase();
    let list = initialRequests.filter((r) => {
      const isCompleted = r.amount_collected >= r.amount_needed;
      if (fundingTab === 'active' && isCompleted) return false;
      if (fundingTab === 'completed' && !isCompleted) return false;
      if (selectedCategory !== 'all' && r.category_id !== selectedCategory) return false;
      if (selectedRegion !== 'all' && r.region !== selectedRegion) return false;
      if (selectedUrgency !== 'all' && r.urgency !== selectedUrgency) return false;
      if (q) {
        const hay = `${r.title} ${r.description} ${r.region} ${r.address}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (userLocation) {
      list = [...list].sort(
        (a, b) =>
          haversineDistanceKm(userLocation[0], userLocation[1], a.lat, a.lng) -
          haversineDistanceKm(userLocation[0], userLocation[1], b.lat, b.lng)
      );
    }

    return list;
  }, [initialRequests, fundingTab, search, selectedCategory, selectedRegion, selectedUrgency, userLocation]);

  const announcementText =
    locale === 'ru'
      ? settings?.announcement_ru
      : locale === 'en'
        ? settings?.announcement_en
        : settings?.announcement_uz;

  return (
    <div className="relative w-full h-[calc(100vh-3.5rem)] md:h-[calc(100vh-3.5rem)] overflow-hidden flex flex-col">
      <OnboardingModal siteName={settings?.site_name || 'Yordam'} />

      {/* Optional Admin Announcement Banner */}
      {settings?.announcement_active && announcementText && (
        <div className="z-30 bg-gradient-to-r from-indigo-600 to-violet-600 text-white px-4 py-1.5 text-xs font-medium flex items-center justify-center gap-2 shrink-0">
          <Megaphone className="w-3.5 h-3.5 shrink-0" />
          <span className="truncate">{announcementText}</span>
        </div>
      )}

      {/* Floating Search & Filter Toolbar */}
      <div className="z-20 px-3 pt-3 pb-2 md:px-5 bg-white/80 dark:bg-zinc-950/80 backdrop-blur-xl border-b border-slate-200/70 dark:border-zinc-800/80 space-y-2.5 shrink-0">
        <div className="flex flex-wrap items-center gap-2">
          {/* Search Input */}
          <div className="relative flex-1 min-w-[180px]">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t('searchPlaceholder')}
              className="w-full pl-9 pr-3 py-2 rounded-xl bg-slate-100 dark:bg-zinc-900 border border-slate-200/80 dark:border-zinc-800 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          {/* Near Me Button */}
          <button
            type="button"
            onClick={handleNearMe}
            className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-zinc-900 border border-slate-200/80 dark:border-zinc-800 text-xs font-semibold text-slate-700 dark:text-zinc-200 hover:bg-indigo-50 dark:hover:bg-indigo-950/50 flex items-center gap-1.5 cursor-pointer"
          >
            <LocateFixed className="w-4 h-4 text-indigo-500" />
            <span className="hidden sm:inline">{t('nearMe')}</span>
          </button>

          {/* Filter Toggle (mobile & desktop) */}
          <button
            type="button"
            onClick={() => setShowFilters((v) => !v)}
            className={`px-3 py-2 rounded-xl border text-xs font-semibold flex items-center gap-1.5 cursor-pointer ${
              showFilters || selectedRegion !== 'all' || selectedUrgency !== 'all'
                ? 'bg-indigo-50 dark:bg-indigo-950/60 border-indigo-300 dark:border-indigo-800 text-indigo-600 dark:text-indigo-400'
                : 'bg-slate-100 dark:bg-zinc-900 border-slate-200/80 dark:border-zinc-800 text-slate-700 dark:text-zinc-200'
            }`}
          >
            <Filter className="w-4 h-4" />
            <span className="hidden sm:inline">Filter</span>
          </button>

          {/* City Callouts & Kindness Rank */}
          <button
            type="button"
            onClick={() => setCalloutsOpen(true)}
            className="px-3 py-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200/80 dark:border-emerald-900/60 text-xs font-semibold text-emerald-700 dark:text-emerald-300 flex items-center gap-1.5 cursor-pointer"
          >
            <Megaphone className="w-4 h-4" />
            <span className="hidden md:inline">Shaharga chaqirish</span>
          </button>

          <button
            type="button"
            onClick={() => setRanksOpen(true)}
            className="px-3 py-2 rounded-xl bg-amber-50 dark:bg-amber-950/50 border border-amber-200/80 dark:border-amber-900/60 text-xs font-semibold text-amber-700 dark:text-amber-300 flex items-center gap-1.5 cursor-pointer"
          >
            <Trophy className="w-4 h-4" />
            <span className="hidden md:inline">Unvonlar</span>
          </button>

          {/* Active / Completed Tabs */}
          <div className="inline-flex rounded-xl bg-slate-100 dark:bg-zinc-900 p-0.5 border border-slate-200/80 dark:border-zinc-800">
            <button
              type="button"
              onClick={() => setFundingTab('active')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-all ${
                fundingTab === 'active'
                  ? 'bg-white dark:bg-zinc-800 text-indigo-600 dark:text-indigo-400 shadow-sm'
                  : 'text-slate-600 dark:text-zinc-400'
              }`}
            >
              {locale === 'ru' ? 'Активные' : locale === 'en' ? 'Active' : 'Faol'}
            </button>
            <button
              type="button"
              onClick={() => setFundingTab('completed')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-all ${
                fundingTab === 'completed'
                  ? 'bg-white dark:bg-zinc-800 text-emerald-600 dark:text-emerald-400 shadow-sm'
                  : 'text-slate-600 dark:text-zinc-400'
              }`}
            >
              {locale === 'ru' ? 'Собранные' : locale === 'en' ? 'Completed' : "To'ldirilganlar"} ({completedCount})
            </button>
          </div>

          {/* Map / List View Toggle */}
          <div className="inline-flex rounded-xl bg-slate-100 dark:bg-zinc-900 p-0.5 border border-slate-200/80 dark:border-zinc-800">
            <button
              type="button"
              onClick={() => setViewMode('map')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-all ${
                viewMode === 'map'
                  ? 'bg-white dark:bg-zinc-800 text-indigo-600 dark:text-indigo-400 shadow-sm'
                  : 'text-slate-600 dark:text-zinc-400'
              }`}
            >
              <MapIcon className="w-3.5 h-3.5" />
              {t('mapView')}
            </button>
            <button
              type="button"
              onClick={() => setViewMode('list')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-all ${
                viewMode === 'list'
                  ? 'bg-white dark:bg-zinc-800 text-indigo-600 dark:text-indigo-400 shadow-sm'
                  : 'text-slate-600 dark:text-zinc-400'
              }`}
            >
              <ListIcon className="w-3.5 h-3.5" />
              {t('listView')}
            </button>
          </div>
        </div>

        {/* Expandable Region & Urgency Filters */}
        {showFilters && (
          <div className="flex flex-wrap gap-2 pt-1">
            <select
              value={selectedRegion}
              onChange={(e) => setSelectedRegion(e.target.value)}
              className="px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 text-xs font-medium focus:outline-none"
            >
              <option value="all">{t('allRegions')}</option>
              {UZBEKISTAN_REGIONS.map((reg) => (
                <option key={reg.id} value={reg.id}>
                  {locale === 'ru' ? reg.name_ru : locale === 'en' ? reg.name_en : reg.name_uz}
                </option>
              ))}
            </select>

            <select
              value={selectedUrgency}
              onChange={(e) => setSelectedUrgency(e.target.value)}
              className="px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 text-xs font-medium focus:outline-none"
            >
              <option value="all">{t('allUrgency')}</option>
              <option value="critical">{t('urgency.critical')}</option>
              <option value="high">{t('urgency.high')}</option>
              <option value="medium">{t('urgency.medium')}</option>
              <option value="low">{t('urgency.low')}</option>
            </select>
          </div>
        )}

        {/* Category Section Tabs */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar">
          <button
            type="button"
            onClick={() => setSelectedCategory('all')}
            className={`px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap cursor-pointer transition-all ${
              selectedCategory === 'all'
                ? 'bg-indigo-600 text-white shadow-sm shadow-indigo-500/30'
                : 'bg-slate-100 dark:bg-zinc-900 text-slate-600 dark:text-zinc-400 hover:bg-slate-200 dark:hover:bg-zinc-800'
            }`}
          >
            {t('tabs.all')} ({initialRequests.length})
          </button>
          {categories.map((cat) => {
            const active = selectedCategory === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setSelectedCategory(cat.id)}
                className={`px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap flex items-center gap-1.5 cursor-pointer transition-all ${
                  active
                    ? 'text-white shadow-sm'
                    : 'bg-slate-100 dark:bg-zinc-900 text-slate-600 dark:text-zinc-400 hover:bg-slate-200 dark:hover:bg-zinc-800'
                }`}
                style={active ? { backgroundColor: cat.color } : undefined}
              >
                <span
                  className="w-2 h-2 rounded-full shrink-0"
                  style={{ backgroundColor: active ? '#ffffff' : cat.color }}
                />
                {getCategoryName(cat, locale)}
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Content: Map OR List */}
      <div className="flex-1 relative overflow-hidden">
        {viewMode === 'map' ? (
          <UzbekistanMap
            requests={filteredRequests}
            selectedId={selectedRequest?.id}
            userLocation={userLocation}
            onSelectRequest={(req) => setSelectedRequest(req)}
          />
        ) : (
          <div className="h-full overflow-y-auto p-4 sm:p-6 pb-24">
            {filteredRequests.length === 0 ? (
              <div className="max-w-md mx-auto text-center py-16">
                <div className="w-14 h-14 rounded-2xl bg-slate-100 dark:bg-zinc-900 mx-auto flex items-center justify-center mb-3 text-slate-400">
                  <MapPin className="w-7 h-7" />
                </div>
                <h3 className="text-lg font-bold mb-1">{t('emptyTitle')}</h3>
                <p className="text-sm text-slate-500 dark:text-zinc-400">{t('emptyDesc')}</p>
              </div>
            ) : (
              <div className="max-w-7xl mx-auto grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {filteredRequests.map((req) => {
                  const photo = req.images?.find((i) => i.type === 'photo')?.url;
                  const progress = calculateProgress(req.amount_collected, req.amount_needed);

                  return (
                    <div
                      key={req.id}
                      onClick={() => setSelectedRequest(req)}
                      className="group rounded-3xl bg-white dark:bg-zinc-900 border border-slate-200/80 dark:border-zinc-800 overflow-hidden shadow-sm hover:shadow-xl transition-all cursor-pointer flex flex-col"
                    >
                      <div className="relative h-44 bg-slate-200 dark:bg-zinc-800 overflow-hidden">
                        {photo ? (
                          <img
                            src={photo}
                            alt={req.title}
                            loading="lazy"
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-indigo-500/40">
                            <CategoryIcon name={req.category?.icon || 'heart'} className="w-12 h-12" />
                          </div>
                        )}
                        {req.category && (
                          <span
                            className="absolute top-3 left-3 px-2.5 py-1 rounded-full text-[11px] font-semibold text-white flex items-center gap-1 shadow"
                            style={{ backgroundColor: req.category.color }}
                          >
                            <CategoryIcon name={req.category.icon} className="w-3 h-3" />
                            {getCategoryName(req.category, locale)}
                          </span>
                        )}
                        {req.is_verified && (
                          <span className="absolute top-3 right-3 px-2 py-1 rounded-full text-[11px] font-semibold bg-emerald-500 text-white flex items-center gap-1 shadow">
                            <BadgeCheck className="w-3 h-3" />
                            {tc('verified')}
                          </span>
                        )}
                      </div>

                      <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
                        <div>
                          <div className="text-xs text-slate-500 dark:text-zinc-400 flex items-center gap-1 mb-1">
                            <MapPin className="w-3.5 h-3.5 text-indigo-500" />
                            {req.region}
                          </div>
                          <h3 className="font-bold text-base line-clamp-2 text-slate-900 dark:text-white">
                            {req.title}
                          </h3>
                        </div>

                        <div className="space-y-1.5">
                          <div className="flex justify-between text-xs font-semibold">
                            <span className="text-indigo-600 dark:text-indigo-400">
                              {formatUZS(req.amount_collected, locale)}
                            </span>
                            <span className="text-slate-500 dark:text-zinc-400">
                              {formatUZS(req.amount_needed, locale)}
                            </span>
                          </div>
                          <div className="w-full h-2 rounded-full bg-slate-100 dark:bg-zinc-800 overflow-hidden">
                            <div
                              className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-violet-500"
                              style={{ width: `${progress}%` }}
                            />
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Request Detail Bottom Sheet / Side Panel */}
      <RequestDetailSheet
        request={selectedRequest}
        onClose={() => {
          if (urlReqId) setDismissedUrlReq(urlReqId);
          setSelectedRequest(null);
        }}
        onDonate={(req) => setDonateRequest(req)}
      />

      {/* Donation Modal */}
      <DonateModal request={donateRequest} onClose={() => setDonateRequest(null)} />

      {/* City Callouts & Kindness Ranks */}
      <CalloutsModal open={calloutsOpen} onClose={() => setCalloutsOpen(false)} />
      <KindnessRankModal open={ranksOpen} onClose={() => setRanksOpen(false)} />

      {/* Yordam AI Assistant */}
      <AiAssistantWidget />
    </div>
  );
}

