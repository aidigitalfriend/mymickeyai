
export type Sender = 'YOU' | 'AGENT' | 'SYSTEM';

export interface FileAttachment {
  name: string;
  type: 'pdf' | 'doc' | 'docx' | 'csv' | 'tsv' | 'code' | 'text' | 'image' | 'video' | 'spreadsheet' | 'unknown';
  sizeKB: number;
  sizeBytes?: number;
  mimeType?: string;
  previewUrl?: string;
  meta?: string; // e.g. "5,000 rows, 60 columns" or "12 pages"
}

export interface PendingAttachment {
  id: string;
  file: File;
  name: string;
  size: number;
  mimeType: string;
  kind: 'image' | 'file';
  attachmentType: FileAttachment['type'];
  previewUrl?: string; // Temporary Object URL for image thumbnails (revoked on remove/send/unmount)
}

export type ComposerMode =
  | 'chat'
  | 'web-search'
  | 'deep-search'
  | 'thinking'
  | 'create-image'
  | 'create-video';

export type ResearchStage = 'planning' | 'searching' | 'querying' | 'analyzing' | 'synthesizing' | 'done';

export type SearchSourceProvider = 'tavily' | 'brave' | 'serper' | 'newsapi' | 'gemini-grounding';

export interface SearchSource {
  title: string;
  url: string;
  snippet?: string;
  domain?: string;
  source?: SearchSourceProvider;
}

export interface VideoJobState {
  jobId: string;
  provider: string;
  status: 'QUEUED' | 'PROCESSING' | 'COMPLETED' | 'FAILED';
  prompt?: string;
}

export interface AgentToolEvent {
  name: string;
  status: 'LIVE' | 'MISSING_ENV' | 'UNAVAILABLE' | 'INVALID_INPUT';
  summary: string;
  missingEnv?: string[];
}

export interface AgentInteractivePrompt {
  kind: 'approval' | 'question';
  title: string;
  prompt: string;
  detail?: string;
  impact?: string;
  options: string[];
  resolvedChoice?: string;
}

export interface GeneratedMedia {
  kind: 'image' | 'video';
  url: string;
  prompt?: string;
  alt?: string;
  durationSec?: number;
  aspectRatio?: string;
}

export interface NeuralPresetConfig {
  label: string;
  icon:
    | 'heart'
    | 'moon'
    | 'compass'
    | 'crown'
    | 'radio'
    | 'sparkles'
    | 'wand'
    | 'swords'
    | 'cpu'
    | 'atom'
    | 'flame'
    | 'trophy'
    | 'gem';
  accentColor: 'pink' | 'slate' | 'emerald' | 'amber' | 'violet' | 'cyan';
  temp: number;
  tagline: string;
  badgeLabel: string;
  prompt?: string;
}

export interface Message {
  id: string;
  sender: Sender;
  text: string;
  timestamp: string;
  isImage?: boolean;
  isStreaming?: boolean;
  groundingUrls?: string[];
  imagePreview?: string; // Base64 image for display only (not sent to API)
  fileAttachment?: FileAttachment; // Uploaded file metadata for display
  attachments?: FileAttachment[]; // Multi-attachment display metadata (images & documents)
  // Mode-specific metadata (optional, backwards-compatible)
  mode?: ComposerMode;
  dataMode?: 'live' | 'preview' | 'missing_env' | 'unavailable';
  provider?: string;
  thinkingSteps?: string[];
  reasoningTrace?: string;
  hasReasoning?: boolean;
  thinkingNote?: string;
  researchStage?: ResearchStage;
  sources?: SearchSource[];
  media?: GeneratedMedia;
  mediaProgress?: number;
  mediaStatusLabel?: string;
  videoJob?: VideoJobState;
  toolEvents?: AgentToolEvent[];
  interactivePrompt?: AgentInteractivePrompt;
}

export interface ChatSession {
  id: string;
  name: string;
  active: boolean;
  messages: Message[];
  settings: SettingsState;
}

export type NeuralTool =
  | 'none'
  | 'image_gen'
  | 'video_generate'
  | 'thinking'
  | 'deep_research'
  | 'shopping'
  | 'study'
  | 'web_search'
  | 'canvas'
  | 'canvas_app'
  | 'quizzes'
  | 'browser';

export type WorkspaceMode = 'CHAT' | 'PORTAL' | 'CANVAS';

export interface CanvasState {
  content: string;
  type: 'text' | 'code' | 'html' | 'video' | 'image';
  language?: string;
  title: string;
}

export interface SettingsState {
  customPrompt: string;
  agentName: string;
  agentId: string;
  temperature: number;
  maxTokens: number;
  provider: string;
  model: string;
  activeTool: NeuralTool;
  workspaceMode: WorkspaceMode;
  portalUrl: string;
  canvas: CanvasState;
}

export interface NavItem {
  label: string;
  icon: string;
  tool: NeuralTool;
  description: string;
}
