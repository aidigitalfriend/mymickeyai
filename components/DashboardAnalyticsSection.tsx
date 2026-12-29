'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  BarChart3,
  Calendar,
  FlaskConical,
  Gauge,
  Layers,
  Loader2,
  MessageSquare,
  Mic,
  PieChart,
  RefreshCw,
  TrendingDown,
  TrendingUp,
  Wrench,
  X,
} from 'lucide-react';

type PresetRange = 'day' | 'week' | 'month' | 'year';
type MetricKey =
  | 'total_requests'
  | 'chat_messages'
  | 'toolskit_runs'
  | 'ai_tools_runs'
  | 'ai_lab_runs'
  | 'voice_sessions';
type KpiKey = MetricKey | 'tokens_used' | 'tools_run' | 'errors';
type ToolsKitCategoryKey = 'THREAT' | 'SOC' | 'APPSEC' | 'CLOUD' | 'ENDPOINT' | 'COMPLIANCE';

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
  chat_messages?: number;
  tools_run: number;
  toolskit_runs?: number;
  ai_tools_runs?: number;
  ai_lab_runs: number;
  voice_sessions: number;
  errors: number;
}

interface ToolsKitBreakdown {
  total: number;
  uniqueModules: number;
  totalCatalogModules: number;
  byCategory: Record<ToolsKitCategoryKey, number>;
  topTool: { id: string; category: ToolsKitCategoryKey; count: number } | null;
}

interface AnalyticsPayload {
  range: PresetRange | 'custom';
  granularity: 'hour' | 'day' | 'month';
  from: string;
  to: string;
  updatedAt: string;
  totals: Partial<Record<KpiKey, number>>;
  previousTotals: Partial<Record<KpiKey, number>>;
  metrics: Partial<Record<KpiKey, MetricDelta>>;
  toolsKitBreakdown?: ToolsKitBreakdown;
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
  barClass: string;
  tabActiveClass: string;
  icon: React.ComponentType<{ size?: number; className?: string }>;
}

const METRIC_CONFIGS: MetricConfig[] = [
  {
    key: 'total_requests',
    label: 'All Activity',
    shortLabel: 'All Activity',
    stroke: '#22d3ee',
    fillTop: 'rgba(34, 211, 238, 0.30)',
    fillBottom: 'rgba(34, 211, 238, 0.01)',
    glow: '0 0 12px rgba(34,211,238,0.75)',
    textClass: 'text-cyan-300',
    barClass: 'from-cyan-500 to-sky-300',
    tabActiveClass: 'border-cyan-400/60 bg-cyan-500/12 text-cyan-200 shadow-[0_0_16px_rgba(34,211,238,0.16)]',
    icon: Activity,
  },
  {
    key: 'chat_messages',
    label: 'Chat',
    shortLabel: 'Chat',
    stroke: '#38bdf8',
    fillTop: 'rgba(56, 189, 248, 0.28)',
    fillBottom: 'rgba(56, 189, 248, 0.01)',
    glow: '0 0 12px rgba(56,189,248,0.75)',
    textClass: 'text-sky-300',
    barClass: 'from-sky-500 to-cyan-300',
    tabActiveClass: 'border-sky-400/60 bg-sky-500/12 text-sky-200 shadow-[0_0_16px_rgba(56,189,248,0.16)]',
    icon: MessageSquare,
  },
  {
    key: 'toolskit_runs',
    label: 'Tools Kit',
    shortLabel: 'Tools Kit',
    stroke: '#00f0ff',
    fillTop: 'rgba(0, 240, 255, 0.30)',
    fillBottom: 'rgba(0, 240, 255, 0.01)',
    glow: '0 0 12px rgba(0,240,255,0.78)',
    textClass: 'text-[#00f0ff]',
    barClass: 'from-cyan-400 to-teal-300',
    tabActiveClass: 'border-[#00f0ff]/60 bg-cyan-500/14 text-cyan-100 shadow-[0_0_16px_rgba(0,240,255,0.2)]',
    icon: Layers,
  },
  {
    key: 'ai_tools_runs',
    label: 'AI Tools',
    shortLabel: 'AI Tools',
    stroke: '#34d399',
    fillTop: 'rgba(52, 211, 153, 0.30)',
    fillBottom: 'rgba(52, 211, 153, 0.01)',
    glow: '0 0 12px rgba(52,211,153,0.75)',
    textClass: 'text-emerald-300',
    barClass: 'from-emerald-500 to-teal-300',
    tabActiveClass: 'border-emerald-400/60 bg-emerald-500/12 text-emerald-200 shadow-[0_0_16px_rgba(52,211,153,0.16)]',
    icon: Wrench,
  },
  {
    key: 'ai_lab_runs',
    label: 'AI Lab',
    shortLabel: 'AI Lab',
    stroke: '#c084fc',
    fillTop: 'rgba(192, 132, 252, 0.30)',
    fillBottom: 'rgba(192, 132, 252, 0.01)',
    glow: '0 0 12px rgba(192,132,252,0.75)',
    textClass: 'text-purple-300',
    barClass: 'from-violet-500 to-fuchsia-400',
    tabActiveClass: 'border-purple-400/60 bg-purple-500/12 text-purple-200 shadow-[0_0_16px_rgba(192,132,252,0.16)]',
    icon: FlaskConical,
  },
  {
    key: 'voice_sessions',
    label: 'Voice',
    shortLabel: 'Voice',
    stroke: '#fbbf24',
    fillTop: 'rgba(251, 191, 36, 0.28)',
    fillBottom: 'rgba(251, 191, 36, 0.01)',
    glow: '0 0 12px rgba(251,191,36,0.75)',
    textClass: 'text-amber-300',
    barClass: 'from-amber-500 to-yellow-300',
    tabActiveClass: 'border-amber-400/60 bg-amber-500/12 text-amber-200 shadow-[0_0_16px_rgba(251,191,36,0.16)]',
    icon: Mic,
  },
];

const RANGE_OPTIONS: Array<{ id: PresetRange; label: string }> = [
  { id: 'day', label: 'Daily' },
  { id: 'week', label: 'Weekly' },
  { id: 'month', label: 'Monthly' },
  { id: 'year', label: 'Yearly' },
];

const TOOLSKIT_CATEGORIES: Array<{
  key: ToolsKitCategoryKey;
  short: string;
  label: string;
  grad: string;
  textClass: string;
  glow: string;
}> = [
  { key: 'THREAT', short: 'THR', label: 'Threat', grad: 'from-rose-500 via-orange-400 to-amber-300', textClass: 'text-rose-300', glow: 'shadow-[0_0_12px_rgba(244,63,94,0.35)]' },
  { key: 'SOC', short: 'SOC', label: 'SOC', grad: 'from-cyan-500 via-sky-400 to-cyan-200', textClass: 'text-cyan-300', glow: 'shadow-[0_0_12px_rgba(34,211,238,0.35)]' },
  { key: 'APPSEC', short: 'APP', label: 'AppSec', grad: 'from-violet-500 via-purple-400 to-fuchsia-300', textClass: 'text-violet-300', glow: 'shadow-[0_0_12px_rgba(167,139,250,0.35)]' },
  { key: 'CLOUD', short: 'CLD', label: 'Cloud', grad: 'from-emerald-500 via-teal-400 to-emerald-200', textClass: 'text-emerald-300', glow: 'shadow-[0_0_12px_rgba(52,211,153,0.35)]' },
  { key: 'ENDPOINT', short: 'END', label: 'Endpoint', grad: 'from-amber-500 via-yellow-400 to-amber-200', textClass: 'text-amber-300', glow: 'shadow-[0_0_12px_rgba(251,191,36,0.35)]' },
  { key: 'COMPLIANCE', short: 'CMP', label: 'Comply', grad: 'from-indigo-500 via-blue-400 to-cyan-300', textClass: 'text-indigo-300', glow: 'shadow-[0_0_12px_rgba(129,140,248,0.35)]' },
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
  return Math.max(4, Math.ceil(rawMax / ((step * magnitude) / 4)) * ((step * magnitude) / 4));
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

interface RadialGaugeProps {
  label: string;
  sublabel: string;
  pct: number;
  displayValue: string;
  strokeStart: string;
  strokeEnd: string;
  textClass: string;
  id: string;
}

const RadialGauge: React.FC<RadialGaugeProps> = ({
  label,
  sublabel,
  pct,
  displayValue,
  strokeStart,
  strokeEnd,
  textClass,
  id,
}) => {
  const clamped = Math.max(0, Math.min(100, Number.isFinite(pct) ? pct : 0));
  const radius = 34;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (clamped / 100) * circumference;

  return (
    <div className="flex flex-col items-center text-center gap-1.5">
      <div className="relative h-20 w-20 sm:h-24 sm:w-24 flex items-center justify-center">
        <svg viewBox="0 0 84 84" className="h-full w-full -rotate-90" aria-hidden="true">
          <defs>
            <linearGradient id={id} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor={strokeStart} />
              <stop offset="100%" stopColor={strokeEnd} />
            </linearGradient>
          </defs>
          <circle
            cx="42"
            cy="42"
            r={radius}
            fill="none"
            stroke="rgba(255,255,255,0.08)"
            strokeWidth="6"
          />
          <circle
            cx="42"
            cy="42"
            r={radius}
            fill="none"
            stroke={`url(#${id})`}
            strokeWidth="6"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={dashOffset}
            className="transition-[stroke-dashoffset] duration-700 ease-out"
            style={{ filter: `drop-shadow(0 0 6px ${strokeStart}66)` }}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className={`text-sm sm:text-base font-bold tabular-nums ${textClass}`}>
            {displayValue}
          </span>
        </div>
      </div>
      <div className="space-y-0.5">
        <div className={`text-[9.5px] font-bold uppercase tracking-[0.14em] ${textClass}`}>
          {label}
        </div>
        <div className="text-[9px] text-zinc-400 tabular-nums">{sublabel}</div>
      </div>
    </div>
  );
};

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

  const readBucketMetric = useCallback((bucket: AnalyticsBucket, key: MetricKey): number => {
    if (key === 'chat_messages') return bucket.chat_messages ?? 0;
    if (key === 'toolskit_runs') return bucket.toolskit_runs ?? 0;
    if (key === 'ai_tools_runs') return bucket.ai_tools_runs ?? 0;
    return bucket[key] ?? 0;
  }, []);

  const series = data?.series || [];
  const values = useMemo(
    () => series.map((b) => readBucketMetric(b, activeMetric)),
    [series, activeMetric, readBucketMetric],
  );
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
      const val = readBucketMetric(bucket, activeMetric);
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
  }, [series, activeMetric, axisMax, readBucketMetric]);

  const linePath = useMemo(() => buildSmoothLinePath(chartPoints), [chartPoints]);
  const areaPath = useMemo(() => {
    if (chartPoints.length === 0) return '';
    const first = chartPoints[0];
    const last = chartPoints[chartPoints.length - 1];
    return `${linePath} L ${last.x.toFixed(2)} 250 L ${first.x.toFixed(2)} 250 Z`;
  }, [linePath, chartPoints]);

  const yTicks = useMemo(
    () => [axisMax, Math.round(axisMax * 0.75), Math.round(axisMax * 0.5), Math.round(axisMax * 0.25), 0],
    [axisMax],
  );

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
      return new Date(data.updatedAt).toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      });
    } catch {
      return '—';
    }
  }, [data?.updatedAt]);

  const gradientId = `mickey-analytics-grad-${activeMetric}`;

  // Graphical telemetry derivations (100% real Cloudflare D1 data, zero mock numbers)
  const totalReqs = data?.totals.total_requests ?? 0;
  const chatTotal = data?.totals.chat_messages ?? 0;
  const tkRuns = data?.totals.toolskit_runs ?? 0;
  const aiToolsRuns = data?.totals.ai_tools_runs ?? 0;
  const aiLabRuns = data?.totals.ai_lab_runs ?? 0;
  const voiceTotal = data?.totals.voice_sessions ?? 0;
  const errorTotal = data?.totals.errors ?? 0;
  const activeDelta = data?.metrics?.[activeMetric]?.deltaPct ?? null;

  const tkBreakdown = data?.toolsKitBreakdown;
  const tkUnique = tkBreakdown?.uniqueModules ?? 0;
  const tkCatalog = tkBreakdown?.totalCatalogModules ?? 50;
  const tkCoveragePct = tkCatalog > 0 ? Math.round((tkUnique / tkCatalog) * 100) : 0;

  const specializedRuns = tkRuns + aiToolsRuns + aiLabRuns;
  const suiteIntensityPct = totalReqs > 0 ? Math.round((specializedRuns / totalReqs) * 100) : 0;
  const healthPct = totalReqs > 0 ? Math.max(0, Math.round(((totalReqs - errorTotal) / totalReqs) * 100)) : 100;

  const tkCatMax = Math.max(
    1,
    ...TOOLSKIT_CATEGORIES.map((c) => tkBreakdown?.byCategory?.[c.key] ?? 0),
  );

  const suiteDistribution = useMemo(() => {
    const items = [
      {
        key: 'chat_messages' as MetricKey,
        label: 'Chat',
        value: chatTotal,
        color: '#38bdf8',
        barClass: 'from-sky-500 to-cyan-300',
        textClass: 'text-sky-300',
        deltaPct: data?.metrics?.chat_messages?.deltaPct ?? null,
      },
      {
        key: 'toolskit_runs' as MetricKey,
        label: 'Tools Kit',
        value: tkRuns,
        color: '#00f0ff',
        barClass: 'from-cyan-400 to-teal-300',
        textClass: 'text-[#00f0ff]',
        deltaPct: data?.metrics?.toolskit_runs?.deltaPct ?? null,
      },
      {
        key: 'ai_tools_runs' as MetricKey,
        label: 'AI Tools',
        value: aiToolsRuns,
        color: '#34d399',
        barClass: 'from-emerald-500 to-teal-300',
        textClass: 'text-emerald-300',
        deltaPct: data?.metrics?.ai_tools_runs?.deltaPct ?? null,
      },
      {
        key: 'ai_lab_runs' as MetricKey,
        label: 'AI Lab',
        value: aiLabRuns,
        color: '#c084fc',
        barClass: 'from-violet-500 to-fuchsia-400',
        textClass: 'text-purple-300',
        deltaPct: data?.metrics?.ai_lab_runs?.deltaPct ?? null,
      },
      {
        key: 'voice_sessions' as MetricKey,
        label: 'Voice',
        value: voiceTotal,
        color: '#fbbf24',
        barClass: 'from-amber-500 to-yellow-300',
        textClass: 'text-amber-300',
        deltaPct: data?.metrics?.voice_sessions?.deltaPct ?? null,
      },
    ];
    const sum = items.reduce((acc, it) => acc + it.value, 0);
    return {
      sum,
      items: items.map((it) => ({
        ...it,
        pct: sum > 0 ? Math.round((it.value / sum) * 100) : 0,
      })),
    };
  }, [chatTotal, tkRuns, aiToolsRuns, aiLabRuns, voiceTotal, data?.metrics]);

  return (
    <section
      aria-label="Live Graphical Usage Analytics"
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
                Graphical Analytics
              </h2>
              <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full border border-emerald-400/45 bg-emerald-950/30 text-[9.5px] font-bold uppercase tracking-[0.16em] text-emerald-300">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse shadow-[0_0_8px_#34d399]" />
                Live D1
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
                  : 'Real-time trend curves, radial gauges, and Tools Kit domain meters from Cloudflare D1'}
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
            {activeDelta !== null && (
              <span
                className={`inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-md border text-[9px] font-bold tabular-nums ${
                  activeDelta > 0
                    ? 'border-emerald-400/40 bg-emerald-950/30 text-emerald-300'
                    : activeDelta < 0
                      ? 'border-rose-400/40 bg-rose-950/30 text-rose-300'
                      : 'border-white/15 bg-white/[0.03] text-zinc-300'
                }`}
              >
                {activeDelta > 0 ? <TrendingUp size={9} /> : activeDelta < 0 ? <TrendingDown size={9} /> : null}
                {activeDelta > 0 ? `+${activeDelta}%` : `${activeDelta}%`}
              </span>
            )}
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

        {/* Primary Interactive Smooth Trend Line / Area Chart */}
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

                {/* SVG Area + Smooth Curve */}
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
                      className="pointer-events-none absolute z-20 top-2 w-56 rounded-xl border border-white/15 bg-black/85 backdrop-blur-md px-3 py-2.5 shadow-[0_12px_32px_rgba(0,0,0,0.7)] text-[10.5px] space-y-1.5"
                      style={{
                        left:
                          activePoint.xPct > 60
                            ? `calc(${activePoint.xPct}% - 234px)`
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
                        <span>Chat: {activePoint.bucket.chat_messages ?? 0}</span>
                        <span>Tools Kit: {activePoint.bucket.toolskit_runs ?? 0}</span>
                        <span>AI Tools: {activePoint.bucket.ai_tools_runs ?? 0}</span>
                        <span>AI Lab: {activePoint.bucket.ai_lab_runs}</span>
                        <span>Voice: {activePoint.bucket.voice_sessions}</span>
                        <span>Tokens: {formatCompact(activePoint.bucket.tokens_used)}</span>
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
                      Baseline ready · No activity recorded in this window yet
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

        {/* Rich Graphical Telemetry Suite (Replaces Redundant Plain-Number KPI Boxes) */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {/* Panel 1: 3 Animated Circular SVG Radial Gauges */}
          <div className="relative rounded-xl border border-white/10 bg-white/[0.02] p-4 sm:p-5 flex flex-col justify-between gap-4 overflow-hidden">
            <div
              className="h-[1px] w-full absolute top-0 left-0 bg-gradient-to-r from-[#00f0ff]/80 via-emerald-400/50 to-transparent"
              aria-hidden="true"
            />
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.18em] text-cyan-300">
                <Gauge size={13} />
                <span>Radial Performance Meters</span>
              </div>
              <span className="text-[9px] uppercase tracking-[0.14em] text-zinc-400">
                {appliedCustom ? 'CUSTOM' : range.toUpperCase()}
              </span>
            </div>

            <div className="grid grid-cols-3 gap-2 py-1">
              <RadialGauge
                id="gauge-tk-coverage"
                label="Kit Coverage"
                sublabel={`${tkUnique}/${tkCatalog} modules`}
                pct={tkCoveragePct}
                displayValue={`${tkCoveragePct}%`}
                strokeStart="#00f0ff"
                strokeEnd="#38bdf8"
                textClass="text-cyan-300"
              />
              <RadialGauge
                id="gauge-suite-mix"
                label="Suite Share"
                sublabel={`${specializedRuns} tool/lab`}
                pct={suiteIntensityPct}
                displayValue={`${suiteIntensityPct}%`}
                strokeStart="#c084fc"
                strokeEnd="#34d399"
                textClass="text-purple-300"
              />
              <RadialGauge
                id="gauge-health"
                label="Success Rate"
                sublabel={totalReqs > 0 ? `${errorTotal} errors` : 'Zero errors'}
                pct={healthPct}
                displayValue={totalReqs > 0 ? `${healthPct}%` : 'OK'}
                strokeStart="#00ff88"
                strokeEnd="#22d3ee"
                textClass="text-emerald-300"
              />
            </div>

            <div className="text-[9.5px] text-zinc-400 border-t border-white/10 pt-2.5 flex items-center justify-between">
              <span>Tokens processed</span>
              <span className="font-bold text-cyan-200 tabular-nums">
                {formatCompact(data?.totals.tokens_used ?? 0)}
              </span>
            </div>
          </div>

          {/* Panel 2: Tools Kit 6-Category Vertical Bar Chart */}
          <div className="relative rounded-xl border border-white/10 bg-white/[0.02] p-4 sm:p-5 flex flex-col justify-between gap-4 overflow-hidden">
            <div
              className="h-[1px] w-full absolute top-0 left-0 bg-gradient-to-r from-violet-400/80 via-cyan-400/50 to-transparent"
              aria-hidden="true"
            />
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.18em] text-purple-300">
                <BarChart3 size={13} />
                <span>Tools Kit Domains</span>
              </div>
              <span className="text-[9px] px-2 py-0.5 rounded-full border border-white/10 bg-black/30 text-zinc-300 uppercase tracking-[0.12em] truncate max-w-[130px]">
                {tkBreakdown?.topTool
                  ? `TOP: ${tkBreakdown.topTool.id}`
                  : '50 MODULES'}
              </span>
            </div>

            <div className="relative h-36 pt-3 flex items-end justify-between gap-2">
              {/* Subtle horizontal guide lines */}
              <div className="pointer-events-none absolute inset-x-0 top-3 bottom-6 flex flex-col justify-between">
                <div className="border-t border-dashed border-white/[0.06]" />
                <div className="border-t border-dashed border-white/[0.06]" />
                <div className="border-t border-white/10" />
              </div>

              {TOOLSKIT_CATEGORIES.map((cat) => {
                const count = tkBreakdown?.byCategory?.[cat.key] ?? 0;
                const heightPct = count > 0 ? Math.max(12, Math.round((count / tkCatMax) * 100)) : 5;
                return (
                  <div
                    key={cat.key}
                    title={`${cat.label}: ${count} scans`}
                    className="relative z-10 flex-1 flex flex-col items-center justify-end h-full gap-1.5"
                  >
                    <span className={`text-[9.5px] font-bold tabular-nums ${count > 0 ? cat.textClass : 'text-zinc-500'}`}>
                      {count}
                    </span>
                    <div className="w-full max-w-[26px] flex-1 flex items-end rounded-md bg-white/[0.04] border border-white/10 overflow-hidden">
                      <div
                        className={`w-full rounded-t-sm bg-gradient-to-t ${cat.grad} ${count > 0 ? cat.glow : 'opacity-25'} transition-all duration-500`}
                        style={{ height: `${heightPct}%` }}
                      />
                    </div>
                    <span className={`text-[8.5px] font-bold uppercase tracking-[0.1em] ${cat.textClass}`}>
                      {cat.short}
                    </span>
                  </div>
                );
              })}
            </div>

            <div className="text-[9.5px] text-zinc-400 border-t border-white/10 pt-2.5 flex items-center justify-between">
              <span>Tools Kit scans in period</span>
              <span className="font-bold text-purple-200 tabular-nums">{tkRuns.toLocaleString()}</span>
            </div>
          </div>

          {/* Panel 3: Proportional Suite Mix Stacked Meter */}
          <div className="relative rounded-xl border border-white/10 bg-white/[0.02] p-4 sm:p-5 flex flex-col justify-between gap-4 overflow-hidden">
            <div
              className="h-[1px] w-full absolute top-0 left-0 bg-gradient-to-r from-[#00ff88]/80 via-amber-400/50 to-transparent"
              aria-hidden="true"
            />
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.18em] text-emerald-300">
                <PieChart size={13} />
                <span>Suite Distribution Meter</span>
              </div>
              <span className="text-[9px] uppercase tracking-[0.14em] text-zinc-400 tabular-nums">
                {suiteDistribution.sum > 0 ? `${formatCompact(suiteDistribution.sum)} events` : '0 events'}
              </span>
            </div>

            {/* Multi-Segment Stacked Bar */}
            <div className="space-y-3">
              <div className="h-3 w-full rounded-full bg-white/[0.05] border border-white/10 overflow-hidden flex">
                {suiteDistribution.sum > 0 ? (
                  suiteDistribution.items.map((item) =>
                    item.pct > 0 ? (
                      <div
                        key={item.key}
                        title={`${item.label}: ${item.value} (${item.pct}%)`}
                        className={`h-full bg-gradient-to-r ${item.barClass} transition-all duration-500`}
                        style={{ width: `${Math.max(4, item.pct)}%` }}
                      />
                    ) : null,
                  )
                ) : (
                  <div className="h-full w-full bg-gradient-to-r from-white/[0.04] via-white/[0.08] to-white/[0.04]" />
                )}
              </div>

              {/* Per-Module Visual Share Bars (Click to focus trend curve) */}
              <div className="space-y-2">
                {suiteDistribution.items.map((item) => {
                  const isFocused = activeMetric === item.key;
                  return (
                    <button
                      key={item.key}
                      type="button"
                      onClick={() => {
                        setActiveMetric(item.key);
                        setHoverIdx(null);
                      }}
                      className={`w-full text-left rounded-lg px-2 py-1 transition-all ${
                        isFocused ? 'bg-white/[0.06] ring-1 ring-white/15' : 'hover:bg-white/[0.03]'
                      }`}
                    >
                      <div className="flex items-center justify-between text-[9.5px] mb-1">
                        <span className={`font-bold uppercase tracking-[0.12em] ${item.textClass}`}>
                          {item.label}
                        </span>
                        <span className="flex items-center gap-1.5 tabular-nums text-zinc-300">
                          <span>{item.pct}%</span>
                          {item.deltaPct !== null && (
                            <span
                              className={`text-[8.5px] font-bold ${
                                item.deltaPct > 0
                                  ? 'text-emerald-300'
                                  : item.deltaPct < 0
                                    ? 'text-rose-300'
                                    : 'text-zinc-400'
                              }`}
                            >
                              {item.deltaPct > 0 ? `+${item.deltaPct}%` : `${item.deltaPct}%`}
                            </span>
                          )}
                        </span>
                      </div>
                      <div className="h-1.5 w-full rounded-full bg-white/[0.06] overflow-hidden">
                        <div
                          className={`h-full rounded-full bg-gradient-to-r ${item.barClass} transition-all duration-500`}
                          style={{ width: `${item.value > 0 ? Math.max(6, item.pct) : 0}%` }}
                        />
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
