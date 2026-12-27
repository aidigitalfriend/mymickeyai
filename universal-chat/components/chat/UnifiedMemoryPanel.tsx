import React, { useState, useRef, useMemo, useEffect } from 'react';
import {
  User,
  Brain,
  Search,
  Pin,
  Trash2,
  Pencil,
  Plus,
  Download,
  Upload,
  Check,
  X,
  ToggleLeft,
  ToggleRight,
  MapPin,
  Languages,
  Calendar,
  StickyNote,
  Briefcase,
  Clock,
  Code2,
  Sparkles,
  Target,
  SlidersHorizontal,
  Cloud,
  CloudOff,
  Loader2,
  AlertCircle,
  RefreshCw,
} from 'lucide-react';
import {
  type UnifiedMemoryState,
  type UnifiedMemoryItem,
  type PrimaryMemoryCategory,
  type CloudSyncMeta,
  PRIMARY_MEMORY_CATEGORIES,
  MEMORY_CATEGORY_META,
  MEMORY_SYNC_EVENT,
  normalizeMemoryCategory,
  getCloudSyncState,
  hydrateMemoryFromCloud,
  updateUnifiedProfile,
  setUnifiedMemoryEnabled,
  upsertMemoryItem,
  deleteMemoryItem,
  togglePinMemoryItem,
  toggleActiveMemoryItem,
  clearMemoryItems,
  resetUnifiedProfile,
  exportUnifiedMemoryJson,
  importUnifiedMemoryJson,
  getTotalSavedMemoryCount,
} from '../../services/unifiedMemoryStore';

interface UnifiedMemoryPanelProps {
  memory: UnifiedMemoryState;
  activeSessionId?: string;
  onClose?: () => void;
}

const CATEGORIES: Array<{ id: 'all' | PrimaryMemoryCategory; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'preference', label: 'Preference' },
  { id: 'project', label: 'Project' },
  { id: 'fact', label: 'Fact' },
  { id: 'workflow', label: 'Workflow' },
  { id: 'instruction', label: 'Instruction' },
];

function formatRelativeSync(iso: string | null): string {
  if (!iso) return 'just now';
  const diffSec = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 1000));
  if (diffSec < 15) return 'just now';
  if (diffSec < 60) return `${diffSec}s ago`;
  const min = Math.floor(diffSec / 60);
  if (min < 60) return `${min}m ago`;
  return new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

export const UnifiedMemoryPanel: React.FC<UnifiedMemoryPanelProps> = ({
  memory,
  activeSessionId,
  onClose,
}) => {
  const [tab, setTab] = useState<'profile' | 'vault'>('profile');
  const [syncMeta, setSyncMeta] = useState<CloudSyncMeta>(() => getCloudSyncState());
  const [newNoteText, setNewNoteText] = useState('');
  const [editingNoteIdx, setEditingNoteIdx] = useState<number | null>(null);
  const [editingNoteVal, setEditingNoteVal] = useState('');
  const [statusNotice, setStatusNotice] = useState<string | null>(null);
  const [errorNotice, setErrorNotice] = useState<string | null>(null);

  // Vault controls
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState<'all' | PrimaryMemoryCategory>('all');
  const [onlyActive, setOnlyActive] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formCategory, setFormCategory] = useState<PrimaryMemoryCategory>('fact');
  const [formKey, setFormKey] = useState('');
  const [formValue, setFormValue] = useState('');
  const [formPinned, setFormPinned] = useState(false);

  const importInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onSync = (ev: Event) => {
      const detail = (ev as CustomEvent<CloudSyncMeta>).detail;
      setSyncMeta(detail || getCloudSyncState());
    };
    window.addEventListener(MEMORY_SYNC_EVENT, onSync);
    void hydrateMemoryFromCloud();
    return () => window.removeEventListener(MEMORY_SYNC_EVENT, onSync);
  }, []);

  const flashNotice = (msg: string, isError = false) => {
    if (isError) {
      setErrorNotice(msg);
      setStatusNotice(null);
      window.setTimeout(() => setErrorNotice(null), 3500);
    } else {
      setStatusNotice(msg);
      setErrorNotice(null);
      window.setTimeout(() => setStatusNotice(null), 2400);
    }
  };

  const totalCount = useMemo(() => getTotalSavedMemoryCount(memory), [memory]);
  const activeVaultCount = useMemo(
    () => memory.items.filter((i) => i.active !== false).length,
    [memory.items],
  );

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return [...memory.items]
      .sort((a, b) => {
        if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
        return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
      })
      .filter((item) => {
        if (onlyActive && item.active === false) return false;
        const normCat = normalizeMemoryCategory(item.category);
        if (activeCategory !== 'all' && normCat !== activeCategory) return false;
        if (!q) return true;
        return (
          item.key.toLowerCase().includes(q) ||
          item.value.toLowerCase().includes(q) ||
          MEMORY_CATEGORY_META[normCat].label.toLowerCase().includes(q)
        );
      });
  }, [memory.items, activeCategory, searchQuery, onlyActive]);

  const handleProfileField = (
    field:
      | 'name'
      | 'age'
      | 'country'
      | 'preferredLanguage'
      | 'profession'
      | 'timezone'
      | 'techStack'
      | 'expertiseLevel'
      | 'communicationStyle'
      | 'responseLength'
      | 'customInstructions'
      | 'goalsProjects',
    value: string,
  ) => {
    updateUnifiedProfile({ [field]: value });
  };

  const handleDetectTimezone = () => {
    try {
      const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
      if (tz) {
        handleProfileField('timezone', tz);
        flashNotice(`Timezone set to ${tz}`);
      }
    } catch {
      flashNotice('Could not detect timezone automatically.', true);
    }
  };

  const handleAddNote = () => {
    const trimmed = newNoteText.trim();
    if (!trimmed) return;
    const nextNotes = Array.from(new Set([...memory.profile.customNotes, trimmed]));
    updateUnifiedProfile({ customNotes: nextNotes });
    setNewNoteText('');
    flashNotice('Note added');
  };

  const handleSaveEditedNote = (idx: number) => {
    const trimmed = editingNoteVal.trim();
    if (!trimmed) {
      handleRemoveNote(idx);
    } else {
      const nextNotes = memory.profile.customNotes.map((n, i) => (i === idx ? trimmed : n));
      updateUnifiedProfile({ customNotes: nextNotes });
    }
    setEditingNoteIdx(null);
    setEditingNoteVal('');
  };

  const handleRemoveNote = (index: number) => {
    updateUnifiedProfile({
      customNotes: memory.profile.customNotes.filter((_, i) => i !== index),
    });
  };

  const resetForm = () => {
    setEditingId(null);
    setFormCategory('fact');
    setFormKey('');
    setFormValue('');
    setFormPinned(false);
  };

  const handleSubmitMemory = (e: React.FormEvent) => {
    e.preventDefault();
    const val = formValue.trim();
    if (!val) return;
    upsertMemoryItem({
      id: editingId || undefined,
      category: formCategory,
      key: formKey.trim() || val.slice(0, 38),
      value: val,
      pinned: formPinned,
      active: true,
      sourceSessionId: editingId ? undefined : activeSessionId,
    });
    flashNotice(editingId ? 'Memory updated' : 'Memory added');
    resetForm();
  };

  const handleStartEdit = (item: UnifiedMemoryItem) => {
    setTab('vault');
    setEditingId(item.id);
    setFormCategory(normalizeMemoryCategory(item.category));
    setFormKey(item.key);
    setFormValue(item.value);
    setFormPinned(item.pinned);
  };

  const handleExport = () => {
    const jsonText = exportUnifiedMemoryJson();
    const blob = new Blob([jsonText], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `mickey-memory-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    flashNotice('Memory JSON exported');
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      const res = await importUnifiedMemoryJson(text, 'merge');
      if (!res.ok) {
        flashNotice(res.error, true);
        return;
      }
      flashNotice(
        `Imported ${res.addedCount} item${res.addedCount === 1 ? '' : 's'}${res.syncedToCloud ? ' to Cloud (D1)' : ''}`,
      );
    } catch {
      flashNotice('Could not read the selected file.', true);
    }
  };

  const inputCls =
    'w-full bg-[#020408] border border-slate-800/90 rounded-lg px-3 py-2 text-xs text-[#e2e8f0] placeholder-[#475569] focus:border-[#00f0ff]/55 focus:outline-none transition-colors';

  return (
    <div
      className="toolbar-panel toolbar-panel--memory relative z-30 flex flex-col min-h-0 max-h-[min(540px,calc(100dvh-14.5rem))] rounded-t-xl border border-[#00f0ff]/30 bg-[#020408]/98 backdrop-blur-md shadow-[0_-12px_36px_rgba(0,0,0,0.9)] overflow-hidden"
      style={{
        backgroundImage:
          'linear-gradient(rgba(0,240,255,0.02) 1px, transparent 1px), linear-gradient(90deg, rgba(0,240,255,0.02) 1px, transparent 1px)',
        backgroundSize: '28px 28px',
      }}
    >
      <span className="pointer-events-none absolute top-0 left-0 w-3 h-3 border-t border-l border-[#00f0ff]/75 z-20" />
      <span className="pointer-events-none absolute top-0 right-0 w-3 h-3 border-t border-r border-[#00ff88]/75 z-20" />

      <input
        ref={importInputRef}
        type="file"
        accept=".json,application/json"
        className="hidden"
        onChange={handleImportFile}
      />

      {/* PINNED TOP HEADER & TABS (Never scrolls away) */}
      <div className="flex-shrink-0 border-b border-slate-800/85 bg-[#02050b]/95 px-4 py-2.5 space-y-2">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setTab('profile')}
            aria-pressed={tab === 'profile'}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-mono text-[11px] tracking-wider border transition-colors ${
              tab === 'profile'
                ? 'bg-[#120c02] text-[#ffaa00] border-[#ffaa00]/55'
                : 'text-[#64748b] hover:text-[#ffaa00] bg-[#04080f] border-slate-800 hover:border-[#ffaa00]/30'
            }`}
          >
            <User size={12} />
            User Profile
          </button>
          <button
            type="button"
            onClick={() => setTab('vault')}
            aria-pressed={tab === 'vault'}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-mono text-[11px] tracking-wider border transition-colors ${
              tab === 'vault'
                ? 'bg-[#0c0614] text-violet-300 border-violet-400/55'
                : 'text-[#64748b] hover:text-violet-300 bg-[#04080f] border-slate-800 hover:border-violet-500/30'
            }`}
          >
            <Brain size={12} />
            Memory Vault
            <span className="text-[9.5px] text-[#00f0ff] tabular-nums">
              ({activeVaultCount}/{memory.items.length})
            </span>
          </button>

          <div className="ml-auto flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setUnifiedMemoryEnabled(!memory.enabled)}
              className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg font-mono text-[10px] border transition-colors ${
                memory.enabled
                  ? 'bg-[#03120c] text-[#00ff88] border-[#00ff88]/45'
                  : 'bg-[#04080f] text-[#64748b] border-slate-800'
              }`}
              title="Toggle always-on memory injection for Chat & Live Voice"
            >
              {memory.enabled ? <ToggleRight size={14} /> : <ToggleLeft size={14} />}
              {memory.enabled ? 'ACTIVE' : 'PAUSED'}
            </button>

            <button
              type="button"
              onClick={handleExport}
              className="flex items-center gap-1 px-2.5 py-1 rounded-lg font-mono text-[10px] bg-[#04080f] border border-slate-800 text-[#94a3b8] hover:text-[#00f0ff] hover:border-[#00f0ff]/40 transition-colors"
              title="Export Memory JSON"
            >
              <Download size={11} />
              <span className="hidden sm:inline">Export</span>
            </button>
            <button
              type="button"
              onClick={() => importInputRef.current?.click()}
              className="flex items-center gap-1 px-2.5 py-1 rounded-lg font-mono text-[10px] bg-[#04080f] border border-slate-800 text-[#94a3b8] hover:text-[#00ff88] hover:border-[#00ff88]/40 transition-colors"
              title="Import Memory JSON"
            >
              <Upload size={11} />
              <span className="hidden sm:inline">Import</span>
            </button>
            {onClose && (
              <button
                type="button"
                onClick={onClose}
                aria-label="Close Memory panel"
                className="p-1.5 rounded-lg border border-slate-800 bg-[#04080f] text-slate-400 hover:text-white hover:border-slate-600 transition-colors"
              >
                <X size={12} />
              </button>
            )}
          </div>
        </div>

        {/* Live Cloud D1 Sync Indicator Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] font-mono">
          {syncMeta.phase === 'saving' || syncMeta.phase === 'loading' ? (
            <span className="inline-flex items-center gap-1.5 text-cyan-300">
              <Loader2 size={11} className="animate-spin" />
              {syncMeta.phase === 'loading' ? 'Loading from Cloud (D1)...' : 'Saving to Cloud (D1)...'}
            </span>
          ) : syncMeta.phase === 'error' ? (
            <span className="inline-flex items-center gap-1.5 text-rose-300">
              <AlertCircle size={11} />
              <span>{syncMeta.error || 'Cloud sync error'}</span>
              <button
                type="button"
                onClick={() => void hydrateMemoryFromCloud()}
                className="inline-flex items-center gap-1 underline text-cyan-300 hover:text-white ml-1"
              >
                <RefreshCw size={10} /> Retry
              </button>
            </span>
          ) : syncMeta.authenticated ? (
            <span className="inline-flex items-center gap-1.5 text-[#00ff88]">
              <Cloud size={11} />
              <span>
                ● Synced to Cloud (D1) · Last saved {formatRelativeSync(syncMeta.lastSyncedAt)} · Active in Chat &amp; Live Voice
              </span>
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 text-amber-300/90">
              <CloudOff size={11} />
              <span>Sign in to sync across devices</span>
              <a
                href="/login"
                className="px-2 py-0.5 rounded border border-cyan-400/45 bg-cyan-950/35 text-cyan-200 hover:text-white transition-colors"
              >
                Sign In
              </a>
            </span>
          )}

          <span className="text-slate-500 tabular-nums">{totalCount} active context fields</span>
        </div>
      </div>

      {/* INTERNALLY SCROLLABLE BODY */}
      <div className="flex-1 min-h-0 overflow-y-auto custom-scrollbar p-4 space-y-3">
        {(statusNotice || errorNotice) && (
          <div
            className={`flex items-center gap-2 px-3 py-1.5 rounded-lg font-mono text-[10px] border ${
              errorNotice
                ? 'bg-[#140507] border-red-500/40 text-red-300'
                : 'bg-[#03120c] border-[#00ff88]/35 text-[#00ff88]'
            }`}
          >
            {errorNotice ? <X size={11} /> : <Check size={11} />}
            <span>{errorNotice || statusNotice}</span>
          </div>
        )}

        {/* ── TAB 1: EXPANDED USER PROFILE ── */}
        {tab === 'profile' && (
          <div className="space-y-3.5">
            {/* Core Identity & Location */}
            <div className="relative rounded-lg border border-slate-800/90 bg-[#04080f] p-3.5 space-y-3">
              <div className="flex items-center justify-between">
                <span className="font-mono text-[10px] font-semibold text-[#ffaa00] uppercase tracking-[0.18em]">
                  Identity &amp; Context
                </span>
                <button
                  type="button"
                  onClick={handleDetectTimezone}
                  className="font-mono text-[9.5px] text-cyan-300 hover:text-white flex items-center gap-1"
                >
                  <Clock size={10} /> Auto-detect TZ
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                <div className="space-y-1">
                  <label className="font-mono text-[10px] text-[#64748b] uppercase tracking-wider flex items-center gap-1">
                    <User size={9} /> Name
                  </label>
                  <input
                    type="text"
                    value={memory.profile.name}
                    onChange={(e) => handleProfileField('name', e.target.value)}
                    placeholder="What should Mickey AI call you?"
                    className={inputCls}
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-mono text-[10px] text-[#64748b] uppercase tracking-wider flex items-center gap-1">
                    <Briefcase size={9} /> Profession / Role
                  </label>
                  <input
                    type="text"
                    value={memory.profile.profession}
                    onChange={(e) => handleProfileField('profession', e.target.value)}
                    placeholder="e.g. Full-Stack Engineer, Founder"
                    className={inputCls}
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-mono text-[10px] text-[#64748b] uppercase tracking-wider flex items-center gap-1">
                    <Calendar size={9} /> Age
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={memory.profile.age}
                    onChange={(e) => handleProfileField('age', e.target.value.replace(/[^\d]/g, '').slice(0, 3))}
                    placeholder="e.g. 28"
                    className={inputCls}
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-mono text-[10px] text-[#64748b] uppercase tracking-wider flex items-center gap-1">
                    <MapPin size={9} /> Country / Location
                  </label>
                  <input
                    type="text"
                    value={memory.profile.country}
                    onChange={(e) => handleProfileField('country', e.target.value)}
                    placeholder="e.g. United States, Thailand"
                    className={inputCls}
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-mono text-[10px] text-[#64748b] uppercase tracking-wider flex items-center gap-1">
                    <Clock size={9} /> Timezone
                  </label>
                  <input
                    type="text"
                    value={memory.profile.timezone}
                    onChange={(e) => handleProfileField('timezone', e.target.value)}
                    placeholder="e.g. Asia/Bangkok, America/New_York"
                    className={inputCls}
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-mono text-[10px] text-[#64748b] uppercase tracking-wider flex items-center gap-1">
                    <Languages size={9} /> Preferred Language
                  </label>
                  <input
                    type="text"
                    value={memory.profile.preferredLanguage}
                    onChange={(e) => handleProfileField('preferredLanguage', e.target.value)}
                    placeholder="e.g. English"
                    className={inputCls}
                  />
                </div>
              </div>
            </div>

            {/* Technical Stack & Communication Preferences */}
            <div className="rounded-lg border border-slate-800/90 bg-[#04080f] p-3.5 space-y-3">
              <div className="flex items-center gap-1.5 font-mono text-[10px] font-semibold text-[#00f0ff] uppercase tracking-[0.18em]">
                <SlidersHorizontal size={11} />
                <span>Technical Stack &amp; Communication Style</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div className="space-y-1">
                  <label className="font-mono text-[10px] text-[#64748b] uppercase tracking-wider flex items-center gap-1">
                    <Code2 size={9} /> Technical Stack / Domains
                  </label>
                  <input
                    type="text"
                    value={memory.profile.techStack}
                    onChange={(e) => handleProfileField('techStack', e.target.value)}
                    placeholder="e.g. TypeScript, Next.js, Cloudflare Workers, Python"
                    className={inputCls}
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-mono text-[10px] text-[#64748b] uppercase tracking-wider">
                    Expertise Level
                  </label>
                  <select
                    value={memory.profile.expertiseLevel}
                    onChange={(e) => handleProfileField('expertiseLevel', e.target.value)}
                    className={inputCls}
                  >
                    <option value="">Auto / Adaptive</option>
                    <option value="Beginner — explain concepts clearly">Beginner</option>
                    <option value="Intermediate — practical examples">Intermediate</option>
                    <option value="Senior — production-grade & concise">Senior / Advanced</option>
                    <option value="Principal / Architect — deep trade-offs">Principal / Architect</option>
                    <option value="Executive — strategic & outcome-focused">Executive / Business</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="font-mono text-[10px] text-[#64748b] uppercase tracking-wider flex items-center gap-1">
                    <Sparkles size={9} /> Communication Style / Tone
                  </label>
                  <select
                    value={memory.profile.communicationStyle}
                    onChange={(e) => handleProfileField('communicationStyle', e.target.value)}
                    className={inputCls}
                  >
                    <option value="">Balanced &amp; Natural</option>
                    <option value="Direct, crisp & technical (no fluff)">Direct &amp; Technical</option>
                    <option value="Warm, friendly & conversational">Friendly &amp; Conversational</option>
                    <option value="Analytical, structured with bullet points">Structured &amp; Analytical</option>
                    <option value="Executive brief — key decisions first">Executive Brief</option>
                    <option value="Socratic — guide me step by step">Step-by-Step Mentor</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="font-mono text-[10px] text-[#64748b] uppercase tracking-wider">
                    Preferred Response Length
                  </label>
                  <select
                    value={memory.profile.responseLength}
                    onChange={(e) => handleProfileField('responseLength', e.target.value)}
                    className={inputCls}
                  >
                    <option value="">Adaptive to question</option>
                    <option value="Concise — short, direct answers">Concise</option>
                    <option value="Balanced — clear detail without bloat">Balanced</option>
                    <option value="Comprehensive — deep dives & full code">Comprehensive</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Goals, Current Projects & Custom System Instructions */}
            <div className="rounded-lg border border-slate-800/90 bg-[#04080f] p-3.5 space-y-3">
              <div className="flex items-center gap-1.5 font-mono text-[10px] font-semibold text-[#00ff88] uppercase tracking-[0.18em]">
                <Target size={11} />
                <span>Goals, Projects &amp; Standing Instructions</span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="font-mono text-[10px] text-[#64748b] uppercase tracking-wider">
                    Goals / Current Projects
                  </label>
                  <textarea
                    rows={3}
                    value={memory.profile.goalsProjects}
                    onChange={(e) => handleProfileField('goalsProjects', e.target.value)}
                    placeholder="What are you actively building or working toward?"
                    className={`${inputCls} resize-y`}
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-mono text-[10px] text-[#64748b] uppercase tracking-wider">
                    Custom System Instructions
                  </label>
                  <textarea
                    rows={3}
                    value={memory.profile.customInstructions}
                    onChange={(e) => handleProfileField('customInstructions', e.target.value)}
                    placeholder="Standing rules Mickey AI should always follow in chat and voice calls..."
                    className={`${inputCls} resize-y`}
                  />
                </div>
              </div>
            </div>

            {/* Custom Notes & Preferences */}
            <div className="rounded-lg border border-slate-800/90 bg-[#04080f] p-3.5 space-y-2.5">
              <div className="flex items-center gap-2">
                <StickyNote size={12} className="text-violet-300" />
                <span className="font-mono text-[10px] font-semibold text-violet-300 uppercase tracking-[0.18em]">
                  Custom Notes &amp; Preferences
                </span>
                <span className="font-mono text-[9.5px] text-[#64748b]">
                  ({memory.profile.customNotes.length})
                </span>
              </div>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={newNoteText}
                  onChange={(e) => setNewNoteText(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddNote();
                    }
                  }}
                  placeholder="Add a standing note or preference..."
                  className={inputCls}
                />
                <button
                  type="button"
                  onClick={handleAddNote}
                  className="flex items-center gap-1 px-3 py-1.5 rounded-lg font-mono text-[11px] bg-[#0c0614] border border-violet-400/45 text-violet-300 hover:border-violet-300 transition-colors shrink-0"
                >
                  <Plus size={12} /> Add
                </button>
              </div>
              {memory.profile.customNotes.length > 0 ? (
                <div className="space-y-1.5">
                  {memory.profile.customNotes.map((note, idx) => (
                    <div
                      key={`${idx}-${note.slice(0, 14)}`}
                      className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-md bg-[#020408] border border-slate-800/80 text-[11px] text-[#dcebf7]"
                    >
                      {editingNoteIdx === idx ? (
                        <div className="flex-1 flex items-center gap-1.5">
                          <input
                            type="text"
                            value={editingNoteVal}
                            onChange={(e) => setEditingNoteVal(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') handleSaveEditedNote(idx);
                              if (e.key === 'Escape') setEditingNoteIdx(null);
                            }}
                            className="flex-1 bg-[#04080f] border border-cyan-400/50 rounded px-2 py-1 text-[11px] text-white focus:outline-none"
                            autoFocus
                          />
                          <button
                            type="button"
                            onClick={() => handleSaveEditedNote(idx)}
                            className="p-1 text-emerald-300 hover:text-white"
                            title="Save note"
                          >
                            <Check size={12} />
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingNoteIdx(null)}
                            className="p-1 text-slate-400 hover:text-white"
                            title="Cancel"
                          >
                            <X size={12} />
                          </button>
                        </div>
                      ) : (
                        <>
                          <span className="min-w-0 break-words flex-1">{note}</span>
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={() => {
                                setEditingNoteIdx(idx);
                                setEditingNoteVal(note);
                              }}
                              className="p-0.5 text-[#64748b] hover:text-cyan-300"
                              title="Edit note"
                            >
                              <Pencil size={11} />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleRemoveNote(idx)}
                              className="p-0.5 text-[#64748b] hover:text-red-400"
                              title="Remove note"
                            >
                              <X size={12} />
                            </button>
                          </div>
                        </>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <p className="font-mono text-[10px] text-[#64748b]">
                  Add standing instructions or preferences that apply across all chats and live voice calls.
                </p>
              )}
            </div>

            <div className="flex items-center justify-end">
              <button
                type="button"
                onClick={() => {
                  resetUnifiedProfile();
                  flashNotice('Profile reset');
                }}
                className="flex items-center gap-1 px-2.5 py-1 rounded-lg font-mono text-[10px] text-red-400/85 hover:text-red-300 hover:bg-[#140507] border border-transparent hover:border-red-500/35 transition-colors"
              >
                <Trash2 size={11} /> Reset Profile
              </button>
            </div>
          </div>
        )}

        {/* ── TAB 2: UPGRADED MEMORY VAULT ── */}
        {tab === 'vault' && (
          <div className="space-y-3">
            {/* Search & Category Filter */}
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <div className="flex-1 flex items-center gap-2 bg-[#04080f] border border-slate-800/90 rounded-lg px-3 py-1.5">
                  <Search size={12} className="text-[#64748b] shrink-0" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search vault by label, content, or tag..."
                    className="w-full bg-transparent text-xs text-[#e2e8f0] placeholder-[#475569] focus:outline-none"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      className="text-[#64748b] hover:text-[#e2e8f0]"
                    >
                      <X size={12} />
                    </button>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => setOnlyActive((v) => !v)}
                  className={`px-2.5 py-1.5 rounded-lg font-mono text-[10px] border transition-colors shrink-0 ${
                    onlyActive
                      ? 'bg-[#03120c] border-[#00ff88]/50 text-[#00ff88]'
                      : 'bg-[#04080f] border-slate-800 text-[#64748b] hover:text-slate-300'
                  }`}
                >
                  Active Only
                </button>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {CATEGORIES.map((cat) => {
                  const active = activeCategory === cat.id;
                  const count =
                    cat.id === 'all'
                      ? memory.items.length
                      : memory.items.filter((i) => normalizeMemoryCategory(i.category) === cat.id).length;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setActiveCategory(cat.id)}
                      className={`px-2.5 py-1 rounded-md font-mono text-[9.5px] uppercase tracking-wider border transition-colors ${
                        active
                          ? 'bg-[#031018] border-[#00f0ff]/55 text-[#00f0ff]'
                          : 'bg-[#04080f] border-slate-800/90 text-[#64748b] hover:text-[#cbd5e1]'
                      }`}
                    >
                      {cat.label} ({count})
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Add / Edit Memory Form */}
            <form
              onSubmit={handleSubmitMemory}
              className="rounded-lg bg-[#04080f] border border-slate-800/90 p-3 space-y-2"
            >
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <select
                  value={formCategory}
                  onChange={(e) => setFormCategory(e.target.value as PrimaryMemoryCategory)}
                  className="bg-[#020408] border border-slate-800 rounded-md px-2.5 py-1.5 text-[11px] font-mono text-[#e2e8f0] focus:border-[#00f0ff]/50 focus:outline-none"
                >
                  {PRIMARY_MEMORY_CATEGORIES.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.label}
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  value={formKey}
                  onChange={(e) => setFormKey(e.target.value)}
                  placeholder="Label (e.g. Deploy Target)"
                  className="bg-[#020408] border border-slate-800 rounded-md px-2.5 py-1.5 text-[11px] text-[#e2e8f0] placeholder-[#475569] focus:border-[#00f0ff]/50 focus:outline-none"
                />
                <input
                  type="text"
                  value={formValue}
                  onChange={(e) => setFormValue(e.target.value)}
                  placeholder="Detail to remember across sessions..."
                  className="bg-[#020408] border border-slate-800 rounded-md px-2.5 py-1.5 text-[11px] text-[#e2e8f0] placeholder-[#475569] focus:border-[#00f0ff]/50 focus:outline-none"
                />
              </div>
              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => setFormPinned((p) => !p)}
                  className={`flex items-center gap-1 px-2 py-1 rounded font-mono text-[10px] border transition-colors ${
                    formPinned
                      ? 'bg-[#120c02] border-[#ffaa00]/50 text-[#ffaa00]'
                      : 'bg-[#020408] border-slate-800 text-[#64748b]'
                  }`}
                >
                  <Pin size={10} /> {formPinned ? 'Pinned' : 'Pin'}
                </button>
                <div className="flex items-center gap-1.5">
                  {editingId && (
                    <button
                      type="button"
                      onClick={resetForm}
                      className="px-2.5 py-1 rounded font-mono text-[10px] text-[#64748b] hover:text-[#e2e8f0]"
                    >
                      Cancel
                    </button>
                  )}
                  <button
                    type="submit"
                    disabled={!formValue.trim()}
                    className="flex items-center gap-1 px-3 py-1 rounded font-mono text-[10px] font-semibold bg-[#031018] border border-[#00f0ff]/45 text-[#00f0ff] hover:border-[#00f0ff] disabled:opacity-40 transition-colors"
                  >
                    {editingId ? <Check size={11} /> : <Plus size={11} />}
                    {editingId ? 'Update Memory' : 'Add Memory'}
                  </button>
                </div>
              </div>
            </form>

            {/* Vault Items List */}
            <div className="rounded-lg bg-[#04080f] border border-slate-800/90">
              {filteredItems.length > 0 ? (
                <div className="p-2 space-y-1.5">
                  {filteredItems.map((item) => {
                    const normCat = normalizeMemoryCategory(item.category);
                    const meta = MEMORY_CATEGORY_META[normCat];
                    const isActive = item.active !== false;
                    return (
                      <div
                        key={item.id}
                        className={`flex items-start gap-2.5 p-2.5 rounded-lg bg-[#020408] border transition-colors ${
                          isActive
                            ? 'border-slate-800/80 hover:border-[#00f0ff]/35'
                            : 'border-slate-900 opacity-55'
                        }`}
                      >
                        <span className={`w-1.5 h-1.5 rounded-full mt-1.5 shrink-0 ${meta.dotClass}`} />
                        <div className="flex-1 min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5 mb-0.5">
                            <span className="font-mono text-[10.5px] font-bold text-[#7df9ff]">{item.key}</span>
                            <span
                              className={`font-mono text-[8.5px] uppercase tracking-wider px-1.5 py-0.5 rounded border ${meta.borderClass} ${meta.colorClass}`}
                            >
                              {meta.shortLabel}
                            </span>
                            {item.pinned && (
                              <span className="font-mono text-[8.5px] uppercase text-[#ffaa00] flex items-center gap-0.5">
                                <Pin size={8} /> PIN
                              </span>
                            )}
                            {!isActive && (
                              <span className="font-mono text-[8.5px] uppercase text-slate-400 px-1.5 py-0.5 rounded border border-slate-700">
                                PAUSED
                              </span>
                            )}
                          </div>
                          <p className="text-[11.5px] text-[#dcebf7] leading-relaxed break-words">{item.value}</p>
                          <div className="flex flex-wrap items-center gap-2 mt-1 font-mono text-[9px] text-[#64748b]">
                            <span>Updated {new Date(item.updatedAt).toLocaleDateString()}</span>
                            {item.sourceSessionId && (
                              <span className="truncate max-w-[140px]">
                                session:{item.sourceSessionId.slice(-6)}
                              </span>
                            )}
                          </div>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => toggleActiveMemoryItem(item.id)}
                            className={`p-1 rounded transition-colors ${
                              isActive ? 'text-[#00ff88] hover:bg-[#03120c]' : 'text-slate-500 hover:text-[#00ff88]'
                            }`}
                            title={isActive ? 'Disable memory in context' : 'Enable memory in context'}
                          >
                            {isActive ? <ToggleRight size={13} /> : <ToggleLeft size={13} />}
                          </button>
                          <button
                            type="button"
                            onClick={() => togglePinMemoryItem(item.id)}
                            className={`p-1 rounded hover:bg-[#120c02] transition-colors ${
                              item.pinned ? 'text-[#ffaa00]' : 'text-[#64748b] hover:text-[#ffaa00]'
                            }`}
                            title={item.pinned ? 'Unpin' : 'Pin'}
                          >
                            <Pin size={11} />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleStartEdit(item)}
                            className="p-1 rounded text-[#64748b] hover:text-[#00f0ff] hover:bg-[#031018] transition-colors"
                            title="Edit memory"
                          >
                            <Pencil size={11} />
                          </button>
                          <button
                            type="button"
                            onClick={() => deleteMemoryItem(item.id)}
                            className="p-1 rounded text-[#64748b] hover:text-red-400 hover:bg-[#140507] transition-colors"
                            title="Delete memory"
                          >
                            <Trash2 size={11} />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="text-center py-7 px-3">
                  <Brain size={22} className="mx-auto text-violet-400/35 mb-1.5" />
                  <p className="font-mono text-[11px] text-[#64748b]">
                    {searchQuery || activeCategory !== 'all' || onlyActive
                      ? 'No matching memories found'
                      : 'NO_MEMORIES_STORED'}
                  </p>
                  <p className="text-[10px] text-[#475569] mt-0.5">
                    Add preferences, projects, facts, workflows, or rules above — active items sync to D1 and power Chat &amp; Live Voice.
                  </p>
                </div>
              )}
            </div>

            {memory.items.length > 0 && (
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => {
                    clearMemoryItems();
                    flashNotice('Vault cleared');
                  }}
                  className="flex items-center gap-1 px-2.5 py-1 rounded-lg font-mono text-[10px] text-red-400/85 hover:text-red-300 border border-transparent hover:border-red-500/35 hover:bg-[#140507] transition-colors"
                >
                  <Trash2 size={11} /> Clear Vault
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default UnifiedMemoryPanel;
