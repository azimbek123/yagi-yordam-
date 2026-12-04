'use client';

import { useEffect, useRef, useState } from 'react';
import type * as LeafletTypes from 'leaflet';
import type { MarkerClusterGroup, MarkerCluster } from 'leaflet.markercluster';
import { UZBEKISTAN_CENTER, UZBEKISTAN_DEFAULT_ZOOM } from '@/lib/constants';
import type { HelpRequest } from '@/types/database';

interface UzbekistanMapProps {
  requests: HelpRequest[];
  selectedId?: string | null;
  userLocation?: [number, number] | null;
  onSelectRequest: (request: HelpRequest) => void;
}

function createPinHtml(color: string, isSelected: boolean, urgency: string): string {
  const scale = isSelected ? 'transform: scale(1.22);' : '';
  const pulse =
    urgency === 'critical'
      ? `<span style="position:absolute;inset:-4px;border-radius:9999px;background:${color};opacity:0.35;animation:ping 1.5s cubic-bezier(0,0,0.2,1) infinite;"></span>`
      : '';

  return `
    <div style="position:relative;width:36px;height:44px;display:flex;align-items:center;justify-content:center;${scale}transition:transform 0.2s;">
      ${pulse}
      <svg width="36" height="44" viewBox="0 0 36 44" fill="none" xmlns="http://www.w3.org/2000/svg" style="filter:drop-shadow(0 4px 8px rgba(0,0,0,0.3));">
        <path d="M18 0C8.05888 0 0 8.05888 0 18C0 30.375 18 44 18 44C18 44 36 30.375 36 18C36 8.05888 27.9411 0 18 0Z" fill="${color}"/>
        <circle cx="18" cy="17" r="8.5" fill="white"/>
        <circle cx="18" cy="17" r="4" fill="${color}"/>
      </svg>
    </div>
  `;
}

export default function UzbekistanMap({
  requests,
  selectedId,
  userLocation,
  onSelectRequest,
}: UzbekistanMapProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const LRef = useRef<typeof LeafletTypes | null>(null); // brauzerda yuklangan Leaflet
  const mapRef = useRef<LeafletTypes.Map | null>(null);
  const clusterRef = useRef<MarkerClusterGroup | null>(null);
  const userMarkerRef = useRef<LeafletTypes.CircleMarker | null>(null);
  const [ready, setReady] = useState(false); // xarita va plagin tayyor bo'lganda true

  // Xaritani bir marta yaratish (faqat brauzerda, dinamik import)
  useEffect(() => {
    let cancelled = false;
    let map: LeafletTypes.Map | null = null;

    (async () => {
      const L = (await import('leaflet')).default;
      // leaflet.markercluster v2 — sof ES modul: global L ga ulanmaydi,
      // MarkerClusterGroup klassini nomli eksport sifatida import qilamiz.
      const { MarkerClusterGroup: ClusterGroup } = await import('leaflet.markercluster');

      if (cancelled || !containerRef.current) return;

      map = L.map(containerRef.current, {
        center: UZBEKISTAN_CENTER,
        zoom: UZBEKISTAN_DEFAULT_ZOOM,
        zoomControl: false,
        minZoom: 5,
        maxZoom: 18,
      });

      L.control.zoom({ position: 'bottomright' }).addTo(map);

      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; OpenStreetMap',
        maxZoom: 19,
      }).addTo(map);

      const cluster = new ClusterGroup({
        showCoverageOnHover: false,
        maxClusterRadius: 48,
        iconCreateFunction: (c: MarkerCluster) => {
          const count = c.getChildCount();
          return L.divIcon({
            html: `<div><span>${count}</span></div>`,
            className: 'marker-cluster-custom',
            iconSize: L.point(42, 42),
          });
        },
      });

      // v2 tiplari Leaflet 2 uchun yozilgan, @types/leaflet 1.9 bilan mos kelmaydi
      map.addLayer(cluster as unknown as LeafletTypes.Layer);
      LRef.current = L;
      mapRef.current = map;
      clusterRef.current = cluster;
      setReady(true);
    })();

    return () => {
      cancelled = true;
      map?.remove();
      mapRef.current = null;
      clusterRef.current = null;
      LRef.current = null;
      setReady(false);
    };
  }, []);

  // Markerlarni yangilash
  useEffect(() => {
    const L = LRef.current;
    const cluster = clusterRef.current;
    if (!ready || !L || !cluster) return;

    cluster.clearLayers();

    requests.forEach((req) => {
      const color = req.category?.color || '#6366f1';
      const icon = L.divIcon({
        html: createPinHtml(color, req.id === selectedId, req.urgency),
        className: 'custom-pin-wrapper',
        iconSize: [36, 44],
        iconAnchor: [18, 44],
      });

      const marker = L.marker([req.lat, req.lng], { icon });
      marker.on('click', () => {
        onSelectRequest(req);
        mapRef.current?.panTo([req.lat, req.lng], { animate: true });
      });
      cluster.addLayer(marker);
    });
  }, [ready, requests, selectedId, onSelectRequest]);

  // Foydalanuvchi joylashuvi
  useEffect(() => {
    const L = LRef.current;
    const map = mapRef.current;
    if (!ready || !L || !map) return;

    userMarkerRef.current?.remove();
    userMarkerRef.current = null;

    if (userLocation) {
      userMarkerRef.current = L.circleMarker(userLocation, {
        radius: 9,
        color: '#ffffff',
        weight: 3,
        fillColor: '#3b82f6',
        fillOpacity: 1,
      }).addTo(map);
      map.setView(userLocation, 12, { animate: true });
    }
  }, [ready, userLocation]);

  return <div ref={containerRef} className="w-full h-full" />;
}