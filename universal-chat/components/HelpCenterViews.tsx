import React, { useState, useRef, useEffect, useMemo, useCallback } from 'react';
import {
  ArrowLeft,
  X,
  Bug,
  Headphones,
  Wrench,
  FlaskConical,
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
  Copy,
  Terminal,
  Mail,
  AlertTriangle,
  Upload,
  RefreshCw,
  Globe,
  Monitor,
  Server,
  ChevronDown,
  FileText,
  Layers,
} from 'lucide-react';
import ToolsHub from './ToolsHub';
import ToolsKitHub from './toolskit/ToolsKitHub';
import LabHub from './LabHub';

export type HelpViewId = 'bug' | 'support' | 'tools' | 'toolskit' | 'lab' | 'stats';

export interface HelpOverlayShellProps {
  viewId: HelpViewId;
  title: string;
  subtitle: string;
  routePath: string;
  accentColor: 'red' | 'green' | 'purple' | 'amber' | 'cyan';
  icon: React.ComponentType<{ size?: number; className?: string }>;
  slideFrom?: 'right' | 'left';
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
  cyan: {
    text: 'text-[#00f0ff]',
    badge: 'bg-[#031018] border-[#00f0ff]/45 text-[#00f0ff]',
    iconBox: 'bg-[#031018] border-[#00f0ff]/45 text-[#00f0ff]',
    corner: 'border-[#00f0ff]/75',
    beam: 'via-[#00f0ff]/70',
  },
};

export const HelpOverlayShell: React.FC<HelpOverlayShellProps> = ({
  title,
  subtitle,
  routePath,
  accentColor,
  icon: Icon,
  slideFrom = 'right',
  isOpen,
  onBack,
  onCloseAll,
  children,
}) => {
  const accent = ACCENT_MAP[accentColor];
  const hiddenTranslate = slideFrom === 'left' ? '-translate-x-full' : 'translate-x-full';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      aria-hidden={!isOpen}
      className={`fixed inset-0 z-[120] flex flex-col font-mono text-[#e2e8f0] bg-[#020408] transition-transform duration-500 ease-out will-change-transform overflow-hidden ${
        isOpen ? 'translate-x-0 pointer-events-auto' : `${hiddenTranslate} pointer-events-none`
      }`}
    >
      {/* Shared Clear Glass HUD Background Artwork */}
      <div
        className="pointer-events-none absolute inset-0 bg-cover bg-center bg-no-repeat"
        style={{ backgroundImage: "url('/839288080575578381.jpg')" }}
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#020408]/58 via-[#040812]/54 to-[#020408]/68"
        aria-hidden="true"
      />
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
      <header className="relative z-10 flex items-center justify-between gap-3 px-4 sm:px-6 py-3.5 border-b border-white/10 bg-black/40 backdrop-blur-md shrink-0 overflow-hidden">
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[1px] overflow-hidden" aria-hidden="true">
          <span
            className={`hc-motion block h-full w-1/3 bg-gradient-to-r from-transparent ${accent.beam} to-transparent`}
            style={{ animation: 'hcViewSweep 5s ease-in-out infinite' }}
          />
        </div>

        <div className="flex items-center gap-3 min-w-0">
          <button
            onClick={onBack}
            className="inline-flex items-center gap-1.5 px-2.5 py-2 rounded-lg bg-black/25 border border-white/15 text-zinc-300 hover:text-[#00f0ff] hover:border-[#00f0ff]/50 hover:bg-black/40 transition-all shrink-0"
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
            <h1 className={`${accent.text} font-bold uppercase tracking-[0.2em] text-xs sm:text-sm truncate`}>
              {title}
            </h1>
            <p className="text-[9px] text-zinc-300/75 uppercase tracking-[0.2em] mt-0.5 truncate">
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
            className="p-2 rounded-lg bg-black/25 border border-white/15 text-zinc-300 hover:text-red-400 hover:border-red-500/50 hover:bg-black/40 transition-all"
          >
            <X size={16} />
          </button>
        </div>
      </header>

      {/* Scrollable Main Area */}
      <main data-panel-scroller="true" className="relative z-10 flex-1 overflow-y-auto custom-scrollbar">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6 sm:py-8">{children}</div>
      </main>

      {/* Footer Status Bar */}
      <footer className="relative z-10 flex items-center justify-between px-4 sm:px-6 py-2.5 border-t border-white/10 bg-black/35 backdrop-blur-sm shrink-0">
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
const BUG_CATEGORIES = [
  'UI / Visual Glitch',
  'AI Chat / Response Error',
  'Voice / Audio / Mic',
  'File Upload / Preview',
  'Performance / Lag',
  'Login / Session',
  'Other',
] as const;

const BUG_SEVERITIES = ['Low', 'Medium', 'High', 'Critical'] as const;
type BugSeverity = (typeof BUG_SEVERITIES)[number];

const BUG_LOCATIONS = [
  'Overlay',
  'ChatBox',
  'Sidebar',
  'Settings',
  'Map Panel',
  'Help Center',
  'Navigation Drawer',
  'Other',
] as const;

export interface BugReportPayload {
  category: string;
  severity: BugSeverity;
  location: string;
  title: string;
  description: string;
  stepsToReproduce: string;
  expectedBehavior: string;
  contactEmail: string;
  attachmentCount: number;
  diagnostics: {
    browser: string;
    viewport: string;
    os: string;
    url: string;
    timestamp: string;
  };
}

interface BugReportViewProps {
  userEmail?: string;
  userId?: string;
  bugDescription: string;
  setBugDescription: (val: string) => void;
  bugImages: File[];
  onImageUpload: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onAddFiles?: (files: File[]) => void;
  onRemoveImage: (index: number) => void;
  isSubmitting: boolean;
  submitSuccess: boolean;
  submitError: string;
  submitStatus?: 'idle' | 'MISSING_ENV' | 'UNAVAILABLE' | 'LIVE_API_ERROR';
  missingEnvKeys?: string[];
  ticketRef: string;
  onSubmit: (payload: BugReportPayload) => void;
  onRetry?: () => void;
  onResetSuccess: () => void;
}

function detectBrowserName(ua: string): string {
  if (/Edg\//.test(ua)) return 'Microsoft Edge';
  if (/OPR\/|Opera/.test(ua)) return 'Opera';
  if (/Chrome\//.test(ua) && !/Edg\//.test(ua)) return 'Chrome';
  if (/Firefox\//.test(ua)) return 'Firefox';
  if (/Safari\//.test(ua) && !/Chrome\//.test(ua)) return 'Safari';
  return 'Unknown Browser';
}

function detectOsName(ua: string, platform: string): string {
  if (/Windows NT/.test(ua)) return 'Windows';
  if (/Mac OS X/.test(ua)) return 'macOS';
  if (/Android/.test(ua)) return 'Android';
  if (/iPhone|iPad|iPod/.test(ua)) return 'iOS';
  if (/Linux/.test(ua)) return 'Linux';
  return platform || 'Unknown OS';
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const SEVERITY_BADGE: Record<BugSeverity, string> = {
  Low: 'bg-[#03120c] border-[#00ff88]/45 text-[#00ff88]',
  Medium: 'bg-[#120c02] border-[#ffaa00]/45 text-[#ffaa00]',
  High: 'bg-[#140804] border-orange-500/50 text-orange-400',
  Critical: 'bg-[#140507] border-red-500/55 text-red-400',
};

const SEVERITY_DOT: Record<BugSeverity, string> = {
  Low: 'bg-[#00ff88] shadow-[0_0_6px_#00ff88]',
  Medium: 'bg-[#ffaa00] shadow-[0_0_6px_#ffaa00]',
  High: 'bg-orange-400 shadow-[0_0_6px_#fb923c]',
  Critical: 'bg-red-500 shadow-[0_0_6px_#ef4444]',
};

export const BugReportView: React.FC<BugReportViewProps> = ({
  userEmail,
  userId,
  bugDescription,
  setBugDescription,
  bugImages,
  onImageUpload,
  onAddFiles,
  onRemoveImage,
  isSubmitting,
  submitSuccess,
  submitError,
  submitStatus = 'idle',
  missingEnvKeys = [],
  ticketRef,
  onSubmit,
  onRetry,
  onResetSuccess,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [category, setCategory] = useState<string>(BUG_CATEGORIES[0]);
  const [severity, setSeverity] = useState<BugSeverity>('Medium');
  const [location, setLocation] = useState<string>(BUG_LOCATIONS[1]);
  const [title, setTitle] = useState('');
  const [stepsToReproduce, setStepsToReproduce] = useState('');
  const [expectedBehavior, setExpectedBehavior] = useState('');
  const [contactEmail, setContactEmail] = useState(userEmail || '');
  const [isDragging, setIsDragging] = useState(false);
  const [fileError, setFileError] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [copiedRef, setCopiedRef] = useState(false);
  const [copiedDiag, setCopiedDiag] = useState(false);
  const [submittedSummary, setSubmittedSummary] = useState<BugReportPayload | null>(null);

  const [diagnostics, setDiagnostics] = useState({
    browser: 'Detecting...',
    viewport: '—',
    os: 'Detecting...',
    url: '/bug',
    timestamp: '—',
  });

  useEffect(() => {
    const updateDiagnostics = () => {
      const ua = typeof navigator !== 'undefined' ? navigator.userAgent : '';
      const platform = typeof navigator !== 'undefined' ? navigator.platform : '';
      setDiagnostics({
        browser: detectBrowserName(ua),
        viewport: typeof window !== 'undefined' ? `${window.innerWidth} × ${window.innerHeight}px` : '—',
        os: detectOsName(ua, platform),
        url: typeof window !== 'undefined' ? `${window.location.pathname}${window.location.search}` : '/bug',
        timestamp: new Date().toISOString().replace('T', ' ').slice(0, 19) + ' UTC',
      });
    };
    updateDiagnostics();
    window.addEventListener('resize', updateDiagnostics);
    return () => window.removeEventListener('resize', updateDiagnostics);
  }, []);

  const previews = useMemo(
    () => bugImages.map((file) => ({ file, url: URL.createObjectURL(file) })),
    [bugImages]
  );

  useEffect(() => {
    return () => {
      previews.forEach((p) => URL.revokeObjectURL(p.url));
    };
  }, [previews]);

  const handleIncomingFiles = useCallback(
    (fileList: FileList | null) => {
      if (!fileList || fileList.length === 0) return;
      const incoming = Array.from(fileList);
      const imageFiles = incoming.filter((f) => f.type.startsWith('image/'));
      if (imageFiles.length < incoming.length) {
        setFileError('Only image files (PNG, JPG, WebP, GIF) are allowed.');
      } else {
        setFileError('');
      }
      const remaining = 5 - bugImages.length;
      if (remaining <= 0) {
        setFileError('Maximum of 5 screenshots reached.');
        return;
      }
      if (imageFiles.length > remaining) {
        setFileError(`Added ${remaining} image${remaining === 1 ? '' : 's'} (limit: 5 max).`);
      }
      const accepted = imageFiles.slice(0, remaining);
      if (accepted.length === 0) return;

      if (onAddFiles) {
        onAddFiles(accepted);
      } else if (fileInputRef.current) {
        const dt = new DataTransfer();
        accepted.forEach((f) => dt.items.add(f));
        fileInputRef.current.files = dt.files;
        onImageUpload({
          target: fileInputRef.current,
          currentTarget: fileInputRef.current,
        } as React.ChangeEvent<HTMLInputElement>);
      }
    },
    [bugImages.length, onAddFiles, onImageUpload]
  );

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    handleIncomingFiles(e.dataTransfer.files);
  };

  const handleCopyText = (text: string, setter: (v: boolean) => void) => {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(text).catch(() => {});
    }
    setter(true);
    window.setTimeout(() => setter(false), 1800);
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const errors: Record<string, string> = {};
    if (!title.trim()) errors.title = 'Bug title / summary is required.';
    else if (title.trim().length < 4) errors.title = 'Please enter at least 4 characters.';
    if (!bugDescription.trim()) errors.description = 'Please describe what happened.';
    else if (bugDescription.trim().length < 10) errors.description = 'Please provide a bit more detail (10+ characters).';
    if (contactEmail.trim() && !EMAIL_RE.test(contactEmail.trim())) {
      errors.email = 'Please enter a valid email address.';
    }

    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;

    const payload: BugReportPayload = {
      category,
      severity,
      location,
      title: title.trim(),
      description: bugDescription.trim(),
      stepsToReproduce: stepsToReproduce.trim(),
      expectedBehavior: expectedBehavior.trim(),
      contactEmail: contactEmail.trim(),
      attachmentCount: bugImages.length,
      diagnostics: {
        ...diagnostics,
        timestamp: new Date().toISOString().replace('T', ' ').slice(0, 19) + ' UTC',
      },
    };
    setSubmittedSummary(payload);
    onSubmit(payload);
  };

  const handleReset = () => {
    setCategory(BUG_CATEGORIES[0]);
    setSeverity('Medium');
    setLocation(BUG_LOCATIONS[1]);
    setTitle('');
    setStepsToReproduce('');
    setExpectedBehavior('');
    setFieldErrors({});
    setFileError('');
    setSubmittedSummary(null);
    onResetSuccess();
  };

  if (submitSuccess) {
    return (
      <div className="max-w-2xl mx-auto py-8 sm:py-12">
        <div className="relative rounded-2xl bg-black/15 backdrop-blur-[2px] border border-[#00ff88]/40 p-6 sm:p-8 text-center space-y-5 shadow-[0_24px_60px_rgba(0,0,0,0.55)]">
          <span className="absolute top-0 left-0 w-3 h-3 border-t border-l border-[#00ff88]/85" />
          <span className="absolute top-0 right-0 w-3 h-3 border-t border-r border-[#00f0ff]/60" />
          <span className="absolute bottom-0 left-0 w-3 h-3 border-b border-l border-[#00f0ff]/60" />
          <span className="absolute bottom-0 right-0 w-3 h-3 border-b border-r border-[#00ff88]/85" />

          <div className="w-16 h-16 mx-auto rounded-full bg-[#03120c] border border-[#00ff88]/55 flex items-center justify-center shadow-[0_0_28px_rgba(0,255,136,0.22)]">
            <Check size={30} className="text-[#00ff88]" />
          </div>

          <div className="space-y-1.5">
            <p className="text-[9px] text-[#00ff88] font-bold uppercase tracking-[0.26em]">
              SENT // DISPATCH CONFIRMED
            </p>
            <h2 className="text-base sm:text-lg font-bold uppercase tracking-[0.2em] text-emerald-300">
              Bug Report Logged
            </h2>
            <p className="text-xs text-zinc-300 leading-relaxed max-w-md mx-auto">
              Queued for triage at <span className="text-[#00f0ff]">support@mymickey.ai</span>.
              Auto-captured browser diagnostics and attachments are bundled with this ticket.
            </p>
          </div>

          <div className="inline-flex items-center gap-2.5 px-4 py-2 rounded-lg bg-black/25 border border-[#00ff88]/35 text-xs">
            <span className="text-zinc-400 uppercase tracking-widest text-[10px]">Ticket ID:</span>
            <span className="text-[#00ff88] font-bold tracking-[0.2em] tabular-nums">{ticketRef}</span>
            <button
              type="button"
              onClick={() => handleCopyText(ticketRef, setCopiedRef)}
              className="ml-1 p-1 rounded hover:bg-[#03120c] text-zinc-400 hover:text-[#00ff88] transition-colors"
              aria-label="Copy bug ticket ID"
              title="Copy ticket ID"
            >
              {copiedRef ? <Check size={13} className="text-[#00ff88]" /> : <Copy size={13} />}
            </button>
          </div>

          {submittedSummary && (
            <div className="text-left rounded-xl bg-black/25 border border-white/10 p-4 space-y-2.5 text-[10.5px]">
              <div className="flex items-center justify-between gap-2 border-b border-slate-800/75 pb-2">
                <span className="font-bold text-[#e2e8f0] truncate">{submittedSummary.title}</span>
                <span className={`shrink-0 text-[8.5px] px-2 py-0.5 rounded-full border font-bold uppercase tracking-widest ${SEVERITY_BADGE[submittedSummary.severity]}`}>
                  {submittedSummary.severity}
                </span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-[10px]">
                <div>
                  <span className="block text-[#475569] uppercase tracking-wider text-[8.5px]">Category</span>
                  <span className="text-[#cbd5e1]">{submittedSummary.category}</span>
                </div>
                <div>
                  <span className="block text-[#475569] uppercase tracking-wider text-[8.5px]">Location</span>
                  <span className="text-[#cbd5e1]">{submittedSummary.location}</span>
                </div>
                <div>
                  <span className="block text-[#475569] uppercase tracking-wider text-[8.5px]">Screenshots</span>
                  <span className="text-[#cbd5e1]">{submittedSummary.attachmentCount} attached</span>
                </div>
              </div>
            </div>
          )}

          <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={handleReset}
              className="px-5 py-2.5 rounded-lg bg-[#031018] border border-[#00f0ff]/45 text-[#00f0ff] text-[10px] font-bold uppercase tracking-[0.2em] hover:border-[#00f0ff]/85 hover:shadow-[0_0_16px_rgba(0,240,255,0.18)] transition-all"
            >
              Submit Another Report
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleFormSubmit} noValidate className="space-y-5">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Main Structured Form */}
        <div className="lg:col-span-2 relative rounded-xl bg-black/15 backdrop-blur-[2px] border border-white/10 p-5 sm:p-6 space-y-5 shadow-[0_14px_42px_rgba(0,0,0,0.45)]">
          <span className="absolute top-0 left-0 w-2.5 h-2.5 border-t border-l border-red-400/80" />
          <span className="absolute top-0 right-0 w-2.5 h-2.5 border-t border-r border-white/25" />
          <span className="absolute bottom-0 left-0 w-2.5 h-2.5 border-b border-l border-white/25" />
          <span className="absolute bottom-0 right-0 w-2.5 h-2.5 border-b border-r border-[#00f0ff]/75" />

          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-white/10">
            <div>
              <h2 className="text-xs sm:text-sm font-bold uppercase tracking-[0.18em] text-rose-300">
                Incident Report Form
              </h2>
              <p className="text-[10px] text-zinc-300/80 mt-1">
                Destination: <span className="text-[#00f0ff]">support@mymickey.ai</span> · POST /api/support/bug-report
              </p>
            </div>
            <span className="inline-flex items-center gap-1.5 text-[8.5px] px-2.5 py-0.5 rounded-full bg-[#140507] border border-red-500/45 text-red-400 uppercase tracking-[0.18em] font-bold">
              <span className="w-1.5 h-1.5 rounded-full bg-red-400 hc-motion animate-pulse" />
              Diagnostic
            </span>
          </div>

          {/* Row 1: Category / Severity / Location */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <div className="space-y-1.5">
              <label htmlFor="bug-category" className="block text-[9px] text-[#00f0ff] font-bold uppercase tracking-[0.2em]">
                | Category
              </label>
              <div className="relative">
                <select
                  id="bug-category"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full appearance-none bg-black/25 border border-white/15 rounded-lg pl-3 pr-8 py-2.5 text-[11px] text-[#e2e8f0] focus:border-[#00f0ff]/55 focus:ring-1 focus:ring-[#00f0ff]/20 focus:outline-none transition-all cursor-pointer"
                >
                  {BUG_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat} className="bg-[#03060b] text-[#e2e8f0]">
                      {cat}
                    </option>
                  ))}
                </select>
                <ChevronDown size={13} className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-[#64748b]" />
              </div>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="bug-severity" className="flex items-center justify-between text-[9px] text-[#00f0ff] font-bold uppercase tracking-[0.2em]">
                <span>| Severity</span>
                <span className={`inline-block w-1.5 h-1.5 rounded-full ${SEVERITY_DOT[severity]}`} />
              </label>
              <div className="relative">
                <select
                  id="bug-severity"
                  value={severity}
                  onChange={(e) => setSeverity(e.target.value as BugSeverity)}
                  className="w-full appearance-none bg-black/25 border border-white/15 rounded-lg pl-3 pr-8 py-2.5 text-[11px] text-[#e2e8f0] focus:border-[#00f0ff]/55 focus:ring-1 focus:ring-[#00f0ff]/20 focus:outline-none transition-all cursor-pointer"
                >
                  {BUG_SEVERITIES.map((sev) => (
                    <option key={sev} value={sev} className="bg-[#03060b] text-[#e2e8f0]">
                      {sev}
                    </option>
                  ))}
                </select>
                <ChevronDown size={13} className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-[#64748b]" />
              </div>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="bug-location" className="block text-[9px] text-[#00f0ff] font-bold uppercase tracking-[0.2em]">
                | Where did it happen?
              </label>
              <div className="relative">
                <select
                  id="bug-location"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  className="w-full appearance-none bg-black/25 border border-white/15 rounded-lg pl-3 pr-8 py-2.5 text-[11px] text-[#e2e8f0] focus:border-[#00f0ff]/55 focus:ring-1 focus:ring-[#00f0ff]/20 focus:outline-none transition-all cursor-pointer"
                >
                  {BUG_LOCATIONS.map((loc) => (
                    <option key={loc} value={loc} className="bg-[#03060b] text-[#e2e8f0]">
                      {loc}
                    </option>
                  ))}
                </select>
                <ChevronDown size={13} className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-[#64748b]" />
              </div>
            </div>
          </div>

          {/* Row 2: Bug Title / Summary */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label htmlFor="bug-title" className="text-[9px] text-[#00f0ff] font-bold uppercase tracking-[0.2em]">
                | Bug Title / Summary <span className="text-red-400">*</span>
              </label>
              <span className="text-[9px] text-[#475569] tabular-nums">{title.length}/120</span>
            </div>
            <input
              id="bug-title"
              type="text"
              maxLength={120}
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                if (fieldErrors.title) setFieldErrors((prev) => ({ ...prev, title: '' }));
              }}
              placeholder="Short summary, e.g., Voice mic button unresponsive after switching tabs"
              className={`w-full bg-black/25 border rounded-lg px-3.5 py-2.5 text-xs text-[#e2e8f0] placeholder-zinc-400 focus:outline-none focus:ring-1 transition-all ${
                fieldErrors.title
                  ? 'border-red-500/70 focus:border-red-400 focus:ring-red-500/20'
                  : 'border-white/15 focus:border-[#00f0ff]/55 focus:ring-[#00f0ff]/20'
              }`}
            />
            {fieldErrors.title && (
              <p className="text-[10px] text-red-400 flex items-center gap-1">
                <AlertTriangle size={11} /> {fieldErrors.title}
              </p>
            )}
          </div>

          {/* Row 3: Description */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label htmlFor="bug-description" className="text-[9px] text-[#00f0ff] font-bold uppercase tracking-[0.2em]">
                | What happened? (Description) <span className="text-red-400">*</span>
              </label>
              <span className="text-[9px] text-[#475569] tabular-nums">{bugDescription.length}/2000</span>
            </div>
            <textarea
              id="bug-description"
              maxLength={2000}
              value={bugDescription}
              onChange={(e) => {
                setBugDescription(e.target.value);
                if (fieldErrors.description) setFieldErrors((prev) => ({ ...prev, description: '' }));
              }}
              placeholder="Describe the glitch, unexpected output, or error message you encountered..."
              className={`w-full h-28 bg-black/25 border rounded-lg px-3.5 py-2.5 text-xs text-[#e2e8f0] placeholder-zinc-400 focus:outline-none focus:ring-1 transition-all resize-none ${
                fieldErrors.description
                  ? 'border-red-500/70 focus:border-red-400 focus:ring-red-500/20'
                  : 'border-white/15 focus:border-red-500/55 focus:ring-red-500/20'
              }`}
            />
            {fieldErrors.description && (
              <p className="text-[10px] text-red-400 flex items-center gap-1">
                <AlertTriangle size={11} /> {fieldErrors.description}
              </p>
            )}
          </div>

          {/* Row 4: Steps & Expected Behavior */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label htmlFor="bug-steps" className="block text-[9px] text-[#94a3b8] font-bold uppercase tracking-[0.2em]">
                | Steps to Reproduce (optional)
              </label>
              <textarea
                id="bug-steps"
                value={stepsToReproduce}
                onChange={(e) => setStepsToReproduce(e.target.value)}
                placeholder={'1. Open ChatBox\n2. Upload a file\n3. Click send...'}
                className="w-full h-24 bg-black/25 border border-white/15 rounded-lg px-3 py-2 text-[11px] text-[#e2e8f0] placeholder-zinc-400 focus:border-[#00f0ff]/50 focus:outline-none transition-all resize-none"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="bug-expected" className="block text-[9px] text-[#94a3b8] font-bold uppercase tracking-[0.2em]">
                | Expected Behavior & Suggestions (optional)
              </label>
              <textarea
                id="bug-expected"
                value={expectedBehavior}
                onChange={(e) => setExpectedBehavior(e.target.value)}
                placeholder="What should have happened? Any recommendation to improve it?"
                className="w-full h-24 bg-black/25 border border-white/15 rounded-lg px-3 py-2 text-[11px] text-[#e2e8f0] placeholder-zinc-400 focus:border-[#00f0ff]/50 focus:outline-none transition-all resize-none"
              />
            </div>
          </div>

          {/* Row 5: Drag-and-Drop Screenshots */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-[9px] text-[#00f0ff] font-bold uppercase tracking-[0.2em]">
                | Screenshots / Attachments (optional)
              </label>
              <span className="text-[9px] text-[#64748b] tracking-widest tabular-nums">
                {bugImages.length}/5 IMAGES
              </span>
            </div>

            <input
              type="file"
              ref={fileInputRef}
              onChange={(e) => {
                handleIncomingFiles(e.target.files);
                e.target.value = '';
              }}
              accept="image/*"
              multiple
              className="hidden"
            />

            {bugImages.length < 5 && (
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDragging(true);
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    fileInputRef.current?.click();
                  }
                }}
                className={`w-full py-5 px-4 border border-dashed rounded-xl flex flex-col items-center justify-center gap-1.5 cursor-pointer transition-all ${
                  isDragging
                    ? 'border-[#00f0ff]/80 bg-cyan-950/30 text-[#00f0ff] shadow-[0_0_20px_rgba(0,240,255,0.14)]'
                    : 'border-white/20 bg-black/20 text-zinc-300 hover:text-white hover:border-[#00f0ff]/45 hover:bg-black/30'
                }`}
              >
                <div className="p-2 rounded-lg bg-black/30 border border-white/15">
                  {isDragging ? <Upload size={16} className="text-[#00f0ff]" /> : <Image size={16} />}
                </div>
                <span className="text-[11px] font-bold uppercase tracking-wider">
                  {isDragging ? 'Drop images to attach' : 'Drag & drop screenshots or click to browse'}
                </span>
                <span className="text-[9px] text-[#475569] uppercase tracking-[0.16em]">
                  PNG, JPG, WebP, GIF · Up to {5 - bugImages.length} more
                </span>
              </div>
            )}

            {fileError && (
              <p className="text-[10px] text-[#ffaa00] flex items-center gap-1">
                <AlertTriangle size={11} /> {fileError}
              </p>
            )}

            {previews.length > 0 && (
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 pt-1">
                {previews.map((item, index) => (
                  <div
                    key={`${item.file.name}-${index}`}
                    className="relative group rounded-lg bg-black/25 border border-white/15 overflow-hidden"
                  >
                    <img
                      src={item.url}
                      alt={`Screenshot ${index + 1}`}
                      className="w-full h-20 object-cover"
                    />
                    <div className="px-1.5 py-1 flex items-center justify-between gap-1 text-[8.5px] text-zinc-300 bg-black/45 border-t border-white/10">
                      <span className="truncate">{item.file.name}</span>
                      <span className="shrink-0 tabular-nums">{formatFileSize(item.file.size)}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => onRemoveImage(index)}
                      className="absolute top-1 right-1 w-5 h-5 bg-[#140507]/95 border border-red-500/75 rounded-full flex items-center justify-center text-red-400 hover:bg-red-500 hover:text-white transition-colors"
                      aria-label={`Remove screenshot ${index + 1}`}
                    >
                      <X size={10} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Row 6: Optional Reply Email + Submit */}
          <div className="pt-2 border-t border-white/10 flex flex-col sm:flex-row sm:items-end justify-between gap-3.5">
            <div className="flex-1 space-y-1.5">
              <label htmlFor="bug-email" className="block text-[9px] text-zinc-300 font-bold uppercase tracking-[0.2em]">
                | Follow-up Email (optional)
              </label>
              <input
                id="bug-email"
                type="email"
                value={contactEmail}
                onChange={(e) => {
                  setContactEmail(e.target.value);
                  if (fieldErrors.email) setFieldErrors((prev) => ({ ...prev, email: '' }));
                }}
                placeholder="you@domain.com"
                className={`w-full bg-black/25 border rounded-lg px-3 py-2 text-xs text-[#e2e8f0] placeholder-zinc-400 focus:outline-none transition-all ${
                  fieldErrors.email ? 'border-red-500/70' : 'border-white/15 focus:border-[#00f0ff]/55'
                }`}
              />
              {fieldErrors.email && <p className="text-[9.5px] text-red-400">{fieldErrors.email}</p>}
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="sm:w-auto w-full px-6 py-2.5 bg-[#140507] hover:bg-[#1f070a] text-red-400 border border-red-500/50 rounded-lg font-bold text-[11px] uppercase tracking-[0.2em] flex items-center justify-center gap-2 hover:border-red-400/80 hover:shadow-[0_0_18px_rgba(239,68,68,0.2)] transition-all disabled:opacity-45 disabled:cursor-not-allowed shrink-0"
            >
              {isSubmitting ? (
                <>
                  <Loader2 size={14} className="animate-spin" />
                  Dispatching...
                </>
              ) : (
                <>
                  <Send size={14} />
                  Submit Bug Report
                </>
              )}
            </button>
          </div>

          {submitError && (
            <div className="rounded-xl bg-black/25 backdrop-blur-[2px] border border-red-500/45 p-4 space-y-2.5 text-[11px]">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 font-bold uppercase tracking-[0.16em] text-[10px] text-red-400">
                  <AlertTriangle size={13} />
                  {submitStatus === 'MISSING_ENV' ? 'Temporarily Unavailable' : 'Unable to Submit'}
                </span>
                {onRetry && (
                  <button
                    type="button"
                    disabled={isSubmitting}
                    onClick={onRetry}
                    className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-[#020408] border border-red-500/45 text-red-300 hover:border-red-400 text-[9.5px] font-bold uppercase tracking-wider disabled:opacity-50"
                  >
                    <RefreshCw size={11} className={isSubmitting ? 'animate-spin' : ''} />
                    Retry
                  </button>
                )}
              </div>
              <p className="text-[#cbd5e1] leading-relaxed">
                {submitStatus === 'MISSING_ENV'
                  ? 'This feature is temporarily unavailable. Please try again shortly.'
                  : submitError}
              </p>
            </div>
          )}
        </div>

        {/* Metadata Sidebar */}
        <aside className="space-y-4">
          <div className="relative rounded-xl bg-black/15 backdrop-blur-[2px] border border-white/10 p-4 space-y-3 shadow-[0_14px_42px_rgba(0,0,0,0.45)]">
            <span className="absolute top-0 left-0 w-2 h-2 border-t border-l border-[#00f0ff]/75" />
            <span className="absolute bottom-0 right-0 w-2 h-2 border-b border-r border-[#00f0ff]/45" />
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.18em] text-[#00f0ff]">
                <ShieldCheck size={14} />
                Report Payload
              </div>
              <span className={`text-[8px] px-2 py-0.5 rounded-full border font-bold uppercase tracking-widest ${SEVERITY_BADGE[severity]}`}>
                {severity}
              </span>
            </div>
            <div className="space-y-2 text-[10px]">
              <div className="flex justify-between gap-2 border-b border-slate-800/70 pb-1.5">
                <span className="text-[#64748b]">Recipient</span>
                <span className="text-[#00f0ff] truncate">support@mymickey.ai</span>
              </div>
              <div className="flex justify-between gap-2 border-b border-slate-800/70 pb-1.5">
                <span className="text-[#64748b]">Category</span>
                <span className="text-[#e2e8f0] truncate">{category}</span>
              </div>
              <div className="flex justify-between gap-2 border-b border-slate-800/70 pb-1.5">
                <span className="text-[#64748b]">Component</span>
                <span className="text-[#e2e8f0] truncate">{location}</span>
              </div>
              <div className="flex justify-between gap-2 border-b border-slate-800/70 pb-1.5">
                <span className="text-[#64748b]">Account</span>
                <span className="text-[#e2e8f0] truncate">{userEmail || 'Guest / Local'}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-[#64748b]">Session ID</span>
                <span className="text-[#e2e8f0] truncate font-mono">{userId || 'ephemeral'}</span>
              </div>
            </div>
            <p className="text-[9.5px] text-[#64748b] leading-relaxed pt-1 border-t border-slate-800/70">
              Submits directly to <span className="text-[#00f0ff]">/api/support/bug-report</span> using Cloudflare <span className="text-[#ffaa00]">RESEND_API_KEY</span> or <span className="text-[#ffaa00]">SUPPORT_WEBHOOK_URL</span>.
            </p>
          </div>

          <div className="relative rounded-xl bg-black/15 backdrop-blur-[2px] border border-white/10 p-4 space-y-2.5 shadow-[0_14px_42px_rgba(0,0,0,0.45)]">
            <span className="absolute top-0 left-0 w-2 h-2 border-t border-l border-[#ffaa00]/65" />
            <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.18em] text-[#ffaa00]">
              <Mail size={13} />
              Triage SLA
            </div>
            <div className="space-y-1.5 text-[10px]">
              <div className="flex justify-between">
                <span className="text-[#64748b]">Critical</span>
                <span className="text-red-400 font-bold">Priority (&lt; 2h)</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#64748b]">High</span>
                <span className="text-orange-400">Same day</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#64748b]">Medium / Low</span>
                <span className="text-[#94a3b8]">Next release</span>
              </div>
            </div>
          </div>
        </aside>
      </div>

      {/* Auto-Captured Diagnostics Strip */}
      <div className="relative rounded-xl bg-black/15 backdrop-blur-[2px] border border-white/10 p-4 shadow-[0_14px_42px_rgba(0,0,0,0.45)]">
        <span className="absolute top-0 left-0 w-2.5 h-2.5 border-t border-l border-[#00f0ff]/75" />
        <span className="absolute bottom-0 right-0 w-2.5 h-2.5 border-b border-r border-[#00ff88]/65" />
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div className="flex items-center gap-2 text-[9.5px] font-bold uppercase tracking-[0.2em] text-cyan-300">
            <Terminal size={12} />
            Auto-Captured Diagnostics (Read-Only)
          </div>
          <button
            type="button"
            onClick={() =>
              handleCopyText(
                `Browser: ${diagnostics.browser} | Viewport: ${diagnostics.viewport} | OS: ${diagnostics.os} | URL: ${diagnostics.url} | Timestamp: ${diagnostics.timestamp}`,
                setCopiedDiag
              )
            }
            className="inline-flex items-center gap-1 text-[9px] px-2 py-1 rounded bg-black/25 border border-white/15 text-zinc-300 hover:text-[#00f0ff] hover:border-[#00f0ff]/45 uppercase tracking-wider transition-all"
          >
            {copiedDiag ? <Check size={10} className="text-[#00ff88]" /> : <Copy size={10} />}
            {copiedDiag ? 'Copied' : 'Copy Snapshot'}
          </button>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 text-[10px]">
          {[
            { label: 'Browser', value: diagnostics.browser, icon: Globe },
            { label: 'Viewport', value: diagnostics.viewport, icon: Monitor },
            { label: 'OS', value: diagnostics.os, icon: Cpu },
            { label: 'URL', value: diagnostics.url, icon: Server },
            { label: 'Timestamp', value: diagnostics.timestamp, icon: Clock },
          ].map((item) => {
            const ItemIcon = item.icon;
            return (
              <div
                key={item.label}
                className="rounded-lg bg-black/25 border border-white/10 px-3 py-2 min-w-0"
              >
                <div className="flex items-center gap-1.5 text-[8.5px] text-[#475569] uppercase tracking-[0.18em]">
                  <ItemIcon size={10} className="text-[#00f0ff]/75 shrink-0" />
                  {item.label}
                </div>
                <div className="text-[#cbd5e1] mt-1 truncate font-mono tabular-nums" title={item.value}>
                  {item.value}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </form>
  );
};

// ─────────────────────────────────────────────────────────────────────────────
// 2. Live Support View (/live-support)
// ─────────────────────────────────────────────────────────────────────────────
const SUPPORT_REQUEST_TYPES = [
  'General Inquiry',
  'Technical Support',
  'Account / Billing',
  'API / Integration',
  'Feature Request',
  'Urgent Issue',
] as const;

type SupportPriority = 'Normal' | 'High' | 'Urgent';

interface SupportTicketRecord {
  id: string;
  subject: string;
  status: 'OPEN' | 'RESOLVED';
  priority: SupportPriority;
  time: string;
}

export const LiveSupportView: React.FC<{ userEmail?: string }> = ({ userEmail }) => {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState(userEmail || '');
  const [requestType, setRequestType] = useState<string>(SUPPORT_REQUEST_TYPES[0]);
  const [priority, setPriority] = useState<SupportPriority>('Normal');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [attachmentFile, setAttachmentFile] = useState<File | null>(null);
  const [isSending, setIsSending] = useState(false);
  const [ticketId, setTicketId] = useState<string | null>(null);
  const [copiedTicket, setCopiedTicket] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [apiError, setApiError] = useState<{ status: 'MISSING_ENV' | 'UNAVAILABLE' | 'LIVE_API_ERROR'; message: string; missingEnv?: string[] } | null>(null);
  const [recentTickets, setRecentTickets] = useState<SupportTicketRecord[]>([]);
  const [submittedDetails, setSubmittedDetails] = useState<{
    fullName: string;
    email: string;
    requestType: string;
    priority: SupportPriority;
    subject: string;
    attachmentName: string;
  } | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const handleCopyTicket = (val: string) => {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(val).catch(() => {});
    }
    setCopiedTicket(true);
    window.setTimeout(() => setCopiedTicket(false), 1800);
  };

  const dispatchSupport = useCallback(async () => {
    const errors: Record<string, string> = {};
    if (!fullName.trim()) errors.fullName = 'Full name is required.';
    if (!email.trim()) errors.email = 'Email address is required.';
    else if (!EMAIL_RE.test(email.trim())) errors.email = 'Enter a valid email address.';
    if (!subject.trim()) errors.subject = 'Subject is required.';
    if (!message.trim()) errors.message = 'Detailed message is required.';
    else if (message.trim().length < 10) errors.message = 'Please enter at least 10 characters.';

    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;

    setIsSending(true);
    setApiError(null);
    const payload = {
      fullName: fullName.trim(),
      email: email.trim(),
      requestType,
      priority,
      subject: subject.trim(),
      message: message.trim(),
      attachmentName: attachmentFile?.name || '',
    };

    try {
      const controller = new AbortController();
      const timer = window.setTimeout(() => controller.abort(), 12000);
      const res = await fetch('/api/support/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        signal: controller.signal,
      });
      window.clearTimeout(timer);

      const data = (await res.json().catch(() => ({}))) as {
        success?: boolean;
        status?: string;
        ticketId?: string;
        error?: string;
        missingEnv?: string[];
      };

      if (res.ok && data.ticketId) {
        setTicketId(data.ticketId);
        setSubmittedDetails({
          fullName: payload.fullName,
          email: payload.email,
          requestType: payload.requestType,
          priority: payload.priority,
          subject: payload.subject,
          attachmentName: payload.attachmentName,
        });
        setRecentTickets((prev) => [
          { id: data.ticketId!, subject: payload.subject, status: 'OPEN', priority: payload.priority, time: 'Just now' },
          ...prev.slice(0, 4),
        ]);
      } else if (data.status === 'MISSING_ENV' || res.status === 503) {
        setApiError({
          status: 'UNAVAILABLE',
          message: 'This feature is temporarily unavailable. Please try again shortly.',
        });
      } else if (data.status === 'UNAVAILABLE' || res.status === 502) {
        setApiError({
          status: 'UNAVAILABLE',
          message: 'Something went wrong while processing your request. Please try again in a moment.',
        });
      } else {
        setApiError({
          status: 'UNAVAILABLE',
          message: 'Something went wrong while processing your request. Please try again in a moment.',
        });
      }
    } catch {
      setApiError({
        status: 'UNAVAILABLE',
        message: 'Something went wrong while processing your request. Please try again in a moment.',
      });
    } finally {
      setIsSending(false);
    }
  }, [fullName, email, requestType, priority, subject, message, attachmentFile]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    dispatchSupport();
  };

  const handleReset = () => {
    setTicketId(null);
    setApiError(null);
    setSubmittedDetails(null);
    setSubject('');
    setMessage('');
    setAttachmentFile(null);
    setFieldErrors({});
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
      <div className="lg:col-span-2 relative rounded-xl bg-black/15 backdrop-blur-[2px] border border-white/10 p-5 sm:p-6 shadow-[0_14px_42px_rgba(0,0,0,0.45)]">
        <span className="absolute top-0 left-0 w-2.5 h-2.5 border-t border-l border-[#00ff88]/80" />
        <span className="absolute top-0 right-0 w-2.5 h-2.5 border-t border-r border-white/25" />
        <span className="absolute bottom-0 left-0 w-2.5 h-2.5 border-b border-l border-white/25" />
        <span className="absolute bottom-0 right-0 w-2.5 h-2.5 border-b border-r border-[#00f0ff]/75" />

        {ticketId ? (
          <div className="py-8 text-center space-y-5">
            <div className="w-16 h-16 mx-auto rounded-full bg-[#03120c] border border-[#00ff88]/55 flex items-center justify-center shadow-[0_0_28px_rgba(0,255,136,0.22)]">
              <Check size={30} className="text-[#00ff88]" />
            </div>

            <div className="space-y-1.5">
              <p className="text-[9px] text-[#00ff88] font-bold uppercase tracking-[0.26em]">
                SENT // SUPPORT@MYMICKEY.AI
              </p>
              <h2 className="text-base font-bold uppercase tracking-[0.2em] text-emerald-300">
                Support Request Received
              </h2>
              <p className="text-xs text-zinc-300 max-w-md mx-auto leading-relaxed">
                Dispatched to <span className="text-[#00f0ff]">support@mymickey.ai</span> via live server routing. Save your ticket reference below.
              </p>
            </div>

            <div className="inline-flex items-center gap-2.5 px-4 py-2 rounded-lg bg-black/25 border border-[#00ff88]/40 text-xs">
              <span className="text-zinc-400 uppercase tracking-widest text-[10px]">Ticket ID:</span>
              <span className="text-[#00ff88] font-bold tracking-[0.2em] tabular-nums">{ticketId}</span>
              <button
                type="button"
                onClick={() => handleCopyTicket(ticketId)}
                className="ml-1 p-1 rounded hover:bg-[#03120c] text-zinc-400 hover:text-[#00ff88] transition-colors"
                aria-label="Copy support ticket ID"
                title="Copy ticket ID"
              >
                {copiedTicket ? <Check size={13} className="text-[#00ff88]" /> : <Copy size={13} />}
              </button>
            </div>

            {submittedDetails && (
              <div className="text-left max-w-lg mx-auto rounded-xl bg-black/25 border border-white/10 p-4 space-y-2.5 text-[10px]">
                <div className="flex items-center justify-between gap-2 border-b border-slate-800/75 pb-2">
                  <span className="text-[11px] font-bold text-[#e2e8f0] truncate">{submittedDetails.subject}</span>
                  <span
                    className={`shrink-0 text-[8.5px] px-2 py-0.5 rounded-full border font-bold uppercase tracking-widest ${
                      submittedDetails.priority === 'Urgent'
                        ? 'bg-[#140507] border-red-500/50 text-red-400'
                        : submittedDetails.priority === 'High'
                          ? 'bg-[#120c02] border-[#ffaa00]/50 text-[#ffaa00]'
                          : 'bg-[#03120c] border-[#00ff88]/50 text-[#00ff88]'
                    }`}
                  >
                    {submittedDetails.priority}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <span className="block text-[#475569] uppercase tracking-wider text-[8.5px]">From</span>
                    <span className="text-[#cbd5e1] truncate block">{submittedDetails.fullName}</span>
                  </div>
                  <div>
                    <span className="block text-[#475569] uppercase tracking-wider text-[8.5px]">Reply To</span>
                    <span className="text-[#00f0ff] truncate block">{submittedDetails.email}</span>
                  </div>
                  <div>
                    <span className="block text-[#475569] uppercase tracking-wider text-[8.5px]">Request Type</span>
                    <span className="text-[#cbd5e1]">{submittedDetails.requestType}</span>
                  </div>
                  <div>
                    <span className="block text-[#475569] uppercase tracking-wider text-[8.5px]">Attachment</span>
                    <span className="text-[#cbd5e1] truncate block">
                      {submittedDetails.attachmentName || 'None'}
                    </span>
                  </div>
                </div>
              </div>
            )}

            <div className="pt-2">
              <button
                type="button"
                onClick={handleReset}
                className="px-5 py-2.5 rounded-lg bg-[#031018] border border-[#00f0ff]/45 text-[#00f0ff] text-[10px] font-bold uppercase tracking-[0.2em] hover:border-[#00f0ff]/85 transition-all"
              >
                Open New Ticket
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-white/10">
              <div>
                <h2 className="text-xs sm:text-sm font-bold uppercase tracking-[0.18em] text-emerald-300">
                  Submit Support Request
                </h2>
                <p className="text-[10px] text-zinc-300/80 mt-1">
                  POST /api/support/contact → <span className="text-[#00f0ff]">support@mymickey.ai</span>
                </p>
              </div>
              <span className="inline-flex items-center gap-1.5 text-[8.5px] px-2.5 py-0.5 rounded-full bg-[#031018] border border-[#00f0ff]/40 text-[#00f0ff] uppercase tracking-[0.18em] font-bold">
                Live Endpoint
              </span>
            </div>

            {/* Row 1: Full Name & Email */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label htmlFor="sup-name" className="block text-[9px] text-[#00ff88] font-bold uppercase tracking-[0.2em]">
                  | Full Name <span className="text-red-400">*</span>
                </label>
                <input
                  id="sup-name"
                  type="text"
                  value={fullName}
                  onChange={(e) => {
                    setFullName(e.target.value);
                    if (fieldErrors.fullName) setFieldErrors((prev) => ({ ...prev, fullName: '' }));
                  }}
                  placeholder="Alex Mercer"
                  className={`w-full bg-black/25 border rounded-lg px-3 py-2.5 text-xs text-[#e2e8f0] placeholder-zinc-400 focus:outline-none focus:ring-1 transition-all ${
                    fieldErrors.fullName
                      ? 'border-red-500/70 focus:ring-red-500/20'
                      : 'border-white/15 focus:border-[#00ff88]/55 focus:ring-[#00ff88]/15'
                  }`}
                />
                {fieldErrors.fullName && (
                  <p className="text-[10px] text-red-400 flex items-center gap-1">
                    <AlertTriangle size={11} /> {fieldErrors.fullName}
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <label htmlFor="sup-email" className="block text-[9px] text-[#00ff88] font-bold uppercase tracking-[0.2em]">
                  | Email Address <span className="text-red-400">*</span>
                </label>
                <input
                  id="sup-email"
                  type="email"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (fieldErrors.email) setFieldErrors((prev) => ({ ...prev, email: '' }));
                  }}
                  placeholder="you@domain.com"
                  className={`w-full bg-black/25 border rounded-lg px-3 py-2.5 text-xs text-[#e2e8f0] placeholder-zinc-400 focus:outline-none focus:ring-1 transition-all ${
                    fieldErrors.email
                      ? 'border-red-500/70 focus:ring-red-500/20'
                      : 'border-white/15 focus:border-[#00ff88]/55 focus:ring-[#00ff88]/15'
                  }`}
                />
                {fieldErrors.email && (
                  <p className="text-[10px] text-red-400 flex items-center gap-1">
                    <AlertTriangle size={11} /> {fieldErrors.email}
                  </p>
                )}
              </div>
            </div>

            {/* Row 2: Request Type & Priority */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label htmlFor="sup-type" className="block text-[9px] text-[#00ff88] font-bold uppercase tracking-[0.2em]">
                  | Request Type
                </label>
                <div className="relative">
                  <select
                    id="sup-type"
                    value={requestType}
                    onChange={(e) => setRequestType(e.target.value)}
                    className="w-full appearance-none bg-black/25 border border-white/15 rounded-lg pl-3 pr-8 py-2.5 text-xs text-[#e2e8f0] focus:border-[#00ff88]/55 focus:outline-none cursor-pointer"
                  >
                    {SUPPORT_REQUEST_TYPES.map((type) => (
                      <option key={type} value={type} className="bg-[#03060b] text-[#e2e8f0]">
                        {type}
                      </option>
                    ))}
                  </select>
                  <ChevronDown size={13} className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-[#64748b]" />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block text-[9px] text-[#00ff88] font-bold uppercase tracking-[0.2em]">
                  | Priority Level
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {(['Normal', 'High', 'Urgent'] as const).map((p) => (
                    <button
                      key={p}
                      type="button"
                      onClick={() => setPriority(p)}
                      className={`py-2.5 rounded-lg text-[10px] font-bold uppercase tracking-wider border transition-all ${
                        priority === p
                          ? p === 'Urgent'
                            ? 'bg-[#140507] border-red-500/60 text-red-400 shadow-[0_0_12px_rgba(239,68,68,0.16)]'
                            : p === 'High'
                              ? 'bg-[#120c02] border-[#ffaa00]/60 text-[#ffaa00] shadow-[0_0_12px_rgba(255,170,0,0.14)]'
                              : 'bg-[#03120c] border-[#00ff88]/60 text-[#00ff88] shadow-[0_0_12px_rgba(0,255,136,0.14)]'
                          : 'bg-black/25 border-white/15 text-zinc-300 hover:text-white'
                      }`}
                    >
                      {p}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Row 3: Subject */}
            <div className="space-y-1.5">
              <label htmlFor="sup-subject" className="block text-[9px] text-[#00ff88] font-bold uppercase tracking-[0.2em]">
                | Subject <span className="text-red-400">*</span>
              </label>
              <input
                id="sup-subject"
                type="text"
                value={subject}
                onChange={(e) => {
                  setSubject(e.target.value);
                  if (fieldErrors.subject) setFieldErrors((prev) => ({ ...prev, subject: '' }));
                }}
                placeholder="Brief summary of your request"
                className={`w-full bg-black/25 border rounded-lg px-3.5 py-2.5 text-xs text-[#e2e8f0] placeholder-zinc-400 focus:outline-none focus:ring-1 transition-all ${
                  fieldErrors.subject
                    ? 'border-red-500/70 focus:ring-red-500/20'
                    : 'border-white/15 focus:border-[#00ff88]/55 focus:ring-[#00ff88]/15'
                }`}
              />
              {fieldErrors.subject && (
                <p className="text-[10px] text-red-400 flex items-center gap-1">
                  <AlertTriangle size={11} /> {fieldErrors.subject}
                </p>
              )}
            </div>

            {/* Row 4: Detailed Message */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label htmlFor="sup-message" className="text-[9px] text-[#00ff88] font-bold uppercase tracking-[0.2em]">
                  | Detailed Message <span className="text-red-400">*</span>
                </label>
                <span className="text-[9px] text-[#475569] tabular-nums">{message.length}/2000</span>
              </div>
              <textarea
                id="sup-message"
                maxLength={2000}
                value={message}
                onChange={(e) => {
                  setMessage(e.target.value);
                  if (fieldErrors.message) setFieldErrors((prev) => ({ ...prev, message: '' }));
                }}
                placeholder="Share full details, account info, or error context so our team can respond quickly..."
                className={`w-full h-32 bg-black/25 border rounded-lg px-3.5 py-2.5 text-xs text-[#e2e8f0] placeholder-zinc-400 focus:outline-none focus:ring-1 resize-none transition-all ${
                  fieldErrors.message
                    ? 'border-red-500/70 focus:ring-red-500/20'
                    : 'border-white/15 focus:border-[#00ff88]/55 focus:ring-[#00ff88]/15'
                }`}
              />
              {fieldErrors.message && (
                <p className="text-[10px] text-red-400 flex items-center gap-1">
                  <AlertTriangle size={11} /> {fieldErrors.message}
                </p>
              )}
            </div>

            {/* Row 5: Optional Attachment + Submit */}
            <div className="pt-2 border-t border-slate-800/75 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2 min-w-0">
                <input
                  ref={fileRef}
                  type="file"
                  className="hidden"
                  onChange={(e) => setAttachmentFile(e.target.files?.[0] || null)}
                />
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  className="inline-flex items-center gap-2 px-3 py-2 rounded-lg bg-black/25 border border-white/15 text-[10px] text-zinc-300 hover:text-[#00f0ff] hover:border-[#00f0ff]/45 transition-all max-w-[260px]"
                >
                  <Paperclip size={13} className="shrink-0" />
                  <span className="truncate">
                    {attachmentFile
                      ? `${attachmentFile.name} (${formatFileSize(attachmentFile.size)})`
                      : 'Attach file or log (optional)'}
                  </span>
                </button>
                {attachmentFile && (
                  <button
                    type="button"
                    onClick={() => {
                      setAttachmentFile(null);
                      if (fileRef.current) fileRef.current.value = '';
                    }}
                    className="p-1.5 rounded-lg bg-[#140507] border border-red-500/40 text-red-400 hover:border-red-400 transition-colors"
                    aria-label="Remove attachment"
                  >
                    <X size={12} />
                  </button>
                )}
              </div>

              <button
                type="submit"
                disabled={isSending}
                className="inline-flex items-center gap-2 px-6 py-2.5 rounded-lg bg-[#03120c] border border-[#00ff88]/55 text-[#00ff88] text-[11px] font-bold uppercase tracking-[0.2em] hover:border-[#00ff88]/90 hover:shadow-[0_0_18px_rgba(0,255,136,0.2)] transition-all disabled:opacity-45 disabled:cursor-not-allowed"
              >
                {isSending ? <Loader2 size={14} className="animate-spin" /> : <Send size={14} />}
                {isSending ? 'SUBMITTING...' : 'Submit Ticket'}
              </button>
            </div>

            {apiError && (
              <div className="rounded-xl bg-black/25 backdrop-blur-[2px] border border-red-500/45 p-4 space-y-2.5 text-[11px]">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 font-bold uppercase tracking-[0.16em] text-[10px] text-red-400">
                    <AlertTriangle size={13} />
                    {apiError.status}
                  </span>
                  <button
                    type="button"
                    disabled={isSending}
                    onClick={dispatchSupport}
                    className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-[#020408] border border-red-500/45 text-red-300 hover:border-red-400 text-[9.5px] font-bold uppercase tracking-wider disabled:opacity-50"
                  >
                    <RefreshCw size={11} className={isSending ? 'animate-spin' : ''} />
                    Retry
                  </button>
                </div>
                <p className="text-[#cbd5e1] leading-relaxed">{apiError.message}</p>
              </div>
            )}
          </form>
        )}
      </div>

      <aside className="space-y-4">
        <div className="relative rounded-xl bg-black/15 backdrop-blur-[2px] border border-white/10 p-4 space-y-3 shadow-[0_14px_42px_rgba(0,0,0,0.45)]">
          <span className="absolute top-0 left-0 w-2 h-2 border-t border-l border-[#00ff88]/70" />
          <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.18em] text-[#00ff88]">
            <Clock size={13} />
            Dispatch Routing
          </div>
          <div className="space-y-2 text-[10px]">
            <div className="flex justify-between border-b border-slate-800/70 pb-1.5">
              <span className="text-[#64748b]">Endpoint</span>
              <span className="text-[#cbd5e1] font-mono">/api/support/contact</span>
            </div>
            <div className="flex justify-between border-b border-slate-800/70 pb-1.5">
              <span className="text-[#64748b]">Env Bindings</span>
              <span className="text-[#ffaa00] text-[9px]">RESEND / WEBHOOK</span>
            </div>
            <div className="flex justify-between border-b border-slate-800/70 pb-1.5">
              <span className="text-[#64748b]">Destination</span>
              <span className="text-[#00f0ff] truncate max-w-[140px]">support@mymickey.ai</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#64748b]">Session User</span>
              <span className="text-[#e2e8f0] truncate max-w-[140px]">{userEmail || 'Guest'}</span>
            </div>
          </div>
        </div>

        <div className="relative rounded-xl bg-black/15 backdrop-blur-[2px] border border-white/10 p-4 space-y-3 shadow-[0_14px_42px_rgba(0,0,0,0.45)]">
          <span className="absolute top-0 left-0 w-2 h-2 border-t border-l border-[#00f0ff]/65" />
          <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.18em] text-[#00f0ff]">
            <MessageSquare size={13} />
            Session Tickets ({recentTickets.length})
          </div>
          {recentTickets.length === 0 ? (
            <p className="text-[10px] text-[#64748b] leading-relaxed">
              No tickets dispatched in this session yet. Real server-issued ticket IDs appear here after submission.
            </p>
          ) : (
            <div className="space-y-2">
              {recentTickets.map((t) => (
                <div key={t.id} className="p-2.5 rounded-lg bg-black/25 border border-white/10 space-y-1">
                  <div className="flex items-center justify-between text-[10px]">
                    <span className="font-bold text-[#e2e8f0] tabular-nums">{t.id}</span>
                    <span className="text-[8px] px-1.5 py-0.5 rounded border uppercase tracking-wider font-bold bg-[#031018] border-[#00f0ff]/40 text-[#00f0ff]">
                      {t.status}
                    </span>
                  </div>
                  <div className="text-[10px] text-[#94a3b8] truncate">{t.subject}</div>
                  <div className="flex items-center justify-between text-[9px] text-[#475569]">
                    <span>{t.time}</span>
                    <span
                      className={
                        t.priority === 'Urgent'
                          ? 'text-red-400'
                          : t.priority === 'High'
                            ? 'text-[#ffaa00]'
                            : 'text-[#64748b]'
                      }
                    >
                      {t.priority}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </aside>
    </div>
  );
};

// ─────────────────────────────────────────────────────────────────────────────
// 3. AI Tools View (/tools)
// ─────────────────────────────────────────────────────────────────────────────
export const AiToolsView: React.FC<{ onCloseAll?: () => void }> = ({ onCloseAll }) => (
  <ToolsHub onCloseAll={onCloseAll} />
);

export const ToolsKitView: React.FC<{ onCloseAll?: () => void }> = ({ onCloseAll }) => (
  <ToolsKitHub onCloseAll={onCloseAll} />
);

// ─────────────────────────────────────────────────────────────────────────────
// 4. AI Lab View (/lab)
// ─────────────────────────────────────────────────────────────────────────────
export const AiLabView: React.FC<{ onCloseAll?: () => void }> = ({ onCloseAll }) => (
  <LabHub onCloseAll={onCloseAll} />
);

// ─────────────────────────────────────────────────────────────────────────────
// 5. Stats View (/stats) — Strictly Real-Time Telemetry & Key Presence HUD
// ─────────────────────────────────────────────────────────────────────────────
type KeyBadgeState = 'ON' | 'NO_KEY' | 'OFF';
type LogLevel = 'OK' | 'WARN' | 'ERR';

interface ProbeLogEntry {
  id: string;
  time: string;
  level: LogLevel;
  source: string;
  event: string;
}

type ToolsKitCategoryKey = 'THREAT' | 'SOC' | 'APPSEC' | 'CLOUD' | 'ENDPOINT' | 'COMPLIANCE';

interface D1SuiteTelemetry {
  source: string;
  scope: 'account' | 'platform';
  toolsKit: {
    total: number;
    uniqueModules: number;
    totalCatalogModules: number;
    byCategory: Record<ToolsKitCategoryKey, number>;
    topTool: { id: string; category: ToolsKitCategoryKey; count: number } | null;
  };
  aiTools: { total: number };
  aiLab: { total: number };
  chat: { total: number };
  voice: { total: number };
  securityEvents: number;
  totalLogged: number;
}

const TOOLSKIT_CATEGORY_META: Array<{
  key: ToolsKitCategoryKey;
  label: string;
  barClass: string;
  textClass: string;
}> = [
  { key: 'THREAT', label: 'THREAT', barClass: 'from-rose-500 to-orange-400', textClass: 'text-rose-300' },
  { key: 'SOC', label: 'SOC', barClass: 'from-cyan-500 to-sky-300', textClass: 'text-cyan-300' },
  { key: 'APPSEC', label: 'APPSEC', barClass: 'from-violet-500 to-fuchsia-400', textClass: 'text-violet-300' },
  { key: 'CLOUD', label: 'CLOUD', barClass: 'from-emerald-500 to-teal-300', textClass: 'text-emerald-300' },
  { key: 'ENDPOINT', label: 'ENDPOINT', barClass: 'from-amber-500 to-yellow-300', textClass: 'text-amber-300' },
  { key: 'COMPLIANCE', label: 'COMPLIANCE', barClass: 'from-indigo-400 to-cyan-300', textClass: 'text-indigo-300' },
];

interface LiveStatusResponse {
  success?: boolean;
  status?: string;
  provider?: string;
  uptime?: number;
  envStatus?: Record<string, boolean>;
  metrics?: {
    avgResponseMs?: number;
    errorRate?: number;
    totalRequests?: number;
  };
  d1Telemetry?: D1SuiteTelemetry;
  newRelic?: {
    configured: boolean;
    status: 'LIVE' | 'MISSING_ENV' | 'UNAVAILABLE';
    applicationsCount?: number;
    healthCounts?: Record<string, number>;
    error?: string;
  };
}

const KEY_BADGE_STYLES: Record<KeyBadgeState, string> = {
  ON: 'bg-[#03120c] border-[#00ff88]/50 text-[#00ff88]',
  NO_KEY: 'bg-[#120c02] border-[#ffaa00]/45 text-[#ffaa00]',
  OFF: 'bg-[#140507] border-red-500/45 text-red-400',
};

function formatUptime(sec?: number): string {
  if (typeof sec !== 'number' || !Number.isFinite(sec) || sec < 0) return 'UNAVAILABLE';
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = sec % 60;
  if (h > 0) return `${h}h ${m}m ${s}s`;
  if (m > 0) return `${m}m ${s}s`;
  return `${s}s`;
}

export const StatsView: React.FC = () => {
  const [logFilter, setLogFilter] = useState<'ALL' | LogLevel>('ALL');
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [lastUpdated, setLastUpdated] = useState('—');
  const [probeError, setProbeError] = useState<string | null>(null);
  const [probeRttMs, setProbeRttMs] = useState<number | null>(null);
  const [statusData, setStatusData] = useState<LiveStatusResponse | null>(null);
  const [sessionLogs, setSessionLogs] = useState<ProbeLogEntry[]>([]);

  const appendLog = useCallback((level: LogLevel, source: string, event: string) => {
    const now = new Date().toTimeString().slice(0, 8);
    setSessionLogs((prev) => [{ id: `${Date.now()}-${prev.length}`, time: now, level, source, event }, ...prev].slice(0, 30));
  }, []);

  const fetchStatus = useCallback(async () => {
    setIsRefreshing(true);
    setProbeError(null);
    const t0 = typeof performance !== 'undefined' ? performance.now() : Date.now();
    try {
      const controller = new AbortController();
      const timer = window.setTimeout(() => controller.abort(), 8000);
      const res = await fetch('/api/stats', { signal: controller.signal, credentials: 'include', cache: 'no-store' });
      window.clearTimeout(timer);
      const rtt = Math.max(0, Math.round((typeof performance !== 'undefined' ? performance.now() : Date.now()) - t0));
      setProbeRttMs(rtt);

      if (!res.ok) {
        setStatusData(null);
        setProbeError('Service status is temporarily unavailable. Please try again shortly.');
        appendLog('ERR', 'STATS', `Status check failed (${rtt} ms)`);
        return;
      }
      const data = (await res.json()) as LiveStatusResponse & { ready?: boolean; tiers?: { standard?: boolean; pro?: boolean } };
      setStatusData(data);
      const hasAi = Boolean(data.ready || data.tiers?.standard || data.tiers?.pro || data.envStatus?.OPENAI_API_KEY || data.envStatus?.GEMINI_API_KEY);
      appendLog(
        hasAi ? 'OK' : 'WARN',
        'STATS',
        `Status check OK (${rtt} ms) · requests=${data.metrics?.totalRequests ?? 0}`
      );
    } catch {
      const rtt = Math.max(0, Math.round((typeof performance !== 'undefined' ? performance.now() : Date.now()) - t0));
      setProbeRttMs(rtt);
      setStatusData(null);
      setProbeError('Service status is temporarily unavailable. Please try again shortly.');
      appendLog('ERR', 'STATS', `Status check unreachable (${rtt} ms)`);
    } finally {
      setLastUpdated(new Date().toTimeString().slice(0, 8));
      setIsRefreshing(false);
    }
  }, [appendLog]);

  useEffect(() => {
    fetchStatus();
  }, [fetchStatus]);

  const reachable = Boolean(statusData);
  const extendedStatus = statusData as (LiveStatusResponse & { ready?: boolean; tiers?: { standard?: boolean; pro?: boolean } }) | null;
  const openaiState: KeyBadgeState = !reachable
    ? 'OFF'
    : (extendedStatus?.tiers?.standard ?? extendedStatus?.ready)
      ? 'ON'
      : 'NO_KEY';
  const geminiState: KeyBadgeState = !reachable
    ? 'OFF'
    : (extendedStatus?.tiers?.pro ?? extendedStatus?.ready)
      ? 'ON'
      : 'NO_KEY';
  const hasAnyAi = openaiState === 'ON' || geminiState === 'ON';

  const totalRequests = reachable ? Number(statusData?.metrics?.totalRequests ?? 0) : null;
  const errorRate = reachable ? Number(statusData?.metrics?.errorRate ?? 0) : null;
  const avgMs = reachable ? Number(statusData?.metrics?.avgResponseMs ?? 0) : null;

  const filteredLogs = logFilter === 'ALL' ? sessionLogs : sessionLogs.filter((l) => l.level === logFilter);

  const d1 = statusData?.d1Telemetry;
  const tkTotal = d1?.toolsKit?.total ?? 0;
  const tkCatMax = Math.max(
    1,
    ...TOOLSKIT_CATEGORY_META.map((c) => d1?.toolsKit?.byCategory?.[c.key] ?? 0)
  );

  return (
    <div className="space-y-5">
      {/* Live Probe Control Strip */}
      <div className="relative rounded-xl bg-black/15 backdrop-blur-[2px] border border-white/10 px-4 py-3 flex flex-wrap items-center justify-between gap-3 shadow-[0_14px_42px_rgba(0,0,0,0.45)]">
        <span className="absolute top-0 left-0 w-2 h-2 border-t border-l border-[#00f0ff]/75" />
        <div className="flex items-center gap-2.5 flex-wrap">
          <span
            className={`inline-flex items-center gap-1.5 text-[9px] px-2.5 py-1 rounded-full border font-bold uppercase tracking-[0.18em] ${
              !reachable
                ? 'bg-[#140507] border-red-500/45 text-red-400'
                : hasAnyAi
                  ? 'bg-[#03120c] border-[#00ff88]/45 text-[#00ff88]'
                  : 'bg-[#120c02] border-[#ffaa00]/45 text-[#ffaa00]'
            }`}
          >
            <span
              className={`w-1.5 h-1.5 rounded-full ${
                !reachable ? 'bg-red-400' : hasAnyAi ? 'bg-[#00ff88] hc-motion animate-pulse' : 'bg-[#ffaa00]'
              }`}
            />
            {!reachable ? 'OFFLINE' : hasAnyAi ? 'ONLINE · MICKEY AI' : 'STANDBY'}
          </span>
          <span className="text-[9.5px] text-zinc-400 uppercase tracking-wider tabular-nums">
            SYNC: <span className="text-zinc-200">{lastUpdated}</span>
          </span>
          {reachable && (
            <span className="text-[9.5px] text-zinc-400 uppercase tracking-wider tabular-nums">
              UPTIME: <span className="text-zinc-200">{formatUptime(statusData?.uptime)}</span>
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={fetchStatus}
          disabled={isRefreshing}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-black/25 border border-white/15 text-[9.5px] font-bold text-zinc-300 hover:text-[#00ff88] hover:border-[#00ff88]/45 uppercase tracking-wider transition-all disabled:opacity-60"
          aria-label="Refresh telemetry"
        >
          <RefreshCw size={12} className={isRefreshing ? 'animate-spin text-[#00ff88]' : ''} />
          <span>{isRefreshing ? 'Probing...' : 'Refresh'}</span>
        </button>
      </div>

      {probeError && (
        <div className="rounded-xl bg-black/25 backdrop-blur-[2px] border border-red-500/45 p-4 flex flex-wrap items-center justify-between gap-3 text-[11px]">
          <div className="flex items-center gap-2 text-red-300">
            <AlertTriangle size={14} className="shrink-0" />
            <span>{probeError}</span>
          </div>
          <button
            type="button"
            onClick={fetchStatus}
            disabled={isRefreshing}
            className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-black/25 border border-red-500/45 text-red-300 hover:border-red-400 text-[9.5px] font-bold uppercase tracking-wider"
          >
            <RefreshCw size={11} />
            Retry
          </button>
        </div>
      )}

      {/* Top 4 Real KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          {
            label: 'API Requests (24H)',
            value: totalRequests !== null ? totalRequests.toLocaleString() : 'UNAVAILABLE',
            meta: 'In-worker live counter',
            tone: 'text-[#00f0ff]',
            border: 'border-[#00f0ff]/30',
            corner: 'border-[#00f0ff]/80',
            icon: Activity,
          },
          {
            label: 'Runtime Status',
            value: !reachable ? 'OFFLINE' : hasAnyAi ? 'ONLINE' : 'NO_KEY',
            meta: reachable ? 'GET /api/stats responded' : 'Endpoint unreachable',
            tone: !reachable ? 'text-red-400' : hasAnyAi ? 'text-[#00ff88]' : 'text-[#ffaa00]',
            border: !reachable ? 'border-red-500/35' : hasAnyAi ? 'border-[#00ff88]/30' : 'border-[#ffaa00]/35',
            corner: !reachable ? 'border-red-400/80' : hasAnyAi ? 'border-[#00ff88]/80' : 'border-[#ffaa00]/80',
            icon: ShieldCheck,
          },
          {
            label: 'Error Rate (24H)',
            value: errorRate !== null ? `${errorRate.toFixed(2)}%` : 'UNAVAILABLE',
            meta: totalRequests === 0 ? '0 requests logged yet' : 'HTTP >= 400 ratio',
            tone: 'text-[#ffaa00]',
            border: 'border-[#ffaa00]/30',
            corner: 'border-[#ffaa00]/80',
            icon: AlertTriangle,
          },
          {
            label: 'Measured Probe RTT',
            value: probeRttMs !== null ? `${probeRttMs} ms` : '—',
            meta: avgMs && avgMs > 0 ? `Avg API: ${avgMs} ms` : 'Direct browser round-trip',
            tone: 'text-violet-300',
            border: 'border-violet-400/30',
            corner: 'border-violet-400/80',
            icon: Zap,
          },
        ].map((kpi) => {
          const KpiIcon = kpi.icon;
          return (
            <div
              key={kpi.label}
              className={`relative rounded-xl bg-black/15 backdrop-blur-[2px] border ${kpi.border} p-4 space-y-2.5 shadow-[0_14px_42px_rgba(0,0,0,0.45)]`}
            >
              <span className={`absolute top-0 left-0 w-2.5 h-2.5 border-t border-l ${kpi.corner}`} />
              <span className={`absolute bottom-0 right-0 w-2.5 h-2.5 border-b border-r ${kpi.corner}`} />
              <div className="flex items-center justify-between gap-2">
                <span className={`text-[9px] uppercase tracking-[0.18em] font-bold ${kpi.tone}`}>{kpi.label}</span>
                <KpiIcon size={14} className={kpi.tone} />
              </div>
              <div className={`text-2xl font-bold tabular-nums tracking-tight ${kpi.tone}`}>{kpi.value}</div>
              <div className="text-[9.5px] text-zinc-300/80 tracking-wide">{kpi.meta}</div>
            </div>
          );
        })}
      </div>

      {/* Live Cloudflare D1 Suite Telemetry (Tools Kit, AI Tools, AI Lab, Chat & Voice) */}
      <div className="relative rounded-xl bg-black/15 backdrop-blur-[2px] border border-cyan-400/25 p-5 space-y-4 shadow-[0_14px_42px_rgba(0,0,0,0.45)]">
        <span className="absolute top-0 left-0 w-2.5 h-2.5 border-t border-l border-[#00f0ff]/80" />
        <span className="absolute bottom-0 right-0 w-2.5 h-2.5 border-b border-r border-[#00ff88]/70" />

        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-white/10">
          <div>
            <div className="flex items-center gap-2">
              <Layers size={14} className="text-[#00f0ff]" />
              <h3 className="text-xs font-bold uppercase tracking-[0.18em] text-cyan-300">
                Live Suite Telemetry
              </h3>
            </div>
            <p className="text-[10px] text-zinc-300/80 mt-0.5">
              Real-time Cloudflare D1 usage counts across Tools Kit (50 modules), AI Tools, AI Lab &amp; Chat/Voice
            </p>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            <span className="inline-flex items-center gap-1.5 text-[8.5px] px-2.5 py-0.5 rounded-full border border-emerald-400/45 bg-[#03120c] text-[#00ff88] font-bold uppercase tracking-[0.16em]">
              <span className="w-1.5 h-1.5 rounded-full bg-[#00ff88] hc-motion animate-pulse" />
              {d1?.scope === 'account' ? 'ACCOUNT D1' : 'LIVE D1'}
            </span>
            <span className="text-[9px] px-2.5 py-0.5 rounded-full border border-white/15 bg-black/30 text-zinc-300 font-bold uppercase tracking-[0.14em] tabular-nums">
              TOTAL LOGGED: {(d1?.totalLogged ?? 0).toLocaleString()}
            </span>
          </div>
        </div>

        {/* Suite KPI Breakdown */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="rounded-lg bg-black/25 border border-cyan-400/30 p-3.5 space-y-1.5">
            <div className="flex items-center justify-between text-[9px] uppercase tracking-[0.16em] font-bold text-cyan-300">
              <span>Tools Kit</span>
              <Layers size={13} />
            </div>
            <div className="text-xl font-bold text-[#e2f1ff] tabular-nums">
              {tkTotal.toLocaleString()}
            </div>
            <div className="text-[9.5px] text-zinc-400 tabular-nums">
              {d1?.toolsKit?.uniqueModules ?? 0} / {d1?.toolsKit?.totalCatalogModules ?? 50} modules active
            </div>
            {d1?.toolsKit?.topTool ? (
              <div className="pt-1 text-[9px] text-cyan-300/90 truncate">
                Top: <span className="font-bold uppercase">{d1.toolsKit.topTool.id}</span> ({d1.toolsKit.topTool.count})
              </div>
            ) : (
              <div className="pt-1 text-[9px] text-zinc-500">Run any module to track</div>
            )}
          </div>

          <div className="rounded-lg bg-black/25 border border-violet-400/30 p-3.5 space-y-1.5">
            <div className="flex items-center justify-between text-[9px] uppercase tracking-[0.16em] font-bold text-violet-300">
              <span>AI Tools</span>
              <Wrench size={13} />
            </div>
            <div className="text-xl font-bold text-[#e2f1ff] tabular-nums">
              {(d1?.aiTools?.total ?? 0).toLocaleString()}
            </div>
            <div className="text-[9.5px] text-zinc-400">15 live diagnostic tools</div>
            <div className="pt-1 text-[9px] text-violet-300/80">Network · OSINT · Utility</div>
          </div>

          <div className="rounded-lg bg-black/25 border border-amber-400/30 p-3.5 space-y-1.5">
            <div className="flex items-center justify-between text-[9px] uppercase tracking-[0.16em] font-bold text-amber-300">
              <span>AI Lab</span>
              <FlaskConical size={13} />
            </div>
            <div className="text-xl font-bold text-[#e2f1ff] tabular-nums">
              {(d1?.aiLab?.total ?? 0).toLocaleString()}
            </div>
            <div className="text-[9.5px] text-zinc-400">8 interactive experiments</div>
            <div className="pt-1 text-[9px] text-amber-300/80">Creative · Arena · Mind</div>
          </div>

          <div className="rounded-lg bg-black/25 border border-emerald-400/30 p-3.5 space-y-1.5">
            <div className="flex items-center justify-between text-[9px] uppercase tracking-[0.16em] font-bold text-emerald-300">
              <span>Chat &amp; Voice</span>
              <MessageSquare size={13} />
            </div>
            <div className="text-xl font-bold text-[#e2f1ff] tabular-nums">
              {((d1?.chat?.total ?? 0) + (d1?.voice?.total ?? 0)).toLocaleString()}
            </div>
            <div className="text-[9.5px] text-zinc-400 tabular-nums">
              {(d1?.chat?.total ?? 0).toLocaleString()} chats · {(d1?.voice?.total ?? 0).toLocaleString()} voice
            </div>
            <div className="pt-1 text-[9px] text-emerald-300/80 tabular-nums">
              {(d1?.securityEvents ?? 0).toLocaleString()} security logs
            </div>
          </div>
        </div>

        {/* Tools Kit 6-Category Distribution Bars */}
        <div className="rounded-lg bg-black/25 border border-white/10 p-3.5 space-y-2.5">
          <div className="flex items-center justify-between gap-2 text-[9.5px] uppercase tracking-[0.16em]">
            <span className="font-bold text-cyan-300">Tools Kit Category Breakdown (6 Domains)</span>
            <span className="text-zinc-400 tabular-nums">
              {tkTotal > 0 ? `${tkTotal.toLocaleString()} total scans` : 'Awaiting live scans'}
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-5 gap-y-2.5">
            {TOOLSKIT_CATEGORY_META.map((cat) => {
              const count = d1?.toolsKit?.byCategory?.[cat.key] ?? 0;
              const pct = tkTotal > 0 ? Math.round((count / tkTotal) * 100) : 0;
              const widthPct = count > 0 ? Math.max(8, Math.round((count / tkCatMax) * 100)) : 0;
              return (
                <div key={cat.key} className="space-y-1">
                  <div className="flex items-center justify-between text-[9.5px] tabular-nums">
                    <span className={`font-bold tracking-[0.14em] ${cat.textClass}`}>{cat.label}</span>
                    <span className="text-zinc-300">
                      {count.toLocaleString()}{' '}
                      <span className="text-zinc-500">({pct}%)</span>
                    </span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-white/[0.06] overflow-hidden border border-white/5">
                    <div
                      className={`h-full rounded-full bg-gradient-to-r ${cat.barClass} transition-all duration-500`}
                      style={{ width: `${widthPct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Mickey AI Engine Tier Status */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {[
          {
            name: 'Mickey Standard',
            subtitle: 'Balanced Conversational Engine',
            state: openaiState,
            accentText: 'text-[#00ff88]',
            corner: 'border-[#00ff88]/75',
          },
          {
            name: 'Mickey Pro',
            subtitle: 'High-Speed Reasoning Engine',
            state: geminiState,
            accentText: 'text-[#00f0ff]',
            corner: 'border-[#00f0ff]/75',
          },
        ].map((p) => (
          <div
            key={p.name}
            className="relative rounded-xl bg-black/15 backdrop-blur-[2px] border border-white/10 p-5 space-y-3 shadow-[0_14px_42px_rgba(0,0,0,0.45)]"
          >
            <span className={`absolute top-0 left-0 w-2.5 h-2.5 border-t border-l ${p.corner}`} />
            <span className="absolute bottom-0 right-0 w-2.5 h-2.5 border-b border-r border-white/25" />
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <Cpu size={15} className={p.accentText} />
                  <h3 className={`text-sm font-bold uppercase tracking-[0.16em] ${p.accentText}`}>{p.name}</h3>
                </div>
                <p className="text-[10px] text-zinc-300/80 mt-1">{p.subtitle}</p>
              </div>
              <span className={`text-[8.5px] px-2.5 py-0.5 rounded-full border font-bold tracking-[0.18em] uppercase ${KEY_BADGE_STYLES[p.state]}`}>
                {p.state === 'ON' ? 'ONLINE' : p.state === 'NO_KEY' ? 'STANDBY' : 'OFFLINE'}
              </span>
            </div>
            <p className="text-[10px] text-zinc-300 leading-relaxed">
              {p.state === 'ON'
                ? 'Active and ready to respond.'
                : 'This tier is temporarily unavailable. Please try again shortly.'}
            </p>
          </div>
        ))}
      </div>

      {/* Platform Health Summary */}
      <div className="relative rounded-xl bg-black/15 backdrop-blur-[2px] border border-white/10 p-5 space-y-3 shadow-[0_14px_42px_rgba(0,0,0,0.45)]">
        <span className="absolute top-0 left-0 w-2.5 h-2.5 border-t border-l border-[#00f0ff]/75" />
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-xs font-bold uppercase tracking-[0.18em] text-cyan-300">
              Platform Monitoring
            </h3>
            <p className="text-[10px] text-zinc-300/80 mt-0.5">Live service health summary</p>
          </div>
          <span
            className={`text-[8.5px] px-2.5 py-0.5 rounded-full border font-bold tracking-[0.18em] uppercase ${
              statusData?.newRelic?.status === 'LIVE'
                ? 'bg-[#03120c] border-[#00ff88]/45 text-[#00ff88]'
                : 'bg-[#120c02] border-[#ffaa00]/45 text-[#ffaa00]'
            }`}
          >
            {statusData?.newRelic?.status === 'LIVE' ? 'ONLINE' : 'STANDBY'}
          </span>
        </div>
        {statusData?.newRelic?.status === 'LIVE' ? (
          <div className="flex flex-wrap items-center gap-4 text-[11px] text-[#cbd5e1]">
            <span>
              Monitored Services:{' '}
              <strong className="text-[#00ff88] tabular-nums">
                {statusData.newRelic.applicationsCount ?? 0}
              </strong>
            </span>
            {statusData.newRelic.healthCounts &&
              Object.entries(statusData.newRelic.healthCounts).map(([hs, count]) => (
                <span key={hs} className="uppercase text-[10px] text-[#94a3b8]">
                  {hs}: <strong className="text-[#e2e8f0] tabular-nums">{count}</strong>
                </span>
              ))}
          </div>
        ) : (
          <p className="text-[10.5px] text-[#94a3b8]">
            Extended monitoring is currently on standby. Core platform checks remain active.
          </p>
        )}
      </div>

      {/* Real Session Probe Log */}
      <div className="relative rounded-xl bg-black/15 backdrop-blur-[2px] border border-white/10 p-5 space-y-3.5 shadow-[0_14px_42px_rgba(0,0,0,0.45)]">
        <span className="absolute top-0 left-0 w-2.5 h-2.5 border-t border-l border-[#00ff88]/70" />
        <span className="absolute bottom-0 right-0 w-2.5 h-2.5 border-b border-r border-[#00f0ff]/60" />

        <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-white/10">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.18em] text-emerald-300">
            <Terminal size={14} className="text-[#00ff88]" />
            Session Telemetry Log ({sessionLogs.length})
          </div>
          <div className="flex items-center gap-1.5">
            {(['ALL', 'OK', 'WARN', 'ERR'] as const).map((lvl) => (
              <button
                key={lvl}
                type="button"
                onClick={() => setLogFilter(lvl)}
                className={`px-2 py-0.5 rounded text-[8.5px] font-bold uppercase tracking-widest border transition-all ${
                  logFilter === lvl
                    ? lvl === 'ERR'
                      ? 'bg-[#140507] border-red-500/55 text-red-400'
                      : lvl === 'WARN'
                        ? 'bg-[#120c02] border-[#ffaa00]/55 text-[#ffaa00]'
                        : lvl === 'OK'
                          ? 'bg-[#03120c] border-[#00ff88]/55 text-[#00ff88]'
                          : 'bg-[#031018] border-[#00f0ff]/55 text-[#00f0ff]'
                    : 'bg-black/25 border-white/15 text-zinc-300 hover:text-white'
                }`}
              >
                {lvl}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-1.5 max-h-60 overflow-y-auto custom-scrollbar pr-1">
          {filteredLogs.length === 0 ? (
            <p className="text-xs text-zinc-400 py-3">No matching session events recorded yet.</p>
          ) : (
            filteredLogs.map((log) => (
              <div
                key={log.id}
                className="flex items-center gap-2.5 px-3 py-2 rounded-lg bg-black/25 border border-white/10 text-[10.5px]"
              >
                <span
                  className={`w-2 h-2 rounded-full shrink-0 ${
                    log.level === 'OK'
                      ? 'bg-[#00ff88] shadow-[0_0_6px_#00ff88]'
                      : log.level === 'WARN'
                        ? 'bg-[#ffaa00] shadow-[0_0_6px_#ffaa00]'
                        : 'bg-red-500 shadow-[0_0_6px_#ef4444]'
                  }`}
                />
                <span className="text-[#475569] tabular-nums shrink-0">{log.time}</span>
                <span
                  className={`text-[8.5px] px-1.5 py-0.5 rounded border font-bold tracking-wider shrink-0 ${
                    log.level === 'OK'
                      ? 'bg-[#03120c] border-[#00ff88]/35 text-[#00ff88]'
                      : log.level === 'WARN'
                        ? 'bg-[#120c02] border-[#ffaa00]/35 text-[#ffaa00]'
                        : 'bg-[#140507] border-red-500/35 text-red-400'
                  }`}
                >
                  {log.level}
                </span>
                <span className="hidden sm:inline text-[9px] text-[#00f0ff]/85 font-bold tracking-wider shrink-0 w-16">
                  [{log.source}]
                </span>
                <span className="text-[#cbd5e1] truncate">{log.event}</span>
              </div>
            ))
          )}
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
    slideFrom?: 'right' | 'left';
  }
> = {
  bug: {
    title: 'REPORT_BUG',
    subtitle: 'ROUTED TO SUPPORT@MYMICKEY.AI // DIAGNOSTIC FORM',
    routePath: '/bug',
    accentColor: 'red',
    icon: Bug,
  },
  support: {
    title: 'LIVE_SUPPORT',
    subtitle: 'SUPPORT TICKET CONSOLE // SUPPORT@MYMICKEY.AI',
    routePath: '/live-support',
    accentColor: 'green',
    icon: Headphones,
  },
  tools: {
    title: 'AI_TOOLS',
    subtitle: '15 SECURITY, NETWORK, OSINT, FINANCE & UTILITY DIAGNOSTICS',
    routePath: '/tools',
    accentColor: 'purple',
    icon: Wrench,
  },
  toolskit: {
    title: 'TOOLS_KIT',
    subtitle: '50-MODULE CYBER DEFENSE, SOC, APPSEC, CLOUD & COMPLIANCE SUITE',
    routePath: '/toolskit',
    accentColor: 'cyan',
    icon: Layers,
    slideFrom: 'left',
  },
  lab: {
    title: 'AI_LAB',
    subtitle: '8 INTERACTIVE AI EXPERIMENTS // CREATIVE, ARENA, ORACLE, MIND & SCIENCE',
    routePath: '/lab',
    accentColor: 'amber',
    icon: FlaskConical,
  },
  stats: {
    title: 'SYSTEM_STATS',
    subtitle: 'DIGITAL ANALYTICS & API HEALTH // TELEMETRY',
    routePath: '/stats',
    accentColor: 'cyan',
    icon: BarChart3,
  },
};
