import React, { useState, useRef, useMemo } from 'react';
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
} from 'lucide-react';
import {
  type UnifiedMemoryState,
  type UnifiedMemoryItem,
  type MemoryCategory,
  MEMORY_CATEGORY_META,
  updateUnifiedProfile,
  setUnifiedMemoryEnabled,
  upsertMemoryItem,
  deleteMemoryItem,
  togglePinMemoryItem,
  clearMemoryItems,
  resetUnifiedProfile,
  exportUnifiedMemoryJson,
  importUnifiedMemoryJson,
  getTotalSavedMemoryCount,
} from '../../services/unifiedMemoryStore';

interface UnifiedMemoryPanelProps {
  memory: UnifiedMemoryState;
  activeSessionId?: string;
}

const CATEGORIES: Array<{ id: 'all' | MemoryCategory; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'profile', label: 'Profile' },
  { id: 'facts', label: 'Facts' },
  { id: 'dates_reminders', label: 'Dates & Reminders' },
  { id: 'preferences', label: 'Preferences' },
  { id: 'auto_learned', label: 'Auto-Learned' },
];

export const UnifiedMemoryPanel: React.FC<UnifiedMemoryPanelProps> = ({
  memory,
  activeSessionId,
}) => {
  const [tab, setTab] = useState<'profile' | 'vault'>('profile');
  const [newNoteText, setNewNoteText] = useState('');
  const [statusNotice, setStatusNotice] = useState<string | null>(null);
  const [errorNotice, setErrorNotice] = useState<string | null>(null);

  // Vault controls
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState<'all' | MemoryCategory>('all');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formCategory, setFormCategory] = useState<MemoryCategory>('facts');
  const [formKey, setFormKey] = useState('');
  const [formValue, setFormValue] = useState('');
  const [formPinned, setFormPinned] = useState(false);

  const importInputRef = useRef<HTMLInputElement>(null);

  const flashNotice = (msg: string, isError = false) => {
    if (isError) {
      setErrorNotice(msg);
      setStatusNotice(null);
      window.setTimeout(() => setErrorNotice(null), 3200);
    } else {
      setStatusNotice(msg);
      setErrorNotice(null);
      window.setTimeout(() => setStatusNotice(null), 2200);
    }
  };

  const totalCount = useMemo(() => getTotalSavedMemoryCount(memory), [memory]);

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return [...memory.items]
      .sort((a, b) => {
        if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
        return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
      })
      .filter((item) => {
        if (activeCategory !== 'all' && item.category !== activeCategory) return false;
        if (!q) return true;
        return (
          item.key.toLowerCase().includes(q) ||
          item.value.toLowerCase().includes(q) ||
          MEMORY_CATEGORY_META[item.category].label.toLowerCase().includes(q)
        );
      });
  }, [memory.items, activeCategory, searchQuery]);

  const handleProfileField = (field: 'name' | 'age' | 'country' | 'preferredLanguage', value: string) => {
    updateUnifiedProfile({ [field]: value });
  };

  const handleAddNote = () => {
    const trimmed = newNoteText.trim();
    if (!trimmed) return;
    const nextNotes = Array.from(new Set([...memory.profile.customNotes, trimmed]));
    updateUnifiedProfile({ customNotes: nextNotes });
    setNewNoteText('');
    flashNotice('Note saved');
  };

  const handleRemoveNote = (index: number) => {
    updateUnifiedProfile({
      customNotes: memory.profile.customNotes.filter((_, i) => i !== index),
    });
  };

  const resetForm = () => {
    setEditingId(null);
    setFormCategory('facts');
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
      key: formKey.trim() || val.slice(0, 36),
      value: val,
      pinned: formPinned,
      sourceSessionId: editingId ? undefined : activeSessionId,
    });
    flashNotice(editingId ? 'Memory updated' : 'Memory saved');
    resetForm();
  };

  const handleStartEdit = (item: UnifiedMemoryItem) => {
    setTab('vault');
    setEditingId(item.id);
    setFormCategory(item.category);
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
    flashNotice('Memory exported');
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      const res = importUnifiedMemoryJson(text, 'merge');
      if (!res.ok) {
        flashNotice(res.error, true);
        return;
      }
      flashNotice(`Imported ${res.addedCount} item${res.addedCount === 1 ? '' : 's'}`);
    } catch {
      flashNotice('Could not read the selected file.', true);
    }
  };

  return (
    <div
      className="toolbar-panel toolbar-panel--memory relative z-40 rounded-t-xl border border-[#00f0ff]/25 bg-[#020408]/98 backdrop-blur-md p-4 shadow-[0_-12px_36px_rgba(0,0,0,0.88)] max-h-[500px] overflow-y-auto custom-scrollbar"
      style={{
        backgroundImage:
          'linear-gradient(rgba(0,240,255,0.02) 1px, transparent 1px), linear-gradient(90deg, rgba(0,240,255,0.02) 1px, transparent 1px)',
        backgroundSize: '28px 28px',
      }}
    >
      <span className="pointer-events-none absolute top-0 left-0 w-3 h-3 border-t border-l border-[#00f0ff]/75" />
      <span className="pointer-events-none absolute top-0 right-0 w-3 h-3 border-t border-r border-[#00ff88]/75" />

      <input
        ref={importInputRef}
        type="file"
        accept=".json,application/json"
        className="hidden"
        onChange={handleImportFile}
      />

      <div className="space-y-3">
        {/* Top Bar */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setTab('profile')}
            aria-pressed={tab === 'profile'}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-mono text-[11px] tracking-wider border transition-colors ${
              tab === 'profile'
                ? 'bg-[#120c02] text-[#ffaa00] border-[#ffaa00]/50'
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
                ? 'bg-[#0c0614] text-violet-300 border-violet-400/50'
                : 'text-[#64748b] hover:text-violet-300 bg-[#04080f] border-slate-800 hover:border-violet-500/30'
            }`}
          >
            <Brain size={12} />
            Memory Vault
            <span className="text-[9px] text-[#00f0ff] tabular-nums">({memory.items.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setUnifiedMemoryEnabled(!memory.enabled)}
            className={`ml-auto flex items-center gap-1.5 px-2.5 py-1 rounded-lg font-mono text-[10px] border transition-colors ${
              memory.enabled
                ? 'bg-[#03120c] text-[#00ff88] border-[#00ff88]/45'
                : 'bg-[#04080f] text-[#64748b] border-slate-800'
            }`}
            title="Toggle always-on cross-session memory"
          >
            {memory.enabled ? <ToggleRight size={14} /> : <ToggleLeft size={14} />}
            {memory.enabled ? 'ACTIVE' : 'PAUSED'}
          </button>

          <button
            type="button"
            onClick={handleExport}
            className="flex items-center gap-1 px-2.5 py-1 rounded-lg font-mono text-[10px] bg-[#04080f] border border-slate-800 text-[#94a3b8] hover:text-[#00f0ff] hover:border-[#00f0ff]/40 transition-colors"
            title="Export Unified Memory JSON"
          >
            <Download size={11} />
            Export
          </button>
          <button
            type="button"
            onClick={() => importInputRef.current?.click()}
            className="flex items-center gap-1 px-2.5 py-1 rounded-lg font-mono text-[10px] bg-[#04080f] border border-slate-800 text-[#94a3b8] hover:text-[#00ff88] hover:border-[#00ff88]/40 transition-colors"
            title="Import Unified Memory JSON"
          >
            <Upload size={11} />
            Import
          </button>
        </div>

        {/* Status feedback */}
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

        {/* ── TAB 1: UNIFIED USER PROFILE ── */}
        {tab === 'profile' && (
          <div className="space-y-3">
            <div className="relative rounded-lg border border-slate-800/90 bg-[#04080f] p-3.5">
              <span className="pointer-events-none absolute top-0 left-0 h-2 w-2 border-t border-l border-[#ffaa00]/65" aria-hidden="true" />
              <span className="pointer-events-none absolute bottom-0 right-0 h-2 w-2 border-b border-r border-[#00f0ff]/55" aria-hidden="true" />
              <div className="flex items-center justify-between mb-3">
                <span className="font-mono text-[10px] font-semibold text-[#e2e8f0] uppercase tracking-[0.18em]">
                  Cross-Session Identity
                </span>
                <span className="font-mono text-[9px] text-[#00ff88]/85 flex items-center gap-1">
                  <Check size={9} /> Synced ({totalCount} total)
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="font-mono text-[10px] text-[#64748b] uppercase tracking-wider flex items-center gap-1">
                    <User size={9} /> Name
                  </label>
                  <input
                    type="text"
                    value={memory.profile.name}
                    onChange={(e) => handleProfileField('name', e.target.value)}
                    placeholder="What should Mickey AI call you?"
                    className="w-full bg-[#020408] border border-slate-800/90 rounded-lg px-3 py-2 text-xs text-[#e2e8f0] placeholder-[#475569] focus:border-[#ffaa00]/55 focus:outline-none"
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
                    className="w-full bg-[#020408] border border-slate-800/90 rounded-lg px-3 py-2 text-xs text-[#e2e8f0] placeholder-[#475569] focus:border-[#ffaa00]/55 focus:outline-none"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-mono text-[10px] text-[#64748b] uppercase tracking-wider flex items-center gap-1">
                    <MapPin size={9} /> Country
                  </label>
                  <input
                    type="text"
                    value={memory.profile.country}
                    onChange={(e) => handleProfileField('country', e.target.value)}
                    placeholder="e.g. United States"
                    className="w-full bg-[#020408] border border-slate-800/90 rounded-lg px-3 py-2 text-xs text-[#e2e8f0] placeholder-[#475569] focus:border-[#00f0ff]/55 focus:outline-none"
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
                    className="w-full bg-[#020408] border border-slate-800/90 rounded-lg px-3 py-2 text-xs text-[#e2e8f0] placeholder-[#475569] focus:border-[#00f0ff]/55 focus:outline-none"
                  />
                </div>
              </div>
            </div>

            {/* Custom Notes & Preferences */}
            <div className="relative rounded-lg border border-slate-800/90 bg-[#04080f] p-3.5">
              <div className="flex items-center gap-2 mb-2.5">
                <StickyNote size={12} className="text-violet-300" />
                <span className="font-mono text-[10px] font-semibold text-[#e2e8f0] uppercase tracking-[0.18em]">
                  Custom Notes & Preferences
                </span>
                <span className="font-mono text-[9px] text-[#64748b]">
                  ({memory.profile.customNotes.length})
                </span>
              </div>
              <div className="flex gap-2 mb-2.5">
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
                  placeholder="e.g. Keep answers concise, prefer TypeScript examples..."
                  className="flex-1 bg-[#020408] border border-slate-800/90 rounded-lg px-3 py-1.5 text-xs text-[#e2e8f0] placeholder-[#475569] focus:border-violet-400/55 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={handleAddNote}
                  className="flex items-center gap-1 px-3 py-1.5 rounded-lg font-mono text-[11px] bg-[#0c0614] border border-violet-400/45 text-violet-300 hover:border-violet-300 transition-colors"
                >
                  <Plus size={12} /> Add
                </button>
              </div>
              {memory.profile.customNotes.length > 0 ? (
                <div className="space-y-1.5 max-h-28 overflow-y-auto custom-scrollbar">
                  {memory.profile.customNotes.map((note, idx) => (
                    <div
                      key={`${idx}-${note.slice(0, 12)}`}
                      className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-md bg-[#020408] border border-slate-800/80 text-[11px] text-[#dcebf7]"
                    >
                      <span className="min-w-0 break-words">{note}</span>
                      <button
                        type="button"
                        onClick={() => handleRemoveNote(idx)}
                        className="text-[#64748b] hover:text-red-400 shrink-0"
                        title="Remove note"
                      >
                        <X size={12} />
                      </button>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="font-mono text-[10px] text-[#475569]">
                  Add standing instructions or style preferences Mickey AI should always follow.
                </p>
              )}
            </div>

            <div className="flex items-center justify-between px-1">
              <span className="font-mono text-[9px] text-[#64748b]">
                Stored locally across every session &amp; included in live voice calls.
              </span>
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

        {/* ── TAB 2: SAVED MEMORY VAULT ── */}
        {tab === 'vault' && (
          <div className="space-y-3">
            {/* Search & Category Filter */}
            <div className="space-y-2">
              <div className="flex items-center gap-2 bg-[#04080f] border border-slate-800/90 rounded-lg px-3 py-1.5">
                <Search size={12} className="text-[#64748b] shrink-0" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search saved memories, facts, reminders..."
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
              <div className="flex flex-wrap gap-1.5">
                {CATEGORIES.map((cat) => {
                  const active = activeCategory === cat.id;
                  const count =
                    cat.id === 'all'
                      ? memory.items.length
                      : memory.items.filter((i) => i.category === cat.id).length;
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
              className="rounded-lg bg-[#04080f] border border-slate-800/90 p-2.5 space-y-2"
            >
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <select
                  value={formCategory}
                  onChange={(e) => setFormCategory(e.target.value as MemoryCategory)}
                  className="bg-[#020408] border border-slate-800 rounded-md px-2 py-1.5 text-[11px] font-mono text-[#e2e8f0] focus:border-[#00f0ff]/50 focus:outline-none"
                >
                  <option value="facts">Facts</option>
                  <option value="profile">Profile</option>
                  <option value="dates_reminders">Dates &amp; Reminders</option>
                  <option value="preferences">Preferences</option>
                  <option value="auto_learned">Auto-Learned</option>
                </select>
                <input
                  type="text"
                  value={formKey}
                  onChange={(e) => setFormKey(e.target.value)}
                  placeholder="Label (e.g. Launch Date)"
                  className="bg-[#020408] border border-slate-800 rounded-md px-2.5 py-1.5 text-[11px] text-[#e2e8f0] placeholder-[#475569] focus:border-[#00f0ff]/50 focus:outline-none"
                />
                <input
                  type="text"
                  value={formValue}
                  onChange={(e) => setFormValue(e.target.value)}
                  placeholder="Value to remember..."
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
                    {editingId ? 'Update' : 'Add Memory'}
                  </button>
                </div>
              </div>
            </form>

            {/* Vault Items List */}
            <div className="rounded-lg bg-[#04080f] border border-slate-800/90 max-h-52 overflow-y-auto custom-scrollbar">
              {filteredItems.length > 0 ? (
                <div className="p-2 space-y-1.5">
                  {filteredItems.map((item) => {
                    const meta = MEMORY_CATEGORY_META[item.category];
                    return (
                      <div
                        key={item.id}
                        className="flex items-start gap-2.5 p-2.5 rounded-lg bg-[#020408] border border-slate-800/80 hover:border-[#00f0ff]/30 transition-colors"
                      >
                        <span className={`w-1.5 h-1.5 rounded-full mt-1.5 shrink-0 ${meta.dotClass}`} />
                        <div className="flex-1 min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5 mb-0.5">
                            <span className="font-mono text-[10px] font-bold text-[#7df9ff]">{item.key}</span>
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
                          </div>
                          <p className="text-[11px] text-[#dcebf7] leading-relaxed break-words">{item.value}</p>
                          <div className="flex flex-wrap items-center gap-2 mt-1 font-mono text-[9px] text-[#64748b]">
                            <span>{new Date(item.updatedAt).toLocaleDateString()}</span>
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
                <div className="text-center py-7">
                  <Brain size={22} className="mx-auto text-violet-400/35 mb-1.5" />
                  <p className="font-mono text-[11px] text-[#64748b]">
                    {searchQuery || activeCategory !== 'all' ? 'No matching memories found' : 'NO_MEMORIES_STORED'}
                  </p>
                  <p className="text-[10px] text-[#475569] mt-0.5">
                    Share facts, dates, or preferences in chat — Mickey AI saves them automatically.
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
