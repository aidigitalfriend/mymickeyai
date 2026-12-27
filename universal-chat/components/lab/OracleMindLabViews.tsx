import React, { useState, useMemo } from 'react';
import {
  Compass,
  Sparkles,
  Loader2,
  MoonStar,
  HeartPulse,
  History,
  Activity,
  Trash2,
} from 'lucide-react';
import { HudCard, CopyButton, DownloadButton, DataSourceStrip, ApiErrorCard, RadialGauge } from '../tools/toolComponents';
import { labApiPost } from './labTypes';
import type { ApiErrorStatus } from '../tools/toolTypes';

interface LabFailureState {
  status: ApiErrorStatus;
  message: string;
  missingEnv?: string[];
}

// ─────────────────────────────────────────────────────────────────────────────
// 1. Future Predictor (/lab/future-prediction)
// ─────────────────────────────────────────────────────────────────────────────
const FUTURE_TIMEFRAMES = ['6 Months', '1 Year', '3 Years', '5 Years', '10 Years'] as const;
const FUTURE_EXAMPLES = [
  'Autonomous AI coding teams in enterprises',
  'Solid-state batteries for mainstream EVs',
  'Global remote work & digital nomad visas',
  'Personal health wearables with predictive alerts',
];

interface NewsSignal {
  title: string;
  url: string;
  source: string;
  description: string;
  publishedAt: string;
}

interface FutureForecast {
  topic: string;
  timeframe: string;
  headline: string;
  provider?: string;
  newsSignals?: NewsSignal[];
}

export const FuturePredictorLab: React.FC = () => {
  const [topic, setTopic] = useState('');
  const [lastTopic, setLastTopic] = useState('');
  const [timeframe, setTimeframe] = useState<(typeof FUTURE_TIMEFRAMES)[number]>('3 Years');
  const [loading, setLoading] = useState(false);
  const [forecast, setForecast] = useState<FutureForecast | null>(null);
  const [error, setError] = useState('');
  const [apiError, setApiError] = useState<LabFailureState | null>(null);

  const handlePredict = async (overrideTopic?: string) => {
    const clean = (overrideTopic ?? topic).trim();
    if (!clean) {
      setError('Enter a topic, market, or technology to forecast.');
      return;
    }
    setTopic(clean);
    setLastTopic(clean);
    setError('');
    setApiError(null);
    setLoading(true);

    const resp = await labApiPost<{ headline?: string; provider?: string; newsSignals?: NewsSignal[] }>(
      '/api/lab/future-prediction',
      { topic: clean, timeframe }
    );
    if (!resp.ok) {
      setApiError({ status: resp.status, message: resp.error, missingEnv: resp.missingEnv });
      setLoading(false);
      return;
    }
    if (!resp.data.headline) {
      setApiError({ status: 'LIVE_API_ERROR', message: 'Forecast endpoint returned an empty headline.' });
      setLoading(false);
      return;
    }

    setForecast({
      topic: clean,
      timeframe,
      headline: resp.data.headline,
      provider: resp.data.provider,
      newsSignals: Array.isArray(resp.data.newsSignals) ? resp.data.newsSignals : [],
    });
    setLoading(false);
  };

  return (
    <div className="space-y-5">
      <DataSourceStrip
        mode={apiError ? (apiError.status === 'MISSING_ENV' ? 'missing_env' : 'unavailable') : 'live'}
        label={
          apiError
            ? 'Forecast engine is temporarily unavailable'
            : 'Mickey AI Forecast Engine'
        }
        detail="Live analysis"
      />

      <HudCard accent="cyan" className="p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h3 className="text-xs font-bold uppercase tracking-[0.16em] text-cyan-300 flex items-center gap-2">
              <Compass size={14} className="text-[#00f0ff]" />
              Oracle Forecast Query
            </h3>
            <p className="text-[10.5px] text-[#94a3b8] mt-0.5">
              Enter any technology, industry, or cultural shift and choose your projection horizon.
            </p>
          </div>
          <span className="text-[9.5px] text-[#64748b] uppercase tracking-wider">Horizon: {timeframe}</span>
        </div>

        <div className="flex flex-col sm:flex-row gap-2.5">
          <input
            type="text"
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handlePredict()}
            placeholder="e.g., Autonomous AI coding teams in enterprises"
            maxLength={180}
            className="flex-1 bg-black/25 border border-white/15 rounded-lg px-3.5 py-2.5 text-xs text-[#e2e8f0] placeholder-[#475569] focus:border-[#00f0ff]/60 focus:outline-none"
          />
          <button
            type="button"
            disabled={loading}
            onClick={() => handlePredict()}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-[#031018] border border-[#00f0ff]/55 text-[#00f0ff] hover:bg-[#051d2b] disabled:opacity-60 text-[11px] font-bold uppercase tracking-[0.14em] transition-all shrink-0"
          >
            {loading ? <Loader2 size={14} className="animate-spin" /> : <Sparkles size={14} />}
            <span>{loading ? 'Forecasting...' : 'Run Forecast'}</span>
          </button>
        </div>

        {error && <p className="text-[11px] text-red-400">{error}</p>}

        <div className="flex flex-wrap items-center gap-1.5">
          {FUTURE_TIMEFRAMES.map((tf) => (
            <button
              key={tf}
              type="button"
              onClick={() => setTimeframe(tf)}
              className={`px-3 py-1.5 rounded-lg text-[10px] font-bold uppercase tracking-[0.12em] border transition-colors ${
                timeframe === tf
                  ? 'bg-[#031018] border-[#00f0ff]/60 text-[#00f0ff]'
                  : 'bg-black/25 border-white/15 text-[#64748b] hover:text-[#e2e8f0]'
              }`}
            >
              {tf}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-white/10">
          <span className="text-[9.5px] uppercase tracking-wider text-[#64748b]">Try:</span>
          {FUTURE_EXAMPLES.map((ex) => (
            <button
              key={ex}
              type="button"
              onClick={() => handlePredict(ex)}
              className="text-[10px] px-2.5 py-1 rounded-md bg-black/25 border border-white/10 text-[#94a3b8] hover:text-[#00f0ff] hover:border-[#00f0ff]/40 transition-colors"
            >
              {ex}
            </button>
          ))}
        </div>
      </HudCard>

      {apiError && (
        <ApiErrorCard
          status={apiError.status}
          message={apiError.message}
          missingEnv={apiError.missingEnv}
          endpoint="/api/lab/future-prediction"
          loading={loading}
          onRetry={lastTopic ? () => handlePredict(lastTopic) : undefined}
        />
      )}

      {!forecast && !loading && !apiError && (
        <HudCard accent="cyan" className="p-8 text-center space-y-3">
          <Compass size={28} className="mx-auto text-[#00f0ff]/70" />
          <p className="text-xs text-[#cbd5e1]">Enter a topic above to generate a live AI forecast headline.</p>
        </HudCard>
      )}

      {forecast && (
        <HudCard accent="emerald" className="p-5 sm:p-6 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#00ff88]">
              {forecast.timeframe} Forecast {forecast.provider ? `· ${forecast.provider}` : ''}
            </span>
            <div className="flex items-center gap-2">
              <CopyButton compact value={`${forecast.topic} (${forecast.timeframe})\n${forecast.headline}`} label="Copy" />
              <DownloadButton
                filename="oracle-forecast.json"
                content={JSON.stringify(forecast, null, 2)}
                mime="application/json"
                label="JSON"
              />
            </div>
          </div>
          <p className="text-[10.5px] text-[#94a3b8]">{forecast.topic}</p>
          <h4 className="text-sm sm:text-base font-bold text-[#e2e8f0] leading-relaxed">{forecast.headline}</h4>
          {forecast.newsSignals && forecast.newsSignals.length > 0 && (
            <div className="pt-3 mt-2 border-t border-white/10 space-y-2">
              <div className="text-[9.5px] font-bold uppercase tracking-[0.16em] text-[#00f0ff]">
                Live News Signals ({forecast.newsSignals.length})
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                {forecast.newsSignals
                  .filter((a) => /^https?:\/\//i.test(a.url))
                  .map((article) => (
                    <a
                      key={article.url}
                      href={article.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="block p-2.5 rounded-lg bg-black/25 border border-white/10 hover:border-[#00f0ff]/45 transition-colors space-y-0.5"
                    >
                      <div className="text-[11px] font-semibold text-[#e2e8f0] line-clamp-2">{article.title}</div>
                      <div className="text-[9.5px] text-[#64748b]">
                        {article.source}
                        {article.publishedAt ? ` · ${article.publishedAt.slice(0, 10)}` : ''}
                      </div>
                    </a>
                  ))}
              </div>
            </div>
          )}
        </HudCard>
      )}
    </div>
  );
};

// ─────────────────────────────────────────────────────────────────────────────
// 2. Dream Interpreter (/lab/dream-analysis)
// ─────────────────────────────────────────────────────────────────────────────
const DREAM_PROMPTS = [
  'I was walking across a glass bridge suspended above a glowing ocean under twin moons.',
  'I kept unlocking doors inside an infinite library, looking for a train schedule.',
  'I could fly over a quiet forest at dusk, holding a compass that spun toward starlight.',
];

interface DreamAnalysis {
  theme: string;
  interpretation: string;
  provider?: string;
}

export const DreamInterpreterLab: React.FC = () => {
  const [dreamText, setDreamText] = useState('');
  const [lastDream, setLastDream] = useState('');
  const [loading, setLoading] = useState(false);
  const [analysis, setAnalysis] = useState<DreamAnalysis | null>(null);
  const [error, setError] = useState('');
  const [apiError, setApiError] = useState<LabFailureState | null>(null);

  const handleAnalyze = async (override?: string) => {
    const clean = (override ?? dreamText).trim();
    if (clean.length < 10) {
      setError('Describe at least a short sentence from your dream so it can be interpreted.');
      return;
    }
    setDreamText(clean);
    setLastDream(clean);
    setError('');
    setApiError(null);
    setLoading(true);

    const resp = await labApiPost<Partial<DreamAnalysis>>(
      '/api/lab/dream-analysis',
      { dream: clean }
    );
    if (!resp.ok) {
      setApiError({ status: resp.status, message: resp.error, missingEnv: resp.missingEnv });
      setLoading(false);
      return;
    }
    if (!resp.data.interpretation) {
      setApiError({ status: 'LIVE_API_ERROR', message: 'Dream analysis endpoint returned no interpretation.' });
      setLoading(false);
      return;
    }

    setAnalysis({
      theme: resp.data.theme || 'Subconscious Reflection',
      interpretation: resp.data.interpretation,
      provider: resp.data.provider,
    });
    setLoading(false);
  };

  return (
    <div className="space-y-5">
      <DataSourceStrip
        mode={apiError ? (apiError.status === 'MISSING_ENV' ? 'missing_env' : 'unavailable') : 'live'}
        label={
          apiError
            ? 'Dream decoder is temporarily unavailable'
            : 'Mickey AI Dream Decoder'
        }
        detail="Live analysis"
      />

      <HudCard accent="violet" className="p-5 space-y-4 bg-black/20 backdrop-blur-[2px]">
        <div>
          <h3 className="text-xs font-bold uppercase tracking-[0.16em] text-violet-300 flex items-center gap-2">
            <MoonStar size={14} />
            Dream Journal Entry
          </h3>
          <p className="text-[10.5px] text-[#94a3b8] mt-0.5">
            Capture scenes, objects, colors, or feelings right after waking.
          </p>
        </div>

        <textarea
          value={dreamText}
          onChange={(e) => setDreamText(e.target.value)}
          rows={4}
          maxLength={2500}
          placeholder="Describe your dream in as much detail as you remember..."
          className="w-full bg-black/25 border border-violet-400/25 rounded-lg p-3.5 text-xs text-[#e2e8f0] placeholder-[#475569] focus:border-violet-400/65 focus:outline-none resize-y leading-relaxed"
        />

        {error && <p className="text-[11px] text-red-400">{error}</p>}

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[9.5px] uppercase tracking-wider text-[#64748b] mr-1">Samples:</span>
            {DREAM_PROMPTS.map((p, i) => (
              <button
                key={i}
                type="button"
                onClick={() => handleAnalyze(p)}
                className="text-[10px] px-2.5 py-1 rounded-md bg-black/25 border border-white/15 text-[#94a3b8] hover:text-violet-300 hover:border-violet-400/45 transition-colors"
              >
                Sample #{i + 1}
              </button>
            ))}
          </div>

          <button
            type="button"
            disabled={loading}
            onClick={() => handleAnalyze()}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#0c0614] border border-violet-400/55 text-violet-200 hover:bg-[#160b24] disabled:opacity-60 text-[11px] font-bold uppercase tracking-[0.14em] transition-all"
          >
            {loading ? <Loader2 size={14} className="animate-spin" /> : <Sparkles size={14} />}
            <span>{loading ? 'Decoding...' : 'Interpret Dream'}</span>
          </button>
        </div>
      </HudCard>

      {apiError && (
        <ApiErrorCard
          status={apiError.status}
          message={apiError.message}
          missingEnv={apiError.missingEnv}
          endpoint="/api/lab/dream-analysis"
          loading={loading}
          onRetry={lastDream ? () => handleAnalyze(lastDream) : undefined}
        />
      )}

      {!loading && !analysis && !apiError && (
        <HudCard accent="violet" className="p-8 text-center space-y-3">
          <MoonStar size={28} className="mx-auto text-violet-300/70" />
          <p className="text-xs text-[#cbd5e1]">Enter a dream entry above to run live AI interpretation.</p>
        </HudCard>
      )}

      {!loading && analysis && (
        <HudCard accent="violet" className="p-5 sm:p-6 bg-gradient-to-br from-[#0e071c] via-[#07040f] to-[#04080f] space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-[9.5px] font-bold uppercase tracking-[0.2em] text-violet-300">
              {analysis.theme} {analysis.provider ? `· ${analysis.provider}` : ''}
            </span>
            <CopyButton compact value={`${analysis.theme}\n\n${analysis.interpretation}`} label="Copy Reading" />
          </div>
          <p className="text-xs sm:text-sm text-[#e2e8f0] leading-relaxed">{analysis.interpretation}</p>
        </HudCard>
      )}
    </div>
  );
};

// ─────────────────────────────────────────────────────────────────────────────
// 3. Emotion Visualizer (/lab/emotion-visualizer)
// ─────────────────────────────────────────────────────────────────────────────
type EmotionTab = 'analyze' | 'history';

interface EmotionEntry {
  id: string;
  text: string;
  timestamp: string;
  primaryEmotion: string;
  intensity: number;
  summary: string;
  provider?: string;
}

function parseEmotionJson(raw: string): { primaryEmotion: string; intensity: number; summary: string } | null {
  const match = raw.match(/\{[\s\S]*\}/);
  if (!match) return null;
  try {
    const parsed = JSON.parse(match[0]) as {
      primaryEmotion?: unknown;
      intensity?: unknown;
      summary?: unknown;
    };
    const primaryEmotion = typeof parsed.primaryEmotion === 'string' && parsed.primaryEmotion.trim() ? parsed.primaryEmotion.trim() : null;
    const intensityNum = Number(parsed.intensity);
    const summary = typeof parsed.summary === 'string' ? parsed.summary.trim() : '';
    if (!primaryEmotion || !Number.isFinite(intensityNum)) return null;
    return {
      primaryEmotion,
      intensity: Math.max(0, Math.min(100, Math.round(intensityNum))),
      summary,
    };
  } catch {
    return null;
  }
}

export const EmotionVisualizerLab: React.FC = () => {
  const [tab, setTab] = useState<EmotionTab>('analyze');
  const [text, setText] = useState('');
  const [lastText, setLastText] = useState('');
  const [loading, setLoading] = useState(false);
  const [apiError, setApiError] = useState<LabFailureState | null>(null);
  const [current, setCurrent] = useState<EmotionEntry | null>(null);
  const [history, setHistory] = useState<EmotionEntry[]>([]);

  const handleAnalyze = async (override?: string) => {
    const clean = (override ?? text).trim();
    if (!clean) return;
    setLastText(clean);
    setApiError(null);
    setLoading(true);
    const resp = await labApiPost<{
      primaryEmotion?: string;
      intensity?: number;
      summary?: string;
      rawAnalysis?: string;
      provider?: string;
    }>(
      '/api/lab/emotion-visualizer',
      { text: clean }
    );
    if (!resp.ok) {
      setApiError({ status: resp.status, message: resp.error, missingEnv: resp.missingEnv });
      setLoading(false);
      return;
    }
    const directValid =
      typeof resp.data.primaryEmotion === 'string' &&
      resp.data.primaryEmotion.trim().length > 0 &&
      typeof resp.data.intensity === 'number' &&
      Number.isFinite(resp.data.intensity);
    const parsed = directValid
      ? {
          primaryEmotion: resp.data.primaryEmotion!.trim(),
          intensity: Math.max(0, Math.min(100, Math.round(resp.data.intensity!))),
          summary: typeof resp.data.summary === 'string' ? resp.data.summary.trim() : '',
        }
      : resp.data.rawAnalysis
        ? parseEmotionJson(resp.data.rawAnalysis)
        : null;
    if (!parsed) {
      setApiError({
        status: 'LIVE_API_ERROR',
        message: 'Emotion model returned an unreadable response format.',
      });
      setLoading(false);
      return;
    }

    const entry: EmotionEntry = {
      id: `em-${Date.now()}`,
      text: clean,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      primaryEmotion: parsed.primaryEmotion,
      intensity: parsed.intensity,
      summary: parsed.summary,
      provider: resp.data.provider,
    };
    setCurrent(entry);
    setHistory((prev) => [entry, ...prev].slice(0, 12));
    setLoading(false);
  };

  const exportCsv = useMemo(() => {
    const header = 'Time,PrimaryEmotion,Intensity,Summary,Text';
    const rows = history.map((h) =>
      `"${h.timestamp}","${h.primaryEmotion}",${h.intensity},"${h.summary.replace(/"/g, '""')}","${h.text.replace(/"/g, '""')}"`
    );
    return [header, ...rows].join('\n');
  }, [history]);

  const gaugeHex = !current ? '#00ff88' : current.intensity >= 65 ? '#00ff88' : current.intensity >= 40 ? '#ffaa00' : '#00f0ff';

  return (
    <div className="space-y-5">
      <DataSourceStrip
        mode={apiError ? (apiError.status === 'MISSING_ENV' ? 'missing_env' : 'unavailable') : 'live'}
        label={
          apiError
            ? 'Sentiment analysis is temporarily unavailable'
            : 'Mickey AI Sentiment Analysis'
        }
        detail="Live analysis"
      />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {([
            { id: 'analyze' as const, label: 'Analyze', icon: HeartPulse },
            { id: 'history' as const, label: `History (${history.length})`, icon: History },
          ]).map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[10px] font-bold uppercase tracking-[0.14em] border transition-colors ${
                  tab === t.id
                    ? 'bg-[#03120c] border-[#00ff88]/55 text-[#00ff88]'
                    : 'bg-black/25 border-white/15 text-[#64748b] hover:text-[#e2e8f0]'
                }`}
              >
                <Icon size={12} />
                <span>{t.label}</span>
              </button>
            );
          })}
        </div>

        {history.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5">
            <DownloadButton filename="emotion-history.json" content={JSON.stringify(history, null, 2)} mime="application/json" label="JSON" />
            <DownloadButton filename="emotion-history.csv" content={exportCsv} mime="text/csv" label="CSV" />
          </div>
        )}
      </div>

      {tab === 'analyze' && (
        <div className="space-y-4">
          <HudCard accent="emerald" className="p-5 space-y-3.5">
            <h3 className="text-xs font-bold uppercase tracking-[0.16em] text-[#00ff88] flex items-center gap-2">
              <HeartPulse size={14} />
              Emotional Tone Scanner
            </h3>
            <textarea
              value={text}
              onChange={(e) => setText(e.target.value)}
              rows={3}
              maxLength={2000}
              placeholder="Write a thought, message, or journal line to analyze its emotional tone..."
              className="w-full bg-black/25 border border-white/15 rounded-lg p-3 text-xs text-[#e2e8f0] placeholder-[#475569] focus:border-[#00ff88]/55 focus:outline-none resize-none"
            />
            <div className="flex justify-end">
              <button
                type="button"
                disabled={loading || !text.trim()}
                onClick={() => handleAnalyze()}
                className="inline-flex items-center gap-2 px-5 py-2 rounded-lg bg-[#03120c] border border-[#00ff88]/55 text-[#00ff88] hover:bg-[#051d13] disabled:opacity-50 text-[11px] font-bold uppercase tracking-[0.14em] transition-all"
              >
                {loading ? <Loader2 size={13} className="animate-spin" /> : <Activity size={13} />}
                <span>{loading ? 'Analyzing...' : 'Analyze Tone'}</span>
              </button>
            </div>
          </HudCard>

          {apiError && (
            <ApiErrorCard
              status={apiError.status}
              message={apiError.message}
              missingEnv={apiError.missingEnv}
              endpoint="/api/lab/emotion-visualizer"
              loading={loading}
              onRetry={lastText ? () => handleAnalyze(lastText) : undefined}
            />
          )}

          {!current && !loading && !apiError && (
            <HudCard accent="emerald" className="p-8 text-center space-y-3">
              <HeartPulse size={28} className="mx-auto text-[#00ff88]/70" />
              <p className="text-xs text-[#cbd5e1]">Enter text above to run live emotional tone analysis.</p>
            </HudCard>
          )}

          {current && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              <HudCard accent="emerald" className="p-5 flex flex-col items-center justify-center gap-3">
                <RadialGauge
                  value={current.intensity}
                  max={100}
                  label="Intensity"
                  unit="/ 100"
                  sublabel={current.primaryEmotion}
                  colorHex={gaugeHex}
                  size={156}
                />
              </HudCard>

              <HudCard accent="emerald" className="p-5 lg:col-span-2 flex flex-col justify-between gap-3">
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-bold uppercase tracking-[0.16em] text-[#00ff88]">
                      Primary Emotion: {current.primaryEmotion}
                    </span>
                    <span className="text-[10px] text-[#64748b]">
                      {current.provider ? `${current.provider} · ` : ''}{current.timestamp}
                    </span>
                  </div>
                  <p className="text-xs sm:text-sm text-[#e2e8f0] leading-relaxed">{current.summary || 'No summary returned.'}</p>
                </div>
                <p className="text-[11px] text-[#94a3b8] pt-2 border-t border-white/10 italic">
                  "{current.text}"
                </p>
              </HudCard>
            </div>
          )}
        </div>
      )}

      {tab === 'history' && (
        <div className="space-y-3">
          {history.length === 0 ? (
            <HudCard accent="emerald" className="p-8 text-center">
              <p className="text-xs text-[#94a3b8]">No live tone analyses recorded in this session yet.</p>
            </HudCard>
          ) : (
            history.map((item) => (
              <HudCard key={item.id} accent="emerald" className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-1 min-w-0">
                  <div className="flex items-center gap-2 text-[10px]">
                    <span className="font-bold text-[#00ff88] uppercase tracking-wider">{item.primaryEmotion}</span>
                    <span className="text-slate-700">·</span>
                    <span className="text-[#64748b] tabular-nums">{item.timestamp}</span>
                    <span className="text-slate-700">·</span>
                    <span className="text-[#cbd5e1] tabular-nums">Intensity {item.intensity}/100</span>
                  </div>
                  <p className="text-xs text-[#cbd5e1] truncate">{item.text}</p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      setCurrent(item);
                      setTab('analyze');
                    }}
                    className="px-2.5 py-1 rounded-md bg-black/25 border border-white/15 text-[10px] text-[#00f0ff] hover:border-[#00f0ff]/45"
                  >
                    Inspect
                  </button>
                  <button
                    type="button"
                    onClick={() => setHistory((prev) => prev.filter((x) => x.id !== item.id))}
                    aria-label="Delete entry"
                    className="p-1.5 rounded-md bg-black/25 border border-white/15 text-[#64748b] hover:text-red-400 hover:border-red-500/45"
                  >
                    <Trash2 size={12} />
                  </button>
                </div>
              </HudCard>
            ))
          )}
        </div>
      )}
    </div>
  );
};
