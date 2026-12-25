import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import {
  Plus,
  X,
  Save,
  Download,
  FolderOpen,
  Undo2,
  Redo2,
  Search,
  Eye,
  Edit3,
  WrapText,
  Hash,
  Replace,
  Trash2,
  Check,
} from 'lucide-react';
import { downloadTextFile } from './toolTypes';
import { DataSourceStrip } from './toolComponents';

interface NoteTab {
  id: string;
  title: string;
  content: string;
  savedContent: string;
  updatedAt: number;
}

const STORAGE_KEY = 'mymickey_notepad_tabs_v1';

const DEFAULT_TAB: NoteTab = {
  id: 'tab-welcome',
  title: 'scratchpad.md',
  content: `# My Mickey AI — Scratchpad\n\nWrite notes, snippets, JSON configs, or Markdown checklists.\nEverything **auto-saves** locally in your browser with zero API keys required.\n\n## Shortcuts\n- **Ctrl/Cmd + S** — Save active tab\n- **Ctrl/Cmd + F** — Toggle Find & Replace\n\n> Tip: Switch on **Preview** above to render Markdown safely.`,
  savedContent: `# My Mickey AI — Scratchpad\n\nWrite notes, snippets, JSON configs, or Markdown checklists.\nEverything **auto-saves** locally in your browser with zero API keys required.\n\n## Shortcuts\n- **Ctrl/Cmd + S** — Save active tab\n- **Ctrl/Cmd + F** — Toggle Find & Replace\n\n> Tip: Switch on **Preview** above to render Markdown safely.`,
  updatedAt: Date.now(),
};

function renderInlineSafe(text: string): React.ReactNode[] {
  const parts: React.ReactNode[] = [];
  const regex = /(\*\*[^*]+\*\*|`[^`]+`|\*[^*]+\*|\[[^\]]+\]\((https?:\/\/[^\s)]+)\))/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let key = 0;
  while ((match = regex.exec(text)) !== null) {
    if (match.index > lastIndex) parts.push(text.slice(lastIndex, match.index));
    const token = match[0];
    if (token.startsWith('**') && token.endsWith('**')) {
      parts.push(<strong key={key++} className="text-[#f8fafc] font-bold">{token.slice(2, -2)}</strong>);
    } else if (token.startsWith('`') && token.endsWith('`')) {
      parts.push(
        <code key={key++} className="px-1.5 py-0.5 rounded bg-[#020408] border border-slate-800 text-[#00f0ff] text-[0.9em]">
          {token.slice(1, -1)}
        </code>
      );
    } else if (token.startsWith('*') && token.endsWith('*')) {
      parts.push(<em key={key++} className="text-[#cbd5e1] italic">{token.slice(1, -1)}</em>);
    } else if (match[2]) {
      const label = token.slice(1, token.indexOf(']'));
      parts.push(
        <span key={key++} className="text-[#00f0ff] underline decoration-[#00f0ff]/40" title={match[2]}>
          {label}
        </span>
      );
    }
    lastIndex = regex.lastIndex;
  }
  if (lastIndex < text.length) parts.push(text.slice(lastIndex));
  return parts;
}

const SafeMarkdownPreview: React.FC<{ markdown: string }> = ({ markdown }) => {
  const lines = markdown.split('\n');
  const elements: React.ReactNode[] = [];
  let inCode = false;
  let codeBuffer: string[] = [];

  lines.forEach((line, idx) => {
    if (line.trim().startsWith('```')) {
      if (inCode) {
        elements.push(
          <pre key={`code-${idx}`} className="p-3.5 rounded-lg bg-[#020408] border border-slate-800 text-[#00ff88] text-xs overflow-x-auto my-3">
            {codeBuffer.join('\n')}
          </pre>
        );
        codeBuffer = [];
        inCode = false;
      } else {
        inCode = true;
      }
      return;
    }
    if (inCode) {
      codeBuffer.push(line);
      return;
    }
    if (line.startsWith('### ')) {
      elements.push(<h3 key={idx} className="text-sm font-bold text-[#00f0ff] mt-4 mb-1.5">{renderInlineSafe(line.slice(4))}</h3>);
    } else if (line.startsWith('## ')) {
      elements.push(<h2 key={idx} className="text-base font-bold text-[#e2e8f0] border-b border-slate-800 pb-1 mt-5 mb-2">{renderInlineSafe(line.slice(3))}</h2>);
    } else if (line.startsWith('# ')) {
      elements.push(<h1 key={idx} className="text-xl font-bold text-[#f8fafc] border-b border-slate-800 pb-2 mb-3">{renderInlineSafe(line.slice(2))}</h1>);
    } else if (line.startsWith('> ')) {
      elements.push(<blockquote key={idx} className="px-3.5 py-2 my-2 rounded-lg bg-[#031018]/70 border border-[#00f0ff]/25 text-[#cbd5e1] text-xs">{renderInlineSafe(line.slice(2))}</blockquote>);
    } else if (line.trim().startsWith('- ') || line.trim().startsWith('* ')) {
      elements.push(<li key={idx} className="ml-5 list-disc text-xs text-[#cbd5e1] leading-relaxed">{renderInlineSafe(line.trim().slice(2))}</li>);
    } else if (line.trim() === '') {
      elements.push(<div key={idx} className="h-2" />);
    } else {
      elements.push(<p key={idx} className="text-xs text-[#cbd5e1] leading-relaxed my-1">{renderInlineSafe(line)}</p>);
    }
  });

  if (inCode && codeBuffer.length > 0) {
    elements.push(
      <pre key="code-final" className="p-3.5 rounded-lg bg-[#020408] border border-slate-800 text-[#00ff88] text-xs overflow-x-auto my-3">
        {codeBuffer.join('\n')}
      </pre>
    );
  }
  return <div className="p-5 space-y-0.5 overflow-y-auto h-full custom-scrollbar">{elements}</div>;
};

export const NotepadTool: React.FC = () => {
  const [tabs, setTabs] = useState<NoteTab[]>(() => [DEFAULT_TAB]);
  const [activeId, setActiveId] = useState<string>(DEFAULT_TAB.id);
  const [editingTabId, setEditingTabId] = useState<string | null>(null);
  const [editingTitle, setEditingTitle] = useState('');
  const [showLineNumbers, setShowLineNumbers] = useState(true);
  const [wordWrap, setWordWrap] = useState(true);
  const [fontSize, setFontSize] = useState(13);
  const [previewMode, setPreviewMode] = useState(false);
  const [showFind, setShowFind] = useState(false);
  const [findText, setFindText] = useState('');
  const [replaceText, setReplaceText] = useState('');
  const [savedNotice, setSavedNotice] = useState(false);
  const [undoStacks, setUndoStacks] = useState<Record<string, string[]>>({});
  const [redoStacks, setRedoStacks] = useState<Record<string, string[]>>({});
  const fileInputRef = useRef<HTMLInputElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const hydratedRef = useRef(false);

  // Load saved tabs from localStorage on mount
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as NoteTab[];
        if (Array.isArray(parsed) && parsed.length > 0) {
          setTabs(parsed);
          setActiveId(parsed[0].id);
        }
      }
    } catch {
      // Ignore storage errors cleanly
    } finally {
      hydratedRef.current = true;
    }
  }, []);

  // Auto-save to localStorage
  useEffect(() => {
    if (!hydratedRef.current) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(tabs));
    } catch {
      // Ignore quota errors cleanly
    }
  }, [tabs]);

  const activeTab = tabs.find((t) => t.id === activeId) || tabs[0];

  const updateContent = useCallback(
    (newContent: string, pushUndo = true) => {
      if (!activeTab) return;
      if (pushUndo) {
        setUndoStacks((prev) => ({
          ...prev,
          [activeTab.id]: [...(prev[activeTab.id] || []).slice(-39), activeTab.content],
        }));
        setRedoStacks((prev) => ({ ...prev, [activeTab.id]: [] }));
      }
      setTabs((prev) =>
        prev.map((t) => (t.id === activeTab.id ? { ...t, content: newContent, updatedAt: Date.now() } : t))
      );
    },
    [activeTab]
  );

  const handleSave = useCallback(() => {
    if (!activeTab) return;
    setTabs((prev) => prev.map((t) => (t.id === activeTab.id ? { ...t, savedContent: t.content } : t)));
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 1400);
  }, [activeTab]);

  const handleUndo = useCallback(() => {
    if (!activeTab) return;
    const stack = undoStacks[activeTab.id] || [];
    if (stack.length === 0) return;
    const prevVal = stack[stack.length - 1];
    setUndoStacks((prev) => ({ ...prev, [activeTab.id]: stack.slice(0, -1) }));
    setRedoStacks((prev) => ({ ...prev, [activeTab.id]: [...(prev[activeTab.id] || []), activeTab.content] }));
    setTabs((prev) => prev.map((t) => (t.id === activeTab.id ? { ...t, content: prevVal } : t)));
  }, [activeTab, undoStacks]);

  const handleRedo = useCallback(() => {
    if (!activeTab) return;
    const stack = redoStacks[activeTab.id] || [];
    if (stack.length === 0) return;
    const nextVal = stack[stack.length - 1];
    setRedoStacks((prev) => ({ ...prev, [activeTab.id]: stack.slice(0, -1) }));
    setUndoStacks((prev) => ({ ...prev, [activeTab.id]: [...(prev[activeTab.id] || []), activeTab.content] }));
    setTabs((prev) => prev.map((t) => (t.id === activeTab.id ? { ...t, content: nextVal } : t)));
  }, [activeTab, redoStacks]);

  // Keyboard shortcuts
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        handleSave();
      } else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'f') {
        e.preventDefault();
        setShowFind((v) => !v);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [handleSave]);

  const addTab = () => {
    const id = `tab-${Date.now()}`;
    const newTab: NoteTab = {
      id,
      title: `note-${tabs.length + 1}.txt`,
      content: '',
      savedContent: '',
      updatedAt: Date.now(),
    };
    setTabs((prev) => [...prev, newTab]);
    setActiveId(id);
    setPreviewMode(false);
  };

  const closeTab = (id: string) => {
    if (tabs.length === 1) {
      updateContent('');
      return;
    }
    const next = tabs.filter((t) => t.id !== id);
    setTabs(next);
    if (activeId === id) setActiveId(next[0].id);
  };

  const handleOpenFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const content = typeof reader.result === 'string' ? reader.result : '';
      const id = `tab-${Date.now()}`;
      setTabs((prev) => [...prev, { id, title: file.name, content, savedContent: content, updatedAt: Date.now() }]);
      setActiveId(id);
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const matchCount = useMemo(() => {
    if (!findText || !activeTab) return 0;
    const escaped = findText.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return (activeTab.content.match(new RegExp(escaped, 'gi')) || []).length;
  }, [findText, activeTab]);

  const handleReplaceAll = () => {
    if (!findText || !activeTab) return;
    const escaped = findText.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    updateContent(activeTab.content.replace(new RegExp(escaped, 'gi'), replaceText));
  };

  const handleReplaceOne = () => {
    if (!findText || !activeTab) return;
    const idx = activeTab.content.toLowerCase().indexOf(findText.toLowerCase());
    if (idx === -1) return;
    const next = activeTab.content.slice(0, idx) + replaceText + activeTab.content.slice(idx + findText.length);
    updateContent(next);
    window.setTimeout(() => {
      if (textareaRef.current) {
        textareaRef.current.focus();
        textareaRef.current.setSelectionRange(idx, idx + replaceText.length);
      }
    }, 10);
  };

  const stats = useMemo(() => {
    const text = activeTab?.content || '';
    const words = text.trim() ? text.trim().split(/\s+/).length : 0;
    const lines = text.split('\n').length;
    const chars = text.length;
    const bytes = new Blob([text]).size;
    return { words, lines, chars, bytes };
  }, [activeTab]);

  const lineNumbers = useMemo(() => Array.from({ length: stats.lines }, (_, i) => i + 1), [stats.lines]);

  return (
    <div className="space-y-4">
      <DataSourceStrip mode="live" label="100% in-browser editor with localStorage auto-save" detail="Ctrl/Cmd+S Save · Ctrl/Cmd+F Find" />

      <div className="rounded-xl bg-[#04080f]/95 border border-violet-400/35 overflow-hidden shadow-[0_20px_54px_rgba(0,0,0,0.75)] flex flex-col">
        {/* Tabs Bar */}
        <div className="flex items-center gap-1 px-2 pt-2 bg-[#020408] border-b border-slate-800/90 overflow-x-auto custom-scrollbar">
          {tabs.map((tab) => {
            const active = tab.id === activeTab?.id;
            const dirty = tab.content !== tab.savedContent;
            return (
              <div
                key={tab.id}
                onClick={() => setActiveId(tab.id)}
                onDoubleClick={() => {
                  setEditingTabId(tab.id);
                  setEditingTitle(tab.title);
                }}
                className={`group flex items-center gap-2 px-3 py-2 rounded-t-lg border-t border-x text-[11px] cursor-pointer shrink-0 transition-colors ${
                  active
                    ? 'bg-[#04080f] border-violet-400/45 text-[#e2e8f0]'
                    : 'bg-transparent border-transparent text-[#64748b] hover:text-[#cbd5e1]'
                }`}
              >
                {editingTabId === tab.id ? (
                  <input
                    autoFocus
                    value={editingTitle}
                    onChange={(e) => setEditingTitle(e.target.value)}
                    onBlur={() => {
                      const next = editingTitle.trim() || tab.title;
                      setTabs((prev) => prev.map((t) => (t.id === tab.id ? { ...t, title: next } : t)));
                      setEditingTabId(null);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') (e.target as HTMLInputElement).blur();
                    }}
                    className="w-28 bg-[#020408] border border-violet-400/50 rounded px-1 text-[11px] text-[#e2e8f0] focus:outline-none"
                  />
                ) : (
                  <span className="truncate max-w-[140px]">
                    {tab.title}
                    {dirty ? ' *' : ''}
                  </span>
                )}
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    closeTab(tab.id);
                  }}
                  aria-label={`Close ${tab.title}`}
                  className="text-[#475569] hover:text-red-400 transition-colors"
                >
                  <X size={12} />
                </button>
              </div>
            );
          })}
          <button
            type="button"
            onClick={addTab}
            className="p-2 text-[#64748b] hover:text-[#00f0ff] transition-colors shrink-0"
            aria-label="New tab"
            title="New tab"
          >
            <Plus size={14} />
          </button>
        </div>

        {/* Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 bg-[#03060b] border-b border-slate-800/80 text-[10px]">
          <div className="flex flex-wrap items-center gap-1.5">
            <input ref={fileInputRef} type="file" accept=".txt,.md,.json,.js,.ts,.tsx,.css,.html,.csv,.log,.yml,.yaml" className="hidden" onChange={handleOpenFile} />
            <button type="button" onClick={handleSave} className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-[#03120c] border border-[#00ff88]/40 text-[#00ff88] hover:border-[#00ff88] transition-colors">
              {savedNotice ? <Check size={12} /> : <Save size={12} />} {savedNotice ? 'Saved' : 'Save'}
            </button>
            <button type="button" onClick={() => fileInputRef.current?.click()} className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-[#020408] border border-slate-800 text-[#94a3b8] hover:text-[#e2e8f0] hover:border-slate-600 transition-colors">
              <FolderOpen size={12} /> Open
            </button>
            <button type="button" onClick={() => activeTab && downloadTextFile(activeTab.title, activeTab.content)} className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-[#020408] border border-slate-800 text-[#94a3b8] hover:text-[#00f0ff] hover:border-[#00f0ff]/45 transition-colors">
              <Download size={12} /> Download
            </button>
            <button type="button" onClick={handleUndo} disabled={(undoStacks[activeTab?.id || ''] || []).length === 0} className="p-1.5 rounded-md bg-[#020408] border border-slate-800 text-[#94a3b8] hover:text-[#e2e8f0] disabled:opacity-35" title="Undo">
              <Undo2 size={13} />
            </button>
            <button type="button" onClick={handleRedo} disabled={(redoStacks[activeTab?.id || ''] || []).length === 0} className="p-1.5 rounded-md bg-[#020408] border border-slate-800 text-[#94a3b8] hover:text-[#e2e8f0] disabled:opacity-35" title="Redo">
              <Redo2 size={13} />
            </button>
            <button type="button" onClick={() => setShowFind((v) => !v)} className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border transition-colors ${showFind ? 'bg-[#0c0614] border-violet-400/55 text-violet-300' : 'bg-[#020408] border-slate-800 text-[#94a3b8] hover:text-[#e2e8f0]'}`}>
              <Search size={12} /> Find
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button type="button" onClick={() => setShowLineNumbers((v) => !v)} className={`p-1.5 rounded-md border transition-colors ${showLineNumbers ? 'bg-[#031018] border-[#00f0ff]/45 text-[#00f0ff]' : 'bg-[#020408] border-slate-800 text-[#64748b]'}`} title="Toggle line numbers">
              <Hash size={13} />
            </button>
            <button type="button" onClick={() => setWordWrap((v) => !v)} className={`p-1.5 rounded-md border transition-colors ${wordWrap ? 'bg-[#031018] border-[#00f0ff]/45 text-[#00f0ff]' : 'bg-[#020408] border-slate-800 text-[#64748b]'}`} title="Toggle word wrap">
              <WrapText size={13} />
            </button>
            <select
              aria-label="Font size"
              value={fontSize}
              onChange={(e) => setFontSize(Number(e.target.value))}
              className="bg-[#020408] border border-slate-800 rounded-md px-2 py-1 text-[10px] text-[#cbd5e1] focus:outline-none"
            >
              {[11, 12, 13, 14, 16, 18].map((sz) => (
                <option key={sz} value={sz} className="bg-[#03060b]">{sz}px</option>
              ))}
            </select>
            <button type="button" onClick={() => setPreviewMode((v) => !v)} className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border font-semibold transition-colors ${previewMode ? 'bg-[#0c0614] border-violet-400/55 text-violet-300' : 'bg-[#020408] border-slate-800 text-[#94a3b8] hover:text-[#e2e8f0]'}`}>
              {previewMode ? <Edit3 size={12} /> : <Eye size={12} />} {previewMode ? 'Edit' : 'Preview'}
            </button>
            <button type="button" onClick={() => updateContent('')} className="p-1.5 rounded-md bg-[#020408] border border-slate-800 text-[#64748b] hover:text-red-400" title="Clear note">
              <Trash2 size={13} />
            </button>
          </div>
        </div>

        {/* Find & Replace */}
        {showFind && (
          <div className="flex flex-wrap items-center gap-2 px-3 py-2 bg-[#050a12] border-b border-slate-800/80 text-[11px]">
            <input
              type="text"
              value={findText}
              onChange={(e) => setFindText(e.target.value)}
              placeholder="Find..."
              className="bg-[#020408] border border-slate-800 rounded px-2.5 py-1 text-[#e2e8f0] w-36 focus:border-violet-400/55 focus:outline-none"
            />
            <input
              type="text"
              value={replaceText}
              onChange={(e) => setReplaceText(e.target.value)}
              placeholder="Replace with..."
              className="bg-[#020408] border border-slate-800 rounded px-2.5 py-1 text-[#e2e8f0] w-36 focus:border-violet-400/55 focus:outline-none"
            />
            <button type="button" onClick={handleReplaceOne} className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-[#020408] border border-slate-700 text-[#cbd5e1] hover:border-[#00f0ff]/50">
              <Replace size={11} /> Replace
            </button>
            <button type="button" onClick={handleReplaceAll} className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-[#0c0614] border border-violet-400/45 text-violet-300 hover:border-violet-400">
              Replace All
            </button>
            <span className="text-[10px] text-[#94a3b8] tabular-nums ml-auto">
              {findText ? `${matchCount} match${matchCount === 1 ? '' : 'es'}` : 'Type to search'}
            </span>
          </div>
        )}

        {/* Editor / Preview Surface */}
        <div className="h-[420px] sm:h-[480px] bg-[#020408] relative flex overflow-hidden">
          {previewMode ? (
            <div className="w-full h-full">
              <SafeMarkdownPreview markdown={activeTab?.content || ''} />
            </div>
          ) : (
            <>
              {showLineNumbers && (
                <div
                  aria-hidden="true"
                  className="select-none py-4 px-3 text-right bg-[#03060a] border-r border-slate-800/80 text-[#475569] overflow-hidden tabular-nums shrink-0"
                  style={{ fontSize: `${fontSize}px`, lineHeight: 1.6 }}
                >
                  {lineNumbers.map((num) => (
                    <div key={num}>{num}</div>
                  ))}
                </div>
              )}
              <textarea
                ref={textareaRef}
                value={activeTab?.content || ''}
                onChange={(e) => updateContent(e.target.value)}
                spellCheck={false}
                placeholder="Start typing notes, JSON, Markdown, or scripts..."
                className={`flex-1 w-full h-full p-4 bg-transparent text-[#e2e8f0] placeholder-[#475569] focus:outline-none resize-none custom-scrollbar ${
                  wordWrap ? 'whitespace-pre-wrap' : 'whitespace-pre overflow-x-auto'
                }`}
                style={{ fontSize: `${fontSize}px`, lineHeight: 1.6 }}
              />
            </>
          )}
        </div>

        {/* Status Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-2 bg-[#03060b] border-t border-slate-800/85 text-[10px] text-[#94a3b8] tabular-nums">
          <div className="flex items-center gap-3">
            <span>Words: <strong className="text-[#e2e8f0]">{stats.words}</strong></span>
            <span>Chars: <strong className="text-[#e2e8f0]">{stats.chars}</strong></span>
            <span>Lines: <strong className="text-[#e2e8f0]">{stats.lines}</strong></span>
            <span>Bytes: <strong className="text-[#e2e8f0]">{stats.bytes}</strong></span>
          </div>
          <span className="text-[#00ff88]">Auto-saved locally</span>
        </div>
      </div>
    </div>
  );
};
