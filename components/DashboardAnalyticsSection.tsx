'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  Calendar,
  Cpu,
  FlaskConical,
  Loader2,
  Mic,
  RefreshCw,
  TrendingDown,
  TrendingUp,
  Wrench,
  X,
} from 'lucide-react';

type PresetRange = 'day' | 'week' | 'month' | 'year';
type MetricKey = 'total_requests' | 'tokens_used' | 'tools_run' | 'ai_lab_runs' | 'voice_sessions';
type KpiKey = MetricKey | 'errors';

interface MetricDelta {
  current: number;
  previous: number;
  deltaPct: number | null;
}

interface AnalyticsBucket {
  key: string;
  label: string;
  fullLabel: string;
  total_requests: number;
  tokens_used: number;
  tools_run: number;
  ai_lab_runs: number;
  voice_sessions: number;
  errors: number;
}

interface AnalyticsPayload {
  range: PresetRange | 'custom';
  granularity: 'hour' | 'day' | 'month';
  from: string;
  to: string;
  updatedAt: string;
  totals: Record<KpiKey, number>;
  previousTotals: Record<KpiKey, number>;
  metrics: Record<KpiKey, MetricDelta>;
  series: AnalyticsBucket[];
}

interface MetricConfig {
  key: MetricKey;
  label: string;
  shortLabel: string;
  stroke: string;
  fillTop: string;
  fillBottom: string;
  glow: string;
  textClass: string;
  borderClass: string;
  tabActiveClass: string;
  topRuleClass: string;
  icon: React.ComponentType<{ size?: number; className?: string }>;
}

const METRIC_CONFIGS: MetricConfig[] = [
  {
    key: 'total_requests',
    label: 'All Requests',
    shortLabel: 'Total Requests',
    stroke: '#22d3ee',
    fillTop: 'rgba(34, 211, 238, 0.30)',
    fillBottom: 'rgba(34, 211, 238, 0.01)',
    glow: '0 0 12px rgba(34,211,238,0.75)',
    textClass: 'text-cyan-300',
    borderClass: 'border-cyan-400/35',
    tabActiveClass: 'border-cyan-400/60 bg-cyan-500/12 text-cyan-200 shadow-[0_0_16px_rgba(34,211,238,0.16)]',
    topRuleClass: 'from-cyan-400/85 to-transparent',
    icon: Activity,
  },
  {
    key: 'tokens_used',
    label: 'Tokens Used',
    shortLabel: 'Tokens Used',
    stroke: '#c084fc',
    fillTop: 'rgba(192, 132, 252, 0.30)',
    fillBottom: 'rgba(192, 132, 252, 0.01)',
    glow: '0 0 12px rgba(192,132,252,0.75)',
    textClass: 'text-purple-300',
    borderClass: 'border-purple-400/35',
    tabActiveClass: 'border-purple-400/60 bg-purple-500/12 text-purple-200 shadow-[0_0_16px_rgba(192,132,252,0.16)]',
    topRuleClass: 'from-purple-400/85 to-transparent',
    icon: Cpu,
  },
  {
    key: 'tools_run',
    label: 'Tools Run',
    shortLabel: 'Tools Run',
    stroke: '#34d399',
    fillTop: 'rgba(52, 211, 153, 0.30)',
    fillBottom: 'rgba(52, 211, 153, 0.01)',
    glow: '0 0 12px rgba(52,211,153,0.75)',
    textClass: 'text-emerald-300',
    borderClass: 'border-emerald-400/35',
    tabActiveClass: 'border-emerald-400/60 bg-emerald-500/12 text-emerald-200 shadow-[0_0_16px_rgba(52,211,153,0.16)]',
    topRuleClass: 'from-emerald-400/85 to-transparent',
    icon: Wrench,
  },
  {
    key: 'ai_lab_runs',
    label: 'AI Lab',
    shortLabel: 'AI Lab',
    stroke: '#fbbf24',
    fillTop: 'rgba(251, 191, 36, 0.28)',
    fillBottom: 'rgba(251, 191, 36, 0.01)',
    glow: '0 0 12px rgba(251,191,36,0.75)',
    textClass: 'text-amber-300',
    borderClass: 'border-amber-400/35',
    tabActiveClass: 'border-amber-400/60 bg-amber-500/12 text-amber-200 shadow-[0_0_16px_rgba(251,191,36,0.16)]',
    topRuleClass: 'from-amber-400/85 to-transparent',
    icon: FlaskConical,
  },
  {
    key: 'voice_sessions',
    label: 'Voice',
    shortLabel: 'Voice',
    stroke: '#38bdf8',
    fillTop: 'rgba(56, 189, 248, 0.30)',
    fillBottom: 'rgba(56, 189, 248, 0.01)',
    glow: '0 0 12px rgba(56,189,248,0.75)',
    textClass: 'text-sky-300',
    borderClass: 'border-sky-400/35',
    tabActiveClass: 'border-sky-400/60 bg-sky-500/12 text-sky-200 shadow-[0_0_16px_rgba(56,189,248,0.16)]',
    topRuleClass: 'from-sky-400/85 to-transparent',
    icon: Mic,
  },
];

const RANGE_OPTIONS: Array<{ id: PresetRange; label: string }> = [
  { id: 'day', label: 'Daily' },
  { id: 'week', label: 'Weekly' },
  { id: 'month', label: 'Monthly' },
  { id: 'year', label: 'Yearly' },
];

function formatCompact(n: number): string {
  if (!Number.isFinite(n)) return '0';
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1).replace(/\.0$/, '')}M`;
  if (n >= 10_000) return `${(n / 1_000).toFixed(1).replace(/\.0$/, '')}K`;
  return n.toLocaleString();
}

function niceAxisMax(rawMax: number): number {
  if (rawMax <= 0) return 4;
  const magnitude = Math.pow(10, Math.floor(Math.log10(rawMax)));
  const normalized = rawMax / magnitude;
  let step = 1;
  if (normalized <= 1) step = 1;
  else if (normalized <= 2) step = 2;
  else if (normalized <= 5) step = 5;
  else step = 10;
  return Math.max(4, Math.ceil(rawMax / (step * magnitude / 4)) * (step * magnitude / 4));
}

function buildSmoothLinePath(points: Array<{ x: number; y: number }>): string {
  if (points.length === 0) return '';
  if (points.length === 1) return `M ${points[0].x} ${points[0].y}`;
  let d = `M ${points[0].x.toFixed(2)} ${points[0].y.toFixed(2)}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i];
    const p1 = points[i + 1];
    const cx = ((p0.x + p1.x) / 2).toFixed(2);
    d += ` C ${cx} ${p0.y.toFixed(2)}, ${cx} ${p1.y.toFixed(2)}, ${p1.x.toFixed(2)} ${p1.y.toFixed(2)}`;
  }
  return d;
}

export default function DashboardAnalyticsSection() {
  const [range, setRange] = useState<PresetRange>('week');
  const [customFrom, setCustomFrom] = useState('');
  const [customTo, setCustomTo] = useState('');
  const [appliedCustom, setAppliedCustom] = useState<{ from: string; to: string } | null>(null);
  const [showCustomPicker, setShowCustomPicker] = useState(false);

  const [activeMetric, setActiveMetric] = useState<MetricKey>('total_requests');
  const [autoRefresh, setAutoRefresh] = useState(true);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState<AnalyticsPayload | null>(null);

  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const plotRef = useRef<HTMLDivElement>(null);

  const fetchAnalytics = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (appliedCustom) {
        params.set('from', appliedCustom.from);
        params.set('to', appliedCustom.to);
      } else {
        params.set('range', range);
      }
      const res = await fetch(`/api/user/usage?${params.toString()}`, {
        credentials: 'include',
        cache: 'no-store',
      });
      if (!res.ok) {
        setError('Unable to load live usage analytics right now.');
        return;
      }
      const json = (await res.json()) as { analytics?: AnalyticsPayload };
      if (json.analytics) {
        setData(json.analytics);
      } else {
        setError('Analytics telemetry unavailable.');
      }
    } catch {
      setError('Unable to reach usage analytics service.');
    } finally {
      setLoading(false);
    }
  }, [range, appliedCustom]);

  useEffect(() => {
    void fetchAnalytics();
  }, [fetchAnalytics]);

  useEffect(() => {
    if (!autoRefresh) return;
    const id = window.setInterval(() => {
      void fetchAnalytics();
    }, 30000);
    return () => window.clearInterval(id);
  }, [autoRefresh, fetchAnalytics]);

  const metricCfg = useMemo(
    () => METRIC_CONFIGS.find((m) => m.key === activeMetric) || METRIC_CONFIGS[0],
    [activeMetric],
  );

  const series = data?.series || [];
  const values = useMemo(() => series.map((b) => b[activeMetric] ?? 0), [series, activeMetric]);
  const maxVal = useMemo(() => Math.max(0, ...values), [values]);
  const axisMax = useMemo(() => niceAxisMax(maxVal), [maxVal]);
  const hasAnyData = useMemo(() => values.some((v) => v > 0), [values]);

  const chartPoints = useMemo(() => {
    const count = series.length;
    if (count === 0) return [];
    const width = 1000;
    const height = 260;
    const padTop = 14;
    const padBottom = 10;
    const plotH = height - padTop - padBottom;

    return series.map((bucket, idx) => {
      const ratioX = count === 1 ? 0.5 : idx / (count - 1);
      const val = bucket[activeMetric] ?? 0;
      const ratioY = axisMax > 0 ? Math.min(1, Math.max(0, val / axisMax)) : 0;
      const x = ratioX * width;
      const y = padTop + (1 - ratioY) * plotH;
      return {
        x,
        y,
        xPct: ratioX * 100,
        yPct: (y / height) * 100,
        val,
        bucket,
      };
    });
  }, [series, activeMetric, axisMax]);

  const linePath = useMemo(() => buildSmoothLinePath(chartPoints), [chartPoints]);
  const areaPath = useMemo(() => {
    if (chartPoints.length === 0) return '';
    const first = chartPoints[0];
    const last = chartPoints[chartPoints.length - 1];
    return `${linePath} L ${last.x.toFixed(2)} 250 L ${first.x.toFixed(2)} 250 Z`;
  }, [linePath, chartPoints]);

  const yTicks = useMemo(() => [axisMax, Math.round(axisMax * 0.75), Math.round(axisMax * 0.5), Math.round(axisMax * 0.25), 0], [axisMax]);

  const xLabelIndices = useMemo(() => {
    const n = series.length;
    if (n <= 7) return series.map((_, i) => i);
    const desired = 6;
    const step = (n - 1) / (desired - 1);
    const out = new Set<number>();
    for (let i = 0; i < desired; i++) {
      out.add(Math.round(i * step));
    }
    return Array.from(out).sort((a, b) => a - b);
  }, [series]);

  const handlePointer = (clientX: number) => {
    const el = plotRef.current;
    if (!el || chartPoints.length === 0) return;
    const rect = el.getBoundingClientRect();
    const rel = Math.max(0, Math.min(1, (clientX - rect.left) / Math.max(1, rect.width)));
    const idx = Math.round(rel * (chartPoints.length - 1));
    setHoverIdx(idx);
  };

  const activePoint = hoverIdx !== null && chartPoints[hoverIdx] ? chartPoints[hoverIdx] : null;

  const handleApplyCustom = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customFrom || !customTo || customFrom > customTo) return;
    setAppliedCustom({ from: customFrom, to: customTo });
    setShowCustomPicker(false);
  };

  const handleSelectPreset = (next: PresetRange) => {
    setAppliedCustom(null);
    setRange(next);
  };

  const updatedLabel = useMemo(() => {
    if (!data?.updatedAt) return '—';
    try {
      return new Date(data.updatedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    } catch {
      return '—';
    }
  }, [data?.updatedAt]);

  const gradientId = `mickey-analytics-grad-${activeMetric}`;

  const kpiCards: Array<{
    key: KpiKey;
    title: string;
    textClass: string;
    borderClass: string;
    topRuleClass: string;
    clickable: boolean;
    icon: React.ComponentType<{ size?: number; className?: string }>;
  }> = [
    ...METRIC_CONFIGS.map((m) => ({
      key: m.key as KpiKey,
      title: m.shortLabel,
      textClass: m.textClass,
      borderClass: m.borderClass,
      topRuleClass: m.topRuleClass,
      clickable: true,
      icon: m.icon,
    })),
    {
      key: 'errors',
      title: 'Errors',
      textClass: 'text-rose-300',
      borderClass: 'border-rose-400/35',
      topRuleClass: 'from-rose-400/85 to-transparent',
      clickable: false,
      icon: AlertTriangle,
    },
  ];

  return (
    <section
      aria-label="Live Usage Analytics"
      className="relative rounded-2xl bg-black/15 backdrop-blur-sm border border-white/10 shadow-[0_18px_50px_rgba(0,0,0,0.45)] overflow-hidden"
    >
      {/* Top accent hairline */}
      <div
        className="h-[1px] w-full bg-gradient-to-r from-[#00f0ff]/80 via-purple-400/60 to-[#00ff88]/80"
        aria-hidden="true"
      />

      <div className="p-5 sm:p-6 space-y-5">
        {/* Controls Header */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-white/10">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2.5">
              <h2 className="text-base sm:text-lg font-bold tracking-[0.12em] uppercase text-cyan-300 drop-shadow-[0_0_10px_rgba(34,211,238,0.25)]">
                Usage Analytics
              </h2>
              <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full border border-emerald-400/45 bg-emerald-950/30 text-[9.5px] font-bold uppercase tracking-[0.16em] text-emerald-300">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse shadow-[0_0_8px_#34d399]" />
                Live
              </span>
              <button
                type="button"
                onClick={() => setAutoRefresh((v) => !v)}
                className={`px-2 py-0.5 rounded-full border text-[9px] font-bold uppercase tracking-[0.14em] transition-colors ${
                  autoRefresh
                    ? 'border-cyan-400/40 bg-cyan-950/25 text-cyan-200'
                    : 'border-white/15 bg-white/[0.02] text-zinc-400 hover:text-zinc-200'
                }`}
                title="Toggle 30-second live auto-refresh"
              >
                Auto {autoRefresh ? '30s' : 'Off'}
              </button>
              <button
                type="button"
                onClick={() => void fetchAnalytics()}
                disabled={loading}
                className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full border border-white/15 bg-white/[0.03] hover:border-cyan-400/45 text-[9.5px] font-bold uppercase tracking-[0.14em] text-zinc-300 hover:text-cyan-200 transition-colors disabled:opacity-50"
                aria-label="Refresh analytics"
              >
                <RefreshCw size={10} className={loading ? 'animate-spin text-cyan-300' : ''} />
                <span>Refresh</span>
              </button>
            </div>
            <p className="text-[11px] text-zinc-300/80">
              {appliedCustom
                ? `Custom window: ${appliedCustom.from} to ${appliedCustom.to}`
                : data
                  ? `${data.from} → ${data.to} · Synced ${updatedLabel}`
                  : 'Real-time account activity across Chat, Tools Hub, AI Lab, and Live Voice'}
            </p>
          </div>

          {/* Range Pills + Custom Date Trigger */}
          <div className="flex flex-wrap items-center gap-2">
            <div
              role="group"
              aria-label="Analytics time range"
              className="inline-flex items-center rounded-xl border border-white/10 bg-black/25 p-1"
            >
              {RANGE_OPTIONS.map((opt) => {
                const isSelected = !appliedCustom && range === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => handleSelectPreset(opt.id)}
                    className={`px-3 py-1.5 rounded-lg text-[10.5px] font-bold uppercase tracking-[0.12em] transition-all ${
                      isSelected
                        ? 'bg-cyan-500/20 border border-cyan-400/50 text-cyan-200 shadow-[0_0_12px_rgba(34,211,238,0.16)]'
                        : 'border border-transparent text-zinc-300/80 hover:text-white'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => setShowCustomPicker((v) => !v)}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border text-[10.5px] font-bold uppercase tracking-[0.12em] transition-all ${
                appliedCustom || showCustomPicker
                  ? 'border-purple-400/55 bg-purple-500/15 text-purple-200'
                  : 'border-white/15 bg-black/25 text-zinc-300 hover:text-white hover:border-white/25'
              }`}
            >
              <Calendar size={12} />
              <span>Custom</span>
            </button>

            {appliedCustom && (
              <button
                type="button"
                onClick={() => {
                  setAppliedCustom(null);
                  setCustomFrom('');
                  setCustomTo('');
                }}
                className="p-2 rounded-xl border border-white/15 bg-black/25 text-zinc-300 hover:text-rose-300 hover:border-rose-400/45 transition-colors"
                title="Clear custom date range"
                aria-label="Clear custom date range"
              >
                <X size={13} />
              </button>
            )}
          </div>
        </div>

        {/* Optional Compact Custom Date Range Bar */}
        {showCustomPicker && (
          <form
            onSubmit={handleApplyCustom}
            className="flex flex-wrap items-end gap-3 rounded-xl border border-purple-400/30 bg-black/25 backdrop-blur-[2px] p-3.5"
          >
            <div className="space-y-1">
              <label htmlFor="analytics-from" className="block text-[9.5px] font-bold uppercase tracking-[0.16em] text-purple-300">
                From
              </label>
              <input
                id="analytics-from"
                type="date"
                required
                value={customFrom}
                onChange={(e) => setCustomFrom(e.target.value)}
                className="rounded-lg bg-black/40 border border-white/15 px-3 py-1.5 text-xs text-[#e2f1ff] focus:border-purple-400/60 focus:outline-none [color-scheme:dark]"
              />
            </div>
            <div className="space-y-1">
              <label htmlFor="analytics-to" className="block text-[9.5px] font-bold uppercase tracking-[0.16em] text-purple-300">
                To
              </label>
              <input
                id="analytics-to"
                type="date"
                required
                value={customTo}
                onChange={(e) => setCustomTo(e.target.value)}
                className="rounded-lg bg-black/40 border border-white/15 px-3 py-1.5 text-xs text-[#e2f1ff] focus:border-purple-400/60 focus:outline-none [color-scheme:dark]"
              />
            </div>
            <button
              type="submit"
              disabled={!customFrom || !customTo || customFrom > customTo}
              className="px-4 py-1.5 rounded-lg border border-purple-400/55 bg-purple-500/20 hover:border-purple-300 text-xs font-bold uppercase tracking-[0.14em] text-purple-100 hover:text-white transition-all disabled:opacity-40"
            >
              Apply Range
            </button>
            {customFrom && customTo && customFrom > customTo && (
              <span className="text-[10.5px] text-rose-300">End date must be on or after start date.</span>
            )}
          </form>
        )}

        {/* Metric Selector Tabs */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2" role="tablist" aria-label="Analytics metric">
            {METRIC_CONFIGS.map((m) => {
              const Icon = m.icon;
              const isSelected = activeMetric === m.key;
              return (
                <button
                  key={m.key}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => {
                    setActiveMetric(m.key);
                    setHoverIdx(null);
                  }}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-[10.5px] font-bold uppercase tracking-[0.12em] transition-all ${
                    isSelected
                      ? m.tabActiveClass
                      : 'border-white/10 bg-white/[0.02] text-zinc-300/80 hover:text-white hover:border-white/20'
                  }`}
                >
                  <Icon size={12} className={isSelected ? m.textClass : 'text-zinc-400'} />
                  <span>{m.label}</span>
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2 text-[10.5px] text-zinc-300">
            <span
              className="inline-block h-2 w-2 rounded-full"
              style={{ backgroundColor: metricCfg.stroke, boxShadow: metricCfg.glow }}
            />
            <span className={`font-bold ${metricCfg.textClass}`}>{metricCfg.label}:</span>
            <span className="font-bold text-[#e2f1ff] tabular-nums">
              {data ? formatCompact(data.totals[activeMetric] ?? 0) : '—'}
            </span>
          </div>
        </div>

        {/* Error banner */}
        {error && (
          <div className="rounded-xl border border-rose-500/40 bg-rose-950/25 px-4 py-3 text-xs text-rose-200 flex items-center justify-between gap-2">
            <span>{error}</span>
            <button
              type="button"
              onClick={() => void fetchAnalytics()}
              className="px-2.5 py-1 rounded-lg border border-rose-400/45 text-[10px] font-bold uppercase tracking-wider hover:text-white"
            >
              Retry
            </button>
          </div>
        )}

        {/* Primary Interactive Chart Area */}
        <div className="rounded-xl border border-white/10 bg-white/[0.02] p-4 sm:p-5">
          <div className="flex gap-3">
            {/* Y-Axis Labels */}
            <div className="flex flex-col justify-between text-[10px] text-zinc-400 tabular-nums text-right w-9 sm:w-11 shrink-0 py-1 select-none">
              {yTicks.map((tick, idx) => (
                <span key={`${tick}-${idx}`}>{formatCompact(tick)}</span>
              ))}
            </div>

            {/* Interactive SVG Plot */}
            <div className="flex-1 min-w-0 flex flex-col">
              <div
                ref={plotRef}
                onPointerMove={(e) => handlePointer(e.clientX)}
                onPointerDown={(e) => handlePointer(e.clientX)}
                onPointerLeave={() => setHoverIdx(null)}
                className="relative h-[220px] sm:h-[260px] w-full touch-none select-none cursor-crosshair"
              >
                {/* Horizontal grid lines */}
                <div className="pointer-events-none absolute inset-0 flex flex-col justify-between py-2">
                  {yTicks.map((_, idx) => (
                    <div
                      key={idx}
                      className={`w-full border-t ${idx === yTicks.length - 1 ? 'border-white/15' : 'border-dashed border-white/[0.07]'}`}
                    />
                  ))}
                </div>

                {/* SVG Area + Line */}
                <svg
                  viewBox="0 0 1000 260"
                  preserveAspectRatio="none"
                  className="absolute inset-0 h-full w-full overflow-visible"
                  aria-hidden="true"
                >
                  <defs>
                    <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor={metricCfg.fillTop} />
                      <stop offset="100%" stopColor={metricCfg.fillBottom} />
                    </linearGradient>
                  </defs>
                  {areaPath && <path d={areaPath} fill={`url(#${gradientId})`} />}
                  {linePath && (
                    <path
                      d={linePath}
                      fill="none"
                      stroke={metricCfg.stroke}
                      strokeWidth="2.5"
                      vectorEffect="non-scaling-stroke"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  )}
                </svg>

                {/* Active Hover/Touch Crosshair & Focus Dot */}
                {activePoint && (
                  <>
                    <div
                      className="pointer-events-none absolute top-2 bottom-2 w-px border-l border-dashed border-white/30"
                      style={{ left: `${activePoint.xPct}%` }}
                    />
                    <div
                      className="pointer-events-none absolute h-3 w-3 -ml-1.5 -mt-1.5 rounded-full border-2 border-[#020408]"
                      style={{
                        left: `${activePoint.xPct}%`,
                        top: `${activePoint.yPct}%`,
                        backgroundColor: metricCfg.stroke,
                        boxShadow: metricCfg.glow,
                      }}
                    />

                    {/* Floating Smoked-Glass Tooltip */}
                    <div
                      className="pointer-events-none absolute z-20 top-2 w-52 rounded-xl border border-white/15 bg-black/85 backdrop-blur-md px-3 py-2.5 shadow-[0_12px_32px_rgba(0,0,0,0.7)] text-[10.5px] space-y-1.5"
                      style={{
                        left:
                          activePoint.xPct > 62
                            ? `calc(${activePoint.xPct}% - 220px)`
                            : `calc(${activePoint.xPct}% + 12px)`,
                      }}
                    >
                      <div className="text-[10px] font-bold uppercase tracking-[0.12em] text-zinc-300 border-b border-white/10 pb-1">
                        {activePoint.bucket.fullLabel}
                      </div>
                      <div className="flex items-center justify-between">
                        <span className={metricCfg.textClass}>{metricCfg.label}</span>
                        <span className="font-bold text-white tabular-nums">
                          {activePoint.val.toLocaleString()}
                        </span>
                      </div>
                      <div className="grid grid-cols-2 gap-x-3 gap-y-0.5 pt-1 border-t border-white/10 text-[9.5px] text-zinc-300/85 tabular-nums">
                        <span>Reqs: {activePoint.bucket.total_requests}</span>
                        <span>Tokens: {formatCompact(activePoint.bucket.tokens_used)}</span>
                        <span>Tools: {activePoint.bucket.tools_run}</span>
                        <span>Lab: {activePoint.bucket.ai_lab_runs}</span>
                        <span>Voice: {activePoint.bucket.voice_sessions}</span>
                        <span className={activePoint.bucket.errors > 0 ? 'text-rose-300' : 'text-zinc-400'}>
                          Errors: {activePoint.bucket.errors}
                        </span>
                      </div>
                    </div>
                  </>
                )}

                {/* Loading / No Data Overlay */}
                {loading && !data ? (
                  <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                    <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-black/60 backdrop-blur-md px-3.5 py-1.5 text-[11px] text-cyan-200">
                      <Loader2 size={13} className="animate-spin text-cyan-300" />
                      <span>Loading live telemetry...</span>
                    </div>
                  </div>
                ) : !hasAnyData ? (
                  <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                    <div className="rounded-full border border-white/10 bg-black/45 backdrop-blur-sm px-3.5 py-1.5 text-[10.5px] uppercase tracking-[0.16em] text-zinc-300/85">
                      No data recorded in this period
                    </div>
                  </div>
                ) : null}
              </div>

              {/* X-Axis Labels */}
              <div className="relative h-5 mt-2 select-none">
                {xLabelIndices.map((idx) => {
                  const pt = chartPoints[idx];
                  if (!pt) return null;
                  const alignClass =
                    idx === 0
                      ? 'translate-x-0'
                      : idx === series.length - 1
                        ? '-translate-x-full'
                        : '-translate-x-1/2';
                  return (
                    <span
                      key={pt.bucket.key}
                      className={`absolute top-0 text-[9.5px] text-zinc-400 whitespace-nowrap ${alignClass}`}
                      style={{ left: `${pt.xPct}%` }}
                    >
                      {pt.bucket.label}
                    </span>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        {/* Compact KPI Strip Underneath */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {kpiCards.map((card) => {
            const Icon = card.icon;
            const m = data?.metrics[card.key];
            const current = m?.current ?? 0;
            const deltaPct = m?.deltaPct ?? null;
            const isSelected = card.clickable && activeMetric === card.key;
            const isZeroErrors = card.key === 'errors' && current === 0;

            const inner = (
              <>
                <div
                  className={`h-[1px] w-full absolute top-0 left-0 bg-gradient-to-r ${card.topRuleClass}`}
                  aria-hidden="true"
                />
                <div className="flex items-center justify-between gap-1.5">
                  <span className={`text-[9.5px] font-bold uppercase tracking-[0.14em] truncate ${card.textClass}`}>
                    {card.title}
                  </span>
                  <Icon size={13} className={`${card.textClass} shrink-0`} />
                </div>

                <div className="mt-2 flex items-baseline justify-between gap-2">
                  {isZeroErrors ? (
                    <span className="text-sm font-semibold text-zinc-400">No data</span>
                  ) : (
                    <span className="text-lg sm:text-xl font-bold text-[#e2f1ff] tabular-nums">
                      {formatCompact(current)}
                    </span>
                  )}

                  {deltaPct !== null && (
                    <span
                      className={`inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-md border text-[9px] font-bold tabular-nums ${
                        deltaPct > 0
                          ? card.key === 'errors'
                            ? 'border-rose-400/40 bg-rose-950/30 text-rose-300'
                            : 'border-emerald-400/40 bg-emerald-950/30 text-emerald-300'
                          : deltaPct < 0
                            ? card.key === 'errors'
                              ? 'border-emerald-400/40 bg-emerald-950/30 text-emerald-300'
                              : 'border-rose-400/40 bg-rose-950/30 text-rose-300'
                            : 'border-white/15 bg-white/[0.03] text-zinc-300'
                      }`}
                    >
                      {deltaPct > 0 ? <TrendingUp size={9} /> : deltaPct < 0 ? <TrendingDown size={9} /> : null}
                      {deltaPct > 0 ? `+${deltaPct}%` : `${deltaPct}%`}
                    </span>
                  )}
                </div>
              </>
            );

            const baseClasses = `relative text-left rounded-xl bg-white/[0.02] backdrop-blur-[2px] border p-3.5 overflow-hidden transition-all ${
              isSelected
                ? `${card.borderClass} bg-white/[0.05] shadow-[0_0_20px_rgba(0,0,0,0.35)]`
                : 'border-white/10 hover:border-white/20'
            }`;

            if (card.clickable) {
              return (
                <button
                  key={card.key}
                  type="button"
                  onClick={() => {
                    setActiveMetric(card.key as MetricKey);
                    setHoverIdx(null);
                  }}
                  className={baseClasses}
                >
                  {inner}
                </button>
              );
            }

            return (
              <div key={card.key} className={baseClasses}>
                {inner}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
