import React, { useState, useMemo } from 'react';
import {
  Scale,
  Swords,
  Sparkles,
  Loader2,
  ThumbsUp,
  Trophy,
  Users,
  History,
  Zap,
  Cpu,
  Clock,
  Check,
} from 'lucide-react';
import { HudCard, CopyButton, DataSourceStrip } from '../tools/toolComponents';
import { labHash, labApiPost } from './labTypes';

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
  viewers: number;
  novaArg: string;
  novaMs: number;
  blazeArg: string;
  blazeMs: number;
  novaVotes: number;
  blazeVotes: number;
  userVote: 'nova' | 'blaze' | null;
  mode: 'live' | 'preview';
}

function buildMockDebate(topic: string): DebateRound {
  const h = labHash(topic);
  const novaVotes = 38 + (h % 45);
  const blazeVotes = 34 + ((h >> 3) % 45);
  return {
    id: `deb-${Date.now()}-${h.toString(16).slice(0, 4)}`,
    topic,
    viewers: 180 + (h % 140),
    novaArg: `Advancing "${topic}" unlocks measurable upside: faster iteration cycles, broader accessibility, and transparent peer verification. When guardrails focus on clear outcomes rather than blanket friction, smaller teams innovate safely and compound benefits across the ecosystem.`,
    novaMs: 620 + (h % 340),
    blazeArg: `Rushing forward on "${topic}" overlooks second-order risks—coordination failures, uneven accountability, and brittle edge cases that scale faster than oversight. Sustainable progress demands measured rollout checkpoints and enforceable standards before universal adoption.`,
    blazeMs: 680 + ((h >> 2) % 360),
    novaVotes,
    blazeVotes,
    userVote: null,
    mode: 'preview',
  };
}

export const DebateArenaLab: React.FC = () => {
  const [topicInput, setTopicInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [debates, setDebates] = useState<DebateRound[]>(() => [buildMockDebate(DEBATE_TOPICS[0])]);

  const active = debates[0];

  const startDebate = async (override?: string) => {
    const clean = (override ?? topicInput).trim();
    if (!clean) return;
    setTopicInput('');
    setLoading(true);

    const apiRes = await labApiPost<Partial<DebateRound> & { mode?: 'live' | 'preview' }>(
      '/api/lab/debate-arena',
      { topic: clean }
    );
    await new Promise((r) => window.setTimeout(r, apiRes?.mode === 'live' ? 140 : 650));

    const round = buildMockDebate(clean);
    if (apiRes && apiRes.mode === 'live' && apiRes.novaArg && apiRes.blazeArg) {
      round.novaArg = apiRes.novaArg;
      round.blazeArg = apiRes.blazeArg;
      round.mode = 'live';
    }
    setDebates((prev) => [round, ...prev].slice(0, 6));
    setLoading(false);
  };

  const castVote = (id: string, side: 'nova' | 'blaze') => {
    setDebates((prev) =>
      prev.map((d) => {
        if (d.id !== id || d.userVote === side) return d;
        const nextNova = d.novaVotes + (side === 'nova' ? 1 : 0) - (d.userVote === 'nova' ? 1 : 0);
        const nextBlaze = d.blazeVotes + (side === 'blaze' ? 1 : 0) - (d.userVote === 'blaze' ? 1 : 0);
        return { ...d, novaVotes: nextNova, blazeVotes: nextBlaze, userVote: side };
      })
    );
  };

  const totalVotes = Math.max(1, active.novaVotes + active.blazeVotes);
  const novaPct = Math.round((active.novaVotes / totalVotes) * 100);
  const blazePct = 100 - novaPct;

  return (
    <div className="space-y-5">
      <DataSourceStrip
        mode={active.mode}
        label={active.mode === 'live' ? 'Live Gemini vs OpenAI Debate Arena' : 'Rival debate simulation running in preview mode'}
        detail="/api/lab/debate-arena"
      />

      {/* Topic Submission Bar */}
      <HudCard accent="amber" className="p-5 space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-xs font-bold uppercase tracking-[0.16em] text-[#ffaa00] flex items-center gap-2">
            <Scale size={14} />
            Live Debate Topic
          </h3>
          <div className="flex items-center gap-2 text-[10px]">
            <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded bg-[#140507] border border-red-500/45 text-red-400 font-bold uppercase tracking-wider">
              <span className="w-1.5 h-1.5 rounded-full bg-red-400 animate-pulse" />
              LIVE
            </span>
            <span className="text-[#94a3b8] inline-flex items-center gap-1 tabular-nums">
              <Users size={11} />
              {active.viewers} watching
            </span>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-2.5">
          <input
            type="text"
            value={topicInput}
            onChange={(e) => setTopicInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && startDebate()}
            placeholder="Propose a controversial topic for Nova vs Blaze..."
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
              Prompt #{i + 1}
            </button>
          ))}
        </div>
      </HudCard>

      {/* Active Debate Headline */}
      <HudCard accent="amber" className="p-5 space-y-4">
        <div className="space-y-1.5">
          <p className="text-[9.5px] font-bold uppercase tracking-[0.18em] text-[#64748b]">Now Debating</p>
          <h4 className="text-sm sm:text-base font-bold text-[#e2e8f0] leading-snug">{active.topic}</h4>
        </div>

        {/* Head-to-head Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="p-4 rounded-xl bg-[#031018]/90 border border-[#00f0ff]/35 space-y-3 flex flex-col justify-between">
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <span className="text-xs font-bold text-[#00f0ff] uppercase tracking-[0.12em]">Nova · PRO</span>
                  <span className="block text-[9.5px] text-[#64748b]">Gemini 2.5 Flash</span>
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
                <span>Vote Nova ({active.novaVotes})</span>
              </button>
              <CopyButton compact value={active.novaArg} label="Copy" />
            </div>
          </div>

          <div className="p-4 rounded-xl bg-[#140507]/85 border border-amber-400/35 space-y-3 flex flex-col justify-between">
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <span className="text-xs font-bold text-[#ffaa00] uppercase tracking-[0.12em]">Blaze · CON</span>
                  <span className="block text-[9.5px] text-[#64748b]">OpenAI GPT-4o Mini</span>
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
                <span>Vote Blaze ({active.blazeVotes})</span>
              </button>
              <CopyButton compact value={active.blazeArg} label="Copy" />
            </div>
          </div>
        </div>

        {/* Live Vote Progress Bar */}
        <div className="space-y-1.5 pt-1">
          <div className="flex items-center justify-between text-[10px] font-bold tabular-nums">
            <span className="text-[#00f0ff]">Nova {novaPct}%</span>
            <span className="text-[#64748b]">{totalVotes} total votes</span>
            <span className="text-[#ffaa00]">Blaze {blazePct}%</span>
          </div>
          <div className="h-2.5 rounded-full overflow-hidden bg-slate-900 flex">
            <div className="h-full bg-[#00f0ff] transition-all duration-500" style={{ width: `${novaPct}%` }} />
            <div className="h-full bg-[#ffaa00] transition-all duration-500" style={{ width: `${blazePct}%` }} />
          </div>
        </div>
      </HudCard>
    </div>
  );
};

// ─────────────────────────────────────────────────────────────────────────────
// 2. AI Battle Arena (/lab/battle-arena)
// ─────────────────────────────────────────────────────────────────────────────
type BattleTab = 'battle' | 'agents' | 'leaderboard' | 'history' | 'tournaments';

interface Fighter {
  id: 'alpha' | 'quantum' | 'nova' | 'pulse';
  name: string;
  provider: 'OpenAI' | 'Gemini';
  model: string;
  color: string;
  elo: number;
  wins: number;
  losses: number;
  skills: { reasoning: number; speed: number; creativity: number };
}

const FIGHTERS: Fighter[] = [
  { id: 'alpha', name: 'Alpha', provider: 'OpenAI', model: 'GPT-4o', color: '#00ff88', elo: 1842, wins: 41, losses: 11, skills: { reasoning: 94, speed: 84, creativity: 89 } },
  { id: 'quantum', name: 'Quantum', provider: 'Gemini', model: 'Gemini 2.5 Pro', color: '#00f0ff', elo: 1829, wins: 39, losses: 12, skills: { reasoning: 93, speed: 86, creativity: 91 } },
  { id: 'nova', name: 'Nova', provider: 'Gemini', model: 'Gemini 2.5 Flash', color: '#a78bfa', elo: 1764, wins: 33, losses: 15, skills: { reasoning: 86, speed: 97, creativity: 85 } },
  { id: 'pulse', name: 'Pulse', provider: 'OpenAI', model: 'GPT-4o Mini', color: '#ffaa00', elo: 1748, wins: 31, losses: 17, skills: { reasoning: 84, speed: 95, creativity: 83 } },
];

interface BattleRecord {
  id: string;
  prompt: string;
  round: number;
  leftId: Fighter['id'];
  rightId: Fighter['id'];
  leftOutput: string;
  rightOutput: string;
  leftMs: number;
  rightMs: number;
  leftTokens: number;
  rightTokens: number;
  winnerId: Fighter['id'] | null;
  mode: 'live' | 'preview';
}

function buildMockBattle(prompt: string, round: number, leftId: Fighter['id'], rightId: Fighter['id']): BattleRecord {
  const left = FIGHTERS.find((f) => f.id === leftId) || FIGHTERS[0];
  const right = FIGHTERS.find((f) => f.id === rightId) || FIGHTERS[1];
  const h = labHash(`${prompt}:${round}:${leftId}:${rightId}`);
  return {
    id: `bt-${Date.now()}-${h.toString(16).slice(0, 4)}`,
    prompt,
    round,
    leftId,
    rightId,
    leftOutput: `[${left.name} · ${left.model}] Focused execution plan for "${prompt}": break down the core objective into three measurable checkpoints, validate assumptions quickly with lightweight telemetry, and ship the cleanest high-leverage slice first.`,
    rightOutput: `[${right.name} · ${right.model}] Architectural perspective on "${prompt}": prioritize clarity at system boundaries, pair fast prototyping with automated fallback states, and document the key trade-off so future iterations stay effortless.`,
    leftMs: 420 + (h % 450),
    rightMs: 400 + ((h >> 3) % 480),
    leftTokens: 64 + (h % 42),
    rightTokens: 68 + ((h >> 2) % 44),
    winnerId: null,
    mode: 'preview',
  };
}

export const BattleArenaLab: React.FC = () => {
  const [tab, setTab] = useState<BattleTab>('battle');
  const [leftId, setLeftId] = useState<Fighter['id']>('alpha');
  const [rightId, setRightId] = useState<Fighter['id']>('quantum');
  const [prompt, setPrompt] = useState('');
  const [round, setRound] = useState(1);
  const [loading, setLoading] = useState(false);
  const [history, setHistory] = useState<BattleRecord[]>(() => [
    buildMockBattle('Design a resilient onboarding checklist for a developer CLI tool', 1, 'alpha', 'quantum'),
  ]);
  const [winsBonus, setWinsBonus] = useState<Record<string, number>>({});

  const current = history[0];
  const leftFighter = FIGHTERS.find((f) => f.id === leftId) || FIGHTERS[0];
  const rightFighter = FIGHTERS.find((f) => f.id === rightId) || FIGHTERS[1];

  const runRound = async () => {
    const clean = prompt.trim() || 'Compare speed vs accuracy when shipping a real-time dashboard';
    setLoading(true);
    const apiRes = await labApiPost<Partial<BattleRecord> & { mode?: 'live' | 'preview' }>(
      '/api/lab/battle-arena',
      { prompt: clean, round, leftId, rightId }
    );
    await new Promise((r) => window.setTimeout(r, apiRes?.mode === 'live' ? 140 : 620));
    const rec = buildMockBattle(clean, round, leftId, rightId);
    if (apiRes && apiRes.mode === 'live' && apiRes.leftOutput && apiRes.rightOutput) {
      rec.leftOutput = apiRes.leftOutput;
      rec.rightOutput = apiRes.rightOutput;
      rec.mode = 'live';
    }
    setHistory((prev) => [rec, ...prev].slice(0, 10));
    setRound((prev) => (prev >= 3 ? 1 : prev + 1));
    setPrompt('');
    setLoading(false);
  };

  const voteWinner = (battleId: string, winnerId: Fighter['id']) => {
    setHistory((prev) =>
      prev.map((b) => {
        if (b.id !== battleId || b.winnerId) return b;
        setWinsBonus((w) => ({ ...w, [winnerId]: (w[winnerId] || 0) + 1 }));
        return { ...b, winnerId };
      })
    );
  };

  const ranked = useMemo(
    () =>
      FIGHTERS.map((f) => ({
        ...f,
        totalWins: f.wins + (winsBonus[f.id] || 0),
        liveElo: f.elo + (winsBonus[f.id] || 0) * 14,
      })).sort((a, b) => b.liveElo - a.liveElo),
    [winsBonus]
  );

  const tabs: Array<{ id: BattleTab; label: string; icon: React.ComponentType<{ size?: number }> }> = [
    { id: 'battle', label: 'Battle', icon: Swords },
    { id: 'agents', label: 'Agents', icon: Cpu },
    { id: 'leaderboard', label: 'Leaderboard', icon: Trophy },
    { id: 'history', label: 'History', icon: History },
    { id: 'tournaments', label: 'Tournaments', icon: Zap },
  ];

  return (
    <div className="space-y-5">
      <DataSourceStrip
        mode={current.mode}
        label={current.mode === 'live' ? 'Live OpenAI vs Gemini Showdown' : 'Arena battle simulation running in preview mode'}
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
            {/* Round 1/2/3 Tracker */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                {[1, 2, 3].map((r) => (
                  <span
                    key={r}
                    className={`px-2.5 py-1 rounded-md border text-[9.5px] font-bold uppercase tracking-widest ${
                      current.round === r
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

            {/* Fighter Selection */}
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
                      {f.name} — {f.provider} ({f.model})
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
                      {f.name} — {f.provider} ({f.model})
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
                disabled={loading}
                onClick={runRound}
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-[#120c02] border border-[#ffaa00]/55 text-[#ffaa00] hover:bg-[#1f1404] disabled:opacity-50 text-[11px] font-bold uppercase tracking-[0.14em] shrink-0"
              >
                {loading ? <Loader2 size={14} className="animate-spin" /> : <Swords size={14} />}
                <span>{loading ? 'Fighting...' : 'Launch Round'}</span>
              </button>
            </div>
          </HudCard>

          {/* Side-by-Side Response Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {[
              { id: current.leftId, output: current.leftOutput, ms: current.leftMs, tokens: current.leftTokens },
              { id: current.rightId, output: current.rightOutput, ms: current.rightMs, tokens: current.rightTokens },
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
                        <span className="block text-[9.5px] text-[#64748b]">{f.provider} · {f.model}</span>
                      </div>
                      <div className="text-right text-[9.5px] text-[#94a3b8] tabular-nums">
                        <div>{side.ms} ms</div>
                        <div>{side.tokens} tok</div>
                      </div>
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
        </div>
      )}

      {tab === 'agents' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {FIGHTERS.map((f) => (
            <HudCard key={f.id} accent={f.provider === 'Gemini' ? 'cyan' : 'emerald'} className="p-5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h4 className="text-sm font-bold uppercase tracking-[0.1em]" style={{ color: f.color }}>{f.name}</h4>
                  <p className="text-[10px] text-[#64748b]">{f.provider} · {f.model}</p>
                </div>
                <span className="text-xs font-bold tabular-nums text-[#e2e8f0]">ELO {f.elo + (winsBonus[f.id] || 0) * 14}</span>
              </div>
              {Object.entries(f.skills).map(([label, val]) => (
                <div key={label} className="space-y-1">
                  <div className="flex justify-between text-[10px] uppercase">
                    <span className="text-[#94a3b8]">{label}</span>
                    <span className="tabular-nums text-[#e2e8f0]">{val}</span>
                  </div>
                  <div className="h-1.5 rounded-full bg-slate-900 overflow-hidden">
                    <div className="h-full rounded-full" style={{ width: `${val}%`, backgroundColor: f.color }} />
                  </div>
                </div>
              ))}
            </HudCard>
          ))}
        </div>
      )}

      {tab === 'leaderboard' && (
        <HudCard accent="amber" className="p-5 overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-800/85 text-[9.5px] uppercase tracking-[0.14em] text-[#64748b]">
                <th className="py-2 pr-3">Rank</th>
                <th className="py-2 pr-3">Fighter</th>
                <th className="py-2 pr-3">Provider</th>
                <th className="py-2 pr-3">W / L</th>
                <th className="py-2 text-right">ELO</th>
              </tr>
            </thead>
            <tbody>
              {ranked.map((f, idx) => (
                <tr key={f.id} className="border-b border-slate-800/50 last:border-0">
                  <td className="py-3 pr-3 font-bold tabular-nums text-[#ffaa00]">#{idx + 1}</td>
                  <td className="py-3 pr-3 font-bold" style={{ color: f.color }}>{f.name}</td>
                  <td className="py-3 pr-3 text-[#94a3b8]">{f.provider} · {f.model}</td>
                  <td className="py-3 pr-3 tabular-nums text-[#cbd5e1]">{f.totalWins} / {f.losses}</td>
                  <td className="py-3 text-right font-bold tabular-nums text-[#e2e8f0]">{f.liveElo}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </HudCard>
      )}

      {tab === 'history' && (
        <div className="space-y-3">
          {history.map((b) => {
            const w = b.winnerId ? FIGHTERS.find((x) => x.id === b.winnerId) : null;
            return (
              <HudCard key={b.id} accent="amber" className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="space-y-1 min-w-0">
                  <p className="text-[10px] text-[#ffaa00] font-bold uppercase tracking-wider">Round {b.round}</p>
                  <p className="text-xs text-[#e2e8f0] truncate">{b.prompt}</p>
                </div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#00ff88] shrink-0">
                  {w ? `Winner: ${w.name}` : 'Unjudged'}
                </span>
              </HudCard>
            );
          })}
        </div>
      )}

      {tab === 'tournaments' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[
            { name: 'Speed & Precision Cup', stage: 'SEMIFINALS', pair: 'Nova vs Pulse', accent: 'cyan' as const },
            { name: 'Grand Reasoning Circuit', stage: 'FINALS', pair: 'Alpha vs Quantum', accent: 'amber' as const },
          ].map((t) => (
            <HudCard key={t.name} accent={t.accent} className="p-5 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <h4 className="text-xs font-bold uppercase tracking-[0.14em] text-[#e2e8f0]">{t.name}</h4>
                <span className="text-[9px] font-bold text-[#ffaa00] uppercase">{t.stage}</span>
              </div>
              <p className="text-xs text-[#cbd5e1]">{t.pair}</p>
              <button
                type="button"
                onClick={() => setTab('battle')}
                className="text-[10px] text-[#00f0ff] hover:underline font-bold uppercase tracking-wider"
              >
                Enter Arena →
              </button>
            </HudCard>
          ))}
        </div>
      )}
    </div>
  );
};
