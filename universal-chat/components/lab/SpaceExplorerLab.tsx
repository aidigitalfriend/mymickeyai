import React, { useState, useCallback } from 'react';
import { Rocket, Telescope, Orbit, Camera, Loader2, ExternalLink, AlertTriangle } from 'lucide-react';
import { HudCard, CopyButton, DataSourceStrip, ApiErrorCard } from '../tools/toolComponents';
import { apiGet, type ApiErrorStatus } from '../tools/toolTypes';

type NasaFeed = 'apod' | 'neo' | 'mars';

interface LabFailureState {
  status: ApiErrorStatus;
  message: string;
  missingEnv?: string[];
}

interface ApodPayload {
  title: string;
  date: string;
  explanation: string;
  mediaType: string;
  url: string;
  hdurl?: string;
  copyright?: string;
}

interface AsteroidItem {
  id: string;
  name: string;
  hazardous: boolean;
  diameterMinM: number;
  diameterMaxM: number;
  velocityKmh: number;
  missDistanceKm: number;
  closeApproachDate: string;
  nasaUrl: string;
}

interface MarsPhoto {
  id: number;
  sol: number;
  earthDate: string;
  imgSrc: string;
  cameraName: string;
  roverName: string;
  roverStatus: string;
}

interface NasaResponse {
  feed: NasaFeed;
  date?: string;
  elementCount?: number;
  apod?: ApodPayload;
  asteroids?: AsteroidItem[];
  photos?: MarsPhoto[];
}

function isSafeExternalUrl(raw?: string): boolean {
  if (!raw) return false;
  try {
    const parsed = new URL(raw);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export const SpaceExplorerLab: React.FC = () => {
  const [feed, setFeed] = useState<NasaFeed>('apod');
  const [loading, setLoading] = useState(false);
  const [apiError, setApiError] = useState<LabFailureState | null>(null);
  const [data, setData] = useState<NasaResponse | null>(null);

  const loadFeed = useCallback(async (targetFeed: NasaFeed) => {
    setFeed(targetFeed);
    setApiError(null);
    setLoading(true);
    const resp = await apiGet<NasaResponse>(`/api/lab/nasa?feed=${targetFeed}`, 18000);
    if (!resp.ok) {
      setApiError({ status: resp.status, message: resp.error, missingEnv: resp.missingEnv });
      setLoading(false);
      return;
    }
    setData(resp.data);
    setLoading(false);
  }, []);

  return (
    <div className="space-y-5">
      <DataSourceStrip
        mode={apiError ? (apiError.status === 'MISSING_ENV' ? 'missing_env' : 'unavailable') : 'live'}
        label={
          apiError
            ? apiError.status === 'MISSING_ENV'
              ? 'NASA_API_KEY not configured on Cloudflare'
              : 'NASA cosmic telemetry unavailable'
            : 'Live NASA APOD, NeoWs Asteroid & Mars Rover Feeds'
        }
        detail="/api/lab/nasa"
      />

      <HudCard accent="cyan" className="p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            {([
              ['apod', 'Astronomy Picture', Telescope],
              ['neo', 'Near-Earth Asteroids', Orbit],
              ['mars', 'Mars Rover Feed', Camera],
            ] as const).map(([key, label, Icon]) => (
              <button
                key={key}
                type="button"
                disabled={loading}
                onClick={() => loadFeed(key)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-[10.5px] font-bold uppercase tracking-wider border transition-colors disabled:opacity-60 ${
                  feed === key
                    ? 'bg-[#031018] border-[#00f0ff]/60 text-[#00f0ff]'
                    : 'bg-[#020408] border-slate-800/90 text-[#64748b] hover:text-[#e2e8f0]'
                }`}
              >
                <Icon size={13} />
                <span>{label}</span>
              </button>
            ))}
          </div>
          <button
            type="button"
            disabled={loading}
            onClick={() => loadFeed(feed)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#03120c] border border-[#00ff88]/50 text-[#00ff88] text-[10.5px] font-bold uppercase tracking-wider hover:border-[#00ff88] transition-colors disabled:opacity-60"
          >
            {loading ? <Loader2 size={13} className="animate-spin" /> : <Rocket size={13} />}
            <span>{loading ? 'Querying NASA...' : 'Load Live Feed'}</span>
          </button>
        </div>
      </HudCard>

      {apiError && (
        <ApiErrorCard
          status={apiError.status}
          message={apiError.message}
          missingEnv={apiError.missingEnv}
          endpoint={`/api/lab/nasa?feed=${feed}`}
          loading={loading}
          onRetry={() => loadFeed(feed)}
        />
      )}

      {!data && !loading && !apiError && (
        <HudCard accent="cyan" className="p-8 text-center space-y-3">
          <Rocket size={28} className="mx-auto text-[#00f0ff]/75" />
          <p className="text-xs text-[#cbd5e1]">
            Select a NASA telemetry feed above and click Load Live Feed to inspect Astronomy Picture of the Day, Near-Earth asteroids, or latest Curiosity Mars Rover photos.
          </p>
        </HudCard>
      )}

      {data?.feed === 'apod' && data.apod && (
        <HudCard accent="cyan" className="p-5 space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-2 pb-2 border-b border-slate-800/80">
            <div>
              <h3 className="text-sm sm:text-base font-bold text-[#e2e8f0]">{data.apod.title}</h3>
              <p className="text-[10px] text-[#64748b] mt-0.5">
                {data.apod.date}
                {data.apod.copyright ? ` · © ${data.apod.copyright}` : ''}
              </p>
            </div>
            <CopyButton value={JSON.stringify(data.apod, null, 2)} label="Copy JSON" compact />
          </div>
          {data.apod.mediaType === 'image' && isSafeExternalUrl(data.apod.url) && (
            <div className="rounded-xl overflow-hidden border border-slate-800/90 bg-[#020408]">
              <img
                src={data.apod.url}
                alt={data.apod.title}
                className="w-full max-h-[460px] object-contain mx-auto"
              />
            </div>
          )}
          {data.apod.mediaType !== 'image' && isSafeExternalUrl(data.apod.url) && (
            <a
              href={data.apod.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-xs text-[#00f0ff] hover:underline"
            >
              <span>Open NASA Media</span>
              <ExternalLink size={12} />
            </a>
          )}
          <p className="text-xs text-[#cbd5e1] leading-relaxed">{data.apod.explanation}</p>
        </HudCard>
      )}

      {data?.feed === 'neo' && data.asteroids && (
        <HudCard accent="amber" className="p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-800/80">
            <div>
              <h3 className="text-sm font-bold text-[#e2e8f0]">Near-Earth Objects ({data.date})</h3>
              <p className="text-[10px] text-[#64748b] mt-0.5">
                {data.elementCount ?? data.asteroids.length} tracked approaches today
              </p>
            </div>
            <CopyButton value={JSON.stringify(data.asteroids, null, 2)} label="Copy JSON" compact />
          </div>
          {data.asteroids.length === 0 ? (
            <p className="text-xs text-[#94a3b8]">No near-Earth objects reported for {data.date}.</p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {data.asteroids.map((a) => (
                <div
                  key={a.id}
                  className={`rounded-lg p-3.5 border space-y-2 ${
                    a.hazardous ? 'bg-[#140507]/85 border-red-500/45' : 'bg-[#020408] border-slate-800/85'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h4 className="text-xs font-bold text-[#e2e8f0] truncate">{a.name}</h4>
                      <p className="text-[9.5px] text-[#64748b]">{a.closeApproachDate}</p>
                    </div>
                    {a.hazardous ? (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-red-500/15 border border-red-500/40 text-red-300 text-[9px] font-bold uppercase shrink-0">
                        <AlertTriangle size={10} /> Hazardous
                      </span>
                    ) : (
                      <span className="px-2 py-0.5 rounded bg-[#03120c] border border-[#00ff88]/35 text-[#00ff88] text-[9px] font-bold uppercase shrink-0">
                        Safe
                      </span>
                    )}
                  </div>
                  <div className="grid grid-cols-3 gap-2 text-[10px]">
                    <div><span className="block text-[#64748b]">Diameter</span><span className="text-[#cbd5e1] tabular-nums">{a.diameterMinM}–{a.diameterMaxM} m</span></div>
                    <div><span className="block text-[#64748b]">Velocity</span><span className="text-[#00f0ff] tabular-nums">{a.velocityKmh.toLocaleString()} km/h</span></div>
                    <div><span className="block text-[#64748b]">Miss Dist</span><span className="text-[#ffaa00] tabular-nums">{a.missDistanceKm.toLocaleString()} km</span></div>
                  </div>
                  {isSafeExternalUrl(a.nasaUrl) && (
                    <a
                      href={a.nasaUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-[9.5px] text-[#00f0ff] hover:underline"
                    >
                      <span>JPL Orbit</span>
                      <ExternalLink size={10} />
                    </a>
                  )}
                </div>
              ))}
            </div>
          )}
        </HudCard>
      )}

      {data?.feed === 'mars' && data.photos && (
        <HudCard accent="violet" className="p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-800/80">
            <div>
              <h3 className="text-sm font-bold text-[#e2e8f0]">Curiosity Mars Rover Feed</h3>
              <p className="text-[10px] text-[#64748b] mt-0.5">
                Latest {data.photos.length} surface frames from NASA API
              </p>
            </div>
            <CopyButton value={JSON.stringify(data.photos, null, 2)} label="Copy JSON" compact />
          </div>
          {data.photos.length === 0 ? (
            <p className="text-xs text-[#94a3b8]">No latest Mars rover photos returned right now.</p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {data.photos.map((photo) => (
                <div key={photo.id} className="rounded-lg overflow-hidden bg-[#020408] border border-slate-800/85">
                  <img
                    src={photo.imgSrc}
                    alt={`${photo.roverName} ${photo.cameraName}`}
                    className="w-full h-44 object-cover"
                    loading="lazy"
                  />
                  <div className="p-2.5 space-y-0.5 text-[10px]">
                    <div className="font-bold text-[#e2e8f0] truncate">{photo.cameraName}</div>
                    <div className="text-[#64748b] tabular-nums">
                      Sol {photo.sol} · {photo.earthDate}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </HudCard>
      )}
    </div>
  );
};
