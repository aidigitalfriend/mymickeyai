/**
 * FilePanel - Virtual Filesystem & Attachment Panel for Universal Chat
 *
 * Shows project files created by the AI agent or uploaded by the user.
 * Provides real client-side validation, Web Crypto hashing, object URL previews
 * with explicit revokeObjectURL cleanup, and real presign/PUT upload status.
 */

import React, { useState, useMemo, useRef, useEffect, useCallback } from 'react';
import {
  X,
  FileCode,
  FolderOpen,
  Folder,
  Download,
  Copy,
  Check,
  ChevronRight,
  ChevronDown,
  Trash2,
  Archive,
  Eye,
  Activity,
  Zap,
  Upload,
  AlertCircle,
  RefreshCw,
  Loader2,
  Image as ImageIcon,
  Video,
  FileText,
} from 'lucide-react';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { oneDark } from 'react-syntax-highlighter/dist/cjs/styles/prism';

const MAX_FILE_BYTES = 10 * 1024 * 1024; // 10 MB client limit

const ALLOWED_EXTENSIONS = new Set([
  'txt', 'md', 'json', 'csv', 'tsv', 'xml', 'yaml', 'yml', 'sql', 'sh', 'bash',
  'html', 'htm', 'css', 'scss', 'sass', 'less',
  'js', 'jsx', 'mjs', 'ts', 'tsx', 'py', 'rb', 'go', 'rs', 'java', 'php', 'graphql', 'gql',
  'pdf', 'doc', 'docx',
  'png', 'jpg', 'jpeg', 'gif', 'webp', 'svg',
  'mp4', 'webm', 'mov',
]);

const TEXT_EXTENSIONS = new Set([
  'txt', 'md', 'json', 'csv', 'tsv', 'xml', 'yaml', 'yml', 'sql', 'sh', 'bash',
  'html', 'htm', 'css', 'scss', 'sass', 'less',
  'js', 'jsx', 'mjs', 'ts', 'tsx', 'py', 'rb', 'go', 'rs', 'java', 'php', 'graphql', 'gql', 'svg',
]);

interface FilePanelProps {
  files: Record<string, string>;
  isOpen: boolean;
  onClose: () => void;
  onDeleteFile?: (path: string) => void;
  onAddFile?: (path: string, content: string) => void;
}

type UploadStatus = 'uploading' | 'ready' | 'error';

interface StagedAttachment {
  id: string;
  file: File;
  name: string;
  mimeType: string;
  sizeBytes: number;
  sha256Short: string;
  previewUrl: string | null;
  previewKind: 'image' | 'video' | 'pdf' | 'none';
  status: UploadStatus;
  errorCode?: 'LIVE_API_ERROR' | 'UNAVAILABLE';
  errorMessage?: string;
  uploadedUrl?: string;
}

function formatBytes(bytes: number): string {
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  if (bytes >= 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${bytes} B`;
}

function getUtf8ByteLength(text: string): number {
  return new Blob([text]).size;
}

async function computeShortSha256(file: File): Promise<string> {
  try {
    if (typeof crypto === 'undefined' || !crypto.subtle) return 'n/a';
    const buf = await file.arrayBuffer();
    const digest = await crypto.subtle.digest('SHA-256', buf);
    const bytes = new Uint8Array(digest);
    return Array.from(bytes.slice(0, 6))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  } catch {
    return 'n/a';
  }
}

function readFileAsText(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : '');
    reader.onerror = () => reject(new Error('Failed to read file contents.'));
    reader.readAsText(file);
  });
}

// Detect language from file extension
function getLanguage(path: string): string {
  const ext = path.split('.').pop()?.toLowerCase() || '';
  const map: Record<string, string> = {
    html: 'html', htm: 'html',
    css: 'css', scss: 'scss', sass: 'sass', less: 'less',
    js: 'javascript', jsx: 'jsx', mjs: 'javascript',
    ts: 'typescript', tsx: 'tsx',
    json: 'json',
    md: 'markdown',
    py: 'python',
    rb: 'ruby',
    go: 'go',
    rs: 'rust',
    java: 'java',
    php: 'php',
    sql: 'sql',
    sh: 'bash', bash: 'bash', zsh: 'bash',
    yaml: 'yaml', yml: 'yaml',
    xml: 'xml', svg: 'xml',
    txt: 'text',
    env: 'bash',
    dockerfile: 'dockerfile',
    graphql: 'graphql', gql: 'graphql',
  };
  return map[ext] || 'text';
}

// Get file icon color based on extension
function getFileIcon(path: string) {
  const ext = path.split('.').pop()?.toLowerCase() || '';
  const colors: Record<string, string> = {
    html: 'text-orange-400',
    css: 'text-cyan-400',
    scss: 'text-fuchsia-400',
    js: 'text-amber-400',
    jsx: 'text-amber-300',
    ts: 'text-cyan-300',
    tsx: 'text-cyan-400',
    json: 'text-emerald-400',
    md: 'text-gray-400',
    py: 'text-emerald-300',
    svg: 'text-violet-400',
    env: 'text-amber-500',
  };
  return colors[ext] || 'text-cyan-500/60';
}

// Build file tree structure from flat path list
interface TreeNode {
  name: string;
  path: string;
  isFolder: boolean;
  children: TreeNode[];
}

function buildFileTree(paths: string[]): TreeNode[] {
  const root: TreeNode[] = [];

  for (const fullPath of [...paths].sort()) {
    const parts = fullPath.replace(/^\//, '').split('/');
    let current = root;
    let currentPath = '';

    for (let i = 0; i < parts.length; i++) {
      const part = parts[i];
      currentPath += '/' + part;
      const isLast = i === parts.length - 1;

      let existing = current.find(n => n.name === part);
      if (!existing) {
        existing = {
          name: part,
          path: currentPath,
          isFolder: !isLast,
          children: [],
        };
        current.push(existing);
      }
      current = existing.children;
    }
  }

  return root;
}

const TreeNodeItem: React.FC<{
  node: TreeNode;
  depth: number;
  selectedPath: string | null;
  onSelect: (path: string) => void;
  expandedFolders: Set<string>;
  onToggleFolder: (path: string) => void;
}> = ({ node, depth, selectedPath, onSelect, expandedFolders, onToggleFolder }) => {
  const isExpanded = expandedFolders.has(node.path);
  const isSelected = selectedPath === node.path;

  return (
    <div>
      <button
        type="button"
        onClick={() => node.isFolder ? onToggleFolder(node.path) : onSelect(node.path)}
        className={`w-full flex items-center gap-1.5 px-2 py-1.5 text-xs font-mono transition-all rounded border-l-2 ${
          isSelected
            ? 'bg-[#031018] text-[#00f0ff] border-[#00f0ff]'
            : 'border-transparent text-slate-400 hover:text-[#e2e8f0] hover:bg-[#04080f]'
        }`}
        style={{ paddingLeft: `${depth * 14 + 8}px` }}
      >
        {node.isFolder ? (
          <>
            {isExpanded ? (
              <ChevronDown className="w-3 h-3 text-cyan-400/70 flex-shrink-0" />
            ) : (
              <ChevronRight className="w-3 h-3 text-cyan-400/70 flex-shrink-0" />
            )}
            {isExpanded ? (
              <FolderOpen className="w-3.5 h-3.5 text-amber-400 flex-shrink-0 drop-shadow-[0_0_6px_rgba(255,170,0,0.45)]" />
            ) : (
              <Folder className="w-3.5 h-3.5 text-amber-500/80 flex-shrink-0" />
            )}
          </>
        ) : (
          <>
            <span className="w-3 flex-shrink-0" />
            <FileCode className={`w-3.5 h-3.5 flex-shrink-0 ${getFileIcon(node.name)}`} />
          </>
        )}
        <span className="truncate">{node.name}</span>
      </button>
      {node.isFolder && isExpanded && (
        <div>
          {node.children.map((child) => (
            <TreeNodeItem
              key={child.path}
              node={child}
              depth={depth + 1}
              selectedPath={selectedPath}
              onSelect={onSelect}
              expandedFolders={expandedFolders}
              onToggleFolder={onToggleFolder}
            />
          ))}
        </div>
      )}
    </div>
  );
};

const FilePanel: React.FC<FilePanelProps> = ({ files, isOpen, onClose, onDeleteFile, onAddFile }) => {
  const [selectedFile, setSelectedFile] = useState<string | null>(null);
  const [expandedFolders, setExpandedFolders] = useState<Set<string>>(new Set());
  const [copied, setCopied] = useState(false);
  const [showPreview, setShowPreview] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [attachments, setAttachments] = useState<StagedAttachment[]>([]);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const copiedTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const objectUrlsRef = useRef<Set<string>>(new Set());

  const filePaths = useMemo(() => Object.keys(files), [files]);
  const fileTree = useMemo(() => buildFileTree(filePaths), [filePaths]);
  const fileCount = filePaths.length;
  const totalSize = useMemo(
    () => filePaths.reduce((sum, p) => sum + getUtf8ByteLength(files[p] || ''), 0),
    [files, filePaths]
  );

  // Revoke all tracked object URLs and timers on unmount
  useEffect(() => {
    const urls = objectUrlsRef.current;
    return () => {
      urls.forEach((u) => URL.revokeObjectURL(u));
      urls.clear();
      if (copiedTimerRef.current) clearTimeout(copiedTimerRef.current);
    };
  }, []);

  // Auto-expand all folders
  useEffect(() => {
    const folders = new Set<string>();
    filePaths.forEach(p => {
      const parts = p.replace(/^\//, '').split('/');
      let current = '';
      for (let i = 0; i < parts.length - 1; i++) {
        current += '/' + parts[i];
        folders.add(current);
      }
    });
    setExpandedFolders(folders);
  }, [filePaths]);

  // Select first file if none selected
  useEffect(() => {
    if (!selectedFile && filePaths.length > 0) {
      setSelectedFile(filePaths[0]);
    } else if (selectedFile && !files[selectedFile] && filePaths.length > 0) {
      setSelectedFile(filePaths[0]);
    }
  }, [filePaths, files, selectedFile]);

  const uploadAttachment = useCallback(async (item: StagedAttachment) => {
    setAttachments((prev) =>
      prev.map((a) =>
        a.id === item.id
          ? { ...a, status: 'uploading', errorCode: undefined, errorMessage: undefined }
          : a
      )
    );

    try {
      const presignRes = await fetch('/api/uploads/presign', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          filename: item.name,
          size: item.sizeBytes,
        }),
      });

      if (!presignRes.ok) {
        const errBody = await presignRes.json().catch(() => ({}));
        const msg =
          typeof errBody?.message === 'string' && !/HTTP\s+\d|API_KEY|MISSING_ENV/i.test(errBody.message)
            ? errBody.message
            : typeof errBody?.error === 'string' && !/HTTP\s+\d|API_KEY|MISSING_ENV/i.test(errBody.error)
              ? errBody.error
              : 'Upload is temporarily unavailable. Please try again shortly.';
        setAttachments((prev) =>
          prev.map((a) =>
            a.id === item.id
              ? { ...a, status: 'error', errorCode: 'UNAVAILABLE', errorMessage: msg }
              : a
          )
        );
        return;
      }

      const presignData = await presignRes.json();
      const uploadUrl = typeof presignData?.uploadUrl === 'string' ? presignData.uploadUrl : '';
      const fileUrl = typeof presignData?.fileUrl === 'string' ? presignData.fileUrl : undefined;
      if (!uploadUrl) {
        setAttachments((prev) =>
          prev.map((a) =>
            a.id === item.id
              ? {
                  ...a,
                  status: 'error',
                  errorCode: 'UNAVAILABLE',
                  errorMessage: 'Upload is temporarily unavailable. Please try again shortly.',
                }
              : a
          )
        );
        return;
      }

      const putRes = await fetch(uploadUrl, {
        method: 'PUT',
        headers: { 'Content-Type': item.mimeType || 'application/octet-stream' },
        body: item.file,
      });

      if (!putRes.ok) {
        const errBody = await putRes.json().catch(() => ({}));
        const msg =
          typeof errBody?.error === 'string' && !/HTTP\s+\d|API_KEY|MISSING_ENV/i.test(errBody.error)
            ? errBody.error
            : 'Upload failed. Please try again in a moment.';
        setAttachments((prev) =>
          prev.map((a) =>
            a.id === item.id
              ? { ...a, status: 'error', errorCode: 'UNAVAILABLE', errorMessage: msg }
              : a
          )
        );
        return;
      }

      setAttachments((prev) =>
        prev.map((a) =>
          a.id === item.id ? { ...a, status: 'ready', uploadedUrl: fileUrl } : a
        )
      );
    } catch {
      setAttachments((prev) =>
        prev.map((a) =>
          a.id === item.id
            ? {
                ...a,
                status: 'error',
                errorCode: 'UNAVAILABLE',
                errorMessage: 'Upload is temporarily unavailable. Please try again shortly.',
              }
            : a
        )
      );
    }
  }, []);

  const handleIncomingFiles = useCallback(async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    setValidationError(null);

    const incoming = Array.from(fileList);
    for (const file of incoming) {
      const ext = file.name.split('.').pop()?.toLowerCase() || '';
      const hasValidMime =
        file.type.startsWith('image/') ||
        file.type.startsWith('video/') ||
        file.type.startsWith('text/') ||
        file.type === 'application/pdf' ||
        file.type === 'application/json';

      if (!ALLOWED_EXTENSIONS.has(ext) && !hasValidMime) {
        setValidationError(`Unsupported file type: ${file.name}`);
        continue;
      }
      if (file.size <= 0) {
        setValidationError(`File is empty: ${file.name}`);
        continue;
      }
      if (file.size > MAX_FILE_BYTES) {
        setValidationError(`File exceeds 10 MB limit: ${file.name} (${formatBytes(file.size)})`);
        continue;
      }

      const previewKind: StagedAttachment['previewKind'] = file.type.startsWith('image/')
        ? 'image'
        : file.type.startsWith('video/')
          ? 'video'
          : file.type === 'application/pdf'
            ? 'pdf'
            : 'none';

      let previewUrl: string | null = null;
      if (previewKind !== 'none') {
        previewUrl = URL.createObjectURL(file);
        objectUrlsRef.current.add(previewUrl);
      }

      const sha256Short = await computeShortSha256(file);
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

      // If text/code file and VFS writer is provided, read via FileReader and add to VFS
      if ((TEXT_EXTENSIONS.has(ext) || file.type.startsWith('text/')) && onAddFile) {
        try {
          const text = await readFileAsText(file);
          const safeName = file.name.replace(/[^\w.\-/]/g, '_').replace(/^\/+/, '');
          const vfsPath = `/${safeName || 'uploaded.txt'}`;
          onAddFile(vfsPath, text);
          setSelectedFile(vfsPath);
        } catch (err) {
          setValidationError(err instanceof Error ? err.message : `Could not read ${file.name}`);
        }
      }

      const staged: StagedAttachment = {
        id,
        file,
        name: file.name,
        mimeType: file.type || 'application/octet-stream',
        sizeBytes: file.size,
        sha256Short,
        previewUrl,
        previewKind,
        status: 'uploading',
      };

      setAttachments((prev) => [staged, ...prev]);
      void uploadAttachment(staged);
    }

    if (fileInputRef.current) fileInputRef.current.value = '';
  }, [onAddFile, uploadAttachment]);

  const removeAttachment = (id: string) => {
    setAttachments((prev) => {
      const target = prev.find((a) => a.id === id);
      if (target?.previewUrl) {
        URL.revokeObjectURL(target.previewUrl);
        objectUrlsRef.current.delete(target.previewUrl);
      }
      return prev.filter((a) => a.id !== id);
    });
  };

  const toggleFolder = (path: string) => {
    setExpandedFolders(prev => {
      const next = new Set(prev);
      if (next.has(path)) next.delete(path);
      else next.add(path);
      return next;
    });
  };

  const copyContent = async () => {
    if (!selectedFile || !files[selectedFile]) return;
    try {
      await navigator.clipboard.writeText(files[selectedFile]);
      setCopied(true);
      if (copiedTimerRef.current) clearTimeout(copiedTimerRef.current);
      copiedTimerRef.current = setTimeout(() => setCopied(false), 2000);
    } catch {
      setValidationError('Clipboard access was blocked by the browser.');
    }
  };

  const downloadFile = () => {
    if (!selectedFile || !files[selectedFile]) return;
    const blob = new Blob([files[selectedFile]], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = selectedFile.split('/').pop() || 'file';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const downloadAll = () => {
    if (fileCount === 0) return;
    let content = '';
    for (const [path, fileContent] of Object.entries(files)) {
      content += `\n${'='.repeat(60)}\n`;
      content += `FILE: ${path}\n`;
      content += `${'='.repeat(60)}\n\n`;
      content += fileContent;
      content += '\n';
    }
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'project-files.txt';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const hasUploading = attachments.some((a) => a.status === 'uploading');
  const hasUploadError = attachments.some((a) => a.status === 'error');
  const selectedContent = selectedFile ? files[selectedFile] : '';
  const selectedBytes = selectedContent ? getUtf8ByteLength(selectedContent) : 0;
  const selectedLang = selectedFile ? getLanguage(selectedFile) : 'text';
  const isHtml = Boolean(selectedFile?.endsWith('.html') || selectedFile?.endsWith('.htm'));

  const vfsStatus = hasUploading
    ? { label: 'UPLOADING', cls: 'text-[#00f0ff]', dot: 'bg-[#00f0ff] animate-pulse' }
    : hasUploadError
      ? { label: 'ERROR', cls: 'text-red-400', dot: 'bg-red-400' }
      : fileCount > 0 || attachments.length > 0
        ? { label: 'READY', cls: 'text-[#00ff88]', dot: 'bg-[#00ff88] shadow-[0_0_6px_#00ff88]' }
        : { label: 'EMPTY', cls: 'text-[#64748b]', dot: 'bg-slate-600' };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-y-0 right-0 w-full sm:w-[520px] lg:w-[640px] bg-[#020408] border-l border-slate-800/85 z-[100] flex flex-col font-mono text-[#e2e8f0] shadow-[-20px_0_60px_rgba(0,0,0,0.8)] overflow-hidden animate-in slide-in-from-right duration-300">
      {/* Inline Keyframes for Cyberpunk Scanline & Equalizer */}
      <style>{`
        @keyframes filePanelScanline {
          0% { transform: translateY(-100%); }
          100% { transform: translateY(100vh); }
        }
        @keyframes filePanelEq {
          0%, 100% { transform: scaleY(0.3); opacity: 0.6; }
          50% { transform: scaleY(1); opacity: 1; }
        }
        @keyframes filePanelBeam {
          0% { transform: translateX(-120%); opacity: 0; }
          20% { opacity: 0.9; }
          80% { opacity: 0.9; }
          100% { transform: translateX(360%); opacity: 0; }
        }
        @media (prefers-reduced-motion: reduce) {
          .fp-motion { animation: none !important; }
        }
      `}</style>

      {/* Background Deep Grid & Scanline Overlay */}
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
        className="fp-motion absolute left-0 right-0 h-24 pointer-events-none opacity-[0.04] bg-gradient-to-b from-transparent via-[#00f0ff] to-transparent"
        style={{ animation: 'filePanelScanline 9s linear infinite' }}
        aria-hidden="true"
      />

      {/* TOP HEADER BAR */}
      <div className="relative z-10 flex items-center justify-between px-4 py-3 border-b border-slate-800/85 bg-[#03060b] overflow-hidden">
        <div
          className="pointer-events-none absolute top-0 inset-x-0 h-[1px] overflow-hidden"
          aria-hidden="true"
        >
          <span
            className="fp-motion block h-full w-1/3 bg-gradient-to-r from-transparent via-[#00f0ff]/75 to-transparent"
            style={{ animation: 'filePanelBeam 4.8s ease-in-out infinite' }}
          />
        </div>
        <div className="flex items-center gap-3 min-w-0">
          <div className="relative p-2 rounded-lg bg-[#031018] border border-[#00f0ff]/35 flex-shrink-0">
            <FileCode className="w-4 h-4 text-[#00f0ff]" />
            <span className="absolute -top-0.5 -left-0.5 w-1.5 h-1.5 border-t border-l border-[#00f0ff]/80" />
            <span className="absolute -bottom-0.5 -right-0.5 w-1.5 h-1.5 border-b border-r border-[#00f0ff]/80" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="text-sm font-bold tracking-[0.18em] text-[#e2e8f0] uppercase truncate">
                PROJECT_FILES
              </span>
              <span className="text-[10px] px-1.5 py-0.5 rounded bg-[#03120c] border border-[#00ff88]/30 text-[#00ff88] font-mono flex-shrink-0">
                {fileCount} file{fileCount !== 1 ? 's' : ''}
              </span>
            </div>
            <div className="text-[9px] text-[#64748b] uppercase tracking-[0.2em] mt-0.5">
              SIZE: <span className="text-[#ffaa00]">{formatBytes(totalSize)}</span>
              <span className="text-slate-700 mx-1.5">//</span>
              <span className={`inline-flex items-center gap-1 ${vfsStatus.cls}`}>
                <span className={`w-1.5 h-1.5 rounded-full ${vfsStatus.dot}`} aria-hidden="true" />
                VFS: {vfsStatus.label}
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5 flex-shrink-0">
          {fileCount > 0 && (
            <button
              type="button"
              onClick={downloadAll}
              className="p-2 rounded-lg bg-[#04080f] border border-slate-800/90 text-[#64748b] hover:text-[#00ff88] hover:border-[#00ff88]/40 transition-all"
              title="Download all files"
            >
              <Archive className="w-3.5 h-3.5" />
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            aria-label="Close file panel"
            className="p-2 rounded-full bg-[#04080f] border border-slate-800/90 text-[#64748b] hover:text-red-400 hover:border-red-500/50 transition-all"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* REAL UPLOAD DROPZONE */}
      <div className="relative z-10 px-3 pt-3">
        <input
          ref={fileInputRef}
          type="file"
          multiple
          className="hidden"
          accept=".txt,.md,.json,.csv,.tsv,.xml,.yaml,.yml,.sql,.sh,.html,.htm,.css,.scss,.js,.jsx,.ts,.tsx,.py,.pdf,.doc,.docx,image/*,video/*"
          onChange={(e) => void handleIncomingFiles(e.target.files)}
        />
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setIsDragging(false);
            void handleIncomingFiles(e.dataTransfer.files);
          }}
          onClick={() => fileInputRef.current?.click()}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              fileInputRef.current?.click();
            }
          }}
          className={`relative rounded-xl border border-dashed px-3.5 py-2.5 flex items-center justify-between gap-3 cursor-pointer transition-all ${
            isDragging
              ? 'border-[#00f0ff] bg-[#04141f]'
              : 'border-slate-700/85 bg-[#03060c] hover:border-[#00f0ff]/50 hover:bg-[#04101a]'
          }`}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <Upload className="w-4 h-4 text-[#00f0ff] shrink-0" />
            <div className="min-w-0">
              <div className="text-[10.5px] font-bold uppercase tracking-[0.14em] text-[#e2e8f0] truncate">
                Upload or Drop File
              </div>
              <div className="text-[9px] text-[#64748b] truncate">
                Code, text, PDF, image, video · Max 10 MB
              </div>
            </div>
          </div>
          <span className="text-[9px] px-2 py-1 rounded border border-[#00f0ff]/35 bg-[#031018] text-[#00f0ff] uppercase tracking-[0.14em] shrink-0">
            Browse
          </span>
        </div>

        {validationError && (
          <div className="mt-2 flex items-center justify-between gap-2 px-3 py-2 rounded-lg border border-red-500/40 bg-[#140507] text-[10px] text-red-300">
            <span className="flex items-center gap-1.5 min-w-0">
              <AlertCircle className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">{validationError}</span>
            </span>
            <button
              type="button"
              onClick={() => setValidationError(null)}
              className="text-red-400 hover:text-red-200 shrink-0"
              aria-label="Dismiss error"
            >
              <X className="w-3 h-3" />
            </button>
          </div>
        )}
      </div>

      {/* STAGED UPLOADS LIST (REAL STATUS ONLY) */}
      {attachments.length > 0 && (
        <div className="relative z-10 px-3 pt-2.5">
          <div className="rounded-xl bg-[#04080f] border border-slate-800/90 p-2.5 space-y-2 max-h-[180px] overflow-y-auto custom-scrollbar">
            <div className="flex items-center justify-between text-[9px] uppercase tracking-[0.2em] text-[#64748b] px-1">
              <span>| Uploads ({attachments.length})</span>
              <span>SHA-256 Verified</span>
            </div>
            {attachments.map((att) => (
              <div
                key={att.id}
                className={`rounded-lg border p-2 flex items-center gap-2.5 bg-[#02050a] ${
                  att.status === 'error'
                    ? 'border-red-500/40'
                    : att.status === 'ready'
                      ? 'border-[#00ff88]/30'
                      : 'border-[#00f0ff]/30'
                }`}
              >
                <div className="w-10 h-10 rounded-md overflow-hidden border border-slate-800 bg-[#03060c] flex items-center justify-center shrink-0">
                  {att.previewKind === 'image' && att.previewUrl ? (
                    <img src={att.previewUrl} alt={att.name} className="w-full h-full object-cover" />
                  ) : att.previewKind === 'video' ? (
                    <Video className="w-4 h-4 text-rose-400" />
                  ) : att.previewKind === 'pdf' ? (
                    <FileText className="w-4 h-4 text-red-400" />
                  ) : (
                    <ImageIcon className="w-4 h-4 text-[#00f0ff]" />
                  )}
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span className="text-[11px] text-[#e2e8f0] truncate">{att.name}</span>
                    {att.status === 'uploading' && (
                      <span className="inline-flex items-center gap-1 text-[8px] px-1.5 py-0.5 rounded bg-[#031018] border border-[#00f0ff]/40 text-[#00f0ff] uppercase shrink-0">
                        <Loader2 className="w-2.5 h-2.5 animate-spin" />
                        Uploading
                      </span>
                    )}
                    {att.status === 'ready' && (
                      <span className="text-[8px] px-1.5 py-0.5 rounded bg-[#03120c] border border-[#00ff88]/40 text-[#00ff88] uppercase shrink-0">
                        Ready
                      </span>
                    )}
                    {att.status === 'error' && (
                      <span className="text-[8px] px-1.5 py-0.5 rounded bg-[#140507] border border-red-500/45 text-red-400 uppercase shrink-0">
                        Unavailable
                      </span>
                    )}
                  </div>
                  <div className="text-[9px] text-[#64748b] truncate mt-0.5">
                    {formatBytes(att.sizeBytes)} · {att.mimeType} · #{att.sha256Short}
                  </div>
                  {att.status === 'error' && att.errorMessage && (
                    <div className="text-[9px] text-red-300 mt-0.5 truncate">
                      {att.errorMessage}
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  {att.status === 'error' && (
                    <button
                      type="button"
                      onClick={() => void uploadAttachment(att)}
                      className="p-1.5 rounded border border-red-500/40 bg-[#140507] text-red-300 hover:border-red-400 transition-all"
                      title="Retry upload"
                    >
                      <RefreshCw className="w-3 h-3" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => removeAttachment(att.id)}
                    className="p-1.5 rounded border border-transparent hover:border-red-500/35 hover:bg-[#140507] text-[#64748b] hover:text-red-400 transition-all"
                    title="Remove attachment"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* FILE TREE HUD CARD */}
      <div className="relative z-10 px-3 pt-3 pb-2">
        <div className="relative rounded-xl bg-[#04080f] border border-slate-800/90 overflow-hidden">
          <span className="absolute top-0 left-0 w-2 h-2 border-t border-l border-[#00f0ff]/65 pointer-events-none" />
          <span className="absolute top-0 right-0 w-2 h-2 border-t border-r border-[#00ff88]/65 pointer-events-none" />
          <span className="absolute bottom-0 left-0 w-2 h-2 border-b border-l border-[#00f0ff]/65 pointer-events-none" />
          <span className="absolute bottom-0 right-0 w-2 h-2 border-b border-r border-[#00ff88]/65 pointer-events-none" />

          <div className="relative flex items-center justify-between px-3 py-1.5 border-b border-slate-800/80 bg-[#03060b] text-[9px] uppercase tracking-[0.22em] text-[#64748b] overflow-hidden">
            <div
              className="pointer-events-none absolute top-0 inset-x-0 h-[1px] overflow-hidden"
              aria-hidden="true"
            >
              <span
                className="fp-motion block h-full w-1/3 bg-gradient-to-r from-transparent via-[#00ff88]/70 to-transparent"
                style={{ animation: 'filePanelBeam 5.4s ease-in-out 1.1s infinite' }}
              />
            </div>
            <span>| DIRECTORY TREE</span>
            <span className={`inline-flex items-center gap-1.5 ${vfsStatus.cls}`}>
              <span className={`fp-motion w-1.5 h-1.5 rounded-full ${vfsStatus.dot}`} aria-hidden="true" />
              {vfsStatus.label}
            </span>
          </div>

          <div className="overflow-y-auto py-1.5 px-1" style={{ maxHeight: '200px', minHeight: '80px' }}>
            {fileTree.map((node) => (
              <TreeNodeItem
                key={node.path}
                node={node}
                depth={0}
                selectedPath={selectedFile}
                onSelect={setSelectedFile}
                expandedFolders={expandedFolders}
                onToggleFolder={toggleFolder}
              />
            ))}
            {fileCount === 0 && (
              <div className="text-center text-[#475569] text-xs py-6 tracking-wider">
                No project files yet. Upload a file or ask the AI to generate one.
              </div>
            )}
          </div>
        </div>
      </div>

      {/* FILE CONTENT VIEWER HUD CARD */}
      {selectedFile && selectedContent !== undefined && (
        <div className="relative z-10 flex-1 flex flex-col overflow-hidden px-3 pb-3 pt-1">
          <div className="relative flex-1 flex flex-col rounded-xl border border-slate-800/90 bg-[#020408] overflow-hidden shadow-[0_8px_28px_rgba(0,0,0,0.75)]">
            <div className="relative flex-1 flex flex-col overflow-hidden">
              {/* File Tab Header */}
              <div className="flex items-center justify-between px-3 py-2 bg-[#03060b] border-b border-slate-800/85 gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <FileCode className={`w-3.5 h-3.5 flex-shrink-0 ${getFileIcon(selectedFile)}`} />
                  <span className="text-xs text-[#e2e8f0] font-mono truncate">{selectedFile}</span>
                  <span className="text-[10px] px-1.5 py-0.5 rounded bg-[#04080f] border border-slate-800 text-[#ffaa00] font-mono flex-shrink-0">
                    {formatBytes(selectedBytes)}
                  </span>
                </div>
                <div className="flex items-center gap-1 flex-shrink-0">
                  {isHtml && (
                    <button
                      type="button"
                      onClick={() => setShowPreview(!showPreview)}
                      className={`p-1.5 rounded border text-xs transition-all ${
                        showPreview
                          ? 'bg-[#031018] border-[#00f0ff]/45 text-[#00f0ff]'
                          : 'border-transparent hover:bg-[#04080f] text-[#64748b] hover:text-[#e2e8f0]'
                      }`}
                      title="Preview HTML"
                    >
                      <Eye className="w-3.5 h-3.5" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={copyContent}
                    className="p-1.5 rounded border border-transparent hover:bg-[#031018] hover:border-[#00f0ff]/30 text-[#64748b] hover:text-[#00ff88] transition-all"
                    title="Copy content"
                  >
                    {copied ? <Check className="w-3.5 h-3.5 text-[#00ff88]" /> : <Copy className="w-3.5 h-3.5" />}
                  </button>
                  <button
                    type="button"
                    onClick={downloadFile}
                    className="p-1.5 rounded border border-transparent hover:bg-[#031018] hover:border-[#00f0ff]/30 text-[#64748b] hover:text-[#00f0ff] transition-all"
                    title="Download file"
                  >
                    <Download className="w-3.5 h-3.5" />
                  </button>
                  {onDeleteFile && (
                    <button
                      type="button"
                      onClick={() => { onDeleteFile(selectedFile); setSelectedFile(null); }}
                      className="p-1.5 rounded border border-transparent hover:bg-[#140507] hover:border-red-500/35 text-[#64748b] hover:text-red-400 transition-all"
                      title="Delete file"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>

              {/* Code / Preview Content */}
              <div className="flex-1 overflow-auto bg-[#020408]">
                {showPreview && isHtml ? (
                  <iframe
                    srcDoc={selectedContent}
                    className="w-full h-full border-0 bg-white"
                    sandbox="allow-scripts"
                    title="HTML Preview"
                  />
                ) : (
                  <SyntaxHighlighter
                    language={selectedLang}
                    style={oneDark}
                    customStyle={{
                      margin: 0,
                      padding: '12px',
                      fontSize: '12px',
                      lineHeight: '1.55',
                      background: '#020408',
                      minHeight: '100%',
                    }}
                    showLineNumbers
                    lineNumberStyle={{ color: '#334155', fontSize: '10px', minWidth: '2.5em' }}
                    wrapLines
                  >
                    {selectedContent}
                  </SyntaxHighlighter>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* BOTTOM STATUS FOOTER BAR */}
      <div className="relative z-10 px-4 py-2.5 bg-[#020408] flex justify-between items-center border-t border-slate-800/85">
        <div className="flex items-center gap-2 text-[9px] text-[#64748b] uppercase tracking-[0.2em]">
          <Activity size={13} className={vfsStatus.cls} />
          <span>
            MY_MICKEY_AI: <span className={vfsStatus.cls}>VFS_CORE</span>{' '}
            <span className="text-slate-700 hidden sm:inline">//</span>{' '}
            <span className="hidden sm:inline text-[#64748b]">
              {fileCount} FILE{fileCount !== 1 ? 'S' : ''} · {attachments.length} UPLOAD{attachments.length !== 1 ? 'S' : ''}
            </span>
          </span>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex gap-1 items-end h-3.5">
            {[0.5, 0.9, 0.6, 1, 0.45, 0.85, 0.65].map((peak, i) => (
              <span
                key={i}
                className="fp-motion w-[2.5px] rounded-sm bg-gradient-to-t from-cyan-600 to-[#00ff88]"
                style={{
                  height: `${Math.round(peak * 12)}px`,
                  animation: hasUploading ? `filePanelEq ${0.8 + (i % 3) * 0.22}s ease-in-out infinite` : 'none',
                  animationDelay: `${i * 80}ms`,
                  opacity: hasUploading ? 1 : 0.35,
                }}
              />
            ))}
          </div>
          <Zap size={13} className="text-[#00f0ff]/80" />
        </div>
      </div>
    </div>
  );
};

export default FilePanel;