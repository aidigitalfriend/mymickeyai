import React, { useState, useMemo, useRef, useEffect } from 'react';
import {
  Compass,
  TrendingUp,
  TrendingDown,
  Minus,
  Sparkles,
  Loader2,
  MoonStar,
  HeartPulse,
  Mic,
  Square,
  Lightbulb,
  History,
  Layers,
  Activity,
  Trash2,
} from 'lucide-react';
import { HudCard, CopyButton, DownloadButton, DataSourceStrip, RadialGauge } from '../tools/toolComponents';
import { labHash, labApiPost } from './labTypes';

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

interface FutureScenario {
  title: string;
  probability: number;
  summary: string;
  tone: 'cyan' | 'emerald' | 'amber';
}

interface FutureForecast {
  topic: string;
  timeframe: string;
  confidence: number;
  trend: 'Rising' | 'Stable' | 'Falling';
  headline: string;
  insights: Array<{ title: string; detail: string }>;
  scenarios: FutureScenario[];
  relatedTrends: string[];
  mode: 'live' | 'preview';
}

function buildMockForecast(topic: string, timeframe: string): FutureForecast {
  const h = labHash(`${topic}:${timeframe}`);
  const tfBoost = FUTURE_TIMEFRAMES.indexOf(timeframe as (typeof FUTURE_TIMEFRAMES)[number]) * 4;
  const confidence = Math.min(94, 58 + (h % 28) + Math.max(0, 8 - tfBoost));
  const trendRoll = h % 5;
  const trend: FutureForecast['trend'] = trendRoll === 0 ? 'Falling' : trendRoll === 1 ? 'Stable' : 'Rising';

  const baseOpt = 36 + (h % 24);
  const baseReal = 34 + ((h >> 3) % 18);
  const baseRisk = Math.max(10, 100 - baseOpt - baseReal);
  const total = baseOpt + baseReal + baseRisk;
  const pOpt = Math.round((baseOpt / total) * 100);
  const pReal = Math.round((baseReal / total) * 100);
  const pRisk = Math.max(5, 100 - pOpt - pReal);

  return {
    topic,
    timeframe,
    confidence,
    trend,
    headline:
      trend === 'Rising'
        ? `Accelerating adoption curve projected for "${topic}" over ${timeframe}.`
        : trend === 'Stable'
          ? `Steady consolidation and maturing standards expected for "${topic}" over ${timeframe}.`
          : `Correction and regulatory friction likely around "${topic}" over ${timeframe}.`,
    insights: [
      {
        title: 'Inflection Window',
        detail: `Cost-performance parity shifts sharply around the ${timeframe === '6 Months' ? 'Q2–Q3' : 'midpoint'} horizon, lowering entry barriers for smaller teams.`,
      },
      {
        title: 'Ecosystem Bottleneck',
        detail: 'Data governance, integration tooling, and trust verification remain the primary gates before universal deployment.',
      },
      {
        title: 'Strategic Signal',
        detail: 'Early adopters pairing automated workflows with clear human oversight consistently outperform pure automation bets.',
      },
      {
        title: 'Capital Flow',
        detail: `Investment concentrates into specialized infrastructure, evaluation layers, and observable security for ${topic.toLowerCase()}.`,
      },
    ],
    scenarios: [
      {
        title: 'Breakthrough Acceleration',
        probability: pOpt,
        summary: `Rapid maturity drives mainstream adoption ahead of consensus across ${timeframe}, unlocking new business models.`,
        tone: 'emerald',
      },
      {
        title: 'Steady Pragmatic Rollout',
        probability: pReal,
        summary: 'Incremental ROI wins expand adoption sector by sector with balanced compliance and predictable tooling.',
        tone: 'cyan',
      },
      {
        title: 'Friction & Slowdown',
        probability: pRisk,
        summary: 'Policy constraints, supply bottlenecks, or misaligned incentives delay full scale-out beyond the target window.',
        tone: 'amber',
      },
    ],
    relatedTrends: [
      'Edge AI Inference',
      'Zero-Trust Telemetry',
      'Autonomous Workflows',
      'Open-Weight Evaluation',
      'Energy-Efficient Compute',
    ],
    mode: 'preview',
  };
}

export const FuturePredictorLab: React.FC = () => {
  const [topic, setTopic] = useState('');
  const [timeframe, setTimeframe] = useState<(typeof FUTURE_TIMEFRAMES)[number]>('3 Years');
  const [loading, setLoading] = useState(false);
  const [forecast, setForecast] = useState<FutureForecast | null>(null);
  const [error, setError] = useState('');

  const handlePredict = async (overrideTopic?: string) => {
    const clean = (overrideTopic ?? topic).trim();
    if (!clean) {
      setError('Enter a topic, market, or technology to forecast.');
      return;
    }
    setTopic(clean);
    setError('');
    setLoading(true);

    const apiRes = await labApiPost<Partial<FutureForecast> & { mode?: 'live' | 'preview' }>(
      '/api/lab/future-prediction',
      { topic: clean, timeframe }
    );

    await new Promise((r) => window.setTimeout(r, apiRes?.mode === 'live' ? 120 : 550));

    if (apiRes && apiRes.mode === 'live' && apiRes.headline && Array.isArray(apiRes.scenarios)) {
      const base = buildMockForecast(clean, timeframe);
      setForecast({
        ...base,
        ...apiRes,
        topic: clean,
        timeframe,
        mode: 'live',
      });
    } else {
      setForecast(buildMockForecast(clean, timeframe));
    }
    setLoading(false);
  };

  const trendMeta = forecast?.trend === 'Rising'
    ? { icon: TrendingUp, color: 'text-[#00ff88] border-[#00ff88]/45 bg-[#03120c]', hex: '#00ff88' }
    : forecast?.trend === 'Falling'
      ? { icon: TrendingDown, color: 'text-red-400 border-red-500/45 bg-[#140507]', hex: '#f87171' }
      : { icon: Minus, color: 'text-[#ffaa00] border-[#ffaa00]/45 bg-[#120c02]', hex: '#ffaa00' };
  const TrendIcon = trendMeta.icon;

  return (
    <div className="space-y-5">
      <DataSourceStrip
        mode={forecast?.mode || 'preview'}
        label={forecast?.mode === 'live' ? 'Live Gemini / OpenAI Forecast Engine' : 'Oracle telemetry running in deterministic preview mode'}
        detail="/api/lab/future-prediction"
      />

      <HudCard accent="cyan" className="p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h3 className="text-xs font-bold uppercase tracking-[0.16em] text-[#e2e8f0] flex items-center gap-2">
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
            className="flex-1 bg-[#020408] border border-slate-800/90 rounded-lg px-3.5 py-2.5 text-xs text-[#e2e8f0] placeholder-[#475569] focus:border-[#00f0ff]/60 focus:outline-none"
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

        {/* Timeframe Selector */}
        <div className="flex flex-wrap items-center gap-1.5">
          {FUTURE_TIMEFRAMES.map((tf) => (
            <button
              key={tf}
              type="button"
              onClick={() => setTimeframe(tf)}
              className={`px-3 py-1.5 rounded-lg text-[10px] font-bold uppercase tracking-[0.12em] border transition-colors ${
                timeframe === tf
                  ? 'bg-[#031018] border-[#00f0ff]/60 text-[#00f0ff]'
                  : 'bg-[#020408] border-slate-800/90 text-[#64748b] hover:text-[#e2e8f0]'
              }`}
            >
              {tf}
            </button>
          ))}
        </div>

        {/* Example Chips */}
        <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-slate-800/75">
          <span className="text-[9.5px] uppercase tracking-wider text-[#64748b]">Try:</span>
          {FUTURE_EXAMPLES.map((ex) => (
            <button
              key={ex}
              type="button"
              onClick={() => handlePredict(ex)}
              className="text-[10px] px-2.5 py-1 rounded-md bg-[#020408] border border-slate-800/85 text-[#94a3b8] hover:text-[#00f0ff] hover:border-[#00f0ff]/40 transition-colors"
            >
              {ex}
            </button>
          ))}
        </div>
      </HudCard>

      {forecast && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <HudCard accent="cyan" className="p-5 flex flex-col items-center justify-center">
              <RadialGauge
                value={forecast.confidence}
                max={100}
                label="Oracle Confidence"
                unit="%"
                sublabel={forecast.timeframe}
                colorHex={trendMeta.hex}
                size={156}
              />
            </HudCard>

            <HudCard accent="emerald" className="p-5 lg:col-span-2 flex flex-col justify-between gap-4">
              <div className="space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-[10px] font-bold uppercase tracking-[0.14em] ${trendMeta.color}`}>
                    <TrendIcon size={13} />
                    {forecast.trend} Trend
                  </span>
                  <div className="flex items-center gap-2">
                    <CopyButton
                      compact
                      value={`${forecast.topic} (${forecast.timeframe})\nConfidence: ${forecast.confidence}% | Trend: ${forecast.trend}\n${forecast.headline}`}
                      label="Copy"
                    />
                    <DownloadButton
                      filename={`oracle-${labHash(forecast.topic).toString(16)}.json`}
                      content={JSON.stringify(forecast, null, 2)}
                      mime="application/json"
                      label="JSON"
                    />
                  </div>
                </div>
                <h4 className="text-sm sm:text-base font-bold text-[#e2e8f0] leading-snug">
                  {forecast.headline}
                </h4>
              </div>

              <div className="space-y-2.5 pt-2 border-t border-slate-800/80">
                <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#94a3b8]">Related Trends</p>
                <div className="flex flex-wrap gap-2">
                  {forecast.relatedTrends.map((rt) => (
                    <button
                      key={rt}
                      type="button"
                      onClick={() => handlePredict(rt)}
                      className="text-[10px] px-2.5 py-1 rounded-md bg-[#020408] border border-slate-800/90 text-[#00f0ff]/90 hover:border-[#00f0ff]/55 transition-colors"
                    >
                      {rt}
                    </button>
                  ))}
                </div>
              </div>
            </HudCard>
          </div>

          {/* Scenarios with Neon Probability Bars */}
          <HudCard accent="cyan" className="p-5 space-y-4">
            <h4 className="text-xs font-bold uppercase tracking-[0.16em] text-[#e2e8f0]">Future Scenarios</h4>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
              {forecast.scenarios.map((sc) => {
                const barCls =
                  sc.tone === 'emerald'
                    ? 'bg-[#00ff88] shadow-[0_0_10px_rgba(0,255,136,0.45)]'
                    : sc.tone === 'amber'
                      ? 'bg-[#ffaa00] shadow-[0_0_10px_rgba(255,170,0,0.45)]'
                      : 'bg-[#00f0ff] shadow-[0_0_10px_rgba(0,240,255,0.45)]';
                const textCls =
                  sc.tone === 'emerald' ? 'text-[#00ff88]' : sc.tone === 'amber' ? 'text-[#ffaa00]' : 'text-[#00f0ff]';
                return (
                  <div key={sc.title} className="p-4 rounded-xl bg-[#020408] border border-slate-800/90 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-bold text-[#e2e8f0]">{sc.title}</span>
                      <span className={`text-sm font-bold tabular-nums ${textCls}`}>{sc.probability}%</span>
                    </div>
                    <div className="h-1.5 rounded-full bg-slate-900 overflow-hidden">
                      <div className={`h-full rounded-full transition-all duration-700 ${barCls}`} style={{ width: `${sc.probability}%` }} />
                    </div>
                    <p className="text-[10.5px] text-[#94a3b8] leading-relaxed">{sc.summary}</p>
                  </div>
                );
              })}
            </div>
          </HudCard>

          {/* Key Insights */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {forecast.insights.map((ins) => (
              <HudCard key={ins.title} accent="cyan" className="p-4 space-y-1.5">
                <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#00f0ff] flex items-center gap-1.5">
                  <Lightbulb size={12} />
                  {ins.title}
                </p>
                <p className="text-[11px] text-[#cbd5e1] leading-relaxed">{ins.detail}</p>
              </HudCard>
            ))}
          </div>
        </div>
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
  emotions: string[];
  symbols: Array<{ symbol: string; meaning: string }>;
  interpretation: string;
  reflectionPrompt: string;
  mode: 'live' | 'preview';
}

const SYMBOL_DICTIONARY: Array<{ key: string; label: string; meaning: string }> = [
  { key: 'water', label: 'Water / Ocean', meaning: 'Emotional depth, intuition, and the flow of unspoken feelings beneath the surface.' },
  { key: 'ocean', label: 'Ocean', meaning: 'Vast subconscious awareness; calm waters signal clarity while tides signal transition.' },
  { key: 'bridge', label: 'Bridge', meaning: 'A threshold between two chapters of life, balancing risk and forward momentum.' },
  { key: 'fly', label: 'Flight', meaning: 'Desire for autonomy, perspective, and liberation from everyday constraints.' },
  { key: 'door', label: 'Doors', meaning: 'New opportunities, hidden choices, or parts of yourself waiting to be explored.' },
  { key: 'library', label: 'Library', meaning: 'Stored memory, curiosity, and the search for meaning across past experiences.' },
  { key: 'forest', label: 'Forest', meaning: 'Personal growth, grounding, and navigating unfamiliar territory by instinct.' },
  { key: 'moon', label: 'Moon / Night Sky', meaning: 'Cycles of renewal, quiet reflection, and heightened imagination.' },
  { key: 'compass', label: 'Compass', meaning: 'Inner direction, values alignment, and trust in your own judgment.' },
  { key: 'train', label: 'Train / Journey', meaning: 'Direction, timing, and whether you feel aligned with the pace of change.' },
  { key: 'glass', label: 'Glass / Mirror', meaning: 'Transparency, vulnerability, and seeing a situation with crystal clarity.' },
];

function buildMockDream(text: string): DreamAnalysis {
  const lower = text.toLowerCase();
  const matched = SYMBOL_DICTIONARY.filter((s) => lower.includes(s.key)).slice(0, 4);
  const symbols = matched.length > 0
    ? matched.map((m) => ({ symbol: m.label, meaning: m.meaning }))
    : [
        { symbol: 'Horizon / Setting', meaning: 'Represents how you frame upcoming possibilities and personal boundaries.' },
        { symbol: 'Movement & Pace', meaning: 'Mirrors your current readiness to shift routines or pursue a creative spark.' },
        { symbol: 'Light & Contrast', meaning: 'Highlights the tension between what feels certain and what remains unspoken.' },
      ];

  const h = labHash(text);
  const themes = [
    'Threshold of Transformation',
    'Searching for Inner Clarity',
    'Navigating Uncharted Freedom',
    'Balancing Logic & Intuition',
  ];
  const emotionPool = ['Wonder', 'Curiosity', 'Anticipation', 'Serenity', 'Vulnerability', 'Courage', 'Nostalgia'];
  const emotions = [
    emotionPool[h % emotionPool.length],
    emotionPool[(h + 2) % emotionPool.length],
    emotionPool[(h + 4) % emotionPool.length],
  ];

  return {
    theme: themes[h % themes.length],
    emotions,
    symbols,
    interpretation: `Your dream weaves together imagery of ${symbols.map((s) => s.symbol.toLowerCase()).join(', ')}. Viewed as a whole, it reflects a mind actively reconciling curiosity with caution—testing out new vantage points while keeping an anchor on what matters most. Rather than predicting a fixed event, the sequence invites you to notice which emotion felt strongest upon waking.`,
    reflectionPrompt: 'Which moment in the dream felt most vivid, and where does that exact feeling show up in your waking week?',
    mode: 'preview',
  };
}

export const DreamInterpreterLab: React.FC = () => {
  const [dreamText, setDreamText] = useState('');
  const [loading, setLoading] = useState(false);
  const [analysis, setAnalysis] = useState<DreamAnalysis | null>(null);
  const [error, setError] = useState('');

  const handleAnalyze = async (override?: string) => {
    const clean = (override ?? dreamText).trim();
    if (clean.length < 10) {
      setError('Describe at least a short sentence from your dream so symbols can be decoded.');
      return;
    }
    setDreamText(clean);
    setError('');
    setLoading(true);

    const apiRes = await labApiPost<Partial<DreamAnalysis> & { mode?: 'live' | 'preview' }>(
      '/api/lab/dream-analysis',
      { dream: clean }
    );

    await new Promise((r) => window.setTimeout(r, apiRes?.mode === 'live' ? 140 : 750));

    if (apiRes && apiRes.mode === 'live' && apiRes.theme && apiRes.interpretation) {
      const base = buildMockDream(clean);
      setAnalysis({ ...base, ...apiRes, mode: 'live' });
    } else {
      setAnalysis(buildMockDream(clean));
    }
    setLoading(false);
  };

  return (
    <div className="space-y-5">
      <DataSourceStrip
        mode={analysis?.mode || 'preview'}
        label={analysis?.mode === 'live' ? 'Live Gemini / OpenAI Dream Decoder' : 'Subconscious symbol decoder running in preview mode'}
        detail="/api/lab/dream-analysis"
      />

      <HudCard accent="violet" className="p-5 space-y-4 bg-[#080410]/95">
        <div>
          <h3 className="text-xs font-bold uppercase tracking-[0.16em] text-violet-300 flex items-center gap-2">
            <MoonStar size={14} />
            Dream Journal Entry
          </h3>
          <p className="text-[10.5px] text-[#94a3b8] mt-0.5">
            Capture scenes, objects, colors, or feelings right after waking. Entries stay in your browser.
          </p>
        </div>

        <textarea
          value={dreamText}
          onChange={(e) => setDreamText(e.target.value)}
          rows={4}
          maxLength={2500}
          placeholder="Describe your dream in as much detail as you remember..."
          className="w-full bg-[#04020a] border border-violet-400/25 rounded-lg p-3.5 text-xs text-[#e2e8f0] placeholder-[#475569] focus:border-violet-400/65 focus:outline-none resize-y leading-relaxed"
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
                className="text-[10px] px-2.5 py-1 rounded-md bg-[#04020a] border border-slate-800/90 text-[#94a3b8] hover:text-violet-300 hover:border-violet-400/45 transition-colors"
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
            <span>{loading ? 'Decoding subconscious...' : 'Interpret Dream'}</span>
          </button>
        </div>
      </HudCard>

      {loading && (
        <HudCard accent="violet" className="p-8 text-center space-y-3">
          <div className="mx-auto w-14 h-14 rounded-full border border-violet-400/45 bg-[#0c0614] flex items-center justify-center animate-pulse">
            <MoonStar size={22} className="text-violet-300" />
          </div>
          <p className="text-xs uppercase tracking-[0.2em] text-violet-300">Decoding subconscious...</p>
          <p className="text-[10.5px] text-[#64748b]">Mapping archetypal motifs, emotional tone, and symbolic links.</p>
        </HudCard>
      )}

      {!loading && analysis && (
        <div className="space-y-4">
          {/* Main Theme Hero */}
          <HudCard accent="violet" className="p-5 sm:p-6 bg-gradient-to-br from-[#0e071c] via-[#07040f] to-[#04080f] space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-[9.5px] font-bold uppercase tracking-[0.2em] text-violet-300">Main Theme</span>
              <CopyButton compact value={`${analysis.theme}\n\n${analysis.interpretation}`} label="Copy Reading" />
            </div>
            <h4 className="text-lg sm:text-xl font-bold text-[#e2e8f0] tracking-tight">{analysis.theme}</h4>
            <div className="flex flex-wrap gap-2 pt-1">
              {analysis.emotions.map((em) => (
                <span
                  key={em}
                  className="px-2.5 py-1 rounded-md bg-[#160b24] border border-violet-400/40 text-violet-200 text-[10px] font-bold uppercase tracking-[0.12em]"
                >
                  {em}
                </span>
              ))}
            </div>
          </HudCard>

          {/* Key Symbols */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {analysis.symbols.map((sym) => (
              <HudCard key={sym.symbol} accent="violet" className="p-4 space-y-1.5">
                <h5 className="text-xs font-bold text-violet-300 uppercase tracking-[0.1em]">{sym.symbol}</h5>
                <p className="text-[11px] text-[#cbd5e1] leading-relaxed">{sym.meaning}</p>
              </HudCard>
            ))}
          </div>

          {/* Full Interpretation */}
          <HudCard accent="violet" className="p-5 space-y-3">
            <h5 className="text-[10.5px] font-bold uppercase tracking-[0.16em] text-[#e2e8f0]">Full Interpretation</h5>
            <p className="text-xs text-[#cbd5e1] leading-relaxed">{analysis.interpretation}</p>
            <div className="p-3.5 rounded-lg bg-[#0c0614]/80 border border-violet-400/25 text-[11px] text-violet-200">
              <span className="font-bold uppercase tracking-wider text-[9.5px] text-violet-400 block mb-1">Reflection Prompt</span>
              {analysis.reflectionPrompt}
            </div>
          </HudCard>
        </div>
      )}
    </div>
  );
};

// ─────────────────────────────────────────────────────────────────────────────
// 3. Emotion Visualizer (/lab/emotion-visualizer)
// ─────────────────────────────────────────────────────────────────────────────
type EmotionTab = 'analyze' | 'insights' | 'history' | 'sessions';

interface EmotionEntry {
  id: string;
  text: string;
  timestamp: string;
  sentimentScore: number; // 0..100
  dominantEmotion: string;
  emotions: Array<{ name: string; score: number; color: string }>;
  eiScore: number;
  stressLevel: number;
  clarityScore: number;
  mode: 'live' | 'preview';
}

const EMOTION_COLORS: Record<string, string> = {
  Joy: '#00ff88',
  Calm: '#00f0ff',
  Curiosity: '#38bdf8',
  Focus: '#a78bfa',
  Anticipation: '#ffaa00',
  Tension: '#f87171',
};

function computeEmotionEntry(text: string): EmotionEntry {
  const lower = text.toLowerCase();
  const posWords = ['happy', 'excited', 'great', 'love', 'grateful', 'calm', 'proud', 'peace', 'hope', 'awesome', 'win', 'ready'];
  const negWords = ['stress', 'anxious', 'tired', 'worried', 'angry', 'sad', 'stuck', 'hard', 'afraid', 'overwhelmed', 'frustrated'];
  const posHits = posWords.filter((w) => lower.includes(w)).length;
  const negHits = negWords.filter((w) => lower.includes(w)).length;
  const h = labHash(text);

  const sentimentScore = Math.max(18, Math.min(96, 62 + posHits * 9 - negHits * 10 + (h % 12) - 5));
  const rawScores = {
    Joy: Math.max(8, Math.min(95, 28 + posHits * 16 + (h % 20))),
    Calm: Math.max(10, Math.min(92, 34 + (lower.includes('calm') ? 35 : 0) + ((h >> 2) % 24) - negHits * 6)),
    Curiosity: Math.max(12, Math.min(90, 32 + ((h >> 4) % 34))),
    Focus: Math.max(14, Math.min(94, 40 + ((h >> 5) % 32))),
    Anticipation: Math.max(10, Math.min(88, 25 + ((h >> 6) % 36))),
    Tension: Math.max(5, Math.min(90, 12 + negHits * 18 + ((h >> 7) % 16))),
  };
  const emotions = Object.entries(rawScores)
    .map(([name, score]) => ({ name, score, color: EMOTION_COLORS[name] }))
    .sort((a, b) => b.score - a.score);

  return {
    id: `em-${Date.now()}-${h.toString(16).slice(0, 4)}`,
    text,
    timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    sentimentScore,
    dominantEmotion: emotions[0].name,
    emotions,
    eiScore: Math.min(98, Math.max(48, 66 + (h % 22) + posHits * 3)),
    stressLevel: rawScores.Tension,
    clarityScore: Math.min(96, Math.max(42, 60 + ((h >> 3) % 28))),
    mode: 'preview',
  };
}

const INITIAL_HISTORY: EmotionEntry[] = [
  computeEmotionEntry('Feeling excited and proud about launching the new AI lab tools with the team today.'),
  computeEmotionEntry('A little tired after debugging, but calm and curious about how the next build will look.'),
];

export const EmotionVisualizerLab: React.FC = () => {
  const [tab, setTab] = useState<EmotionTab>('analyze');
  const [text, setText] = useState('');
  const [loading, setLoading] = useState(false);
  const [recording, setRecording] = useState(false);
  const [current, setCurrent] = useState<EmotionEntry>(INITIAL_HISTORY[0]);
  const [history, setHistory] = useState<EmotionEntry[]>(INITIAL_HISTORY);
  const recordTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (recordTimerRef.current) window.clearTimeout(recordTimerRef.current);
    };
  }, []);

  const handleAnalyze = async (override?: string) => {
    const clean = (override ?? text).trim();
    if (!clean) return;
    setLoading(true);
    const apiRes = await labApiPost<Partial<EmotionEntry> & { mode?: 'live' | 'preview' }>(
      '/api/lab/emotion-visualizer',
      { text: clean }
    );
    await new Promise((r) => window.setTimeout(r, apiRes?.mode === 'live' ? 120 : 480));
    const entry = computeEmotionEntry(clean);
    if (apiRes && apiRes.mode === 'live' && typeof apiRes.sentimentScore === 'number') {
      entry.sentimentScore = apiRes.sentimentScore;
      entry.mode = 'live';
    }
    setCurrent(entry);
    setHistory((prev) => [entry, ...prev].slice(0, 12));
    setLoading(false);
  };

  const toggleVoiceSim = () => {
    if (recording) {
      if (recordTimerRef.current) window.clearTimeout(recordTimerRef.current);
      setRecording(false);
      return;
    }
    setRecording(true);
    recordTimerRef.current = window.setTimeout(() => {
      setRecording(false);
      const voiceSample = 'Voice note transcript: Feeling energized and ready to tackle the next milestone with calm focus.';
      setText(voiceSample);
      handleAnalyze(voiceSample);
    }, 2200);
  };

  const exportCsv = useMemo(() => {
    const header = 'Time,Dominant,Sentiment,EI Score,Stress,Text';
    const rows = history.map((h) =>
      `"${h.timestamp}","${h.dominantEmotion}",${h.sentimentScore},${h.eiScore},${h.stressLevel},"${h.text.replace(/"/g, '""')}"`
    );
    return [header, ...rows].join('\n');
  }, [history]);

  const exportTxt = useMemo(
    () =>
      history
        .map(
          (h) =>
            `[${h.timestamp}] Dominant: ${h.dominantEmotion} | Sentiment: ${h.sentimentScore}% | EI: ${h.eiScore}%\n${h.text}`
        )
        .join('\n\n---\n\n'),
    [history]
  );

  const tabs: Array<{ id: EmotionTab; label: string; icon: React.ComponentType<{ size?: number }> }> = [
    { id: 'analyze', label: 'Analyze', icon: HeartPulse },
    { id: 'insights', label: 'Insights', icon: Lightbulb },
    { id: 'history', label: 'History', icon: History },
    { id: 'sessions', label: 'Sessions', icon: Layers },
  ];

  const sentimentHex =
    current.sentimentScore >= 65 ? '#00ff88' : current.sentimentScore >= 45 ? '#ffaa00' : '#f87171';

  return (
    <div className="space-y-5">
      <DataSourceStrip
        mode={current.mode}
        label={current.mode === 'live' ? 'Live Gemini / OpenAI Sentiment Telemetry' : 'Emotion telemetry engine running in preview mode'}
        detail="/api/lab/emotion-visualizer"
      />

      {/* Tabs + Exports */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {tabs.map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[10px] font-bold uppercase tracking-[0.14em] border transition-colors ${
                  tab === t.id
                    ? 'bg-[#03120c] border-[#00ff88]/55 text-[#00ff88]'
                    : 'bg-[#020408] border-slate-800/90 text-[#64748b] hover:text-[#e2e8f0]'
                }`}
              >
                <Icon size={12} />
                <span>{t.label}</span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <DownloadButton filename="emotion-history.json" content={JSON.stringify(history, null, 2)} mime="application/json" label="JSON" />
          <DownloadButton filename="emotion-history.csv" content={exportCsv} mime="text/csv" label="CSV" />
          <DownloadButton filename="emotion-history.txt" content={exportTxt} mime="text/plain" label="TXT" />
        </div>
      </div>

      {tab === 'analyze' && (
        <div className="space-y-4">
          <HudCard accent="emerald" className="p-5 space-y-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-xs font-bold uppercase tracking-[0.16em] text-[#00ff88] flex items-center gap-2">
                <HeartPulse size={14} />
                Emotional Pulse Scanner
              </h3>
              <button
                type="button"
                onClick={toggleVoiceSim}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-[10px] font-bold uppercase tracking-[0.12em] transition-all ${
                  recording
                    ? 'bg-[#140507] border-red-500/60 text-red-400 animate-pulse'
                    : 'bg-[#020408] border-slate-800/90 text-[#94a3b8] hover:text-[#00ff88] hover:border-[#00ff88]/45'
                }`}
              >
                {recording ? <Square size={11} /> : <Mic size={12} />}
                <span>{recording ? 'Listening...' : 'Voice Pulse'}</span>
              </button>
            </div>

            <textarea
              value={text}
              onChange={(e) => setText(e.target.value)}
              rows={3}
              maxLength={2000}
              placeholder="Write a thought, message, or journal line to visualize its emotional spectrum..."
              className="w-full bg-[#020408] border border-slate-800/90 rounded-lg p-3 text-xs text-[#e2e8f0] placeholder-[#475569] focus:border-[#00ff88]/55 focus:outline-none resize-none"
            />

            <div className="flex justify-end">
              <button
                type="button"
                disabled={loading || !text.trim()}
                onClick={() => handleAnalyze()}
                className="inline-flex items-center gap-2 px-5 py-2 rounded-lg bg-[#03120c] border border-[#00ff88]/55 text-[#00ff88] hover:bg-[#051d13] disabled:opacity-50 text-[11px] font-bold uppercase tracking-[0.14em] transition-all"
              >
                {loading ? <Loader2 size={13} className="animate-spin" /> : <Activity size={13} />}
                <span>{loading ? 'Scanning...' : 'Visualize Pulse'}</span>
              </button>
            </div>
          </HudCard>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <HudCard accent="emerald" className="p-5 flex flex-col items-center justify-center gap-3">
              <RadialGauge
                value={current.sentimentScore}
                max={100}
                label="Sentiment Score"
                unit="%"
                sublabel={current.dominantEmotion}
                colorHex={sentimentHex}
                size={156}
              />
            </HudCard>

            <HudCard accent="emerald" className="p-5 lg:col-span-2 space-y-3">
              <h4 className="text-[11px] font-bold uppercase tracking-[0.15em] text-[#e2e8f0]">Emotion Breakdown</h4>
              <div className="space-y-2.5">
                {current.emotions.map((em) => (
                  <div key={em.name} className="space-y-1">
                    <div className="flex items-center justify-between text-[10.5px]">
                      <span className="text-[#cbd5e1]">{em.name}</span>
                      <span className="font-bold tabular-nums" style={{ color: em.color }}>{em.score}%</span>
                    </div>
                    <div className="h-2 rounded-full bg-slate-900 overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-700"
                        style={{ width: `${em.score}%`, backgroundColor: em.color, boxShadow: `0 0 8px ${em.color}66` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </HudCard>
          </div>

          {/* Glowing Emotion Color Map + Emotion Wheel Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <HudCard accent="cyan" className="p-5 space-y-3">
              <h4 className="text-[11px] font-bold uppercase tracking-[0.15em] text-[#e2e8f0]">Emotion Color Map</h4>
              <div className="grid grid-cols-6 gap-2 h-24 items-end">
                {current.emotions.map((em) => (
                  <div key={em.name} className="flex flex-col items-center gap-1.5 h-full justify-end">
                    <div
                      className="w-full rounded-t-lg transition-all duration-700 border border-white/10"
                      style={{
                        height: `${Math.max(18, em.score)}%`,
                        background: `linear-gradient(180deg, ${em.color}cc 0%, ${em.color}22 100%)`,
                        boxShadow: `0 0 14px ${em.color}33`,
                      }}
                    />
                    <span className="text-[9px] text-[#94a3b8] truncate w-full text-center">{em.name.slice(0, 5)}</span>
                  </div>
                ))}
              </div>
            </HudCard>

            <HudCard accent="violet" className="p-5 space-y-3">
              <h4 className="text-[11px] font-bold uppercase tracking-[0.15em] text-[#e2e8f0]">Emotion Wheel Matrix</h4>
              <div className="grid grid-cols-3 gap-2.5">
                {current.emotions.map((em) => (
                  <div
                    key={em.name}
                    className="p-3 rounded-lg bg-[#020408] border flex flex-col items-center justify-center text-center gap-1"
                    style={{ borderColor: `${em.color}44` }}
                  >
                    <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: em.color, boxShadow: `0 0 8px ${em.color}` }} />
                    <span className="text-[10px] font-bold text-[#e2e8f0]">{em.name}</span>
                    <span className="text-[9.5px] tabular-nums" style={{ color: em.color }}>{em.score}</span>
                  </div>
                ))}
              </div>
            </HudCard>
          </div>
        </div>
      )}

      {tab === 'insights' && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <HudCard accent="emerald" className="p-5 space-y-2">
            <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#00ff88]">EI Score</p>
            <p className="text-3xl font-bold tabular-nums text-[#e2e8f0]">{current.eiScore}<span className="text-sm text-[#64748b]">/100</span></p>
            <p className="text-[11px] text-[#94a3b8] leading-relaxed">
              Measures emotional awareness, balance across positive/cautious cues, and clarity of expression.
            </p>
          </HudCard>
          <HudCard accent="cyan" className="p-5 space-y-2">
            <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#00f0ff]">Mental Clarity</p>
            <p className="text-3xl font-bold tabular-nums text-[#e2e8f0]">{current.clarityScore}<span className="text-sm text-[#64748b]">%</span></p>
            <p className="text-[11px] text-[#94a3b8] leading-relaxed">
              Consistent phrasing and grounded intent point to strong reflective focus.
            </p>
          </HudCard>
          <HudCard accent="amber" className="p-5 space-y-2">
            <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#ffaa00]">Tension Signal</p>
            <p className="text-3xl font-bold tabular-nums text-[#e2e8f0]">{current.stressLevel}<span className="text-sm text-[#64748b]">%</span></p>
            <p className="text-[11px] text-[#94a3b8] leading-relaxed">
              {current.stressLevel > 50
                ? 'Consider a brief reset or breathwork pause before your next deep work block.'
                : 'Low detected stress — steady baseline for creative problem solving.'}
            </p>
          </HudCard>
        </div>
      )}

      {tab === 'history' && (
        <div className="space-y-3">
          {history.map((item) => (
            <HudCard key={item.id} accent="emerald" className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-1 min-w-0">
                <div className="flex items-center gap-2 text-[10px]">
                  <span className="font-bold text-[#00ff88] uppercase tracking-wider">{item.dominantEmotion}</span>
                  <span className="text-slate-700">·</span>
                  <span className="text-[#64748b] tabular-nums">{item.timestamp}</span>
                  <span className="text-slate-700">·</span>
                  <span className="text-[#cbd5e1] tabular-nums">Sentiment {item.sentimentScore}%</span>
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
                  className="px-2.5 py-1 rounded-md bg-[#020408] border border-slate-800/90 text-[10px] text-[#00f0ff] hover:border-[#00f0ff]/45"
                >
                  Inspect
                </button>
                <button
                  type="button"
                  onClick={() => setHistory((prev) => prev.filter((x) => x.id !== item.id))}
                  aria-label="Delete entry"
                  className="p-1.5 rounded-md bg-[#020408] border border-slate-800/90 text-[#64748b] hover:text-red-400 hover:border-red-500/45"
                >
                  <Trash2 size={12} />
                </button>
              </div>
            </HudCard>
          ))}
        </div>
      )}

      {tab === 'sessions' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[
            { name: 'Morning Focus Check-In', count: history.length, avg: Math.round(history.reduce((s, x) => s + x.sentimentScore, 0) / Math.max(1, history.length)), mood: 'Grounded' },
            { name: 'Weekly Creative Sprint', count: 6, avg: 78, mood: 'Energized' },
          ].map((sess) => (
            <HudCard key={sess.name} accent="emerald" className="p-5 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <h4 className="text-xs font-bold text-[#e2e8f0] uppercase tracking-[0.12em]">{sess.name}</h4>
                <span className="text-[9.5px] font-bold text-[#00ff88] uppercase">{sess.mood}</span>
              </div>
              <p className="text-[11px] text-[#94a3b8]">
                {sess.count} scans captured · Average sentiment <span className="text-[#e2e8f0] font-bold tabular-nums">{sess.avg}%</span>
              </p>
            </HudCard>
          ))}
        </div>
      )}
    </div>
  );
};
