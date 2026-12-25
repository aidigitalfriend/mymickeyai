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
} from 'lucide-react';

export type HelpViewId = 'bug' | 'support' | 'tools' | 'lab' | 'stats';

export interface HelpOverlayShellProps {
  viewId: HelpViewId;
  title: string;
  subtitle: string;
  routePath: string;
  accentColor: 'red' | 'green' | 'purple' | 'amber' | 'cyan';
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
  ticketRef: string;
  onSubmit: (payload: BugReportPayload) => void;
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
  ticketRef,
  onSubmit,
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
        <div className="relative rounded-2xl bg-[#04080f]/95 backdrop-blur-md border border-[#00ff88]/40 p-6 sm:p-8 text-center space-y-5 shadow-[0_24px_60px_rgba(0,0,0,0.85)]">
          <span className="absolute top-0 left-0 w-3 h-3 border-t border-l border-[#00ff88]/85" />
          <span className="absolute top-0 right-0 w-3 h-3 border-t border-r border-[#00f0ff]/60" />
          <span className="absolute bottom-0 left-0 w-3 h-3 border-b border-l border-[#00f0ff]/60" />
          <span className="absolute bottom-0 right-0 w-3 h-3 border-b border-r border-[#00ff88]/85" />

          <div className="w-16 h-16 mx-auto rounded-full bg-[#03120c] border border-[#00ff88]/55 flex items-center justify-center shadow-[0_0_28px_rgba(0,255,136,0.22)]">
            <Check size={30} className="text-[#00ff88]" />
          </div>

          <div className="space-y-1.5">
            <p className="text-[9px] text-[#00ff88] font-bold uppercase tracking-[0.26em]">
              DISPATCH CONFIRMED // DEV_PREVIEW
            </p>
            <h2 className="text-base sm:text-lg font-bold uppercase tracking-[0.2em] text-[#e2e8f0]">
              Bug Report Logged
            </h2>
            <p className="text-xs text-[#94a3b8] leading-relaxed max-w-md mx-auto">
              Queued for triage at <span className="text-[#00f0ff]">support@mymickey.ai</span>.
              Auto-captured browser diagnostics and attachments are bundled with this ticket.
            </p>
          </div>

          <div className="inline-flex items-center gap-2.5 px-4 py-2 rounded-lg bg-[#020408] border border-[#00ff88]/35 text-xs">
            <span className="text-[#64748b] uppercase tracking-widest text-[10px]">Ticket ID:</span>
            <span className="text-[#00ff88] font-bold tracking-[0.2em] tabular-nums">{ticketRef}</span>
            <button
              type="button"
              onClick={() => handleCopyText(ticketRef, setCopiedRef)}
              className="ml-1 p-1 rounded hover:bg-[#03120c] text-[#64748b] hover:text-[#00ff88] transition-colors"
              aria-label="Copy bug ticket ID"
              title="Copy ticket ID"
            >
              {copiedRef ? <Check size={13} className="text-[#00ff88]" /> : <Copy size={13} />}
            </button>
          </div>

          {submittedSummary && (
            <div className="text-left rounded-xl bg-[#020408]/90 border border-slate-800/90 p-4 space-y-2.5 text-[10.5px]">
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
        <div className="lg:col-span-2 relative rounded-xl bg-[#04080f]/95 border border-slate-800/90 p-5 sm:p-6 space-y-5 shadow-[0_20px_50px_rgba(0,0,0,0.75)]">
          <span className="absolute top-0 left-0 w-2.5 h-2.5 border-t border-l border-red-400/80" />
          <span className="absolute top-0 right-0 w-2.5 h-2.5 border-t border-r border-slate-700/80" />
          <span className="absolute bottom-0 left-0 w-2.5 h-2.5 border-b border-l border-slate-700/80" />
          <span className="absolute bottom-0 right-0 w-2.5 h-2.5 border-b border-r border-[#00f0ff]/75" />

          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-800/80">
            <div>
              <h2 className="text-xs sm:text-sm font-bold uppercase tracking-[0.18em] text-[#e2e8f0]">
                Incident Report Form
              </h2>
              <p className="text-[10px] text-[#64748b] mt-1">
                Destination: <span className="text-[#00f0ff]">support@mymickey.ai</span> · Preview simulation active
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
                  className="w-full appearance-none bg-[#020408] border border-slate-800/90 rounded-lg pl-3 pr-8 py-2.5 text-[11px] text-[#e2e8f0] focus:border-[#00f0ff]/55 focus:ring-1 focus:ring-[#00f0ff]/20 focus:outline-none transition-all cursor-pointer"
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
                  className="w-full appearance-none bg-[#020408] border border-slate-800/90 rounded-lg pl-3 pr-8 py-2.5 text-[11px] text-[#e2e8f0] focus:border-[#00f0ff]/55 focus:ring-1 focus:ring-[#00f0ff]/20 focus:outline-none transition-all cursor-pointer"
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
                  className="w-full appearance-none bg-[#020408] border border-slate-800/90 rounded-lg pl-3 pr-8 py-2.5 text-[11px] text-[#e2e8f0] focus:border-[#00f0ff]/55 focus:ring-1 focus:ring-[#00f0ff]/20 focus:outline-none transition-all cursor-pointer"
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
              className={`w-full bg-[#020408] border rounded-lg px-3.5 py-2.5 text-xs text-[#e2e8f0] placeholder-[#475569] focus:outline-none focus:ring-1 transition-all ${
                fieldErrors.title
                  ? 'border-red-500/70 focus:border-red-400 focus:ring-red-500/20'
                  : 'border-slate-800/90 focus:border-[#00f0ff]/55 focus:ring-[#00f0ff]/20'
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
              className={`w-full h-28 bg-[#020408] border rounded-lg px-3.5 py-2.5 text-xs text-[#e2e8f0] placeholder-[#475569] focus:outline-none focus:ring-1 transition-all resize-none ${
                fieldErrors.description
                  ? 'border-red-500/70 focus:border-red-400 focus:ring-red-500/20'
                  : 'border-slate-800/90 focus:border-red-500/55 focus:ring-red-500/20'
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
                className="w-full h-24 bg-[#020408] border border-slate-800/90 rounded-lg px-3 py-2 text-[11px] text-[#e2e8f0] placeholder-[#475569] focus:border-[#00f0ff]/50 focus:outline-none transition-all resize-none"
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
                className="w-full h-24 bg-[#020408] border border-slate-800/90 rounded-lg px-3 py-2 text-[11px] text-[#e2e8f0] placeholder-[#475569] focus:border-[#00f0ff]/50 focus:outline-none transition-all resize-none"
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
                    ? 'border-[#00f0ff]/80 bg-[#031018] text-[#00f0ff] shadow-[0_0_20px_rgba(0,240,255,0.14)]'
                    : 'border-slate-700/85 bg-[#020408] text-[#64748b] hover:text-[#e2e8f0] hover:border-[#00f0ff]/45 hover:bg-[#031018]/70'
                }`}
              >
                <div className="p-2 rounded-lg bg-[#04080f] border border-slate-800/90">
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
                    className="relative group rounded-lg bg-[#020408] border border-slate-800/90 overflow-hidden"
                  >
                    <img
                      src={item.url}
                      alt={`Screenshot ${index + 1}`}
                      className="w-full h-20 object-cover"
                    />
                    <div className="px-1.5 py-1 flex items-center justify-between gap-1 text-[8.5px] text-[#64748b] bg-[#03060b]/95 border-t border-slate-800/75">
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
          <div className="pt-2 border-t border-slate-800/75 flex flex-col sm:flex-row sm:items-end justify-between gap-3.5">
            <div className="flex-1 space-y-1.5">
              <label htmlFor="bug-email" className="block text-[9px] text-[#94a3b8] font-bold uppercase tracking-[0.2em]">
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
                className={`w-full bg-[#020408] border rounded-lg px-3 py-2 text-xs text-[#e2e8f0] placeholder-[#475569] focus:outline-none transition-all ${
                  fieldErrors.email ? 'border-red-500/70' : 'border-slate-800/90 focus:border-[#00f0ff]/55'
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
            <p className="text-[11px] text-red-400 tracking-wide flex items-center gap-1.5">
              <AlertTriangle size={13} /> {submitError}
            </p>
          )}
        </div>

        {/* Metadata Sidebar */}
        <aside className="space-y-4">
          <div className="relative rounded-xl bg-[#04080f]/95 border border-slate-800/90 p-4 space-y-3">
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
              Client-side preview mode active. Generates a mock <span className="text-[#00ff88]">BUG-XXXX</span> tracking ID ready for backend mail integration.
            </p>
          </div>

          <div className="relative rounded-xl bg-[#04080f]/95 border border-slate-800/90 p-4 space-y-2.5">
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
      <div className="relative rounded-xl bg-[#03060a]/95 border border-slate-800/90 p-4 shadow-[inset_0_1px_0_rgba(0,240,255,0.06)]">
        <span className="absolute top-0 left-0 w-2.5 h-2.5 border-t border-l border-[#00f0ff]/75" />
        <span className="absolute bottom-0 right-0 w-2.5 h-2.5 border-b border-r border-[#00ff88]/65" />
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div className="flex items-center gap-2 text-[9.5px] font-bold uppercase tracking-[0.2em] text-[#00f0ff]">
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
            className="inline-flex items-center gap-1 text-[9px] px-2 py-1 rounded bg-[#020408] border border-slate-800/90 text-[#64748b] hover:text-[#00f0ff] hover:border-[#00f0ff]/45 uppercase tracking-wider transition-all"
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
                className="rounded-lg bg-[#020408] border border-slate-800/80 px-3 py-2 min-w-0"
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
  const [recentTickets, setRecentTickets] = useState<SupportTicketRecord[]>([
    { id: 'SUP-4812', subject: 'Voice mic latency tuning', status: 'RESOLVED', priority: 'Normal', time: '2h ago' },
    { id: 'SUP-4790', subject: 'Custom prompt presets sync', status: 'OPEN', priority: 'High', time: '1d ago' },
  ]);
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

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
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
    window.setTimeout(() => {
      const code = `SUP-${Math.floor(1000 + Math.random() * 9000)}`;
      setTicketId(code);
      setSubmittedDetails({
        fullName: fullName.trim(),
        email: email.trim(),
        requestType,
        priority,
        subject: subject.trim(),
        attachmentName: attachmentFile?.name || '',
      });
      setRecentTickets((prev) => [
        { id: code, subject: subject.trim(), status: 'OPEN', priority, time: 'Just now' },
        ...prev.slice(0, 4),
      ]);
      setIsSending(false);
    }, 650);
  };

  const handleReset = () => {
    setTicketId(null);
    setSubmittedDetails(null);
    setSubject('');
    setMessage('');
    setAttachmentFile(null);
    setFieldErrors({});
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
      <div className="lg:col-span-2 relative rounded-xl bg-[#04080f]/95 border border-slate-800/90 p-5 sm:p-6 shadow-[0_20px_50px_rgba(0,0,0,0.75)]">
        <span className="absolute top-0 left-0 w-2.5 h-2.5 border-t border-l border-[#00ff88]/80" />
        <span className="absolute top-0 right-0 w-2.5 h-2.5 border-t border-r border-slate-700/80" />
        <span className="absolute bottom-0 left-0 w-2.5 h-2.5 border-b border-l border-slate-700/80" />
        <span className="absolute bottom-0 right-0 w-2.5 h-2.5 border-b border-r border-[#00f0ff]/75" />

        {ticketId ? (
          <div className="py-8 text-center space-y-5">
            <div className="w-16 h-16 mx-auto rounded-full bg-[#03120c] border border-[#00ff88]/55 flex items-center justify-center shadow-[0_0_28px_rgba(0,255,136,0.22)]">
              <Check size={30} className="text-[#00ff88]" />
            </div>

            <div className="space-y-1.5">
              <p className="text-[9px] text-[#00ff88] font-bold uppercase tracking-[0.26em]">
                ROUTING TO SUPPORT@MYMICKEY.AI
              </p>
              <h2 className="text-base font-bold uppercase tracking-[0.2em] text-[#e2e8f0]">
                Support Request Received
              </h2>
              <p className="text-xs text-[#94a3b8] max-w-md mx-auto leading-relaxed">
                Your ticket has been queued in preview mode and prepared for routing to{' '}
                <span className="text-[#00f0ff]">support@mymickey.ai</span>. No external email server is required yet.
              </p>
            </div>

            <div className="inline-flex items-center gap-2.5 px-4 py-2 rounded-lg bg-[#020408] border border-[#00ff88]/40 text-xs">
              <span className="text-[#64748b] uppercase tracking-widest text-[10px]">Ticket ID:</span>
              <span className="text-[#00ff88] font-bold tracking-[0.2em] tabular-nums">{ticketId}</span>
              <button
                type="button"
                onClick={() => handleCopyTicket(ticketId)}
                className="ml-1 p-1 rounded hover:bg-[#03120c] text-[#64748b] hover:text-[#00ff88] transition-colors"
                aria-label="Copy support ticket ID"
                title="Copy ticket ID"
              >
                {copiedTicket ? <Check size={13} className="text-[#00ff88]" /> : <Copy size={13} />}
              </button>
            </div>

            {submittedDetails && (
              <div className="text-left max-w-lg mx-auto rounded-xl bg-[#020408]/90 border border-slate-800/90 p-4 space-y-2.5 text-[10px]">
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
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-800/80">
              <div>
                <h2 className="text-xs sm:text-sm font-bold uppercase tracking-[0.18em] text-[#e2e8f0]">
                  Submit Support Request
                </h2>
                <p className="text-[10px] text-[#64748b] mt-1">
                  Routed to <span className="text-[#00f0ff]">support@mymickey.ai</span> · Live chat ready architecture
                </p>
              </div>
              <span className="inline-flex items-center gap-1.5 text-[8.5px] px-2.5 py-0.5 rounded-full bg-[#03120c] border border-[#00ff88]/40 text-[#00ff88] uppercase tracking-[0.18em] font-bold">
                <span className="w-1.5 h-1.5 rounded-full bg-[#00ff88] hc-motion animate-pulse" />
                Queue Ready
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
                  className={`w-full bg-[#020408] border rounded-lg px-3 py-2.5 text-xs text-[#e2e8f0] placeholder-[#475569] focus:outline-none focus:ring-1 transition-all ${
                    fieldErrors.fullName
                      ? 'border-red-500/70 focus:ring-red-500/20'
                      : 'border-slate-800/90 focus:border-[#00ff88]/55 focus:ring-[#00ff88]/15'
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
                  className={`w-full bg-[#020408] border rounded-lg px-3 py-2.5 text-xs text-[#e2e8f0] placeholder-[#475569] focus:outline-none focus:ring-1 transition-all ${
                    fieldErrors.email
                      ? 'border-red-500/70 focus:ring-red-500/20'
                      : 'border-slate-800/90 focus:border-[#00ff88]/55 focus:ring-[#00ff88]/15'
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
                    className="w-full appearance-none bg-[#020408] border border-slate-800/90 rounded-lg pl-3 pr-8 py-2.5 text-xs text-[#e2e8f0] focus:border-[#00ff88]/55 focus:outline-none cursor-pointer"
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
                          : 'bg-[#020408] border-slate-800/90 text-[#64748b] hover:text-[#e2e8f0]'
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
                className={`w-full bg-[#020408] border rounded-lg px-3.5 py-2.5 text-xs text-[#e2e8f0] placeholder-[#475569] focus:outline-none focus:ring-1 transition-all ${
                  fieldErrors.subject
                    ? 'border-red-500/70 focus:ring-red-500/20'
                    : 'border-slate-800/90 focus:border-[#00ff88]/55 focus:ring-[#00ff88]/15'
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
                className={`w-full h-32 bg-[#020408] border rounded-lg px-3.5 py-2.5 text-xs text-[#e2e8f0] placeholder-[#475569] focus:outline-none focus:ring-1 resize-none transition-all ${
                  fieldErrors.message
                    ? 'border-red-500/70 focus:ring-red-500/20'
                    : 'border-slate-800/90 focus:border-[#00ff88]/55 focus:ring-[#00ff88]/15'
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
                  className="inline-flex items-center gap-2 px-3 py-2 rounded-lg bg-[#020408] border border-slate-800/90 text-[10px] text-[#94a3b8] hover:text-[#00f0ff] hover:border-[#00f0ff]/45 transition-all max-w-[260px]"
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
                {isSending ? 'Submitting...' : 'Submit Ticket'}
              </button>
            </div>
          </form>
        )}
      </div>

      <aside className="space-y-4">
        <div className="relative rounded-xl bg-[#04080f]/95 border border-slate-800/90 p-4 space-y-3">
          <span className="absolute top-0 left-0 w-2 h-2 border-t border-l border-[#00ff88]/70" />
          <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.18em] text-[#00ff88]">
            <Clock size={13} />
            Channel Status (Mock)
          </div>
          <div className="space-y-2 text-[10px]">
            <div className="flex justify-between border-b border-slate-800/70 pb-1.5">
              <span className="text-[#64748b]">Avg Response</span>
              <span className="text-[#e2e8f0] tabular-nums">~4 min</span>
            </div>
            <div className="flex justify-between border-b border-slate-800/70 pb-1.5">
              <span className="text-[#64748b]">Active Queue</span>
              <span className="text-[#00ff88]">3 Agents Online</span>
            </div>
            <div className="flex justify-between border-b border-slate-800/70 pb-1.5">
              <span className="text-[#64748b]">Routing</span>
              <span className="text-[#00f0ff] truncate max-w-[140px]">support@mymickey.ai</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#64748b]">Session User</span>
              <span className="text-[#e2e8f0] truncate max-w-[140px]">{userEmail || 'Guest'}</span>
            </div>
          </div>
        </div>

        <div className="relative rounded-xl bg-[#04080f]/95 border border-slate-800/90 p-4 space-y-3">
          <span className="absolute top-0 left-0 w-2 h-2 border-t border-l border-[#00f0ff]/65" />
          <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.18em] text-[#00f0ff]">
            <MessageSquare size={13} />
            Recent Tickets
          </div>
          <div className="space-y-2">
            {recentTickets.map((t) => (
              <div key={t.id} className="p-2.5 rounded-lg bg-[#020408] border border-slate-800/80 space-y-1">
                <div className="flex items-center justify-between text-[10px]">
                  <span className="font-bold text-[#e2e8f0] tabular-nums">{t.id}</span>
                  <span
                    className={`text-[8px] px-1.5 py-0.5 rounded border uppercase tracking-wider font-bold ${
                      t.status === 'OPEN'
                        ? 'bg-[#031018] border-[#00f0ff]/40 text-[#00f0ff]'
                        : 'bg-[#03120c] border-[#00ff88]/35 text-[#00ff88]'
                    }`}
                  >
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
        </div>

        <div className="rounded-xl bg-[#04080f]/95 border border-slate-800/90 p-4 space-y-1.5">
          <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.18em] text-violet-300">
            <FileText size={13} />
            Upgrade Ready
          </div>
          <p className="text-[9.5px] text-[#64748b] leading-relaxed">
            Ticket form state and reference IDs are structured to seamlessly connect with a live support chat WebSocket channel later.
          </p>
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
// 5. Stats View (/stats) — Digital Analytics & System Status HUD
// ─────────────────────────────────────────────────────────────────────────────
type TimeRange = '1H' | '24H' | '7D';
type ProviderBadgeState = 'ACTIVE' | 'STANDBY' | 'DEV_MOCK';
type LogLevel = 'OK' | 'WARN' | 'ERR';

interface TrafficBucket {
  label: string;
  requests: number;
  errors: number;
  latencyMs: number;
}

const TRAFFIC_DATA: Record<TimeRange, TrafficBucket[]> = {
  '1H': [
    { label: '00m', requests: 142, errors: 1, latencyMs: 168 },
    { label: '05m', requests: 168, errors: 0, latencyMs: 174 },
    { label: '10m', requests: 155, errors: 0, latencyMs: 162 },
    { label: '15m', requests: 198, errors: 2, latencyMs: 191 },
    { label: '20m', requests: 214, errors: 1, latencyMs: 205 },
    { label: '25m', requests: 186, errors: 0, latencyMs: 179 },
    { label: '30m', requests: 229, errors: 1, latencyMs: 198 },
    { label: '35m', requests: 245, errors: 2, latencyMs: 212 },
    { label: '40m', requests: 201, errors: 0, latencyMs: 183 },
    { label: '45m', requests: 176, errors: 0, latencyMs: 166 },
    { label: '50m', requests: 192, errors: 1, latencyMs: 175 },
    { label: '55m', requests: 210, errors: 0, latencyMs: 181 },
  ],
  '24H': [
    { label: '00:00', requests: 620, errors: 3, latencyMs: 162 },
    { label: '02:00', requests: 480, errors: 1, latencyMs: 154 },
    { label: '04:00', requests: 410, errors: 2, latencyMs: 149 },
    { label: '06:00', requests: 590, errors: 2, latencyMs: 158 },
    { label: '08:00', requests: 940, errors: 4, latencyMs: 176 },
    { label: '10:00', requests: 1380, errors: 7, latencyMs: 194 },
    { label: '12:00', requests: 1590, errors: 9, latencyMs: 208 },
    { label: '14:00', requests: 1720, errors: 6, latencyMs: 202 },
    { label: '16:00', requests: 1640, errors: 8, latencyMs: 197 },
    { label: '18:00', requests: 1410, errors: 5, latencyMs: 186 },
    { label: '20:00', requests: 1180, errors: 4, latencyMs: 179 },
    { label: '22:00', requests: 890, errors: 2, latencyMs: 169 },
  ],
  '7D': [
    { label: 'Mon', requests: 11840, errors: 46, latencyMs: 181 },
    { label: 'Tue', requests: 13210, errors: 52, latencyMs: 189 },
    { label: 'Wed', requests: 14560, errors: 41, latencyMs: 176 },
    { label: 'Thu', requests: 15190, errors: 64, latencyMs: 195 },
    { label: 'Fri', requests: 14820, errors: 48, latencyMs: 184 },
    { label: 'Sat', requests: 9640, errors: 29, latencyMs: 165 },
    { label: 'Sun', requests: 8930, errors: 24, latencyMs: 161 },
  ],
};

const TOOL_USAGE = [
  { name: 'Chat', count: 6420, share: 50, color: 'from-[#00f0ff] to-cyan-500', text: 'text-[#00f0ff]' },
  { name: 'Web Search', count: 2180, share: 17, color: 'from-[#00ff88] to-emerald-500', text: 'text-[#00ff88]' },
  { name: 'Code', count: 1920, share: 15, color: 'from-violet-400 to-purple-500', text: 'text-violet-300' },
  { name: 'Image Gen', count: 1410, share: 11, color: 'from-fuchsia-400 to-pink-500', text: 'text-fuchsia-300' },
  { name: 'Voice', count: 920, share: 7, color: 'from-[#ffaa00] to-amber-500', text: 'text-[#ffaa00]' },
];

const BUG_SUMMARY = [
  { label: 'Critical', count: 1, resolved: 1, pct: 8, bar: 'bg-red-500 shadow-[0_0_8px_rgba(239,68,68,0.5)]', text: 'text-red-400' },
  { label: 'High', count: 3, resolved: 2, pct: 23, bar: 'bg-orange-400 shadow-[0_0_8px_rgba(251,146,60,0.45)]', text: 'text-orange-400' },
  { label: 'Medium', count: 6, resolved: 4, pct: 46, bar: 'bg-[#ffaa00] shadow-[0_0_8px_rgba(255,170,0,0.45)]', text: 'text-[#ffaa00]' },
  { label: 'Low', count: 3, resolved: 3, pct: 23, bar: 'bg-[#00ff88] shadow-[0_0_8px_rgba(0,255,136,0.45)]', text: 'text-[#00ff88]' },
];

const SYSTEM_LOGS: Array<{ id: string; time: string; level: LogLevel; source: string; event: string }> = [
  { id: 'log-1', time: '05:11:04', level: 'OK', source: 'API_GW', event: 'POST /api/agent/chat-stream completed (178 ms)' },
  { id: 'log-2', time: '05:10:42', level: 'OK', source: 'OPENAI', event: 'Model route gpt-4o-mini health check nominal' },
  { id: 'log-3', time: '05:09:18', level: 'OK', source: 'GEMINI', event: 'Model route gemini-2.5-flash standby verified' },
  { id: 'log-4', time: '05:07:55', level: 'WARN', source: 'VOICE', event: 'Browser SpeechSynthesis fallback engaged (preview mode)' },
  { id: 'log-5', time: '05:05:31', level: 'OK', source: 'FILES', event: 'Session upload buffer cleared (0 orphaned blobs)' },
  { id: 'log-6', time: '05:03:09', level: 'ERR', source: 'CLIENT', event: 'Transient 429 retry handled cleanly on web-search hook' },
  { id: 'log-7', time: '04:59:47', level: 'OK', source: 'HEALTH', event: 'Telemetry snapshot committed · uptime 99.94%' },
];

const PROVIDER_BADGE_STYLES: Record<ProviderBadgeState, string> = {
  ACTIVE: 'bg-[#03120c] border-[#00ff88]/50 text-[#00ff88]',
  STANDBY: 'bg-[#031018] border-[#00f0ff]/45 text-[#00f0ff]',
  DEV_MOCK: 'bg-[#120c02] border-[#ffaa00]/45 text-[#ffaa00]',
};

export const StatsView: React.FC = () => {
  const [range, setRange] = useState<TimeRange>('24H');
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const [logFilter, setLogFilter] = useState<'ALL' | LogLevel>('ALL');
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [lastUpdated, setLastUpdated] = useState('—');
  const [liveProvider, setLiveProvider] = useState<'openai' | 'gemini' | 'preview'>('preview');
  const [liveMetrics, setLiveMetrics] = useState<{ totalRequests: number; errorRate: number; avgResponseMs: number } | null>(null);

  const fetchStatus = useCallback(async () => {
    setIsRefreshing(true);
    try {
      const res = await fetch('/api/status');
      if (res.ok) {
        const data = (await res.json()) as {
          provider?: string;
          metrics?: { totalRequests?: number; errorRate?: number; avgResponseMs?: number };
        };
        if (data.provider === 'openai' || data.provider === 'gemini') {
          setLiveProvider(data.provider);
        } else {
          setLiveProvider('preview');
        }
        if (data.metrics && (data.metrics.totalRequests || 0) > 0) {
          setLiveMetrics({
            totalRequests: data.metrics.totalRequests || 0,
            errorRate: data.metrics.errorRate || 0,
            avgResponseMs: data.metrics.avgResponseMs || 0,
          });
        }
      }
    } catch {
      // Keep mock telemetry cleanly in preview mode
    } finally {
      setLastUpdated(new Date().toTimeString().slice(0, 8));
      window.setTimeout(() => setIsRefreshing(false), 380);
    }
  }, []);

  useEffect(() => {
    fetchStatus();
  }, [fetchStatus]);

  const buckets = TRAFFIC_DATA[range];
  const maxReq = Math.max(...buckets.map((b) => b.requests), 1);

  const totalRangeRequests = buckets.reduce((sum, b) => sum + b.requests, 0);
  const totalRangeErrors = buckets.reduce((sum, b) => sum + b.errors, 0);
  const avgRangeLatency = Math.round(buckets.reduce((sum, b) => sum + b.latencyMs, 0) / buckets.length);
  const errorRatePct = ((totalRangeErrors / Math.max(totalRangeRequests, 1)) * 100).toFixed(2);

  const displayTotalRequests = (liveMetrics?.totalRequests ?? 0) > 25 ? liveMetrics!.totalRequests : totalRangeRequests;
  const displayErrorRate = (liveMetrics?.totalRequests ?? 0) > 25 ? liveMetrics!.errorRate.toFixed(2) : errorRatePct;
  const displayLatency = (liveMetrics?.totalRequests ?? 0) > 25 ? Math.round(liveMetrics!.avgResponseMs) : avgRangeLatency;

  const activeBucket = hoveredIdx !== null ? buckets[hoveredIdx] : buckets[buckets.length - 1];

  const openaiStatus: ProviderBadgeState =
    liveProvider === 'openai' ? 'ACTIVE' : liveProvider === 'gemini' ? 'STANDBY' : 'DEV_MOCK';
  const geminiStatus: ProviderBadgeState =
    liveProvider === 'gemini' ? 'ACTIVE' : liveProvider === 'openai' ? 'STANDBY' : 'DEV_MOCK';

  const providers = [
    {
      name: 'OpenAI',
      model: 'gpt-4o-mini · Realtime & TTS',
      status: openaiStatus,
      latency: openaiStatus === 'ACTIVE' ? '164 ms' : '188 ms',
      requests: range === '1H' ? '1,340' : range === '24H' ? '7,820' : '52,140',
      uptime: '99.96%',
      barPct: openaiStatus === 'ACTIVE' ? 92 : openaiStatus === 'STANDBY' ? 68 : 54,
      accentText: 'text-[#00ff88]',
      accentBar: 'from-[#00ff88] to-[#00f0ff]',
      corner: 'border-[#00ff88]/75',
    },
    {
      name: 'Gemini',
      model: 'gemini-2.5-flash · Chat & Reasoning',
      status: geminiStatus,
      latency: geminiStatus === 'ACTIVE' ? '142 ms' : '156 ms',
      requests: range === '1H' ? '976' : range === '24H' ? '5,030' : '36,050',
      uptime: '99.92%',
      barPct: geminiStatus === 'ACTIVE' ? 94 : geminiStatus === 'STANDBY' ? 74 : 48,
      accentText: 'text-[#00f0ff]',
      accentBar: 'from-[#00f0ff] to-violet-400',
      corner: 'border-[#00f0ff]/75',
    },
  ];

  // Build smooth SVG polyline coordinates for the wave overlay
  const svgPoints = buckets.map((b, i) => {
    const x = buckets.length > 1 ? (i / (buckets.length - 1)) * 100 : 50;
    const y = 92 - (b.requests / maxReq) * 74;
    return { x, y };
  });
  const linePath = svgPoints.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(2)} ${p.y.toFixed(2)}`).join(' ');
  const areaPath = `${linePath} L 100 100 L 0 100 Z`;

  const filteredLogs = logFilter === 'ALL' ? SYSTEM_LOGS : SYSTEM_LOGS.filter((l) => l.level === logFilter);

  return (
    <div className="space-y-5">
      {/* Telemetry Header Controls */}
      <div className="relative rounded-xl bg-[#04080f]/95 border border-slate-800/90 px-4 py-3 flex flex-wrap items-center justify-between gap-3">
        <span className="absolute top-0 left-0 w-2 h-2 border-t border-l border-[#00f0ff]/75" />
        <div className="flex items-center gap-2.5 flex-wrap">
          <span className="inline-flex items-center gap-1.5 text-[9px] px-2.5 py-1 rounded-full bg-[#031018] border border-[#00f0ff]/45 text-[#00f0ff] font-bold uppercase tracking-[0.18em]">
            <span className="w-1.5 h-1.5 rounded-full bg-[#00f0ff] hc-motion animate-pulse" />
            {liveProvider === 'preview' ? 'DEV_MOCK // TELEMETRY' : `LIVE // ${liveProvider.toUpperCase()}`}
          </span>
          <span className="text-[9.5px] text-[#64748b] uppercase tracking-wider tabular-nums">
            SYNC: <span className="text-[#cbd5e1]">{lastUpdated}</span>
          </span>
        </div>

        <div className="flex items-center gap-2">
          <div className="inline-flex rounded-lg bg-[#020408] border border-slate-800/90 p-0.5">
            {(['1H', '24H', '7D'] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => {
                  setRange(t);
                  setHoveredIdx(null);
                }}
                className={`px-2.5 py-1 rounded-md text-[9.5px] font-bold tracking-wider transition-all ${
                  range === t
                    ? 'bg-[#031018] text-[#00f0ff] border border-[#00f0ff]/40 shadow-[0_0_10px_rgba(0,240,255,0.14)]'
                    : 'text-[#64748b] hover:text-[#e2e8f0] border border-transparent'
                }`}
              >
                {t}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={fetchStatus}
            disabled={isRefreshing}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#020408] border border-slate-800/90 text-[9.5px] font-bold text-[#94a3b8] hover:text-[#00ff88] hover:border-[#00ff88]/45 uppercase tracking-wider transition-all disabled:opacity-60"
            aria-label="Refresh telemetry"
          >
            <RefreshCw size={12} className={isRefreshing ? 'animate-spin text-[#00ff88]' : ''} />
            <span className="hidden sm:inline">Refresh</span>
          </button>
        </div>
      </div>

      {/* Top 4 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          {
            label: 'Total API Requests',
            value: displayTotalRequests.toLocaleString(),
            meta: range === '1H' ? '+12.4% vs prev hr' : range === '24H' ? '+18.2% vs yesterday' : '+9.7% vs last wk',
            tone: 'text-[#00f0ff]',
            border: 'border-[#00f0ff]/30',
            corner: 'border-[#00f0ff]/80',
            glow: 'drop-shadow-[0_0_10px_rgba(0,240,255,0.35)]',
            icon: Activity,
          },
          {
            label: 'Overall Uptime',
            value: '99.94%',
            meta: 'SLA target 99.90%',
            tone: 'text-[#00ff88]',
            border: 'border-[#00ff88]/30',
            corner: 'border-[#00ff88]/80',
            glow: 'drop-shadow-[0_0_10px_rgba(0,255,136,0.35)]',
            icon: ShieldCheck,
          },
          {
            label: 'Error Rate',
            value: `${displayErrorRate}%`,
            meta: `${totalRangeErrors} total errors (${range})`,
            tone: 'text-[#ffaa00]',
            border: 'border-[#ffaa00]/30',
            corner: 'border-[#ffaa00]/80',
            glow: 'drop-shadow-[0_0_10px_rgba(255,170,0,0.3)]',
            icon: AlertTriangle,
          },
          {
            label: 'Avg Response Latency',
            value: `${displayLatency} ms`,
            meta: 'P95: 248 ms',
            tone: 'text-violet-300',
            border: 'border-violet-400/30',
            corner: 'border-violet-400/80',
            glow: 'drop-shadow-[0_0_10px_rgba(167,139,250,0.35)]',
            icon: Zap,
          },
        ].map((kpi) => {
          const KpiIcon = kpi.icon;
          return (
            <div
              key={kpi.label}
              className={`relative rounded-xl bg-[#04080f]/95 border ${kpi.border} p-4 space-y-2.5 shadow-[0_14px_36px_rgba(0,0,0,0.7)] hover:bg-[#050b14] transition-colors`}
            >
              <span className={`absolute top-0 left-0 w-2.5 h-2.5 border-t border-l ${kpi.corner}`} />
              <span className={`absolute bottom-0 right-0 w-2.5 h-2.5 border-b border-r ${kpi.corner}`} />
              <div className="flex items-center justify-between gap-2">
                <span className="text-[9px] text-[#64748b] uppercase tracking-[0.18em] font-bold">
                  {kpi.label}
                </span>
                <KpiIcon size={14} className={kpi.tone} />
              </div>
              <div className={`text-2xl font-bold tabular-nums tracking-tight ${kpi.tone} ${kpi.glow}`}>
                {kpi.value}
              </div>
              <div className="text-[9.5px] text-[#64748b] tracking-wide">{kpi.meta}</div>
            </div>
          );
        })}
      </div>

      {/* API Keys / Provider Health (OpenAI & Gemini ONLY) */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {providers.map((p) => (
          <div
            key={p.name}
            className="relative rounded-xl bg-[#04080f]/95 border border-slate-800/90 p-5 space-y-3.5 shadow-[0_16px_40px_rgba(0,0,0,0.65)]"
          >
            <span className={`absolute top-0 left-0 w-2.5 h-2.5 border-t border-l ${p.corner}`} />
            <span className="absolute bottom-0 right-0 w-2.5 h-2.5 border-b border-r border-slate-700/80" />

            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <Cpu size={15} className={p.accentText} />
                  <h3 className="text-sm font-bold text-[#e2e8f0] uppercase tracking-[0.16em]">{p.name}</h3>
                </div>
                <p className="text-[10px] text-[#64748b] mt-1">{p.model}</p>
              </div>
              <span
                className={`text-[8.5px] px-2.5 py-0.5 rounded-full border font-bold tracking-[0.18em] uppercase ${PROVIDER_BADGE_STYLES[p.status]}`}
              >
                {p.status}
              </span>
            </div>

            <div className="grid grid-cols-3 gap-3 text-[10px] pt-1">
              <div className="rounded-lg bg-[#020408] border border-slate-800/80 px-2.5 py-2">
                <span className="block text-[8.5px] text-[#475569] uppercase tracking-wider">Latency</span>
                <span className={`font-bold tabular-nums ${p.accentText}`}>{p.latency}</span>
              </div>
              <div className="rounded-lg bg-[#020408] border border-slate-800/80 px-2.5 py-2">
                <span className="block text-[8.5px] text-[#475569] uppercase tracking-wider">Requests</span>
                <span className="font-bold text-[#e2e8f0] tabular-nums">{p.requests}</span>
              </div>
              <div className="rounded-lg bg-[#020408] border border-slate-800/80 px-2.5 py-2">
                <span className="block text-[8.5px] text-[#475569] uppercase tracking-wider">Uptime</span>
                <span className="font-bold text-[#00ff88] tabular-nums">{p.uptime}</span>
              </div>
            </div>

            <div className="space-y-1">
              <div className="h-1.5 rounded-full bg-[#020408] border border-slate-800 overflow-hidden">
                <div
                  className={`h-full rounded-full bg-gradient-to-r ${p.accentBar} transition-all duration-700`}
                  style={{ width: `${p.barPct}%` }}
                />
              </div>
              <div className="flex justify-between text-[8.5px] text-[#475569] uppercase tracking-wider">
                <span>Provider Health</span>
                <span className="tabular-nums">{p.barPct}% capacity headroom</span>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* 24H Traffic Bar + Wave Chart */}
      <div className="relative rounded-xl bg-[#04080f]/95 border border-slate-800/90 p-5 space-y-4 shadow-[0_18px_46px_rgba(0,0,0,0.7)]">
        <span className="absolute top-0 left-0 w-2.5 h-2.5 border-t border-l border-[#00f0ff]/75" />
        <span className="absolute bottom-0 right-0 w-2.5 h-2.5 border-b border-r border-[#00ff88]/70" />

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-xs sm:text-sm font-bold uppercase tracking-[0.18em] text-[#e2e8f0] flex items-center gap-2">
              <BarChart3 size={15} className="text-[#00f0ff]" />
              {range === '24H' ? '24H Traffic & Request Velocity' : range === '1H' ? '1H Live Request Pulse' : '7D Request Volume'}
            </h2>
            <p className="text-[10px] text-[#64748b] mt-0.5">
              Hover bars for per-interval requests, latency & error telemetry
            </p>
          </div>

          <div className="inline-flex items-center gap-3 px-3 py-1.5 rounded-lg bg-[#020408] border border-slate-800/90 text-[10px] tabular-nums">
            <span className="text-[#64748b]">{activeBucket.label}</span>
            <span className="text-[#00f0ff] font-bold">{activeBucket.requests.toLocaleString()} req</span>
            <span className="text-violet-300">{activeBucket.latencyMs} ms</span>
            <span className={activeBucket.errors > 0 ? 'text-[#ffaa00]' : 'text-[#00ff88]'}>
              {activeBucket.errors} err
            </span>
          </div>
        </div>

        <div className="relative h-48 w-full pt-4 pb-6 px-1">
          {/* Horizontal gridlines */}
          <div className="pointer-events-none absolute inset-x-0 top-4 bottom-6 flex flex-col justify-between">
            {[0, 1, 2, 3].map((row) => (
              <div key={row} className="w-full border-t border-slate-800/55" />
            ))}
          </div>

          {/* SVG Wave Overlay */}
          <svg
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
            className="pointer-events-none absolute inset-x-2 top-4 bottom-6 w-[calc(100%-16px)] h-[calc(100%-40px)] overflow-visible"
            aria-hidden="true"
          >
            <defs>
              <linearGradient id="hcStatsWaveFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#00f0ff" stopOpacity="0.24" />
                <stop offset="100%" stopColor="#00f0ff" stopOpacity="0" />
              </linearGradient>
            </defs>
            <path d={areaPath} fill="url(#hcStatsWaveFill)" />
            <path
              d={linePath}
              fill="none"
              stroke="#00f0ff"
              strokeWidth="1.2"
              vectorEffect="non-scaling-stroke"
              opacity="0.85"
            />
          </svg>

          {/* Interactive Bars */}
          <div className="relative z-10 flex items-end justify-between gap-1.5 sm:gap-2.5 h-full">
            {buckets.map((bucket, idx) => {
              const heightPct = Math.max(8, Math.round((bucket.requests / maxReq) * 86));
              const isActive = hoveredIdx === idx;
              return (
                <div
                  key={bucket.label}
                  onMouseEnter={() => setHoveredIdx(idx)}
                  onMouseLeave={() => setHoveredIdx(null)}
                  className="flex-1 flex flex-col items-center justify-end h-full group cursor-crosshair"
                >
                  <div className="relative w-full flex items-end justify-center h-full">
                    <div
                      className={`w-full max-w-[34px] rounded-t-md border transition-all duration-200 ${
                        isActive
                          ? 'bg-gradient-to-t from-cyan-500/45 via-[#00f0ff]/65 to-[#00ff88]/85 border-[#00f0ff]/90 shadow-[0_0_16px_rgba(0,240,255,0.4)]'
                          : 'bg-gradient-to-t from-cyan-950/70 via-cyan-500/35 to-[#00f0ff]/55 border-[#00f0ff]/35 group-hover:border-[#00f0ff]/80'
                      }`}
                      style={{ height: `${heightPct}%` }}
                    />
                  </div>
                  <span
                    className={`mt-2 text-[8.5px] sm:text-[9px] tabular-nums transition-colors ${
                      isActive ? 'text-[#00f0ff] font-bold' : 'text-[#475569]'
                    }`}
                  >
                    {bucket.label}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Tools Usage Breakdown + Bug & Error Reports Summary */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Tools Usage Breakdown */}
        <div className="relative rounded-xl bg-[#04080f]/95 border border-slate-800/90 p-5 space-y-4">
          <span className="absolute top-0 left-0 w-2 h-2 border-t border-l border-violet-400/75" />
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold uppercase tracking-[0.18em] text-[#e2e8f0]">
              Tools Usage Breakdown
            </h3>
            <span className="text-[9px] text-[#64748b] uppercase tracking-widest">Share %</span>
          </div>
          <div className="space-y-3">
            {TOOL_USAGE.map((tool) => (
              <div key={tool.name} className="space-y-1.5">
                <div className="flex items-center justify-between text-[10.5px]">
                  <span className={`font-bold ${tool.text}`}>{tool.name}</span>
                  <span className="text-[#94a3b8] tabular-nums">
                    {tool.count.toLocaleString()} <span className="text-[#475569]">({tool.share}%)</span>
                  </span>
                </div>
                <div className="h-2 rounded-full bg-[#020408] border border-slate-800/90 overflow-hidden">
                  <div
                    className={`h-full rounded-full bg-gradient-to-r ${tool.color} transition-all duration-700`}
                    style={{ width: `${tool.share}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Bug & Error Reports Summary */}
        <div className="relative rounded-xl bg-[#04080f]/95 border border-slate-800/90 p-5 space-y-4">
          <span className="absolute top-0 left-0 w-2 h-2 border-t border-l border-red-400/75" />
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold uppercase tracking-[0.18em] text-[#e2e8f0]">
              Bug & Error Reports
            </h3>
            <span className="text-[9px] px-2 py-0.5 rounded-full bg-[#03120c] border border-[#00ff88]/40 text-[#00ff88] font-bold tracking-widest">
              10/13 RESOLVED
            </span>
          </div>
          <div className="space-y-3">
            {BUG_SUMMARY.map((item) => (
              <div key={item.label} className="space-y-1.5">
                <div className="flex items-center justify-between text-[10.5px]">
                  <span className={`font-bold uppercase tracking-wider ${item.text}`}>{item.label}</span>
                  <span className="text-[#94a3b8] tabular-nums">
                    {item.count} tracked · <span className="text-[#00ff88]">{item.resolved} resolved</span>
                  </span>
                </div>
                <div className="h-2 rounded-full bg-[#020408] border border-slate-800/90 overflow-hidden">
                  <div
                    className={`h-full rounded-full ${item.bar} transition-all duration-700`}
                    style={{ width: `${item.pct}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
          <div className="pt-2 border-t border-slate-800/75 flex items-center justify-between text-[9.5px] text-[#64748b]">
            <span>Avg Resolution Time: 6.4h</span>
            <span className="text-[#00f0ff] uppercase tracking-wider">Mock Triage Metrics</span>
          </div>
        </div>
      </div>

      {/* Recent System Logs / Activity Feed */}
      <div className="relative rounded-xl bg-[#03060a]/95 border border-slate-800/90 p-5 space-y-3.5 shadow-[0_16px_40px_rgba(0,0,0,0.7)]">
        <span className="absolute top-0 left-0 w-2.5 h-2.5 border-t border-l border-[#00ff88]/70" />
        <span className="absolute bottom-0 right-0 w-2.5 h-2.5 border-b border-r border-[#00f0ff]/60" />

        <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-800/80">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.18em] text-[#e2e8f0]">
            <Terminal size={14} className="text-[#00ff88]" />
            Recent System Logs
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
                    : 'bg-[#020408] border-slate-800/90 text-[#64748b] hover:text-[#e2e8f0]'
                }`}
              >
                {lvl}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-1.5 max-h-60 overflow-y-auto custom-scrollbar pr-1">
          {filteredLogs.map((log) => (
            <div
              key={log.id}
              className="flex items-center gap-2.5 px-3 py-2 rounded-lg bg-[#020408] border border-slate-800/75 text-[10.5px] hover:border-slate-700/90 transition-colors"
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
          ))}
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
  stats: {
    title: 'SYSTEM_STATS',
    subtitle: 'DIGITAL ANALYTICS & API HEALTH // TELEMETRY',
    routePath: '/stats',
    accentColor: 'cyan',
    icon: BarChart3,
  },
};
