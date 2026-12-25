import React, { useState, useRef, useEffect } from 'react';
import {
  Search,
  Plus,
  MoreVertical,
  Terminal,
  Share2,
  Copy,
  Download,
  Trash2,
  X,
  Edit2,
  Check,
  AlertTriangle,
  Activity,
  Zap,
} from 'lucide-react';
import { ChatSession } from '../types';

interface SidebarProps {
  sessions: ChatSession[];
  onSelect: (id: string) => void;
  onCreate: () => void;
  onDelete: (id: string) => void;
  onRename?: (id: string, newName: string) => void;
  isOpen: boolean;
}

const Sidebar: React.FC<SidebarProps> = ({ sessions, onSelect, onCreate, onDelete, onRename, isOpen }) => {
  const [activeMenu, setActiveMenu] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState('');
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);
  const editInputRef = useRef<HTMLInputElement>(null);

  // Focus edit input when editing starts
  useEffect(() => {
    if (editingId && editInputRef.current) {
      editInputRef.current.focus();
      editInputRef.current.select();
    }
  }, [editingId]);

  // Filter sessions by search query
  const filteredSessions = sessions.filter(s => {
    if (!searchQuery.trim()) return true;
    const query = searchQuery.toLowerCase();
    // Search in session name
    if (s.name.toLowerCase().includes(query)) return true;
    // Search in messages
    return s.messages.some(m => m.text.toLowerCase().includes(query));
  });

  const startRename = (e: React.MouseEvent, session: ChatSession) => {
    e.stopPropagation();
    setEditingId(session.id);
    setEditingName(session.name);
    setActiveMenu(null);
  };

  const saveRename = (id: string) => {
    if (editingName.trim() && onRename) {
      onRename(id, editingName.trim());
    }
    setEditingId(null);
    setEditingName('');
  };

  const cancelRename = () => {
    setEditingId(null);
    setEditingName('');
  };

  const handleAction = async (e: React.MouseEvent, id: string, action: string) => {
    e.stopPropagation();
    const session = sessions.find(s => s.id === id);
    if (!session) return;

    switch (action) {
      case 'share':
        navigator.clipboard.writeText(`NEURAL_PROTOCOL_UPLINK_${id}`);
        { const { toast: t } = await import('./Toast'); t.success('Copied', 'Session ID copied to clipboard.'); }
        break;
      case 'copy':
        navigator.clipboard.writeText(JSON.stringify(session, null, 2));
        { const { toast: t } = await import('./Toast'); t.success('Copied', 'Session log copied to clipboard.'); }
        break;
      case 'download':
        const blob = new Blob([JSON.stringify(session, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${session.name}_DATA_BUNDLE.json`;
        a.click();
        break;
      case 'delete':
        setDeleteConfirmId(id);
        break;
    }
    setActiveMenu(null);
  };

  const confirmDelete = (id: string) => {
    onDelete(id);
    setDeleteConfirmId(null);
  };

  return (
    <aside
      className={`workspace-panel workspace-panel--left absolute top-0 left-0 h-full w-[85%] sm:w-64 md:w-72 bg-[#020408] backdrop-blur-xl border-r border-slate-800/85 transition-transform duration-500 ease-out z-[100] flex flex-col font-mono text-[#e2e8f0] overflow-hidden shadow-[20px_0_70px_rgba(0,0,0,0.92)] ${
        isOpen ? 'translate-x-0' : '-translate-x-full'
      }`}
    >
      {/* Inline Keyframes for Cyberpunk Scanline & Equalizer */}
      <style>{`
        @keyframes sidebarScanline {
          0% { transform: translateY(-100%); }
          100% { transform: translateY(100vh); }
        }
        @keyframes sidebarEq {
          0%, 100% { transform: scaleY(0.3); opacity: 0.55; }
          50% { transform: scaleY(1); opacity: 1; }
        }
        @keyframes sidebarLightSweep {
          0% { transform: translateX(-120%); opacity: 0; }
          18% { opacity: 0.8; }
          82% { opacity: 0.8; }
          100% { transform: translateX(360%); opacity: 0; }
        }
        @media (prefers-reduced-motion: reduce) {
          .sb-motion { animation: none !important; transition: none !important; }
        }
      `}</style>

      {/* Deep Grid & Subtle Scanline Overlay */}
      <div
        className="absolute inset-0 pointer-events-none opacity-20"
        style={{
          backgroundImage:
            'linear-gradient(rgba(0,240,255,0.035) 1px, transparent 1px), linear-gradient(90deg, rgba(0,240,255,0.035) 1px, transparent 1px)',
          backgroundSize: '36px 36px',
        }}
        aria-hidden="true"
      />
      <div
        className="absolute inset-0 pointer-events-none opacity-[0.03]"
        style={{
          backgroundImage:
            'repeating-linear-gradient(0deg, #00f0ff 0px, #00f0ff 1px, transparent 1px, transparent 4px)',
        }}
        aria-hidden="true"
      />
      <div
        className="sb-motion absolute left-0 right-0 h-16 pointer-events-none opacity-[0.035] bg-gradient-to-b from-transparent via-[#00f0ff] to-transparent"
        style={{ animation: 'sidebarScanline 9s linear infinite' }}
        aria-hidden="true"
      />

      {/* TOP HEADER BAR */}
      <div className="relative z-10 flex items-center justify-between px-4 py-3.5 border-b border-slate-800/85 bg-[#03060b]/95 backdrop-blur-md overflow-hidden">
        <div
          className="pointer-events-none absolute inset-x-0 bottom-0 h-[1px] overflow-hidden"
          aria-hidden="true"
        >
          <span
            className="sb-motion block h-full w-1/3 bg-gradient-to-r from-transparent via-[#00ff88]/75 to-transparent"
            style={{ animation: 'sidebarLightSweep 4.8s ease-in-out infinite' }}
          />
        </div>
        <div className="flex items-center gap-3 min-w-0">
          <div className="relative p-2 rounded-lg bg-[#03120c] border border-[#00ff88]/40 shadow-[0_0_10px_rgba(0,255,136,0.16)] flex-shrink-0">
            <Terminal size={16} className="text-[#00ff88] animate-pulse" />
            <span className="absolute -top-0.5 -left-0.5 w-1.5 h-1.5 border-t border-l border-[#00ff88]" />
            <span className="absolute -bottom-0.5 -right-0.5 w-1.5 h-1.5 border-b border-r border-[#00f0ff]" />
          </div>
          <div className="min-w-0">
            <h2 className="text-[#00ff88] font-bold uppercase tracking-[0.2em] text-xs sm:text-sm truncate">
              SESSION_VAULT
            </h2>
            <p className="text-[8px] text-[#64748b] uppercase tracking-[0.22em] mt-0.5">
              LOGS: <span className="text-[#00f0ff]">{sessions.length}</span> // ACTIVE
            </p>
          </div>
        </div>
        <span className="inline-flex items-center gap-1.5 text-[9px] px-2 py-0.5 rounded-full bg-[#03120c] border border-[#00ff88]/35 text-[#00ff88] font-bold tracking-widest flex-shrink-0">
          <span
            className="sb-motion w-1.5 h-1.5 rounded-full bg-[#00ff88] shadow-[0_0_6px_#00ff88] animate-pulse"
            aria-hidden="true"
          />
          LIVE
        </span>
      </div>

      {/* NEW SESSION + SEARCH BAR */}
      <div className="relative z-10 px-4 pt-4 pb-3">
        <div className="flex space-x-2">
          <button
            onClick={onCreate}
            title="New Session"
            className="flex-shrink-0 bg-[#03120c] hover:bg-[#051f15] text-[#00ff88] p-2 rounded-lg border border-[#00ff88]/40 hover:border-[#00ff88]/80 transition-all shadow-[0_0_10px_rgba(0,255,136,0.12)] hover:shadow-[0_0_14px_rgba(0,255,136,0.25)]"
          >
            <Plus size={18} />
          </button>
          <div className="relative flex-grow">
            <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#64748b]" />
            <input
              type="text"
              placeholder="Search logs..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-8 py-2 text-xs bg-[#03060b] text-[#e2e8f0] placeholder-[#475569] border border-slate-800/90 rounded-lg focus:outline-none focus:border-[#00ff88]/55 focus:ring-1 focus:ring-[#00ff88]/15 font-mono transition-all shadow-[inset_0_2px_6px_rgba(0,0,0,0.65)]"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#64748b] hover:text-[#e2e8f0] transition-colors"
              >
                <X size={12} />
              </button>
            )}
          </div>
        </div>

        {/* Search results indicator */}
        {searchQuery && (
          <div className="mt-2.5 px-2.5 py-1.5 bg-[#03120c] border border-[#00ff88]/30 rounded-lg text-[9px] text-[#00ff88] font-mono tracking-wider">
            Found {filteredSessions.length} session{filteredSessions.length !== 1 ? 's' : ''} matching "{searchQuery}"
          </div>
        )}
      </div>

      {/* SESSIONS LIST */}
      <div className="relative z-10 flex-grow overflow-y-auto px-4 pb-4 space-y-2.5 custom-scrollbar">
        {filteredSessions.map(s => (
          <div key={s.id} className="relative group">
            <button
              onClick={() => !editingId && onSelect(s.id)}
              className={`relative w-full text-left flex items-center justify-between p-3.5 rounded-xl border transition-all duration-300 overflow-hidden ${
                s.active
                  ? 'bg-[#040c0e]/95 border-[#00ff88]/50 text-[#e2e8f0] shadow-[inset_0_1px_0_rgba(0,255,136,0.12),0_0_14px_rgba(0,255,136,0.1)]'
                  : 'bg-[#03060b]/85 border-slate-800/80 text-slate-400 hover:border-slate-700 hover:bg-[#050a12] hover:text-[#e2e8f0]'
              }`}
            >
              {/* Corner brackets & live top light-trace for active session */}
              {s.active && (
                <>
                  <div
                    className="pointer-events-none absolute inset-x-0 top-0 h-[1px] overflow-hidden"
                    aria-hidden="true"
                  >
                    <span
                      className="sb-motion block h-full w-1/3 bg-gradient-to-r from-transparent via-[#00ff88]/80 to-transparent"
                      style={{ animation: 'sidebarLightSweep 4.2s ease-in-out infinite' }}
                    />
                  </div>
                  <span className="absolute top-0 left-0 w-2 h-2 border-t border-l border-[#00ff88] pointer-events-none" />
                  <span className="absolute bottom-0 right-0 w-2 h-2 border-b border-r border-[#00f0ff] pointer-events-none" />
                </>
              )}

              <div className="flex flex-col gap-1 overflow-hidden flex-grow">
                {editingId === s.id ? (
                  <div className="flex items-center gap-1.5" onClick={(e) => e.stopPropagation()}>
                    <input
                      ref={editInputRef}
                      type="text"
                      value={editingName}
                      onChange={(e) => setEditingName(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') saveRename(s.id);
                        if (e.key === 'Escape') cancelRename();
                      }}
                      className="flex-grow min-w-0 text-[11px] font-bold font-mono uppercase tracking-wider bg-[#020408] border border-[#00ff88]/55 rounded px-2 py-1 text-[#00ff88] focus:outline-none"
                    />
                    <button
                      onClick={() => saveRename(s.id)}
                      className="p-1 text-[#00ff88] hover:bg-emerald-500/15 rounded"
                    >
                      <Check size={12} />
                    </button>
                    <button
                      onClick={cancelRename}
                      className="p-1 text-red-400 hover:bg-red-500/15 rounded"
                    >
                      <X size={12} />
                    </button>
                  </div>
                ) : (
                  <span
                    className={`text-[11px] font-bold font-mono truncate uppercase tracking-wider ${
                      s.active ? 'text-[#e2e8f0]' : ''
                    }`}
                  >
                    {s.name}
                  </span>
                )}
                <div className="flex items-center gap-2">
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${
                      s.active ? 'sb-motion bg-[#00ff88] shadow-[0_0_6px_#00ff88] animate-pulse' : 'bg-slate-700'
                    }`}
                  />
                  <span
                    className={`text-[8px] uppercase font-mono tracking-widest ${
                      s.active ? 'sb-motion text-[#00ff88]/85 animate-pulse' : 'text-[#64748b]'
                    }`}
                  >
                    {s.messages.length} pkts
                  </span>
                </div>
              </div>
              {!editingId && (
                <div
                  onClick={(e) => {
                    e.stopPropagation();
                    setActiveMenu(activeMenu === s.id ? null : s.id);
                  }}
                  className="p-1 rounded hover:bg-slate-800/80 transition-colors flex-shrink-0"
                >
                  <MoreVertical size={14} className="text-[#64748b] hover:text-[#e2e8f0]" />
                </div>
              )}
            </button>

            {/* Session Actions Dropdown */}
            {activeMenu === s.id && (
              <div className="cyber-popover absolute right-0 top-full mt-1.5 w-48 bg-[#03060b]/98 backdrop-blur-md border border-slate-700/80 rounded-lg shadow-[0_16px_40px_rgba(0,0,0,0.92),0_0_12px_rgba(0,240,255,0.08)] z-[110] overflow-hidden animate-in fade-in zoom-in-95 duration-200">
                <div className="px-2.5 py-2 border-b border-slate-800/85 flex justify-between items-center bg-[#020408]">
                  <span className="text-[8px] text-[#64748b] font-mono tracking-[0.2em] uppercase">
                    Protocol Actions
                  </span>
                  <button
                    onClick={() => setActiveMenu(null)}
                    className="text-[#64748b] hover:text-[#e2e8f0] transition-colors"
                  >
                    <X size={10} />
                  </button>
                </div>
                <div className="p-1 space-y-0.5">
                  <button
                    onClick={(e) => startRename(e, s)}
                    className="w-full flex items-center gap-3 px-3 py-2 text-[10px] text-slate-300 hover:bg-[#06111c] hover:text-[#00f0ff] rounded transition-colors uppercase font-mono"
                  >
                    <Edit2 size={12} /> Rename Session
                  </button>
                  <button
                    onClick={(e) => handleAction(e, s.id, 'share')}
                    className="w-full flex items-center gap-3 px-3 py-2 text-[10px] text-slate-300 hover:bg-[#03120c] hover:text-[#00ff88] rounded transition-colors uppercase font-mono"
                  >
                    <Share2 size={12} /> Share Uplink
                  </button>
                  <button
                    onClick={(e) => handleAction(e, s.id, 'copy')}
                    className="w-full flex items-center gap-3 px-3 py-2 text-[10px] text-slate-300 hover:bg-[#06111c] hover:text-[#00f0ff] rounded transition-colors uppercase font-mono"
                  >
                    <Copy size={12} /> Copy Manifest
                  </button>
                  <button
                    onClick={(e) => handleAction(e, s.id, 'download')}
                    className="w-full flex items-center gap-3 px-3 py-2 text-[10px] text-slate-300 hover:bg-[#0c0614] hover:text-violet-300 rounded transition-colors uppercase font-mono"
                  >
                    <Download size={12} /> Sync Bundle (ZIP)
                  </button>
                  <button
                    onClick={(e) => handleAction(e, s.id, 'delete')}
                    className="w-full flex items-center gap-3 px-3 py-2 text-[10px] text-red-400/90 hover:bg-[#140507] hover:text-red-300 rounded transition-colors uppercase font-mono mt-1 border-t border-slate-800/80 pt-2"
                  >
                    <Trash2 size={12} /> Purge Protocol
                  </button>
                </div>
              </div>
            )}

            {/* Delete Confirmation Modal */}
            {deleteConfirmId === s.id && (
              <div className="fixed inset-0 z-[200] flex items-center justify-center bg-black/90 backdrop-blur-sm p-4">
                <div className="cyber-dialog relative w-80 bg-[#04070d] border border-red-500/45 rounded-xl shadow-[0_24px_60px_rgba(0,0,0,0.95),0_0_24px_rgba(239,68,68,0.14)] overflow-hidden animate-in fade-in zoom-in-95">
                  <span className="absolute top-0 left-0 w-2.5 h-2.5 border-t border-l border-red-400 pointer-events-none" />
                  <span className="absolute bottom-0 right-0 w-2.5 h-2.5 border-b border-r border-red-400 pointer-events-none" />

                  <div className="p-4 border-b border-red-500/20 bg-gradient-to-r from-red-950/50 to-transparent">
                    <div className="flex items-center gap-3 text-red-300">
                      <AlertTriangle size={18} />
                      <h3 className="font-bold text-xs uppercase tracking-[0.2em]">Confirm Purge</h3>
                    </div>
                  </div>
                  <div className="p-4">
                    <p className="text-slate-400 text-xs leading-relaxed mb-4">
                      Are you sure you want to delete{' '}
                      <span className="text-[#e2e8f0] font-mono font-bold">"{s.name}"</span>? This action cannot be undone.
                    </p>
                    <div className="flex gap-2">
                      <button
                        onClick={() => setDeleteConfirmId(null)}
                        className="flex-1 px-4 py-2 text-[10px] font-bold uppercase tracking-widest bg-[#020408] hover:bg-[#08101a] text-slate-300 border border-slate-700/80 rounded-lg transition-colors"
                      >
                        Cancel
                      </button>
                      <button
                        onClick={() => confirmDelete(s.id)}
                        className="flex-1 px-4 py-2 text-[10px] font-bold uppercase tracking-widest bg-red-950/60 hover:bg-red-900/60 text-red-300 border border-red-500/50 rounded-lg hover:shadow-[0_0_12px_rgba(239,68,68,0.25)] transition-all"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        ))}
      </div>

      {/* BOTTOM STATUS FOOTER BAR */}
      <div className="relative z-10 px-4 py-3 border-t border-slate-800/85 bg-[#020408]/95">
        <div className="flex items-center justify-between text-[8px] text-[#64748b] uppercase tracking-[0.2em]">
          <div className="flex items-center gap-1.5">
            <Activity size={11} className="text-[#00ff88] animate-pulse" />
            <span>SECURE_FS</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="flex gap-[3px] items-end h-3">
              {[0.5, 0.9, 0.6, 1, 0.45, 0.8].map((peak, i) => (
                <span
                  key={i}
                  className="sb-motion w-[2px] rounded-sm bg-gradient-to-t from-cyan-600 to-[#00ff88]"
                  style={{
                    height: `${Math.round(peak * 10)}px`,
                    animation: `sidebarEq ${0.85 + (i % 3) * 0.2}s ease-in-out infinite`,
                    animationDelay: `${i * 80}ms`,
                  }}
                />
              ))}
            </div>
            <span className="text-[#64748b]">Node_Protocol_v3</span>
            <Zap size={11} className="text-[#00f0ff]/80" />
          </div>
        </div>
      </div>
    </aside>
  );
};

export default Sidebar;