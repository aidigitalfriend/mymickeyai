/**
 * FilePanel - Virtual Filesystem Panel for Universal Chat
 * 
 * Shows project files created by the AI agent during conversation.
 * Provides file tree navigation, code viewer, and download capabilities.
 */

import React, { useState, useMemo } from 'react';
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
  File,
  Trash2,
  Archive,
  Eye,
  Activity,
  Zap,
} from 'lucide-react';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { oneDark } from 'react-syntax-highlighter/dist/cjs/styles/prism';

interface FilePanelProps {
  files: Record<string, string>;
  isOpen: boolean;
  onClose: () => void;
  onDeleteFile?: (path: string) => void;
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

// Get file icon based on extension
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
  
  for (const fullPath of paths.sort()) {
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

// File tree node component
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

const FilePanel: React.FC<FilePanelProps> = ({ files, isOpen, onClose, onDeleteFile }) => {
  const [selectedFile, setSelectedFile] = useState<string | null>(null);
  const [expandedFolders, setExpandedFolders] = useState<Set<string>>(new Set());
  const [copied, setCopied] = useState(false);
  const [showPreview, setShowPreview] = useState(false);

  const filePaths = useMemo(() => Object.keys(files), [files]);
  const fileTree = useMemo(() => buildFileTree(filePaths), [filePaths]);
  const fileCount = filePaths.length;
  const totalSize = useMemo(
    () => filePaths.reduce((sum, p) => sum + (files[p]?.length || 0), 0),
    [files, filePaths]
  );

  // Auto-expand all folders
  React.useEffect(() => {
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
  React.useEffect(() => {
    if (!selectedFile && filePaths.length > 0) {
      setSelectedFile(filePaths[0]);
    }
  }, [filePaths, selectedFile]);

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
    await navigator.clipboard.writeText(files[selectedFile]);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const downloadFile = () => {
    if (!selectedFile || !files[selectedFile]) return;
    const blob = new Blob([files[selectedFile]], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = selectedFile.split('/').pop() || 'file';
    a.click();
    URL.revokeObjectURL(url);
  };

  const downloadAll = () => {
    // Create a simple text archive with all files
    let content = '';
    for (const [path, fileContent] of Object.entries(files)) {
      content += `\n${'='.repeat(60)}\n`;
      content += `FILE: ${path}\n`;
      content += `${'='.repeat(60)}\n\n`;
      content += fileContent;
      content += '\n';
    }
    const blob = new Blob([content], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'project-files.txt';
    a.click();
    URL.revokeObjectURL(url);
  };

  const selectedContent = selectedFile ? files[selectedFile] : '';
  const selectedLang = selectedFile ? getLanguage(selectedFile) : 'text';
  const isHtml = selectedFile?.endsWith('.html') || selectedFile?.endsWith('.htm');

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
            <FileCode className="w-4 h-4 text-[#00f0ff] animate-pulse" />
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
              SIZE: <span className="text-[#ffaa00]">{totalSize > 1024 ? `${(totalSize / 1024).toFixed(1)} KB` : `${totalSize} B`}</span>
              <span className="text-slate-700 mx-1.5">//</span>
              <span className="inline-flex items-center gap-1 text-[#00ff88] fp-motion">
                <span className="w-1.5 h-1.5 rounded-full bg-[#00ff88] shadow-[0_0_6px_#00ff88] animate-pulse" aria-hidden="true" />
                VFS: ACTIVE
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5 flex-shrink-0">
          <button
            onClick={downloadAll}
            className="p-2 rounded-lg bg-[#04080f] border border-slate-800/90 text-[#64748b] hover:text-[#00ff88] hover:border-[#00ff88]/40 transition-all"
            title="Download all files"
          >
            <Archive className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={onClose}
            aria-label="Close file panel"
            className="p-2 rounded-full bg-[#04080f] border border-slate-800/90 text-[#64748b] hover:text-red-400 hover:border-red-500/50 transition-all"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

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
            <span className="inline-flex items-center gap-1.5 text-[#00ff88]/85">
              <span
                className="fp-motion w-1.5 h-1.5 rounded-full bg-[#00ff88] shadow-[0_0_6px_#00ff88] animate-pulse"
                aria-hidden="true"
              />
              READY
            </span>
          </div>

          <div className="overflow-y-auto py-1.5 px-1" style={{ maxHeight: '220px', minHeight: '80px' }}>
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
              <div className="text-center text-[#475569] text-xs py-8 tracking-wider">
                No files yet. Ask the AI to build something!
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
                    {selectedContent.length > 1024
                      ? `${(selectedContent.length / 1024).toFixed(1)} KB`
                      : `${selectedContent.length} B`}
                  </span>
                </div>
                <div className="flex items-center gap-1 flex-shrink-0">
                  {isHtml && (
                    <button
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
                    onClick={copyContent}
                    className="p-1.5 rounded border border-transparent hover:bg-[#031018] hover:border-[#00f0ff]/30 text-[#64748b] hover:text-[#00ff88] transition-all"
                    title="Copy content"
                  >
                    {copied ? <Check className="w-3.5 h-3.5 text-[#00ff88]" /> : <Copy className="w-3.5 h-3.5" />}
                  </button>
                  <button
                    onClick={downloadFile}
                    className="p-1.5 rounded border border-transparent hover:bg-[#031018] hover:border-[#00f0ff]/30 text-[#64748b] hover:text-[#00f0ff] transition-all"
                    title="Download file"
                  >
                    <Download className="w-3.5 h-3.5" />
                  </button>
                  {onDeleteFile && (
                    <button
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
          <Activity size={13} className="text-[#00ff88] animate-pulse" />
          <span>
            MY_MICKEY_AI: <span className="text-[#00ff88]">VFS_CORE</span>{' '}
            <span className="text-slate-700 hidden sm:inline">//</span>{' '}
            <span className="hidden sm:inline text-[#64748b]">SYNC: OK</span>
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
                  animation: `filePanelEq ${0.8 + (i % 3) * 0.22}s ease-in-out infinite`,
                  animationDelay: `${i * 80}ms`,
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