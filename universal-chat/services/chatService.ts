/**
 * Chat Service - Secure Backend API Integration
 * 
 * This service replaces direct SDK calls with secure backend API calls.
 * All API keys are kept server-side, never exposed to browser.
 * 
 * Supports: Google Gemini, OpenAI
 * Now with multimodal vision support and real-time streaming! 🔥
 */

import { SettingsState, ComposerMode, ResearchStage, SearchSource, GeneratedMedia, NeuralTool, VideoJobState, AgentToolEvent } from '../types';
import { normalizeAgentId } from '../../src/agents/catalog';
import {
  buildMemoryContextSummary,
  loadUnifiedMemory,
  type UnifiedMemoryItem,
} from './unifiedMemoryStore';

export function toolToComposerMode(tool?: NeuralTool): ComposerMode {
  switch (tool) {
    case 'web_search':
      return 'web-search';
    case 'deep_research':
      return 'deep-search';
    case 'thinking':
      return 'thinking';
    case 'image_gen':
      return 'create-image';
    case 'video_generate':
      return 'create-video';
    default:
      return 'chat';
  }
}

// API Base URL - uses Next.js API routes
const API_BASE = '/api';

// Message format for conversation history
export interface ChatMessage {
  role: 'user' | 'assistant' | 'system';
  content: string;
}

// Image data for vision requests
export interface ImageData {
  base64: string;        // Base64 encoded image data (without prefix)
  mimeType: string;      // e.g., "image/png", "image/jpeg"
  fileName?: string;     // Original filename
}

// Document data for PDF/text extraction
export interface DocumentData {
  content: string;       // Extracted text content
  fileName: string;
  fileType: string;      // pdf, doc, txt, etc.
  pageCount?: number;
}

// Response from backend
export interface ChatResponse {
  text: string;
  provider: string;
  durationMs: number;
  remaining?: number;  // Rate limit remaining
  error?: string;
}

// Streaming callbacks
export interface StreamCallbacks {
  onToken: (token: string) => void;
  onComplete: (fullText: string, provider: string, meta?: { dataMode?: 'live' | 'preview' | 'missing_env' | 'unavailable'; mode?: ComposerMode }) => void;
  onError: (error: Error) => void;
  onFileOperation?: (op: FileOperation) => void;
  onAgentUI?: (event: AgentUIEvent) => void;
  onThinkingStep?: (step: string) => void;
  onReasoning?: (delta: string) => void;
  onThinkingMeta?: (meta: { hasReasoning: boolean; note?: string }) => void;
  onResearchStage?: (stage: ResearchStage) => void;
  onSources?: (sources: SearchSource[]) => void;
  onNewsSignals?: (articles: unknown[]) => void;
  onMediaProgress?: (progress: number, label: string) => void;
  onMedia?: (media: GeneratedMedia) => void;
  onVideoJob?: (job: VideoJobState) => void;
  onToolEvent?: (event: AgentToolEvent) => void;
  onMemorySave?: (item: UnifiedMemoryItem) => void;
  onMemoryClear?: (category?: string) => void;
  onMeta?: (meta: { dataMode?: 'live' | 'preview' | 'missing_env' | 'unavailable'; provider?: string; mode?: ComposerMode }) => void;
}

// File operation event from server
export interface FileOperation {
  type: 'file_operation';
  action: string;
  path?: string;
  content?: string;
  oldPath?: string;
  newPath?: string;
  sourcePath?: string;
  destinationPath?: string;
  description?: string;
}

// Agent UI event pushed from backend in real-time
export interface AgentUIEvent {
  type: 'agent_ui';
  uiAction: string;
  text?: string;
  title?: string;
  action?: string;
  impact?: string;
  level?: 'info' | 'warning' | 'error';
  question?: string;
  options?: string[];
  percent?: number;
  label?: string;
  mode?: string;
  workflow_id?: string;
  workflow?: unknown;
  step_index?: number;
  step?: unknown;
  workflowStatus?: string;
  data?: unknown;
}

// No artificial delay — stream at network speed for fast responses

// Regex to detect tool-calling status lines sent by backend (e.g. "🔍 *Using web_search...*")
// These are internal tool execution indicators that should not be shown to the user
const TOOL_STATUS_RE = /^\s*(?:🔍|🌐|⚡|🧮|🕐|🌤️|🎬|🔧)\s*\*Using \w+\.\.\.\*\s*$/;

/**
 * Filter out tool-calling status tokens from streaming output.
 * The backend sends the entire status as one SSE chunk like "\n\n🔍 *Using web_search...*\n\n"
 * so we can simply check each token content against the pattern.
 */
function isToolStatusToken(token: string): boolean {
  // Strip surrounding whitespace/newlines and check against the tool status pattern
  const trimmed = token.trim();
  if (!trimmed) return false;
  return TOOL_STATUS_RE.test(trimmed);
}

/**
 * Send a message with streaming response (real-time token-by-token)
 */
export const sendMessageStream = async (
  prompt: string,
  settings: SettingsState,
  conversationHistory: ChatMessage[] = [],
  callbacks: StreamCallbacks,
  signal?: AbortSignal,
  projectFiles?: Record<string, string>,
  sessionId?: string,
  userId?: string,
): Promise<void> => {
  let fullText = '';
  let provider = settings.provider;
  let dataMode: 'live' | 'preview' | 'missing_env' | 'unavailable' | undefined;
  const mode = toolToComposerMode(settings.activeTool);
  const unifiedMemory = loadUnifiedMemory();
  const memoryContext = buildMemoryContextSummary(unifiedMemory);
  const normalizedAgentId = normalizeAgentId(settings.agentId);
  const userCustomPrompt =
    normalizedAgentId === 'default' && settings.customPrompt.trim()
      ? settings.customPrompt.trim()
      : undefined;
  try {
    const response = await fetch(`${API_BASE}/studio/chat`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'text/event-stream',
      },
      body: JSON.stringify({
        message: prompt,
        mode,
        stream: true,
        conversationHistory,
        provider: settings.provider,
        model: settings.model,
        systemPrompt: userCustomPrompt,
        temperature: settings.temperature,
        maxTokens: settings.maxTokens,
        activeTool: settings.activeTool || 'none',
        agentId: normalizedAgentId,
        agentName: settings.agentName || undefined,
        projectFiles: projectFiles || undefined,
        sessionId: sessionId || undefined,
        userId: userId || undefined,
        memoryContext: memoryContext || undefined,
        unifiedMemory: unifiedMemory.enabled ? unifiedMemory : undefined,
      }),
      signal,
    });

    if (!response.ok) {
      const error = await response.json() as { error?: string };
      throw new Error(error.error || `Stream error: ${response.status}`);
    }

    const reader = response.body?.getReader();
    if (!reader) throw new Error('No response body');

    const decoder = new TextDecoder();
    provider = response.headers.get('X-Provider') || settings.provider;
    const headerDataMode = response.headers.get('X-Data-Mode');
    if (headerDataMode === 'live' || headerDataMode === 'preview' || headerDataMode === 'missing_env' || headerDataMode === 'unavailable') {
      dataMode = headerDataMode;
      callbacks.onMeta?.({ dataMode, provider, mode });
    }

    let pending = '';
    while (true) {
      const { done, value } = await reader.read();
      pending += decoder.decode(value || new Uint8Array(), { stream: !done });
      const events = pending.split(/\r?\n\r?\n/);
      pending = done ? '' : events.pop() || '';
      for (const event of events) {
        const data = event.split(/\r?\n/)
          .filter(line => line.startsWith('data:'))
          .map(line => line.slice(5).trimStart())
          .join('\n');
        if (!data) continue;
        if (data === '[DONE]') {
          callbacks.onComplete(fullText, provider, { dataMode, mode });
          return;
        }

        try {
          const parsed = JSON.parse(data);
          if (parsed.type === 'file_operation' && callbacks.onFileOperation) {
            callbacks.onFileOperation(parsed as FileOperation);
            continue;
          }
          if (parsed.type === 'agent_ui' && callbacks.onAgentUI) {
            callbacks.onAgentUI(parsed as AgentUIEvent);
            continue;
          }
          if (parsed.type === 'meta') {
            if (parsed.dataMode === 'live' || parsed.dataMode === 'preview' || parsed.dataMode === 'missing_env' || parsed.dataMode === 'unavailable') {
              dataMode = parsed.dataMode;
            }
            if (typeof parsed.provider === 'string') provider = parsed.provider;
            callbacks.onMeta?.({ dataMode, provider, mode });
            continue;
          }
          if (parsed.type === 'thinking_step' && typeof parsed.step === 'string') {
            callbacks.onThinkingStep?.(parsed.step);
            continue;
          }
          if (parsed.type === 'reasoning' && typeof parsed.delta === 'string') {
            callbacks.onReasoning?.(parsed.delta);
            continue;
          }
          if (parsed.type === 'thinking_meta') {
            callbacks.onThinkingMeta?.({
              hasReasoning: Boolean(parsed.hasReasoning),
              note: typeof parsed.note === 'string' ? parsed.note : undefined,
            });
            continue;
          }
          if (parsed.type === 'research_stage' && typeof parsed.stage === 'string') {
            callbacks.onResearchStage?.(parsed.stage as ResearchStage);
            continue;
          }
          if (parsed.type === 'sources' && Array.isArray(parsed.sources)) {
            callbacks.onSources?.(parsed.sources as SearchSource[]);
            continue;
          }
          if (parsed.type === 'news_signals' && Array.isArray(parsed.articles)) {
            callbacks.onNewsSignals?.(parsed.articles);
            continue;
          }
          if (parsed.type === 'media_progress') {
            callbacks.onMediaProgress?.(Number(parsed.progress) || 0, String(parsed.label || 'Rendering...'));
            continue;
          }
          if (parsed.type === 'media' && parsed.media) {
            callbacks.onMedia?.(parsed.media as GeneratedMedia);
            continue;
          }
          if (parsed.type === 'video_job' && typeof parsed.jobId === 'string' && typeof parsed.provider === 'string') {
            callbacks.onVideoJob?.({
              jobId: parsed.jobId,
              provider: parsed.provider,
              status: parsed.status === 'PROCESSING' || parsed.status === 'COMPLETED' || parsed.status === 'FAILED'
                ? parsed.status
                : 'QUEUED',
              prompt: typeof parsed.prompt === 'string' ? parsed.prompt : undefined,
            });
            continue;
          }
          if (parsed.type === 'memory_save' && parsed.item && typeof parsed.item === 'object') {
            callbacks.onMemorySave?.(parsed.item as UnifiedMemoryItem);
            continue;
          }
          if (parsed.type === 'memory_clear') {
            callbacks.onMemoryClear?.(typeof parsed.category === 'string' ? parsed.category : undefined);
            continue;
          }
          if (parsed.type === 'tool_event' && typeof parsed.name === 'string') {
            const rawStatus = String(parsed.status || 'UNAVAILABLE').toUpperCase();
            const status: AgentToolEvent['status'] =
              rawStatus === 'LIVE' || rawStatus === 'MISSING_ENV' || rawStatus === 'INVALID_INPUT'
                ? rawStatus
                : 'UNAVAILABLE';
            callbacks.onToolEvent?.({
              name: parsed.name,
              status,
              summary: typeof parsed.summary === 'string' ? parsed.summary : status,
              missingEnv: Array.isArray(parsed.missingEnv) ? parsed.missingEnv.map(String) : undefined,
            });
            continue;
          }
          const content = parsed.delta || parsed.token || parsed.content;
          if (typeof content === 'string') {
            if (isToolStatusToken(content)) continue;
            fullText += content;
            callbacks.onToken(content);
          }
        } catch {
          continue;
        }
      }

      if (done) break;
    }

    callbacks.onComplete(fullText, provider, { dataMode, mode });
  } catch (error: any) {
    if (error.name === 'AbortError') {
      callbacks.onComplete(fullText || '⏹️ Generation stopped.', 'system');
      return;
    }
    // For mid-stream network failures (e.g. QUIC protocol error), preserve partial text
    if (fullText) {
      callbacks.onComplete(
        fullText + '\n\n⚠️ *Connection interrupted — response may be incomplete. Please try again.*',
        provider,
      );
      return;
    }
    callbacks.onError(error);
  }
};

/**
 * Send a message to the AI backend
 * 
 * @param prompt - User's message
 * @param settings - Current settings (provider, model, temperature, etc.)
 * @param conversationHistory - Previous messages for context
 * @param imageData - Optional image for vision analysis
 * @param signal - Optional AbortController signal for cancellation
 * @returns AI response with metadata
 */
export const sendMessage = async (
  prompt: string,
  settings: SettingsState,
  conversationHistory: ChatMessage[] = [],
  imageData?: ImageData | ImageData[],
  signal?: AbortSignal,
  sessionId?: string,
  userId?: string,
): Promise<ChatResponse> => {
  try {
    const imagesList = Array.isArray(imageData)
      ? imageData
      : imageData
        ? [imageData]
        : undefined;
    const normalizedAgentId = normalizeAgentId(settings.agentId);
    const userCustomPrompt =
      normalizedAgentId === 'default' && settings.customPrompt.trim()
        ? settings.customPrompt.trim()
        : undefined;
    const response = await fetch(`${API_BASE}/studio/chat`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        message: prompt,
        mode: toolToComposerMode(settings.activeTool),
        conversationHistory,
        provider: settings.provider,           // gemini or openai
        model: settings.model,                 // User's selected model
        systemPrompt: userCustomPrompt,        // User optional custom instructions (default mode only)
        imageData: imagesList?.[0],            // Legacy single-image field
        images: imagesList,                    // Multi-image vision support
        temperature: settings.temperature,     // User's temperature setting
        maxTokens: settings.maxTokens,         // User's max tokens setting
        activeTool: settings.activeTool || 'none', // Mode: none, web_search, deep_research, thinking, image_gen, video_generate
        agentId: normalizedAgentId,            // Agent ID for strict personality lookup
        agentName: settings.agentName || undefined,
        sessionId: sessionId || undefined,
        userId: userId || undefined,
      }),
      signal,  // Pass abort signal for cancellation
    });

    // Handle rate limit
    if (response.status === 429) {
      const error = await response.json() as { title?: string; message?: string };
      return {
        text: `⏱️ **High Demand**\n\n${error.title || 'This AI agent is super busy right now!'}\n\n${error.message || 'Please wait a moment and try again.'}\n\n💡 **Tip:** Try switching to another agent from the settings!`,
        provider: 'system',
        durationMs: 0,
        remaining: 0,
        error: 'rate_limit',
      };
    }

    // Handle other errors with friendly messages
    if (!response.ok) {
      const error = await response.json() as {
        title?: string;
        message?: string;
        error?: string;
        suggestion?: string;
        switchedTo?: { name: string; icon?: string; provider?: string };
      };
      const friendlyTitle = error.title || '🤔 Something Went Wrong';
      const friendlyMessage = error.message || error.error || `Server error: ${response.status}`;
      const suggestion = error.suggestion || '💡 Try selecting a different AI agent or simplify your request.';

      // Check if auto-switch happened
      if (error.switchedTo) {
        return {
          text: `${friendlyTitle}\n\n${friendlyMessage}\n\n✅ Switched to **${error.switchedTo.name}** ${error.switchedTo.icon || '🤖'}`,
          provider: error.switchedTo.provider || 'system',
          durationMs: 0,
          error: 'auto_switched',
        };
      }

      throw new Error(`${friendlyTitle}\n\n${friendlyMessage}\n\n${suggestion}`);
    }

    // Success
    const data = await response.json() as {
      response?: string;
      provider?: string;
      durationMs?: number;
      remaining?: number;
    };

    return {
      text: data.response || 'No response received.',
      provider: data.provider || settings.provider,
      durationMs: data.durationMs || 0,
      remaining: data.remaining,
    };

  } catch (error: any) {
    // Handle abort (user cancelled)
    if (error.name === 'AbortError') {
      return {
        text: '⏹️ Generation stopped by user.',
        provider: 'system',
        durationMs: 0,
        error: 'aborted',
      };
    }

    console.error('Chat Service Error:', error);

    // Parse friendly error if it's formatted
    const errorMessage = error.message || 'Unable to reach server';
    const hasFormatting = errorMessage.includes('\n\n');

    return {
      text: hasFormatting
        ? `❌ ${errorMessage}`
        : `❌ **Connection Issue**\n\n${errorMessage}\n\n💡 **Tips:**\n• Check your internet connection\n• Try a different AI agent\n• Refresh the page and try again`,
      provider: 'error',
      durationMs: 0,
      error: error.message,
    };
  }
};

/**
 * Convert internal message format to API format
 * 
 * @param messages - Messages from the chat session
 * @returns Formatted conversation history for API
 */
export const formatConversationHistory = (
  messages: { sender: string; text: string }[]
): ChatMessage[] => {
  return messages
    .filter(msg => msg.sender !== 'SYSTEM')  // Skip system messages
    .map(msg => {
      // Remove base64 image data from message content to prevent token explosion
      let content = msg.text;

      // Remove inline base64 images (data:image/...;base64,...)
      content = content.replace(/!\[.*?\]\(data:image\/[^;]+;base64,[^)]+\)/g, '[Image uploaded]');

      // Remove any remaining base64 data blocks
      content = content.replace(/data:image\/[^;]+;base64,[A-Za-z0-9+/=]{100,}/g, '[Image data removed]');

      return {
        role: msg.sender === 'YOU' ? 'user' as const : 'assistant' as const,
        content,
      };
    });
};

/**
 * Check if a provider is available
 * (Backend handles this, but we can show status in UI)
 */
export const getAvailableProviders = (): string[] => {
  return ['gemini', 'openai'];
};

/**
 * Extract text from documents using server-side API
 * Supports PDF, DOCX, DOC, and plain text files
 */
export const extractDocumentText = async (file: File): Promise<DocumentData> => {
  const fileType = file.name.split('.').pop()?.toLowerCase() || '';

  // For plain text files, extract directly on client
  const textTypes = ['txt', 'md', 'csv', 'json', 'xml', 'yaml', 'yml', 'html', 'js', 'ts', 'jsx', 'tsx', 'py', 'css', 'scss', 'sql', 'sh', 'bash', 'zsh'];
  if (textTypes.includes(fileType)) {
    const text = await file.text();
    return {
      content: text,
      fileName: file.name,
      fileType,
    };
  }

  // For PDF and DOCX, use server-side extraction
  if (['pdf', 'doc', 'docx'].includes(fileType)) {
    const formData = new FormData();
    formData.append('file', file);

    const response = await fetch('/api/extract-document', {
      method: 'POST',
      body: formData,
    });

    if (!response.ok) {
      const error = await response.json() as { error?: string };
      throw new Error(error.error || 'Failed to extract document text');
    }

    const data = await response.json() as {
      content: string;
      fileName: string;
      fileType: string;
      pageCount?: number;
    };
    return {
      content: data.content,
      fileName: data.fileName,
      fileType: data.fileType,
      pageCount: data.pageCount,
    };
  }

  // For unsupported types
  return {
    content: `[Document: ${file.name}]\nFile type "${fileType}" is not supported for text extraction.`,
    fileName: file.name,
    fileType,
  };
};

export interface VideoStatusResponse {
  ok: boolean;
  status: 'QUEUED' | 'PROCESSING' | 'COMPLETED' | 'FAILED' | 'MISSING_ENV' | 'UNAVAILABLE';
  videoUrl?: string;
  error?: string;
  missingEnv?: string[];
}

/**
 * Poll an asynchronous video generation job via the Cloudflare-native status endpoint.
 */
export const pollVideoStatus = async (
  provider: string,
  jobId: string,
  signal?: AbortSignal,
): Promise<VideoStatusResponse> => {
  const url = `${API_BASE}/media/video-status?provider=${encodeURIComponent(provider)}&jobId=${encodeURIComponent(jobId)}`;
  const response = await fetch(url, {
    method: 'GET',
    headers: { Accept: 'application/json' },
    signal,
  });

  const payload = await response.json().catch(() => ({})) as {
    status?: string;
    videoUrl?: string;
    error?: string;
    message?: string;
    missingEnv?: string[];
  };

  if (!response.ok) {
    const isMissingEnv = payload.status === 'MISSING_ENV';
    return {
      ok: false,
      status: isMissingEnv ? 'MISSING_ENV' : 'UNAVAILABLE',
      error: payload.error || payload.message || `Video status check failed (HTTP ${response.status}).`,
      missingEnv: payload.missingEnv,
    };
  }

  const normalized = String(payload.status || 'PROCESSING').toUpperCase();
  const status: VideoStatusResponse['status'] =
    normalized === 'QUEUED' || normalized === 'COMPLETED' || normalized === 'FAILED'
      ? normalized
      : 'PROCESSING';

  return {
    ok: true,
    status,
    videoUrl: typeof payload.videoUrl === 'string' ? payload.videoUrl : undefined,
    error: typeof payload.error === 'string' ? payload.error : undefined,
  };
};

// Alias for backwards compatibility
export const extractPDFText = extractDocumentText;

export default {
  sendMessage,
  sendMessageStream,
  pollVideoStatus,
  formatConversationHistory,
  getAvailableProviders,
  extractPDFText,
  extractDocumentText,
};
