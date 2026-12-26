import React, { useState } from 'react';
import {
  Scale,
  Swords,
  Sparkles,
  Loader2,
  ThumbsUp,
  Trophy,
  History,
  Cpu,
  Clock,
  Check,
} from 'lucide-react';
import { HudCard, CopyButton, DataSourceStrip, ApiErrorCard } from '../tools/toolComponents';
import { labApiPost } from './labTypes';
import type { ApiErrorStatus } from '../tools/toolTypes';

interface LabFailureState {
  status: ApiErrorStatus;
  message: string;
  missingEnv?: string[];
}

// ─────────────────────────────────────────────────────────────────────────────
// 1. AI Debate Arena (/lab/debate-arena)
// ─────────────────────────────────────────────────────────────────────────────
const DEBATE_TOPICS = [
  'Should open-weight AI models have the same deployment limits as proprietary models?',
  'Will remote-first engineering teams permanently outperform in-office teams?',
  'Should smart glasses replace smartphones within the next decade?',
];

interface DebateRound {
  id: string;
  topic: string;
  novaArg: string;
  novaMs: number;
  blazeArg: string;
  blazeMs: number;
  userVote: 'nova' | 'blaze' | null;
}

export const DebateArenaLab: React.FC = () => {
  const [topicInput, setTopicInput] = useState('');
  const [lastTopic, setLastTopic] = useState('');
  const [loading, setLoading] = useState(false);
  const [apiError, setApiError] = useState<LabFailureState | null>(null);
  const [debates, setDebates] = useState<DebateRound[]>([]);

  const active = debates[0] || null;

  const startDebate = async (override?: string) => {
    const clean = (override ?? topicInput).trim();
    if (!clean) return;
    setLastTopic(clean);
    setTopicInput('');
    setApiError(null);
    setLoading(true);

    const t0 = performance.now();
    const resp = await labApiPost<{ novaArg?: string; blazeArg?: string }>(
      '/api/lab/debate-arena',
      { topic: clean }
    );
    const elapsedMs = Math.round(performance.now() - t0);

    if (!resp.ok) {
      setApiError({ status: resp.status, message: resp.error, missingEnv: resp.missingEnv });
      setLoading(false);
      return;
    }
    if (!resp.data.novaArg || !resp.data.blazeArg) {
      setApiError({
        status: 'LIVE_API_ERROR',
        message: 'Debate arena responded without both arguments.',
      });
      setLoading(false);
      return;
    }

    const round: DebateRound = {
      id: `deb-${Date.now()}`,
      topic: clean,
      novaArg: resp.data.novaArg,
      novaMs: elapsedMs,
      blazeArg: resp.data.blazeArg,
      blazeMs: elapsedMs,
      userVote: null,
    };
    setDebates((prev) => [round, ...prev].slice(0, 6));
    setLoading(false);
  };

  const castVote = (id: string, side: 'nova' | 'blaze') => {
    setDebates((prev) => prev.map((d) => (d.id === id ? { ...d, userVote: side } : d)));
  };

  return (
    <div className="space-y-5">
      <DataSourceStrip
        mode={apiError ? (apiError.status === 'MISSING_ENV' ? 'missing_env' : 'unavailable') : 'live'}
        label={
          apiError
            ? apiError.status === 'MISSING_ENV'
              ? 'Requires both GEMINI_API_KEY and OPENAI_API_KEY'
              : 'Debate Arena endpoint unavailable'
            : 'Live Gemini (Nova PRO) vs OpenAI (Blaze CON) Debate Arena'
        }
        detail="/api/lab/debate-arena"
      />

      <HudCard accent="amber" className="p-5 space-y-3.5">
        <h3 className="text-xs font-bold uppercase tracking-[0.16em] text-[#ffaa00] flex items-center gap-2">
          <Scale size={14} />
          Debate Topic
        </h3>

        <div className="flex flex-col sm:flex-row gap-2.5">
          <input
            type="text"
            value={topicInput}
            onChange={(e) => setTopicInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && startDebate()}
            placeholder="Propose a topic for Nova (Gemini) vs Blaze (OpenAI)..."
            maxLength={180}
            className="flex-1 bg-[#020408] border border-slate-800/90 rounded-lg px-3.5 py-2.5 text-xs text-[#e2e8f0] placeholder-[#475569] focus:border-[#ffaa00]/60 focus:outline-none"
          />
          <button
            type="button"
            disabled={loading || !topicInput.trim()}
            onClick={() => startDebate()}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-[#120c02] border border-[#ffaa00]/55 text-[#ffaa00] hover:bg-[#1f1404] disabled:opacity-50 text-[11px] font-bold uppercase tracking-[0.14em] transition-all shrink-0"
          >
            {loading ? <Loader2 size={14} className="animate-spin" /> : <Sparkles size={14} />}
            <span>{loading ? 'Staging...' : 'Start Clash'}</span>
          </button>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {DEBATE_TOPICS.map((t, i) => (
            <button
              key={t}
              type="button"
              onClick={() => startDebate(t)}
              className="text-[10px] px-2.5 py-1 rounded-md bg-[#020408] border border-slate-800/85 text-[#94a3b8] hover:text-[#ffaa00] hover:border-[#ffaa00]/40 transition-colors"
            >
              Topic #{i + 1}
            </button>
          ))}
        </div>
      </HudCard>

      {apiError && (
        <ApiErrorCard
          status={apiError.status}
          message={apiError.message}
          missingEnv={apiError.missingEnv}
          endpoint="/api/lab/debate-arena"
          loading={loading}
          onRetry={lastTopic ? () => startDebate(lastTopic) : undefined}
        />
      )}

      {!active && !loading && !apiError && (
        <HudCard accent="amber" className="p-8 text-center space-y-3">
          <Scale size={28} className="mx-auto text-[#ffaa00]/70" />
          <p className="text-xs text-[#cbd5e1]">
            Enter a debate topic or pick a preset above to run a live Gemini vs OpenAI clash.
          </p>
        </HudCard>
      )}

      {active && (
        <HudCard accent="amber" className="p-5 space-y-4">
          <div className="space-y-1.5">
            <p className="text-[9.5px] font-bold uppercase tracking-[0.18em] text-[#64748b]">Now Debating</p>
            <h4 className="text-sm sm:text-base font-bold text-[#e2e8f0] leading-snug">{active.topic}</h4>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-4 rounded-xl bg-[#031018]/90 border border-[#00f0ff]/35 space-y-3 flex flex-col justify-between">
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <span className="text-xs font-bold text-[#00f0ff] uppercase tracking-[0.12em]">Nova · PRO</span>
                    <span className="block text-[9.5px] text-[#64748b]">Gemini</span>
                  </div>
                  <span className="text-[9.5px] text-[#94a3b8] inline-flex items-center gap-1 tabular-nums">
                    <Clock size={11} />
                    {active.novaMs} ms
                  </span>
                </div>
                <p className="text-xs text-[#cbd5e1] leading-relaxed">{active.novaArg}</p>
              </div>
              <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#00f0ff]/15">
                <button
                  type="button"
                  onClick={() => castVote(active.id, 'nova')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-[10px] font-bold uppercase tracking-wider transition-all ${
                    active.userVote === 'nova'
                      ? 'bg-[#00f0ff]/20 border-[#00f0ff] text-[#00f0ff]'
                      : 'bg-[#020408] border-slate-800/90 text-[#94a3b8] hover:text-[#00f0ff] hover:border-[#00f0ff]/45'
                  }`}
                >
                  {active.userVote === 'nova' ? <Check size={12} /> : <ThumbsUp size={12} />}
                  <span>{active.userVote === 'nova' ? 'Picked Nova' : 'Pick Nova'}</span>
                </button>
                <CopyButton compact value={active.novaArg} label="Copy" />
              </div>
            </div>

            <div className="p-4 rounded-xl bg-[#140507]/85 border border-amber-400/35 space-y-3 flex flex-col justify-between">
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <span className="text-xs font-bold text-[#ffaa00] uppercase tracking-[0.12em]">Blaze · CON</span>
                    <span className="block text-[9.5px] text-[#64748b]">OpenAI</span>
                  </div>
                  <span className="text-[9.5px] text-[#94a3b8] inline-flex items-center gap-1 tabular-nums">
                    <Clock size={11} />
                    {active.blazeMs} ms
                  </span>
                </div>
                <p className="text-xs text-[#cbd5e1] leading-relaxed">{active.blazeArg}</p>
              </div>
              <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#ffaa00]/15">
                <button
                  type="button"
                  onClick={() => castVote(active.id, 'blaze')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-[10px] font-bold uppercase tracking-wider transition-all ${
                    active.userVote === 'blaze'
                      ? 'bg-[#ffaa00]/20 border-[#ffaa00] text-[#ffaa00]'
                      : 'bg-[#020408] border-slate-800/90 text-[#94a3b8] hover:text-[#ffaa00] hover:border-[#ffaa00]/45'
                  }`}
                >
                  {active.userVote === 'blaze' ? <Check size={12} /> : <ThumbsUp size={12} />}
                  <span>{active.userVote === 'blaze' ? 'Picked Blaze' : 'Pick Blaze'}</span>
                </button>
                <CopyButton compact value={active.blazeArg} label="Copy" />
              </div>
            </div>
          </div>
        </HudCard>
      )}
    </div>
  );
};

// ─────────────────────────────────────────────────────────────────────────────
// 2. AI Battle Arena (/lab/battle-arena)
// ─────────────────────────────────────────────────────────────────────────────
type BattleTab = 'battle' | 'agents' | 'history';

interface Fighter {
  id: 'alpha' | 'quantum' | 'nova' | 'pulse';
  name: string;
  provider: 'OpenAI' | 'Gemini';
  color: string;
}

const FIGHTERS: Fighter[] = [
  { id: 'alpha', name: 'Alpha', provider: 'OpenAI', color: '#00ff88' },
  { id: 'quantum', name: 'Quantum', provider: 'Gemini', color: '#00f0ff' },
  { id: 'nova', name: 'Nova', provider: 'Gemini', color: '#a78bfa' },
  { id: 'pulse', name: 'Pulse', provider: 'OpenAI', color: '#ffaa00' },
];

interface BattleRecord {
  id: string;
  prompt: string;
  round: number;
  leftId: Fighter['id'];
  rightId: Fighter['id'];
  leftOutput: string;
  rightOutput: string;
  elapsedMs: number;
  winnerId: Fighter['id'] | null;
}

export const BattleArenaLab: React.FC = () => {
  const [tab, setTab] = useState<BattleTab>('battle');
  const [leftId, setLeftId] = useState<Fighter['id']>('alpha');
  const [rightId, setRightId] = useState<Fighter['id']>('quantum');
  const [prompt, setPrompt] = useState('');
  const [lastPrompt, setLastPrompt] = useState('');
  const [round, setRound] = useState(1);
  const [loading, setLoading] = useState(false);
  const [apiError, setApiError] = useState<LabFailureState | null>(null);
  const [history, setHistory] = useState<BattleRecord[]>([]);

  const current = history[0] || null;
  const leftFighter = FIGHTERS.find((f) => f.id === leftId) || FIGHTERS[0];
  const rightFighter = FIGHTERS.find((f) => f.id === rightId) || FIGHTERS[1];

  const runRound = async (overridePrompt?: string) => {
    const clean = (overridePrompt ?? prompt).trim();
    if (!clean) return;
    setLastPrompt(clean);
    setApiError(null);
    setLoading(true);
    const t0 = performance.now();
    const resp = await labApiPost<{ leftOutput?: string; rightOutput?: string }>(
      '/api/lab/battle-arena',
      { prompt: clean, round, leftId, rightId }
    );
    const elapsedMs = Math.round(performance.now() - t0);
    if (!resp.ok) {
      setApiError({ status: resp.status, message: resp.error, missingEnv: resp.missingEnv });
      setLoading(false);
      return;
    }
    if (!resp.data.leftOutput || !resp.data.rightOutput) {
      setApiError({
        status: 'LIVE_API_ERROR',
        message: 'Battle arena responded without both model outputs.',
      });
      setLoading(false);
      return;
    }

    const rec: BattleRecord = {
      id: `bt-${Date.now()}`,
      prompt: clean,
      round,
      leftId,
      rightId,
      leftOutput: resp.data.leftOutput,
      rightOutput: resp.data.rightOutput,
      elapsedMs,
      winnerId: null,
    };
    setHistory((prev) => [rec, ...prev].slice(0, 10));
    setRound((prev) => (prev >= 3 ? 1 : prev + 1));
    setPrompt('');
    setLoading(false);
  };

  const voteWinner = (battleId: string, winnerId: Fighter['id']) => {
    setHistory((prev) => prev.map((b) => (b.id === battleId && !b.winnerId ? { ...b, winnerId } : b)));
  };

  const tabs: Array<{ id: BattleTab; label: string; icon: React.ComponentType<{ size?: number }> }> = [
    { id: 'battle', label: 'Battle', icon: Swords },
    { id: 'agents', label: 'Roster', icon: Cpu },
    { id: 'history', label: `History (${history.length})`, icon: History },
  ];

  return (
    <div className="space-y-5">
      <DataSourceStrip
        mode={apiError ? (apiError.status === 'MISSING_ENV' ? 'missing_env' : 'unavailable') : 'live'}
        label={
          apiError
            ? apiError.status === 'MISSING_ENV'
              ? 'Requires both GEMINI_API_KEY and OPENAI_API_KEY'
              : 'Battle Arena endpoint unavailable'
            : 'Live OpenAI vs Gemini Head-to-Head Showdown'
        }
        detail="/api/lab/battle-arena"
      />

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
                  ? 'bg-[#120c02] border-[#ffaa00]/55 text-[#ffaa00]'
                  : 'bg-[#020408] border-slate-800/90 text-[#64748b] hover:text-[#e2e8f0]'
              }`}
            >
              <Icon size={12} />
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>

      {tab === 'battle' && (
        <div className="space-y-4">
          <HudCard accent="amber" className="p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                {[1, 2, 3].map((r) => (
                  <span
                    key={r}
                    className={`px-2.5 py-1 rounded-md border text-[9.5px] font-bold uppercase tracking-widest ${
                      (current ? current.round : round) === r
                        ? 'bg-[#120c02] border-[#ffaa00] text-[#ffaa00]'
                        : 'bg-[#020408] border-slate-800/90 text-[#64748b]'
                    }`}
                  >
                    Round {r}
                  </span>
                ))}
              </div>
              <span className="text-[10px] text-[#94a3b8] uppercase tracking-wider">OpenAI &amp; Gemini Roster</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="space-y-1">
                <span className="text-[9.5px] font-bold uppercase tracking-wider text-[#94a3b8]">Corner A</span>
                <select
                  value={leftId}
                  onChange={(e) => {
                    const next = e.target.value as Fighter['id'];
                    setLeftId(next);
                    if (next === rightId) {
                      setRightId(FIGHTERS.find((f) => f.id !== next)!.id);
                    }
                  }}
                  className="w-full bg-[#020408] border border-slate-800/90 rounded-lg px-3 py-2 text-xs text-[#e2e8f0] focus:border-[#00f0ff]/55 focus:outline-none"
                >
                  {FIGHTERS.map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.name} — {f.provider}
                    </option>
                  ))}
                </select>
              </label>
              <label className="space-y-1">
                <span className="text-[9.5px] font-bold uppercase tracking-wider text-[#94a3b8]">Corner B</span>
                <select
                  value={rightId}
                  onChange={(e) => {
                    const next = e.target.value as Fighter['id'];
                    setRightId(next);
                    if (next === leftId) {
                      setLeftId(FIGHTERS.find((f) => f.id !== next)!.id);
                    }
                  }}
                  className="w-full bg-[#020408] border border-slate-800/90 rounded-lg px-3 py-2 text-xs text-[#e2e8f0] focus:border-[#ffaa00]/55 focus:outline-none"
                >
                  {FIGHTERS.map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.name} — {f.provider}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <div className="flex flex-col sm:flex-row gap-2.5">
              <input
                type="text"
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && runRound()}
                placeholder={`Challenge ${leftFighter.name} vs ${rightFighter.name} with a prompt...`}
                maxLength={220}
                className="flex-1 bg-[#020408] border border-slate-800/90 rounded-lg px-3.5 py-2.5 text-xs text-[#e2e8f0] placeholder-[#475569] focus:border-[#ffaa00]/60 focus:outline-none"
              />
              <button
                type="button"
                disabled={loading || !prompt.trim()}
                onClick={() => runRound()}
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-[#120c02] border border-[#ffaa00]/55 text-[#ffaa00] hover:bg-[#1f1404] disabled:opacity-50 text-[11px] font-bold uppercase tracking-[0.14em] shrink-0"
              >
                {loading ? <Loader2 size={14} className="animate-spin" /> : <Swords size={14} />}
                <span>{loading ? 'Fighting...' : 'Launch Round'}</span>
              </button>
            </div>
          </HudCard>

          {apiError && (
            <ApiErrorCard
              status={apiError.status}
              message={apiError.message}
              missingEnv={apiError.missingEnv}
              endpoint="/api/lab/battle-arena"
              loading={loading}
              onRetry={lastPrompt ? () => runRound(lastPrompt) : undefined}
            />
          )}

          {!current && !loading && !apiError && (
            <HudCard accent="amber" className="p-8 text-center space-y-3">
              <Swords size={28} className="mx-auto text-[#ffaa00]/70" />
              <p className="text-xs text-[#cbd5e1]">
                Enter a challenge prompt above to launch a live OpenAI vs Gemini round.
              </p>
            </HudCard>
          )}

          {current && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {[
                { id: current.leftId, output: current.leftOutput },
                { id: current.rightId, output: current.rightOutput },
              ].map((side) => {
                const f = FIGHTERS.find((x) => x.id === side.id) || FIGHTERS[0];
                const isWinner = current.winnerId === f.id;
                return (
                  <HudCard
                    key={f.id}
                    accent={f.provider === 'Gemini' ? 'cyan' : 'emerald'}
                    className={`p-5 flex flex-col justify-between gap-4 ${isWinner ? 'ring-1 ring-[#00ff88]/70' : ''}`}
                  >
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <div>
                          <span className="text-xs font-bold uppercase tracking-[0.12em]" style={{ color: f.color }}>
                            {f.name}
                          </span>
                          <span className="block text-[9.5px] text-[#64748b]">{f.provider}</span>
                        </div>
                        <span className="text-[9.5px] text-[#94a3b8] tabular-nums">{current.elapsedMs} ms RTT</span>
                      </div>
                      <p className="text-xs text-[#cbd5e1] leading-relaxed">{side.output}</p>
                    </div>

                    <button
                      type="button"
                      disabled={Boolean(current.winnerId)}
                      onClick={() => voteWinner(current.id, f.id)}
                      className={`inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg border text-[10.5px] font-bold uppercase tracking-[0.14em] transition-all ${
                        isWinner
                          ? 'bg-[#03120c] border-[#00ff88] text-[#00ff88]'
                          : 'bg-[#020408] border-slate-800/90 text-[#cbd5e1] hover:border-[#ffaa00]/55 hover:text-[#ffaa00] disabled:opacity-45'
                      }`}
                    >
                      <Trophy size={13} />
                      <span>{isWinner ? 'Round Winner' : `Crown ${f.name}`}</span>
                    </button>
                  </HudCard>
                );
              })}
            </div>
          )}
        </div>
      )}

      {tab === 'agents' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {FIGHTERS.map((f) => (
            <HudCard key={f.id} accent={f.provider === 'Gemini' ? 'cyan' : 'emerald'} className="p-5 space-y-1.5">
              <h4 className="text-sm font-bold uppercase tracking-[0.1em]" style={{ color: f.color }}>{f.name}</h4>
              <p className="text-[11px] text-[#94a3b8]">Provider: {f.provider}</p>
              <p className="text-[10px] text-[#64748b]">Uses the active Cloudflare model configured for {f.provider}.</p>
            </HudCard>
          ))}
        </div>
      )}

      {tab === 'history' && (
        <div className="space-y-3">
          {history.length === 0 ? (
            <HudCard accent="amber" className="p-8 text-center">
              <p className="text-xs text-[#94a3b8]">No live rounds run in this session yet.</p>
            </HudCard>
          ) : (
            history.map((b) => {
              const w = b.winnerId ? FIGHTERS.find((x) => x.id === b.winnerId) : null;
              return (
                <HudCard key={b.id} accent="amber" className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="space-y-1 min-w-0">
                    <p className="text-[10px] text-[#ffaa00] font-bold uppercase tracking-wider">Round {b.round} · {b.elapsedMs} ms</p>
                    <p className="text-xs text-[#e2e8f0] truncate">{b.prompt}</p>
                  </div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[#00ff88] shrink-0">
                    {w ? `Winner: ${w.name}` : 'Unjudged'}
                  </span>
                </HudCard>
              );
            })
          )}
        </div>
      )}
    </div>
  );
};
