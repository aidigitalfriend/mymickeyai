'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  Map as MapIcon,
  MapPin,
  Navigation,
  Crosshair,
  ExternalLink,
  X,
  Activity,
  Zap,
  ChevronDown,
  Search,
  List,
  Compass,
  Loader2,
  Globe,
} from 'lucide-react';

// ─── Types (self-contained — no imports from other panels) ───────
export interface MapLocation {
  lat: number;
  lng: number;
  name?: string;
  address?: string;
  placeId?: string;
  type?: string;         // restaurant, hotel, park, etc.
  category?: string;
}

export interface MapRoute {
  distance: string;      // "15.45 km"
  duration: string;      // "23.5 min"
  steps?: { instruction: string; name: string; distance: number; duration: number }[];
  origin: MapLocation;
  destination: MapLocation;
  waypoints?: MapLocation[];
  mode?: 'driving' | 'walking' | 'cycling' | 'transit';
}

export interface MapTab {
  id: string;
  type: 'location' | 'route' | 'search' | 'places';
  title: string;
  locations: MapLocation[];       // pins on the map
  route?: MapRoute;               // for route visualization
  rawData?: string;               // full tool result text
  toolName: string;               // which geo tool produced this
  timestamp: Date;
}

interface MapPanelProps {
  isOpen: boolean;
  tabs: MapTab[];
  activeTabId: string | null;
  onClose: () => void;
  onSelectTab: (id: string) => void;
  onCloseTab: (id: string) => void;
}

interface VisitorDiagnostic {
  ip?: string;
  city?: string;
  region?: string;
  regionCode?: string;
  countryCode?: string | null;
  timezone?: string;
  isp?: string;
}

// ─── Helpers ─────────────────────────────────────────────────────
const TIMEZONE_FALLBACK_COORDS: Record<string, { lat: number; lng: number; label: string }> = {
  'America/Los_Angeles': { lat: 47.6062, lng: -122.3321, label: 'Seattle, WA (Estimated)' },
  'America/New_York': { lat: 40.7128, lng: -74.006, label: 'New York, NY (Estimated)' },
  'America/Chicago': { lat: 41.8781, lng: -87.6298, label: 'Chicago, IL (Estimated)' },
  'America/Denver': { lat: 39.7392, lng: -104.9903, label: 'Denver, CO (Estimated)' },
  'Europe/London': { lat: 51.5072, lng: -0.1276, label: 'London, UK (Estimated)' },
  'Europe/Paris': { lat: 48.8566, lng: 2.3522, label: 'Paris, FR (Estimated)' },
  'Europe/Berlin': { lat: 52.52, lng: 13.405, label: 'Berlin, DE (Estimated)' },
  'Asia/Bangkok': { lat: 13.7563, lng: 100.5018, label: 'Bangkok, TH (Estimated)' },
  'Asia/Tokyo': { lat: 35.6762, lng: 139.6503, label: 'Tokyo, JP (Estimated)' },
  'Asia/Singapore': { lat: 1.3521, lng: 103.8198, label: 'Singapore (Estimated)' },
  'Australia/Sydney': { lat: -33.8688, lng: 151.2093, label: 'Sydney, AU (Estimated)' },
};

function getFallbackLocation(tz?: string): MapLocation {
  const resolvedTz =
    tz ||
    (typeof Intl !== 'undefined' ? Intl.DateTimeFormat().resolvedOptions().timeZone : '') ||
    'UTC';
  const match = TIMEZONE_FALLBACK_COORDS[resolvedTz];
  if (match) {
    return {
      lat: match.lat,
      lng: match.lng,
      name: match.label,
      address: `Timezone node · ${resolvedTz}`,
      type: 'visitor',
    };
  }
  return {
    lat: 37.7749,
    lng: -122.4194,
    name: 'Default Reference Node',
    address: `Local fallback · ${resolvedTz}`,
    type: 'visitor',
  };
}

function buildMapEmbedUrl(locations: MapLocation[], route?: MapRoute): string {
  // OpenStreetMap embed — zero API key required
  if (route && route.origin && route.destination) {
    const midLat = (route.origin.lat + route.destination.lat) / 2;
    const midLng = (route.origin.lng + route.destination.lng) / 2;
    const dlat = Math.abs(route.origin.lat - route.destination.lat);
    const dlng = Math.abs(route.origin.lng - route.destination.lng);
    const maxDelta = Math.max(dlat, dlng, 0.02);
    return `https://www.openstreetmap.org/export/embed.html?bbox=${midLng - maxDelta * 1.4},${midLat - maxDelta * 1.4},${midLng + maxDelta * 1.4},${midLat + maxDelta * 1.4}&layer=mapnik&marker=${route.origin.lat},${route.origin.lng}`;
  }

  if (locations.length === 1) {
    const loc = locations[0];
    const pad = loc.type === 'gps' ? 0.015 : 0.08;
    return `https://www.openstreetmap.org/export/embed.html?bbox=${loc.lng - pad},${loc.lat - pad},${loc.lng + pad},${loc.lat + pad}&layer=mapnik&marker=${loc.lat},${loc.lng}`;
  }

  if (locations.length > 1) {
    const lats = locations.map(l => l.lat);
    const lngs = locations.map(l => l.lng);
    const minLat = Math.min(...lats);
    const maxLat = Math.max(...lats);
    const minLng = Math.min(...lngs);
    const maxLng = Math.max(...lngs);
    const padLat = Math.max((maxLat - minLat) * 0.25, 0.01);
    const padLng = Math.max((maxLng - minLng) * 0.25, 0.01);
    return `https://www.openstreetmap.org/export/embed.html?bbox=${minLng - padLng},${minLat - padLat},${maxLng + padLng},${maxLat + padLat}&layer=mapnik&marker=${locations[0].lat},${locations[0].lng}`;
  }

  // Fallback — global view
  return `https://www.openstreetmap.org/export/embed.html?bbox=-160,-60,160,72&layer=mapnik`;
}

function getCategoryLabel(type?: string): string {
  const labels: Record<string, string> = {
    gps: 'GPS LOCK',
    visitor: 'EDGE NODE',
    restaurant: 'DINING',
    hotel: 'LODGING',
    hospital: 'MEDICAL',
    park: 'PARK',
    airport: 'AIRPORT',
    shopping: 'RETAIL',
    library: 'LIBRARY',
  };
  return labels[type || ''] || (type ? type.toUpperCase() : 'COORDINATE');
}

function formatCoord(n: number): string {
  return n.toFixed(5);
}

// ─── Component ───────────────────────────────────────────────────
export default function MapPanel({
  isOpen,
  tabs,
  activeTabId,
  onClose,
  onSelectTab,
  onCloseTab,
}: MapPanelProps) {
  const [panelWidth, setPanelWidth] = useState(420);
  const [activeView, setActiveView] = useState<'map' | 'details' | 'directions'>('map');
  const [localLocation, setLocalLocation] = useState<MapLocation | null>(null);
  const [visitorDiag, setVisitorDiag] = useState<VisitorDiagnostic | null>(null);
  const [geoStatus, setGeoStatus] = useState<'idle' | 'locating' | 'gps' | 'edge' | 'fallback'>('idle');
  const [geoNote, setGeoNote] = useState<string>('');
  const isResizing = useRef(false);
  const diagLoadedRef = useRef(false);

  const activeTab = tabs.find(t => t.id === activeTabId) || tabs[0];

  // Resize drag
  useEffect(() => {
    const onMove = (e: MouseEvent) => {
      if (!isResizing.current) return;
      const w = window.innerWidth - e.clientX;
      setPanelWidth(Math.max(320, Math.min(w, window.innerWidth * 0.58)));
    };
    const onUp = () => {
      isResizing.current = false;
      document.body.style.cursor = '';
      document.body.style.userSelect = '';
    };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
    return () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
  }, []);

  // Reset view when tab changes
  useEffect(() => {
    if (activeTab?.route) setActiveView('directions');
    else setActiveView('map');
  }, [activeTabId, activeTab?.route]);

  // Zero-key visitor diagnostics lookup when panel opens with no explicit tab locations
  useEffect(() => {
    if (!isOpen || diagLoadedRef.current) return;
    diagLoadedRef.current = true;

    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 1800);

    fetch('/api/visitor-intelligence', {
      method: 'GET',
      cache: 'no-store',
      credentials: 'omit',
      headers: { Accept: 'application/json' },
      signal: controller.signal,
    })
      .then(async (res) => (res.ok ? ((await res.json()) as VisitorDiagnostic) : null))
      .catch(() => null)
      .then((diag) => {
        window.clearTimeout(timeoutId);
        if (diag) {
          setVisitorDiag(diag);
          const fallback = getFallbackLocation(diag.timezone);
          const locationLabel = [diag.city, diag.regionCode || diag.region, diag.countryCode]
            .filter(Boolean)
            .join(', ');
          setLocalLocation((prev) =>
            prev?.type === 'gps'
              ? prev
              : {
                  ...fallback,
                  name: locationLabel || fallback.name,
                  address: diag.isp
                    ? `${diag.isp}${diag.timezone ? ` · ${diag.timezone}` : ''}`
                    : fallback.address,
                }
          );
          setGeoStatus((prev) => (prev === 'gps' ? prev : locationLabel ? 'edge' : 'fallback'));
          setGeoNote((prev) =>
            prev === 'GPS coordinates locked via browser'
              ? prev
              : locationLabel
                ? `Edge estimate · ${locationLabel}`
                : 'Timezone fallback active (no API key required)'
          );
        } else {
          const fallback = getFallbackLocation();
          setLocalLocation((prev) => prev || fallback);
          setGeoStatus((prev) => (prev === 'gps' ? prev : 'fallback'));
          setGeoNote('Estimated node active · click Locate for GPS');
        }
      });

    return () => {
      window.clearTimeout(timeoutId);
      controller.abort();
    };
  }, [isOpen]);

  // On-demand browser Geolocation API (zero API key required)
  const handleLocateMe = useCallback(() => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      const fallback = getFallbackLocation(visitorDiag?.timezone);
      setLocalLocation(fallback);
      setGeoStatus('fallback');
      setGeoNote('Browser geolocation unavailable · using fallback node');
      return;
    }

    setGeoStatus('locating');
    setGeoNote('Requesting browser GPS lock...');

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { latitude, longitude, accuracy } = pos.coords;
        setLocalLocation({
          lat: latitude,
          lng: longitude,
          name: 'Current Device Position',
          address: `Browser GPS lock · ±${Math.round(accuracy)}m accuracy`,
          type: 'gps',
        });
        setGeoStatus('gps');
        setGeoNote('GPS coordinates locked via browser');
        setActiveView('map');
      },
      (err) => {
        const fallback = localLocation || getFallbackLocation(visitorDiag?.timezone);
        setLocalLocation(fallback);
        setGeoStatus(visitorDiag?.city ? 'edge' : 'fallback');
        setGeoNote(
          err.code === err.PERMISSION_DENIED
            ? 'GPS permission denied · showing safe fallback'
            : 'GPS signal unavailable · showing safe fallback'
        );
      },
      { enableHighAccuracy: false, timeout: 6000, maximumAge: 60000 }
    );
  }, [localLocation, visitorDiag]);

  const effectiveLocations: MapLocation[] =
    activeTab && activeTab.locations.length > 0
      ? activeTab.locations
      : localLocation
        ? [localLocation]
        : [];

  const mapUrl = buildMapEmbedUrl(effectiveLocations, activeTab?.route);

  const tabTypeIcon = (type: string) => {
    switch (type) {
      case 'route':
        return <Navigation size={11} className="text-violet-300" />;
      case 'search':
        return <Search size={11} className="text-[#00f0ff]" />;
      case 'places':
        return <MapPin size={11} className="text-[#00ff88]" />;
      default:
        return <Globe size={11} className="text-[#00f0ff]" />;
    }
  };

  const statusPill =
    geoStatus === 'gps'
      ? { label: 'GPS', className: 'bg-[#03120c] border-[#00ff88]/45 text-[#00ff88]', dot: 'bg-[#00ff88] shadow-[0_0_6px_#00ff88]' }
      : geoStatus === 'locating'
        ? { label: 'SYNC', className: 'bg-[#120c02] border-[#ffaa00]/45 text-[#ffaa00]', dot: 'bg-[#ffaa00] shadow-[0_0_6px_#ffaa00]' }
        : geoStatus === 'edge'
          ? { label: 'EDGE', className: 'bg-[#031018] border-[#00f0ff]/45 text-[#00f0ff]', dot: 'bg-[#00f0ff] shadow-[0_0_6px_#00f0ff]' }
          : { label: 'LIVE', className: 'bg-[#031018] border-[#00f0ff]/40 text-[#00f0ff]', dot: 'bg-[#00f0ff] shadow-[0_0_6px_#00f0ff]' };

  return (
    <aside
      aria-label="Map panel"
      aria-hidden={!isOpen}
      className={`workspace-panel workspace-panel--right absolute top-0 right-0 h-full bg-[#020408] backdrop-blur-xl border-l border-slate-800/85 transition-transform duration-500 ease-out z-[55] flex flex-col font-mono text-[#e2e8f0] overflow-hidden shadow-[-20px_0_70px_rgba(0,0,0,0.92)] ${
        isOpen ? 'translate-x-0' : 'translate-x-full pointer-events-none'
      }`}
      style={{ width: panelWidth, minWidth: 320, maxWidth: 'min(92vw, 58vw)' }}
    >
      {/* Inline Keyframes matching SettingsPanel & HelpPanel */}
      <style>{`
        @keyframes mapPanelScanline {
          0% { transform: translateY(-100%); }
          100% { transform: translateY(100vh); }
        }
        @keyframes mapPanelEq {
          0%, 100% { transform: scaleY(0.3); opacity: 0.55; }
          50% { transform: scaleY(1); opacity: 1; }
        }
        @keyframes mapLightSweep {
          0% { transform: translateX(-120%); opacity: 0; }
          18% { opacity: 0.78; }
          82% { opacity: 0.78; }
          100% { transform: translateX(360%); opacity: 0; }
        }
        @media (prefers-reduced-motion: reduce) {
          .mp-motion { animation: none !important; transition: none !important; }
        }
      `}</style>

      {/* Resize handle */}
      <div
        className="absolute left-0 top-0 bottom-0 w-1.5 cursor-col-resize z-30 hover:bg-[#00f0ff]/35 active:bg-[#00f0ff]/60 transition-colors"
        onMouseDown={() => {
          isResizing.current = true;
          document.body.style.cursor = 'col-resize';
          document.body.style.userSelect = 'none';
        }}
        title="Drag to resize"
      />

      {/* Deep Grid & Subtle Scanline Overlay */}
      <div
        className="absolute inset-0 pointer-events-none opacity-20"
        style={{
          backgroundImage:
            'linear-gradient(rgba(0,240,255,0.035) 1px, transparent 1px), linear-gradient(90deg, rgba(0,240,255,0.035) 1px, transparent 1px)',
          backgroundSize: '36px 36px',
        }}
        aria-hidden="true"
      />
      <div
        className="absolute inset-0 pointer-events-none opacity-[0.03]"
        style={{
          backgroundImage:
            'repeating-linear-gradient(0deg, #00f0ff 0px, #00f0ff 1px, transparent 1px, transparent 4px)',
        }}
        aria-hidden="true"
      />
      <div
        className="mp-motion absolute left-0 right-0 h-16 pointer-events-none opacity-[0.035] bg-gradient-to-b from-transparent via-[#00f0ff] to-transparent"
        style={{ animation: 'mapPanelScanline 9s linear infinite' }}
        aria-hidden="true"
      />

      {/* TOP HEADER BAR */}
      <div className="relative z-10 flex items-center justify-between px-4 py-3.5 border-b border-slate-800/85 bg-[#03060b]/95 backdrop-blur-md overflow-hidden shrink-0">
        <div
          className="pointer-events-none absolute inset-x-0 bottom-0 h-[1px] overflow-hidden"
          aria-hidden="true"
        >
          <span
            className="mp-motion block h-full w-1/3 bg-gradient-to-r from-transparent via-[#00f0ff]/75 to-transparent"
            style={{ animation: 'mapLightSweep 4.8s ease-in-out infinite' }}
          />
        </div>
        <div className="flex items-center gap-3 min-w-0">
          <div className="relative p-2 rounded-lg bg-[#031018] border border-[#00f0ff]/45 shadow-[0_0_12px_rgba(0,240,255,0.18)] flex-shrink-0">
            <MapIcon size={16} className="text-[#00f0ff]" />
            <span className="absolute -top-0.5 -left-0.5 w-1.5 h-1.5 border-t border-l border-[#00f0ff]" />
            <span className="absolute -bottom-0.5 -right-0.5 w-1.5 h-1.5 border-b border-r border-[#00ff88]" />
          </div>
          <div className="min-w-0">
            <h2 className="text-[#00f0ff] font-bold uppercase tracking-[0.2em] text-xs sm:text-sm truncate">
              GEO_TELEMETRY
            </h2>
            <p className="text-[8px] text-[#64748b] uppercase tracking-[0.22em] mt-0.5 truncate">
              OSM: <span className="text-[#00ff88]">KEYLESS</span> // {geoNote ? 'SYNCED' : 'READY'}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <span className={`inline-flex items-center gap-1.5 text-[9px] px-2 py-0.5 rounded-full border font-bold tracking-widest ${statusPill.className}`}>
            <span className={`mp-motion w-1.5 h-1.5 rounded-full animate-pulse ${statusPill.dot}`} aria-hidden="true" />
            {statusPill.label}
          </span>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg bg-[#04080f] border border-slate-800/90 text-slate-400 hover:text-[#e2e8f0] hover:border-[#00f0ff]/45 hover:bg-[#031018] transition-all"
            aria-label="Close map panel"
            title="Close map panel"
          >
            <X size={14} />
          </button>
        </div>
      </div>

      {/* Tab bar (when multiple map tabs exist) */}
      {tabs.length > 1 && (
        <div className="relative z-10 flex items-center gap-1.5 px-3 py-2 border-b border-slate-800/80 bg-[#03060b]/70 overflow-x-auto scrollbar-hide shrink-0">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => onSelectTab(tab.id)}
              className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[10px] font-medium whitespace-nowrap transition-all border ${
                tab.id === activeTabId
                  ? 'bg-[#031018] text-[#00f0ff] border-[#00f0ff]/45 shadow-[0_0_8px_rgba(0,240,255,0.14)]'
                  : 'bg-[#04080f] text-[#64748b] hover:text-[#e2e8f0] border-slate-800/85 hover:border-slate-700'
              }`}
            >
              {tabTypeIcon(tab.type)}
              <span className="max-w-[110px] truncate">{tab.title}</span>
              <span
                onClick={(e) => {
                  e.stopPropagation();
                  onCloseTab(tab.id);
                }}
                className="ml-1 opacity-60 hover:opacity-100 cursor-pointer"
              >
                ×
              </span>
            </button>
          ))}
        </div>
      )}

      {/* View toggle + Locate Me button */}
      <div className="relative z-10 flex items-center justify-between gap-2 px-3 py-2 border-b border-slate-800/80 bg-[#020408]/95 shrink-0">
        <div className="flex items-center gap-1">
          {(['map', 'details', ...(activeTab?.route ? ['directions' as const] : [])] as const).map((v) => (
            <button
              key={v}
              onClick={() => setActiveView(v)}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[9.5px] font-bold uppercase tracking-[0.14em] transition-all border ${
                activeView === v
                  ? 'bg-[#0c0614] text-violet-300 border-violet-400/50 shadow-[0_0_10px_rgba(168,85,247,0.16)]'
                  : 'bg-[#04080f] text-[#64748b] hover:text-[#e2e8f0] border-slate-800/85 hover:border-slate-700'
              }`}
            >
              {v === 'map' ? (
                <>
                  <MapIcon size={11} /> Map
                </>
              ) : v === 'details' ? (
                <>
                  <List size={11} /> Details
                </>
              ) : (
                <>
                  <Compass size={11} /> Route
                </>
              )}
            </button>
          ))}
        </div>
        <button
          onClick={handleLocateMe}
          disabled={geoStatus === 'locating'}
          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[9.5px] font-bold uppercase tracking-[0.14em] bg-[#03120c] border border-[#00ff88]/40 text-[#00ff88] hover:border-[#00ff88]/70 hover:shadow-[0_0_10px_rgba(0,255,136,0.2)] transition-all disabled:opacity-60"
          title="Use browser geolocation (no API key required)"
        >
          {geoStatus === 'locating' ? (
            <Loader2 size={11} className="animate-spin" />
          ) : (
            <Crosshair size={11} />
          )}
          Locate
        </button>
      </div>

      {/* Content area */}
      <div className="relative z-10 flex-1 overflow-hidden flex flex-col">
        {activeView === 'map' && (
          <div className="flex-1 flex flex-col min-h-0">
            {/* Dark-themed OpenStreetMap iframe (no API key required) */}
            <div className="flex-1 relative min-h-[220px] bg-[#04080f]">
              {isOpen && (
                <iframe
                  src={mapUrl}
                  className="absolute inset-0 w-full h-full border-0"
                  style={{
                    filter: 'invert(0.92) hue-rotate(180deg) brightness(0.9) contrast(1.06) saturate(0.8)',
                  }}
                  loading="lazy"
                  referrerPolicy="no-referrer"
                  title="Map view"
                  sandbox="allow-scripts allow-same-origin"
                />
              )}
              {/* Subtle corner HUD ticks over map frame */}
              <span className="pointer-events-none absolute top-2 left-2 w-3 h-3 border-t border-l border-[#00f0ff]/65 z-10" aria-hidden="true" />
              <span className="pointer-events-none absolute top-2 right-2 w-3 h-3 border-t border-r border-[#00ff88]/65 z-10" aria-hidden="true" />
              <span className="pointer-events-none absolute bottom-2 left-2 w-3 h-3 border-b border-l border-violet-400/55 z-10" aria-hidden="true" />
              <span className="pointer-events-none absolute bottom-2 right-2 w-3 h-3 border-b border-r border-[#00f0ff]/65 z-10" aria-hidden="true" />
            </div>

            {/* Active Location Summary Card */}
            <div className="p-3 border-t border-slate-800/85 bg-[#03060b]/95 shrink-0">
              {effectiveLocations.length === 1 ? (
                <div className="relative rounded-lg bg-[#04080f] border border-slate-800/90 p-3 flex items-start justify-between gap-2.5">
                  <span className="pointer-events-none absolute top-0 left-0 w-2 h-2 border-t border-l border-[#00f0ff]/60" aria-hidden="true" />
                  <span className="pointer-events-none absolute bottom-0 right-0 w-2 h-2 border-b border-r border-[#00ff88]/60" aria-hidden="true" />
                  <div className="flex items-start gap-2.5 min-w-0">
                    <div className="p-1.5 rounded-md bg-[#031018] border border-[#00f0ff]/35 text-[#00f0ff] shrink-0 mt-0.5">
                      <MapPin size={14} />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-[#e2e8f0] truncate">
                          {effectiveLocations[0].name || 'Active Location'}
                        </span>
                        <span className="text-[8px] px-1.5 py-0.5 rounded bg-[#03120c] border border-[#00ff88]/30 text-[#00ff88] uppercase tracking-wider shrink-0">
                          {getCategoryLabel(effectiveLocations[0].type)}
                        </span>
                      </div>
                      {effectiveLocations[0].address && (
                        <div className="text-[10px] text-[#64748b] truncate mt-0.5">
                          {effectiveLocations[0].address}
                        </div>
                      )}
                      <div className="text-[10px] text-[#00f0ff]/80 mt-1 tabular-nums">
                        {formatCoord(effectiveLocations[0].lat)}, {formatCoord(effectiveLocations[0].lng)}
                      </div>
                    </div>
                  </div>
                  <a
                    href={`https://www.openstreetmap.org/?mlat=${effectiveLocations[0].lat}&mlon=${effectiveLocations[0].lng}#map=14/${effectiveLocations[0].lat}/${effectiveLocations[0].lng}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="shrink-0 p-1.5 rounded-md bg-[#020408] border border-slate-800/90 text-[#64748b] hover:text-[#00f0ff] hover:border-[#00f0ff]/45 transition-colors"
                    title="Open in OpenStreetMap"
                  >
                    <ExternalLink size={13} />
                  </a>
                </div>
              ) : effectiveLocations.length > 1 ? (
                <div className="rounded-lg bg-[#04080f] border border-slate-800/90 px-3 py-2 flex items-center justify-between text-[10px] text-[#94a3b8]">
                  <span className="flex items-center gap-2">
                    <MapPin size={12} className="text-[#00ff88]" />
                    {effectiveLocations.length} pinned coordinates displayed
                  </span>
                  <button
                    onClick={() => setActiveView('details')}
                    className="text-[#00f0ff] hover:underline uppercase tracking-wider text-[9px] font-bold"
                  >
                    Inspect
                  </button>
                </div>
              ) : (
                <div className="rounded-lg bg-[#04080f] border border-slate-800/90 px-3 py-2.5 text-[10px] text-[#64748b] flex items-center justify-between">
                  <span>Global view · click Locate for coordinates</span>
                  <span className="text-[#00f0ff]/80 text-[9px]">NO KEY</span>
                </div>
              )}
              {geoNote && (
                <div className="mt-2 px-1 text-[9px] text-[#64748b] tracking-wide truncate">
                  {geoNote}
                </div>
              )}
            </div>
          </div>
        )}

        {activeView === 'details' && (
          <div className="flex-1 overflow-y-auto custom-scrollbar p-3.5 space-y-2.5">
            {effectiveLocations.length === 0 ? (
              <div className="rounded-lg bg-[#04080f] border border-slate-800/90 p-4 text-center space-y-2">
                <Globe size={20} className="mx-auto text-[#00f0ff]/60" />
                <div className="text-xs text-[#e2e8f0] font-semibold">No Pins Active</div>
                <p className="text-[10px] text-[#64748b]">
                  Click Locate to read your browser position or ask the assistant for a place or route.
                </p>
              </div>
            ) : (
              effectiveLocations.map((loc, i) => (
                <div
                  key={`${loc.lat}-${loc.lng}-${i}`}
                  className="relative p-3 rounded-lg bg-[#04080f] border border-slate-800/90 hover:border-[#00f0ff]/40 transition-colors"
                >
                  <span className="pointer-events-none absolute top-0 left-0 w-2 h-2 border-t border-l border-[#00f0ff]/50" aria-hidden="true" />
                  <div className="flex items-start gap-2.5">
                    <div className="p-1.5 rounded-md bg-[#031018] border border-[#00f0ff]/35 text-[#00f0ff] shrink-0 mt-0.5">
                      <MapPin size={14} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-bold text-[#e2e8f0]">{loc.name || `Location ${i + 1}`}</div>
                      {loc.address && (
                        <div className="text-[10px] text-[#64748b] mt-0.5">{loc.address}</div>
                      )}
                      <span className="inline-block mt-1.5 px-1.5 py-0.5 rounded text-[8.5px] font-bold uppercase tracking-wider bg-[#031018] text-[#00f0ff] border border-[#00f0ff]/30">
                        {getCategoryLabel(loc.type)}
                      </span>
                      <div className="text-[10px] text-[#64748b] mt-1 tabular-nums">
                        {formatCoord(loc.lat)}, {formatCoord(loc.lng)}
                      </div>
                    </div>
                    <a
                      href={`https://www.openstreetmap.org/?mlat=${loc.lat}&mlon=${loc.lng}#map=16/${loc.lat}/${loc.lng}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="shrink-0 p-1.5 rounded-md bg-[#020408] border border-slate-800/90 text-[#64748b] hover:text-[#00f0ff] hover:border-[#00f0ff]/45 transition-colors"
                      title="Open in OpenStreetMap"
                    >
                      <ExternalLink size={13} />
                    </a>
                  </div>
                </div>
              ))
            )}

            {visitorDiag && (
              <div className="p-3 rounded-lg bg-[#04080f] border border-slate-800/90 space-y-1.5">
                <div className="text-[9px] uppercase tracking-[0.2em] text-[#00ff88] font-bold">
                  Visitor Diagnostics
                </div>
                <div className="grid grid-cols-2 gap-x-2 gap-y-1 text-[10px]">
                  <span className="text-[#64748b]">Timezone</span>
                  <span className="text-[#e2e8f0] text-right truncate">{visitorDiag.timezone || 'Local'}</span>
                  {visitorDiag.city && (
                    <>
                      <span className="text-[#64748b]">Region</span>
                      <span className="text-[#e2e8f0] text-right truncate">
                        {[visitorDiag.city, visitorDiag.countryCode].filter(Boolean).join(', ')}
                      </span>
                    </>
                  )}
                  {visitorDiag.isp && (
                    <>
                      <span className="text-[#64748b]">Network</span>
                      <span className="text-[#e2e8f0] text-right truncate">{visitorDiag.isp}</span>
                    </>
                  )}
                </div>
              </div>
            )}

            {activeTab?.rawData && <RawDataAccordion data={activeTab.rawData} />}
          </div>
        )}

        {activeView === 'directions' && activeTab?.route && (
          <div className="flex-1 overflow-y-auto custom-scrollbar p-3.5 space-y-3">
            {/* Route summary */}
            <div className="relative p-3 rounded-lg bg-[#04080f] border border-violet-400/35">
              <span className="pointer-events-none absolute top-0 left-0 w-2 h-2 border-t border-l border-violet-400/70" aria-hidden="true" />
              <span className="pointer-events-none absolute bottom-0 right-0 w-2 h-2 border-b border-r border-[#00f0ff]/70" aria-hidden="true" />
              <div className="flex items-center justify-between mb-2">
                <span className="text-[10px] font-bold text-[#e2e8f0] uppercase tracking-[0.18em]">Route</span>
                {activeTab.route.mode && (
                  <span className="px-2 py-0.5 rounded text-[8.5px] font-bold uppercase bg-[#031018] text-[#00f0ff] border border-[#00f0ff]/35">
                    {activeTab.route.mode}
                  </span>
                )}
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <div className="text-[9px] text-[#64748b] uppercase tracking-wider mb-0.5">Distance</div>
                  <div className="text-base font-bold text-[#00f0ff]">{activeTab.route.distance}</div>
                </div>
                <div>
                  <div className="text-[9px] text-[#64748b] uppercase tracking-wider mb-0.5">Duration</div>
                  <div className="text-base font-bold text-violet-300">{activeTab.route.duration}</div>
                </div>
              </div>
            </div>

            {/* Origin & Destination */}
            <div className="space-y-1">
              <div className="flex items-center gap-2.5 p-2.5 rounded-lg bg-[#03120c] border border-[#00ff88]/30">
                <span className="w-5 h-5 rounded-full bg-[#020408] border border-[#00ff88]/60 flex items-center justify-center text-[10px] font-bold text-[#00ff88]">
                  A
                </span>
                <div className="min-w-0">
                  <div className="text-xs text-[#e2e8f0] truncate">
                    {activeTab.route.origin.name || activeTab.route.origin.address || 'Origin'}
                  </div>
                  <div className="text-[9px] text-[#64748b] tabular-nums">
                    {formatCoord(activeTab.route.origin.lat)}, {formatCoord(activeTab.route.origin.lng)}
                  </div>
                </div>
              </div>
              <div className="flex flex-col items-center py-0.5" aria-hidden="true">
                <div className="w-px h-2 bg-slate-700" />
                <div className="w-1 h-1 rounded-full bg-[#00f0ff]/60" />
                <div className="w-px h-2 bg-slate-700" />
              </div>
              <div className="flex items-center gap-2.5 p-2.5 rounded-lg bg-[#140507] border border-red-500/35">
                <span className="w-5 h-5 rounded-full bg-[#020408] border border-red-400/60 flex items-center justify-center text-[10px] font-bold text-red-400">
                  B
                </span>
                <div className="min-w-0">
                  <div className="text-xs text-[#e2e8f0] truncate">
                    {activeTab.route.destination.name || activeTab.route.destination.address || 'Destination'}
                  </div>
                  <div className="text-[9px] text-[#64748b] tabular-nums">
                    {formatCoord(activeTab.route.destination.lat)}, {formatCoord(activeTab.route.destination.lng)}
                  </div>
                </div>
              </div>
            </div>

            {/* Turn-by-turn directions */}
            {activeTab.route.steps && activeTab.route.steps.length > 0 && (
              <div className="space-y-1">
                <div className="text-[9px] text-[#64748b] uppercase tracking-[0.2em] font-bold mb-1.5">
                  Turn-by-turn
                </div>
                {activeTab.route.steps.map((step, i) => (
                  <div
                    key={i}
                    className="flex items-start gap-2 p-2 rounded-md bg-[#04080f] border border-slate-800/80 hover:border-[#00f0ff]/30 transition-colors"
                  >
                    <span className="shrink-0 w-5 h-5 rounded-full bg-[#031018] border border-[#00f0ff]/30 flex items-center justify-center text-[9px] font-bold text-[#00f0ff] mt-0.5">
                      {i + 1}
                    </span>
                    <div className="min-w-0">
                      <div className="text-[11px] text-[#e2e8f0]">{step.instruction}</div>
                      {step.name && <div className="text-[10px] text-[#64748b] mt-0.5">{step.name}</div>}
                      <div className="text-[9px] text-[#00f0ff]/75 mt-0.5 tabular-nums">
                        {(step.distance / 1000).toFixed(1)} km · {Math.ceil(step.duration / 60)} min
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* BOTTOM STATUS FOOTER matching SettingsPanel & HelpPanel */}
      <div className="relative z-10 px-4 py-3 border-t border-slate-800/85 bg-[#020408] flex items-center justify-between shrink-0">
        <div className="flex items-center gap-1.5 text-[8px] text-[#64748b] uppercase tracking-[0.2em] min-w-0">
          <Activity size={11} className="text-[#00ff88] animate-pulse shrink-0" />
          <span className="truncate">
            {activeTab ? `SRC: ${activeTab.toolName.toUpperCase()}` : 'MAP_FEED: READY'}
          </span>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <div className="flex gap-[3px] items-end h-3">
            {[0.5, 0.9, 0.6, 1, 0.45, 0.8].map((peak, i) => (
              <span
                key={i}
                className="mp-motion w-[2px] rounded-sm bg-gradient-to-t from-cyan-600 to-[#00ff88]"
                style={{
                  height: `${Math.round(peak * 10)}px`,
                  animation: `mapPanelEq ${0.85 + (i % 3) * 0.2}s ease-in-out infinite`,
                  animationDelay: `${i * 80}ms`,
                }}
              />
            ))}
          </div>
          <Zap size={11} className="text-[#00f0ff]/80" />
        </div>
      </div>
    </aside>
  );
}

// ─── Sub-components ──────────────────────────────────────────────
function RawDataAccordion({ data }: { data: string }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="rounded-lg border border-slate-800/90 bg-[#04080f] overflow-hidden">
      <button
        onClick={() => setOpen(!open)}
        className="w-full flex items-center justify-between px-3 py-2 text-[9.5px] font-bold text-[#64748b] hover:text-[#e2e8f0] uppercase tracking-[0.18em] transition-colors"
      >
        <span>Raw Telemetry</span>
        <ChevronDown size={13} className={`transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && (
        <pre className="px-3 py-2 text-[10px] text-[#94a3b8] whitespace-pre-wrap break-words max-h-[260px] overflow-y-auto custom-scrollbar border-t border-slate-800/85 bg-[#020408]">
          {data}
        </pre>
      )}
    </div>
  );
}
