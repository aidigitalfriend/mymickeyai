import React, { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  AlertCircle,
  ArrowDown,
  ArrowUp,
  Braces,
  Brain,
  Check,
  Cloud,
  CloudOff,
  Copy,
  CornerDownLeft,
  Cpu,
  FileDown,
  FileText,
  Keyboard,
  Loader2,
  MessageSquare,
  Pencil,
  Play,
  Plus,
  Printer,
  RefreshCw,
  Search,
  Sparkles,
  Square,
  Trash2,
  X,
  Zap,
} from 'lucide-react';
import {
  addCustomTemplate,
  deleteCustomTemplate,
  hydrateTemplatesFromCloud,
  updateCustomTemplate,
  type CustomPromptTemplate,
} from '../../services/unifiedMemoryStore';
import type { SessionStats } from '../../services/statsService';
import analytics from '../../../lib/analytics';

// ── Shared Header-Safe, Internally-Scrollable Overlay Shell ─────────────────

function OverlayPanelShell({
  title,
  badge,
  accentClass = 'border-[#00f0ff]/30',
  titleClass = 'text-[#00f0ff]',
  onClose,
  headerRight,
  children,
}: {
  title: string;
  badge?: React.ReactNode;
  accentClass?: string;
  titleClass?: string;
  onClose: () => void;
  headerRight?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div
      className={`toolbar-panel relative z-30 flex flex-col min-h-0 max-h-[min(520px,calc(100dvh-14.5rem))] rounded-t-xl border ${accentClass} bg-[#020408]/98 backdrop-blur-md shadow-[0_-12px_36px_rgba(0,0,0,0.9)] overflow-hidden animate-in fade-in slide-in-from-bottom-2 duration-200`}
      style={{
        backgroundImage:
          'linear-gradient(rgba(0,240,255,0.02) 1px, transparent 1px), linear-gradient(90deg, rgba(0,240,255,0.02) 1px, transparent 1px)',
        backgroundSize: '28px 28px',
      }}
    >
      <span className="pointer-events-none absolute top-0 left-0 w-3 h-3 border-t border-l border-[#00f0ff]/75 z-20" />
      <span className="pointer-events-none absolute top-0 right-0 w-3 h-3 border-t border-r border-[#00ff88]/75 z-20" />

      {/* Pinned Header */}
      <div className="flex-shrink-0 flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 border-b border-slate-800/85 bg-[#02050b]/95">
        <div className="flex items-center gap-2 min-w-0">
          <span className={`font-mono text-[11px] font-bold uppercase tracking-[0.18em] ${titleClass}`}>
            {title}
          </span>
          {badge}
        </div>
        <div className="flex items-center gap-2">
          {headerRight}
          <button
            type="button"
            onClick={onClose}
            aria-label={`Close ${title}`}
            className="p-1.5 rounded-lg border border-slate-800 bg-[#04080f] text-slate-400 hover:text-white hover:border-slate-600 transition-colors"
          >
            <X size={12} />
          </button>
        </div>
      </div>

      {/* Scrollable Body */}
      <div className="flex-1 min-h-0 overflow-y-auto custom-scrollbar p-4">{children}</div>
    </div>
  );
}

// ── 1. Upgraded Export Panel ────────────────────────────────────────────────

export interface ExportOptions {
  includeTimestamps: boolean;
  includeMetadata: boolean;
  includeSystemNotes: boolean;
}

export function ExportOverlayPanel({
  messageCount,
  onExport,
  onCopyMarkdown,
  onClose,
}: {
  messageCount: number;
  onExport: (format: 'md' | 'json' | 'txt' | 'pdf', options: ExportOptions) => void;
  onCopyMarkdown: (options: ExportOptions) => void;
  onClose: () => void;
}) {
  const [includeTimestamps, setIncludeTimestamps] = useState(true);
  const [includeMetadata, setIncludeMetadata] = useState(true);
  const [includeSystemNotes, setIncludeSystemNotes] = useState(false);
  const [copied, setCopied] = useState(false);

  const opts: ExportOptions = { includeTimestamps, includeMetadata, includeSystemNotes };

  return (
    <OverlayPanelShell
      title="Export_Conversation"
      badge={
        <span className="font-mono text-[10px] text-slate-400 tabular-nums">
          ({messageCount} msg{messageCount === 1 ? '' : 's'})
        </span>
      }
      onClose={onClose}
      headerRight={
        <button
          type="button"
          onClick={() => {
            onCopyMarkdown(opts);
            setCopied(true);
            window.setTimeout(() => setCopied(false), 1800);
          }}
          disabled={messageCount === 0}
          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-cyan-400/40 bg-cyan-950/30 text-[10px] font-mono text-cyan-200 hover:border-cyan-300 hover:text-white disabled:opacity-40 transition-colors"
        >
          {copied ? <Check size={11} className="text-[#00ff88]" /> : <Copy size={11} />}
          <span>{copied ? 'Copied MD' : 'Copy Markdown'}</span>
        </button>
      }
    >
      <div className="space-y-4">
        {/* Export Options */}
        <div className="flex flex-wrap items-center gap-3 rounded-lg border border-slate-800/85 bg-[#04080f] px-3.5 py-2.5 text-[11px] font-mono text-slate-300">
          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={includeTimestamps}
              onChange={(e) => setIncludeTimestamps(e.target.checked)}
              className="accent-cyan-400 cursor-pointer"
            />
            <span>Timestamps</span>
          </label>
          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={includeMetadata}
              onChange={(e) => setIncludeMetadata(e.target.checked)}
              className="accent-cyan-400 cursor-pointer"
            />
            <span>Model &amp; Token Metadata</span>
          </label>
          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={includeSystemNotes}
              onChange={(e) => setIncludeSystemNotes(e.target.checked)}
              className="accent-cyan-400 cursor-pointer"
            />
            <span>Persona / System Notes</span>
          </label>
        </div>

        {/* 4 Format Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <button
            type="button"
            onClick={() => onExport('md', opts)}
            disabled={messageCount === 0}
            className="toolbar-panel-card relative rounded-lg border border-slate-800/90 bg-[#04080f] p-3.5 transition-all hover:border-violet-400/55 hover:bg-[#0c0614] disabled:opacity-40 flex flex-col items-center gap-1.5 text-center"
            data-tone="violet"
          >
            <FileText size={19} strokeWidth={1.65} className="text-violet-300" />
            <span className="text-xs font-semibold text-white">Markdown</span>
            <span className="text-[10px] text-slate-400">.md formatted</span>
          </button>

          <button
            type="button"
            onClick={() => onExport('json', opts)}
            disabled={messageCount === 0}
            className="toolbar-panel-card relative rounded-lg border border-slate-800/90 bg-[#04080f] p-3.5 transition-all hover:border-[#00f0ff]/55 hover:bg-[#061019] disabled:opacity-40 flex flex-col items-center gap-1.5 text-center"
            data-tone="cyan"
          >
            <Braces size={19} strokeWidth={1.65} className="text-[#00f0ff]" />
            <span className="text-xs font-semibold text-white">JSON</span>
            <span className="text-[10px] text-slate-400">Structured .json</span>
          </button>

          <button
            type="button"
            onClick={() => onExport('txt', opts)}
            disabled={messageCount === 0}
            className="toolbar-panel-card relative rounded-lg border border-slate-800/90 bg-[#04080f] p-3.5 transition-all hover:border-[#00ff88]/55 hover:bg-[#04110c] disabled:opacity-40 flex flex-col items-center gap-1.5 text-center"
            data-tone="emerald"
          >
            <FileText size={19} strokeWidth={1.65} className="text-[#00ff88]" />
            <span className="text-xs font-semibold text-white">Plain Text</span>
            <span className="text-[10px] text-slate-400">Clean .txt log</span>
          </button>

          <button
            type="button"
            onClick={() => onExport('pdf', opts)}
            disabled={messageCount === 0}
            className="toolbar-panel-card relative rounded-lg border border-slate-800/90 bg-[#04080f] p-3.5 transition-all hover:border-amber-400/55 hover:bg-[#120c02] disabled:opacity-40 flex flex-col items-center gap-1.5 text-center"
            data-tone="amber"
          >
            <Printer size={19} strokeWidth={1.65} className="text-amber-300" />
            <span className="text-xs font-semibold text-white">PDF / Print</span>
            <span className="text-[10px] text-slate-400">Print-ready view</span>
          </button>
        </div>
      </div>
    </OverlayPanelShell>
  );
}

// ── 2. Upgraded Searchable & Interactive Shortcuts Panel ────────────────────

export function ShortcutsOverlayPanel({
  onTriggerAction,
  onClose,
}: {
  onTriggerAction: (action: 'focus' | 'export' | 'templates' | 'stats' | 'memory' | 'stop') => void;
  onClose: () => void;
}) {
  const [query, setQuery] = useState('');

  const shortcuts = useMemo(
    () => [
      { keys: ['Enter'], action: 'Send message', category: 'Messaging', Icon: CornerDownLeft, tone: 'cyan' },
      { keys: ['Shift', 'Enter'], action: 'Insert new line', category: 'Messaging', Icon: CornerDownLeft, tone: 'cyan' },
      { keys: ['Ctrl', 'K'], action: 'Focus composer input', category: 'Navigation', Icon: Search, tone: 'blue', trigger: 'focus' as const },
      { keys: ['Ctrl', 'Shift', 'S'], action: 'Stop AI generation', category: 'Messaging', Icon: Square, tone: 'rose', trigger: 'stop' as const },
      { keys: ['Ctrl', '/'], action: 'Toggle shortcuts panel', category: 'Navigation', Icon: Keyboard, tone: 'violet' },
      { keys: ['Escape'], action: 'Close active overlay panel', category: 'Navigation', Icon: X, tone: 'amber' },
      { keys: ['Ctrl', 'Shift', 'E'], action: 'Open Export panel', category: 'Actions', Icon: FileDown, tone: 'emerald', trigger: 'export' as const },
      { keys: ['↑'], action: 'Recall previous sent message', category: 'Messaging', Icon: ArrowUp, tone: 'teal' },
      { keys: ['↓'], action: 'Recall next sent message', category: 'Messaging', Icon: ArrowDown, tone: 'sky' },
      { keys: ['Quick'], action: 'Open Prompt Templates', category: 'Actions', Icon: Sparkles, tone: 'violet', trigger: 'templates' as const },
      { keys: ['Quick'], action: 'Open Live Telemetry Stats', category: 'Actions', Icon: Activity, tone: 'emerald', trigger: 'stats' as const },
      { keys: ['Quick'], action: 'Open Cloud Memory Vault', category: 'Actions', Icon: Brain, tone: 'amber', trigger: 'memory' as const },
    ],
    [],
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return shortcuts;
    return shortcuts.filter(
      (s) =>
        s.action.toLowerCase().includes(q) ||
        s.category.toLowerCase().includes(q) ||
        s.keys.join(' ').toLowerCase().includes(q),
    );
  }, [query, shortcuts]);

  return (
    <OverlayPanelShell
      title="Keyboard_Shortcuts"
      titleClass="text-sky-300"
      accentClass="border-sky-400/30"
      badge={<span className="font-mono text-[10px] text-slate-400">({filtered.length})</span>}
      onClose={onClose}
    >
      <div className="space-y-3">
        <div className="flex items-center gap-2 bg-[#04080f] border border-slate-800/90 rounded-lg px-3 py-1.5">
          <Search size={12} className="text-slate-500 shrink-0" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search shortcuts or quick actions (e.g. export, memory, stop)..."
            className="w-full bg-transparent text-xs text-[#e2e8f0] placeholder-[#475569] focus:outline-none"
          />
          {query && (
            <button type="button" onClick={() => setQuery('')} className="text-slate-500 hover:text-white">
              <X size={12} />
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {filtered.map((s, idx) => (
            <div
              key={`${s.action}-${idx}`}
              className="flex items-center justify-between gap-2 py-2.5 px-3 rounded-lg border border-slate-800/90 bg-[#04080f] hover:border-[#00f0ff]/45 transition-colors"
            >
              <div className="flex items-center gap-2 min-w-0">
                <s.Icon size={14} strokeWidth={1.7} className="text-cyan-300 shrink-0" />
                <div className="min-w-0">
                  <div className="text-xs text-[#e2e8f0] truncate">{s.action}</div>
                  <div className="font-mono text-[9px] uppercase tracking-wider text-slate-500">{s.category}</div>
                </div>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <div className="flex items-center gap-0.5">
                  {s.keys.map((key, j) => (
                    <React.Fragment key={j}>
                      <kbd className="px-1.5 py-0.5 bg-[#020408] border border-slate-700/80 rounded text-[10px] text-[#e2e8f0] font-mono min-w-[22px] text-center">
                        {key}
                      </kbd>
                      {j < s.keys.length - 1 && <span className="text-slate-600 text-[10px]">+</span>}
                    </React.Fragment>
                  ))}
                </div>
                {s.trigger && (
                  <button
                    type="button"
                    onClick={() => onTriggerAction(s.trigger!)}
                    className="p-1 rounded border border-cyan-400/35 bg-cyan-950/35 text-cyan-300 hover:border-cyan-300 hover:text-white transition-colors"
                    title={`Trigger: ${s.action}`}
                  >
                    <Play size={10} />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </OverlayPanelShell>
  );
}

// ── 3. Upgraded D1-Backed Templates Panel ───────────────────────────────────

const STARTER_TEMPLATES: Array<{
  label: string;
  category: string;
  prompt: string;
  tone: string;
}> = [
  {
    label: 'Architecture Review',
    category: 'Coding',
    tone: 'cyan',
    prompt: 'Review the following architecture for scalability, security risks, latency bottlenecks, and concrete improvements:\n\n',
  },
  {
    label: 'Debug Root Cause',
    category: 'Coding',
    tone: 'rose',
    prompt: 'Diagnose the root cause of this bug step by step, explain why it happens, and provide a minimal, production-safe fix:\n\n',
  },
  {
    label: 'Write Unit Tests',
    category: 'Coding',
    tone: 'emerald',
    prompt: 'Write comprehensive unit and edge-case tests for the following module with clear assertions:\n\n',
  },
  {
    label: 'Executive Summary',
    category: 'Analysis',
    tone: 'violet',
    prompt: 'Distill the following content into a crisp executive brief: key takeaways, risks, and 3 prioritized next actions:\n\n',
  },
  {
    label: 'Compare Options',
    category: 'Analysis',
    tone: 'amber',
    prompt: 'Compare these options in a structured decision matrix covering cost, speed, trade-offs, and your clear recommendation:\n\n',
  },
  {
    label: 'Deep Research Plan',
    category: 'Research',
    tone: 'cyan',
    prompt: 'Conduct a thorough research breakdown with verified sources, key metrics, and counter-arguments on:\n\n',
  },
  {
    label: 'Polish & Tighten Copy',
    category: 'Writing',
    tone: 'violet',
    prompt: 'Rewrite the following text to be sharper, clearer, and more persuasive while keeping my original intent:\n\n',
  },
  {
    label: 'Action Checklist',
    category: 'Productivity',
    tone: 'emerald',
    prompt: 'Turn this goal into a prioritized, milestone-based execution checklist with realistic deliverables:\n\n',
  },
];

const TEMPLATE_CATEGORIES = ['All', 'Coding', 'Analysis', 'Research', 'Writing', 'Productivity', 'General'];

export function TemplatesOverlayPanel({
  customTemplates,
  onTemplatesChange,
  onApplyTemplate,
  onClose,
}: {
  customTemplates: CustomPromptTemplate[];
  onTemplatesChange: (next: CustomPromptTemplate[]) => void;
  onApplyTemplate: (prompt: string) => void;
  onClose: () => void;
}) {
  const [search, setSearch] = useState('');
  const [activeCat, setActiveCat] = useState('All');
  const [cloudAuthed, setCloudAuthed] = useState<boolean | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [label, setLabel] = useState('');
  const [category, setCategory] = useState('General');
  const [prompt, setPrompt] = useState('');

  useEffect(() => {
    void hydrateTemplatesFromCloud().then((res) => {
      setCloudAuthed(res.authenticated);
      if (res.authenticated) onTemplatesChange(res.templates);
    });
  }, [onTemplatesChange]);

  const resetForm = () => {
    setEditingId(null);
    setLabel('');
    setCategory('General');
    setPrompt('');
    setShowForm(false);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!label.trim() || !prompt.trim()) return;
    if (editingId) {
      const next = updateCustomTemplate(editingId, { label, prompt, category });
      onTemplatesChange(next);
    } else {
      const next = addCustomTemplate(label, prompt, 'cyan', category);
      onTemplatesChange(next);
    }
    resetForm();
  };

  const q = search.trim().toLowerCase();
  const filteredCustom = useMemo(
    () =>
      customTemplates.filter((t) => {
        const cat = t.category || 'General';
        if (activeCat !== 'All' && cat !== activeCat) return false;
        if (!q) return true;
        return t.label.toLowerCase().includes(q) || t.prompt.toLowerCase().includes(q) || cat.toLowerCase().includes(q);
      }),
    [customTemplates, activeCat, q],
  );

  const filteredStarters = useMemo(
    () =>
      STARTER_TEMPLATES.filter((t) => {
        if (activeCat !== 'All' && t.category !== activeCat) return false;
        if (!q) return true;
        return t.label.toLowerCase().includes(q) || t.prompt.toLowerCase().includes(q) || t.category.toLowerCase().includes(q);
      }),
    [activeCat, q],
  );

  return (
    <OverlayPanelShell
      title="Prompt_Templates"
      titleClass="text-violet-300"
      accentClass="border-violet-400/30"
      badge={
        <span className="font-mono text-[10px] text-slate-400 tabular-nums">
          ({customTemplates.length} saved · {STARTER_TEMPLATES.length} starters)
        </span>
      }
      onClose={onClose}
      headerRight={
        <button
          type="button"
          onClick={() => {
            if (showForm) resetForm();
            else setShowForm(true);
          }}
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg font-mono text-[10px] bg-[#0c0614] border border-violet-400/45 text-violet-200 hover:border-violet-300 hover:text-white transition-colors"
        >
          {showForm ? <X size={11} /> : <Plus size={11} />}
          <span>{showForm ? 'Cancel' : 'New Template'}</span>
        </button>
      }
    >
      <div className="space-y-3">
        {/* Sync badge + search */}
        <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] font-mono">
          {cloudAuthed === true ? (
            <span className="inline-flex items-center gap-1.5 text-[#00ff88]">
              <Cloud size={11} /> ● Templates synced to Cloud (D1)
            </span>
          ) : cloudAuthed === false ? (
            <span className="inline-flex items-center gap-1.5 text-amber-300/90">
              <CloudOff size={11} /> Sign in to sync custom templates across devices{' '}
              <a href="/login" className="underline text-cyan-300 hover:text-white">
                Sign In
              </a>
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 text-slate-400">
              <Loader2 size={10} className="animate-spin" /> Syncing templates...
            </span>
          )}
        </div>

        {/* Create / Edit Form */}
        {showForm && (
          <form onSubmit={handleSubmit} className="rounded-lg bg-[#04080f] border border-violet-400/35 p-3 space-y-2.5">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <input
                type="text"
                value={label}
                onChange={(e) => setLabel(e.target.value)}
                placeholder="Template name (e.g. PR Security Audit)"
                className="sm:col-span-2 bg-[#020408] border border-slate-800 rounded-md px-2.5 py-1.5 text-xs text-[#e2e8f0] placeholder-[#475569] focus:border-violet-400/55 focus:outline-none"
              />
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="bg-[#020408] border border-slate-800 rounded-md px-2.5 py-1.5 text-xs font-mono text-[#e2e8f0] focus:border-violet-400/55 focus:outline-none"
              >
                {TEMPLATE_CATEGORIES.filter((c) => c !== 'All').map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <textarea
              rows={3}
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="Write reusable prompt instructions..."
              className="w-full bg-[#020408] border border-slate-800 rounded-md px-2.5 py-1.5 text-xs text-[#e2e8f0] placeholder-[#475569] focus:border-violet-400/55 focus:outline-none resize-y"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={resetForm}
                className="px-2.5 py-1 rounded font-mono text-[10px] text-slate-400 hover:text-white"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={!label.trim() || !prompt.trim()}
                className="inline-flex items-center gap-1 px-3 py-1 rounded font-mono text-[10px] font-semibold bg-[#031018] border border-[#00f0ff]/50 text-[#00f0ff] hover:border-[#00f0ff] disabled:opacity-40"
              >
                <Check size={11} /> {editingId ? 'Update Template' : 'Save Template'}
              </button>
            </div>
          </form>
        )}

        {/* Search + Category Pills */}
        <div className="space-y-2">
          <div className="flex items-center gap-2 bg-[#04080f] border border-slate-800/90 rounded-lg px-3 py-1.5">
            <Search size={12} className="text-slate-500 shrink-0" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search saved & starter templates..."
              className="w-full bg-transparent text-xs text-[#e2e8f0] placeholder-[#475569] focus:outline-none"
            />
            {search && (
              <button type="button" onClick={() => setSearch('')} className="text-slate-500 hover:text-white">
                <X size={12} />
              </button>
            )}
          </div>
          <div className="flex flex-wrap gap-1.5">
            {TEMPLATE_CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setActiveCat(cat)}
                className={`px-2.5 py-1 rounded-md font-mono text-[9.5px] uppercase tracking-wider border transition-colors ${
                  activeCat === cat
                    ? 'bg-[#0c0614] border-violet-400/55 text-violet-200'
                    : 'bg-[#04080f] border-slate-800 text-slate-400 hover:text-slate-200'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {/* Custom Cloud Templates */}
        {filteredCustom.length > 0 && (
          <div className="space-y-1.5">
            <div className="font-mono text-[9.5px] uppercase tracking-[0.18em] text-[#00f0ff]">
              Your Templates ({filteredCustom.length})
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
              {filteredCustom.map((ct) => (
                <div
                  key={ct.id}
                  className="relative group rounded-lg border border-[#00f0ff]/30 bg-[#031018]/75 hover:border-[#00f0ff]/70 transition-colors p-3 flex flex-col justify-between gap-2"
                >
                  <button
                    type="button"
                    onClick={() => onApplyTemplate(ct.prompt)}
                    className="text-left space-y-1"
                  >
                    <div className="flex items-center gap-1.5 pr-12">
                      <Sparkles size={12} className="text-[#00f0ff] shrink-0" />
                      <span className="text-xs font-semibold text-white truncate">{ct.label}</span>
                    </div>
                    <span className="inline-block font-mono text-[8.5px] uppercase px-1.5 py-0.5 rounded border border-cyan-400/30 text-cyan-300">
                      {ct.category || 'General'}
                    </span>
                    <p className="text-[10.5px] text-slate-300 line-clamp-2">{ct.prompt}</p>
                  </button>
                  <div className="absolute top-2 right-2 flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingId(ct.id);
                        setLabel(ct.label);
                        setCategory(ct.category || 'General');
                        setPrompt(ct.prompt);
                        setShowForm(true);
                      }}
                      className="p-1 rounded text-slate-400 hover:text-cyan-300 hover:bg-[#020408]"
                      title="Edit template"
                    >
                      <Pencil size={11} />
                    </button>
                    <button
                      type="button"
                      onClick={() => onTemplatesChange(deleteCustomTemplate(ct.id))}
                      className="p-1 rounded text-slate-400 hover:text-rose-400 hover:bg-[#140507]"
                      title="Delete template"
                    >
                      <Trash2 size={11} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Built-in Starter Templates */}
        <div className="space-y-1.5">
          <div className="font-mono text-[9.5px] uppercase tracking-[0.18em] text-violet-300/90">
            Starter Templates ({filteredStarters.length})
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
            {filteredStarters.map((t) => (
              <button
                key={t.label}
                type="button"
                onClick={() => onApplyTemplate(t.prompt)}
                className="text-left rounded-lg border border-slate-800/90 bg-[#04080f] p-3 hover:border-violet-400/55 hover:bg-[#0c0614] transition-all space-y-1"
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="text-xs font-semibold text-[#e2e8f0] truncate">{t.label}</span>
                  <span className="font-mono text-[8.5px] uppercase text-violet-300 shrink-0">{t.category}</span>
                </div>
                <p className="text-[10px] text-slate-400 line-clamp-2">{t.prompt}</p>
              </button>
            ))}
          </div>
        </div>
      </div>
    </OverlayPanelShell>
  );
}

// ── 4. Upgraded Live D1 Telemetry Stats Panel ───────────────────────────────

interface LiveD1WorkspaceStats {
  totalMessages: number;
  userMessages: number;
  assistantMessages: number;
  totalRequests: number;
  errorCount: number;
  totalTokens: number;
  inputTokens: number;
  outputTokens: number;
  avgLatencyMs: number;
  totalSessions: number;
  activeMemoryCount: number;
  totalMemoryCount: number;
  currentSessionMessages: number;
  currentSessionTokens: number;
  estimatedCredits: number;
  modelBreakdown: Array<{ label: string; requests: number; tokens: number }>;
  recentTransmissions: Array<{
    id: string;
    timestamp: string;
    tokens: number;
    latencyMs: number;
    mode: string;
    success: boolean;
  }>;
}

export function StatsOverlayPanel({
  sessionId,
  localSessionStats,
  localMessageCount,
  localSavedMemoryCount,
  localSessionCount,
  onClose,
}: {
  sessionId: string;
  localSessionStats: SessionStats;
  localMessageCount: number;
  localSavedMemoryCount: number;
  localSessionCount: number;
  onClose: () => void;
}) {
  const [loading, setLoading] = useState(true);
  const [syncedToCloud, setSyncedToCloud] = useState(false);
  const [planName, setPlanName] = useState('free');
  const [remote, setRemote] = useState<LiveD1WorkspaceStats | null>(null);
  const [error, setError] = useState<string | null>(null);

  const fetchStats = async () => {
    setLoading(true);
    setError(null);
    try {
      const visitorId = analytics.getVisitorId();
      const qs = new URLSearchParams();
      if (sessionId) qs.set('sessionId', sessionId);
      if (visitorId) qs.set('visitorId', visitorId);
      const res = await fetch(`/api/workspace/stats?${qs.toString()}`, {
        credentials: 'include',
        headers: visitorId ? { 'x-visitor-id': visitorId } : undefined,
        cache: 'no-store',
      });
      const data = (await res.json().catch(() => ({}))) as {
        success?: boolean;
        syncedToCloud?: boolean;
        planName?: string;
        stats?: LiveD1WorkspaceStats;
        error?: string;
      };
      if (!res.ok || !data.success || !data.stats) {
        setError(data.error || 'Telemetry temporarily unavailable');
      } else {
        setRemote(data.stats);
        setSyncedToCloud(Boolean(data.syncedToCloud));
        if (data.planName) setPlanName(data.planName);
      }
    } catch {
      setError('Could not reach D1 telemetry endpoint.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void fetchStats();
  }, [sessionId]);

  const totalMessages = Math.max(remote?.totalMessages ?? 0, localSessionStats.totalMessages, localMessageCount);
  const totalRequests = Math.max(remote?.totalRequests ?? 0, localSessionStats.totalRequests);
  const errorCount = Math.max(remote?.errorCount ?? 0, localSessionStats.totalErrors);
  const totalTokens = Math.max(remote?.totalTokens ?? 0, localSessionStats.totalTokensUsed);
  const inputTokens = remote && remote.totalTokens > 0 ? remote.inputTokens : Math.round(totalTokens * 0.42);
  const outputTokens = remote && remote.totalTokens > 0 ? remote.outputTokens : Math.max(0, totalTokens - inputTokens);
  const inputPct = totalTokens > 0 ? Math.round((inputTokens / totalTokens) * 100) : 50;

  const localAvgLatency =
    localSessionStats.requestLog.length > 0
      ? Math.round(
          localSessionStats.requestLog.reduce((s, e) => s + (e.latencyMs || 0), 0) /
            localSessionStats.requestLog.length,
        )
      : 0;
  const avgLatencyMs = remote && remote.avgLatencyMs > 0 ? remote.avgLatencyMs : localAvgLatency;
  const activeMemories = Math.max(remote?.activeMemoryCount ?? 0, localSavedMemoryCount);
  const totalSessions = Math.max(remote?.totalSessions ?? 0, localSessionCount);
  const estimatedCredits = remote ? remote.estimatedCredits : Number((totalTokens / 1000).toFixed(2));

  const recentRows =
    remote && remote.recentTransmissions.length > 0
      ? remote.recentTransmissions
      : localSessionStats.requestLog
          .slice()
          .reverse()
          .slice(0, 15)
          .map((e, idx) => ({
            id: `local-${idx}`,
            timestamp: new Date(e.timestamp).toISOString(),
            tokens: e.tokens,
            latencyMs: e.latencyMs,
            mode: 'chat',
            success: e.success,
          }));

  return (
    <OverlayPanelShell
      title="Live_Telemetry_Stats"
      titleClass="text-[#00ff88]"
      accentClass="border-[#00ff88]/30"
      badge={
        <span className="font-mono text-[9.5px] uppercase px-2 py-0.5 rounded-full border border-emerald-400/35 bg-emerald-950/30 text-emerald-300">
          {syncedToCloud ? `Cloud D1 · ${planName}` : 'Edge D1 Session'}
        </span>
      }
      onClose={onClose}
      headerRight={
        <button
          type="button"
          onClick={() => void fetchStats()}
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-800 bg-[#04080f] text-[10px] font-mono text-slate-300 hover:text-cyan-300 hover:border-cyan-400/45 transition-colors"
        >
          <RefreshCw size={10} className={loading ? 'animate-spin' : ''} />
          <span>Refresh</span>
        </button>
      }
    >
      <div className="space-y-4">
        {error && (
          <div className="rounded-lg border border-amber-400/35 bg-amber-950/20 px-3 py-2 text-[11px] font-mono text-amber-200 flex items-center gap-2">
            <AlertCircle size={12} />
            <span>{error} — showing active session counters.</span>
          </div>
        )}

        {/* Primary KPI Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          <div className="rounded-lg border border-cyan-400/25 bg-[#04080f] p-3">
            <div className="flex items-center gap-1.5 text-[10px] font-mono uppercase tracking-wider text-cyan-300">
              <MessageSquare size={11} /> Messages
            </div>
            <div className="mt-1 text-xl font-mono font-bold text-white tabular-nums">
              {totalMessages.toLocaleString()}
            </div>
            <div className="text-[10px] font-mono text-slate-400 mt-0.5">
              {totalRequests.toLocaleString()} reqs · {totalSessions} sessions
            </div>
          </div>

          <div className="rounded-lg border border-violet-400/25 bg-[#04080f] p-3">
            <div className="flex items-center gap-1.5 text-[10px] font-mono uppercase tracking-wider text-purple-300">
              <Cpu size={11} /> Total Tokens
            </div>
            <div className="mt-1 text-xl font-mono font-bold text-white tabular-nums">
              {totalTokens.toLocaleString()}
            </div>
            <div className="text-[10px] font-mono text-slate-400 mt-0.5">
              ~{estimatedCredits}k units
            </div>
          </div>

          <div className="rounded-lg border border-emerald-400/25 bg-[#04080f] p-3">
            <div className="flex items-center gap-1.5 text-[10px] font-mono uppercase tracking-wider text-emerald-300">
              <Zap size={11} /> Avg Latency
            </div>
            <div className="mt-1 text-xl font-mono font-bold text-white tabular-nums">
              {avgLatencyMs > 0 ? `${avgLatencyMs}ms` : '—'}
            </div>
            <div className="text-[10px] font-mono text-slate-400 mt-0.5">
              Errors: <span className={errorCount > 0 ? 'text-rose-400' : 'text-emerald-300'}>{errorCount}</span>
            </div>
          </div>

          <div className="rounded-lg border border-amber-400/25 bg-[#04080f] p-3">
            <div className="flex items-center gap-1.5 text-[10px] font-mono uppercase tracking-wider text-amber-300">
              <Brain size={11} /> Active Memory
            </div>
            <div className="mt-1 text-xl font-mono font-bold text-white tabular-nums">
              {activeMemories}
            </div>
            <div className="text-[10px] font-mono text-slate-400 mt-0.5">
              {syncedToCloud ? 'Synced via D1' : 'Session active'}
            </div>
          </div>
        </div>

        {/* Input vs Output Token Split Bar */}
        <div className="rounded-lg border border-slate-800/90 bg-[#04080f] p-3.5 space-y-2">
          <div className="flex items-center justify-between text-[10px] font-mono uppercase tracking-wider">
            <span className="text-cyan-300">Input: {inputTokens.toLocaleString()} tok ({inputPct}%)</span>
            <span className="text-emerald-300">Output: {outputTokens.toLocaleString()} tok ({100 - inputPct}%)</span>
          </div>
          <div className="h-2 w-full rounded-full bg-[#020408] overflow-hidden flex">
            <div className="h-full bg-gradient-to-r from-[#00f0ff] to-cyan-400 transition-all duration-500" style={{ width: `${inputPct}%` }} />
            <div className="h-full bg-gradient-to-r from-emerald-400 to-[#00ff88] transition-all duration-500" style={{ width: `${100 - inputPct}%` }} />
          </div>
        </div>

        {/* Mode / Engine Breakdown */}
        {remote && remote.modelBreakdown.length > 0 && (
          <div className="rounded-lg border border-slate-800/90 bg-[#04080f] p-3.5 space-y-2">
            <div className="font-mono text-[10px] uppercase tracking-[0.16em] text-slate-400">
              Workspace Mode Breakdown (D1)
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {remote.modelBreakdown.map((item) => (
                <div key={item.label} className="rounded-md border border-slate-800 bg-[#020408] px-2.5 py-2">
                  <div className="font-mono text-[10px] uppercase text-cyan-300 truncate">{item.label}</div>
                  <div className="font-mono text-xs font-bold text-white tabular-nums mt-0.5">
                    {item.requests} <span className="text-[10px] font-normal text-slate-400">runs</span>
                  </div>
                  <div className="font-mono text-[9.5px] text-slate-500 tabular-nums">
                    {item.tokens.toLocaleString()} tok
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Recent Transmissions */}
        <div className="rounded-lg border border-slate-800/90 bg-[#04080f] p-3 space-y-1.5">
          <div className="font-mono text-[10px] uppercase tracking-[0.16em] text-slate-400 mb-1">
            Recent Transmissions
          </div>
          {recentRows.length > 0 ? (
            <div className="space-y-1">
              {recentRows.slice(0, 12).map((row) => (
                <div
                  key={row.id}
                  className="flex items-center justify-between gap-2 py-1.5 px-2.5 text-[11px] bg-[#020408] border border-slate-800/80 rounded-md"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${row.success ? 'bg-[#00ff88]' : 'bg-rose-400'}`} />
                    <span className="text-slate-400 font-mono tabular-nums">
                      {new Date(row.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                    </span>
                    <span className="font-mono text-[9.5px] uppercase px-1.5 py-0.5 rounded bg-slate-900 text-cyan-300 truncate">
                      {row.mode}
                    </span>
                  </div>
                  <div className="flex items-center gap-3 font-mono tabular-nums shrink-0">
                    {row.latencyMs > 0 && <span className="text-slate-400 text-[10px]">{row.latencyMs}ms</span>}
                    <span className="text-[#00f0ff]">{row.tokens.toLocaleString()} tok</span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center font-mono text-[#64748b] text-xs py-3">
              NO_TRANSMISSIONS // Send a message to stream live D1 telemetry
            </div>
          )}
        </div>
      </div>
    </OverlayPanelShell>
  );
}
