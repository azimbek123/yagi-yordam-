'use client';

import { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import { useLocale, useTranslations } from 'next-intl';
import {
  Search,
  Check,
  X,
  Trash2,
  Eye,
  Edit3,
  CheckSquare,
  Square,
  FileText,
} from 'lucide-react';
import { toast } from 'sonner';
import { formatUZS, getCategoryName } from '@/lib/utils';
import type { HelpRequest, Language } from '@/types/database';

export function RequestsSection() {
  const locale = useLocale() as Language;
  const t = useTranslations('admin');
  const [requests, setRequests] = useState<HelpRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [search, setSearch] = useState('');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [detailReq, setDetailReq] = useState<HelpRequest | null>(null);
  const [rejectReason, setRejectReason] = useState('');
  const [page, setPage] = useState(1);
  const pageSize = 10;

  const loadRequests = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (statusFilter !== 'all') params.set('status', statusFilter);
      if (search.trim()) params.set('search', search.trim());
      const res = await fetch(`/api/admin/requests?${params.toString()}`);
      const data = await res.json();
      setRequests(data.requests || []);
      setSelectedIds([]);
      setPage(1);
    } finally {
      setLoading(false);
    }
  }, [statusFilter, search]);

  useEffect(() => {
    let active = true;
    const params = new URLSearchParams();
    if (statusFilter !== 'all' && statusFilter !== 'completed') params.set('status', statusFilter);
    if (search.trim()) params.set('search', search.trim());
    fetch(`/api/admin/requests?${params.toString()}`)
      .then((res) => res.json())
      .then((data) => {
        if (!active) return;
        setRequests(data.requests || []);
        setSelectedIds([]);
        setPage(1);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [statusFilter, search]);

  const handleAction = async (ids: string[], action: 'approve' | 'reject', reason?: string) => {
    try {
      const res = await fetch('/api/admin/requests', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ids, action, reason }),
      });
      if (!res.ok) throw new Error('Action failed');
      toast.success(action === 'approve' ? 'Approved & published to map!' : 'Rejected');
      setDetailReq(null);
      setRejectReason('');
      loadRequests();
    } catch {
      toast.error('Failed to update');
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this request permanently?')) return;
    const res = await fetch(`/api/requests/${id}`, { method: 'DELETE' });
    if (res.ok) {
      toast.success('Deleted');
      setDetailReq(null);
      loadRequests();
    } else {
      toast.error('Failed');
    }
  };

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const visibleRequests =
    statusFilter === 'completed'
      ? requests.filter((r) => r.amount_collected >= r.amount_needed)
      : requests;
  const paginated = visibleRequests.slice((page - 1) * pageSize, page * pageSize);
  const totalPages = Math.max(1, Math.ceil(visibleRequests.length / pageSize));

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white dark:bg-zinc-900 p-4 rounded-3xl border border-slate-200/80 dark:border-zinc-800">
        <div className="flex flex-wrap items-center gap-2 flex-1">
          <div className="relative flex-1 min-w-[200px] max-w-sm">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search title, region..."
              className="w-full pl-9 pr-3 py-2 rounded-xl bg-slate-100 dark:bg-zinc-800 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          {(['all', 'pending', 'approved', 'completed', 'rejected'] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold cursor-pointer ${
                statusFilter === st
                  ? 'bg-indigo-600 text-white'
                  : 'bg-slate-100 dark:bg-zinc-800 text-slate-600 dark:text-zinc-300'
              }`}
            >
              {t(st)}
            </button>
          ))}
        </div>

        {selectedIds.length > 0 && (
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold text-slate-500">
              {selectedIds.length} selected
            </span>
            <button
              type="button"
              onClick={() => handleAction(selectedIds, 'approve')}
              className="px-3 py-1.5 rounded-xl bg-emerald-600 text-white text-xs font-semibold flex items-center gap-1 cursor-pointer"
            >
              <Check className="w-3.5 h-3.5" /> Approve
            </button>
            <button
              type="button"
              onClick={() => handleAction(selectedIds, 'reject', 'Bulk rejected by admin')}
              className="px-3 py-1.5 rounded-xl bg-rose-600 text-white text-xs font-semibold flex items-center gap-1 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" /> Reject
            </button>
          </div>
        )}
      </div>

      {/* Table */}
      <div className="rounded-3xl bg-white dark:bg-zinc-900 border border-slate-200/80 dark:border-zinc-800 overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 dark:bg-zinc-800/60 text-xs uppercase text-slate-500">
              <tr>
                <th className="p-4 w-10"></th>
                <th className="p-4">Request</th>
                <th className="p-4">Category</th>
                <th className="p-4">Region</th>
                <th className="p-4">Goal</th>
                <th className="p-4">Status</th>
                <th className="p-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-zinc-800">
              {loading ? (
                <tr>
                  <td colSpan={7} className="p-8 text-center text-slate-400">
                    Loading...
                  </td>
                </tr>
              ) : paginated.length === 0 ? (
                <tr>
                  <td colSpan={7} className="p-8 text-center text-slate-400">
                    No requests found
                  </td>
                </tr>
              ) : (
                paginated.map((req) => (
                  <tr key={req.id} className="hover:bg-slate-50/70 dark:hover:bg-zinc-800/30">
                    <td className="p-4">
                      <button
                        type="button"
                        onClick={() => toggleSelect(req.id)}
                        className="text-slate-400 hover:text-indigo-600 cursor-pointer"
                      >
                        {selectedIds.includes(req.id) ? (
                          <CheckSquare className="w-4 h-4 text-indigo-600" />
                        ) : (
                          <Square className="w-4 h-4" />
                        )}
                      </button>
                    </td>
                    <td className="p-4">
                      <div className="font-semibold line-clamp-1 max-w-xs">{req.title}</div>
                      <div className="text-xs text-slate-400">{req.profile?.name || 'User'}</div>
                    </td>
                    <td className="p-4">
                      <span
                        className="px-2.5 py-1 rounded-full text-[11px] font-semibold text-white whitespace-nowrap"
                        style={{ backgroundColor: req.category?.color || '#6366f1' }}
                      >
                        {getCategoryName(req.category, locale)}
                      </span>
                    </td>
                    <td className="p-4 text-xs font-medium">{req.region}</td>
                    <td className="p-4 text-xs font-bold">{formatUZS(req.amount_needed, locale)}</td>
                    <td className="p-4">
                      <span
                        className={`px-2.5 py-1 rounded-full text-[11px] font-semibold capitalize ${
                          req.status === 'approved'
                            ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'
                            : req.status === 'rejected'
                              ? 'bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300'
                              : 'bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300'
                        }`}
                      >
                        {req.status}
                      </span>
                    </td>
                    <td className="p-4">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => setDetailReq(req)}
                          title="Inspect"
                          className="p-1.5 rounded-lg bg-slate-100 dark:bg-zinc-800 hover:bg-indigo-100 dark:hover:bg-indigo-950 cursor-pointer"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        {req.status !== 'approved' && (
                          <button
                            type="button"
                            onClick={() => handleAction([req.id], 'approve')}
                            title="Approve"
                            className="p-1.5 rounded-lg bg-emerald-100 dark:bg-emerald-950 text-emerald-600 cursor-pointer"
                          >
                            <Check className="w-4 h-4" />
                          </button>
                        )}
                        <Link
                          href={`/requests/${req.id}/edit`}
                          title="Edit"
                          className="p-1.5 rounded-lg bg-slate-100 dark:bg-zinc-800"
                        >
                          <Edit3 className="w-4 h-4" />
                        </Link>
                        <button
                          type="button"
                          onClick={() => handleDelete(req.id)}
                          title="Delete"
                          className="p-1.5 rounded-lg bg-rose-100 dark:bg-rose-950 text-rose-600 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="p-4 border-t border-slate-100 dark:border-zinc-800 flex items-center justify-between text-xs text-slate-500">
          <span>
            Page {page} of {totalPages} ({requests.length} total)
          </span>
          <div className="flex gap-2">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => p - 1)}
              className="px-3 py-1 rounded-lg bg-slate-100 dark:bg-zinc-800 disabled:opacity-40 cursor-pointer"
            >
              Prev
            </button>
            <button
              type="button"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => p + 1)}
              className="px-3 py-1 rounded-lg bg-slate-100 dark:bg-zinc-800 disabled:opacity-40 cursor-pointer"
            >
              Next
            </button>
          </div>
        </div>
      </div>

      {/* Detail & Moderation Modal */}
      {detailReq && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm"
          onClick={() => setDetailReq(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-3xl bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 p-6 space-y-4 shadow-2xl"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="text-xl font-bold">{detailReq.title}</h2>
                <p className="text-xs text-slate-500">
                  {detailReq.region} • {detailReq.address} • {detailReq.phone} • Card:{' '}
                  {detailReq.bank_card}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDetailReq(null)}
                className="p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-zinc-800 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-sm text-slate-700 dark:text-zinc-300 whitespace-pre-line">
              {detailReq.description}
            </p>

            {/* Photos & Proofs */}
            {detailReq.images && detailReq.images.length > 0 && (
              <div className="space-y-2">
                <div className="text-xs font-bold uppercase text-slate-400">Media & Proofs</div>
                <div className="flex flex-wrap gap-2">
                  {detailReq.images.map((img) =>
                    img.type === 'photo' ? (
                      <a key={img.id} href={img.url} target="_blank" rel="noreferrer">
                        <img
                          src={img.url}
                          alt=""
                          className="w-24 h-24 rounded-xl object-cover border border-slate-200 dark:border-zinc-700"
                        />
                      </a>
                    ) : (
                      <a
                        key={img.id}
                        href={img.url}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 dark:bg-zinc-800 text-xs font-semibold"
                      >
                        <FileText className="w-4 h-4 text-indigo-500" />
                        Proof Document
                      </a>
                    )
                  )}
                </div>
              </div>
            )}

            <div className="pt-3 border-t border-slate-200 dark:border-zinc-800 space-y-3">
              <input
                type="text"
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
                placeholder="Rejection reason (required if rejecting)..."
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-100 dark:bg-zinc-800 text-sm"
              />
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => handleAction([detailReq.id], 'approve')}
                  className="flex-1 py-2.5 rounded-xl bg-emerald-600 text-white font-bold text-sm hover:bg-emerald-700 cursor-pointer"
                >
                  ✅ Approve & Show on Map
                </button>
                <button
                  type="button"
                  onClick={() =>
                    handleAction(
                      [detailReq.id],
                      'reject',
                      rejectReason || 'Maʼlumotlar talabga javob bermaydi'
                    )
                  }
                  className="flex-1 py-2.5 rounded-xl bg-rose-600 text-white font-bold text-sm hover:bg-rose-700 cursor-pointer"
                >
                  ❌ Reject
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

