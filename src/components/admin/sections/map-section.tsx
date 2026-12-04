'use client';

import { useEffect, useState } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { PlusCircle, MapPin, Trash2, Navigation } from 'lucide-react';
import { toast } from 'sonner';
import type { HelpRequest } from '@/types/database';

const UzbekistanMap = dynamic(() => import('@/components/public/uzbekistan-map'), {
  ssr: false,
  loading: () => <div className="w-full h-[480px] rounded-3xl bg-slate-200 dark:bg-zinc-800 animate-pulse" />,
});

export function MapSection() {
  const [requests, setRequests] = useState<HelpRequest[]>([]);
  const [selected, setSelected] = useState<HelpRequest | null>(null);
  const [lat, setLat] = useState('');
  const [lng, setLng] = useState('');

  const loadAll = async () => {
    const res = await fetch('/api/admin/requests');
    const data = await res.json();
    setRequests(data.requests || []);
  };

  useEffect(() => {
    let active = true;
    fetch('/api/admin/requests')
      .then((res) => res.json())
      .then((data) => {
        if (active) setRequests(data.requests || []);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const handleSelect = (req: HelpRequest) => {
    setSelected(req);
    setLat(String(req.lat));
    setLng(String(req.lng));
  };

  const handleMoveMarker = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected) return;
    const res = await fetch('/api/admin/requests', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        id: selected.id,
        action: 'update',
        lat: parseFloat(lat),
        lng: parseFloat(lng),
      }),
    });
    if (res.ok) {
      toast.success('Marker coordinates updated!');
      loadAll();
    } else {
      toast.error('Failed to move marker');
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this marker?')) return;
    const res = await fetch(`/api/requests/${id}`, { method: 'DELETE' });
    if (res.ok) {
      toast.success('Deleted');
      setSelected(null);
      loadAll();
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between bg-white dark:bg-zinc-900 p-4 rounded-3xl border border-slate-200/80 dark:border-zinc-800">
        <div>
          <h2 className="font-bold text-base">Interactive Map Management</h2>
          <p className="text-xs text-slate-500">
            Click any pin to move coordinates, edit details, or delete.
          </p>
        </div>
        <Link
          href="/requests/new"
          className="px-4 py-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 text-white text-xs font-bold flex items-center gap-1.5 shadow"
        >
          <PlusCircle className="w-4 h-4" />
          Add New Marker
        </Link>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 h-[500px] rounded-3xl overflow-hidden border border-slate-200 dark:border-zinc-800 shadow-sm">
          <UzbekistanMap
            requests={requests}
            selectedId={selected?.id}
            onSelectRequest={handleSelect}
          />
        </div>

        <div className="rounded-3xl bg-white dark:bg-zinc-900 border border-slate-200/80 dark:border-zinc-800 p-5 space-y-4">
          {selected ? (
            <>
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="text-[11px] font-bold uppercase text-indigo-500">
                    {selected.status}
                  </span>
                  <h3 className="font-bold text-base">{selected.title}</h3>
                  <p className="text-xs text-slate-500">{selected.region}</p>
                </div>
                <button
                  type="button"
                  onClick={() => handleDelete(selected.id)}
                  className="p-2 rounded-xl bg-rose-50 dark:bg-rose-950 text-rose-600 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleMoveMarker} className="space-y-3 pt-2 border-t border-slate-100 dark:border-zinc-800">
                <div className="text-xs font-semibold flex items-center gap-1.5 text-slate-500">
                  <Navigation className="w-3.5 h-3.5 text-indigo-500" />
                  Move Marker Coordinates
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-[11px] text-slate-400">Latitude</label>
                    <input
                      type="number"
                      step="any"
                      value={lat}
                      onChange={(e) => setLat(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-slate-100 dark:bg-zinc-800 text-xs font-mono"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] text-slate-400">Longitude</label>
                    <input
                      type="number"
                      step="any"
                      value={lng}
                      onChange={(e) => setLng(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-slate-100 dark:bg-zinc-800 text-xs font-mono"
                    />
                  </div>
                </div>
                <button
                  type="submit"
                  className="w-full py-2.5 rounded-xl bg-indigo-600 text-white text-xs font-bold cursor-pointer"
                >
                  Update Position
                </button>
              </form>

              <Link
                href={`/requests/${selected.id}/edit`}
                className="block text-center w-full py-2.5 rounded-xl bg-slate-100 dark:bg-zinc-800 text-xs font-semibold"
              >
                Edit Full Details →
              </Link>
            </>
          ) : (
            <div className="h-full flex flex-col items-center justify-center text-center text-slate-400 py-12">
              <MapPin className="w-10 h-10 mb-2 opacity-40" />
              <p className="text-sm font-medium">Select a marker on the map to manage it</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

