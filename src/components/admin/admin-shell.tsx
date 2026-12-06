'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import {
  LayoutDashboard,
  FileCheck2,
  Map,
  Tags,
  Users,
  ShieldCheck,
  Wallet,
  Settings,
  History,
  Megaphone,
  Menu,
  X,
  HeartHandshake,
  ArrowLeft,
  Bell,
} from 'lucide-react';
import { LanguageSwitcher } from '@/components/layout/language-switcher';
import { ThemeToggle } from '@/components/layout/theme-toggle';
import { OverviewSection } from './sections/overview-section';
import { RequestsSection } from './sections/requests-section';
import { MapSection } from './sections/map-section';
import {
  CategoriesSection,
  UsersSection,
  AdminsSection,
  DonationsSection,
  SettingsSection,
  AuditLogsSection,
  BroadcastSection,
} from './sections/management-sections';
import type { Profile } from '@/types/database';

export function AdminShell({ user }: { user: Profile }) {
  const t = useTranslations('admin');
  const [activeTab, setActiveTab] = useState<string>('overview');
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const navItems = [
    { id: 'overview', label: t('overview'), icon: LayoutDashboard },
    { id: 'requests', label: t('requests'), icon: FileCheck2 },
    { id: 'map', label: t('map'), icon: Map },
    { id: 'categories', label: t('categories'), icon: Tags },
    { id: 'users', label: t('users'), icon: Users },
    { id: 'admins', label: t('admins'), icon: ShieldCheck },
    { id: 'donations', label: t('donations'), icon: Wallet },
    { id: 'settings', label: t('settings'), icon: Settings },
    { id: 'audit', label: t('auditLogs'), icon: History },
    { id: 'broadcast', label: t('broadcast'), icon: Megaphone },
  ];

  const renderContent = () => {
    switch (activeTab) {
      case 'overview':
        return <OverviewSection onNavigate={setActiveTab} />;
      case 'requests':
        return <RequestsSection />;
      case 'map':
        return <MapSection />;
      case 'categories':
        return <CategoriesSection />;
      case 'users':
        return <UsersSection currentRole={user.role} />;
      case 'admins':
        return <AdminsSection currentRole={user.role} />;
      case 'donations':
        return <DonationsSection />;
      case 'settings':
        return <SettingsSection />;
      case 'audit':
        return <AuditLogsSection />;
      case 'broadcast':
        return <BroadcastSection />;
      default:
        return <OverviewSection onNavigate={setActiveTab} />;
    }
  };

  return (
    <div className="min-h-screen flex bg-slate-50 dark:bg-zinc-950">
      {/* Mobile Sidebar Overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/50 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Left Sidebar */}
      <aside
        className={`fixed lg:sticky top-0 left-0 z-50 h-screen w-64 bg-white dark:bg-zinc-900 border-r border-slate-200/80 dark:border-zinc-800 flex flex-col transition-transform duration-200 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div className="h-16 px-5 flex items-center justify-between border-b border-slate-100 dark:border-zinc-800">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-600 to-violet-600 text-white flex items-center justify-center shadow-md shadow-indigo-500/25">
              <HeartHandshake className="w-5 h-5" />
            </div>
            <div>
              <div className="font-extrabold text-sm tracking-tight">Yordam</div>
              <div className="text-[10px] font-semibold uppercase tracking-wider text-indigo-500">
                {t('adminSuite')}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-zinc-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto p-3 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveTab(item.id);
                  setSidebarOpen(false);
                }}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-2xl text-sm font-semibold transition-all cursor-pointer ${
                  active
                    ? 'bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-md shadow-indigo-500/20'
                    : 'text-slate-600 dark:text-zinc-400 hover:bg-slate-100 dark:hover:bg-zinc-800/70'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-3 border-t border-slate-100 dark:border-zinc-800">
          <Link
            href="/"
            className="w-full flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-2xl bg-slate-100 dark:bg-zinc-800 text-xs font-bold hover:bg-slate-200 dark:hover:bg-zinc-700 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            {t('backToMap')}
          </Link>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 h-16 bg-white/85 dark:bg-zinc-900/85 backdrop-blur-xl border-b border-slate-200/80 dark:border-zinc-800 px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 rounded-xl bg-slate-100 dark:bg-zinc-800"
            >
              <Menu className="w-5 h-5" />
            </button>
            <h1 className="text-lg font-extrabold tracking-tight capitalize">
              {navItems.find((i) => i.id === activeTab)?.label || t('title')}
            </h1>
          </div>

          <div className="flex items-center gap-2.5">
            <LanguageSwitcher compact />
            <ThemeToggle />
            <button
              type="button"
              onClick={() => setActiveTab('requests')}
              className="w-9 h-9 rounded-xl bg-slate-100 dark:bg-zinc-800 flex items-center justify-center text-slate-600 dark:text-zinc-300 cursor-pointer"
              title="Pending Requests"
            >
              <Bell className="w-4 h-4" />
            </button>
            <div className="hidden sm:flex items-center gap-2 pl-2 pr-3 py-1.5 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200/60 dark:border-indigo-900/60">
              <div className="w-6 h-6 rounded-lg bg-gradient-to-br from-indigo-600 to-violet-600 text-white text-xs font-bold flex items-center justify-center">
                {user.name.charAt(0).toUpperCase()}
              </div>
              <div className="text-xs">
                <div className="font-bold leading-none">{user.name}</div>
                <div className="text-[10px] text-indigo-600 dark:text-indigo-400 font-semibold">
                  {user.role}
                </div>
              </div>
            </div>
          </div>
        </header>

        {/* Active Section */}
        <main className="flex-1 p-4 sm:p-6 max-w-7xl w-full mx-auto">
          {renderContent()}
        </main>
      </div>
    </div>
  );
}

