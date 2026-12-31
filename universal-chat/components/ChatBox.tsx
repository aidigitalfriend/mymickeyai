
import React, { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import { feedbackService } from '../services/feedbackService';
import { statsService, SessionStats } from '../services/statsService';
import { agentMemoryService } from '../services/agentMemoryService';
import { ttsService } from '../services/ttsService';
import MickeyCoinIcon from './MickeyCoinIcon';
import {
  loadUnifiedMemory,
  createEmptyUnifiedMemory,
  getTotalSavedMemoryCount,
  hydrateMemoryFromCloud,
  hydrateTemplatesFromCloud,
  MEMORY_UPDATED_EVENT,
  UNIFIED_MEMORY_STORAGE_KEY,
  loadCustomTemplates,
  TEMPLATES_UPDATED_EVENT,
  CUSTOM_TEMPLATES_STORAGE_KEY,
  type UnifiedMemoryState,
  type CustomPromptTemplate,
} from '../services/unifiedMemoryStore';
import { UnifiedMemoryPanel } from './chat/UnifiedMemoryPanel';
import {
  ExportOverlayPanel,
  ShortcutsOverlayPanel,
  TemplatesOverlayPanel,
  StatsOverlayPanel,
  type ExportOptions,
} from './chat/ComposerOverlayPanels';
import {
  DataModeBadge,
  ThinkingProcessAccordion,
  ResearchProgressCard,
  SourceCitationCards,
  MediaScannerCard,
  GeneratedVideoCard,
  ToolEventPills,
  AgentPromptCard,
} from './chat/ModeWidgets';
import {
  Send,
  Upload,
  Mic,
  Check,
  ExternalLink,
  Globe,
  MessageSquare,
  Edit3,
  Monitor,
  FileCode,
  FileText,
  Layout,
  Image as ImageIcon,
  Video,
  Radio,
  MicOff,
  Paperclip,
  ThumbsUp,
  ThumbsDown,
  Copy,
  RefreshCw,
  Share2,
  Volume2,
  VolumeX,
  Loader2,
  Pencil,
  ChevronDown,
  ChevronUp,
  Phone,
  Download,
  X,
  Square,
  Sparkles,
  Zap,
  FileDown,
  Search,
  Command,
  CornerDownLeft,
  Keyboard,
  Info,
  BarChart3,
  Activity,
  AlertCircle,
  Clock,
  TrendingUp,
  Hash,
  Pin,
  Brain,
  ChevronRight,
  User,
  Trash2,
  Save,
  ToggleLeft,
  ToggleRight,
  Briefcase,
  Heart,
  Languages,
  MapPin,
  Calendar,
  Gamepad2,
  Table2,
  Braces,
  ArrowDown,
  ArrowUp,
  BookOpen,
  Bot,
  Bug,
  CheckCircle2,
  Gauge,
  Lightbulb,
  ListChecks,
  Mail,
  Map,
  Ruler,
  Wrench,
  Eye,
  Maximize2,
  Minimize2,
  RotateCcw,
  Crown,
  Moon,
  Compass,
  Plus,
  Wand2,
  Swords,
  Cpu,
  Atom,
  Flame,
  Trophy,
  Gem,
  type LucideIcon
} from 'lucide-react';
import ReactMarkdown, { defaultUrlTransform, type Components } from 'react-markdown';
import remarkGfm from 'remark-gfm';
import remarkMath from 'remark-math';
import remarkBreaks from 'remark-breaks';
import rehypeKatex from 'rehype-katex';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { oneDark } from 'react-syntax-highlighter/dist/cjs/styles/prism';
import { Message, NeuralTool, SettingsState, WorkspaceMode, FileAttachment, PendingAttachment } from '../types';
import { AGENT_VOICE_MAP } from '../constants';
import { getAgentCatalog, normalizeAgentId } from '../../src/agents/catalog';
import VoiceCallModal from './VoiceCallModal';
import TokenVelocityEcgBar, { type EcgActivityKind } from './chat/TokenVelocityEcgBar';
import {
  getInlineWordSuggestions,
  applyInlineWordSuggestion,
  extractContextVocabulary,
  type InlineWordSuggestion,
} from './chat/smartAutocomplete';

// ============================================================================
// MARKDOWN & CODE HELPERS — zero raw artifacts, safe sandboxed previews
// ============================================================================
const LANG_EXTENSION_MAP: Record<string, string> = {
  html: 'html',
  htm: 'html',
  css: 'css',
  scss: 'scss',
  javascript: 'js',
  js: 'js',
  mjs: 'mjs',
  jsx: 'jsx',
  typescript: 'ts',
  ts: 'ts',
  tsx: 'tsx',
  json: 'json',
  python: 'py',
  py: 'py',
  markdown: 'md',
  md: 'md',
  svg: 'svg',
  xml: 'xml',
  sql: 'sql',
  bash: 'sh',
  sh: 'sh',
  shell: 'sh',
  zsh: 'sh',
  yaml: 'yml',
  yml: 'yml',
  rust: 'rs',
  rs: 'rs',
  go: 'go',
  java: 'java',
  c: 'c',
  cpp: 'cpp',
  csharp: 'cs',
  cs: 'cs',
  php: 'php',
  ruby: 'rb',
  rb: 'rb',
  toml: 'toml',
  csv: 'csv',
  text: 'txt',
  txt: 'txt',
};

function getExtensionForLanguage(language: string): string {
  const key = (language || 'text').toLowerCase().trim();
  return LANG_EXTENSION_MAP[key] || 'txt';
}

function escapeHtmlForPreview(input: string): string {
  return input
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function renderSafeMarkdownPreviewHtml(markdown: string): string {
  const lines = markdown.replace(/\r\n/g, '\n').split('\n');
  const out: string[] = [];
  let inCode = false;
  let inList = false;

  const formatInline = (text: string): string => {
    let s = escapeHtmlForPreview(text);
    s = s.replace(/`([^`]+)`/g, '<code>$1</code>');
    s = s.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
    s = s.replace(/\*([^*]+)\*/g, '<em>$1</em>');
    s = s.replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>');
    return s;
  };

  for (const rawLine of lines) {
    if (rawLine.trim().startsWith('```')) {
      if (inList) { out.push('</ul>'); inList = false; }
      out.push(inCode ? '</code></pre>' : '<pre><code>');
      inCode = !inCode;
      continue;
    }
    if (inCode) {
      out.push(escapeHtmlForPreview(rawLine));
      continue;
    }
    const heading = rawLine.match(/^(#{1,6})\s*(.+)$/);
    if (heading) {
      if (inList) { out.push('</ul>'); inList = false; }
      const lvl = heading[1].length;
      out.push(`<h${lvl}>${formatInline(heading[2])}</h${lvl}>`);
      continue;
    }
    if (/^\s*[-*]\s+/.test(rawLine)) {
      if (!inList) { out.push('<ul>'); inList = true; }
      out.push(`<li>${formatInline(rawLine.replace(/^\s*[-*]\s+/, ''))}</li>`);
      continue;
    }
    if (inList) { out.push('</ul>'); inList = false; }
    if (!rawLine.trim()) {
      out.push('');
      continue;
    }
    if (/^\s*---+\s*$/.test(rawLine)) {
      out.push('<hr/>');
      continue;
    }
    if (rawLine.startsWith('> ')) {
      out.push(`<blockquote>${formatInline(rawLine.slice(2))}</blockquote>`);
      continue;
    }
    out.push(`<p>${formatInline(rawLine)}</p>`);
  }
  if (inList) out.push('</ul>');
  if (inCode) out.push('</code></pre>');

  return `<!DOCTYPE html><html><head><meta charset="utf-8"><style>body{margin:0;padding:20px;font-family:system-ui,-apple-system,sans-serif;background:#03060c;color:#e2e8f0;line-height:1.65;font-size:14px;}h1,h2,h3,h4{color:#f8fafc;margin:1em 0 .45em;border-bottom:1px solid rgba(0,240,255,.18);padding-bottom:.25em;}code{background:#091520;color:#67e8f9;padding:2px 5px;border-radius:4px;font-family:monospace;font-size:.9em;}pre{background:#020408;border:1px solid #1e293b;padding:12px;border-radius:8px;overflow:auto;}blockquote{border-left:2px solid #00f0ff;padding-left:12px;color:#94a3b8;margin:8px 0;}a{color:#67e8f9;}hr{border:0;height:1px;background:rgba(148,163,184,.25);margin:14px 0;}ul{padding-left:20px;}</style></head><body>${out.join('\n')}</body></html>`;
}

/**
 * Clean common Markdown edge cases outside fenced/inline code blocks so raw
 * `###`, `**`, or jammed pipe tables do not leak into rendered prose.
 */
function normalizeMarkdownForDisplay(raw: string, isStreaming?: boolean): string {
  if (!raw) return '';
  const segments = raw.split(/(```[\s\S]*?(?:```|$))/g);
  const normalized = segments.map((seg, idx) => {
    if (idx % 2 === 1) return seg; // Untouched fenced code block
    const lines = seg.split('\n');
    const out: string[] = [];
    for (let i = 0; i < lines.length; i++) {
      let line = lines[i];
      // Add missing space after ATX heading hashes (e.g. "###Heading" -> "### Heading")
      if (/^(#{1,6})([^\s#])/.test(line)) {
        line = line.replace(/^(#{1,6})([^\s#])/, '$1 $2');
      }
      // Ensure blank line before a GFM pipe table header when preceded by prose
      const nextLine = lines[i + 1] || '';
      const isTableHeader = /^\|?.+\|.+\|?$/.test(line.trim()) && /^\s*\|?\s*:?-{2,}:?\s*\|/.test(nextLine);
      if (isTableHeader && out.length > 0 && out[out.length - 1].trim() !== '') {
        out.push('');
      }
      out.push(line);
    }
    return out.join('\n');
  });

  let text = normalized.join('');
  if (isStreaming) {
    // Prevent flashing lone incomplete heading hashes, dangling "**", or unclosed inline backticks at stream tail
    text = text.replace(/\n#{1,6}\s*$/, '');
    const fenceCount = (text.match(/```/g) || []).length;
    if (fenceCount % 2 === 1) {
      // Close an in-progress fenced code block cleanly so syntax-highlighted card renders progressively without raw backtick flicker
      text = `${text}\n\`\`\``;
    } else {
      if (/\*\*$/.test(text)) {
        const boldPairs = (text.match(/\*\*/g) || []).length;
        if (boldPairs % 2 === 1) text = text.slice(0, -2);
      }
      if (/`$/.test(text) && !/``$/.test(text)) {
        const singleTicks = (text.match(/`/g) || []).length;
        if (singleTicks % 2 === 1) text = text.slice(0, -1);
      }
    }
  }
  return text;
}

// ============================================================================
// SMOOTH REAL-TIME TYPEWRITER MARKDOWN STREAMING BUFFER
// ============================================================================
interface TypewriterMarkdownProps {
  text: string;
  isStreaming?: boolean;
  animateReveal: boolean;
  components: Components;
  onRevealTick?: () => void;
}

const TypewriterMarkdown: React.FC<TypewriterMarkdownProps> = React.memo(({
  text,
  isStreaming,
  animateReveal,
  components,
  onRevealTick,
}) => {
  const [revealedLen, setRevealedLen] = useState<number>(() => (animateReveal ? 0 : text.length));
  const revealedLenRef = useRef<number>(animateReveal ? 0 : text.length);
  const targetTextRef = useRef<string>(text);
  const onRevealTickRef = useRef(onRevealTick);
  targetTextRef.current = text;
  onRevealTickRef.current = onRevealTick;

  useEffect(() => {
    if (!animateReveal) {
      if (revealedLenRef.current !== text.length) {
        revealedLenRef.current = text.length;
        setRevealedLen(text.length);
      }
      return;
    }

    if (text.length < revealedLenRef.current) {
      revealedLenRef.current = text.length;
      setRevealedLen(text.length);
      return;
    }

    if (revealedLenRef.current >= text.length) {
      return;
    }

    let rafId: number | null = null;
    let lastTick = performance.now();
    const STEP_INTERVAL_MS = 16;

    const step = (now: number) => {
      const target = targetTextRef.current;
      const cur = revealedLenRef.current;
      if (cur >= target.length) {
        rafId = null;
        return;
      }

      if (now - lastTick >= STEP_INTERVAL_MS) {
        lastTick = now;
        const remaining = target.length - cur;
        let advance =
          remaining <= 28
            ? 2
            : remaining <= 96
              ? 4
              : remaining <= 260
                ? 8
                : remaining <= 680
                  ? 16
                  : Math.min(44, Math.ceil(remaining / 26));

        let next = Math.min(target.length, cur + advance);

        // Snap slightly to nearby space/newline for crisp line-by-line cadence
        if (next < target.length && remaining > 12) {
          const lookAhead = target.slice(next, Math.min(target.length, next + 4));
          const boundaryOffset = lookAhead.search(/[\s\n]/);
          if (boundaryOffset > 0 && boundaryOffset <= 3) {
            next += boundaryOffset + 1;
          }
        }

        // Never slice through a UTF-16 surrogate pair (e.g. emoji)
        if (next > 0 && next < target.length) {
          const prevCode = target.charCodeAt(next - 1);
          if (prevCode >= 0xd800 && prevCode <= 0xdbff) {
            next = Math.min(target.length, next + 1);
          }
        }

        revealedLenRef.current = next;
        setRevealedLen(next);
        onRevealTickRef.current?.();
      }

      if (revealedLenRef.current < targetTextRef.current.length) {
        rafId = window.requestAnimationFrame(step);
      } else {
        rafId = null;
      }
    };

    rafId = window.requestAnimationFrame(step);
    return () => {
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
      }
    };
  }, [text, animateReveal]);

  const visibleText = animateReveal ? text.slice(0, revealedLen) : text;
  const isActivelyTyping = Boolean(isStreaming) || (animateReveal && revealedLen < text.length);
  const displayMarkdown = useMemo(
    () => normalizeMarkdownForDisplay(visibleText, isActivelyTyping),
    [visibleText, isActivelyTyping],
  );

  return (
    <div className="markdown-body text-[15px] leading-[1.74] text-[#e2f1ff] max-w-none">
      <ReactMarkdown
        remarkPlugins={[remarkGfm, remarkMath, remarkBreaks]}
        rehypePlugins={[rehypeKatex]}
        components={components}
        skipHtml
        urlTransform={defaultUrlTransform}
      >
        {displayMarkdown}
      </ReactMarkdown>
      {isActivelyTyping && (
        <span className="chat-hud-cursor" aria-hidden="true">
          ▍
        </span>
      )}
    </div>
  );
});
TypewriterMarkdown.displayName = 'TypewriterMarkdown';

type AssistantSegment =
  | { kind: 'text'; content: string }
  | { kind: 'code'; language: string; content: string }
  | { kind: 'image'; src: string; alt: string };

function splitAssistantBlocks(markdown: string): AssistantSegment[] {
  if (!markdown) return [];
  const segments: AssistantSegment[] = [];
  const lines = markdown.split('\n');
  let textBuffer: string[] = [];
  let inCode = false;
  let codeLang = 'text';
  let codeBuffer: string[] = [];

  const flushText = () => {
    const joined = textBuffer.join('\n').trim();
    textBuffer = [];
    if (!joined) return;
    // Also extract standalone markdown images on their own line: ![alt](url)
    const imgLineRe = /^!\[([^\]]*)\]\((https?:\/\/[^\s)]+|data:image\/[^\s)]+)\)$/;
    const subLines = joined.split('\n');
    let proseRun: string[] = [];
    const flushProse = () => {
      const p = proseRun.join('\n').trim();
      proseRun = [];
      if (p) segments.push({ kind: 'text', content: p });
    };
    for (const ln of subLines) {
      const m = ln.trim().match(imgLineRe);
      if (m) {
        flushProse();
        segments.push({ kind: 'image', alt: m[1] || 'Generated Image', src: m[2] });
      } else {
        proseRun.push(ln);
      }
    }
    flushProse();
  };

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const fenceOpen = !inCode ? line.match(/^\s*```([\w+#.-]*)\s*$/) : null;
    if (fenceOpen) {
      flushText();
      inCode = true;
      codeLang = fenceOpen[1] || 'text';
      codeBuffer = [];
      continue;
    }
    if (inCode && /^\s*```\s*$/.test(line)) {
      segments.push({
        kind: 'code',
        language: codeLang,
        content: codeBuffer.join('\n'),
      });
      inCode = false;
      codeLang = 'text';
      codeBuffer = [];
      continue;
    }
    if (inCode) {
      codeBuffer.push(line);
    } else {
      textBuffer.push(line);
    }
  }

  if (inCode) {
    // Unclosed code fence (e.g., while streaming)
    segments.push({
      kind: 'code',
      language: codeLang,
      content: codeBuffer.join('\n'),
    });
  } else {
    flushText();
  }

  return segments;
}

function extractProseOnly(markdown: string): string {
  const blocks = splitAssistantBlocks(markdown);
  const prose = blocks
    .filter((b): b is { kind: 'text'; content: string } => b.kind === 'text')
    .map((b) => b.content)
    .join('\n\n')
    .trim();
  return prose || markdown.trim();
}

interface AssistantSegmentedBlocksProps {
  msgId: string;
  text: string;
  isStreaming?: boolean;
  animateReveal: boolean;
  components: Components;
  onRevealTick?: () => void;
  onRevealProgress?: (msgId: string, revealed: number, total: number, isTyping: boolean, inCode: boolean) => void;
  onCopy: (id: string, value: string) => void;
  onLightbox: (src: string) => void;
  onCopyImage: (src: string) => void;
  onDownloadImage: (src: string) => void;
}

const AssistantSegmentedBlocks: React.FC<AssistantSegmentedBlocksProps> = React.memo(({
  msgId,
  text,
  isStreaming,
  animateReveal,
  components,
  onRevealTick,
  onRevealProgress,
  onCopy,
  onLightbox,
  onCopyImage,
  onDownloadImage,
}) => {
  const [revealedLen, setRevealedLen] = useState<number>(() => (animateReveal ? 0 : text.length));
  const [copiedBlockKey, setCopiedBlockKey] = useState<string | null>(null);
  const revealedLenRef = useRef<number>(animateReveal ? 0 : text.length);
  const targetTextRef = useRef<string>(text);
  const onRevealTickRef = useRef(onRevealTick);
  const onRevealProgressRef = useRef(onRevealProgress);
  targetTextRef.current = text;
  onRevealTickRef.current = onRevealTick;
  onRevealProgressRef.current = onRevealProgress;

  useEffect(() => {
    if (!animateReveal) {
      if (revealedLenRef.current !== text.length) {
        revealedLenRef.current = text.length;
        setRevealedLen(text.length);
      }
      return;
    }

    if (text.length < revealedLenRef.current) {
      revealedLenRef.current = text.length;
      setRevealedLen(text.length);
      return;
    }

    if (revealedLenRef.current >= text.length) {
      return;
    }

    let rafId: number | null = null;
    let lastTick = performance.now();
    const STEP_INTERVAL_MS = 22;

    const step = (now: number) => {
      const target = targetTextRef.current;
      const cur = revealedLenRef.current;
      if (cur >= target.length) {
        rafId = null;
        return;
      }

      if (now - lastTick >= STEP_INTERVAL_MS) {
        lastTick = now;
        const remaining = target.length - cur;
        // Smooth word/token cadence: crisp readable typing for both live SSE chunks & burst blocks
        const advance =
          remaining <= 18
            ? 2
            : remaining <= 80
              ? 4
              : remaining <= 260
                ? 7
                : remaining <= 820
                  ? 11
                  : remaining <= 2200
                    ? 15
                    : Math.min(24, Math.ceil(remaining / 135));

        let next = Math.min(target.length, cur + advance);

        // Snap cleanly to nearby word / punctuation / newline boundary
        if (next < target.length && remaining > 8) {
          const lookAhead = target.slice(next, Math.min(target.length, next + 5));
          const boundaryOffset = lookAhead.search(/[\s\n.,;()[\]{}]/);
          if (boundaryOffset > 0 && boundaryOffset <= 4) {
            next += boundaryOffset + 1;
          }
        }

        if (next > 0 && next < target.length) {
          const prevCode = target.charCodeAt(next - 1);
          if (prevCode >= 0xd800 && prevCode <= 0xdbff) {
            next = Math.min(target.length, next + 1);
          }
        }

        revealedLenRef.current = next;
        setRevealedLen(next);
        onRevealTickRef.current?.();
      }

      if (revealedLenRef.current < targetTextRef.current.length) {
        rafId = window.requestAnimationFrame(step);
      } else {
        rafId = null;
      }
    };

    rafId = window.requestAnimationFrame(step);
    return () => {
      if (rafId !== null) window.cancelAnimationFrame(rafId);
    };
  }, [text, animateReveal]);

  const visibleText = animateReveal ? text.slice(0, revealedLen) : text;
  const isActivelyTyping = Boolean(isStreaming) || (animateReveal && revealedLen < text.length);
  const segments = useMemo(() => splitAssistantBlocks(visibleText), [visibleText]);
  const lastSeg = segments.length > 0 ? segments[segments.length - 1] : null;
  const isTypingCode = Boolean(isActivelyTyping && lastSeg?.kind === 'code');

  useEffect(() => {
    if (!animateReveal) return;
    onRevealProgressRef.current?.(msgId, revealedLen, text.length, isActivelyTyping, isTypingCode);
  }, [animateReveal, msgId, revealedLen, text.length, isActivelyTyping, isTypingCode]);

  useEffect(() => {
    if (!animateReveal) return;
    return () => {
      onRevealProgressRef.current?.(msgId, targetTextRef.current.length, targetTextRef.current.length, false, false);
    };
  }, [animateReveal, msgId]);

  const handleCopyTextBlock = (blockKey: string, content: string) => {
    onCopy(blockKey, content);
    setCopiedBlockKey(blockKey);
    window.setTimeout(() => {
      setCopiedBlockKey((prev) => (prev === blockKey ? null : prev));
    }, 1600);
  };

  if (segments.length === 0) {
    if (!isActivelyTyping) return null;
    return (
      <div
        data-streaming-active="true"
        data-revealed-len={revealedLen}
        className="relative w-fit max-w-full px-4 py-3 rounded-lg backdrop-blur-sm bg-[#04080f]/92 border border-slate-800/85 border-l-2 border-l-[#00f0ff]/90 shadow-[0_8px_24px_rgba(0,0,0,0.7),inset_0_1px_0_rgba(0,240,255,0.06)]"
      >
        <span className="chat-hud-cursor" aria-hidden="true">▍</span>
      </div>
    );
  }

  return (
    <>
      {segments.map((seg, idx) => {
        const isLast = idx === segments.length - 1;
        if (seg.kind === 'code') {
          return (
            <div
              key={`${msgId}-code-${idx}`}
              data-streaming-active={isLast && isActivelyTyping ? 'true' : 'false'}
              data-revealed-len={revealedLen}
              className="w-full max-w-full"
            >
              <CollapsibleCode
                language={seg.language}
                codeString={seg.content}
                onCopy={onCopy}
                msgId={`${msgId}-b${idx}`}
                standalone
                isStreaming={isLast && isActivelyTyping}
              />
            </div>
          );
        }
        if (seg.kind === 'image') {
          return (
            <CollapsibleImage
              key={`${msgId}-img-${idx}`}
              src={seg.src}
              alt={seg.alt}
              onLightbox={onLightbox}
              onShare={onCopyImage}
              onDownload={onDownloadImage}
            />
          );
        }
        const blockKey = `${msgId}-txt-${idx}`;
        const isCopied = copiedBlockKey === blockKey;
        const normalized = normalizeMarkdownForDisplay(seg.content, isLast && isActivelyTyping);
        return (
          <div
            key={blockKey}
            className="group/textblock relative w-fit max-w-full px-4 py-3 rounded-lg backdrop-blur-sm bg-[#04080f]/92 border border-slate-800/85 border-l-2 border-l-[#00f0ff]/90 shadow-[0_8px_24px_rgba(0,0,0,0.7),inset_0_1px_0_rgba(0,240,255,0.06)] text-left"
          >
            <span className="pointer-events-none absolute top-0 right-0 h-2 w-2 border-t border-r border-[#00f0ff]/40" aria-hidden="true" />
            <span className="pointer-events-none absolute bottom-0 right-0 h-2 w-2 border-b border-r border-[#00f0ff]/40" aria-hidden="true" />
            <div className="markdown-body text-[15px] leading-[1.74] text-[#e2f1ff] max-w-none pr-6">
              <ReactMarkdown
                remarkPlugins={[remarkGfm, remarkMath, remarkBreaks]}
                rehypePlugins={[rehypeKatex]}
                components={components}
                skipHtml
                urlTransform={defaultUrlTransform}
              >
                {normalized}
              </ReactMarkdown>
              {isLast && isActivelyTyping && (
                <span className="chat-hud-cursor" aria-hidden="true">▍</span>
              )}
            </div>
            {!isActivelyTyping && (
              <button
                type="button"
                onClick={() => handleCopyTextBlock(blockKey, seg.content)}
                className={`absolute top-2 right-2 p-1 rounded-md border transition-all duration-200 ${
                  isCopied
                    ? 'opacity-100 text-[#00ff88] bg-[#03120c] border-[#00ff88]/45'
                    : 'opacity-0 group-hover/textblock:opacity-100 focus:opacity-100 bg-[#020408]/90 border-slate-800/90 text-[#64748b] hover:text-[#00f0ff] hover:border-[#00f0ff]/45'
                }`}
                title={isCopied ? 'Copied text!' : 'Copy text'}
                aria-label="Copy text"
              >
                {isCopied ? <Check size={12} /> : <Copy size={12} />}
              </button>
            )}
          </div>
        );
      })}
    </>
  );
});
AssistantSegmentedBlocks.displayName = 'AssistantSegmentedBlocks';

// ============================================================================
// INTERACTIVE CODE BLOCK — Preview, Edit, Copy, Download, Share + Expand Modal
// ============================================================================
const CollapsibleCode: React.FC<{
  language: string;
  codeString: string;
  onCopy: (id: string, text: string) => void;
  msgId: string;
  standalone?: boolean;
  isStreaming?: boolean;
}> = ({ language, codeString, onCopy, msgId, standalone = false, isStreaming = false }) => {
  const [collapsed, setCollapsed] = useState(false);
  const [showPreview, setShowPreview] = useState(false);
  const [expandedModal, setExpandedModal] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editedCode, setEditedCode] = useState(codeString);
  const [draftCode, setDraftCode] = useState(codeString);
  const [hasCustomEdit, setHasCustomEdit] = useState(false);
  const [copiedLocal, setCopiedLocal] = useState(false);
  const [sharedLocal, setSharedLocal] = useState(false);
  const iframeRef = useRef<HTMLIFrameElement>(null);

  useEffect(() => {
    if (!hasCustomEdit) {
      setEditedCode(codeString);
      setDraftCode(codeString);
    }
  }, [codeString, hasCustomEdit]);

  const activeCode = hasCustomEdit ? editedCode : codeString;
  const lineCount = activeCode.split('\n').length;
  const lang = (language || 'text').toLowerCase();
  const isPreviewable = [
    'html', 'htm', 'css', 'javascript', 'js', 'jsx', 'tsx', 'typescript', 'ts', 'svg', 'markdown', 'md',
  ].includes(lang);

  const buildPreviewHTML = () => {
    if (lang === 'html' || lang === 'htm') {
      if (activeCode.includes('<html') || activeCode.includes('<!DOCTYPE') || activeCode.includes('<!doctype')) {
        return activeCode;
      }
      return `<!DOCTYPE html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0;padding:16px;font-family:system-ui,-apple-system,sans-serif;background:#fff;color:#111;}</style></head><body>${activeCode}</body></html>`;
    }
    if (lang === 'css') {
      return `<!DOCTYPE html><html><head><meta charset="utf-8"><style>${activeCode}</style></head><body><div class="preview"><h1>CSS Preview</h1><p>This is a paragraph with the applied styles.</p><button>Button</button><a href="#">Link</a><ul><li>Item 1</li><li>Item 2</li></ul></div></body></html>`;
    }
    if (['javascript', 'js', 'jsx', 'tsx', 'typescript', 'ts'].includes(lang)) {
      const safeScript = activeCode.replace(/<\/script/gi, '<\\/script');
      return `<!DOCTYPE html><html><head><meta charset="utf-8"><style>body{margin:0;padding:16px;font-family:'JetBrains Mono',monospace;background:#0d0d0d;color:#e0e0e0;font-size:13px;} .log-line{padding:2px 0;border-bottom:1px solid #1a1a1a;white-space:pre-wrap;} .log-error{color:#f38ba8;} .log-warn{color:#febc2e;}</style></head><body><div id="output"></div><script>
const _out=document.getElementById('output');
const _log=(t,c)=>{const d=document.createElement('div');d.className='log-line'+(c?' log-'+c:'');d.textContent=typeof t==='object'?JSON.stringify(t,null,2):String(t);_out.appendChild(d);};
const origLog=console.log,origErr=console.error,origWarn=console.warn;
console.log=(...a)=>{a.forEach(x=>_log(x));origLog(...a);};
console.error=(...a)=>{a.forEach(x=>_log(x,'error'));origErr(...a);};
console.warn=(...a)=>{a.forEach(x=>_log(x,'warn'));origWarn(...a);};
window.onerror=(m)=>{_log('Error: '+m,'error');};
try{${safeScript}}catch(e){_log('Error: '+e.message,'error');}
</script></body></html>`;
    }
    if (lang === 'svg') {
      return `<!DOCTYPE html><html><head><meta charset="utf-8"><style>body{margin:0;padding:16px;background:#fff;display:flex;align-items:center;justify-content:center;min-height:100vh;}</style></head><body>${activeCode}</body></html>`;
    }
    if (lang === 'markdown' || lang === 'md') {
      return renderSafeMarkdownPreviewHtml(activeCode);
    }
    return '';
  };

  const handleCopyCode = async (e: React.MouseEvent) => {
    e.stopPropagation();
    onCopy(`${msgId}-code-${lang}`, activeCode);
    try {
      await navigator.clipboard.writeText(activeCode);
    } catch {
      // Handled via parent copy helper
    }
    setCopiedLocal(true);
    window.setTimeout(() => setCopiedLocal(false), 1600);
  };

  const handleDownloadCode = (e: React.MouseEvent) => {
    e.stopPropagation();
    const ext = getExtensionForLanguage(lang);
    const filename = `snippet-${Date.now()}.${ext}`;
    const blob = new Blob([activeCode], { type: 'text/plain;charset=utf-8' });
    const objectUrl = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = objectUrl;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1500);
  };

  const handleShareCode = async (e: React.MouseEvent) => {
    e.stopPropagation();
    const formatted = `\`\`\`${lang}\n${activeCode}\n\`\`\``;
    if (navigator.share) {
      try {
        await navigator.share({ title: `${lang.toUpperCase()} snippet`, text: formatted });
        setSharedLocal(true);
        window.setTimeout(() => setSharedLocal(false), 1600);
        return;
      } catch {
        // User cancelled or share unsupported — fall through to clipboard
      }
    }
    try {
      await navigator.clipboard.writeText(formatted);
      setSharedLocal(true);
      window.setTimeout(() => setSharedLocal(false), 1600);
      const { toast } = await import('./Toast');
      toast.success('Copied Snippet', 'Formatted code block copied for sharing.');
    } catch {
      const { toast } = await import('./Toast');
      toast.error('Share Failed', 'Clipboard access was blocked by the browser.');
    }
  };

  const handleToggleEdit = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!isEditing) {
      setDraftCode(activeCode);
      setIsEditing(true);
      setShowPreview(false);
      setCollapsed(false);
    } else {
      setIsEditing(false);
    }
  };

  const handleSaveEdit = () => {
    setEditedCode(draftCode);
    setHasCustomEdit(draftCode !== codeString);
    setIsEditing(false);
  };

  const handleResetEdit = () => {
    setEditedCode(codeString);
    setDraftCode(codeString);
    setHasCustomEdit(false);
    setIsEditing(false);
  };

  return (
    <div className={`relative w-full max-w-full ${standalone ? 'my-0' : 'my-3'} rounded-xl overflow-hidden bg-[#03060c] border border-[#00f0ff]/32 shadow-[inset_0_0_0_1px_rgba(0,240,255,0.06),0_12px_36px_rgba(0,0,0,0.88)]`}>
      {/* Static electric cyan-to-violet-to-emerald wire hairline */}
      <div className="h-[1px] w-full bg-gradient-to-r from-[#00f0ff]/80 via-violet-400/55 to-[#00ff88]/70" aria-hidden="true" />
      {/* Corner reticle brackets */}
      <span className="pointer-events-none absolute top-[1px] left-0 h-2.5 w-2.5 border-t border-l border-[#00f0ff]/80 z-10" aria-hidden="true" />
      <span className="pointer-events-none absolute top-[1px] right-0 h-2.5 w-2.5 border-t border-r border-violet-400/75 z-10" aria-hidden="true" />
      <span className="pointer-events-none absolute bottom-0 left-0 h-2.5 w-2.5 border-b border-l border-[#00f0ff]/60 z-10" aria-hidden="true" />
      <span className="pointer-events-none absolute bottom-0 right-0 h-2.5 w-2.5 border-b border-r border-[#00ff88]/65 z-10" aria-hidden="true" />
      {/* Header Bar */}
      <div
        className="flex items-center justify-between gap-2 flex-wrap px-3 py-2 bg-[#020408] border-b border-slate-800/85 cursor-pointer select-none hover:bg-[#050b12] transition-colors"
        onClick={() => setCollapsed(!collapsed)}
      >
        <div className="flex items-center gap-2 min-w-0">
          <ChevronRight
            size={14}
            className={`text-[#64748b] transition-transform duration-200 shrink-0 ${collapsed ? '' : 'rotate-90'}`}
          />
          <div className="hidden sm:flex items-center gap-1" aria-hidden="true">
            <span className="w-1.5 h-3 rounded-[1px] bg-[#00f0ff]/80" />
            <span className="w-1.5 h-2.5 rounded-[1px] bg-violet-400/70" />
            <span className="w-1.5 h-2 rounded-[1px] bg-[#00ff88]/75" />
          </div>
          <span className="text-[10px] font-mono font-bold tracking-[0.15em] text-[#00f0ff] bg-[#031018] border border-[#00f0ff]/30 px-2 py-0.5 rounded uppercase">
            {lang || 'CODE'}
          </span>
          <span className="text-[10px] font-mono text-[#64748b] tabular-nums">{lineCount} LN</span>
          {hasCustomEdit && (
            <span className="text-[9px] font-mono uppercase tracking-wider text-[#ffaa00] bg-[#120c02] border border-[#ffaa00]/40 px-1.5 py-0.5 rounded">
              EDITED
            </span>
          )}
        </div>

        <div className="flex items-center gap-1 flex-wrap" onClick={(e) => e.stopPropagation()}>
          {isPreviewable && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setShowPreview((p) => !p);
                setIsEditing(false);
                setCollapsed(false);
              }}
              className={`flex items-center gap-1 text-[10.5px] font-mono tracking-wide border transition-all duration-200 px-2 py-1 rounded-md ${
                showPreview
                  ? 'text-[#00ff88] bg-[#03120c] border-[#00ff88]/50 shadow-[0_0_8px_rgba(0,255,136,0.16)]'
                  : 'text-[#00ff88]/85 border-slate-800 bg-[#03060b] hover:text-[#00ff88] hover:border-[#00ff88]/45 hover:bg-[#03120c]'
              }`}
              title={showPreview ? 'Show code' : 'Live sandboxed preview'}
            >
              {showPreview ? <FileCode size={11} /> : <Eye size={11} />}
              <span>{showPreview ? 'Code' : 'Preview'}</span>
            </button>
          )}
          <button
            type="button"
            onClick={handleToggleEdit}
            className={`flex items-center gap-1 text-[10.5px] font-mono border transition-all duration-200 px-2 py-1 rounded-md ${
              isEditing
                ? 'text-[#ffaa00] bg-[#120c02] border-[#ffaa00]/50'
                : 'text-slate-400 hover:text-[#ffaa00] border-transparent hover:border-[#ffaa00]/35 hover:bg-[#120c02]'
            }`}
            title={isEditing ? 'Close editor' : 'Edit code inline'}
          >
            <Pencil size={11} />
            <span>Edit</span>
          </button>
          <button
            type="button"
            onClick={handleCopyCode}
            className={`flex items-center gap-1 text-[10.5px] font-mono border transition-all duration-200 px-2 py-1 rounded-md ${
              copiedLocal
                ? 'text-[#00ff88] bg-[#03120c] border-[#00ff88]/45'
                : 'text-slate-400 hover:text-[#00f0ff] border-transparent hover:border-[#00f0ff]/35 hover:bg-[#031018]'
            }`}
            title="Copy code"
          >
            {copiedLocal ? <Check size={11} /> : <Copy size={11} />}
            <span>{copiedLocal ? 'Copied!' : 'Copy'}</span>
          </button>
          <button
            type="button"
            onClick={handleDownloadCode}
            className="flex items-center gap-1 text-[10.5px] font-mono text-slate-400 hover:text-[#00ff88] border border-transparent hover:border-[#00ff88]/35 hover:bg-[#03120c] transition-all duration-200 px-2 py-1 rounded-md"
            title={`Download .${getExtensionForLanguage(lang)} file`}
          >
            <Download size={11} />
            <span className="hidden sm:inline">Download</span>
          </button>
          <button
            type="button"
            onClick={handleShareCode}
            className={`flex items-center gap-1 text-[10.5px] font-mono border transition-all duration-200 px-2 py-1 rounded-md ${
              sharedLocal
                ? 'text-violet-300 bg-[#10071a] border-violet-400/45'
                : 'text-slate-400 hover:text-violet-300 border-transparent hover:border-violet-400/35 hover:bg-[#10071a]'
            }`}
            title="Share code snippet"
          >
            {sharedLocal ? <Check size={11} /> : <Share2 size={11} />}
            <span className="hidden sm:inline">{sharedLocal ? 'Shared!' : 'Share'}</span>
          </button>
        </div>
      </div>

      {/* Inline Editor */}
      {!collapsed && isEditing && (
        <div className="bg-[#020408] p-3 space-y-2.5">
          <textarea
            value={draftCode}
            onChange={(e) => setDraftCode(e.target.value)}
            spellCheck={false}
            rows={Math.min(22, Math.max(6, draftCode.split('\n').length + 1))}
            className="w-full rounded-lg bg-[#03060c] border border-slate-700/85 focus:border-[#00f0ff]/60 focus:outline-none p-3 font-mono text-[12.5px] leading-relaxed text-[#e2e8f0] resize-y"
            aria-label={`Edit ${lang} code`}
          />
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <span className="font-mono text-[10px] text-[#64748b]">
              Edits stay local in this card and feed Preview, Copy, Download, and Share.
            </span>
            <div className="flex items-center gap-1.5">
              {hasCustomEdit && (
                <button
                  type="button"
                  onClick={handleResetEdit}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-slate-700 text-[#94a3b8] hover:text-white font-mono text-[10px] transition-colors"
                >
                  <RotateCcw size={10} /> Reset
                </button>
              )}
              <button
                type="button"
                onClick={() => setIsEditing(false)}
                className="px-2.5 py-1 rounded border border-slate-700 text-[#94a3b8] hover:text-white font-mono text-[10px] transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSaveEdit}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-[#00f0ff]/55 bg-[#031018] text-[#00f0ff] hover:bg-[#062030] font-mono text-[10px] font-bold transition-colors"
              >
                <Save size={10} /> Apply
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Code view — lightweight 60fps line-numbered stream while typing, full Prism highlight once complete */}
      {!collapsed && !showPreview && !isEditing && (
        isStreaming ? (
          <div
            data-code-streaming="true"
            className="bg-[#020408] overflow-x-auto custom-scrollbar"
            style={{
              padding: '1.15rem 1.25rem',
              fontSize: '13px',
              lineHeight: '1.6',
              fontFamily: '"JetBrains Mono", "Fira Code", "SF Mono", Consolas, monospace',
            }}
          >
            <pre className="m-0 text-[#e2f1ff] whitespace-pre">
              {activeCode.split('\n').map((lineText, idx, arr) => (
                <div key={idx} className="flex">
                  <span
                    className="select-none text-right pr-4 mr-4 border-r border-slate-800/85 text-[#334155] shrink-0"
                    style={{ minWidth: '3em' }}
                    aria-hidden="true"
                  >
                    {idx + 1}
                  </span>
                  <code className="flex-1">
                    {lineText}
                    {idx === arr.length - 1 && (
                      <span className="chat-hud-cursor ml-0.5" aria-hidden="true">▍</span>
                    )}
                  </code>
                </div>
              ))}
            </pre>
          </div>
        ) : (
          <SyntaxHighlighter
            style={oneDark}
            language={lang || 'text'}
            PreTag="div"
            showLineNumbers={true}
            lineNumberStyle={{
              minWidth: '3em',
              paddingRight: '1em',
              color: '#334155',
              textAlign: 'right',
              userSelect: 'none',
              borderRight: '1px solid rgba(30, 41, 59, 0.85)',
              marginRight: '1em',
            }}
            customStyle={{
              margin: 0,
              padding: '1.15rem 1.25rem',
              maxWidth: '100%',
              overflowX: 'auto',
              background: '#020408',
              fontSize: '13px',
              lineHeight: '1.6',
              fontFamily: '"JetBrains Mono", "Fira Code", "SF Mono", Consolas, monospace',
            }}
            codeTagProps={{
              style: { fontFamily: '"JetBrains Mono", "Fira Code", "SF Mono", Consolas, monospace' },
            }}
          >
            {activeCode}
          </SyntaxHighlighter>
        )
      )}

      {/* Live Preview — strictly isolated sandbox="allow-scripts" (no allow-same-origin) */}
      {showPreview && !collapsed && (
        <div className="relative">
          <div className="flex items-center justify-between px-3 py-1.5 bg-[#020408] border-b border-slate-800/85">
            <span className="text-[10px] font-mono uppercase tracking-[0.16em] text-[#00ff88] flex items-center gap-1.5">
              <span className="relative flex h-2 w-2 items-center justify-center">
                <span className="absolute inline-flex h-full w-full rounded-full bg-[#00ff88] opacity-65 animate-ping" />
                <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-[#00ff88]" />
              </span>
              Sandboxed Preview
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setExpandedModal(true)}
                className="text-[10px] font-mono text-slate-400 hover:text-[#00f0ff] flex items-center gap-1 px-2 py-0.5 rounded border border-slate-800 hover:border-[#00f0ff]/40 hover:bg-[#031018] transition-colors"
                title="Expand preview"
              >
                <Maximize2 size={10} /> Expand
              </button>
              <button
                type="button"
                onClick={() => setShowPreview(false)}
                className="text-[10px] font-mono text-slate-400 hover:text-[#00f0ff] flex items-center gap-1 px-2 py-0.5 rounded border border-slate-800 hover:border-[#00f0ff]/40 hover:bg-[#031018] transition-colors"
              >
                <FileCode size={10} /> Show Code
              </button>
            </div>
          </div>
          <iframe
            ref={iframeRef}
            srcDoc={buildPreviewHTML()}
            sandbox="allow-scripts"
            className={`w-full border-0 ${lang === 'markdown' || lang === 'md' ? 'bg-[#03060c]' : 'bg-white'}`}
            style={{ minHeight: '220px', maxHeight: '520px', height: '320px' }}
            title="Sandboxed Code Preview"
          />
        </div>
      )}

      {/* Expanded Preview Modal */}
      {expandedModal && (
        <div
          className="fixed inset-0 z-[9999] bg-black/85 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setExpandedModal(false)}
        >
          <div
            className="w-full max-w-5xl h-[82vh] rounded-xl overflow-hidden bg-[#020408] border border-[#00f0ff]/45 shadow-[0_24px_64px_rgba(0,0,0,0.95)] flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-4 py-2.5 border-b border-slate-800 bg-[#03060c]">
              <span className="font-mono text-[11px] font-bold uppercase tracking-[0.16em] text-[#00f0ff]">
                {lang.toUpperCase()} // Isolated Sandbox Preview
              </span>
              <button
                type="button"
                onClick={() => setExpandedModal(false)}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-slate-700 hover:border-[#00f0ff]/50 text-slate-300 hover:text-white font-mono text-[10px]"
              >
                <Minimize2 size={11} /> Close
              </button>
            </div>
            <iframe
              srcDoc={buildPreviewHTML()}
              sandbox="allow-scripts"
              className={`w-full flex-1 border-0 ${lang === 'markdown' || lang === 'md' ? 'bg-[#03060c]' : 'bg-white'}`}
              title="Expanded Sandboxed Code Preview"
            />
          </div>
        </div>
      )}
    </div>
  );
};

// ============================================================================
// COLLAPSIBLE IMAGE — Independent fit-content card sized tightly to the image
// ============================================================================
const CollapsibleImage: React.FC<{
  src: string;
  alt: string;
  onLightbox: (src: string) => void;
  onShare: (src: string) => void;
  onDownload: (src: string) => void;
}> = ({ src, alt, onLightbox, onShare, onDownload }) => {
  const [collapsed, setCollapsed] = useState(false);
  const [copiedImg, setCopiedImg] = useState(false);
  const isGeneratedImage = alt === 'Generated Image';

  const handleCopyClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    onShare(src);
    setCopiedImg(true);
    window.setTimeout(() => setCopiedImg(false), 1600);
  };

  return (
    <div
      className="relative rounded-xl overflow-hidden bg-[#03060c] border border-[#00f0ff]/30 shadow-[0_12px_32px_rgba(0,0,0,0.85)]"
      style={{ width: 'fit-content', maxWidth: 'min(100%, 420px)' }}
    >
      <div className="h-[1px] w-full bg-gradient-to-r from-[#00f0ff]/75 via-violet-400/55 to-[#00ff88]/70" aria-hidden="true" />
      <span className="pointer-events-none absolute top-[1px] left-0 h-2 w-2 border-t border-l border-[#00f0ff]/75 z-10" aria-hidden="true" />
      <span className="pointer-events-none absolute top-[1px] right-0 h-2 w-2 border-t border-r border-violet-400/65 z-10" aria-hidden="true" />
      {/* Header — strictly sized to the image card width */}
      <div
        className="flex items-center justify-between gap-3 px-3 py-2 bg-[#020408] border-b border-slate-800/85 cursor-pointer select-none hover:bg-[#050b12] transition-colors"
        onClick={() => setCollapsed(!collapsed)}
      >
        <div className="flex items-center gap-2 min-w-0">
          <ChevronRight
            size={14}
            className={`text-[#64748b] transition-transform duration-200 shrink-0 ${collapsed ? '' : 'rotate-90'}`}
          />
          <ImageIcon size={13} className="text-violet-400 shrink-0" />
          <span className="text-[11px] font-mono tracking-wide text-[#e2e8f0] truncate">
            {isGeneratedImage ? 'AI_GENERATED_IMAGE' : (alt || 'IMAGE_ASSET')}
          </span>
        </div>
        <div className="flex items-center gap-1 shrink-0" onClick={(e) => e.stopPropagation()}>
          <button
            type="button"
            onClick={(e) => { e.stopPropagation(); onLightbox(src); }}
            className="p-1.5 text-[#64748b] hover:text-[#00f0ff] hover:bg-[#031018] border border-transparent hover:border-[#00f0ff]/35 rounded-md transition-all"
            title="Open / Expand"
            aria-label="Open image full size"
          >
            <ExternalLink size={12} />
          </button>
          <button
            type="button"
            onClick={handleCopyClick}
            className={`inline-flex items-center gap-1 px-1.5 py-1 border rounded-md text-[10px] font-mono transition-all ${
              copiedImg
                ? 'text-[#00ff88] bg-[#03120c] border-[#00ff88]/45'
                : 'text-[#64748b] hover:text-violet-300 hover:bg-[#0c0614] border-transparent hover:border-violet-400/35'
            }`}
            title="Copy Image"
            aria-label="Copy image"
          >
            {copiedImg ? <Check size={11} /> : <Copy size={11} />}
            <span className="hidden sm:inline">{copiedImg ? 'Copied' : 'Copy'}</span>
          </button>
          <button
            type="button"
            onClick={(e) => { e.stopPropagation(); onDownload(src); }}
            className="p-1.5 text-[#64748b] hover:text-[#00ff88] hover:bg-[#03120c] border border-transparent hover:border-[#00ff88]/35 rounded-md transition-all"
            title="Download Image"
            aria-label="Download image"
          >
            <Download size={12} />
          </button>
        </div>
      </div>
      {/* Image content — hugs the image tightly with zero dead space */}
      {!collapsed && (
        <div className="relative group/imgbox bg-[#020408]">
          <img
            src={src}
            alt={alt || 'Image'}
            onClick={() => onLightbox(src)}
            className="block max-w-full h-auto cursor-zoom-in transition-opacity duration-200"
            style={{ display: 'block', maxWidth: 'min(100%, 420px)', height: 'auto' }}
            loading="lazy"
          />
          {/* Hover overlay */}
          <div className="absolute inset-0 bg-[#020408]/75 backdrop-blur-[1px] opacity-0 group-hover/imgbox:opacity-100 transition-opacity duration-200 flex items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => onLightbox(src)}
              className="p-2.5 bg-[#03060c] hover:bg-[#05141f] border border-[#00f0ff]/45 rounded-lg transition-all text-[#00f0ff]"
              title="Open / Expand"
            >
              <ExternalLink size={17} />
            </button>
            <button
              type="button"
              onClick={handleCopyClick}
              className="p-2.5 bg-[#03060c] hover:bg-[#10071a] border border-violet-400/45 rounded-lg transition-all text-violet-300"
              title="Copy Image"
            >
              {copiedImg ? <Check size={17} className="text-[#00ff88]" /> : <Copy size={17} />}
            </button>
            <button
              type="button"
              onClick={() => onDownload(src)}
              className="p-2.5 bg-[#03060c] hover:bg-[#04170f] border border-[#00ff88]/45 rounded-lg transition-all text-[#00ff88]"
              title="Download Image"
            >
              <Download size={17} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

// ============================================================================
// LINK PREVIEW CARD — fetches OG metadata and shows rich preview + inline browser
// ============================================================================
const LinkPreviewCard: React.FC<{
  href: string;
  children: React.ReactNode;
}> = ({ href, children }) => {
  type LinkPreview = {
    title: string; description: string; image: string; siteName: string; favicon: string; domain: string;
  };
  const [preview, setPreview] = useState<LinkPreview | null>(null);
  const [loading, setLoading] = useState(true);
  const [collapsed, setCollapsed] = useState(false);
  const [showEmbed, setShowEmbed] = useState(false);
  const [iframeLoading, setIframeLoading] = useState(false);
  const fetchedRef = useRef(false);

  // Detect if URL points to an image/video/binary — skip preview for those
  const isMediaUrl = (url: string) => {
    const lower = url.toLowerCase();
    const mediaExts = ['.png', '.jpg', '.jpeg', '.gif', '.webp', '.svg', '.bmp', '.ico', '.mp4', '.webm', '.mov', '.avi', '.mp3', '.wav', '.ogg', '.pdf'];
    if (mediaExts.some(ext => lower.split('?')[0].endsWith(ext))) return true;
    // Azure blob / DALL-E URLs
    if (lower.includes('blob.core.windows.net') && lower.includes('image')) return true;
    if (lower.includes('oaidalleapi')) return true;
    // Data URIs
    if (lower.startsWith('data:')) return true;
    return false;
  };

  const handleLinkClick = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setShowEmbed(true);
    setIframeLoading(true);
  };

  useEffect(() => {
    if (fetchedRef.current) return;
    fetchedRef.current = true;

    // Only fetch preview for http(s) links that are NOT media files
    if (!href || (!href.startsWith('http://') && !href.startsWith('https://')) || isMediaUrl(href)) {
      setLoading(false);
      return;
    }

    const controller = new AbortController();
    fetch(`/api/agents/tools/link-preview?url=${encodeURIComponent(href)}`, { signal: controller.signal })
      .then(r => r.json() as Promise<{ success?: boolean; data?: Partial<LinkPreview> }>)
      .then(result => {
        const data = result.data;
        if (result.success && typeof data?.title === 'string') {
          setPreview({
            title: data.title,
            description: data.description || '',
            image: data.image || '',
            siteName: data.siteName || '',
            favicon: data.favicon || '',
            domain: data.domain || '',
          });
        }
        setLoading(false);
      })
      .catch(() => setLoading(false));

    return () => controller.abort();
  }, [href]);

  // Inline embedded browser view
  const EmbeddedBrowser = () => (
    <span className="relative block mt-2 rounded-xl overflow-hidden border border-slate-800/90 bg-[#03060c] shadow-[0_14px_40px_rgba(0,0,0,0.88)]">
      <span className="pointer-events-none absolute top-0 left-0 h-2.5 w-2.5 border-t border-l border-[#00f0ff]/60 z-10" aria-hidden="true" />
      <span className="pointer-events-none absolute top-0 right-0 h-2.5 w-2.5 border-t border-r border-violet-400/55 z-10" aria-hidden="true" />
      {/* Browser toolbar */}
      <span className="flex items-center gap-2 px-3 py-2 bg-[#020408] border-b border-slate-800/85">
        <span className="flex items-center gap-1" aria-hidden="true">
          <span className="w-1.5 h-2.5 rounded-[1px] bg-[#00f0ff]/80" />
          <span className="w-1.5 h-2 rounded-[1px] bg-violet-400/70" />
          <span className="w-1.5 h-1.5 rounded-[1px] bg-[#00ff88]/75" />
        </span>
        {/* URL bar */}
        <span className="flex-1 flex items-center gap-2 px-3 py-1 bg-[#04070d] rounded-md border border-slate-800 text-[11px] text-slate-300 truncate font-mono">
          <Globe size={10} className="text-[#00f0ff]/80 flex-shrink-0" />
          {href}
        </span>
        {/* Actions */}
        <button
          onClick={() => window.open(href, '_blank', 'noopener,noreferrer')}
          className="p-1 rounded border border-transparent hover:border-[#00f0ff]/35 hover:bg-[#031018] text-[#64748b] hover:text-[#00f0ff] transition-colors"
          title="Open in new tab"
        >
          <ExternalLink size={13} />
        </button>
        <button
          onClick={() => { setShowEmbed(false); setIframeLoading(false); }}
          className="p-1 rounded border border-transparent hover:border-red-500/35 hover:bg-[#140507] text-[#64748b] hover:text-red-400 transition-colors"
          title="Close browser"
        >
          <X size={13} />
        </button>
      </span>
      {/* Loading indicator */}
      {iframeLoading && (
        <span className="relative overflow-hidden flex items-center justify-center gap-2 py-3 bg-[#020408]">
          <span className="chat-hud-shimmer pointer-events-none absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-[#00f0ff]/12 to-transparent" aria-hidden="true" />
          <Loader2 size={14} className="animate-spin text-[#00f0ff]" />
          <span className="text-[11px] font-mono text-[#64748b]">ESTABLISHING_LINK...</span>
        </span>
      )}
      {/* Iframe */}
      <iframe
        src={href}
        className="w-full bg-white"
        style={{ height: '400px', display: iframeLoading ? 'none' : 'block' }}
        sandbox="allow-scripts allow-popups allow-popups-to-escape-sandbox"
        onLoad={() => setIframeLoading(false)}
        title={preview?.title || href}
      />
    </span>
  );

  // No preview data — render as styled link with inline browser on click
  if (!loading && !preview) {
    return (
      <span className="inline">
        <a
          href={href}
          onClick={handleLinkClick}
          className="text-cyan-400 hover:text-cyan-300 underline decoration-cyan-400/30 underline-offset-2 hover:decoration-cyan-400 transition-all cursor-pointer"
        >
          {children}
          <Globe size={12} className="inline ml-1 opacity-50" />
        </a>
        {showEmbed && <EmbeddedBrowser />}
      </span>
    );
  }

  return (
    <span className="block my-3">
      {/* Inline link text */}
      <a
        href={href}
        onClick={handleLinkClick}
        className="text-cyan-400 hover:text-cyan-300 underline decoration-cyan-400/30 underline-offset-2 hover:decoration-cyan-400 transition-all cursor-pointer"
      >
        {children}
        <Globe size={12} className="inline ml-1 opacity-50" />
      </a>
      {/* Embedded browser view */}
      {showEmbed && <EmbeddedBrowser />}
      {/* Preview card — only show when embed is closed */}
      {!showEmbed && (
        <>
          {loading ? (
            <span className="relative overflow-hidden flex items-center gap-2 mt-2 px-3 py-2 bg-[#03060c] border border-slate-800/90 rounded-lg">
              <span className="chat-hud-shimmer pointer-events-none absolute inset-y-0 left-0 w-1/2 bg-gradient-to-r from-transparent via-[#00f0ff]/12 to-transparent" aria-hidden="true" />
              <Loader2 size={12} className="animate-spin text-[#00f0ff] relative" />
              <span className="text-[10px] font-mono tracking-wider text-[#64748b] relative">RESOLVING_PREVIEW...</span>
            </span>
          ) : preview ? (
            <span className="relative block mt-2 rounded-xl overflow-hidden border border-slate-800/90 bg-[#03060c] hover:border-violet-500/45 hover:shadow-[0_0_16px_rgba(168,85,247,0.12)] transition-all shadow-[0_10px_28px_rgba(0,0,0,0.82)]">
              <span className="pointer-events-none absolute top-0 left-0 h-2 w-2 border-t border-l border-[#00f0ff]/55 z-10" aria-hidden="true" />
              <span className="pointer-events-none absolute top-0 right-0 h-2 w-2 border-t border-r border-violet-400/55 z-10" aria-hidden="true" />
              {/* Card header — clickable */}
              <span
                className="flex items-center gap-2 px-3 py-2 bg-[#020408] border-b border-slate-800/85 cursor-pointer select-none hover:bg-[#050b12] transition-colors"
                onClick={() => setCollapsed(!collapsed)}
              >
                <ChevronRight
                  size={12}
                  className={`text-[#64748b] transition-transform duration-200 ${collapsed ? '' : 'rotate-90'}`}
                />
                {preview.favicon && (
                  <img src={preview.favicon} alt="" className="w-4 h-4 rounded-sm" loading="lazy" />
                )}
                <span className="text-[10px] font-mono tracking-wide text-[#00f0ff]/80 truncate">{preview.domain}</span>
              </span>
              {/* Card body — collapsible, opens inline browser on click */}
              {!collapsed && (
                <span
                  onClick={handleLinkClick}
                  className="flex gap-3 p-3 no-underline hover:bg-[#050b12] transition-colors cursor-pointer"
                >
                  <span className="flex-1 min-w-0">
                    <span className="block text-sm font-medium text-[#e2e8f0] truncate">{preview.title}</span>
                    {preview.description && (
                      <span className="block text-xs text-[#64748b] mt-1 line-clamp-2">{preview.description}</span>
                    )}
                  </span>
                  {preview.image && (
                    <img
                      src={preview.image}
                      alt=""
                      className="w-20 h-20 object-cover rounded-lg border border-slate-800 flex-shrink-0 bg-[#020408]"
                      loading="lazy"
                      onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }}
                    />
                  )}
                </span>
              )}
            </span>
          ) : null}
        </>
      )}
    </span>
  );
};

type MessageErrorInfo = {
  code: string;
  tone: 'amber' | 'red';
  detail: string;
};

function sanitizeFriendlyChatError(raw: string, fallback: string): string {
  const cleaned = raw.replace(/^(?:MISSING_ENV:|UNAVAILABLE:|LIVE_API_ERROR:|❌\s*Error:)\s*/i, '').trim();
  if (!cleaned) return fallback;
  if (/OPENAI|GEMINI|CLAUDE|ANTHROPIC|RUNWAY|LUMA|FAL_KEY|API_KEY|Cloudflare|MISSING_ENV|LIVE_API_ERROR|HTTP\s+\d|status\s+\d|upstream|provider/i.test(cleaned)) {
    return fallback;
  }
  return cleaned;
}

function getMessageErrorInfo(msg: Message): MessageErrorInfo | null {
  if (msg.sender !== 'AGENT') return null;
  const trimmed = msg.text.trim();
  if (msg.dataMode === 'missing_env' || trimmed.startsWith('MISSING_ENV:')) {
    return {
      code: 'Service Unavailable',
      tone: 'amber',
      detail: 'This feature is temporarily unavailable. Please try again shortly.',
    };
  }
  if (msg.dataMode === 'unavailable' || trimmed.startsWith('UNAVAILABLE:')) {
    return {
      code: 'Temporarily Unavailable',
      tone: 'red',
      detail: sanitizeFriendlyChatError(
        trimmed,
        'This feature is temporarily unavailable. Please try again shortly.',
      ),
    };
  }
  if (trimmed.startsWith('❌ Error:') || trimmed.startsWith('LIVE_API_ERROR:')) {
    return {
      code: 'Request Issue',
      tone: 'red',
      detail: sanitizeFriendlyChatError(
        trimmed,
        'Something went wrong while processing your request. Please try again in a moment.',
      ),
    };
  }
  return null;
}

const MAX_PENDING_ATTACHMENTS = 10;
const MAX_IMAGE_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB
const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024;   // 5 MB
const MAX_TOTAL_PAYLOAD_BYTES = 25 * 1024 * 1024; // 25 MB

const ALLOWED_IMAGE_MIMES = new Set([
  'image/png',
  'image/jpeg',
  'image/webp',
  'image/gif',
]);

const ALLOWED_DOC_EXTENSIONS = new Set([
  'txt', 'json', 'md', 'csv', 'tsv', 'log', 'pdf', 'doc', 'docx',
  'xml', 'yaml', 'yml', 'js', 'jsx', 'ts', 'tsx', 'py', 'html',
  'css', 'scss', 'sql', 'sh',
]);

function formatAttachmentBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function classifyAttachmentType(file: File): FileAttachment['type'] {
  const ext = file.name.split('.').pop()?.toLowerCase() || '';
  if (file.type.startsWith('image/')) return 'image';
  if (ext === 'pdf') return 'pdf';
  if (ext === 'doc') return 'doc';
  if (ext === 'docx') return 'docx';
  if (ext === 'csv') return 'csv';
  if (ext === 'tsv') return 'tsv';
  if (['js', 'jsx', 'ts', 'tsx', 'py', 'html', 'css', 'scss', 'json', 'xml', 'yaml', 'yml', 'sql', 'sh'].includes(ext)) {
    return 'code';
  }
  if (['txt', 'md', 'log'].includes(ext) || file.type.startsWith('text/')) return 'text';
  return 'unknown';
}

interface ChatBoxProps {
  messages: Message[];
  isThinking: boolean;
  isRecordingSTT: boolean;
  onSend: (text: string, attachments?: File[]) => void;
  onFileUpload?: (file: File) => void;
  onToggleSTT: () => void;
  onRegenerateResponse?: () => void;
  onEditMessage?: (messageId: string, newText: string) => void;
  onStopGeneration?: () => void;
  agentSettings: SettingsState;
  onUpdateSettings: (settings: SettingsState) => void;
  voiceText?: string;
  onClearVoiceText?: () => void;
  onPinChange?: (pinnedIds: string[]) => void;
  pinnedMessageIds?: string[];
  activeSessionId?: string;
  totalSessionsCount?: number;
}

const MODE_OPTIONS: { id: NeuralTool; Icon: LucideIcon; label: string; desc: string; tone: string }[] = [
  { id: 'none', Icon: MessageSquare, label: 'Chat', desc: 'Normal conversation', tone: 'cyan' },
  { id: 'web_search', Icon: Search, label: 'Web Search', desc: 'Search the internet', tone: 'blue' },
  { id: 'deep_research', Icon: Globe, label: 'Deep Research', desc: 'In-depth analysis', tone: 'violet' },
  { id: 'thinking', Icon: Brain, label: 'Thinking', desc: 'Step-by-step reasoning', tone: 'amber' },
  { id: 'image_gen', Icon: ImageIcon, label: 'Create Image', desc: 'Generate images with AI', tone: 'pink' },
  { id: 'video_generate', Icon: Video, label: 'Create Video', desc: 'Generate videos with AI', tone: 'rose' },
];

const ChatBox: React.FC<ChatBoxProps> = ({
  messages,
  isThinking,
  isRecordingSTT,
  onSend,
  onFileUpload,
  onToggleSTT,
  onRegenerateResponse,
  onEditMessage,
  onStopGeneration,
  agentSettings,
  onUpdateSettings,
  voiceText = '',
  onClearVoiceText,
  onPinChange,
  pinnedMessageIds: pinnedMessageIdsProp = [],
  activeSessionId,
  totalSessionsCount = 1,
}) => {
  const selectedMode = MODE_OPTIONS.find((mode) => mode.id === agentSettings.activeTool) ?? MODE_OPTIONS[0];
  const SelectedModeIcon = selectedMode.Icon;
  const [inputText, setInputText] = useState("");
  const [editingMessageId, setEditingMessageId] = useState<string | null>(null);
  const [editingText, setEditingText] = useState("");
  const [showVoiceCall, setShowVoiceCall] = useState(false);
  const [liveToast, setLiveToast] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  // Pinned messages — initialized from DB via prop, synced back via onPinChange
  const [pinnedMessageIds, setPinnedMessageIds] = useState<Set<string>>(() => new Set(pinnedMessageIdsProp));
  const searchInputRef = useRef<HTMLInputElement>(null);
  // Liked/disliked messages — in-memory only, loaded from DB via effect (NO localStorage)
  const [likedMessages, setLikedMessages] = useState<Set<string>>(new Set());
  const [dislikedMessages, setDislikedMessages] = useState<Set<string>>(new Set());
  const [speakingMessageId, setSpeakingMessageId] = useState<string | null>(null);
  const [isTTSLoading, setIsTTSLoading] = useState<string | null>(null);
  const [showProviderDropdown, setShowProviderDropdown] = useState(false);

  // Load the anonymous session identity through the same-origin API.
  const [userReady, setUserReady] = useState(false);

  // Load per-session preferences without exposing the HttpOnly cookie.
  const feedbackUserIdRef = useRef<string | null>(null);
  useEffect(() => {
    const controller = new AbortController();
    fetch('/api/auth/session', { credentials: 'include', signal: controller.signal })
      .then(async response => {
        if (!response.ok) throw new Error(`Session lookup failed (${response.status}).`);
        return response.json() as Promise<{ user?: { id?: string } }>;
      })
      .then(session => {
        const userId = session.user?.id;
        if (!userId) return;
        feedbackUserIdRef.current = userId;
        setUserReady(true);
        return feedbackService.load(userId).then(data => {
          if (data.success) {
            if (data.liked?.length) setLikedMessages(prev => new Set([...prev, ...(data.liked as string[])]));
            if (data.disliked?.length) setDislikedMessages(prev => new Set([...prev, ...(data.disliked as string[])]));
          }
        });
      })
      .catch(error => {
        if (!controller.signal.aborted) console.error('[Session] Could not load anonymous preferences:', error);
      });
    return () => controller.abort();
  }, []);
  const [lightboxImage, setLightboxImage] = useState<string | null>(null);
  const [showKeyboardShortcuts, setShowKeyboardShortcuts] = useState(false);
  const [showExportMenu, setShowExportMenu] = useState(false);
  const [thinkingDots, setThinkingDots] = useState(0);
  const [thinkingMessage, setThinkingMessage] = useState('Thinking');
  const [showTokenInfo, setShowTokenInfo] = useState(false);
  const [showPromptTemplates, setShowPromptTemplates] = useState(false);
  const [showStats, setShowStats] = useState(false);
  const [showMemoryPanel, setShowMemoryPanel] = useState(false);
  const [mobileToolbarMenu, setMobileToolbarMenu] = useState<'left' | 'right' | null>(null);
  const mobileToolbarRef = useRef<HTMLDivElement>(null);

  // Single-active-panel coordination across ChatBox inline panels & App drawers
  const closeAllInlinePanels = useCallback(() => {
    setShowExportMenu(false);
    setShowKeyboardShortcuts(false);
    setShowPromptTemplates(false);
    setShowStats(false);
    setShowMemoryPanel(false);
    setShowVoiceCall(false);
    setMobileToolbarMenu(null);
  }, []);

  // Close mobile toolbar popovers on outside tap or Escape
  useEffect(() => {
    if (!mobileToolbarMenu) return;
    const handlePointerDown = (e: PointerEvent) => {
      if (mobileToolbarRef.current && !mobileToolbarRef.current.contains(e.target as Node)) {
        setMobileToolbarMenu(null);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileToolbarMenu(null);
    };
    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [mobileToolbarMenu]);

  const toggleInlinePanel = useCallback(
    (panel: 'export' | 'shortcuts' | 'templates' | 'stats' | 'memory' | 'voiceCall') => {
      const isCurrentlyOpen =
        (panel === 'export' && showExportMenu) ||
        (panel === 'shortcuts' && showKeyboardShortcuts) ||
        (panel === 'templates' && showPromptTemplates) ||
        (panel === 'stats' && showStats) ||
        (panel === 'memory' && showMemoryPanel) ||
        (panel === 'voiceCall' && showVoiceCall);

      if (isCurrentlyOpen) {
        closeAllInlinePanels();
        return;
      }

      setShowExportMenu(panel === 'export');
      setShowKeyboardShortcuts(panel === 'shortcuts');
      setShowPromptTemplates(panel === 'templates');
      setShowStats(panel === 'stats');
      setShowMemoryPanel(panel === 'memory');
      setShowVoiceCall(panel === 'voiceCall');

      if (typeof window !== 'undefined') {
        window.dispatchEvent(
          new CustomEvent('universal-chat:panel-opened', { detail: { source: 'chatbox', panel } })
        );
      }
    },
    [
      showExportMenu,
      showKeyboardShortcuts,
      showPromptTemplates,
      showStats,
      showMemoryPanel,
      showVoiceCall,
      closeAllInlinePanels,
    ]
  );

  // Close all inline/modal panels when any outer panel opens in App
  useEffect(() => {
    const handlePanelOpened = (e: Event) => {
      const detail = (e as CustomEvent<{ source?: string; panel?: string }>).detail;
      if (detail?.source === 'app') {
        closeAllInlinePanels();
      }
    };
    window.addEventListener('universal-chat:panel-opened', handlePanelOpened);
    return () => window.removeEventListener('universal-chat:panel-opened', handlePanelOpened);
  }, [closeAllInlinePanels]);
  const [unifiedMemory, setUnifiedMemory] = useState<UnifiedMemoryState>(() => createEmptyUnifiedMemory());
  const [customTemplates, setCustomTemplates] = useState<CustomPromptTemplate[]>([]);

  // Hydrate Unified Memory & Prompt Templates from Cloudflare D1 on mount + keep in sync across events
  useEffect(() => {
    setUnifiedMemory(loadUnifiedMemory());
    setCustomTemplates(loadCustomTemplates());
    void hydrateMemoryFromCloud().then((cloudMem) => setUnifiedMemory(cloudMem));
    void hydrateTemplatesFromCloud().then((res) => {
      if (res.authenticated) setCustomTemplates(res.templates);
    });

    const handleMemSync = () => setUnifiedMemory(loadUnifiedMemory());
    const handleTplSync = () => setCustomTemplates(loadCustomTemplates());
    const handleStorage = (e: StorageEvent) => {
      if (e.key === UNIFIED_MEMORY_STORAGE_KEY) handleMemSync();
      if (e.key === CUSTOM_TEMPLATES_STORAGE_KEY) handleTplSync();
    };

    window.addEventListener(MEMORY_UPDATED_EVENT, handleMemSync);
    window.addEventListener(TEMPLATES_UPDATED_EVENT, handleTplSync);
    window.addEventListener('storage', handleStorage);
    return () => {
      window.removeEventListener(MEMORY_UPDATED_EVENT, handleMemSync);
      window.removeEventListener(TEMPLATES_UPDATED_EVENT, handleTplSync);
      window.removeEventListener('storage', handleStorage);
    };
  }, []);

  const savedMemoryCount = useMemo(() => getTotalSavedMemoryCount(unifiedMemory), [unifiedMemory]);
  const scrollRef = useRef<HTMLDivElement>(null);
  const isNearBottomRef = useRef(true);
  const historicalMsgIdsRef = useRef<Set<string> | null>(null);
  const animatedMsgIdsRef = useRef<Set<string>>(new Set());
  const wasThinkingRef = useRef(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [pendingAttachments, setPendingAttachments] = useState<PendingAttachment[]>([]);
  const [attachmentNotice, setAttachmentNotice] = useState<string | null>(null);
  const pendingAttachmentsRef = useRef<PendingAttachment[]>([]);
  const attachmentNoticeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    pendingAttachmentsRef.current = pendingAttachments;
  }, [pendingAttachments]);

  useEffect(() => {
    return () => {
      if (attachmentNoticeTimerRef.current) clearTimeout(attachmentNoticeTimerRef.current);
      for (const item of pendingAttachmentsRef.current) {
        if (item.previewUrl) URL.revokeObjectURL(item.previewUrl);
      }
    };
  }, []);

  const showAttachmentNotice = useCallback((message: string) => {
    setAttachmentNotice(message);
    if (attachmentNoticeTimerRef.current) clearTimeout(attachmentNoticeTimerRef.current);
    attachmentNoticeTimerRef.current = setTimeout(() => {
      setAttachmentNotice(null);
    }, 6000);
  }, []);

  const addPendingFiles = useCallback(
    (incomingList: FileList | File[] | null) => {
      if (!incomingList || incomingList.length === 0) return;
      const incoming = Array.from(incomingList);
      const current = pendingAttachmentsRef.current;
      let runningCount = current.length;
      let runningBytes = current.reduce((sum, item) => sum + item.size, 0);

      const added: PendingAttachment[] = [];
      const errors: string[] = [];

      for (const file of incoming) {
        const ext = file.name.split('.').pop()?.toLowerCase() || '';
        const mime = (file.type || '').toLowerCase();
        const isImage = mime.startsWith('image/');

        // Duplicate check (filename + size)
        const isDuplicate =
          current.some((item) => item.name === file.name && item.size === file.size) ||
          added.some((item) => item.name === file.name && item.size === file.size);
        if (isDuplicate) {
          errors.push(`"${file.name}" is already attached.`);
          continue;
        }

        // Count cap
        if (runningCount >= MAX_PENDING_ATTACHMENTS) {
          errors.push(`Maximum ${MAX_PENDING_ATTACHMENTS} attachments per message.`);
          break;
        }

        // Type & per-file size validation
        if (isImage) {
          if (!ALLOWED_IMAGE_MIMES.has(mime)) {
            errors.push(`"${file.name}" uses an unsupported image format (allowed: PNG, JPEG, WebP, GIF).`);
            continue;
          }
          if (file.size > MAX_IMAGE_SIZE_BYTES) {
            errors.push(`Image "${file.name}" (${formatAttachmentBytes(file.size)}) exceeds the 10 MB per-image limit.`);
            continue;
          }
        } else {
          const isAllowedDoc = ALLOWED_DOC_EXTENSIONS.has(ext) || mime.startsWith('text/') || mime === 'application/json' || mime === 'application/pdf';
          if (!isAllowedDoc) {
            errors.push(`"${file.name}" is not a supported file type.`);
            continue;
          }
          if (file.size > MAX_FILE_SIZE_BYTES) {
            errors.push(`File "${file.name}" (${formatAttachmentBytes(file.size)}) exceeds the 5 MB per-file limit.`);
            continue;
          }
        }

        // Combined payload cap (25 MB)
        if (runningBytes + file.size > MAX_TOTAL_PAYLOAD_BYTES) {
          errors.push(`Adding "${file.name}" would exceed the 25 MB total attachment limit.`);
          continue;
        }

        const previewUrl = isImage ? URL.createObjectURL(file) : undefined;
        added.push({
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
          file,
          name: file.name,
          size: file.size,
          mimeType: mime || 'application/octet-stream',
          kind: isImage ? 'image' : 'file',
          attachmentType: classifyAttachmentType(file),
          previewUrl,
        });
        runningCount += 1;
        runningBytes += file.size;
      }

      if (added.length > 0) {
        setPendingAttachments((prev) => [...prev, ...added]);
      }
      if (errors.length > 0) {
        showAttachmentNotice(errors.slice(0, 2).join(' '));
      } else {
        setAttachmentNotice(null);
      }
    },
    [showAttachmentNotice],
  );

  const removePendingAttachment = useCallback((id: string) => {
    setPendingAttachments((prev) => {
      const target = prev.find((item) => item.id === id);
      if (target?.previewUrl) {
        URL.revokeObjectURL(target.previewUrl);
      }
      return prev.filter((item) => item.id !== id);
    });
  }, []);

  const clearPendingAttachments = useCallback(() => {
    setPendingAttachments((prev) => {
      for (const item of prev) {
        if (item.previewUrl) URL.revokeObjectURL(item.previewUrl);
      }
      return [];
    });
    setAttachmentNotice(null);
  }, []);

  const totalPendingBytes = useMemo(
    () => pendingAttachments.reduce((sum, item) => sum + item.size, 0),
    [pendingAttachments],
  );
  const canSendMessage = !isThinking && (Boolean(inputText.trim()) || pendingAttachments.length > 0);
  const providerDropdownRef = useRef<HTMLDivElement>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const toolbarScrollRef = useRef<HTMLDivElement>(null);
  const [toolbarScrollHint, setToolbarScrollHint] = useState(false);

  // Session stats tracking (initialized client-side to avoid hydration mismatch)
  const [sessionStats, setSessionStats] = useState({
    totalMessages: 0,
    totalRequests: 0,
    totalErrors: 0,
    totalTokensUsed: 0,
    sessionStartTime: 0,
    requestLog: [] as Array<{ timestamp: number; tokens: number; latencyMs: number; success: boolean }>,
  });
  const sessionIdRef = useRef<string>('');
  const prevMessageCountRef = useRef(0);
  const countedErrorIdsRef = useRef<Set<string>>(new Set());
  const statsLoadedRef = useRef(false);

  // Request timer tracking
  const [requestTimer, setRequestTimer] = useState(0);
  const [lastRequestTime, setLastRequestTime] = useState<number | null>(null);
  const requestStartRef = useRef<number | null>(null);
  const timerIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Load session stats from DB on mount (DB-first)
  useEffect(() => {
    if (statsLoadedRef.current) return;
    statsLoadedRef.current = true;

    const now = Date.now();
    if (!sessionIdRef.current) {
      sessionIdRef.current = `studio-${now}-${Math.random().toString(36).slice(2, 8)}`;
    }
    setSessionStats(prev => (prev.sessionStartTime ? prev : { ...prev, sessionStartTime: now }));
    const sid = sessionIdRef.current;
    if (!sid) return;

    (async () => {
      try {
        const data = await statsService.load(sid);
        if (data.success && data.stats) {
          const s = data.stats;
          setSessionStats(prev => ({
            totalMessages: s.totalMessages ?? prev.totalMessages,
            totalRequests: s.totalRequests ?? prev.totalRequests,
            totalErrors: s.totalErrors ?? prev.totalErrors,
            totalTokensUsed: s.totalTokensUsed ?? prev.totalTokensUsed,
            sessionStartTime: s.sessionStartTime ? new Date(s.sessionStartTime).getTime() : prev.sessionStartTime,
            requestLog: s.requestLog ?? prev.requestLog,
          }));
          // Update prevMessageCountRef to current message count so we don't double-count
          prevMessageCountRef.current = messages.length;
        }
      } catch {
        // Stats API unreachable — start fresh (no data loss, just reset counters)
      }
    })();
  }, []);

  // Unified Memory is hydrated and synced instantaneously via localStorage (mickey_unified_memory_v1).

  // Auto-scroll hint for mobile toolbar (runs once)
  useEffect(() => {
    const el = toolbarScrollRef.current;
    if (!el) return;
    // Only trigger on smaller screens where content overflows
    const checkAndAnimate = () => {
      if (el.scrollWidth > el.clientWidth + 10) {
        setToolbarScrollHint(true);
        const maxScroll = el.scrollWidth - el.clientWidth;
        const duration = 1800;
        const pause = 400;
        let start: number | null = null;

        const animateScroll = (timestamp: number) => {
          if (!start) start = timestamp;
          const elapsed = timestamp - start;

          if (elapsed < duration) {
            // Phase 1: scroll right (ease-in-out)
            const progress = elapsed / duration;
            const eased = 0.5 - 0.5 * Math.cos(Math.PI * progress);
            el.scrollLeft = eased * maxScroll;
            requestAnimationFrame(animateScroll);
          } else if (elapsed < duration + pause) {
            // Pause at the end
            el.scrollLeft = maxScroll;
            requestAnimationFrame(animateScroll);
          } else if (elapsed < duration * 2 + pause) {
            // Phase 2: scroll back left (ease-in-out)
            const progress = (elapsed - duration - pause) / duration;
            const eased = 0.5 - 0.5 * Math.cos(Math.PI * progress);
            el.scrollLeft = maxScroll * (1 - eased);
            requestAnimationFrame(animateScroll);
          } else {
            el.scrollLeft = 0;
            setToolbarScrollHint(false);
          }
        };

        setTimeout(() => requestAnimationFrame(animateScroll), 600);
      }
    };
    checkAndAnimate();
  }, []);

  // Thinking animation messages
  const thinkingMessages = [
    'Thinking', 'Processing', 'Analyzing', 'Generating', 'Computing',
    'Understanding', 'Reasoning', 'Crafting response'
  ];

  // Prompt templates for quick actions
  const promptTemplates = [
    { Icon: FileCode, tone: 'cyan', label: 'Code', prompt: 'Write code to ' },
    { Icon: FileText, tone: 'violet', label: 'Write', prompt: 'Write a detailed ' },
    { Icon: Search, tone: 'blue', label: 'Explain', prompt: 'Explain in simple terms: ' },
    { Icon: BarChart3, tone: 'emerald', label: 'Analyze', prompt: 'Analyze the following: ' },
    { Icon: ImageIcon, tone: 'pink', label: 'Creative', prompt: 'Create a creative ' },
    { Icon: ListChecks, tone: 'teal', label: 'Summarize', prompt: 'Summarize the following: ' },
    { Icon: Wrench, tone: 'rose', label: 'Fix', prompt: 'Fix this issue: ' },
    { Icon: Lightbulb, tone: 'amber', label: 'Ideas', prompt: 'Give me 5 ideas for ' },
    { Icon: Mail, tone: 'sky', label: 'Email', prompt: 'Write a professional email about ' },
    { Icon: Languages, tone: 'indigo', label: 'Translate', prompt: 'Translate the following to ' },
    { Icon: Bug, tone: 'orange', label: 'Debug', prompt: 'Debug this code and explain the issue: ' },
    { Icon: Ruler, tone: 'purple', label: 'Design', prompt: 'Design a system architecture for ' },
    { Icon: Map, tone: 'lime', label: 'Plan', prompt: 'Create a step-by-step plan to ' },
    { Icon: BookOpen, tone: 'cyan', label: 'Story', prompt: 'Write a short story about ' },
    { Icon: Brain, tone: 'violet', label: 'Brainstorm', prompt: 'Brainstorm 10 creative ideas for ' },
    { Icon: Table2, tone: 'blue', label: 'Compare', prompt: 'Compare and contrast: ' },
    { Icon: CheckCircle2, tone: 'emerald', label: 'Review', prompt: 'Review this code for best practices: ' },
    { Icon: Gauge, tone: 'pink', label: 'Optimize', prompt: 'Optimize the following for performance: ' },
    { Icon: Globe, tone: 'teal', label: 'Research', prompt: 'Research and explain: ' },
    { Icon: Bot, tone: 'amber', label: 'Automate', prompt: 'Write an automation script for ' },
  ];

  const applyTemplate = (prompt: string) => {
    setInputText(prompt);
    setShowPromptTemplates(false);
    inputRef.current?.focus();
  };

  // Track messages for stats
  useEffect(() => {
    const currentCount = messages.length;
    if (currentCount > prevMessageCountRef.current) {
      const newMessages = messages.slice(prevMessageCountRef.current);
      let newUserMsgs = 0;
      let newAssistantMsgs = 0;
      let newTokens = 0;

      newMessages.forEach(m => {
        if (m.sender === 'YOU') newUserMsgs++;
        if (m.sender === 'AGENT') newAssistantMsgs++;
        newTokens += Math.ceil(m.text.length / 4);
      });

      setSessionStats(prev => {
        const updated = {
          ...prev,
          totalMessages: prev.totalMessages + newMessages.length,
          totalRequests: prev.totalRequests + newUserMsgs,
          totalTokensUsed: prev.totalTokensUsed + newTokens,
          requestLog: [
            ...prev.requestLog,
            ...newMessages.map(m => ({
              timestamp: Date.now(),
              tokens: Math.ceil(m.text.length / 4),
              latencyMs: 0,
              success: !getMessageErrorInfo(m),
            })),
          ],
        };
        // Persist stats to backend (fire-and-forget)
        persistStats(updated);
        return updated;
      });
    }
    prevMessageCountRef.current = currentCount;
  }, [messages.length]);

  // Track errors when generation fails (counted once per message ID)
  useEffect(() => {
    if (!isThinking && messages.length > 0) {
      const lastMsg = messages[messages.length - 1];
      if (lastMsg.sender === 'AGENT' && getMessageErrorInfo(lastMsg) && !countedErrorIdsRef.current.has(lastMsg.id)) {
        countedErrorIdsRef.current.add(lastMsg.id);
        setSessionStats(prev => {
          const updatedLog = prev.requestLog.length > 0
            ? prev.requestLog.map((entry, idx) =>
                idx === prev.requestLog.length - 1 ? { ...entry, success: false } : entry
              )
            : prev.requestLog;
          const updated = {
            ...prev,
            totalErrors: prev.totalErrors + 1,
            requestLog: updatedLog,
          };
          persistStats(updated);
          return updated;
        });
      }
    }
  }, [isThinking, messages]);

  // Persist stats to database
  const persistStats = useCallback(async (stats: typeof sessionStats) => {
    try {
      await statsService.save({
        sessionId: sessionIdRef.current,
        totalMessages: stats.totalMessages,
        totalRequests: stats.totalRequests,
        totalErrors: stats.totalErrors,
        totalTokensUsed: stats.totalTokensUsed,
        sessionStartTime: stats.sessionStartTime,
        requestLog: stats.requestLog.slice(-50), // Keep last 50 entries
      });
    } catch {
      // Silent fail - don't interrupt user experience
    }
  }, []);

  // Sync voice text with input when recording
  useEffect(() => {
    if (voiceText && isRecordingSTT) {
      setInputText(voiceText);
    }
  }, [voiceText, isRecordingSTT]);

  // Animated thinking indicator
  useEffect(() => {
    if (isThinking) {
      const dotsInterval = setInterval(() => {
        setThinkingDots(d => (d + 1) % 4);
      }, 400);
      const messageInterval = setInterval(() => {
        setThinkingMessage(thinkingMessages[Math.floor(Math.random() * thinkingMessages.length)]);
      }, 2000);
      return () => {
        clearInterval(dotsInterval);
        clearInterval(messageInterval);
      };
    }
  }, [isThinking]);

  // Request timer - tracks how long each request takes
  useEffect(() => {
    if (isThinking) {
      // New request started
      requestStartRef.current = Date.now();
      setRequestTimer(0);
      setLastRequestTime(null);
      timerIntervalRef.current = setInterval(() => {
        if (requestStartRef.current) {
          setRequestTimer(((Date.now() - requestStartRef.current) / 1000));
        }
      }, 100);
    } else {
      // Request finished
      if (requestStartRef.current) {
        const elapsed = (Date.now() - requestStartRef.current) / 1000;
        setLastRequestTime(elapsed);
        setRequestTimer(elapsed);
        requestStartRef.current = null;
      }
      if (timerIntervalRef.current) {
        clearInterval(timerIntervalRef.current);
        timerIntervalRef.current = null;
      }
    }
    return () => {
      if (timerIntervalRef.current) {
        clearInterval(timerIntervalRef.current);
        timerIntervalRef.current = null;
      }
    };
  }, [isThinking]);

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Ctrl/Cmd + Enter: Send message
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
        e.preventDefault();
        if ((inputText.trim() || pendingAttachmentsRef.current.length > 0) && !isThinking) {
          handleSend();
        }
      }
      // Ctrl/Cmd + K: Focus search/input
      if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault();
        inputRef.current?.focus();
      }
      // Ctrl/Cmd + Shift + S: Stop generation
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key === 'S') {
        e.preventDefault();
        if (isThinking && onStopGeneration) {
          onStopGeneration();
        }
      }
      // Escape: Close modals, stop editing
      if (e.key === 'Escape') {
        closeAllInlinePanels();
        setLightboxImage(null);
        if (editingMessageId) {
          cancelEdit();
        }
      }
      // Ctrl/Cmd + /: Show keyboard shortcuts
      if ((e.ctrlKey || e.metaKey) && e.key === '/') {
        e.preventDefault();
        toggleInlinePanel('shortcuts');
      }
      // Ctrl/Cmd + Shift + E: Toggle export panel
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'e') {
        e.preventDefault();
        toggleInlinePanel('export');
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [inputText, isThinking, editingMessageId, onStopGeneration, closeAllInlinePanels, toggleInlinePanel]);

  const displayAgentName = useMemo(() => {
    const persona = getAgentCatalog(normalizeAgentId(agentSettings.agentId || ''));
    const raw = (persona?.label || agentSettings.agentName || '').trim();
    if (!raw || raw.toLowerCase() === 'my mickey ai assistant') return 'Mickey AI';
    return raw;
  }, [agentSettings.agentId, agentSettings.agentName]);

  // Smart inline word suggestions (Tab on desktop / direct tap on mobile)
  const [composerCursorPos, setComposerCursorPos] = useState(0);
  const recentContextWords = useMemo(
    () => extractContextVocabulary(messages.slice(-16).map((m) => m.text || ''), 140),
    [messages],
  );
  const wordSuggestions = useMemo(() => {
    if (isThinking || isRecordingSTT) return [];
    const activeCursor = composerCursorPos > 0 ? Math.min(composerCursorPos, inputText.length) : inputText.length;
    return getInlineWordSuggestions(inputText, activeCursor, recentContextWords, 3);
  }, [inputText, composerCursorPos, recentContextWords, isThinking, isRecordingSTT]);

  const handleAcceptWordSuggestion = useCallback(
    (suggestion: InlineWordSuggestion) => {
      const el = inputRef.current;
      const currentCursor =
        el && typeof el.selectionStart === 'number'
          ? el.selectionStart
          : composerCursorPos > 0
            ? Math.min(composerCursorPos, inputText.length)
            : inputText.length;
      const { nextText, nextCursor } = applyInlineWordSuggestion(inputText, currentCursor, suggestion);
      setInputText(nextText);
      setComposerCursorPos(nextCursor);
      requestAnimationFrame(() => {
        if (inputRef.current) {
          inputRef.current.focus();
          inputRef.current.setSelectionRange(nextCursor, nextCursor);
          inputRef.current.style.height = '38px';
          inputRef.current.style.height = Math.min(inputRef.current.scrollHeight, 240) + 'px';
        }
      });
    },
    [inputText, composerCursorPos],
  );

  // Live visible-token reveal telemetry (keeps ECG 100% synced from first visible token to final char)
  const revealProgressMapRef = useRef<Record<string, { revealed: number; total: number; isTyping: boolean; inCode: boolean }>>({});
  const lastRevealSyncMsRef = useRef<number>(0);
  const [revealSync, setRevealSync] = useState<{
    activeCount: number;
    isCode: boolean;
    visibleChars: number;
  }>({ activeCount: 0, isCode: false, visibleChars: 0 });

  const handleRevealProgress = useCallback(
    (msgId: string, revealed: number, total: number, isTyping: boolean, inCode: boolean) => {
      const map = revealProgressMapRef.current;
      const prev = map[msgId];
      const stateFlipped = Boolean(prev?.isTyping) !== isTyping || Boolean(prev?.inCode) !== inCode;
      map[msgId] = { revealed, total, isTyping, inCode };

      const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
      if (!stateFlipped && now - lastRevealSyncMsRef.current < 36) {
        return;
      }
      lastRevealSyncMsRef.current = now;

      let activeCount = 0;
      let isCode = false;
      let visibleChars = 0;
      for (const entry of Object.values(map)) {
        visibleChars += entry.revealed;
        if (entry.isTyping) {
          activeCount += 1;
          if (entry.inCode) isCode = true;
        }
      }

      setRevealSync((curr) =>
        curr.activeCount === activeCount &&
        curr.isCode === isCode &&
        curr.visibleChars === visibleChars
          ? curr
          : { activeCount, isCode, visibleChars },
      );
    },
    [],
  );

  const ecgTelemetry = useMemo(() => {
    let streamChars = 0;
    let streamingMsg: Message | null = null;
    const revealMap = revealProgressMapRef.current;
    for (let i = 0; i < messages.length; i++) {
      const m = messages[i];
      if (m.sender === 'AGENT') {
        const rev = revealMap[m.id];
        const visibleMsgChars = rev ? rev.revealed : (m.text?.length || 0);
        streamChars += visibleMsgChars + (m.reasoningTrace?.length || 0);
        if (m.isStreaming) streamingMsg = m;
      }
    }
    const isActivelyRevealing = revealSync.activeCount > 0;
    const isActive = Boolean(isThinking || streamingMsg || isActivelyRevealing || showVoiceCall || isRecordingSTT);
    let activityKind: EcgActivityKind = 'idle';
    if (isActive) {
      if (showVoiceCall || isRecordingSTT) {
        activityKind = 'voice';
      } else if (
        agentSettings.activeTool === 'image_gen' ||
        Boolean(streamingMsg?.isImage) ||
        streamingMsg?.toolEvents?.some((t) => t.name === 'generate_image')
      ) {
        activityKind = 'image';
      } else if (revealSync.isCode || streamingMsg?.text?.includes('```')) {
        activityKind = 'code';
      } else if (isActivelyRevealing) {
        activityKind = 'text';
      } else if (
        (streamingMsg?.toolEvents && streamingMsg.toolEvents.length > 0) ||
        streamingMsg?.mode === 'web-search' ||
        streamingMsg?.mode === 'deep-search' ||
        agentSettings.activeTool === 'web_search' ||
        agentSettings.activeTool === 'deep_research'
      ) {
        activityKind = 'tool';
      } else {
        activityKind = 'text';
      }
    }
    return { streamChars, isActive, activityKind };
  }, [messages, isThinking, showVoiceCall, isRecordingSTT, agentSettings.activeTool, revealSync]);

  const buildMarkdownExport = useCallback(
    (opts: ExportOptions) => {
      const chatName = agentSettings.agentName || 'Mickey AI';
      let md = `# ${chatName} — Conversation Export\n\n`;
      if (opts.includeTimestamps) md += `_Exported: ${new Date().toLocaleString()}_\n\n`;
      if (opts.includeMetadata) {
        md += `- **Workspace:** My Mickey AI (/mint)\n- **Messages:** ${messages.length}\n- **Mode:** ${agentSettings.activeTool || 'chat'}\n\n`;
      }
      if (opts.includeSystemNotes && agentSettings.agentId === 'default' && agentSettings.customPrompt?.trim()) {
        md += `> **System Notes:** ${agentSettings.customPrompt.trim()}\n\n`;
      }
      md += `---\n\n`;
      messages.forEach((msg) => {
        const role = msg.sender === 'YOU' ? '**You**' : `**${chatName}**`;
        md += `### ${role}\n`;
        if (opts.includeTimestamps && msg.timestamp) md += `_${msg.timestamp}_\n\n`;
        md += `${msg.text}\n\n---\n\n`;
      });
      return md;
    },
    [messages, agentSettings.agentName, agentSettings.activeTool, agentSettings.agentId, agentSettings.customPrompt],
  );

  // Multi-format Export chat functionality (Markdown, JSON, Plain Text, PDF/Print)
  const exportChat = useCallback(
    (
      format: 'md' | 'json' | 'txt' | 'pdf',
      opts: ExportOptions = { includeTimestamps: true, includeMetadata: true, includeSystemNotes: false },
    ) => {
      const chatName = agentSettings.agentName || 'Mickey AI';
      const safeName = chatName.replace(/[^\w-]+/g, '-').toLowerCase() || 'mickey-chat';
      const dateStamp = new Date().toISOString().slice(0, 10);

      if (format === 'pdf') {
        const esc = (s: string) =>
          s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
        const rowsHtml = messages
          .map((m) => {
            const role = m.sender === 'YOU' ? 'You' : chatName;
            return `<div class="msg ${m.sender === 'YOU' ? 'user' : 'ai'}">
              <div class="meta"><strong>${esc(role)}</strong>${opts.includeTimestamps && m.timestamp ? ` <span>${esc(m.timestamp)}</span>` : ''}</div>
              <pre class="body">${esc(m.text)}</pre>
            </div>`;
          })
          .join('');
        const printWin = window.open('', '_blank', 'width=900,height=700');
        if (printWin) {
          printWin.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>${esc(chatName)} — Export</title><style>
            body{font-family:-apple-system,Segoe UI,Roboto,sans-serif;color:#0f172a;padding:28px;max-width:820px;margin:0 auto;}
            h1{font-size:20px;margin:0 0 6px;} .sub{color:#475569;font-size:12px;margin-bottom:20px;}
            .msg{border:1px solid #cbd5e1;border-radius:10px;padding:12px 14px;margin-bottom:12px;page-break-inside:avoid;}
            .msg.user{background:#f8fafc;} .meta{font-size:12px;color:#334155;margin-bottom:6px;display:flex;justify-content:space-between;}
            .body{white-space:pre-wrap;font-family:inherit;font-size:13px;line-height:1.55;margin:0;}
          </style></head><body>
            <h1>${esc(chatName)} — My Mickey AI</h1>
            <div class="sub">${opts.includeTimestamps ? `Exported ${esc(new Date().toLocaleString())} · ` : ''}${messages.length} messages${opts.includeMetadata ? ` · Mode: ${esc(String(agentSettings.activeTool || 'chat'))}` : ''}</div>
            ${opts.includeSystemNotes && agentSettings.agentId === 'default' && agentSettings.customPrompt?.trim() ? `<div class="msg"><div class="meta"><strong>System Notes</strong></div><pre class="body">${esc(agentSettings.customPrompt.trim())}</pre></div>` : ''}
            ${rowsHtml}
          </body></html>`);
          printWin.document.close();
          printWin.focus();
          printWin.print();
        }
        setShowExportMenu(false);
        return;
      }

      let content = '';
      let filename = '';
      let mimeType = '';

      if (format === 'md') {
        content = buildMarkdownExport(opts);
        filename = `${safeName}-${dateStamp}.md`;
        mimeType = 'text/markdown';
      } else if (format === 'json') {
        content = JSON.stringify(
          {
            workspace: 'My Mickey AI',
            chatName,
            ...(opts.includeTimestamps ? { exportedAt: new Date().toISOString() } : {}),
            ...(opts.includeMetadata
              ? {
                  mode: agentSettings.activeTool || 'chat',
                  messageCount: messages.length,
                  estimatedTokens: messages.reduce((sum, m) => sum + Math.ceil(m.text.length / 4), 0),
                }
              : {}),
            ...(opts.includeSystemNotes && agentSettings.agentId === 'default' && agentSettings.customPrompt?.trim()
              ? { systemNotes: agentSettings.customPrompt.trim() }
              : {}),
            messages: messages.map((m) => ({
              role: m.sender,
              content: m.text,
              ...(opts.includeTimestamps ? { timestamp: m.timestamp } : {}),
            })),
          },
          null,
          2,
        );
        filename = `${safeName}-${dateStamp}.json`;
        mimeType = 'application/json';
      } else {
        content = `${chatName} — My Mickey AI Export\n`;
        if (opts.includeTimestamps) content += `Exported: ${new Date().toLocaleString()}\n`;
        if (opts.includeMetadata) content += `Messages: ${messages.length} | Mode: ${agentSettings.activeTool || 'chat'}\n`;
        content += `${'='.repeat(54)}\n\n`;
        if (opts.includeSystemNotes && agentSettings.agentId === 'default' && agentSettings.customPrompt?.trim()) {
          content += `[SYSTEM NOTES]\n${agentSettings.customPrompt.trim()}\n\n`;
        }
        messages.forEach((msg) => {
          const role = msg.sender === 'YOU' ? 'You' : chatName;
          const prefix = opts.includeTimestamps && msg.timestamp ? `[${msg.timestamp}] ` : '';
          content += `${prefix}${role}:\n${msg.text}\n\n`;
        });
        filename = `${safeName}-${dateStamp}.txt`;
        mimeType = 'text/plain';
      }

      const blob = new Blob([content], { type: mimeType });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      setShowExportMenu(false);
    },
    [messages, agentSettings.agentName, agentSettings.activeTool, agentSettings.agentId, agentSettings.customPrompt, buildMarkdownExport],
  );

  const handleCopyExportMarkdown = useCallback(
    (opts: ExportOptions) => {
      const md = buildMarkdownExport(opts);
      void navigator.clipboard?.writeText(md).catch(() => {});
    },
    [buildMarkdownExport],
  );

  // Token estimation (rough approximation: ~4 chars per token for English text)
  const estimateTokens = useCallback((text: string): number => {
    // Simple estimation: average 4 characters per token
    return Math.ceil(text.length / 4);
  }, []);

  // Calculate total tokens in conversation
  const conversationTokens = messages.reduce((total, msg) => total + estimateTokens(msg.text), 0);
  const inputTokens = estimateTokens(inputText);
  const totalTokens = conversationTokens + inputTokens;

  // Get context limit for token display
  const getContextLimit = () => {
    return 200000; // Default context window (Gemini / OpenAI)
  };

  const contextLimit = getContextLimit();
  const tokenPercentage = Math.min((totalTokens / contextLimit) * 100, 100);

  // Close dropdown on click outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (providerDropdownRef.current && !providerDropdownRef.current.contains(event.target as Node)) {
        setShowProviderDropdown(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Track newly arriving / streaming assistant messages so history never re-types
  if (historicalMsgIdsRef.current === null) {
    historicalMsgIdsRef.current = new Set(messages.map((m) => m.id));
  } else {
    const unseen = messages.filter(
      (m) => !historicalMsgIdsRef.current!.has(m.id) && !animatedMsgIdsRef.current.has(m.id),
    );
    if (unseen.length > 0) {
      const isBulkHistoryLoad = unseen.length > 1 && !unseen.some((m) => m.isStreaming);
      for (const m of unseen) {
        if (
          !isBulkHistoryLoad &&
          m.sender === 'AGENT' &&
          (m.isStreaming || isThinking || wasThinkingRef.current)
        ) {
          animatedMsgIdsRef.current.add(m.id);
        } else {
          historicalMsgIdsRef.current.add(m.id);
        }
      }
    }
  }
  wasThinkingRef.current = isThinking;

  const lastScrollTopRef = useRef<number>(0);
  const autoScrollRafRef = useRef<number | null>(null);

  const handleMessagesScroll = useCallback(() => {
    const el = scrollRef.current;
    if (!el) return;
    const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
    if (el.scrollTop < lastScrollTopRef.current - 6 && distanceFromBottom > 40) {
      // User intentionally scrolled upward — pause auto-scroll immediately
      isNearBottomRef.current = false;
    } else if (distanceFromBottom <= 90) {
      isNearBottomRef.current = true;
    }
    lastScrollTopRef.current = el.scrollTop;
  }, []);

  const handleMessagesWheel = useCallback((e: React.WheelEvent<HTMLDivElement>) => {
    if (e.deltaY < 0) {
      isNearBottomRef.current = false;
    }
  }, []);

  const scrollToBottomIfNear = useCallback(() => {
    const el = scrollRef.current;
    if (!el || agentSettings.workspaceMode !== 'CHAT' || !isNearBottomRef.current) return;
    if (autoScrollRafRef.current !== null) return;
    autoScrollRafRef.current = window.requestAnimationFrame(() => {
      autoScrollRafRef.current = null;
      const node = scrollRef.current;
      if (!node || !isNearBottomRef.current) return;
      node.scrollTop = node.scrollHeight;
      lastScrollTopRef.current = node.scrollTop;
    });
  }, [agentSettings.workspaceMode]);

  useEffect(() => {
    return () => {
      if (autoScrollRafRef.current !== null) {
        window.cancelAnimationFrame(autoScrollRafRef.current);
      }
    };
  }, []);

  useEffect(() => {
    scrollToBottomIfNear();
  }, [messages, isThinking, scrollToBottomIfNear]);

  const handleSend = () => {
    const trimmed = inputText.trim();
    const staged = pendingAttachmentsRef.current;
    if ((!trimmed && staged.length === 0) || isThinking) return;
    isNearBottomRef.current = true;
    const filesToSend = staged.map((item) => item.file);
    for (const item of staged) {
      if (item.previewUrl) URL.revokeObjectURL(item.previewUrl);
    }
    setPendingAttachments([]);
    setAttachmentNotice(null);
    onSend(trimmed, filesToSend.length > 0 ? filesToSend : undefined);
    setInputText("");
    // Reset textarea height after sending
    if (inputRef.current) {
      inputRef.current.style.height = '38px';
    }
    // Clear voice text when sending
    onClearVoiceText?.();
  };

  // Copy message to clipboard
  const handleCopy = useCallback(async (messageId: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(messageId);
      setTimeout(() => setCopiedId(null), 2000);
    } catch (err) {
      console.error('Failed to copy:', err);
    }
  }, []);

  // Like/Unlike message
  const handleLike = (messageId: string) => {
    const newLiked = new Set(likedMessages);
    const newDisliked = new Set(dislikedMessages);
    const wasLiked = newLiked.has(messageId);
    if (wasLiked) {
      newLiked.delete(messageId);
    } else {
      newLiked.add(messageId);
      newDisliked.delete(messageId);
    }
    setLikedMessages(newLiked);
    setDislikedMessages(newDisliked);
    // Save to DB only (NO localStorage)
    if (feedbackUserIdRef.current) {
      feedbackService.submit(feedbackUserIdRef.current, messageId, wasLiked ? 'remove' : 'like').catch(() => { });
    }
  };

  // Dislike message
  const handleDislike = (messageId: string) => {
    const newLiked = new Set(likedMessages);
    const newDisliked = new Set(dislikedMessages);
    const wasDisliked = newDisliked.has(messageId);
    if (wasDisliked) {
      newDisliked.delete(messageId);
    } else {
      newDisliked.add(messageId);
      newLiked.delete(messageId);
    }
    setLikedMessages(newLiked);
    setDislikedMessages(newDisliked);
    // Save to DB only (NO localStorage)
    if (feedbackUserIdRef.current) {
      feedbackService.submit(feedbackUserIdRef.current, messageId, wasDisliked ? 'remove' : 'dislike').catch(() => { });
    }
  };

  // Share message
  const handleShare = async (text: string) => {
    if (navigator.share) {
      try {
        await navigator.share({ text });
      } catch (err) {
        // User cancelled or error
      }
    } else {
      // Fallback: copy to clipboard
      await navigator.clipboard.writeText(text);
    }
  };

  // Toggle pin on a message — persisted via onPinChange callback
  const handleTogglePin = (msgId: string) => {
    setPinnedMessageIds(prev => {
      const next = new Set(prev);
      if (next.has(msgId)) {
        next.delete(msgId);
      } else {
        next.add(msgId);
      }
      // Sync to DB
      if (onPinChange) {
        onPinChange(Array.from(next));
      }
      return next;
    });
  };

  // Toggle search bar
  const handleToggleSearch = () => {
    setSearchOpen(prev => {
      if (!prev) {
        setTimeout(() => searchInputRef.current?.focus(), 100);
      } else {
        setSearchQuery("");
      }
      return !prev;
    });
  };

  // Filter messages by search
  const filteredMessages = searchQuery.trim()
    ? messages.filter(m => m.text.toLowerCase().includes(searchQuery.toLowerCase()))
    : messages;

  // Pinned messages for display at top
  const pinnedMessages = messages.filter(m => pinnedMessageIds.has(m.id));

  // Copy Image to clipboard (PNG blob when supported, falls back cleanly to image URL)
  const handleShareImage = useCallback(async (imageUrl: string) => {
    const isDataOrBlob = imageUrl.startsWith('data:') || imageUrl.startsWith('blob:');
    try {
      if (typeof ClipboardItem !== 'undefined' && navigator.clipboard?.write) {
        const res = await fetch(imageUrl);
        if (res.ok) {
          const rawBlob = await res.blob();
          if (rawBlob.type.startsWith('image/')) {
            let pngBlob = rawBlob;
            // Chromium ClipboardItem requires image/png; transcode JPEG/WebP via offscreen canvas
            if (rawBlob.type !== 'image/png' && typeof document !== 'undefined') {
              try {
                const bitmapUrl = URL.createObjectURL(rawBlob);
                const imgEl = await new Promise<HTMLImageElement>((resolve, reject) => {
                  const el = new Image();
                  el.onload = () => resolve(el);
                  el.onerror = reject;
                  el.src = bitmapUrl;
                });
                const canvas = document.createElement('canvas');
                canvas.width = imgEl.naturalWidth || imgEl.width;
                canvas.height = imgEl.naturalHeight || imgEl.height;
                const ctx = canvas.getContext('2d');
                if (ctx) {
                  ctx.drawImage(imgEl, 0, 0);
                  const converted = await new Promise<Blob | null>((resolve) =>
                    canvas.toBlob((b) => resolve(b), 'image/png'),
                  );
                  if (converted) pngBlob = converted;
                }
                URL.revokeObjectURL(bitmapUrl);
              } catch {
                // Keep original blob if transcoding fails
              }
            }
            await navigator.clipboard.write([new ClipboardItem({ [pngBlob.type]: pngBlob })]);
            const { toast } = await import('./Toast');
            toast.success('Copied Image', 'Image copied to clipboard.');
            return;
          }
        }
      }
      await navigator.clipboard.writeText(imageUrl);
      const { toast } = await import('./Toast');
      toast.success('Copied', isDataOrBlob ? 'Image data copied to clipboard.' : 'Image URL copied to clipboard.');
    } catch {
      try {
        await navigator.clipboard.writeText(imageUrl);
        const { toast } = await import('./Toast');
        toast.success('Copied', isDataOrBlob ? 'Image data copied to clipboard.' : 'Image URL copied to clipboard.');
      } catch {
        const { toast } = await import('./Toast');
        toast.error('Copy Failed', 'Clipboard access was blocked by the browser.');
      }
    }
  }, []);

  // Download image
  const handleDownloadImage = useCallback(async (imageUrl: string) => {
    const triggerDownload = (href: string, filename: string) => {
      const a = document.createElement('a');
      a.href = href;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    };
    const filename = `ai-generated-${Date.now()}.png`;
    if (imageUrl.startsWith('data:image/') || imageUrl.startsWith('blob:')) {
      triggerDownload(imageUrl, filename);
      return;
    }
    try {
      const response = await fetch(imageUrl);
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      triggerDownload(url, filename);
      window.URL.revokeObjectURL(url);
    } catch {
      const { toast } = await import('./Toast');
      toast.error('Download Failed', 'Image host blocked direct download.');
    }
  }, []);

  const markdownComponents = useMemo<Components>(() => ({
    code({ className, children, ...props }) {
      const match = /language-([\w+#.-]+)/.exec(className || '');
      const codeString = String(children).replace(/\n$/, '');
      const isInline = !match && !String(children).includes('\n');

      if (isInline) {
        return (
          <code
            className="markdown-inline-code"
            {...props}
          >
            {children}
          </code>
        );
      }

      return (
        <CollapsibleCode
          language={match?.[1] || 'text'}
          codeString={codeString}
          onCopy={handleCopy}
          msgId="markdown"
        />
      );
    },
    p({ children }) {
      return <p>{children}</p>;
    },
    ul({ children }) {
      return <ul className="markdown-list markdown-list--unordered">{children}</ul>;
    },
    ol({ children }) {
      return <ol className="markdown-list markdown-list--ordered">{children}</ol>;
    },
    li({ children, className, node }) {
      const isTaskItem = className?.includes('task-list-item') || false;
      const checkbox = node?.children[0];
      const isChecked = checkbox?.type === 'element' && checkbox.properties.checked === true;

      if (isTaskItem) {
        const taskChildren = React.Children.toArray(children).filter((child) => (
          !(React.isValidElement<{ type?: string }>(child) && child.type === 'input')
        ));
        return (
          <li className="markdown-task-item">
            <span className={`markdown-task-check ${isChecked ? 'is-checked' : ''}`}>
              {isChecked && <Check size={10} aria-hidden="true" />}
            </span>
            <span className={`min-w-0 ${isChecked ? 'line-through text-gray-500' : ''}`}>
              {taskChildren}
            </span>
          </li>
        );
      }

      return <li>{children}</li>;
    },
    img({ src, alt }) {
      if (typeof src !== 'string' || !src) return null;
      return (
        <CollapsibleImage
          src={src}
          alt={alt || ''}
          onLightbox={setLightboxImage}
          onShare={handleShareImage}
          onDownload={handleDownloadImage}
        />
      );
    },
    strong({ children }) {
      return <strong>{children}</strong>;
    },
    em({ children }) {
      return <em>{children}</em>;
    },
    h1({ children }) {
      return <h1>{children}</h1>;
    },
    h2({ children }) {
      return <h2>{children}</h2>;
    },
    h3({ children }) {
      return <h3>{children}</h3>;
    },
    h4({ children }) {
      return <h4>{children}</h4>;
    },
    h5({ children }) {
      return <h5>{children}</h5>;
    },
    h6({ children }) {
      return <h6>{children}</h6>;
    },
    blockquote({ children }) {
      return <blockquote>{children}</blockquote>;
    },
    a({ href, children }) {
      if (!href) return <>{children}</>;

      if (/^https?:\/\//i.test(href)) {
        const lower = href.toLowerCase();
        const path = lower.split('?')[0];
        const imageExtensions = ['.png', '.jpg', '.jpeg', '.gif', '.webp', '.svg', '.bmp'];
        const isImageUrl = imageExtensions.some((extension) => path.endsWith(extension)) ||
          (lower.includes('blob.core.windows.net') && lower.includes('image')) ||
          lower.includes('oaidalleapi');
        const isVideoUrl = ['.mp4', '.webm', '.mov', '.avi'].some((extension) => path.endsWith(extension));

        if (isImageUrl) {
          return (
            <CollapsibleImage
              src={href}
              alt={typeof children === 'string' ? children : 'Image'}
              onLightbox={setLightboxImage}
              onShare={handleShareImage}
              onDownload={handleDownloadImage}
            />
          );
        }

        if (isVideoUrl) {
          return (
            <div className="markdown-video">
              <video src={href} controls preload="metadata" />
              <button
                onClick={() => handleDownloadImage(href)}
                className="markdown-video-download"
              >
                <Download size={12} /> Download
              </button>
            </div>
          );
        }

        return <LinkPreviewCard href={href}>{children}</LinkPreviewCard>;
      }

      return (
        <a
          href={/^https?:\/\//i.test(href) ? href : '#'}
          target={/^https?:\/\//i.test(href) ? '_blank' : undefined}
          rel={/^https?:\/\//i.test(href) ? 'noopener noreferrer' : undefined}
          className="markdown-link"
        >
          {children}
        </a>
      );
    },
    table({ children }) {
      return (
        <div className="markdown-table-wrap">
          <table>{children}</table>
        </div>
      );
    },
    thead({ children }) {
      return <thead>{children}</thead>;
    },
    tbody({ children }) {
      return <tbody>{children}</tbody>;
    },
    tr({ children }) {
      return <tr>{children}</tr>;
    },
    th({ children }) {
      return <th>{children}</th>;
    },
    td({ children }) {
      return <td>{children}</td>;
    },
    hr() {
      return <hr />;
    },
    del({ children }) {
      return <del>{children}</del>;
    },
    kbd({ children }) {
      return <kbd>{children}</kbd>;
    },
    mark({ children }) {
      return <mark>{children}</mark>;
    },
    pre({ children }) {
      return <>{children}</>;
    },
  }), [handleCopy, handleDownloadImage, handleShareImage]);

  // Text-to-speech for agent messages using ElevenLabs with agent-specific voices
  const handleSpeak = async (messageId: string, text: string) => {
    // If already playing this message, stop it (toggle off)
    if (speakingMessageId === messageId) {
      // Stop ElevenLabs audio
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current.currentTime = 0;
        audioRef.current = null;
      }
      // Stop browser speech synthesis
      window.speechSynthesis.cancel();
      setSpeakingMessageId(null);
      setIsTTSLoading(null);
      return;
    }

    // Stop any currently playing audio (from another message)
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
      audioRef.current = null;
    }
    // Stop any browser speech
    window.speechSynthesis.cancel();

    // Get voice for current agent
    const agentId = agentSettings.agentId || 'default';
    const voiceConfig = AGENT_VOICE_MAP[agentId] || AGENT_VOICE_MAP['default'];

    setIsTTSLoading(messageId);
    setSpeakingMessageId(messageId);

    try {
      // Call TTS API (returns 204 in preview mode to use browser speech synthesis)
      const response = await ttsService.synthesize(text, voiceConfig.voiceId);

      if (!response.ok || response.status === 204) {
        setIsTTSLoading(null);
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.rate = 1;
        utterance.pitch = 1;
        utterance.onend = () => setSpeakingMessageId(null);
        utterance.onerror = () => setSpeakingMessageId(null);
        window.speechSynthesis.speak(utterance);
        return;
      }

      // Get audio blob and create URL
      const audioBlob = await response.blob();
      const audioUrl = URL.createObjectURL(audioBlob);

      // Create and play audio
      const audio = new Audio(audioUrl);
      audioRef.current = audio;

      audio.onended = () => {
        setSpeakingMessageId(null);
        URL.revokeObjectURL(audioUrl);
        audioRef.current = null;
      };

      audio.onerror = () => {
        setSpeakingMessageId(null);
        setIsTTSLoading(null);
        URL.revokeObjectURL(audioUrl);
        audioRef.current = null;
        // Fallback to browser synthesis
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.rate = 1;
        utterance.pitch = 1;
        utterance.onend = () => setSpeakingMessageId(null);
        window.speechSynthesis.speak(utterance);
      };

      setIsTTSLoading(null);
      await audio.play();

    } catch (error) {
      console.error('TTS error:', error);
      setIsTTSLoading(null);
      // Fallback to browser speech synthesis
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.rate = 1;
      utterance.pitch = 1;
      utterance.onend = () => setSpeakingMessageId(null);
      utterance.onerror = () => setSpeakingMessageId(null);
      window.speechSynthesis.speak(utterance);
    }
  };

  // Start editing a user message
  const startEditing = (messageId: string, text: string) => {
    setEditingMessageId(messageId);
    setEditingText(text);
  };

  // Submit edited message
  const submitEdit = () => {
    if (editingMessageId && editingText.trim()) {
      if (onEditMessage) {
        onEditMessage(editingMessageId, editingText.trim());
      } else {
        // Fallback: just resend as new message
        onSend(editingText.trim());
      }
      setEditingMessageId(null);
      setEditingText("");
    }
  };

  // Cancel editing
  const cancelEdit = () => {
    setEditingMessageId(null);
    setEditingText("");
  };

  const setWorkspace = (mode: WorkspaceMode) => {
    onUpdateSettings({ ...agentSettings, workspaceMode: mode });
  };

  const mountPortal = (url: string) => {
    onUpdateSettings({ ...agentSettings, portalUrl: url, workspaceMode: 'PORTAL' });
  };

  const handleCanvasEdit = (content: string) => {
    onUpdateSettings({
      ...agentSettings,
      canvas: { ...agentSettings.canvas, content }
    });
  };

  const onFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      addPendingFiles(e.target.files);
    }
    // Reset the input so the same file can be selected again or more files added incrementally
    e.target.value = '';
  };

  const renderCanvasContent = () => {
    const { type, content } = agentSettings.canvas;

    switch (type) {
      case 'html':
        return (
          <div className="w-full h-full bg-white rounded shadow-2xl overflow-hidden border border-gray-300 ring-4 ring-black">
            <iframe srcDoc={content} className="w-full h-full border-none" title="Canvas Preview" />
          </div>
        );
      case 'video':
        return (
          <div className="w-full h-full bg-black rounded flex items-center justify-center overflow-hidden">
            {content.includes('youtube.com') || content.includes('vimeo.com') ? (
              <iframe src={content} className="w-full h-full aspect-video" allowFullScreen title="Video Player" />
            ) : (
              <video src={content} controls className="max-w-full max-h-full" />
            )}
          </div>
        );
      case 'image':
        return (
          <div className="w-full h-full flex items-center justify-center bg-[#050505] p-4">
            <img src={content} alt="Sync Asset" className="max-w-full max-h-full object-contain rounded shadow-[0_0_50px_rgba(34,211,238,0.2)]" />
          </div>
        );
      case 'code':
      case 'text':
      default:
        return (
          <textarea
            value={content}
            onChange={(e) => handleCanvasEdit(e.target.value)}
            spellCheck="false"
            className={`w-full h-full bg-transparent outline-none resize-none leading-relaxed custom-scrollbar ${type === 'code' ? 'font-mono text-cyan-300/80 text-sm' : 'font-serif text-gray-400 text-lg'}`}
            placeholder="Start typing or let AI generate content here..."
          />
        );
    }
  };

  return (
    <main
      className="chat-workspace relative flex-grow flex flex-col min-h-0 overflow-hidden z-10 bg-[#020408]"
    >
      {/* Scoped 60fps GPU-accelerated electric HUD animations */}
      <style>{`
        @keyframes chatHudScan {
          0% { transform: translateY(-22%); opacity: 0; }
          12% { opacity: 0.9; }
          88% { opacity: 0.9; }
          100% { transform: translateY(120vh); opacity: 0; }
        }
        @keyframes chatHudBeam {
          0% { transform: translateX(-120%); opacity: 0; }
          18% { opacity: 1; }
          82% { opacity: 1; }
          100% { transform: translateX(240%); opacity: 0; }
        }
        @keyframes chatHudShimmer {
          0% { transform: translateX(-120%) skewX(-20deg); }
          100% { transform: translateX(300%) skewX(-20deg); }
        }
        @keyframes chatHudCursorPulse {
          0%, 48% { opacity: 1; box-shadow: 0 0 10px #00f0ff, 0 0 18px rgba(0,240,255,0.65); }
          52%, 100% { opacity: 0.25; box-shadow: 0 0 3px rgba(0,240,255,0.3); }
        }
        @keyframes chatHudWaveBar {
          0%, 100% { transform: scaleY(0.3); opacity: 0.65; }
          50% { transform: scaleY(1); opacity: 1; }
        }
        @keyframes chatHudComposerPulse {
          0%, 100% { box-shadow: 0 0 0 1px rgba(0,240,255,0.45), 0 0 16px rgba(0,240,255,0.18), inset 0 0 12px rgba(0,240,255,0.05); }
          50% { box-shadow: 0 0 0 1px rgba(0,240,255,0.85), 0 0 26px rgba(0,240,255,0.32), inset 0 0 16px rgba(0,240,255,0.1); }
        }
        @keyframes chatHudRecordPulse {
          0%, 100% { box-shadow: 0 0 0 1px rgba(248,113,113,0.55), 0 0 16px rgba(239,68,68,0.22); }
          50% { box-shadow: 0 0 0 1px rgba(248,113,113,0.95), 0 0 26px rgba(239,68,68,0.42); }
        }
        @keyframes chatHudDotPulse {
          0%, 100% { opacity: 0.65; transform: scale(0.9); }
          50% { opacity: 1; transform: scale(1.2); }
        }
        .chat-hud-scan { animation: chatHudScan 11s linear infinite; }
        .chat-hud-beam { animation: chatHudBeam 4.4s ease-in-out infinite; }
        .chat-hud-shimmer { animation: chatHudShimmer 2.4s ease-in-out infinite; }
        .chat-hud-cursor { animation: chatHudCursorPulse 1s steps(1, end) infinite; }
        .chat-hud-wave-bar { transform-origin: center; animation: chatHudWaveBar 1s ease-in-out infinite; }
        .chat-hud-dot-pulse { animation: chatHudDotPulse 2.1s ease-in-out infinite; }
        .chat-hud-input:focus { animation: chatHudComposerPulse 2.6s ease-in-out infinite; }
        .chat-hud-input--recording { animation: chatHudRecordPulse 1.3s ease-in-out infinite; }

        @media (prefers-reduced-motion: reduce) {
          .chat-hud-scan,
          .chat-hud-beam,
          .chat-hud-shimmer,
          .chat-hud-cursor,
          .chat-hud-wave-bar,
          .chat-hud-dot-pulse,
          .chat-hud-input:focus,
          .chat-hud-input--recording {
            animation: none !important;
          }
        }
      `}</style>

      {/* Pinned full-bleed background artwork + deep-dark smoked scrim (matched to Overlay) */}
      <div
        className="pointer-events-none absolute inset-0 z-0 bg-cover bg-center bg-no-repeat"
        style={{ backgroundImage: "url('/839288080575578381.jpg')" }}
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute inset-0 z-0 bg-gradient-to-b from-[#020408]/78 via-[#040812]/76 to-[#020408]/84 backdrop-blur-[2px]"
        aria-hidden="true"
      />

      {/* Faint cyan coordinate grid */}
      <div
        className="pointer-events-none absolute inset-0 z-0"
        style={{
          backgroundImage:
            'linear-gradient(rgba(0,240,255,0.022) 1px, transparent 1px), linear-gradient(90deg, rgba(0,240,255,0.022) 1px, transparent 1px)',
          backgroundSize: '44px 44px',
        }}
        aria-hidden="true"
      />
      {/* Ultra-subtle horizontal scanline texture */}
      <div
        className="pointer-events-none absolute inset-0 z-0 opacity-[0.018]"
        style={{
          backgroundImage:
            'repeating-linear-gradient(0deg, #00f0ff 0px, #00f0ff 1px, transparent 1px, transparent 4px)',
        }}
        aria-hidden="true"
      />
      {/* Slow vertical electric sweep */}
      <div
        className="chat-hud-scan pointer-events-none absolute inset-x-0 top-0 z-0 h-20"
        style={{
          background:
            'linear-gradient(180deg, transparent 0%, rgba(0,240,255,0.015) 72%, rgba(0,240,255,0.06) 98%, transparent 100%)',
        }}
        aria-hidden="true"
      />

      <div className="flex-1 flex flex-col relative overflow-hidden min-h-0 z-10">
        {/* CHAT VIEW */}
        <div
          className={`absolute inset-0 flex flex-col overflow-y-auto custom-scrollbar transition-opacity duration-300 ${agentSettings.workspaceMode === 'CHAT' ? 'opacity-100 z-10' : 'opacity-0 pointer-events-none'}`}
          ref={scrollRef}
          onScroll={handleMessagesScroll}
          onWheel={handleMessagesWheel}
        >
          {/* Message count telemetry header - non-sticky so it scrolls with content */}
          {messages.length > 0 && (
            <div className="relative flex-shrink-0 flex items-center justify-between px-4 sm:px-6 py-2 bg-[#020408]/92 backdrop-blur-sm border-b border-slate-800/80">
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="relative flex h-2 w-2 items-center justify-center shrink-0" aria-hidden="true">
                  <span className="absolute inline-flex h-full w-full rounded-full bg-[#00ff88] opacity-65 animate-ping" />
                  <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-[#00f0ff] shadow-[0_0_6px_#00f0ff]" />
                </span>
                <span className="font-mono text-[10px] sm:text-[11px] tracking-[0.2em] uppercase text-[#e2e8f0]/90 whitespace-nowrap">
                  MESSAGE_STREAM <span className="text-slate-700 mx-1">//</span>{' '}
                  <span className="text-[#00ff88] tabular-nums">{messages.length}</span>{' '}
                  <span className="text-[#64748b]">PACKET{messages.length !== 1 ? 'S' : ''}</span>
                </span>
                {(() => {
                  const persona = getAgentCatalog(agentSettings.agentId || '');
                  const iconKey = persona?.icon || 'sparkles';
                  const PersonaIcon =
                    iconKey === 'crown' ? Crown :
                    iconKey === 'heart' ? Heart :
                    iconKey === 'moon' ? Moon :
                    iconKey === 'compass' ? Compass :
                    iconKey === 'radio' ? Radio :
                    iconKey === 'wand' ? Wand2 :
                    iconKey === 'swords' ? Swords :
                    iconKey === 'cpu' ? Cpu :
                    iconKey === 'atom' ? Atom :
                    iconKey === 'flame' ? Flame :
                    iconKey === 'trophy' ? Trophy :
                    iconKey === 'gem' ? Gem :
                    Sparkles;
                  const accentClass =
                    persona?.accentColor === 'amber' ? 'border-amber-400/40 bg-[#140e02] text-amber-300' :
                    persona?.accentColor === 'pink' ? 'border-pink-400/40 bg-[#14040c] text-pink-300' :
                    persona?.accentColor === 'emerald' ? 'border-emerald-400/40 bg-[#03120c] text-emerald-300' :
                    persona?.accentColor === 'violet' ? 'border-violet-400/40 bg-[#0c0614] text-violet-300' :
                    persona?.accentColor === 'slate' ? 'border-slate-500/40 bg-[#0a0f18] text-slate-300' :
                    'border-[#00f0ff]/35 bg-[#031018] text-[#00f0ff]';
                  const rawLabel = persona?.label || displayAgentName;
                  const label = rawLabel.toLowerCase() === 'my mickey ai assistant' ? 'Mickey AI' : rawLabel;
                  return (
                    <span
                      data-chat-persona-badge="true"
                      className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 font-mono text-[9.5px] font-semibold tracking-wider truncate max-w-[160px] ${accentClass}`}
                      title={`Active persona: ${label}`}
                    >
                      <PersonaIcon size={10} className="shrink-0" />
                      <span className="truncate">{label}</span>
                    </span>
                  );
                })()}
              </div>
              <button
                onClick={handleToggleSearch}
                className={`relative flex items-center gap-1.5 rounded-md border px-2 py-1 font-mono text-[10px] tracking-wider transition-all ${
                  searchOpen
                    ? 'border-[#00f0ff]/55 bg-[#031018] text-[#00f0ff] shadow-[0_0_10px_rgba(0,240,255,0.18)]'
                    : 'border-slate-800 bg-[#03060b] text-[#64748b] hover:border-[#00f0ff]/40 hover:text-[#00f0ff] hover:bg-[#031018]'
                }`}
                title="Search messages"
              >
                <Search size={12} />
                <span className="hidden sm:inline uppercase">Scan</span>
              </button>
            </div>
          )}

          {/* Search Bar (slides open) */}
          {searchOpen && (
            <div className="relative flex-shrink-0 px-4 sm:px-6 py-2.5 border-b border-slate-800/85 bg-[#03060b]/95 backdrop-blur-md shadow-[0_6px_24px_rgba(0,0,0,0.75)] animate-in fade-in slide-in-from-top-2 duration-200">
              <span className="pointer-events-none absolute bottom-0 left-0 h-2 w-2 border-b border-l border-[#00f0ff]/60" aria-hidden="true" />
              <span className="pointer-events-none absolute bottom-0 right-0 h-2 w-2 border-b border-r border-[#00f0ff]/60" aria-hidden="true" />
              <div className="relative flex items-center">
                <span className="absolute left-3 h-1.5 w-1.5 rounded-full bg-[#00f0ff] shadow-[0_0_5px_#00f0ff] animate-pulse" aria-hidden="true" />
                <input
                  ref={searchInputRef}
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="SCAN_STREAM // Filter message packets..."
                  className="w-full bg-[#020408] border border-slate-800 rounded-lg pl-8 pr-8 py-1.5 font-mono text-xs text-[#e2e8f0] placeholder:text-[#475569] focus:outline-none focus:border-[#00f0ff]/60 focus:shadow-[0_0_10px_rgba(0,240,255,0.14)] transition-all"
                />
                {searchQuery && (
                  <button onClick={() => setSearchQuery("")} className="absolute right-2.5 text-[#64748b] hover:text-[#00f0ff] transition-colors">
                    <X size={12} />
                  </button>
                )}
              </div>
              {searchQuery && (
                <span className="font-mono text-[10px] tracking-[0.14em] uppercase text-[#00f0ff]/80 mt-1.5 block">
                  {filteredMessages.length} MATCH{filteredMessages.length !== 1 ? 'ES' : ''} FOUND
                </span>
              )}
            </div>
          )}

          {/* Pinned Messages Section */}
          {pinnedMessages.length > 0 && !searchOpen && (
            <div className="relative flex-shrink-0 px-4 sm:px-6 py-2 border-b border-[#ffaa00]/30 bg-[#090602]/92 backdrop-blur-sm">
              <span className="pointer-events-none absolute top-0 left-0 h-2 w-2 border-t border-l border-[#ffaa00]/65" aria-hidden="true" />
              <span className="pointer-events-none absolute top-0 right-0 h-2 w-2 border-t border-r border-[#ffaa00]/65" aria-hidden="true" />
              <div className="flex items-center gap-2 mb-1.5">
                <span className="h-1.5 w-1.5 rounded-full bg-[#ffaa00] shadow-[0_0_5px_#ffaa00] animate-pulse" aria-hidden="true" />
                <Pin size={11} className="text-[#ffaa00]" />
                <span className="font-mono text-[10px] text-[#ffaa00]/90 font-semibold uppercase tracking-[0.2em]">
                  Pinned_Packets // {pinnedMessages.length}
                </span>
              </div>
              <div className="space-y-1 max-h-24 overflow-y-auto custom-scrollbar">
                {pinnedMessages.map(pm => (
                  <div key={pm.id} className="flex items-start gap-2 group/pin px-2 py-1 rounded bg-[#030508] border border-slate-800/80 hover:border-[#ffaa00]/35 transition-colors">
                    <span className="font-mono text-[10px] text-[#ffaa00]/75 shrink-0 mt-0.5 tabular-nums">[{pm.timestamp}]</span>
                    <p className="text-[11px] text-[#e2e8f0]/85 truncate flex-1">{pm.text.slice(0, 120)}{pm.text.length > 120 ? '...' : ''}</p>
                    <button onClick={() => handleTogglePin(pm.id)} className="opacity-0 group-hover/pin:opacity-100 text-[#64748b] hover:text-[#ffaa00] transition-all shrink-0">
                      <X size={10} />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
          <div className="flex flex-col p-4 sm:p-6">
            {filteredMessages.map((msg) => {
              const errorInfo = !msg.isStreaming ? getMessageErrorInfo(msg) : null;
              return (
              <div key={msg.id} className={`group mb-7 animate-in fade-in slide-in-from-bottom-2 duration-300 flex flex-col ${msg.sender === 'YOU' ? 'items-end' : 'items-start'}`}>
                <div className={`flex items-center gap-2.5 mb-1.5 ${msg.sender === 'YOU' ? 'flex-row-reverse' : 'flex-row'}`}>
                  {msg.sender === 'AGENT' && (
                    <MickeyCoinIcon size="sm" showOuterRing={false} spinMode="coin" alt={displayAgentName} />
                  )}
                  <span
                    className={`inline-flex items-center gap-1.5 font-mono font-bold text-[10px] tracking-[0.18em] uppercase px-2 py-0.5 rounded border ${
                      msg.sender === 'YOU'
                        ? 'bg-[#03120c] text-[#00ff88] border-[#00ff88]/35'
                        : errorInfo?.tone === 'amber'
                          ? 'bg-[#120c02] text-[#ffaa00] border-[#ffaa00]/45'
                          : errorInfo?.tone === 'red'
                            ? 'bg-[#140507] text-red-400 border-red-500/45'
                            : 'bg-[#031018] text-[#00f0ff] border-[#00f0ff]/35'
                    }`}
                  >
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${
                        msg.sender === 'YOU'
                          ? 'bg-[#00ff88] shadow-[0_0_5px_#00ff88]'
                          : errorInfo?.tone === 'amber'
                            ? 'bg-[#ffaa00] shadow-[0_0_5px_#ffaa00]'
                            : errorInfo?.tone === 'red'
                              ? 'bg-red-400 shadow-[0_0_5px_#f87171]'
                              : 'bg-[#00f0ff] shadow-[0_0_5px_#00f0ff]'
                      }`}
                      aria-hidden="true"
                    />
                    {msg.sender === 'AGENT' ? displayAgentName : msg.sender}
                  </span>
                  <span className="font-mono text-[9.5px] text-[#64748b] select-none tabular-nums">[{msg.timestamp}]</span>
                  {msg.sender === 'AGENT' && msg.dataMode && msg.dataMode !== 'live' && (
                    <DataModeBadge dataMode={msg.dataMode} provider={msg.provider} />
                  )}
                </div>

                {msg.sender === 'AGENT' && editingMessageId !== msg.id && !msg.isImage ? (
                  /* Assistant Message — Independent stacked blocks (fit-content images, standalone code blocks, separate text blocks) */
                  <div className="flex flex-col items-start gap-2.5 max-w-[88%] sm:max-w-[78%] mb-2">
                    {msg.toolEvents && msg.toolEvents.length > 0 && (
                      <ToolEventPills events={msg.toolEvents} />
                    )}
                    {(msg.mode === 'web-search' || msg.mode === 'deep-search') && (
                      <div className="w-full">
                        <ResearchProgressCard
                          mode={msg.mode}
                          stage={msg.researchStage}
                          isStreaming={msg.isStreaming}
                        />
                      </div>
                    )}
                    {(
                      msg.mode === 'thinking' ||
                      Boolean(msg.reasoningTrace) ||
                      Boolean(msg.thinkingSteps && msg.thinkingSteps.length > 0)
                    ) && (
                      <div className="w-full">
                        <ThinkingProcessAccordion
                          steps={msg.thinkingSteps}
                          reasoningTrace={msg.reasoningTrace}
                          hasReasoning={msg.hasReasoning}
                          note={msg.thinkingNote}
                          isStreaming={msg.isStreaming && !msg.text}
                        />
                      </div>
                    )}
                    {(msg.mode === 'create-image' || msg.mode === 'create-video') && msg.isStreaming && !msg.media && (
                      <div className="w-full max-w-[420px]">
                        <MediaScannerCard
                          kind={msg.mode === 'create-video' ? 'video' : 'image'}
                          progress={msg.mediaProgress}
                          label={msg.mediaStatusLabel}
                        />
                      </div>
                    )}
                    {/* Independent Image Block — hugs image tightly (width: fit-content, max-width: min(100%, 420px)) */}
                    {msg.media?.kind === 'image' && (
                      <CollapsibleImage
                        src={msg.media.url}
                        alt={msg.media.alt || 'Generated Image'}
                        onLightbox={setLightboxImage}
                        onShare={handleShareImage}
                        onDownload={handleDownloadImage}
                      />
                    )}
                    {/* Independent Video Block */}
                    {msg.media?.kind === 'video' && (
                      <div className="w-full max-w-[520px]">
                        <GeneratedVideoCard
                          media={msg.media}
                          dataMode={msg.dataMode}
                          onDownload={async (url, filename) => {
                            const trigger = (href: string) => {
                              const a = document.createElement('a');
                              a.href = href;
                              a.download = filename;
                              a.rel = 'noopener noreferrer';
                              document.body.appendChild(a);
                              a.click();
                              document.body.removeChild(a);
                            };
                            if (url.startsWith('blob:') || url.startsWith('data:video/')) {
                              trigger(url);
                              return;
                            }
                            try {
                              const res = await fetch(url);
                              if (!res.ok) throw new Error(`HTTP ${res.status}`);
                              const blob = await res.blob();
                              const objectUrl = URL.createObjectURL(blob);
                              trigger(objectUrl);
                              window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1500);
                            } catch {
                              trigger(url);
                            }
                          }}
                        />
                      </div>
                    )}
                    {/* Error Card OR Segmented Text & Code Blocks */}
                    {errorInfo ? (
                      <div
                        className={`relative w-fit max-w-full rounded-lg border p-3.5 space-y-2.5 bg-[#04080f]/92 backdrop-blur-sm shadow-[0_8px_24px_rgba(0,0,0,0.78)] ${
                          errorInfo.tone === 'amber'
                            ? 'border-amber-500/35 border-l-2 border-l-[#ffaa00]/90'
                            : 'border-red-500/35 border-l-2 border-l-red-400/90'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 flex-wrap">
                          <span
                            className={`inline-flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-[0.16em] ${
                              errorInfo.tone === 'amber' ? 'text-[#ffaa00]' : 'text-red-400'
                            }`}
                          >
                            <AlertCircle size={13} className="shrink-0" />
                            {errorInfo.code}
                          </span>
                          {onRegenerateResponse && (
                            <button
                              type="button"
                              onClick={() => onRegenerateResponse()}
                              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded border font-mono text-[10px] font-bold uppercase tracking-[0.14em] transition-all ${
                                errorInfo.tone === 'amber'
                                  ? 'bg-[#120c02] border-[#ffaa00]/45 text-[#ffaa00] hover:bg-[#1a1103] hover:border-[#ffaa00]'
                                  : 'bg-[#140507] border-red-500/45 text-red-300 hover:bg-[#1d080c] hover:border-red-400'
                              }`}
                            >
                              <RefreshCw size={10} />
                              Retry
                            </button>
                          )}
                        </div>
                        <p className="font-mono text-[12px] leading-relaxed text-[#cbd5e1]">
                          {errorInfo.detail}
                        </p>
                      </div>
                    ) : (
                      <AssistantSegmentedBlocks
                        msgId={msg.id}
                        text={msg.text}
                        isStreaming={msg.isStreaming}
                        animateReveal={animatedMsgIdsRef.current.has(msg.id)}
                        components={markdownComponents}
                        onRevealTick={scrollToBottomIfNear}
                        onRevealProgress={handleRevealProgress}
                        onCopy={handleCopy}
                        onLightbox={setLightboxImage}
                        onCopyImage={handleShareImage}
                        onDownloadImage={handleDownloadImage}
                      />
                    )}
                    {msg.interactivePrompt && (
                      <div className="w-full">
                        <AgentPromptCard
                          prompt={msg.interactivePrompt}
                          onSelectOption={(choice) => {
                            if (msg.interactivePrompt?.kind === 'approval') {
                              const lower = choice.toLowerCase();
                              if (lower === 'approve' || lower.startsWith('confirm') || lower === 'yes') {
                                onSend(`Approved: ${msg.interactivePrompt.prompt}. Please proceed.`);
                              } else {
                                onSend(`Cancelled: Do not proceed with "${msg.interactivePrompt.prompt}".`);
                              }
                            } else {
                              onSend(choice);
                            }
                          }}
                        />
                      </div>
                    )}
                    {msg.sources && msg.sources.length > 0 && (
                      <div className="w-full">
                        <SourceCitationCards sources={msg.sources} onOpenPortal={mountPortal} />
                      </div>
                    )}
                    {msg.groundingUrls && msg.groundingUrls.length > 0 && (
                      <div className="flex flex-wrap gap-2">
                        {msg.groundingUrls.map((url, i) => (
                          <button key={i} onClick={() => mountPortal(url)} className="flex items-center gap-1.5 font-mono text-[9.5px] tracking-wider text-[#00f0ff] hover:text-white transition-all bg-[#031018] hover:bg-[#051a28] px-2.5 py-1 rounded border border-[#00f0ff]/30 hover:border-[#00f0ff]/70">
                            <Globe size={10} /> OPEN_PORTAL_{i + 1}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                ) : (
                <div
                  className={`relative max-w-[88%] sm:max-w-[78%] px-4 py-3 mb-2 rounded-lg backdrop-blur-sm bg-[#04080f]/92 border ${
                    msg.sender === 'YOU'
                      ? 'text-right border-slate-800/85 border-r-2 border-r-[#00ff88]/90 shadow-[0_8px_24px_rgba(0,0,0,0.7),inset_0_1px_0_rgba(0,255,136,0.06)]'
                      : 'text-left border-slate-800/85 border-l-2 border-l-[#00f0ff]/90 shadow-[0_8px_24px_rgba(0,0,0,0.7),inset_0_1px_0_rgba(0,240,255,0.06)]'
                  }`}
                >
                  {/* Subtle corner reticle ticks */}
                  <span
                    className={`pointer-events-none absolute top-0 h-2 w-2 border-t ${
                      msg.sender === 'YOU'
                        ? 'left-0 border-l border-[#00ff88]/40'
                        : 'right-0 border-r border-[#00f0ff]/40'
                    }`}
                    aria-hidden="true"
                  />
                  <span
                    className={`pointer-events-none absolute bottom-0 h-2 w-2 border-b ${
                      msg.sender === 'YOU'
                        ? 'left-0 border-l border-[#00ff88]/40'
                        : 'right-0 border-r border-[#00f0ff]/40'
                    }`}
                    aria-hidden="true"
                  />
                  {/* Editing mode for user messages */}
                  {editingMessageId === msg.id ? (
                    <div className="flex flex-col gap-2">
                      <input
                        type="text"
                        value={editingText}
                        onChange={(e) => setEditingText(e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && submitEdit()}
                        className="w-full bg-[#020408] border border-[#00ff88]/55 rounded-md px-3 py-2 text-[#e2e8f0] text-sm focus:outline-none focus:shadow-[0_0_10px_rgba(0,255,136,0.16)]"
                        autoFocus
                      />
                      <div className="flex gap-2 justify-end">
                        <button onClick={cancelEdit} className="font-mono text-[10px] text-slate-400 hover:text-[#e2e8f0] px-2.5 py-1 rounded border border-slate-800 hover:border-slate-700 transition-colors">
                          Cancel
                        </button>
                        <button onClick={submitEdit} className="font-mono text-[10px] text-[#00ff88] hover:text-emerald-200 px-2.5 py-1 bg-[#03120c] rounded border border-[#00ff88]/45 transition-all">
                          Send
                        </button>
                      </div>
                    </div>
                  ) : msg.isImage ? (
                    <div className="relative group/img overflow-hidden rounded-lg border border-slate-800 hover:border-[#00f0ff]/45 shadow-[0_10px_28px_rgba(0,0,0,0.8)] cursor-pointer transition-colors" onClick={() => onUpdateSettings({ ...agentSettings, canvas: { content: msg.text, type: 'image', title: 'Asset View' }, workspaceMode: 'CANVAS' })}>
                      <img src={msg.text} alt="Synth" className="max-w-full transition-transform duration-500 group-hover/img:scale-105" />
                    </div>
                  ) : msg.attachments && msg.attachments.length > 0 ? (
                    // Multi-attachment user message (staged images + documents + optional prompt)
                    <div className="space-y-3">
                      <div className="flex flex-wrap items-start gap-2.5">
                        {msg.attachments.map((att, idx) =>
                          att.type === 'image' && att.previewUrl ? (
                            <div
                              key={`${att.name}-${idx}`}
                              className="relative group/img overflow-hidden rounded-xl border border-cyan-400/35 bg-[#020408] shadow-lg w-28 h-28 sm:w-36 sm:h-36 cursor-pointer"
                              onClick={() => setLightboxImage(att.previewUrl!)}
                              title={att.name}
                            >
                              <img
                                src={att.previewUrl}
                                alt={att.name}
                                className="w-full h-full object-cover transition-transform duration-300 group-hover/img:scale-105"
                              />
                              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/45 to-transparent px-2 py-1 text-[9.5px] font-mono text-zinc-200 truncate">
                                {att.name}
                              </div>
                            </div>
                          ) : (
                            <div
                              key={`${att.name}-${idx}`}
                              className="relative flex items-center gap-2.5 px-3 py-2.5 rounded-xl border border-slate-700/85 bg-[#030710]/95 max-w-[260px]"
                            >
                              <span className="pointer-events-none absolute top-0 left-0 h-1.5 w-1.5 border-t border-l border-[#00f0ff]/55" aria-hidden="true" />
                              <span className="pointer-events-none absolute bottom-0 right-0 h-1.5 w-1.5 border-b border-r border-[#00ff88]/55" aria-hidden="true" />
                              <div className="flex-shrink-0 w-8 h-8 rounded-lg flex items-center justify-center bg-[#050b15] border border-slate-800">
                                {(() => {
                                  const t = att.type;
                                  if (t === 'pdf') return <FileText size={16} className="text-red-400" />;
                                  if (t === 'doc' || t === 'docx') return <FileText size={16} className="text-blue-400" />;
                                  if (t === 'csv' || t === 'tsv' || t === 'spreadsheet') return <Table2 size={16} className="text-[#00ff88]" />;
                                  if (t === 'code') return <FileCode size={16} className="text-[#ffaa00]" />;
                                  if (t === 'image') return <ImageIcon size={16} className="text-violet-400" />;
                                  return <FileText size={16} className="text-[#00f0ff]" />;
                                })()}
                              </div>
                              <div className="flex-1 min-w-0 text-left">
                                <p className="text-xs font-medium text-[#e2e8f0] truncate">{att.name}</p>
                                <p className="font-mono text-[10px] text-[#64748b] truncate">
                                  {att.type.toUpperCase()} &middot; {att.sizeBytes !== undefined ? formatAttachmentBytes(att.sizeBytes) : `${att.sizeKB} KB`}
                                  {att.meta ? ` · ${att.meta}` : ''}
                                </p>
                              </div>
                            </div>
                          ),
                        )}
                      </div>
                      {msg.text.trim() && (
                        <div className="markdown-body text-[15px] leading-[1.74] text-[#e2f1ff] max-w-none">
                          <ReactMarkdown
                            remarkPlugins={[remarkGfm, remarkMath, remarkBreaks]}
                            rehypePlugins={[rehypeKatex]}
                            components={markdownComponents}
                            skipHtml
                            urlTransform={defaultUrlTransform}
                          >
                            {msg.text.trim()}
                          </ReactMarkdown>
                        </div>
                      )}
                    </div>
                  ) : msg.imagePreview ? (
                    // User uploaded image with preview
                    <div className="space-y-3">
                      <div className="relative group/img overflow-hidden rounded-lg border border-[#00ff88]/30 shadow-lg max-w-[300px]">
                        <img src={msg.imagePreview} alt="Uploaded" className="max-w-full transition-transform duration-300 group-hover/img:scale-105" />
                      </div>
                      <p className="text-sm text-[#e2e8f0]">{msg.text.replace(/\[Uploaded Image:.*?\]\n\n/g, '')}</p>
                    </div>
                  ) : msg.fileAttachment ? (
                    // File upload card with proper icon and metadata
                    <div className={msg.text.trim() ? 'space-y-3' : ''}>
                      <div className="relative flex items-center gap-3 px-4 py-3 rounded-lg border border-slate-800 bg-[#020408] max-w-[340px]">
                        <span className="pointer-events-none absolute top-0 left-0 h-2 w-2 border-t border-l border-[#00f0ff]/50" aria-hidden="true" />
                        <span className="pointer-events-none absolute bottom-0 right-0 h-2 w-2 border-b border-r border-[#00ff88]/50" aria-hidden="true" />
                        <div className="flex-shrink-0 w-10 h-10 rounded-lg flex items-center justify-center bg-[#04080f] border border-slate-800">
                          {(() => {
                            const t = msg.fileAttachment!.type;
                            if (t === 'pdf') return <FileText size={20} className="text-red-400" />;
                            if (t === 'doc' || t === 'docx') return <FileText size={20} className="text-blue-400" />;
                            if (t === 'csv' || t === 'tsv' || t === 'spreadsheet') return <Table2 size={20} className="text-[#00ff88]" />;
                            if (t === 'code') return <FileCode size={20} className="text-[#ffaa00]" />;
                            if (t === 'image') return <ImageIcon size={20} className="text-violet-400" />;
                            if (t === 'video') return <Video size={20} className="text-pink-400" />;
                            return <FileText size={20} className="text-[#00f0ff]" />;
                          })()}
                        </div>
                        <div className="flex-1 min-w-0 text-left">
                          <p className="text-sm font-medium text-[#e2e8f0] truncate">{msg.fileAttachment!.name}</p>
                          <p className="font-mono text-[10.5px] text-[#64748b]">
                            {msg.fileAttachment!.type.toUpperCase()} &middot; {msg.fileAttachment!.sizeKB >= 1024 ? `${(msg.fileAttachment!.sizeKB / 1024).toFixed(1)}MB` : `${msg.fileAttachment!.sizeKB}KB`}
                            {msg.fileAttachment!.meta ? ` · ${msg.fileAttachment!.meta}` : ''}
                          </p>
                        </div>
                      </div>
                      {msg.text.trim() && (
                        <div className="markdown-body text-[15px] leading-[1.74] text-[#e2f1ff] max-w-none">
                          <ReactMarkdown
                            remarkPlugins={[remarkGfm, remarkMath, remarkBreaks]}
                            rehypePlugins={[rehypeKatex]}
                            components={markdownComponents}
                            skipHtml
                            urlTransform={defaultUrlTransform}
                          >
                            {msg.text.trim()}
                          </ReactMarkdown>
                        </div>
                      )}
                    </div>
                  ) : (
                    <TypewriterMarkdown
                      text={msg.text}
                      isStreaming={msg.isStreaming}
                      animateReveal={false}
                      components={markdownComponents}
                      onRevealTick={scrollToBottomIfNear}
                    />
                  )}
                </div>
                )}

                {/* Message Action Buttons — smoked obsidian micro-badges */}
                {editingMessageId !== msg.id && (
                  <div className={`flex items-center gap-1.5 mt-0.5 opacity-0 group-hover:opacity-100 transition-opacity duration-200 ${msg.sender === 'YOU' ? 'flex-row-reverse' : 'flex-row'}`}>
                    {msg.sender === 'AGENT' ? (
                      <>
                        {/* Agent Message Actions: Thumbs Up, Thumbs Down, Copy, Refresh, Share, Pin, Speaker */}
                        <button
                          onClick={() => handleLike(msg.id)}
                          className={`p-1.5 rounded-md border transition-all ${likedMessages.has(msg.id) ? 'text-[#00ff88] bg-[#03120c] border-[#00ff88]/50' : 'bg-[#03060b] border-slate-800/90 text-[#64748b] hover:text-[#00ff88] hover:bg-[#03120c] hover:border-[#00ff88]/40'}`}
                          title="Positive Feedback"
                        >
                          <ThumbsUp size={13} />
                        </button>
                        <button
                          onClick={() => handleDislike(msg.id)}
                          className={`p-1.5 rounded-md border transition-all ${dislikedMessages.has(msg.id) ? 'text-red-400 bg-[#140507] border-red-500/50' : 'bg-[#03060b] border-slate-800/90 text-[#64748b] hover:text-red-400 hover:bg-[#140507] hover:border-red-500/40'}`}
                          title="Negative Feedback"
                        >
                          <ThumbsDown size={13} />
                        </button>
                        <button
                          onClick={() => handleCopy(msg.id, extractProseOnly(msg.text))}
                          className={`p-1.5 rounded-md border transition-all ${copiedId === msg.id ? 'text-[#00f0ff] bg-[#031018] border-[#00f0ff]/55' : 'bg-[#03060b] border-slate-800/90 text-[#64748b] hover:text-[#00f0ff] hover:bg-[#031018] hover:border-[#00f0ff]/40'}`}
                          title={copiedId === msg.id ? "Copied text!" : "Copy Text"}
                        >
                          {copiedId === msg.id ? <Check size={13} /> : <Copy size={13} />}
                        </button>
                        <button
                          onClick={() => onRegenerateResponse?.()}
                          className="p-1.5 rounded-md border bg-[#03060b] border-slate-800/90 text-[#64748b] hover:text-violet-300 hover:bg-[#0c0614] hover:border-violet-400/40 transition-all"
                          title="Regenerate Response"
                        >
                          <RefreshCw size={13} />
                        </button>
                        <button
                          onClick={() => handleShare(msg.text)}
                          className="p-1.5 rounded-md border bg-[#03060b] border-slate-800/90 text-[#64748b] hover:text-sky-300 hover:bg-[#04101a] hover:border-sky-400/40 transition-all"
                          title="Share Response"
                        >
                          <Share2 size={13} />
                        </button>
                        <button
                          onClick={() => handleTogglePin(msg.id)}
                          className={`p-1.5 rounded-md border transition-all ${pinnedMessageIds.has(msg.id) ? 'text-[#ffaa00] bg-[#120c02] border-[#ffaa00]/50' : 'bg-[#03060b] border-slate-800/90 text-[#64748b] hover:text-[#ffaa00] hover:bg-[#120c02] hover:border-[#ffaa00]/40'}`}
                          title={pinnedMessageIds.has(msg.id) ? "Unpin message" : "Pin message"}
                        >
                          <Pin size={13} />
                        </button>
                        <button
                          onClick={() => handleSpeak(msg.id, msg.text)}
                          disabled={isTTSLoading === msg.id}
                          className={`p-1.5 rounded-md border transition-all ${isTTSLoading === msg.id
                            ? 'text-[#ffaa00] bg-[#120c02] border-[#ffaa00]/45 cursor-wait'
                            : speakingMessageId === msg.id
                              ? 'text-[#00f0ff] bg-[#031018] border-[#00f0ff]/60 animate-pulse'
                              : 'bg-[#03060b] border-slate-800/90 text-[#64748b] hover:text-[#00f0ff] hover:bg-[#031018] hover:border-[#00f0ff]/40'
                            }`}
                          title={
                            isTTSLoading === msg.id
                              ? "Loading voice..."
                              : speakingMessageId === msg.id
                                ? "Stop Speaking"
                                : "Listen to Response"
                          }
                        >
                          {isTTSLoading === msg.id ? (
                            <Loader2 size={13} className="animate-spin" />
                          ) : speakingMessageId === msg.id ? (
                            <VolumeX size={13} />
                          ) : (
                            <Volume2 size={13} />
                          )}
                        </button>
                      </>
                    ) : (
                      <>
                        {/* User Message Actions: Copy, Edit */}
                        <button
                          onClick={() => handleCopy(msg.id, msg.text)}
                          className={`p-1.5 rounded-md border transition-all ${copiedId === msg.id ? 'text-[#00ff88] bg-[#03120c] border-[#00ff88]/50' : 'bg-[#03060b] border-slate-800/90 text-[#64748b] hover:text-[#00ff88] hover:bg-[#03120c] hover:border-[#00ff88]/40'}`}
                          title={copiedId === msg.id ? "Copied!" : "Copy Message"}
                        >
                          {copiedId === msg.id ? <Check size={13} /> : <Copy size={13} />}
                        </button>
                        <button
                          onClick={() => startEditing(msg.id, msg.text)}
                          className="p-1.5 rounded-md border bg-[#03060b] border-slate-800/90 text-[#64748b] hover:text-[#00ff88] hover:bg-[#03120c] hover:border-[#00ff88]/40 transition-all"
                          title="Edit & Resend"
                        >
                          <Pencil size={13} />
                        </button>
                      </>
                    )}
                  </div>
                )}
              </div>
              );
            })}
            {/* Live Neural Transmission Thinking Indicator with Stop Button */}
            {isThinking && (
              <div className="flex flex-wrap items-center gap-3 mb-4 animate-in fade-in slide-in-from-bottom-2 duration-300">
                <div className="relative overflow-hidden flex items-center gap-3.5 px-4 py-2.5 bg-[#03060c] backdrop-blur-md border border-slate-800/90 rounded-lg shadow-[0_10px_28px_rgba(0,0,0,0.85)]">
                  {/* Animated top transmission beam */}
                  <span className="chat-hud-beam pointer-events-none absolute top-0 left-0 h-[1px] w-1/2 bg-gradient-to-r from-transparent via-[#00f0ff]/85 to-transparent" aria-hidden="true" />
                  <span className="pointer-events-none absolute top-0 left-0 h-2 w-2 border-t border-l border-[#00f0ff]/65" aria-hidden="true" />
                  <span className="pointer-events-none absolute bottom-0 right-0 h-2 w-2 border-b border-r border-violet-400/65" aria-hidden="true" />

                  {/* Pulsing circuit dots */}
                  <div className="flex items-center gap-1" aria-hidden="true">
                    <span className="chat-hud-dot-pulse w-1.5 h-1.5 bg-[#00f0ff] rounded-full shadow-[0_0_5px_#00f0ff]" />
                    <span className="chat-hud-dot-pulse w-1.5 h-1.5 bg-violet-400 rounded-full shadow-[0_0_5px_#a855f7]" style={{ animationDelay: '0.25s' }} />
                    <span className="chat-hud-dot-pulse w-1.5 h-1.5 bg-[#00ff88] rounded-full shadow-[0_0_5px_#00ff88]" style={{ animationDelay: '0.5s' }} />
                  </div>

                  {/* Mini animated SVG waveform/equalizer */}
                  <svg viewBox="0 0 28 16" className="h-4 w-7 shrink-0" aria-hidden="true">
                    <rect x="1" y="2" width="3" height="12" rx="1" fill="#00f0ff" className="chat-hud-wave-bar" style={{ animationDelay: '0s' }} />
                    <rect x="6.5" y="1" width="3" height="14" rx="1" fill="#38bdf8" className="chat-hud-wave-bar" style={{ animationDelay: '0.18s' }} />
                    <rect x="12" y="2.5" width="3" height="11" rx="1" fill="#a855f7" className="chat-hud-wave-bar" style={{ animationDelay: '0.36s' }} />
                    <rect x="17.5" y="1" width="3" height="14" rx="1" fill="#00ff88" className="chat-hud-wave-bar" style={{ animationDelay: '0.54s' }} />
                    <rect x="23" y="2" width="3" height="12" rx="1" fill="#00f0ff" className="chat-hud-wave-bar" style={{ animationDelay: '0.72s' }} />
                  </svg>

                  <span className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#e2e8f0] font-semibold">
                    {thinkingMessage}<span className="text-[#00f0ff]">{'.'.repeat(thinkingDots)}</span>
                  </span>
                </div>
                {onStopGeneration && (
                  <button
                    onClick={onStopGeneration}
                    className="flex items-center gap-2 px-3.5 py-2.5 bg-[#140507] hover:bg-[#1f070a] border border-red-500/45 hover:border-red-400/75 rounded-lg font-mono text-[11px] uppercase tracking-wider text-red-400 hover:text-red-300 transition-all group"
                    title="Stop generation (Ctrl+Shift+S)"
                  >
                    <Square size={11} className="group-hover:scale-110 transition-transform" />
                    <span>Stop</span>
                  </button>
                )}
              </div>
            )}
          </div>
        </div>

        {/* PORTAL VIEW */}
        <div className={`absolute inset-0 bg-[#020408] transition-opacity duration-300 ${agentSettings.workspaceMode === 'PORTAL' ? 'opacity-100 z-10' : 'opacity-0 pointer-events-none'}`}>
          <div className="h-full flex flex-col">
            <div className="bg-[#03060b] p-2 flex items-center gap-3 border-b border-slate-800/85">
              <div className="flex-grow bg-[#020408] border border-slate-800 rounded px-3 py-1.5 flex items-center gap-3 overflow-hidden">
                <Globe size={12} className="text-[#00f0ff] flex-shrink-0" />
                <span className="text-[10px] text-slate-300 truncate font-mono uppercase tracking-widest">{agentSettings.portalUrl}</span>
              </div>
              <button onClick={() => window.open(agentSettings.portalUrl, '_blank')} className="text-[#64748b] hover:text-[#00f0ff] p-1.5 rounded border border-transparent hover:border-[#00f0ff]/35 hover:bg-[#031018] transition-colors">
                <ExternalLink size={16} />
              </button>
            </div>
            <div className="flex-grow relative bg-[#020408]">
              <iframe src={agentSettings.portalUrl} className="w-full h-full border-none opacity-95 hover:opacity-100 transition-opacity" title="Web Browser" />
            </div>
          </div>
        </div>

        {/* CANVAS VIEW */}
        <div className={`absolute inset-0 bg-[#020408] transition-opacity duration-300 ${agentSettings.workspaceMode === 'CANVAS' ? 'opacity-100 z-10' : 'opacity-0 pointer-events-none'}`}>
          <div className="h-full flex flex-col overflow-hidden">
            <div className="p-4 bg-[#03060b] border-b border-slate-800/85 flex justify-between items-center shadow-md">
              <div className="flex items-center gap-3">
                {/* File type icon based on extension */}
                {agentSettings.canvas.title?.toLowerCase().endsWith('.json') ? <FileCode size={18} className="text-[#ffaa00]" /> :
                  agentSettings.canvas.title?.toLowerCase().endsWith('.js') || agentSettings.canvas.title?.toLowerCase().endsWith('.ts') ? <FileCode size={18} className="text-[#ffaa00]" /> :
                    agentSettings.canvas.title?.toLowerCase().endsWith('.py') ? <FileCode size={18} className="text-sky-400" /> :
                      agentSettings.canvas.title?.toLowerCase().endsWith('.html') || agentSettings.canvas.title?.toLowerCase().endsWith('.css') ? <Layout size={18} className="text-orange-400" /> :
                        agentSettings.canvas.type === 'code' ? <FileCode size={18} className="text-violet-400" /> :
                          agentSettings.canvas.type === 'video' ? <Video size={18} className="text-red-400" /> :
                            agentSettings.canvas.type === 'image' ? <ImageIcon size={18} className="text-[#00f0ff]" /> :
                              agentSettings.canvas.type === 'html' ? <Layout size={18} className="text-orange-400" /> :
                                <FileText size={18} className="text-[#00ff88]" />}
                <span className="text-xs font-mono uppercase tracking-widest text-[#e2e8f0] font-bold">
                  {agentSettings.canvas.title?.replace('UPLOAD_', '') || 'WORKSPACE'}
                </span>
                {/* File size indicator if it's an upload */}
                {agentSettings.canvas.title?.startsWith('UPLOAD_') && agentSettings.canvas.content && (
                  <span className="text-[10px] font-mono text-[#00f0ff] bg-[#031018] border border-[#00f0ff]/30 px-2 py-0.5 rounded">
                    {(agentSettings.canvas.content.length / 1024).toFixed(1)}KB
                  </span>
                )}
              </div>
              <div className="flex items-center gap-2">
                {/* Send to Chat Button - only show for uploads */}
                {agentSettings.canvas.title?.startsWith('UPLOAD_') && agentSettings.canvas.content && (
                  <button
                    onClick={() => {
                      const fileName = agentSettings.canvas.title?.replace('UPLOAD_', '') || 'file';
                      const content = agentSettings.canvas.content;
                      // Truncate if too long for display
                      const displayContent = content.length > 2000
                        ? content.slice(0, 2000) + '\n... (truncated)'
                        : content;
                      onSend(`I have uploaded a file: **${fileName}**\n\n\`\`\`\n${displayContent}\n\`\`\`\n\nPlease analyze this file.`);
                      // Close canvas and switch to chat
                      onUpdateSettings({
                        ...agentSettings,
                        workspaceMode: 'CHAT',
                        canvas: {
                          ...agentSettings.canvas,
                          content: '',
                          title: 'WORKSPACE',
                          type: 'text'
                        }
                      });
                    }}
                    className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[#031018] hover:bg-[#051a26] border border-[#00f0ff]/35 hover:border-[#00f0ff]/60 text-[#00f0ff] transition-all text-sm font-medium"
                    title="Send file to chat for analysis"
                  >
                    <Send size={14} />
                    <span>Send to Chat</span>
                  </button>
                )}
                {/* Close Canvas Button */}
                <button
                  onClick={() => {
                    onUpdateSettings({
                      ...agentSettings,
                      workspaceMode: 'CHAT',
                      canvas: {
                        ...agentSettings.canvas,
                        content: '',
                        title: 'WORKSPACE',
                        type: 'text'
                      }
                    });
                  }}
                  className="p-2 rounded-lg bg-[#140507] hover:bg-[#1f070a] border border-red-500/35 hover:border-red-400/60 text-red-400 hover:text-red-300 transition-all"
                  title="Close preview"
                >
                  <X size={18} />
                </button>
              </div>
            </div>
            <div className="flex-grow relative p-6 sm:p-12 overflow-y-auto custom-scrollbar">
              <div className="max-w-5xl mx-auto w-full h-full">
                {renderCanvasContent()}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Footer Overlay Panels — Rendered directly ABOVE the stationary Toolbar so buttons never jump */}
      {showExportMenu && (
        <ExportOverlayPanel
          messageCount={messages.length}
          onExport={exportChat}
          onCopyMarkdown={handleCopyExportMarkdown}
          onClose={closeAllInlinePanels}
        />
      )}

      {showKeyboardShortcuts && (
        <ShortcutsOverlayPanel
          onTriggerAction={(action) => {
            if (action === 'focus') {
              closeAllInlinePanels();
              inputRef.current?.focus();
            } else if (action === 'stop') {
              closeAllInlinePanels();
              if (isThinking && onStopGeneration) onStopGeneration();
            } else {
              toggleInlinePanel(action);
            }
          }}
          onClose={closeAllInlinePanels}
        />
      )}

      {showPromptTemplates && (
        <TemplatesOverlayPanel
          customTemplates={customTemplates}
          onTemplatesChange={setCustomTemplates}
          onApplyTemplate={applyTemplate}
          onClose={closeAllInlinePanels}
        />
      )}

      {showStats && (
        <StatsOverlayPanel
          sessionId={activeSessionId || sessionIdRef.current}
          localSessionStats={sessionStats}
          localMessageCount={messages.length}
          localSavedMemoryCount={savedMemoryCount}
          localSessionCount={totalSessionsCount}
          onClose={closeAllInlinePanels}
        />
      )}

      {showMemoryPanel && (
        <UnifiedMemoryPanel
          memory={unifiedMemory}
          activeSessionId={activeSessionId || sessionIdRef.current}
          onClose={closeAllInlinePanels}
        />
      )}

      {/* Token Counter & Tools Bar — Pinned directly above Composer so switching panels never jumps */}
      <div className="chat-toolbar-surface flex-shrink-0 relative z-40 overflow-visible border-y border-slate-800/85 bg-[#020408]/95 text-[11px] shadow-[0_-6px_24px_rgba(0,0,0,0.8)]">
        {/* Thin animated electric light-trace along top border */}
        <div className="pointer-events-none absolute top-0 inset-x-0 h-[1px] overflow-hidden z-10" aria-hidden="true">
          <span className="chat-hud-beam block h-full w-1/3 bg-gradient-to-r from-transparent via-[#00f0ff]/65 to-transparent" />
        </div>

        {/* Mobile Fixed Toolbar (< 768px ONLY — zero horizontal scroll, rotating arrow triggers + upward popovers) */}
        <div
          ref={mobileToolbarRef}
          data-mobile-composer-toolbar="true"
          className="relative flex md:hidden items-center justify-between gap-2 w-full px-2.5 py-1.5"
        >
          {/* Left Trigger: Workspace Tools */}
          <button
            type="button"
            data-mobile-toolbar-trigger="left"
            onClick={() => {
              setShowTokenInfo(false);
              setMobileToolbarMenu((prev) => (prev === 'left' ? null : 'left'));
            }}
            aria-label="Workspace tools menu"
            aria-expanded={mobileToolbarMenu === 'left'}
            aria-haspopup="menu"
            className={`relative flex-shrink-0 inline-flex items-center justify-center w-8 h-8 rounded-lg border transition-all duration-200 ${
              mobileToolbarMenu === 'left' || showExportMenu || showKeyboardShortcuts || showPromptTemplates || showStats || showMemoryPanel
                ? 'border-[#00f0ff]/65 bg-[#041824] text-[#00f0ff] shadow-[0_0_14px_rgba(0,240,255,0.28)]'
                : 'border-cyan-500/35 bg-[#040c16]/90 text-cyan-300/90 hover:border-cyan-400/60 hover:text-cyan-200 shadow-[0_0_10px_rgba(0,240,255,0.1)]'
            }`}
          >
            <ChevronUp
              size={15}
              strokeWidth={2}
              className={`transition-transform duration-200 ${mobileToolbarMenu === 'left' ? 'rotate-180' : ''}`}
            />
          </button>

          {/* Center: Combined Compact Live ECG Waveform (top) + Slim Context Progress Bar & % (bottom) */}
          <div
            data-mobile-token-meter="true"
            role="button"
            tabIndex={0}
            aria-label={`Context usage ${tokenPercentage.toFixed(0)}%`}
            onClick={() => {
              setMobileToolbarMenu(null);
              setShowTokenInfo((prev) => !prev);
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                setMobileToolbarMenu(null);
                setShowTokenInfo((prev) => !prev);
              }
            }}
            className="relative flex-1 min-w-0 flex flex-col justify-center gap-0.5 px-1 cursor-pointer select-none"
          >
            <TokenVelocityEcgBar
              compact
              isActive={ecgTelemetry.isActive}
              streamChars={ecgTelemetry.streamChars}
              activityKind={ecgTelemetry.activityKind}
            />
            <div className="flex items-center gap-2 w-full">
              <div className="flex-1 h-1.5 bg-[#04080f] rounded-full overflow-hidden border border-slate-700/85">
                <div
                  className={`relative overflow-hidden h-full transition-all duration-500 rounded-full ${
                    tokenPercentage > 80
                      ? 'bg-gradient-to-r from-red-600 to-red-400 shadow-[0_0_6px_rgba(248,113,113,0.45)]'
                      : tokenPercentage > 50
                        ? 'bg-gradient-to-r from-[#ffaa00] via-violet-500 to-[#00ff88] shadow-[0_0_6px_rgba(255,170,0,0.35)]'
                        : 'bg-gradient-to-r from-[#00f0ff] via-violet-500 to-[#00ff88] shadow-[0_0_6px_rgba(0,240,255,0.4)]'
                  }`}
                  style={{ width: `${tokenPercentage}%` }}
                >
                  <span
                    className="chat-hud-shimmer pointer-events-none absolute inset-y-0 left-0 w-1/2 bg-gradient-to-r from-transparent via-white/45 to-transparent"
                    aria-hidden="true"
                  />
                </div>
              </div>
              <span
                data-token-percent="true"
                className={`flex-shrink-0 font-mono text-[10px] font-bold leading-none tracking-[0.06em] tabular-nums ${
                  tokenPercentage > 80
                    ? 'text-red-400'
                    : tokenPercentage > 50
                      ? 'text-amber-300'
                      : 'text-emerald-300'
                }`}
              >
                {tokenPercentage.toFixed(0)}%
              </span>
            </div>

            {showTokenInfo && (
              <div className="cyber-popover absolute bottom-full left-1/2 -translate-x-1/2 mb-2.5 w-56 p-3 bg-[#03060b]/98 backdrop-blur-md border border-slate-700/80 rounded-lg shadow-[0_16px_40px_rgba(0,0,0,0.92)] z-50 animate-in fade-in slide-in-from-bottom-2">
                <span className="pointer-events-none absolute top-0 left-0 h-2 w-2 border-t border-l border-[#00f0ff]/75" aria-hidden="true" />
                <span className="pointer-events-none absolute bottom-0 right-0 h-2 w-2 border-b border-r border-[#00ff88]/75" aria-hidden="true" />
                <div className="text-[#e2e8f0] font-mono text-[10px] uppercase tracking-[0.16em] mb-2 flex items-center gap-2">
                  <Info size={12} className="text-[#00f0ff]" />
                  Token_Breakdown
                </div>
                <div className="space-y-1.5 text-slate-400 font-mono text-[10.5px]">
                  <div className="flex justify-between">
                    <span>Conversation:</span>
                    <span className="text-gray-200 tabular-nums">{conversationTokens.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Current input:</span>
                    <span className="text-cyan-300 tabular-nums">{inputTokens.toLocaleString()}</span>
                  </div>
                  <div className="border-t border-slate-800 pt-1.5 mt-1.5 flex justify-between">
                    <span>Context limit:</span>
                    <span className="text-gray-200 tabular-nums">{contextLimit.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Usage:</span>
                    <span className={`tabular-nums ${tokenPercentage > 80 ? 'text-red-400' : tokenPercentage > 50 ? 'text-amber-300' : 'text-emerald-300'}`}>
                      {tokenPercentage.toFixed(1)}%
                    </span>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Right Trigger: Input Actions */}
          <button
            type="button"
            data-mobile-toolbar-trigger="right"
            onClick={() => {
              setShowTokenInfo(false);
              setMobileToolbarMenu((prev) => (prev === 'right' ? null : 'right'));
            }}
            aria-label="Input actions menu"
            aria-expanded={mobileToolbarMenu === 'right'}
            aria-haspopup="menu"
            className={`relative flex-shrink-0 inline-flex items-center justify-center w-8 h-8 rounded-lg border transition-all duration-200 ${
              mobileToolbarMenu === 'right' || isRecordingSTT || showVoiceCall
                ? 'border-[#00ff88]/65 bg-[#031910] text-[#00ff88] shadow-[0_0_14px_rgba(0,255,136,0.28)]'
                : 'border-emerald-500/35 bg-[#04100d]/90 text-emerald-300/90 hover:border-emerald-400/60 hover:text-emerald-200 shadow-[0_0_10px_rgba(0,255,136,0.1)]'
            }`}
          >
            <ChevronUp
              size={15}
              strokeWidth={2}
              className={`transition-transform duration-200 ${mobileToolbarMenu === 'right' ? 'rotate-180' : ''}`}
            />
          </button>

          {/* Left Pop-Up Menu (Opens Upward — Workspace Tools — Solid Opaque Matching Select_Mode) */}
          {mobileToolbarMenu === 'left' && (
            <div
              role="menu"
              aria-label="Workspace tools"
              data-mobile-toolbar-menu="left"
              className="mode-selector-menu absolute bottom-full left-2.5 mb-2 w-52 max-h-[calc(100dvh-11rem)] overflow-y-auto rounded-xl border border-slate-700/85 bg-[#070a0f] shadow-[0_-12px_36px_rgba(0,0,0,0.96)] z-50 origin-bottom-left animate-in fade-in zoom-in-95 slide-in-from-bottom-2 duration-150"
              style={{ backgroundColor: '#070a0f', backgroundImage: 'linear-gradient(150deg, #0f151e, #070a0f)' }}
            >
              <span className="pointer-events-none absolute top-0 left-0 h-2.5 w-2.5 border-t border-l border-[#00f0ff]/75 z-10" aria-hidden="true" />
              <span className="pointer-events-none absolute top-0 right-0 h-2.5 w-2.5 border-t border-r border-violet-400/75 z-10" aria-hidden="true" />
              <div className="px-3 py-2 border-b border-slate-800/90 flex items-center gap-2 bg-[#020408]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#00f0ff] shadow-[0_0_5px_#00f0ff]" aria-hidden="true" />
                <span className="font-mono text-[9.5px] font-bold uppercase tracking-[0.18em] text-cyan-300/90">
                  Workspace Tools
                </span>
              </div>
              <div className="p-1.5 space-y-0.5">
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setMobileToolbarMenu(null);
                  toggleInlinePanel('export');
                }}
                className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-left font-mono text-[11px] transition-colors ${
                  showExportMenu
                    ? 'bg-cyan-950/55 text-[#00f0ff] border border-cyan-400/35'
                    : 'text-slate-200 hover:bg-cyan-950/35 hover:text-[#00f0ff] border border-transparent'
                }`}
              >
                <FileDown size={14} strokeWidth={1.75} className="text-cyan-300 shrink-0" />
                <span>Export</span>
              </button>
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setMobileToolbarMenu(null);
                  toggleInlinePanel('shortcuts');
                }}
                className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-left font-mono text-[11px] transition-colors ${
                  showKeyboardShortcuts
                    ? 'bg-cyan-950/55 text-[#00f0ff] border border-cyan-400/35'
                    : 'text-slate-200 hover:bg-cyan-950/35 hover:text-[#00f0ff] border border-transparent'
                }`}
              >
                <Keyboard size={14} strokeWidth={1.75} className="text-sky-300 shrink-0" />
                <span>Shortcuts</span>
              </button>
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setMobileToolbarMenu(null);
                  toggleInlinePanel('templates');
                }}
                className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-left font-mono text-[11px] transition-colors ${
                  showPromptTemplates
                    ? 'bg-violet-950/55 text-violet-300 border border-violet-400/35'
                    : 'text-slate-200 hover:bg-violet-950/35 hover:text-violet-300 border border-transparent'
                }`}
              >
                <Sparkles size={14} strokeWidth={1.75} className="text-violet-300 shrink-0" />
                <span>Templates</span>
              </button>
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setMobileToolbarMenu(null);
                  toggleInlinePanel('stats');
                }}
                className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-left font-mono text-[11px] transition-colors ${
                  showStats
                    ? 'bg-emerald-950/55 text-[#00ff88] border border-emerald-400/35'
                    : 'text-slate-200 hover:bg-emerald-950/35 hover:text-[#00ff88] border border-transparent'
                }`}
              >
                <BarChart3 size={14} strokeWidth={1.75} className="text-emerald-300 shrink-0" />
                <span>Stats</span>
              </button>
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setMobileToolbarMenu(null);
                  toggleInlinePanel('memory');
                }}
                className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-left font-mono text-[11px] transition-colors ${
                  showMemoryPanel
                    ? 'bg-fuchsia-950/55 text-fuchsia-300 border border-fuchsia-400/35'
                    : 'text-slate-200 hover:bg-fuchsia-950/35 hover:text-fuchsia-300 border border-transparent'
                }`}
              >
                <Brain size={14} strokeWidth={1.75} className="text-fuchsia-300 shrink-0" />
                <span>Memory</span>
              </button>
              </div>
            </div>
          )}

          {/* Right Pop-Up Menu (Opens Upward — Input Actions — Solid Opaque Matching Select_Mode) */}
          {mobileToolbarMenu === 'right' && (
            <div
              role="menu"
              aria-label="Input actions"
              data-mobile-toolbar-menu="right"
              className="mode-selector-menu absolute bottom-full right-2.5 mb-2 w-52 max-h-[calc(100dvh-11rem)] overflow-y-auto rounded-xl border border-slate-700/85 bg-[#070a0f] shadow-[0_-12px_36px_rgba(0,0,0,0.96)] z-50 origin-bottom-right animate-in fade-in zoom-in-95 slide-in-from-bottom-2 duration-150"
              style={{ backgroundColor: '#070a0f', backgroundImage: 'linear-gradient(150deg, #0f151e, #070a0f)' }}
            >
              <span className="pointer-events-none absolute top-0 left-0 h-2.5 w-2.5 border-t border-l border-[#00ff88]/75 z-10" aria-hidden="true" />
              <span className="pointer-events-none absolute top-0 right-0 h-2.5 w-2.5 border-t border-r border-[#00f0ff]/75 z-10" aria-hidden="true" />
              <div className="px-3 py-2 border-b border-slate-800/90 flex items-center gap-2 bg-[#020408]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#00ff88] shadow-[0_0_5px_#00ff88]" aria-hidden="true" />
                <span className="font-mono text-[9.5px] font-bold uppercase tracking-[0.18em] text-emerald-300/90">
                  Input Actions
                </span>
              </div>
              <div className="p-1.5 space-y-0.5">
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setMobileToolbarMenu(null);
                  if (agentSettings.agentId === 'ai-studio') {
                    setLiveToast(true);
                    setTimeout(() => setLiveToast(false), 3000);
                  } else {
                    toggleInlinePanel('voiceCall');
                  }
                }}
                aria-disabled={agentSettings.agentId === 'ai-studio'}
                className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-left font-mono text-[11px] transition-colors ${
                  agentSettings.agentId === 'ai-studio'
                    ? 'text-slate-500 cursor-not-allowed border border-transparent'
                    : showVoiceCall
                      ? 'bg-rose-950/55 text-rose-300 border border-rose-400/35'
                      : 'text-slate-200 hover:bg-rose-950/35 hover:text-rose-300 border border-transparent'
                }`}
              >
                <Radio size={14} strokeWidth={1.75} className={`text-rose-300 shrink-0 ${showVoiceCall ? 'animate-pulse' : ''}`} />
                <span>Live Call</span>
              </button>
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setMobileToolbarMenu(null);
                  onToggleSTT();
                }}
                className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-left font-mono text-[11px] transition-colors ${
                  isRecordingSTT
                    ? 'bg-rose-950/55 text-rose-300 border border-rose-400/35'
                    : 'text-slate-200 hover:bg-cyan-950/35 hover:text-[#00f0ff] border border-transparent'
                }`}
              >
                {isRecordingSTT ? (
                  <MicOff size={14} strokeWidth={1.75} className="text-rose-300 shrink-0" />
                ) : (
                  <Mic size={14} strokeWidth={1.75} className="text-sky-300 shrink-0" />
                )}
                <span>{isRecordingSTT ? 'Stop Mic' : 'Mic'}</span>
              </button>
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setMobileToolbarMenu(null);
                  fileInputRef.current?.click();
                }}
                className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-left font-mono text-[11px] text-slate-200 hover:bg-teal-950/35 hover:text-teal-300 border border-transparent transition-colors"
              >
                <Paperclip size={14} strokeWidth={1.75} className="text-teal-300 shrink-0" />
                <span>File Upload</span>
              </button>
              </div>
            </div>
          )}
        </div>

        {/* Desktop Toolbar (>= 768px — 100% Unchanged) */}
        <div
          ref={toolbarScrollRef}
          className={`hidden md:flex items-center gap-1.5 px-3 py-1.5 overflow-x-auto scrollbar-hide transition-colors duration-500 ${toolbarScrollHint ? 'bg-gradient-to-r from-purple-500/5 via-cyan-500/8 to-purple-500/5' : ''}`}
          style={{ WebkitOverflowScrolling: 'touch', scrollbarWidth: 'none', msOverflowStyle: 'none' }}
        >
          {/* Export Button */}
          <button
            onClick={() => toggleInlinePanel('export')}
            className={`toolbar-control toolbar-control--cyan rounded-full border border-transparent text-[#64748b] hover:text-[#00f0ff] hover:border-[#00f0ff]/30 hover:bg-[#031018] transition-all ${showExportMenu ? 'is-active border-[#00f0ff]/55 bg-[#031018] text-[#00f0ff]' : ''}`}
            aria-pressed={showExportMenu}
            title="Export chat"
          >
            <FileDown size={13} strokeWidth={1.65} />
            <span>Export</span>
          </button>

          {/* Shortcuts Button */}
          <button
            onClick={() => toggleInlinePanel('shortcuts')}
            className={`toolbar-control toolbar-control--blue rounded-full border border-transparent text-[#64748b] hover:text-[#00f0ff] hover:border-[#00f0ff]/30 hover:bg-[#031018] transition-all ${showKeyboardShortcuts ? 'is-active border-[#00f0ff]/55 bg-[#031018] text-[#00f0ff]' : ''}`}
            aria-pressed={showKeyboardShortcuts}
            title="Keyboard shortcuts (Ctrl+/)"
          >
            <Keyboard size={13} strokeWidth={1.65} />
            <span>Shortcuts</span>
          </button>

          {/* Templates Button */}
          <button
            onClick={() => toggleInlinePanel('templates')}
            className={`toolbar-control toolbar-control--purple rounded-full border border-transparent text-[#64748b] hover:text-violet-300 hover:border-violet-400/30 hover:bg-[#0c0614] transition-all ${showPromptTemplates ? 'is-active border-violet-400/55 bg-[#0c0614] text-violet-300' : ''}`}
            aria-pressed={showPromptTemplates}
            title="Prompt templates"
          >
            <Sparkles size={13} strokeWidth={1.65} />
            <span>Templates</span>
          </button>

          {/* Stats Button */}
          <button
            onClick={() => toggleInlinePanel('stats')}
            className={`toolbar-control toolbar-control--emerald rounded-full border border-transparent text-[#64748b] hover:text-[#00ff88] hover:border-[#00ff88]/30 hover:bg-[#03120c] transition-all ${showStats ? 'is-active border-[#00ff88]/55 bg-[#03120c] text-[#00ff88]' : ''}`}
            aria-pressed={showStats}
            title="Session statistics"
          >
            <BarChart3 size={13} strokeWidth={1.65} />
            <span>Stats</span>
          </button>

          {/* Memory Button */}
          <button
            onClick={() => toggleInlinePanel('memory')}
            className={`toolbar-control toolbar-control--amber rounded-full border border-transparent text-[#64748b] hover:text-fuchsia-300 hover:border-fuchsia-400/30 hover:bg-[#140614] transition-all ${showMemoryPanel ? 'is-active border-fuchsia-400/55 bg-[#140614] text-fuchsia-300' : ''}`}
            aria-pressed={showMemoryPanel}
            title="Agent memory & personalization"
          >
            <Brain size={13} strokeWidth={1.65} />
            <span>Memory</span>
          </button>

          {/* Combined Compact Live ECG Waveform (top) + Slim Context Progress Bar & % (bottom) */}
          <div
            data-desktop-token-meter="true"
            className="relative flex flex-col justify-center gap-0.5 cursor-pointer group shrink-0 min-w-[140px] sm:min-w-[190px] md:flex-1 md:max-w-md"
            onMouseEnter={() => setShowTokenInfo(true)}
            onMouseLeave={() => setShowTokenInfo(false)}
          >
            <TokenVelocityEcgBar
              compact
              isActive={ecgTelemetry.isActive}
              streamChars={ecgTelemetry.streamChars}
              activityKind={ecgTelemetry.activityKind}
            />
            <div className="flex items-center gap-2 w-full">
              <div className="flex-1 h-1.5 bg-[#04080f] rounded-full overflow-hidden border border-slate-700/85">
                <div
                  className={`relative overflow-hidden h-full transition-all duration-500 rounded-full ${tokenPercentage > 80 ? 'bg-gradient-to-r from-red-600 to-red-400 shadow-[0_0_6px_rgba(248,113,113,0.45)]' :
                    tokenPercentage > 50 ? 'bg-gradient-to-r from-[#ffaa00] via-violet-500 to-[#00ff88] shadow-[0_0_6px_rgba(255,170,0,0.35)]' :
                      'bg-gradient-to-r from-[#00f0ff] via-violet-500 to-[#00ff88] shadow-[0_0_6px_rgba(0,240,255,0.4)]'
                    }`}
                  style={{ width: `${tokenPercentage}%` }}
                >
                  <span className="chat-hud-shimmer pointer-events-none absolute inset-y-0 left-0 w-1/2 bg-gradient-to-r from-transparent via-white/45 to-transparent" aria-hidden="true" />
                </div>
              </div>
              <span
                data-token-percent="true"
                className={`flex-shrink-0 font-mono text-[10px] font-bold leading-none tracking-[0.08em] tabular-nums ${tokenPercentage > 80 ? 'text-red-400' :
                  tokenPercentage > 50 ? 'text-amber-300' :
                    'text-emerald-300'
                  }`}
              >
                {tokenPercentage.toFixed(0)}%
              </span>
            </div>
            {showTokenInfo && (
              <div className="cyber-popover absolute bottom-full left-1/2 -translate-x-1/2 mb-2.5 w-56 p-3 bg-[#03060b]/98 backdrop-blur-md border border-slate-700/80 rounded-lg shadow-[0_16px_40px_rgba(0,0,0,0.92)] z-50 animate-in fade-in slide-in-from-bottom-2">
                <span className="pointer-events-none absolute top-0 left-0 h-2 w-2 border-t border-l border-[#00f0ff]/75" aria-hidden="true" />
                <span className="pointer-events-none absolute bottom-0 right-0 h-2 w-2 border-b border-r border-[#00ff88]/75" aria-hidden="true" />
                <div className="text-[#e2e8f0] font-mono text-[10px] uppercase tracking-[0.16em] mb-2 flex items-center gap-2">
                  <Info size={12} className="text-[#00f0ff]" />
                  Token_Breakdown
                </div>
                <div className="space-y-1.5 text-slate-400 font-mono text-[10.5px]">
                  <div className="flex justify-between">
                    <span>Conversation:</span>
                    <span className="text-gray-200 tabular-nums">{conversationTokens.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Current input:</span>
                    <span className="text-cyan-300 tabular-nums">{inputTokens.toLocaleString()}</span>
                  </div>
                  <div className="border-t border-slate-800 pt-1.5 mt-1.5 flex justify-between">
                    <span>Context limit:</span>
                    <span className="text-gray-200 tabular-nums">{contextLimit.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Usage:</span>
                    <span className={`tabular-nums ${tokenPercentage > 80 ? 'text-red-400' :
                      tokenPercentage > 50 ? 'text-amber-300' :
                        'text-emerald-300'
                      }`}>{tokenPercentage.toFixed(1)}%</span>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Request Timer */}
          <div className={`toolbar-indicator font-mono text-[10px] tracking-[0.15em] text-cyan-300/90 ${isThinking ? 'toolbar-indicator--processing' : lastRequestTime !== null ? 'toolbar-indicator--green' : ''}`}
            title={isThinking ? 'Request in progress...' : lastRequestTime !== null ? `Last request: ${lastRequestTime.toFixed(1)}s` : 'No requests yet'}>
            <Clock size={13} className={isThinking ? 'animate-pulse' : ''} />
            <span className="tabular-nums">
              {isThinking ? `${requestTimer.toFixed(1)}s` : lastRequestTime !== null ? `${lastRequestTime.toFixed(1)}s` : '0.0s'}
            </span>
          </div>

          {/* File Upload */}
          <button
            onClick={() => fileInputRef.current?.click()}
            className="toolbar-control toolbar-control--teal rounded-full border border-transparent text-[#64748b] hover:text-[#00f0ff] hover:border-[#00f0ff]/30 hover:bg-[#031018] transition-all"
            title="Upload file or image"
          >
            <Paperclip size={13} strokeWidth={1.65} />
            <span>Upload</span>
          </button>

          {/* STT (Speech-to-Text) Mic */}
          <button
            onClick={onToggleSTT}
            className={`toolbar-control rounded-full border border-transparent text-[#64748b] hover:text-[#00f0ff] hover:border-[#00f0ff]/30 hover:bg-[#031018] transition-all ${isRecordingSTT ? 'toolbar-control--red is-active border-[#00f0ff]/55 bg-[#031018] text-[#00f0ff]' : 'toolbar-control--sky'}`}
            aria-pressed={isRecordingSTT}
            title="Voice input"
          >
            {isRecordingSTT ? <MicOff size={13} strokeWidth={1.65} /> : <Mic size={13} strokeWidth={1.65} />}
            <span>{isRecordingSTT ? 'Stop' : 'Mic'}</span>
          </button>

          {/* Voice to Voice Conversation */}
          <button
            onClick={() => {
              if (agentSettings.agentId === 'ai-studio') {
                setLiveToast(true);
                setTimeout(() => setLiveToast(false), 3000);
              } else {
                toggleInlinePanel('voiceCall');
              }
            }}
            className={`toolbar-control toolbar-control--pink rounded-full border border-transparent text-[#64748b] hover:text-rose-300 hover:border-rose-500/30 hover:bg-[#140507] transition-all ${agentSettings.agentId === 'ai-studio'
              ? 'is-disabled'
              : showVoiceCall ? 'is-active border-rose-400/55 bg-[#140507] text-rose-300' : ''
              }`}
            aria-pressed={showVoiceCall}
            aria-disabled={agentSettings.agentId === 'ai-studio'}
            title={agentSettings.agentId === 'ai-studio' ? 'Live conversation is not available in Studio' : 'Live conversation'}
          >
            <Radio size={13} strokeWidth={1.65} className={showVoiceCall ? 'animate-pulse' : ''} />
            <span>Live</span>
          </button>
        </div>

        {/* Live not available toast (visible on both mobile & desktop) */}
        {liveToast && (
          <div className="cyber-popover absolute bottom-full mb-2 left-1/2 -translate-x-1/2 px-4 py-2 bg-[#03060b]/98 border border-rose-500/40 rounded-lg font-mono text-xs text-rose-300 whitespace-nowrap shadow-[0_12px_32px_rgba(0,0,0,0.9)] z-50 animate-in fade-in slide-in-from-bottom-2 duration-200">
            Live conversation is not available in Studio
          </div>
        )}
      </div>

      {/* Staged Attachments Preview Tray (Directly Above Input Bar) */}
      {(pendingAttachments.length > 0 || attachmentNotice) && (
        <div className="relative z-40 flex-shrink-0 border-t border-slate-800/85 bg-[#020408]/95 backdrop-blur-md px-3 py-2.5 space-y-2 shadow-[0_-6px_22px_rgba(0,0,0,0.7)]">
          {attachmentNotice && (
            <div
              role="alert"
              className="flex items-center justify-between gap-2 rounded-lg border border-rose-500/45 bg-rose-950/35 px-3 py-1.5 text-[11px] font-mono text-rose-200"
            >
              <div className="flex items-center gap-2 min-w-0">
                <AlertCircle size={13} className="text-rose-400 shrink-0" />
                <span className="truncate sm:whitespace-normal">{attachmentNotice}</span>
              </div>
              <button
                type="button"
                onClick={() => setAttachmentNotice(null)}
                className="p-0.5 rounded text-rose-300/80 hover:text-white transition-colors shrink-0"
                aria-label="Dismiss attachment warning"
              >
                <X size={13} />
              </button>
            </div>
          )}

          {pendingAttachments.length > 0 && (
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2 text-[10px] font-mono uppercase tracking-[0.14em] text-slate-400">
                <span className="flex items-center gap-1.5">
                  <Paperclip size={11} className="text-[#00f0ff]" />
                  <span>
                    Staged ({pendingAttachments.length}/{MAX_PENDING_ATTACHMENTS}) &middot;{' '}
                    <span className="text-cyan-300 tabular-nums">{formatAttachmentBytes(totalPendingBytes)}</span> / 25 MB
                  </span>
                </span>
                <div className="flex items-center gap-2">
                  {pendingAttachments.length < MAX_PENDING_ATTACHMENTS && (
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="inline-flex items-center gap-1 text-cyan-300 hover:text-white transition-colors"
                    >
                      <Plus size={11} />
                      <span>Add more</span>
                    </button>
                  )}
                  {pendingAttachments.length > 1 && (
                    <button
                      type="button"
                      onClick={clearPendingAttachments}
                      className="text-slate-400 hover:text-rose-300 transition-colors"
                    >
                      Clear all
                    </button>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 max-h-36 overflow-y-auto custom-scrollbar pt-1 pr-1">
                {pendingAttachments.map((item) =>
                  item.kind === 'image' && item.previewUrl ? (
                    <div
                      key={item.id}
                      className="relative group flex-shrink-0 w-[60px] h-[60px] rounded-xl border border-cyan-400/40 bg-[#040912] shadow-[0_4px_14px_rgba(0,0,0,0.55)]"
                      title={`${item.name} (${formatAttachmentBytes(item.size)})`}
                    >
                      <img
                        src={item.previewUrl}
                        alt={item.name}
                        className="w-full h-full object-cover rounded-[11px]"
                      />
                      <button
                        type="button"
                        onClick={() => removePendingAttachment(item.id)}
                        aria-label={`Remove ${item.name}`}
                        title={`Remove ${item.name}`}
                        className="absolute -top-1.5 -right-1.5 z-10 w-5 h-5 rounded-full bg-[#020408]/95 border border-white/25 text-zinc-200 hover:border-rose-400 hover:bg-rose-950 hover:text-rose-200 flex items-center justify-center shadow-md transition-colors"
                      >
                        <X size={11} strokeWidth={2.4} />
                      </button>
                    </div>
                  ) : (
                    <div
                      key={item.id}
                      className="relative flex items-center gap-2 pl-2.5 pr-7 py-2 rounded-xl border border-slate-700/85 bg-[#040912]/90 max-w-[215px] shadow-[0_4px_14px_rgba(0,0,0,0.5)]"
                      title={`${item.name} (${formatAttachmentBytes(item.size)})`}
                    >
                      <div className="flex-shrink-0 w-7 h-7 rounded-lg bg-[#02050b] border border-white/10 flex items-center justify-center">
                        {item.attachmentType === 'pdf' ? (
                          <FileText size={14} className="text-red-400" />
                        ) : item.attachmentType === 'doc' || item.attachmentType === 'docx' ? (
                          <FileText size={14} className="text-blue-400" />
                        ) : item.attachmentType === 'csv' || item.attachmentType === 'tsv' ? (
                          <Table2 size={14} className="text-[#00ff88]" />
                        ) : item.attachmentType === 'code' ? (
                          <FileCode size={14} className="text-[#ffaa00]" />
                        ) : (
                          <FileText size={14} className="text-[#00f0ff]" />
                        )}
                      </div>
                      <div className="min-w-0 leading-tight">
                        <div className="text-[11px] font-medium text-[#e2e8f0] truncate max-w-[130px]">
                          {item.name}
                        </div>
                        <div className="font-mono text-[9.5px] text-slate-400 tabular-nums">
                          {formatAttachmentBytes(item.size)}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => removePendingAttachment(item.id)}
                        aria-label={`Remove ${item.name}`}
                        title={`Remove ${item.name}`}
                        className="absolute top-1 right-1 z-10 w-5 h-5 rounded-full bg-[#020408]/95 border border-white/20 text-zinc-300 hover:border-rose-400 hover:bg-rose-950 hover:text-rose-200 flex items-center justify-center transition-colors"
                      >
                        <X size={10} strokeWidth={2.4} />
                      </button>
                    </div>
                  ),
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Universal Input Bar - Deep Obsidian Terminal HUD */}
      <div className="chat-composer-surface flex-shrink-0 relative z-40 px-3 py-2.5 border-t border-slate-800/85 bg-[#020408]/98 backdrop-blur-md flex items-end gap-3 shadow-[0_-8px_28px_rgba(0,0,0,0.85)]">
        <input
          type="file"
          ref={fileInputRef}
          multiple
          onChange={onFileChange}
          accept="image/png,image/jpeg,image/webp,image/gif,.pdf,.doc,.docx,.txt,.json,.md,.csv,.tsv,.log,.xml,.yaml,.yml,.js,.jsx,.ts,.tsx,.py,.html,.css,.scss,.sql,.sh"
          className="hidden"
        />

        {/* Search Mode Dropdown */}
        <div className="relative" ref={providerDropdownRef}>
          <button
            onClick={() => setShowProviderDropdown(!showProviderDropdown)}
            className={`mode-selector-trigger relative flex items-center gap-2 px-3 py-2.5 bg-[#03060c] border rounded-lg transition-all duration-300 text-sm ${
              showProviderDropdown
                ? 'border-[#00f0ff]/60 shadow-[0_0_12px_rgba(0,240,255,0.16)]'
                : 'border-slate-800 hover:border-[#00f0ff]/45'
            }`}
            title="Select mode"
            data-tone={selectedMode.tone}
            aria-expanded={showProviderDropdown}
          >
            <span className="pointer-events-none absolute top-0 left-0 h-1.5 w-1.5 border-t border-l border-[#00f0ff]/65" aria-hidden="true" />
            <span className="pointer-events-none absolute bottom-0 right-0 h-1.5 w-1.5 border-b border-r border-[#00ff88]/55" aria-hidden="true" />
            <span className="mode-selector-icon flex items-center justify-center">
              <SelectedModeIcon size={15} strokeWidth={1.8} />
            </span>
            <span className="mode-selector-label hidden sm:inline font-mono text-[11px] max-w-[84px] truncate">
              {selectedMode.label}
            </span>
            <ChevronDown size={13} className={`text-[#64748b] transition-transform ${showProviderDropdown ? 'rotate-180' : ''}`} />
          </button>

          {/* Mode Dropdown Menu */}
          {showProviderDropdown && (
            <div className="mode-selector-menu absolute bottom-full left-0 mb-2 w-60 bg-[#03060b]/98 backdrop-blur-md border border-slate-700/80 rounded-xl overflow-hidden shadow-[0_-12px_36px_rgba(0,0,0,0.92)] z-50 animate-in fade-in slide-in-from-bottom-2 duration-200">
              <span className="pointer-events-none absolute top-0 left-0 h-2.5 w-2.5 border-t border-l border-[#00f0ff]/75 z-10" aria-hidden="true" />
              <span className="pointer-events-none absolute top-0 right-0 h-2.5 w-2.5 border-t border-r border-violet-400/75 z-10" aria-hidden="true" />
              <div className="mode-selector-heading px-3 py-2 border-b border-slate-800/85 flex items-center gap-2 bg-[#020408]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#00f0ff] shadow-[0_0_5px_#00f0ff]" aria-hidden="true" />
                <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#64748b]">Select_Mode</span>
              </div>
              <div className="p-1.5 space-y-0.5">
                {MODE_OPTIONS.map((mode) => (
                  <button
                    key={mode.id}
                    onClick={() => {
                      onUpdateSettings({ ...agentSettings, activeTool: mode.id as NeuralTool });
                      setShowProviderDropdown(false);
                    }}
                    className={`mode-selector-option w-full flex items-center gap-3 px-3 py-2 rounded-lg border transition-all duration-200 ${
                      agentSettings.activeTool === mode.id
                        ? 'is-selected bg-[#031018] border-[#00f0ff]/45'
                        : 'border-transparent hover:bg-[#050b12] hover:border-slate-800'
                    }`}
                    data-tone={mode.tone}
                  >
                    <mode.Icon size={15} strokeWidth={1.8} className="mode-selector-icon flex-shrink-0" />
                    <div className="text-left">
                      <div className="mode-selector-label text-xs font-medium">{mode.label}</div>
                      <div className="mode-selector-description text-[10px]">{mode.desc}</div>
                    </div>
                    {agentSettings.activeTool === mode.id && (
                      <Check size={14} className="mode-selector-active-check ml-auto text-[#00ff88]" />
                    )}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* typer / input field container */}
        <div className="flex-1 min-w-0 relative group">
          {/* Smart Inline Word Suggestions (Tab on desktop / Tap on mobile) */}
          {wordSuggestions.length > 0 && (
            <div
              data-word-suggestions="true"
              role="listbox"
              aria-label="Word suggestions"
              className="absolute bottom-full left-0 right-0 mb-1.5 z-40 flex items-center gap-1.5 overflow-x-auto no-scrollbar pointer-events-auto"
            >
              {wordSuggestions.map((sug, idx) => (
                <button
                  key={`${sug.kind}-${sug.word}`}
                  type="button"
                  role="option"
                  aria-selected={idx === 0}
                  data-suggestion-chip="true"
                  onMouseDown={(e) => {
                    // Prevent textarea blur & virtual keyboard jump on mobile/desktop
                    e.preventDefault();
                  }}
                  onClick={() => handleAcceptWordSuggestion(sug)}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border font-mono text-[11px] leading-none whitespace-nowrap transition-all duration-150 shrink-0 ${
                    idx === 0
                      ? 'bg-[#04101a]/98 border-[#00f0ff]/55 text-[#e2e8f0] shadow-[0_4px_16px_rgba(0,0,0,0.85),0_0_10px_rgba(0,240,255,0.16)] hover:border-[#00f0ff]'
                      : 'bg-[#03060c]/96 border-slate-700/85 text-slate-300 shadow-[0_4px_14px_rgba(0,0,0,0.8)] hover:border-[#00f0ff]/45 hover:text-white'
                  }`}
                >
                  {sug.kind === 'completion' ? (
                    <span>
                      <span className="text-[#00f0ff]">{sug.prefix}</span>
                      <span>{sug.remainder}</span>
                    </span>
                  ) : (
                    <span>{sug.word}</span>
                  )}
                  {idx === 0 && (
                    <span className="hidden sm:inline-flex items-center px-1 py-0.5 rounded bg-[#02050a] border border-slate-700/90 text-[8.5px] uppercase tracking-wider text-[#00f0ff]/85">
                      Tab
                    </span>
                  )}
                </button>
              ))}
            </div>
          )}

          <textarea
            ref={inputRef}
            value={inputText}
            onChange={(e) => {
              setInputText(e.target.value);
              setComposerCursorPos(e.target.selectionStart ?? e.target.value.length);
              // Auto-resize: set height smoothly without causing layout shifts
              requestAnimationFrame(() => {
                if (inputRef.current) {
                  inputRef.current.style.height = '38px';
                  const scrollHeight = inputRef.current.scrollHeight;
                  inputRef.current.style.height = Math.min(scrollHeight, 240) + 'px';
                }
              });
            }}
            onSelect={(e) => {
              setComposerCursorPos(e.currentTarget.selectionStart ?? e.currentTarget.value.length);
            }}
            onKeyUp={(e) => {
              setComposerCursorPos(e.currentTarget.selectionStart ?? e.currentTarget.value.length);
            }}
            onClick={(e) => {
              setComposerCursorPos(e.currentTarget.selectionStart ?? e.currentTarget.value.length);
            }}
            onKeyDown={(e) => {
              if (e.key === 'Tab' && !e.shiftKey && wordSuggestions.length > 0) {
                e.preventDefault();
                handleAcceptWordSuggestion(wordSuggestions[0]);
                return;
              }
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                handleSend();
              }
            }}
            onPaste={(e) => {
              const files = e.clipboardData?.files;
              if (files && files.length > 0) {
                e.preventDefault();
                addPendingFiles(files);
              }
            }}
            rows={1}
            className={`chat-hud-input w-full border bg-[#03060c] rounded-xl px-4 py-2 pr-12 text-[#e2e8f0] placeholder:text-[#475569] text-sm focus:outline-none focus:border-[#00f0ff]/65 transition-colors duration-300 resize-none overflow-y-auto custom-scrollbar shadow-[inset_0_2px_8px_rgba(0,0,0,0.65)] ${isRecordingSTT ? 'chat-hud-input--recording border-red-400/75' : 'border-slate-800 hover:border-slate-700'}`}
            style={{ minHeight: '38px', maxHeight: '240px', height: '38px' }}
            placeholder={
              isRecordingSTT ? "Listening..." :
                isThinking ? "AI is generating..." :
                  pendingAttachments.length > 0 ? "Add a message for your attachments, or press Send..." :
                    agentSettings.workspaceMode === 'PORTAL' ? "Enter URL or ask to browse..." :
                      agentSettings.workspaceMode === 'CANVAS' ? "Describe what to create..." :
                        "Type a message... (Shift+Enter for new line)"
            }
            disabled={isThinking}
          />

          {/* Send or Stop Button Inside Input */}
          {isThinking ? (
            <button
              onClick={onStopGeneration}
              className="absolute right-2.5 bottom-2 text-red-400 hover:text-red-300 bg-[#140507] hover:bg-[#1f070a] border border-red-500/45 rounded-lg transition-all duration-300 p-1.5"
              title="Stop generation (Ctrl+Shift+S)"
            >
              <Square size={15} />
            </button>
          ) : (
            <button
              onClick={handleSend}
              disabled={!canSendMessage}
              className={`absolute right-2.5 bottom-2 rounded-lg transition-all duration-300 p-1.5 ${
                canSendMessage
                  ? 'bg-gradient-to-r from-[#00f0ff] to-[#00ff88] text-[#020408] shadow-[0_0_12px_rgba(0,240,255,0.3)] hover:brightness-110'
                  : 'text-slate-700 bg-transparent'
              }`}
              title="Send message (Ctrl+Enter)"
            >
              <Send size={15} />
            </button>
          )}

          {isRecordingSTT && (
            <div className="absolute right-12 bottom-3 flex items-center gap-2">
              <span className="w-1.5 h-1.5 bg-red-500 rounded-full shadow-[0_0_6px_#ef4444] animate-pulse"></span>
            </div>
          )}
        </div>
      </div>

      {/* Voice Call Modal — Pure Live Call experience (do NOT dump call transcript into chat stream) */}
      <VoiceCallModal
        isOpen={showVoiceCall}
        onClose={() => setShowVoiceCall(false)}
        agentId={normalizeAgentId(agentSettings.agentId)}
        agentName={displayAgentName}
        customPrompt={
          normalizeAgentId(agentSettings.agentId) === 'default'
            ? agentSettings.customPrompt
            : undefined
        }
      />

      {/* Image Lightbox Modal */}
      {lightboxImage && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/95 backdrop-blur-md"
          onClick={() => setLightboxImage(null)}
        >
          <div
            className="relative max-w-4xl max-h-[90vh] mx-4"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Close button */}
            <button
              onClick={() => setLightboxImage(null)}
              className="absolute -top-12 right-0 p-2 rounded-lg border border-slate-700 bg-[#03060c] text-[#e2e8f0] hover:text-white hover:border-[#00f0ff]/60 transition-colors"
              title="Close"
            >
              <X size={22} />
            </button>

            {/* Image */}
            <img
              src={lightboxImage}
              alt="Full size"
              className="max-w-full max-h-[80vh] rounded-xl shadow-[0_24px_60px_rgba(0,0,0,0.95)] border border-slate-800"
            />

            {/* Action buttons */}
            <div className="absolute -bottom-16 left-1/2 -translate-x-1/2 flex items-center gap-4">
              {/* Share button */}
              <button
                onClick={() => handleShareImage(lightboxImage)}
                className="flex items-center gap-2 px-5 py-2.5 bg-[#04080f] hover:bg-[#0c0614] text-violet-300 rounded-lg font-mono text-xs uppercase tracking-wider transition-all border border-violet-500/40 hover:border-violet-400"
                title="Share"
              >
                <Share2 size={15} />
                <span>Share</span>
              </button>

              {/* Download button */}
              <button
                onClick={() => handleDownloadImage(lightboxImage)}
                className="flex items-center gap-2 px-5 py-2.5 bg-[#04080f] hover:bg-[#031018] text-[#00f0ff] rounded-lg font-mono text-xs uppercase tracking-wider transition-all border border-[#00f0ff]/40 hover:border-[#00f0ff]"
                title="Download"
              >
                <Download size={15} />
                <span>Download</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
};

export default ChatBox;
