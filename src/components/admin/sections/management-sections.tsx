'use client';

import { useEffect, useState } from 'react';
import { useTranslations } from 'next-intl';
import {
  Plus,
  Trash2,
  Ban,
  CheckCircle2,
  Download,
  Send,
  Shield,
  ExternalLink,
} from 'lucide-react';
import { toast } from 'sonner';
import { formatUZS } from '@/lib/utils';
import { CategoryIcon } from '@/components/ui/category-icon';
import type {
  AdminEntry,
  AuditLog,
  Category,
  Donation,
  Profile,
  SiteSettings,
} from '@/types/database';

/* ============================================================================
 * 4. CATEGORIES CRUD
 * ============================================================================ */
export function CategoriesSection() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [slug, setSlug] = useState('');
  const [nameUz, setNameUz] = useState('');
  const [nameRu, setNameRu] = useState('');
  const [nameEn, setNameEn] = useState('');
  const [icon, setIcon] = useState('heart-pulse');
  const [color, setColor] = useState('#ef4444');

  const load = async () => {
    const res = await fetch('/api/admin/categories');
    const data = await res.json();
    setCategories(data.categories || []);
  };

  useEffect(() => {
    let active = true;
    fetch('/api/admin/categories')
      .then((res) => res.json())
      .then((data) => {
        if (active) setCategories(data.categories || []);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/admin/categories', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        slug: slug.toLowerCase().trim(),
        name_uz: nameUz,
        name_ru: nameRu,
        name_en: nameEn,
        icon,
        color,
        sort_order: categories.length + 1,
      }),
    });
    const data = await res.json();
    if (res.ok) {
      toast.success('Category added');
      setSlug('');
      setNameUz('');
      setNameRu('');
      setNameEn('');
      load();
    } else {
      toast.error(data.error || 'Failed');
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Delete category?')) return;
    const res = await fetch(`/api/admin/categories?id=${id}`, { method: 'DELETE' });
    if (res.ok) {
      toast.success('Deleted');
      load();
    } else {
      toast.error('Cannot delete category in use');
    }
  };

  return (
    <div className="space-y-6">
      <form
        onSubmit={handleCreate}
        className="rounded-3xl bg-white dark:bg-zinc-900 border border-slate-200/80 dark:border-zinc-800 p-5 space-y-4"
      >
        <h3 className="font-bold text-base">Add New Category</h3>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <input
            required
            placeholder="Slug (e.g. medical)"
            value={slug}
            onChange={(e) => setSlug(e.target.value)}
            className="px-3.5 py-2.5 rounded-xl bg-slate-100 dark:bg-zinc-800 text-sm"
          />
          <input
            required
            placeholder="Name (O'zbekcha)"
            value={nameUz}
            onChange={(e) => setNameUz(e.target.value)}
            className="px-3.5 py-2.5 rounded-xl bg-slate-100 dark:bg-zinc-800 text-sm"
          />
          <input
            required
            placeholder="Name (Русский)"
            value={nameRu}
            onChange={(e) => setNameRu(e.target.value)}
            className="px-3.5 py-2.5 rounded-xl bg-slate-100 dark:bg-zinc-800 text-sm"
          />
          <input
            required
            placeholder="Name (English)"
            value={nameEn}
            onChange={(e) => setNameEn(e.target.value)}
            className="px-3.5 py-2.5 rounded-xl bg-slate-100 dark:bg-zinc-800 text-sm"
          />
          <select
            value={icon}
            onChange={(e) => setIcon(e.target.value)}
            className="px-3.5 py-2.5 rounded-xl bg-slate-100 dark:bg-zinc-800 text-sm"
          >
            <option value="heart-pulse">heart-pulse</option>
            <option value="flame">flame</option>
            <option value="wallet">wallet</option>
            <option value="users">users</option>
            <option value="graduation-cap">graduation-cap</option>
            <option value="hand-heart">hand-heart</option>
            <option value="home">home</option>
          </select>
          <div className="flex items-center gap-2">
            <input
              type="color"
              value={color}
              onChange={(e) => setColor(e.target.value)}
              className="w-12 h-10 rounded-xl cursor-pointer border-0"
            />
            <button
              type="submit"
              className="flex-1 py-2.5 rounded-xl bg-indigo-600 text-white text-sm font-bold flex items-center justify-center gap-1 cursor-pointer"
            >
              <Plus className="w-4 h-4" /> Add
            </button>
          </div>
        </div>
      </form>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {categories.map((cat) => (
          <div
            key={cat.id}
            className="rounded-3xl bg-white dark:bg-zinc-900 border border-slate-200/80 dark:border-zinc-800 p-4 flex items-center justify-between"
          >
            <div className="flex items-center gap-3">
              <div
                className="w-10 h-10 rounded-2xl text-white flex items-center justify-center"
                style={{ backgroundColor: cat.color }}
              >
                <CategoryIcon name={cat.icon} className="w-5 h-5" />
              </div>
              <div>
                <div className="font-bold text-sm">{cat.name_uz}</div>
                <div className="text-xs text-slate-400">
                  {cat.name_ru} / {cat.name_en}
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => handleDelete(cat.id)}
              className="p-2 rounded-xl text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950 cursor-pointer"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ============================================================================
 * 5. USERS MANAGEMENT
 * ============================================================================ */
export function UsersSection({ currentRole }: { currentRole: string }) {
  const [users, setUsers] = useState<(Profile & { request_count?: number })[]>([]);
  const [search, setSearch] = useState('');

  const load = async () => {
    const res = await fetch(`/api/admin/users?search=${encodeURIComponent(search)}`);
    const data = await res.json();
    setUsers(data.users || []);
  };

  useEffect(() => {
    let active = true;
    fetch(`/api/admin/users?search=${encodeURIComponent(search)}`)
      .then((res) => res.json())
      .then((data) => {
        if (active) setUsers(data.users || []);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [search]);

  const toggleBlock = async (u: Profile) => {
    const res = await fetch('/api/admin/users', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: u.id, is_blocked: !u.is_blocked }),
    });
    if (res.ok) {
      toast.success(u.is_blocked ? 'Unblocked' : 'Blocked');
      load();
    }
  };

  const changeRole = async (id: string, role: string) => {
    const res = await fetch('/api/admin/users', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, role }),
    });
    if (res.ok) {
      toast.success('Role updated');
      load();
    }
  };

  return (
    <div className="space-y-4">
      <div className="bg-white dark:bg-zinc-900 p-4 rounded-3xl border border-slate-200/80 dark:border-zinc-800">
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search user name, @username, or phone..."
          className="w-full max-w-md px-4 py-2 rounded-xl bg-slate-100 dark:bg-zinc-800 text-sm"
        />
      </div>

      <div className="rounded-3xl bg-white dark:bg-zinc-900 border border-slate-200/80 dark:border-zinc-800 overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 dark:bg-zinc-800/60 text-xs uppercase text-slate-500">
            <tr>
              <th className="p-4">User</th>
              <th className="p-4">Phone</th>
              <th className="p-4">Requests</th>
              <th className="p-4">Role</th>
              <th className="p-4 text-right">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-zinc-800">
            {users.map((u) => (
              <tr key={u.id}>
                <td className="p-4">
                  <div className="font-semibold">{u.name}</div>
                  <div className="text-xs text-slate-400">
                    @{u.username || u.telegram_id}
                  </div>
                </td>
                <td className="p-4 text-xs">{u.phone || '—'}</td>
                <td className="p-4 text-xs font-bold">{u.request_count ?? 0}</td>
                <td className="p-4">
                  {currentRole === 'super_admin' ? (
                    <select
                      value={u.role}
                      onChange={(e) => changeRole(u.id, e.target.value)}
                      className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-zinc-800 text-xs font-semibold"
                    >
                      <option value="user">user</option>
                      <option value="admin">admin</option>
                      <option value="super_admin">super_admin</option>
                    </select>
                  ) : (
                    <span className="text-xs font-semibold">{u.role}</span>
                  )}
                </td>
                <td className="p-4 text-right">
                  <button
                    type="button"
                    onClick={() => toggleBlock(u)}
                    className={`px-3 py-1 rounded-xl text-xs font-semibold inline-flex items-center gap-1 cursor-pointer ${
                      u.is_blocked
                        ? 'bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300'
                        : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'
                    }`}
                  >
                    <Ban className="w-3.5 h-3.5" />
                    {u.is_blocked ? 'Blocked' : 'Active'}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/* ============================================================================
 * 6. ADMINS MANAGEMENT (SUPER ADMIN)
 * ============================================================================ */
export function AdminsSection({ currentRole }: { currentRole: string }) {
  const [admins, setAdmins] = useState<AdminEntry[]>([]);
  const [telegramId, setTelegramId] = useState('');
  const [username, setUsername] = useState('');
  const [role, setRole] = useState<'admin' | 'super_admin'>('admin');

  const load = async () => {
    const res = await fetch('/api/admin/admins');
    const data = await res.json();
    setAdmins(data.admins || []);
  };

  useEffect(() => {
    let active = true;
    fetch('/api/admin/admins')
      .then((res) => res.json())
      .then((data) => {
        if (active) setAdmins(data.admins || []);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/admin/admins', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        telegram_id: telegramId ? Number(telegramId) : undefined,
        username: username || undefined,
        role,
      }),
    });
    const data = await res.json();
    if (res.ok) {
      toast.success('Admin added');
      setTelegramId('');
      setUsername('');
      load();
    } else {
      toast.error(data.error || 'Failed');
    }
  };

  const handleRemove = async (id: string) => {
    const res = await fetch(`/api/admin/admins?id=${id}`, { method: 'DELETE' });
    if (res.ok) {
      toast.success('Removed');
      load();
    } else {
      toast.error('Only super_admin can remove admins');
    }
  };

  return (
    <div className="space-y-6">
      {currentRole === 'super_admin' && (
        <form
          onSubmit={handleAdd}
          className="rounded-3xl bg-white dark:bg-zinc-900 border border-slate-200/80 dark:border-zinc-800 p-5 space-y-4"
        >
          <h3 className="font-bold text-base">Add Admin by Telegram ID or Username</h3>
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <input
              type="number"
              placeholder="Telegram ID (e.g. 7420313359)"
              value={telegramId}
              onChange={(e) => setTelegramId(e.target.value)}
              className="px-3.5 py-2.5 rounded-xl bg-slate-100 dark:bg-zinc-800 text-sm"
            />
            <input
              type="text"
              placeholder="@username (optional)"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="px-3.5 py-2.5 rounded-xl bg-slate-100 dark:bg-zinc-800 text-sm"
            />
            <select
              value={role}
              onChange={(e) => setRole(e.target.value as 'admin' | 'super_admin')}
              className="px-3.5 py-2.5 rounded-xl bg-slate-100 dark:bg-zinc-800 text-sm"
            >
              <option value="admin">admin</option>
              <option value="super_admin">super_admin</option>
            </select>
            <button
              type="submit"
              className="py-2.5 rounded-xl bg-indigo-600 text-white text-sm font-bold cursor-pointer"
            >
              Add Admin
            </button>
          </div>
        </form>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {admins.map((a) => (
          <div
            key={a.id}
            className="rounded-3xl bg-white dark:bg-zinc-900 border border-slate-200/80 dark:border-zinc-800 p-4 flex items-center justify-between"
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-indigo-100 dark:bg-indigo-950 text-indigo-600 flex items-center justify-center">
                <Shield className="w-5 h-5" />
              </div>
              <div>
                <div className="font-bold text-sm font-mono">{a.telegram_id}</div>
                <div className="text-xs text-slate-400">
                  @{a.username || '—'} • {a.role}
                </div>
              </div>
            </div>
            {currentRole === 'super_admin' && (
              <button
                type="button"
                onClick={() => handleRemove(a.id)}
                className="p-2 rounded-xl text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950 cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

/* ============================================================================
 * 7. DONATIONS & CSV EXPORT
 * ============================================================================ */
export function DonationsSection() {
  const t = useTranslations('admin');
  const [donations, setDonations] = useState<Donation[]>([]);

  const load = async () => {
    const res = await fetch('/api/admin/donations');
    const data = await res.json();
    setDonations(data.donations || []);
  };

  useEffect(() => {
    let active = true;
    fetch('/api/admin/donations')
      .then((res) => res.json())
      .then((data) => {
        if (active) setDonations(data.donations || []);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const handleAction = async (id: string, action: 'confirm' | 'reject') => {
    const res = await fetch('/api/admin/donations', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, action }),
    });
    if (res.ok) {
      toast.success(action === 'confirm' ? 'Confirmed & progress updated!' : 'Rejected');
      load();
    }
  };

  const exportCSV = () => {
    const headers = ['ID', 'Request', 'Donor', 'Amount', 'Status', 'Date'];
    const rows = donations.map((d) => [
      d.id,
      `"${(d.request?.title || '').replace(/"/g, '""')}"`,
      `"${(d.donor_name || 'Anonim').replace(/"/g, '""')}"`,
      d.amount,
      d.status,
      d.created_at,
    ]);
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `yordam-donations-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between bg-white dark:bg-zinc-900 p-4 rounded-3xl border border-slate-200/80 dark:border-zinc-800">
        <h3 className="font-bold text-base">
          {t('donations')} ({donations.length})
        </h3>
        <button
          type="button"
          onClick={exportCSV}
          className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
        >
          <Download className="w-4 h-4" /> {t('exportCsv')}
        </button>
      </div>

      <div className="rounded-3xl bg-white dark:bg-zinc-900 border border-slate-200/80 dark:border-zinc-800 overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 dark:bg-zinc-800/60 text-xs uppercase text-slate-500">
            <tr>
              <th className="p-4">Donor</th>
              <th className="p-4">Request</th>
              <th className="p-4">Amount</th>
              <th className="p-4">Receipt</th>
              <th className="p-4">Status</th>
              <th className="p-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-zinc-800">
            {donations.map((d) => (
              <tr key={d.id}>
                <td className="p-4 font-semibold">{d.donor_name || 'Anonim'}</td>
                <td className="p-4 text-xs max-w-xs truncate">{d.request?.title || '—'}</td>
                <td className="p-4 text-xs font-bold text-indigo-600 dark:text-indigo-400">
                  {formatUZS(d.amount)}
                </td>
                <td className="p-4 text-xs">
                  {d.receipt_url ? (
                    <a
                      href={d.receipt_url}
                      target="_blank"
                      rel="noreferrer"
                      className="text-indigo-500 inline-flex items-center gap-1 hover:underline"
                    >
                      View <ExternalLink className="w-3 h-3" />
                    </a>
                  ) : (
                    '—'
                  )}
                </td>
                <td className="p-4">
                  <span
                    className={`px-2.5 py-1 rounded-full text-[11px] font-semibold capitalize ${
                      d.status === 'confirmed'
                        ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'
                        : d.status === 'rejected'
                          ? 'bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300'
                          : 'bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300'
                    }`}
                  >
                    {d.status}
                  </span>
                </td>
                <td className="p-4 text-right space-x-1.5">
                  {d.status === 'pending' && (
                    <>
                      <button
                        type="button"
                        onClick={() => handleAction(d.id, 'confirm')}
                        className="px-3 py-1 rounded-xl bg-emerald-600 text-white text-xs font-semibold cursor-pointer"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5 inline mr-1" />
                        Confirm
                      </button>
                      <button
                        type="button"
                        onClick={() => handleAction(d.id, 'reject')}
                        className="px-3 py-1 rounded-xl bg-rose-600 text-white text-xs font-semibold cursor-pointer"
                      >
                        Reject
                      </button>
                    </>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/* ============================================================================
 * 8. SETTINGS
 * ============================================================================ */
export function SettingsSection() {
  const [settings, setSettings] = useState<SiteSettings | null>(null);

  useEffect(() => {
    fetch('/api/settings')
      .then((r) => r.json())
      .then((d) => setSettings(d.settings));
  }, []);

  if (!settings) return <div className="p-8 text-slate-400">Loading...</div>;

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/admin/settings', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        site_name: settings.site_name,
        max_requests_per_user: Number(settings.max_requests_per_user),
        bot_username: settings.bot_username,
        announcement_active: settings.announcement_active,
        announcement_uz: settings.announcement_uz,
        announcement_ru: settings.announcement_ru,
        announcement_en: settings.announcement_en,
      }),
    });
    if (res.ok) toast.success('Settings saved!');
    else toast.error('Failed to save');
  };

  return (
    <form
      onSubmit={handleSave}
      className="max-w-2xl rounded-3xl bg-white dark:bg-zinc-900 border border-slate-200/80 dark:border-zinc-800 p-6 space-y-4"
    >
      <h3 className="font-bold text-base">Platform Settings</h3>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="text-xs font-semibold text-slate-500">Site Name</label>
          <input
            type="text"
            value={settings.site_name}
            onChange={(e) => setSettings({ ...settings, site_name: e.target.value })}
            className="w-full mt-1 px-3.5 py-2.5 rounded-xl bg-slate-100 dark:bg-zinc-800 text-sm"
          />
        </div>
        <div>
          <label className="text-xs font-semibold text-slate-500">Max Requests per User</label>
          <input
            type="number"
            min={1}
            max={20}
            value={settings.max_requests_per_user}
            onChange={(e) =>
              setSettings({ ...settings, max_requests_per_user: Number(e.target.value) })
            }
            className="w-full mt-1 px-3.5 py-2.5 rounded-xl bg-slate-100 dark:bg-zinc-800 text-sm"
          />
        </div>
      </div>

      <div>
        <label className="text-xs font-semibold text-slate-500">Telegram Bot Username</label>
        <input
          type="text"
          value={settings.bot_username || ''}
          onChange={(e) => setSettings({ ...settings, bot_username: e.target.value })}
          className="w-full mt-1 px-3.5 py-2.5 rounded-xl bg-slate-100 dark:bg-zinc-800 text-sm"
        />
      </div>

      <div className="pt-2 border-t border-slate-100 dark:border-zinc-800 space-y-3">
        <label className="flex items-center gap-2 text-sm font-semibold cursor-pointer">
          <input
            type="checkbox"
            checked={settings.announcement_active}
            onChange={(e) =>
              setSettings({ ...settings, announcement_active: e.target.checked })
            }
            className="rounded"
          />
          Show Top Announcement Banner
        </label>
        <input
          placeholder="Announcement (UZ)"
          value={settings.announcement_uz || ''}
          onChange={(e) => setSettings({ ...settings, announcement_uz: e.target.value })}
          className="w-full px-3.5 py-2 rounded-xl bg-slate-100 dark:bg-zinc-800 text-sm"
        />
        <input
          placeholder="Announcement (RU)"
          value={settings.announcement_ru || ''}
          onChange={(e) => setSettings({ ...settings, announcement_ru: e.target.value })}
          className="w-full px-3.5 py-2 rounded-xl bg-slate-100 dark:bg-zinc-800 text-sm"
        />
        <input
          placeholder="Announcement (EN)"
          value={settings.announcement_en || ''}
          onChange={(e) => setSettings({ ...settings, announcement_en: e.target.value })}
          className="w-full px-3.5 py-2 rounded-xl bg-slate-100 dark:bg-zinc-800 text-sm"
        />
      </div>

      <button
        type="submit"
        className="px-6 py-2.5 rounded-xl bg-indigo-600 text-white text-sm font-bold cursor-pointer"
      >
        Save Settings
      </button>
    </form>
  );
}

/* ============================================================================
 * 9. AUDIT LOGS
 * ============================================================================ */
export function AuditLogsSection() {
  const [logs, setLogs] = useState<AuditLog[]>([]);

  useEffect(() => {
    fetch('/api/admin/audit-logs')
      .then((r) => r.json())
      .then((d) => setLogs(d.logs || []));
  }, []);

  return (
    <div className="rounded-3xl bg-white dark:bg-zinc-900 border border-slate-200/80 dark:border-zinc-800 overflow-x-auto">
      <table className="w-full text-left text-sm">
        <thead className="bg-slate-50 dark:bg-zinc-800/60 text-xs uppercase text-slate-500">
          <tr>
            <th className="p-4">Admin</th>
            <th className="p-4">Action</th>
            <th className="p-4">Entity</th>
            <th className="p-4">Time</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100 dark:divide-zinc-800">
          {logs.map((log) => (
            <tr key={log.id}>
              <td className="p-4 font-semibold">{log.admin?.name || 'System'}</td>
              <td className="p-4">
                <span className="px-2.5 py-1 rounded-lg bg-indigo-50 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400 text-xs font-mono">
                  {log.action}
                </span>
              </td>
              <td className="p-4 text-xs text-slate-500">
                {log.entity_type} {log.entity_id ? `(${log.entity_id.slice(0, 8)}...)` : ''}
              </td>
              <td className="p-4 text-xs text-slate-400">
                {new Date(log.created_at).toLocaleString()}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/* ============================================================================
 * 10. TELEGRAM BROADCAST
 * ============================================================================ */
export function BroadcastSection() {
  const [message, setMessage] = useState('');
  const [target, setTarget] = useState<'all' | 'uz' | 'ru' | 'en'>('all');
  const [sending, setSending] = useState(false);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    setSending(true);
    try {
      const res = await fetch('/api/admin/broadcast', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message, target }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed');
      toast.success(`Broadcast sent! (${data.result.sent} delivered, ${data.result.failed} failed)`);
      setMessage('');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Error');
    } finally {
      setSending(false);
    }
  };

  return (
    <form
      onSubmit={handleSend}
      className="max-w-2xl rounded-3xl bg-white dark:bg-zinc-900 border border-slate-200/80 dark:border-zinc-800 p-6 space-y-4"
    >
      <h3 className="font-bold text-base">Telegram Bot Broadcast</h3>
      <p className="text-xs text-slate-500">
        Send an announcement to all registered users directly through the Telegram bot.
      </p>

      <div>
        <label className="text-xs font-semibold text-slate-500">Target Audience</label>
        <select
          value={target}
          onChange={(e) => setTarget(e.target.value as 'all' | 'uz' | 'ru' | 'en')}
          className="w-full mt-1 px-3.5 py-2.5 rounded-xl bg-slate-100 dark:bg-zinc-800 text-sm"
        >
          <option value="all">All Users</option>
          <option value="uz">Uzbek (uz)</option>
          <option value="ru">Russian (ru)</option>
          <option value="en">English (en)</option>
        </select>
      </div>

      <div>
        <label className="text-xs font-semibold text-slate-500">Message (HTML supported)</label>
        <textarea
          required
          rows={5}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="Assalomu alaykum! Yangi aksiya..."
          className="w-full mt-1 px-3.5 py-2.5 rounded-xl bg-slate-100 dark:bg-zinc-800 text-sm"
        />
      </div>

      <button
        type="submit"
        disabled={sending}
        className="px-6 py-3 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 text-white text-sm font-bold flex items-center gap-2 cursor-pointer disabled:opacity-50"
      >
        <Send className="w-4 h-4" />
        {sending ? 'Sending...' : 'Send Broadcast'}
      </button>
    </form>
  );
}

