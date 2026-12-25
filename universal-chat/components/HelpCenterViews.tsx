import React, { useState, useRef, useEffect, useMemo } from 'react';
import {
  ArrowLeft,
  X,
  Bug,
  Headphones,
  Wrench,
  FlaskConical,
  Gift,
  Send,
  Image,
  Loader2,
  Check,
  Activity,
  Zap,
  ShieldCheck,
  Clock,
  Paperclip,
  MessageSquare,
  Code2,
  Sparkles,
  Search,
  Mic,
  BarChart3,
  Cpu,
  Sliders,
  Trophy,
  Star,
  Copy,
  Layers,
  Terminal,
  Mail,
} from 'lucide-react';

export type HelpViewId = 'bug' | 'support' | 'tools' | 'lab' | 'rewards';

export interface HelpOverlayShellProps {
  viewId: HelpViewId;
  title: string;
  subtitle: string;
  routePath: string;
  accentColor: 'red' | 'green' | 'purple' | 'amber' | 'pink';
  icon: React.ComponentType<{ size?: number; className?: string }>;
  isOpen: boolean;
  onBack: () => void;
  onCloseAll: () => void;
  children: React.ReactNode;
}

const ACCENT_MAP: Record<
  HelpOverlayShellProps['accentColor'],
  {
    text: string;
    badge: string;
    iconBox: string;
    corner: string;
    beam: string;
  }
> = {
  red: {
    text: 'text-red-400',
    badge: 'bg-[#140507] border-red-500/45 text-red-400',
    iconBox: 'bg-[#140507] border-red-500/45 text-red-400',
    corner: 'border-red-400/75',
    beam: 'via-red-400/70',
  },
  green: {
    text: 'text-[#00ff88]',
    badge: 'bg-[#03120c] border-[#00ff88]/45 text-[#00ff88]',
    iconBox: 'bg-[#03120c] border-[#00ff88]/45 text-[#00ff88]',
    corner: 'border-[#00ff88]/75',
    beam: 'via-[#00ff88]/70',
  },
  purple: {
    text: 'text-violet-300',
    badge: 'bg-[#0c0614] border-violet-400/45 text-violet-300',
    iconBox: 'bg-[#0c0614] border-violet-400/45 text-violet-300',
    corner: 'border-violet-400/75',
    beam: 'via-violet-400/70',
  },
  amber: {
    text: 'text-[#ffaa00]',
    badge: 'bg-[#120c02] border-[#ffaa00]/45 text-[#ffaa00]',
    iconBox: 'bg-[#120c02] border-[#ffaa00]/45 text-[#ffaa00]',
    corner: 'border-[#ffaa00]/75',
    beam: 'via-[#ffaa00]/70',
  },
  pink: {
    text: 'text-fuchsia-300',
    badge: 'bg-[#140614] border-fuchsia-400/45 text-fuchsia-300',
    iconBox: 'bg-[#140614] border-fuchsia-400/45 text-fuchsia-300',
    corner: 'border-fuchsia-400/75',
    beam: 'via-fuchsia-400/70',
  },
};

export const HelpOverlayShell: React.FC<HelpOverlayShellProps> = ({
  title,
  subtitle,
  routePath,
  accentColor,
  icon: Icon,
  isOpen,
  onBack,
  onCloseAll,
  children,
}) => {
  const accent = ACCENT_MAP[accentColor];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      aria-hidden={!isOpen}
      className={`fixed inset-0 z-[120] flex flex-col font-mono text-[#e2e8f0] bg-[#020408]/98 backdrop-blur-xl transition-transform duration-500 ease-out will-change-transform overflow-hidden ${
        isOpen ? 'translate-x-0 pointer-events-auto' : 'translate-x-full pointer-events-none'
      }`}
      style={{
        backgroundImage: 'linear-gradient(180deg, #020408 0%, #04070d 55%, #020409 100%)',
      }}
    >
      <style>{`
        @keyframes hcViewSweep {
          0% { transform: translateX(-120%); opacity: 0; }
          20% { opacity: 0.75; }
          80% { opacity: 0.75; }
          100% { transform: translateX(360%); opacity: 0; }
        }
        @keyframes hcViewScanline {
          0% { transform: translateY(-100%); }
          100% { transform: translateY(100vh); }
        }
        @keyframes hcViewEq {
          0%, 100% { transform: scaleY(0.32); opacity: 0.55; }
          50% { transform: scaleY(1); opacity: 1; }
        }
        @media (prefers-reduced-motion: reduce) {
          .hc-motion { animation: none !important; transition: none !important; }
        }
      `}</style>

      {/* Ambient grid + scanlines */}
      <div
        className="absolute inset-0 pointer-events-none opacity-25"
        style={{
          backgroundImage:
            'linear-gradient(rgba(0,240,255,0.032) 1px, transparent 1px), linear-gradient(90deg, rgba(0,240,255,0.032) 1px, transparent 1px)',
          backgroundSize: '40px 40px',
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
        className="hc-motion absolute left-0 right-0 h-20 pointer-events-none opacity-[0.03] bg-gradient-to-b from-transparent via-[#00f0ff] to-transparent"
        style={{ animation: 'hcViewScanline 10s linear infinite' }}
        aria-hidden="true"
      />

      {/* Top Header */}
      <header className="relative z-10 flex items-center justify-between gap-3 px-4 sm:px-6 py-3.5 border-b border-slate-800/85 bg-[#03060b]/95 backdrop-blur-md shrink-0 overflow-hidden">
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[1px] overflow-hidden" aria-hidden="true">
          <span
            className={`hc-motion block h-full w-1/3 bg-gradient-to-r from-transparent ${accent.beam} to-transparent`}
            style={{ animation: 'hcViewSweep 5s ease-in-out infinite' }}
          />
        </div>

        <div className="flex items-center gap-3 min-w-0">
          <button
            onClick={onBack}
            className="inline-flex items-center gap-1.5 px-2.5 py-2 rounded-lg bg-[#04080f] border border-slate-800/90 text-[#94a3b8] hover:text-[#00f0ff] hover:border-[#00f0ff]/50 hover:bg-[#031018] transition-all shrink-0"
            aria-label="Back to Help Center"
            title="Back to Help Center"
          >
            <ArrowLeft size={16} />
            <span className="hidden sm:inline text-[10px] font-bold uppercase tracking-[0.16em]">Back</span>
          </button>

          <div className={`relative p-2 rounded-lg border shrink-0 ${accent.iconBox}`}>
            <Icon size={16} />
            <span className={`absolute -top-0.5 -left-0.5 w-1.5 h-1.5 border-t border-l ${accent.corner}`} />
            <span className={`absolute -bottom-0.5 -right-0.5 w-1.5 h-1.5 border-b border-r ${accent.corner}`} />
          </div>

          <div className="min-w-0">
            <h1 className="text-[#e2e8f0] font-bold uppercase tracking-[0.2em] text-xs sm:text-sm truncate">
              {title}
            </h1>
            <p className="text-[9px] text-[#64748b] uppercase tracking-[0.2em] mt-0.5 truncate">
              {subtitle}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <span className={`hidden md:inline-flex items-center gap-1.5 text-[9px] px-2.5 py-1 rounded-full border font-bold tracking-[0.18em] ${accent.badge}`}>
            <span className="hc-motion w-1.5 h-1.5 rounded-full bg-current animate-pulse" aria-hidden="true" />
            {routePath}
          </span>
          <button
            onClick={onCloseAll}
            aria-label="Close overlay"
            title="Close"
            className="p-2 rounded-lg bg-[#04080f] border border-slate-800/90 text-[#64748b] hover:text-red-400 hover:border-red-500/50 hover:bg-[#140507] transition-all"
          >
            <X size={16} />
          </button>
        </div>
      </header>

      {/* Scrollable Main Area */}
      <main className="relative z-10 flex-1 overflow-y-auto custom-scrollbar">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6 sm:py-8">{children}</div>
      </main>

      {/* Footer Status Bar */}
      <footer className="relative z-10 flex items-center justify-between px-4 sm:px-6 py-2.5 border-t border-slate-800/85 bg-[#020408] shrink-0">
        <div className="flex items-center gap-2 text-[9px] text-[#64748b] uppercase tracking-[0.2em]">
          <Activity size={11} className="hc-motion text-[#00ff88] animate-pulse" />
          <span>HELP_CENTER // IN-APP VIEW</span>
        </div>
        <div className="flex items-center gap-2.5">
          <span className="hidden sm:inline text-[9px] text-[#64748b] uppercase tracking-[0.18em]">
            support@mymickey.ai
          </span>
          <div className="flex gap-[3px] items-end h-3">
            {[0.45, 0.9, 0.6, 1, 0.5, 0.8].map((peak, i) => (
              <span
                key={i}
                className="hc-motion w-[2px] rounded-sm bg-gradient-to-t from-cyan-600 to-[#00ff88]"
                style={{
                  height: `${Math.round(peak * 10)}px`,
                  animation: `hcViewEq ${0.85 + (i % 3) * 0.2}s ease-in-out infinite`,
                  animationDelay: `${i * 80}ms`,
                }}
              />
            ))}
          </div>
          <Zap size={11} className="text-[#00f0ff]/80" />
        </div>
      </footer>
    </div>
  );
};

// ─────────────────────────────────────────────────────────────────────────────
// 1. Report Bug View (/bug)
// ─────────────────────────────────────────────────────────────────────────────
interface BugReportViewProps {
  userEmail?: string;
  userId?: string;
  bugDescription: string;
  setBugDescription: (val: string) => void;
  bugImages: File[];
  onImageUpload: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onRemoveImage: (index: number) => void;
  isSubmitting: boolean;
  submitSuccess: boolean;
  submitError: string;
  ticketRef: string;
  onSubmit: (severity: string, contactEmail: string) => void;
  onResetSuccess: () => void;
}

export const BugReportView: React.FC<BugReportViewProps> = ({
  userEmail,
  userId,
  bugDescription,
  setBugDescription,
  bugImages,
  onImageUpload,
  onRemoveImage,
  isSubmitting,
  submitSuccess,
  submitError,
  ticketRef,
  onSubmit,
  onResetSuccess,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [severity, setSeverity] = useState<'low' | 'medium' | 'high' | 'critical'>('medium');
  const [contactEmail, setContactEmail] = useState(userEmail || '');

  const previews = useMemo(
    () => bugImages.map((file) => ({ file, url: URL.createObjectURL(file) })),
    [bugImages]
  );

  useEffect(() => {
    return () => {
      previews.forEach((p) => URL.revokeObjectURL(p.url));
    };
  }, [previews]);

  const deviceSummary =
    typeof navigator !== 'undefined'
      ? `${navigator.platform || 'Unknown OS'} · ${window.innerWidth}×${window.innerHeight}`
      : 'Browser environment';

  if (submitSuccess) {
    return (
      <div className="max-w-xl mx-auto py-12">
        <div className="relative rounded-2xl bg-[#04080f] border border-[#00ff88]/40 p-8 text-center space-y-4 shadow-[0_24px_60px_rgba(0,0,0,0.85)]">
          <span className="absolute top-0 left-0 w-3 h-3 border-t border-l border-[#00ff88]/80" />
          <span className="absolute bottom-0 right-0 w-3 h-3 border-b border-r border-[#00ff88]/80" />
          <div className="w-16 h-16 mx-auto rounded-full bg-[#03120c] border border-[#00ff88]/50 flex items-center justify-center shadow-[0_0_24px_rgba(0,255,136,0.2)]">
            <Check size={30} className="text-[#00ff88]" />
          </div>
          <h2 className="text-sm sm:text-base font-bold uppercase tracking-[0.2em] text-[#00ff88]">
            Bug Report Queued
          </h2>
          <p className="text-xs text-[#94a3b8] leading-relaxed">
            Routed to <span className="text-[#00f0ff]">support@mymickey.ai</span> (preview/mock mode).
            Our team will review the diagnostics and screenshots attached.
          </p>
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[#020408] border border-slate-800 text-[11px] text-[#e2e8f0]">
            <span className="text-[#64748b]">REF:</span>
            <span className="text-[#00ff88] font-bold tracking-widest">{ticketRef}</span>
          </div>
          <div className="pt-3">
            <button
              onClick={onResetSuccess}
              className="px-5 py-2.5 rounded-lg bg-[#031018] border border-[#00f0ff]/45 text-[#00f0ff] text-[10px] font-bold uppercase tracking-[0.2em] hover:border-[#00f0ff]/80 transition-all"
            >
              Submit Another Report
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
      <div className="lg:col-span-2 relative rounded-xl bg-[#04080f] border border-slate-800/90 p-5 sm:p-6 space-y-5 shadow-[0_20px_50px_rgba(0,0,0,0.75)]">
        <span className="absolute top-0 left-0 w-2.5 h-2.5 border-t border-l border-red-400/75" />
        <span className="absolute bottom-0 right-0 w-2.5 h-2.5 border-b border-r border-[#00f0ff]/75" />

        <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-800/80">
          <div>
            <h2 className="text-xs sm:text-sm font-bold uppercase tracking-[0.18em] text-[#e2e8f0]">
              Incident Report Form
            </h2>
            <p className="text-[10px] text-[#64748b] mt-1">
              Destination: <span className="text-[#00f0ff]">support@mymickey.ai</span> (mock preview dispatch)
            </p>
          </div>
          <span className="text-[9px] px-2 py-0.5 rounded-full bg-[#140507] border border-red-500/40 text-red-400 uppercase tracking-widest">
            Diagnostic
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label className="text-[9px] text-[#00f0ff] font-bold uppercase tracking-[0.2em]">
              | Reply Email (optional)
            </label>
            <input
              type="email"
              value={contactEmail}
              onChange={(e) => setContactEmail(e.target.value)}
              placeholder="you@domain.com"
              className="w-full bg-[#020408] border border-slate-800/90 rounded-lg px-3 py-2 text-xs text-[#e2e8f0] placeholder-[#475569] focus:border-[#00f0ff]/55 focus:outline-none transition-all"
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-[9px] text-[#00f0ff] font-bold uppercase tracking-[0.2em]">
              | Severity
            </label>
            <div className="grid grid-cols-4 gap-1.5">
              {(['low', 'medium', 'high', 'critical'] as const).map((lvl) => (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => setSeverity(lvl)}
                  className={`py-2 rounded-lg text-[9px] font-bold uppercase tracking-wider border transition-all ${
                    severity === lvl
                      ? lvl === 'critical' || lvl === 'high'
                        ? 'bg-[#140507] border-red-500/60 text-red-400'
                        : lvl === 'medium'
                          ? 'bg-[#120c02] border-[#ffaa00]/60 text-[#ffaa00]'
                          : 'bg-[#03120c] border-[#00ff88]/60 text-[#00ff88]'
                      : 'bg-[#020408] border-slate-800/90 text-[#64748b] hover:text-[#e2e8f0]'
                  }`}
                >
                  {lvl}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="space-y-2">
          <label className="text-[9px] text-[#00f0ff] font-bold uppercase tracking-[0.2em]">
            | Describe the issue
          </label>
          <textarea
            value={bugDescription}
            onChange={(e) => setBugDescription(e.target.value)}
            placeholder="What went wrong? Include steps to reproduce and what you expected to see..."
            className="w-full h-36 bg-[#020408] border border-slate-800/90 rounded-lg px-3.5 py-2.5 text-xs text-[#e2e8f0] placeholder-[#475569] focus:border-red-500/55 focus:ring-1 focus:ring-red-500/20 focus:outline-none transition-all resize-none"
          />
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <label className="text-[9px] text-[#00f0ff] font-bold uppercase tracking-[0.2em]">
              | Screenshots (optional)
            </label>
            <span className="text-[9px] text-[#64748b] tracking-widest">{bugImages.length}/5 IMAGES</span>
          </div>
          <input
            type="file"
            ref={fileInputRef}
            onChange={onImageUpload}
            accept="image/*"
            multiple
            className="hidden"
          />
          {bugImages.length < 5 && (
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="w-full py-3.5 border border-dashed border-slate-700/80 bg-[#020408] rounded-lg flex items-center justify-center gap-2 text-[#64748b] hover:text-[#e2e8f0] hover:border-[#00f0ff]/45 hover:bg-[#031018] transition-all"
            >
              <Image size={15} />
              <span className="text-[11px] uppercase tracking-wider">Add Screenshots</span>
            </button>
          )}

          {previews.length > 0 && (
            <div className="flex flex-wrap gap-2.5 pt-1">
              {previews.map((item, index) => (
                <div key={index} className="relative group">
                  <img
                    src={item.url}
                    alt={`Screenshot ${index + 1}`}
                    className="w-20 h-20 object-cover rounded-lg border border-slate-700/80"
                  />
                  <button
                    type="button"
                    onClick={() => onRemoveImage(index)}
                    className="absolute -top-1.5 -right-1.5 w-5 h-5 bg-[#140507] border border-red-500/70 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                    aria-label={`Remove screenshot ${index + 1}`}
                  >
                    <X size={10} className="text-red-400" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {submitError && (
          <p className="text-[11px] text-red-400 tracking-wide">{submitError}</p>
        )}

        <button
          type="button"
          onClick={() => onSubmit(severity, contactEmail)}
          disabled={isSubmitting || !bugDescription.trim()}
          className="w-full py-3 bg-[#140507] hover:bg-[#1f070a] text-red-400 border border-red-500/45 rounded-lg font-bold text-xs uppercase tracking-[0.2em] flex items-center justify-center gap-2 hover:border-red-400/75 hover:shadow-[0_0_16px_rgba(239,68,68,0.18)] transition-all disabled:opacity-40 disabled:cursor-not-allowed"
        >
          {isSubmitting ? (
            <>
              <Loader2 size={15} className="animate-spin" />
              Queueing Report...
            </>
          ) : (
            <>
              <Send size={15} />
              Send Report to support@mymickey.ai
            </>
          )}
        </button>
      </div>

      {/* Metadata sidebar card */}
      <aside className="space-y-4">
        <div className="relative rounded-xl bg-[#04080f] border border-slate-800/90 p-4 space-y-3">
          <span className="absolute top-0 left-0 w-2 h-2 border-t border-l border-[#00f0ff]/65" />
          <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.18em] text-[#00f0ff]">
            <ShieldCheck size={14} />
            Auto-Captured Context
          </div>
          <div className="space-y-2 text-[10px]">
            <div className="flex justify-between gap-2 border-b border-slate-800/70 pb-1.5">
              <span className="text-[#64748b]">Recipient</span>
              <span className="text-[#e2e8f0] truncate">support@mymickey.ai</span>
            </div>
            <div className="flex justify-between gap-2 border-b border-slate-800/70 pb-1.5">
              <span className="text-[#64748b]">Account</span>
              <span className="text-[#e2e8f0] truncate">{userEmail || 'Guest / Local'}</span>
            </div>
            <div className="flex justify-between gap-2 border-b border-slate-800/70 pb-1.5">
              <span className="text-[#64748b]">Session ID</span>
              <span className="text-[#e2e8f0] truncate">{userId || 'ephemeral'}</span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-[#64748b]">Client</span>
              <span className="text-[#e2e8f0] truncate">{deviceSummary}</span>
            </div>
          </div>
          <p className="text-[9.5px] text-[#64748b] leading-relaxed pt-1">
            No backend email is wired yet. Submissions run in a clean mock confirmation flow for UI verification.
          </p>
        </div>

        <div className="rounded-xl bg-[#04080f] border border-slate-800/90 p-4 space-y-2">
          <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.18em] text-[#ffaa00]">
            <Mail size={13} />
            Direct Channel
          </div>
          <p className="text-[10px] text-[#64748b] leading-relaxed">
            Critical bugs receive priority triage during live release windows.
          </p>
        </div>
      </aside>
    </div>
  );
};

// ─────────────────────────────────────────────────────────────────────────────
// 2. Live Support View (/live-support)
// ─────────────────────────────────────────────────────────────────────────────
export const LiveSupportView: React.FC<{ userEmail?: string }> = ({ userEmail }) => {
  const [subject, setSubject] = useState('');
  const [category, setCategory] = useState('General');
  const [priority, setPriority] = useState<'normal' | 'high' | 'urgent'>('normal');
  const [message, setMessage] = useState('');
  const [attachmentName, setAttachmentName] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [ticketId, setTicketId] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const mockTickets = [
    { id: 'MM-4812', subject: 'Voice mic latency tuning', status: 'RESOLVED', time: '2h ago' },
    { id: 'MM-4790', subject: 'Custom prompt presets sync', status: 'OPEN', time: '1d ago' },
  ];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!subject.trim() || !message.trim()) return;
    setIsSending(true);
    window.setTimeout(() => {
      const code = `MM-${Math.floor(5000 + Math.random() * 4900)}`;
      setTicketId(code);
      setIsSending(false);
    }, 650);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
      <div className="lg:col-span-2 relative rounded-xl bg-[#04080f] border border-slate-800/90 p-5 sm:p-6 shadow-[0_20px_50px_rgba(0,0,0,0.75)]">
        <span className="absolute top-0 left-0 w-2.5 h-2.5 border-t border-l border-[#00ff88]/75" />
        <span className="absolute bottom-0 right-0 w-2.5 h-2.5 border-b border-r border-[#00f0ff]/75" />

        {ticketId ? (
          <div className="py-10 text-center space-y-4">
            <div className="w-16 h-16 mx-auto rounded-full bg-[#03120c] border border-[#00ff88]/50 flex items-center justify-center shadow-[0_0_24px_rgba(0,255,136,0.2)]">
              <Check size={30} className="text-[#00ff88]" />
            </div>
            <h2 className="text-sm font-bold uppercase tracking-[0.2em] text-[#00ff88]">
              Support Ticket Created
            </h2>
            <p className="text-xs text-[#94a3b8] max-w-md mx-auto leading-relaxed">
              Your mock support session has been queued. No external API key is needed during UI preview.
            </p>
            <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-[#020408] border border-[#00ff88]/35 text-xs">
              <span className="text-[#64748b]">TICKET:</span>
              <span className="text-[#00ff88] font-bold tracking-widest">{ticketId}</span>
            </div>
            <div className="pt-2">
              <button
                onClick={() => {
                  setTicketId(null);
                  setSubject('');
                  setMessage('');
                  setAttachmentName('');
                }}
                className="px-5 py-2.5 rounded-lg bg-[#031018] border border-[#00f0ff]/45 text-[#00f0ff] text-[10px] font-bold uppercase tracking-[0.2em] hover:border-[#00f0ff]/80 transition-all"
              >
                Open New Ticket
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800/80">
              <div>
                <h2 className="text-xs sm:text-sm font-bold uppercase tracking-[0.18em] text-[#e2e8f0]">
                  Start Live Support Ticket
                </h2>
                <p className="text-[10px] text-[#64748b] mt-1">
                  Interactive UI mock · routes to support@mymickey.ai when wired
                </p>
              </div>
              <span className="inline-flex items-center gap-1.5 text-[9px] px-2 py-0.5 rounded-full bg-[#03120c] border border-[#00ff88]/40 text-[#00ff88] uppercase tracking-widest">
                <span className="w-1.5 h-1.5 rounded-full bg-[#00ff88] animate-pulse" />
                Queue Ready
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-[9px] text-[#00ff88] font-bold uppercase tracking-[0.2em]">| Subject</label>
                <input
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder="Brief summary of your question"
                  className="w-full bg-[#020408] border border-slate-800/90 rounded-lg px-3 py-2 text-xs text-[#e2e8f0] placeholder-[#475569] focus:border-[#00ff88]/55 focus:outline-none"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-[9px] text-[#00ff88] font-bold uppercase tracking-[0.2em]">| Category</label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full bg-[#020408] border border-slate-800/90 rounded-lg px-3 py-2 text-xs text-[#e2e8f0] focus:border-[#00ff88]/55 focus:outline-none"
                >
                  <option value="General">General Question</option>
                  <option value="Account">Account & Access</option>
                  <option value="Workspace">Workspace & Panels</option>
                  <option value="Voice">Voice & Audio</option>
                  <option value="Billing">Billing & Plans</option>
                </select>
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-[9px] text-[#00ff88] font-bold uppercase tracking-[0.2em]">| Priority</label>
              <div className="grid grid-cols-3 gap-2">
                {(['normal', 'high', 'urgent'] as const).map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setPriority(p)}
                    className={`py-2 rounded-lg text-[10px] font-bold uppercase tracking-wider border transition-all ${
                      priority === p
                        ? p === 'urgent'
                          ? 'bg-[#140507] border-red-500/60 text-red-400'
                          : p === 'high'
                            ? 'bg-[#120c02] border-[#ffaa00]/60 text-[#ffaa00]'
                            : 'bg-[#03120c] border-[#00ff88]/60 text-[#00ff88]'
                        : 'bg-[#020408] border-slate-800/90 text-[#64748b] hover:text-[#e2e8f0]'
                    }`}
                  >
                    {p}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-[9px] text-[#00ff88] font-bold uppercase tracking-[0.2em]">| Message</label>
              <textarea
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Share details so an agent can help right away..."
                className="w-full h-32 bg-[#020408] border border-slate-800/90 rounded-lg px-3.5 py-2.5 text-xs text-[#e2e8f0] placeholder-[#475569] focus:border-[#00ff88]/55 focus:outline-none resize-none"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <input
                  ref={fileRef}
                  type="file"
                  className="hidden"
                  onChange={(e) => setAttachmentName(e.target.files?.[0]?.name || '')}
                />
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  className="inline-flex items-center gap-2 px-3 py-2 rounded-lg bg-[#020408] border border-slate-800/90 text-[10px] text-[#94a3b8] hover:text-[#00f0ff] hover:border-[#00f0ff]/45 transition-all"
                >
                  <Paperclip size={13} />
                  {attachmentName || 'Attach log or image (optional)'}
                </button>
              </div>

              <button
                type="submit"
                disabled={isSending || !subject.trim() || !message.trim()}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#03120c] border border-[#00ff88]/50 text-[#00ff88] text-xs font-bold uppercase tracking-[0.18em] hover:border-[#00ff88]/85 hover:shadow-[0_0_16px_rgba(0,255,136,0.2)] transition-all disabled:opacity-40 disabled:cursor-not-allowed"
              >
                {isSending ? <Loader2 size={14} className="animate-spin" /> : <Send size={14} />}
                {isSending ? 'Submitting...' : 'Submit Ticket'}
              </button>
            </div>
          </form>
        )}
      </div>

      <aside className="space-y-4">
        <div className="rounded-xl bg-[#04080f] border border-slate-800/90 p-4 space-y-3">
          <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.18em] text-[#00ff88]">
            <Clock size={13} />
            Channel Status (Mock)
          </div>
          <div className="space-y-2 text-[10px]">
            <div className="flex justify-between">
              <span className="text-[#64748b]">Avg Response</span>
              <span className="text-[#e2e8f0]">~4 min</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#64748b]">Active Agents</span>
              <span className="text-[#00ff88]">3 Online</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#64748b]">Contact</span>
              <span className="text-[#e2e8f0] truncate max-w-[140px]">{userEmail || 'Guest'}</span>
            </div>
          </div>
        </div>

        <div className="rounded-xl bg-[#04080f] border border-slate-800/90 p-4 space-y-3">
          <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.18em] text-[#00f0ff]">
            <MessageSquare size={13} />
            Recent Demo Tickets
          </div>
          <div className="space-y-2">
            {mockTickets.map((t) => (
              <div key={t.id} className="p-2.5 rounded-lg bg-[#020408] border border-slate-800/80 space-y-1">
                <div className="flex items-center justify-between text-[10px]">
                  <span className="font-bold text-[#e2e8f0]">{t.id}</span>
                  <span
                    className={`text-[8px] px-1.5 py-0.5 rounded border uppercase tracking-wider ${
                      t.status === 'OPEN'
                        ? 'bg-[#031018] border-[#00f0ff]/40 text-[#00f0ff]'
                        : 'bg-[#03120c] border-[#00ff88]/35 text-[#00ff88]'
                    }`}
                  >
                    {t.status}
                  </span>
                </div>
                <div className="text-[10px] text-[#94a3b8] truncate">{t.subject}</div>
                <div className="text-[9px] text-[#475569]">{t.time}</div>
              </div>
            ))}
          </div>
        </div>
      </aside>
    </div>
  );
};

// ─────────────────────────────────────────────────────────────────────────────
// 3. AI Tools View (/tools)
// ─────────────────────────────────────────────────────────────────────────────
const MOCK_TOOLS = [
  {
    id: 'code-assistant',
    name: 'Code Assistant',
    category: 'Build',
    status: 'READY',
    tone: 'cyan' as const,
    icon: Code2,
    desc: 'Generate, refactor, debug, and review TypeScript, React, Python, and SQL snippets.',
    metric: '12 templates',
  },
  {
    id: 'image-studio',
    name: 'Image Studio',
    category: 'Create',
    status: 'PREVIEW',
    tone: 'pink' as const,
    icon: Sparkles,
    desc: 'Compose high-contrast visuals, UI mockups, and concept art inside a unified canvas.',
    metric: '4K mock mode',
  },
  {
    id: 'research-engine',
    name: 'Research Engine',
    category: 'Analyze',
    status: 'READY',
    tone: 'green' as const,
    icon: Search,
    desc: 'Synthesize complex docs, pull structured summaries, and compare sources side by side.',
    metric: 'Citation HUD',
  },
  {
    id: 'prompt-lab',
    name: 'Prompt Lab',
    category: 'Build',
    status: 'BETA',
    tone: 'purple' as const,
    icon: Terminal,
    desc: 'Test, version, and tune system prompts with live temperature preset comparisons.',
    metric: 'A/B layouts',
  },
  {
    id: 'voice-link',
    name: 'Voice Link',
    category: 'Realtime',
    status: 'PREVIEW',
    tone: 'amber' as const,
    icon: Mic,
    desc: 'Low-latency push-to-talk dictation and live voice session controls inside the workspace.',
    metric: 'Web Audio UI',
  },
  {
    id: 'data-analyst',
    name: 'Data Analyst',
    category: 'Analyze',
    status: 'BETA',
    tone: 'cyan' as const,
    icon: BarChart3,
    desc: 'Inspect CSV/TSV uploads, preview schema metrics, and export clean summary tables.',
    metric: 'Table engine',
  },
];

export const AiToolsView: React.FC = () => {
  const [filter, setFilter] = useState('All');
  const [selectedToolId, setSelectedToolId] = useState<string | null>(null);
  const categories = ['All', 'Build', 'Create', 'Analyze', 'Realtime'];

  const filtered = filter === 'All' ? MOCK_TOOLS : MOCK_TOOLS.filter((t) => t.category === filter);
  const selectedTool = MOCK_TOOLS.find((t) => t.id === selectedToolId) || null;

  const toneClasses: Record<string, { icon: string; badge: string; border: string }> = {
    cyan: {
      icon: 'bg-[#031018] border-[#00f0ff]/40 text-[#00f0ff]',
      badge: 'bg-[#031018] border-[#00f0ff]/35 text-[#00f0ff]',
      border: 'hover:border-[#00f0ff]/55',
    },
    pink: {
      icon: 'bg-[#140614] border-fuchsia-400/40 text-fuchsia-300',
      badge: 'bg-[#140614] border-fuchsia-400/35 text-fuchsia-300',
      border: 'hover:border-fuchsia-400/55',
    },
    green: {
      icon: 'bg-[#03120c] border-[#00ff88]/40 text-[#00ff88]',
      badge: 'bg-[#03120c] border-[#00ff88]/35 text-[#00ff88]',
      border: 'hover:border-[#00ff88]/55',
    },
    purple: {
      icon: 'bg-[#0c0614] border-violet-400/40 text-violet-300',
      badge: 'bg-[#0c0614] border-violet-400/35 text-violet-300',
      border: 'hover:border-violet-400/55',
    },
    amber: {
      icon: 'bg-[#120c02] border-[#ffaa00]/40 text-[#ffaa00]',
      badge: 'bg-[#120c02] border-[#ffaa00]/35 text-[#ffaa00]',
      border: 'hover:border-[#ffaa00]/55',
    },
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => setFilter(cat)}
              className={`px-3 py-1.5 rounded-lg text-[10px] font-bold uppercase tracking-[0.16em] border transition-all ${
                filter === cat
                  ? 'bg-[#0c0614] border-violet-400/55 text-violet-300'
                  : 'bg-[#04080f] border-slate-800/90 text-[#64748b] hover:text-[#e2e8f0]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
        <span className="text-[9px] text-[#64748b] uppercase tracking-[0.2em]">
          UI Preview · {filtered.length} Modules
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {filtered.map((tool) => {
          const Icon = tool.icon;
          const style = toneClasses[tool.tone];
          const isSelected = selectedToolId === tool.id;
          return (
            <button
              key={tool.id}
              type="button"
              onClick={() => setSelectedToolId(isSelected ? null : tool.id)}
              className={`relative text-left p-4 rounded-xl bg-[#04080f] border transition-all space-y-3 ${
                isSelected ? 'border-violet-400/65 shadow-[0_0_20px_rgba(168,85,247,0.16)]' : `border-slate-800/90 ${style.border}`
              }`}
            >
              <span className="absolute top-0 left-0 w-2 h-2 border-t border-l border-[#00f0ff]/55" />
              <div className="flex items-start justify-between gap-2">
                <div className={`p-2 rounded-lg border ${style.icon}`}>
                  <Icon size={17} />
                </div>
                <span className={`text-[8.5px] px-2 py-0.5 rounded-full border font-bold tracking-widest ${style.badge}`}>
                  {tool.status}
                </span>
              </div>
              <div>
                <h3 className="text-xs font-bold text-[#e2e8f0] uppercase tracking-[0.14em]">{tool.name}</h3>
                <p className="text-[10.5px] text-[#64748b] mt-1 leading-relaxed">{tool.desc}</p>
              </div>
              <div className="pt-2 border-t border-slate-800/75 flex items-center justify-between text-[9px] text-[#64748b]">
                <span>{tool.metric}</span>
                <span className="text-[#00f0ff] uppercase tracking-wider font-bold">
                  {isSelected ? 'Preview Open' : 'Preview →'}
                </span>
              </div>
            </button>
          );
        })}
      </div>

      {selectedTool && (
        <div className="relative rounded-xl bg-[#03060b] border border-violet-400/45 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <span className="absolute top-0 left-0 w-2.5 h-2.5 border-t border-l border-violet-400/80" />
          <div className="space-y-1">
            <div className="text-[10px] font-bold uppercase tracking-[0.2em] text-violet-300">
              Tool Preview // {selectedTool.name}
            </div>
            <p className="text-xs text-[#94a3b8]">
              This module is staged with mock data only. Real-time backend wiring will connect here next.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setSelectedToolId(null)}
            className="px-4 py-2 rounded-lg bg-[#04080f] border border-slate-700 text-[10px] font-bold uppercase tracking-[0.16em] text-[#e2e8f0] hover:border-violet-400/50 transition-all shrink-0"
          >
            Dismiss Preview
          </button>
        </div>
      )}
    </div>
  );
};

// ─────────────────────────────────────────────────────────────────────────────
// 4. AI Lab View (/lab)
// ─────────────────────────────────────────────────────────────────────────────
const MOCK_EXPERIMENTS = [
  {
    id: 'multi-agent-grid',
    name: 'Multi-Agent Task Graph',
    stage: 'ALPHA',
    impact: 'High',
    desc: 'Chain specialized reasoning nodes in a visual execution timeline with live checkpoints.',
    defaultEnabled: true,
  },
  {
    id: 'neural-memory-v3',
    name: 'Contextual Memory v3',
    stage: 'BETA',
    impact: 'High',
    desc: 'Adaptive long-term preference recall with per-session privacy controls and pruning.',
    defaultEnabled: false,
  },
  {
    id: 'speculative-stream',
    name: 'Adaptive Stream Buffer',
    stage: 'BETA',
    impact: 'Medium',
    desc: 'Smoothed token rendering curve for steadier reading speed on high-throughput streams.',
    defaultEnabled: true,
  },
  {
    id: 'hud-telemetry-voice',
    name: 'Ambient Voice Commands',
    stage: 'RESEARCH',
    impact: 'Experimental',
    desc: 'Hands-free panel switching via short spoken trigger phrases inside the terminal.',
    defaultEnabled: false,
  },
];

export const AiLabView: React.FC = () => {
  const [enabledMap, setEnabledMap] = useState<Record<string, boolean>>(() =>
    MOCK_EXPERIMENTS.reduce<Record<string, boolean>>((acc, exp) => {
      acc[exp.id] = exp.defaultEnabled;
      return acc;
    }, {})
  );

  const activeCount = Object.values(enabledMap).filter(Boolean).length;

  return (
    <div className="space-y-5">
      <div className="relative rounded-xl bg-[#04080f] border border-[#ffaa00]/35 p-4 flex flex-wrap items-center justify-between gap-3">
        <span className="absolute top-0 left-0 w-2 h-2 border-t border-l border-[#ffaa00]/75" />
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-lg bg-[#120c02] border border-[#ffaa00]/45 text-[#ffaa00]">
            <Sliders size={16} />
          </div>
          <div>
            <h2 className="text-xs font-bold uppercase tracking-[0.18em] text-[#e2e8f0]">
              Experimental Feature Flags
            </h2>
            <p className="text-[10px] text-[#64748b] mt-0.5">
              Local mock toggles ready for future backend feature-flag wiring.
            </p>
          </div>
        </div>
        <span className="text-[10px] px-3 py-1 rounded-full bg-[#120c02] border border-[#ffaa00]/40 text-[#ffaa00] font-bold tracking-widest">
          {activeCount}/{MOCK_EXPERIMENTS.length} ACTIVE
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {MOCK_EXPERIMENTS.map((exp) => {
          const isOn = !!enabledMap[exp.id];
          return (
            <div
              key={exp.id}
              className={`relative rounded-xl bg-[#04080f] border p-5 space-y-3 transition-all ${
                isOn ? 'border-[#ffaa00]/50 shadow-[0_0_20px_rgba(255,170,0,0.08)]' : 'border-slate-800/90'
              }`}
            >
              <span className="absolute top-0 left-0 w-2 h-2 border-t border-l border-[#ffaa00]/60" />
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="text-xs font-bold uppercase tracking-[0.14em] text-[#e2e8f0]">
                      {exp.name}
                    </h3>
                    <span className="text-[8px] px-2 py-0.5 rounded-full bg-[#120c02] border border-[#ffaa00]/40 text-[#ffaa00] font-bold tracking-widest">
                      {exp.stage}
                    </span>
                  </div>
                  <p className="text-[10.5px] text-[#64748b] leading-relaxed">{exp.desc}</p>
                </div>

                <button
                  type="button"
                  role="switch"
                  aria-checked={isOn}
                  aria-label={`Toggle ${exp.name}`}
                  onClick={() => setEnabledMap((prev) => ({ ...prev, [exp.id]: !prev[exp.id] }))}
                  className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border transition-colors ${
                    isOn
                      ? 'bg-[#120c02] border-[#ffaa00]/75'
                      : 'bg-[#020408] border-slate-700'
                  }`}
                >
                  <span
                    className={`inline-block h-4 w-4 rounded-full transition-transform ${
                      isOn
                        ? 'translate-x-6 bg-[#ffaa00] shadow-[0_0_8px_rgba(255,170,0,0.7)]'
                        : 'translate-x-1 bg-slate-500'
                    }`}
                  />
                </button>
              </div>
              <div className="pt-2 border-t border-slate-800/75 flex items-center justify-between text-[9px] text-[#64748b] uppercase tracking-wider">
                <span>Impact: {exp.impact}</span>
                <span className={isOn ? 'text-[#00ff88]' : 'text-[#64748b]'}>
                  {isOn ? 'Enabled (mock)' : 'Standby'}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

// ─────────────────────────────────────────────────────────────────────────────
// 5. Rewards View (/rewards)
// ─────────────────────────────────────────────────────────────────────────────
export const RewardsView: React.FC = () => {
  const [copied, setCopied] = useState(false);
  const referralCode = 'MICKEY-HUD-2026';

  const handleCopy = () => {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(referralCode).catch(() => {});
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  const milestones = [
    { title: 'First 10 Sessions', pts: '+150 XP', done: true },
    { title: 'Upload 5 Workspace Files', pts: '+250 XP', done: true },
    { title: 'Try 3 AI Tools', pts: '+400 XP', done: false, progress: 66 },
    { title: 'Invite a Teammate', pts: '+600 XP', done: false, progress: 0 },
  ];

  const activity = [
    { label: 'Completed HUD Onboarding', pts: '+200 XP', time: 'Today' },
    { label: 'Submitted Preview Feedback', pts: '+120 XP', time: 'Yesterday' },
    { label: 'Daily Terminal Streak (3d)', pts: '+90 XP', time: '2d ago' },
  ];

  return (
    <div className="space-y-5">
      {/* Tier Progress Banner */}
      <div className="relative rounded-xl bg-[#04080f] border border-fuchsia-400/40 p-5 sm:p-6 space-y-4 shadow-[0_20px_50px_rgba(0,0,0,0.75)]">
        <span className="absolute top-0 left-0 w-2.5 h-2.5 border-t border-l border-fuchsia-400/80" />
        <span className="absolute bottom-0 right-0 w-2.5 h-2.5 border-b border-r border-[#00f0ff]/80" />

        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-[#140614] border border-fuchsia-400/45 text-fuchsia-300">
              <Trophy size={20} />
            </div>
            <div>
              <div className="text-[9px] text-fuchsia-300 uppercase tracking-[0.22em] font-bold">
                Current Tier (Mock Preview)
              </div>
              <h2 className="text-base sm:text-lg font-bold text-[#e2e8f0] tracking-[0.14em] uppercase">
                Cyber Architect · Lv. 4
              </h2>
            </div>
          </div>
          <div className="text-right">
            <div className="text-xl font-bold text-[#00f0ff] tabular-nums">1,420 XP</div>
            <div className="text-[9px] text-[#64748b] uppercase tracking-widest">580 XP to Lv. 5</div>
          </div>
        </div>

        <div className="space-y-1.5">
          <div className="h-2 rounded-full bg-[#020408] border border-slate-800 overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-fuchsia-500 via-violet-500 to-[#00f0ff]"
              style={{ width: '71%' }}
            />
          </div>
          <div className="flex justify-between text-[9px] text-[#64748b] uppercase tracking-wider">
            <span>Lv. 4 (1,000 XP)</span>
            <span>71% Complete</span>
            <span>Lv. 5 (2,000 XP)</span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Milestones */}
        <div className="lg:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-4">
          {milestones.map((m) => (
            <div
              key={m.title}
              className={`relative rounded-xl bg-[#04080f] border p-4 space-y-2.5 ${
                m.done ? 'border-[#00ff88]/35' : 'border-slate-800/90'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Star size={14} className={m.done ? 'text-[#00ff88]' : 'text-fuchsia-300'} />
                  <h3 className="text-xs font-bold text-[#e2e8f0]">{m.title}</h3>
                </div>
                <span
                  className={`text-[9px] px-2 py-0.5 rounded border font-bold ${
                    m.done
                      ? 'bg-[#03120c] border-[#00ff88]/40 text-[#00ff88]'
                      : 'bg-[#140614] border-fuchsia-400/35 text-fuchsia-300'
                  }`}
                >
                  {m.pts}
                </span>
              </div>
              {m.done ? (
                <div className="text-[9.5px] text-[#00ff88] uppercase tracking-widest flex items-center gap-1">
                  <Check size={11} /> Completed
                </div>
              ) : (
                <div className="space-y-1">
                  <div className="h-1.5 rounded-full bg-[#020408] border border-slate-800 overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-fuchsia-500 to-[#00f0ff]"
                      style={{ width: `${m.progress || 0}%` }}
                    />
                  </div>
                  <div className="text-[9px] text-[#64748b] uppercase tracking-wider">
                    {m.progress || 0}% Progress
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>

        {/* Referral & Activity */}
        <div className="space-y-4">
          <div className="rounded-xl bg-[#04080f] border border-slate-800/90 p-4 space-y-2.5">
            <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.18em] text-[#00f0ff]">
              <Layers size={13} />
              Referral Code (Demo)
            </div>
            <div className="flex items-center gap-2">
              <div className="flex-1 px-3 py-2 rounded-lg bg-[#020408] border border-slate-800 text-[11px] font-bold text-[#e2e8f0] tracking-widest truncate">
                {referralCode}
              </div>
              <button
                type="button"
                onClick={handleCopy}
                className="p-2 rounded-lg bg-[#031018] border border-[#00f0ff]/45 text-[#00f0ff] hover:border-[#00f0ff]/80 transition-all"
                title="Copy referral code"
              >
                {copied ? <Check size={14} className="text-[#00ff88]" /> : <Copy size={14} />}
              </button>
            </div>
            <p className="text-[9.5px] text-[#64748b]">
              Earn placeholder bonus XP when referral tracking is enabled.
            </p>
          </div>

          <div className="rounded-xl bg-[#04080f] border border-slate-800/90 p-4 space-y-2.5">
            <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.18em] text-fuchsia-300">
              <Cpu size={13} />
              Recent Activity
            </div>
            <div className="space-y-2">
              {activity.map((a) => (
                <div key={a.label} className="flex items-center justify-between gap-2 text-[10px] border-b border-slate-800/70 pb-1.5 last:border-b-0 last:pb-0">
                  <div className="min-w-0">
                    <div className="text-[#e2e8f0] truncate">{a.label}</div>
                    <div className="text-[9px] text-[#475569]">{a.time}</div>
                  </div>
                  <span className="text-[#00ff88] font-bold shrink-0">{a.pts}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export const HELP_VIEW_META: Record<
  HelpViewId,
  {
    title: string;
    subtitle: string;
    routePath: string;
    accentColor: HelpOverlayShellProps['accentColor'];
    icon: React.ComponentType<{ size?: number; className?: string }>;
  }
> = {
  bug: {
    title: 'REPORT_BUG',
    subtitle: 'ROUTED TO SUPPORT@MYMICKEY.AI // MOCK PREVIEW',
    routePath: '/bug',
    accentColor: 'red',
    icon: Bug,
  },
  support: {
    title: 'LIVE_SUPPORT',
    subtitle: 'INTERACTIVE TICKET QUEUE // UI PREVIEW',
    routePath: '/live-support',
    accentColor: 'green',
    icon: Headphones,
  },
  tools: {
    title: 'AI_TOOLS',
    subtitle: 'WORKSPACE MODULE DIRECTORY // MOCK DATA',
    routePath: '/tools',
    accentColor: 'purple',
    icon: Wrench,
  },
  lab: {
    title: 'AI_LAB',
    subtitle: 'EXPERIMENTAL FEATURE SANDBOX // BETA',
    routePath: '/lab',
    accentColor: 'amber',
    icon: FlaskConical,
  },
  rewards: {
    title: 'REWARDS_HUB',
    subtitle: 'TIER PROGRESS & MILESTONES // MOCK DATA',
    routePath: '/rewards',
    accentColor: 'pink',
    icon: Gift,
  },
};
