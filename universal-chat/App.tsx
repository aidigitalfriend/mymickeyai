
import React, { useState, useEffect, useCallback, useRef } from 'react';
import Header from './components/Header';
import Sidebar from './components/Sidebar';
import SettingsPanel from './components/SettingsPanel';
import HelpPanel from './components/HelpPanel';
import LegalInfoHub from './components/LegalInfoHub';
import ChatBox from './components/ChatBox';
import NavigationDrawer from './components/NavigationDrawer';
import ToastContainer, { toast } from './components/Toast';
// Canvas Studio is available in this app at /canvas.
import FilePanel from './components/FilePanel';
import MapPanel, { MapLocation, MapRoute, MapTab } from './MapPanel';
import Overlay from './components/Overlay';
import Footer from './components/Footer';
// Fix: Import WorkspaceMode which was missing and causing a reference error on line 312
import { ChatSession, Message, SettingsState, NavItem, CanvasState, WorkspaceMode, VideoJobState, FileAttachment } from './types';
import { DEFAULT_SETTINGS, NEURAL_PRESETS, PROVIDER_CONFIG } from './constants';
import { getAgentCatalog, normalizeAgentId } from '../src/agents/catalog';
import { sendMessage, sendMessageStream, pollVideoStatus, formatConversationHistory, ImageData, extractDocumentText, FileOperation, AgentUIEvent } from './services/chatService';
import { sessionService } from './services/sessionService';
import { sessionApiService } from './services/sessionApiService';
import {
  clearMemoryItemsByCategory,
  extractAndSaveMemoriesFromMessage,
  upsertMemoryItem,
} from './services/unifiedMemoryStore';
import { checkClientSubscriptionAccess } from '../contexts/SubscriptionContext';
import analytics from '../lib/analytics';

function generateConversationId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `conv-${crypto.randomUUID()}`;
  }
  return `conv-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

const SETTINGS_STORAGE_PREFIX = 'mickey_neural_settings_v1:';
const LEGACY_DEFAULT_PROMPT_STUBS = new Set([
  'You are a helpful assistant.',
  'You are a helpful, sharp, and reliable AI assistant.',
  'You are Mickey, a helpful, thoughtful AI assistant. Be clear, accurate, and kind.',
]);

function sanitizeClientCustomPrompt(agentId: string, rawPrompt?: string): string {
  const normalized = normalizeAgentId(agentId);
  // Built-in persona prompts are server-only and locked; never store or display them in client state.
  if (normalized !== 'default') return '';
  const trimmed = typeof rawPrompt === 'string' ? rawPrompt.trim() : '';
  if (!trimmed || LEGACY_DEFAULT_PROMPT_STUBS.has(trimmed)) return '';
  return rawPrompt!.slice(0, 32000);
}

function loadPersistedSettings(agentId: string): Partial<SettingsState> | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(`${SETTINGS_STORAGE_PREFIX}${agentId}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return null;
    const next: Partial<SettingsState> = {};
    if (parsed.provider === 'openai' || parsed.provider === 'gemini') {
      const providerDef = PROVIDER_CONFIG.find((p) => p.id === parsed.provider);
      next.provider = parsed.provider;
      if (providerDef && typeof parsed.model === 'string' && providerDef.models.some((m) => m.id === parsed.model)) {
        next.model = parsed.model;
      } else if (providerDef) {
        next.model = providerDef.defaultModel;
      }
    }
    if (typeof parsed.temperature === 'number' && Number.isFinite(parsed.temperature)) {
      next.temperature = Math.min(2, Math.max(0, parsed.temperature));
    }
    const resolvedAgentId =
      typeof parsed.agentId === 'string' && parsed.agentId.trim()
        ? normalizeAgentId(parsed.agentId.trim().slice(0, 80))
        : normalizeAgentId(agentId);
    if (typeof parsed.agentId === 'string' && parsed.agentId.trim()) {
      next.agentId = resolvedAgentId;
    }
    if (typeof parsed.customPrompt === 'string') {
      next.customPrompt = sanitizeClientCustomPrompt(resolvedAgentId, parsed.customPrompt);
    }
    if (typeof parsed.agentName === 'string' && parsed.agentName.trim()) {
      next.agentName = parsed.agentName.slice(0, 80);
    }
    return next;
  } catch {
    return null;
  }
}

function savePersistedSettings(agentId: string, settings: SettingsState): void {
  if (typeof window === 'undefined') return;
  try {
    const normalizedAgentId = normalizeAgentId(settings.agentId);
    const payload = {
      provider: settings.provider === 'gemini' ? 'gemini' : 'openai',
      model: settings.model,
      temperature: Math.min(2, Math.max(0, Number.isFinite(settings.temperature) ? settings.temperature : 0.7)),
      customPrompt: sanitizeClientCustomPrompt(normalizedAgentId, settings.customPrompt),
      agentName: settings.agentName,
      agentId: normalizedAgentId,
    };
    window.localStorage.setItem(`${SETTINGS_STORAGE_PREFIX}${agentId}`, JSON.stringify(payload));
  } catch {
    // Ignore storage quota or privacy-mode errors
  }
}

function clearPersistedSettings(agentId: string): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(`${SETTINGS_STORAGE_PREFIX}${agentId}`);
  } catch {
    // Ignore storage errors
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function parseMapLocation(value: unknown): MapLocation | null {
  if (!isRecord(value) || typeof value.lat !== 'number' || typeof value.lng !== 'number') return null;
  if (!Number.isFinite(value.lat) || !Number.isFinite(value.lng) ||
      value.lat < -90 || value.lat > 90 || value.lng < -180 || value.lng > 180) return null;

  const optionalString = (key: string) => typeof value[key] === 'string' ? value[key] as string : undefined;
  return {
    lat: value.lat,
    lng: value.lng,
    name: optionalString('name'),
    address: optionalString('address'),
    placeId: optionalString('placeId'),
    type: optionalString('type'),
    category: optionalString('category'),
  };
}

function parseMapRoute(value: unknown): MapRoute | undefined {
  if (!isRecord(value) || typeof value.distance !== 'string' || typeof value.duration !== 'string') return undefined;
  const origin = parseMapLocation(value.origin);
  const destination = parseMapLocation(value.destination);
  if (!origin || !destination) return undefined;

  const modes = ['driving', 'walking', 'cycling', 'transit'] as const;
  const mode = typeof value.mode === 'string' && modes.includes(value.mode as typeof modes[number])
    ? value.mode as typeof modes[number]
    : undefined;
  return { origin, destination, distance: value.distance, duration: value.duration, mode };
}

function parseMapTab(value: unknown): MapTab | null {
  if (!isRecord(value)) return null;
  const locations = Array.isArray(value.locations)
    ? value.locations.map(parseMapLocation).filter((location): location is MapLocation => location !== null)
    : [];
  const route = parseMapRoute(value.route);
  if (!locations.length && !route) return null;

  const types = ['location', 'route', 'search', 'places'] as const;
  const requestedType = typeof value.type === 'string' && types.includes(value.type as typeof types[number])
    ? value.type as typeof types[number]
    : route ? 'route' : 'location';
  return {
    id: `map-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    type: requestedType,
    title: typeof value.title === 'string' ? value.title.slice(0, 100) : 'Map',
    locations,
    route,
    rawData: typeof value.rawData === 'string' ? value.rawData : undefined,
    toolName: typeof value.toolName === 'string' ? value.toolName.slice(0, 80) : 'agent',
    timestamp: new Date(),
  };
}

interface AppProps {
  initialAgentId?: string;
  initialAgentName?: string;
  initialSystemPrompt?: string;
  initialProvider?: string;
  initialModel?: string;
  agentIcon?: string;
  agentSpecialty?: string;
  agentColor?: string;
  agentCategory?: string;
  agentFallbacks?: string[];
}

// Sanitize error messages for user display — hide technical details
const sanitizeErrorMessage = (error: any): string => {
  const message = error?.message || error?.toString() || '';
  
  // Hide OpenAI/provider-specific schema errors
  if (message.includes('Invalid schema') || message.includes('function.parameters')) {
    return 'Something went wrong with the AI request. Please try again.';
  }
  
  // Hide provider names and API details
  if (message.includes('openai') || message.includes('gemini')) {
    return 'AI service temporarily unavailable. Please try again.';
  }
  
  // Hide rate limit details
  if (message.includes('rate limit') || message.includes('429')) {
    return 'Too many requests. Please wait a moment and try again.';
  }
  
  // Hide authentication errors
  if (message.includes('401') || message.includes('unauthorized') || message.includes('api key')) {
    return 'Service authentication issue. Please try again later.';
  }
  
  // Hide server errors
  if (message.includes('500') || message.includes('503') || message.includes('internal server')) {
    return 'Our servers are busy. Please try again in a moment.';
  }
  
  // Hide timeout errors
  if (message.includes('timeout') || message.includes('ETIMEDOUT')) {
    return 'Request timed out. Please try again.';
  }
  
  // Default fallback for any other technical errors
  if (message.includes('error') && message.length > 100) {
    return 'Something went wrong. Please try again.';
  }
  
  return message || 'Failed to get response. Please try again.';
};

const App: React.FC<AppProps> = ({
  initialAgentId = '',
  initialAgentName = 'AI Assistant',
  initialSystemPrompt,
  initialProvider,
  initialModel,
  agentIcon = '🤖',
  agentSpecialty = '',
  agentColor = 'from-emerald-400 to-cyan-500',
  agentCategory = '',
  agentFallbacks = []
}) => {
  // UI State
  const [isOverlayActive, setIsOverlayActive] = useState(true);
  const [isLeftPanelOpen, setIsLeftPanelOpen] = useState(false);
  const [isRightPanelOpen, setIsRightPanelOpen] = useState(false);
  const [isHelpPanelOpen, setIsHelpPanelOpen] = useState(false);
  const [isInfoHubOpen, setIsInfoHubOpen] = useState(false);
  const [isNavDrawerOpen, setIsNavDrawerOpen] = useState(false);

  const [isFilePanelOpen, setIsFilePanelOpen] = useState(false);
  const [isMapPanelOpen, setIsMapPanelOpen] = useState(false);
  const [mapTabs, setMapTabs] = useState<MapTab[]>([]);
  const [activeMapTabId, setActiveMapTabId] = useState<string | null>(null);
  const [isThinking, setIsThinking] = useState(false);
  const [isRecordingSTT, setIsRecordingSTT] = useState(false);
  const [voiceText, setVoiceText] = useState(''); // Voice transcript to pass to ChatBox

  // Single-active-panel coordination across App drawers & ChatBox inline panels
  const closeAllOuterPanels = useCallback(() => {
    setIsLeftPanelOpen(false);
    setIsRightPanelOpen(false);
    setIsHelpPanelOpen(false);
    setIsInfoHubOpen(false);
    setIsMapPanelOpen(false);
    setIsFilePanelOpen(false);
    setIsNavDrawerOpen(false);
  }, []);

  const notifyChatBoxClosePanels = useCallback((panel: string) => {
    if (typeof window !== 'undefined') {
      window.dispatchEvent(
        new CustomEvent('universal-chat:panel-opened', { detail: { source: 'app', panel } })
      );
    }
  }, []);

  const openOnlyOuterPanel = useCallback(
    (panel: 'left' | 'right' | 'help' | 'info' | 'map' | 'files' | 'nav') => {
      setIsLeftPanelOpen(panel === 'left');
      setIsRightPanelOpen(panel === 'right');
      setIsHelpPanelOpen(panel === 'help');
      setIsInfoHubOpen(panel === 'info');
      setIsMapPanelOpen(panel === 'map');
      setIsFilePanelOpen(panel === 'files');
      setIsNavDrawerOpen(panel === 'nav');
      notifyChatBoxClosePanels(panel);
    },
    [notifyChatBoxClosePanels]
  );

  const toggleOuterPanel = useCallback(
    (panel: 'left' | 'right' | 'help' | 'info' | 'map' | 'files' | 'nav') => {
      const isCurrentlyOpen =
        (panel === 'left' && isLeftPanelOpen) ||
        (panel === 'right' && isRightPanelOpen) ||
        (panel === 'help' && isHelpPanelOpen) ||
        (panel === 'info' && isInfoHubOpen) ||
        (panel === 'map' && isMapPanelOpen) ||
        (panel === 'files' && isFilePanelOpen) ||
        (panel === 'nav' && isNavDrawerOpen);

      if (isCurrentlyOpen) {
        closeAllOuterPanels();
      } else {
        openOnlyOuterPanel(panel);
      }
    },
    [
      isLeftPanelOpen,
      isRightPanelOpen,
      isHelpPanelOpen,
      isInfoHubOpen,
      isMapPanelOpen,
      isFilePanelOpen,
      isNavDrawerOpen,
      closeAllOuterPanels,
      openOnlyOuterPanel,
    ]
  );

  // Close all outer panels when any inline/modal panel opens inside ChatBox
  useEffect(() => {
    const handlePanelOpened = (e: Event) => {
      const detail = (e as CustomEvent<{ source?: string; panel?: string }>).detail;
      if (detail?.source === 'chatbox') {
        closeAllOuterPanels();
      }
    };
    window.addEventListener('universal-chat:panel-opened', handlePanelOpened);
    return () => window.removeEventListener('universal-chat:panel-opened', handlePanelOpened);
  }, [closeAllOuterPanels]);

  // Virtual filesystem state — files created/modified by AI agent
  const [projectFiles, setProjectFiles] = useState<Record<string, string>>({});

  const isLoggedIn = false;
  const authChecked = true;

  // Browser speech recognition and streaming cancellation state.
  const recognitionRef = useRef<any>(null);
  const abortControllerRef = useRef<AbortController | null>(null);

  // Create initial settings with agent-specific values
  // Backend owns provider/model selection via AGENT_PROVIDERS in agent-strict-prompts.js
  // Frontend just sends agentId — backend resolves the rest
  const isStudio = initialAgentId === 'ai-studio';
  const normalizedInitialAgentId = normalizeAgentId(initialAgentId);
  const initialCatalogAgent = getAgentCatalog(normalizedInitialAgentId);
  const resolvedProvider = initialProvider === 'gemini' ? 'gemini' : 'openai';
  const resolvedModel = initialModel || (resolvedProvider === 'gemini' ? 'gemini-2.5-flash' : 'gpt-4o-mini');
  const initialSettings: SettingsState = {
    ...DEFAULT_SETTINGS,
    agentId: normalizedInitialAgentId,
    agentName: initialCatalogAgent?.label || initialAgentName || DEFAULT_SETTINGS.agentName,
    customPrompt: sanitizeClientCustomPrompt(normalizedInitialAgentId, initialSystemPrompt),
    ...(typeof (initialCatalogAgent?.temperature ?? initialCatalogAgent?.temp) === 'number'
      ? { temperature: initialCatalogAgent?.temperature ?? initialCatalogAgent?.temp ?? DEFAULT_SETTINGS.temperature }
      : {}),
    provider: resolvedProvider,
    model: resolvedModel
  };

  // Default session for SSR and first load
  // Use static timestamp to avoid hydration mismatch
  const defaultSessions: ChatSession[] = [
    {
      id: '1',
      name: "New Chat",
      active: true,
      messages: [
        {
          id: 'init-1',
          sender: 'AGENT',
          text: 'Hello! I\'m ready to help you. Feel free to ask me anything, upload images, or request me to generate images for you.',
          timestamp: '--:--:-- --'  // Static for SSR, will be updated on client
        }
      ],
      settings: initialSettings
    }
  ];

  // App Data State - SSR safe
  const [sessions, setSessions] = useState<ChatSession[]>(defaultSessions);

  // Check if this is studio/demo mode (should not persist)
  const isStudioMode = isStudio;

  // Anonymous sessions are identified by the API's HttpOnly cookie.
  const getUserId = useCallback((): string | null => {
    return null;
  }, []);

  // Get user-specific storage key (used for in-memory cache keying)
  const getStorageKey = () => {
    if (typeof window === 'undefined') return 'neural_sessions_guest';
    const userId = getUserId();
    if (userId) return `neural_sessions_${userId}_${initialAgentId}`;
    return `neural_sessions_guest_${initialAgentId}`;
  };

  // ── DB-FIRST SESSION LOADING (Cloudflare D1 for both logged-in users & visitors) ──
  const dbLoadDoneRef = useRef(false);
  const clientTimestampRef = useRef<string | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined' || isStudioMode || dbLoadDoneRef.current || !authChecked) return;
    dbLoadDoneRef.current = true;
    analytics.init();

    // Generate timestamp once to avoid hydration mismatch
    if (!clientTimestampRef.current) {
      clientTimestampRef.current = new Date().toLocaleTimeString();
    }
    const currentTimestamp = clientTimestampRef.current;
    const persistedSettings = loadPersistedSettings(initialAgentId);

    (async () => {
      try {
        const data = await sessionApiService.loadSessions(initialAgentId);
        if (data.success && data.sessions && data.sessions.length > 0) {
          const welcomeMessage: Message = {
            id: 'init-welcome',
            sender: 'AGENT',
            text: 'Hello! I\'m ready to help you. Feel free to ask me anything, upload images, or request me to generate images for you.',
            timestamp: currentTimestamp,
          };
          const dbSessions: ChatSession[] = (data.sessions as any[]).map((s: any) => ({
            id: String(s.id),
            name: String(s.name || 'New Chat'),
            active: Boolean(s.active),
            messages: Array.isArray(s.messages) && s.messages.length > 0 ? s.messages : [welcomeMessage],
            settings: { ...initialSettings, ...(persistedSettings || {}), ...(s.settings || {}) },
          }));

          if (!dbSessions.some((s) => s.active) && dbSessions.length > 0) {
            dbSessions[0].active = true;
          }
          setSessions(dbSessions);
          return;
        }
      } catch (e) {
        console.error('[App] D1 conversation load failed:', e);
      }

      // No saved conversations yet → hydrate settings & fresh timestamp
      setSessions((prev) =>
        prev.map((s) => ({
          ...s,
          settings: persistedSettings ? { ...s.settings, ...persistedSettings } : s.settings,
          messages: s.messages.map((m) => ({
            ...m,
            timestamp: m.timestamp === '--:--:-- --' ? currentTimestamp : m.timestamp,
          })),
        })),
      );
    })();
  }, [initialAgentId, authChecked, isStudioMode]);

  // ── SYNC ACTIVE SESSION TO D1 ─────────────────────────────────────────────
  const lastActiveRef = useRef<string | null>(null);
  useEffect(() => {
    if (typeof window === 'undefined' || isStudioMode) return;
    const active = sessions.find(s => s.active);
    if (active && active.id !== '1' && active.id !== lastActiveRef.current) {
      lastActiveRef.current = active.id;
      sessionApiService.setActive(active.id).catch(() => { });
    }
  }, [sessions, isStudioMode]);

  // ── PERSIST VIRTUAL FILES TO DB ───────────────────────────────────────────
  const filesSaveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    if (typeof window === 'undefined' || isStudioMode || !isLoggedIn) return;
    if (Object.keys(projectFiles).length === 0) return;

    // Debounce: save files 2s after last change
    if (filesSaveTimerRef.current) clearTimeout(filesSaveTimerRef.current);
    filesSaveTimerRef.current = setTimeout(() => {
      const active = sessions.find(s => s.active);
      const userId = getUserId();
      if (active && userId && active.id.startsWith('sess-')) {
        sessionApiService.saveFiles(active.id, userId, projectFiles).catch(() => { });
      }
    }, 2000);

    return () => {
      if (filesSaveTimerRef.current) clearTimeout(filesSaveTimerRef.current);
    };
  }, [projectFiles, isStudioMode, isLoggedIn, sessions, getUserId]);

  const activeSession = sessions.find(s => s.active) || sessions[0];

  // Support deep-linking from /dashboard (?panel=tools or ?panel=lab)
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const panel = new URLSearchParams(window.location.search).get('panel');
    if (panel === 'tools' || panel === 'lab') {
      setIsOverlayActive(false);
      setIsHelpPanelOpen(true);
      window.setTimeout(() => {
        window.dispatchEvent(new CustomEvent('mickey:open-help-view', { detail: { view: panel } }));
      }, 60);
    }
  }, []);

  const readFileAsDataUrl = (file: File): Promise<string> =>
    new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ''));
      reader.onerror = () => reject(new Error(`Unable to read ${file.name}`));
      reader.readAsDataURL(file);
    });

  const classifyFileType = (file: File): FileAttachment['type'] => {
    const ext = file.name.split('.').pop()?.toLowerCase() || '';
    if (file.type.startsWith('image/')) return 'image';
    if (file.type.startsWith('video/')) return 'video';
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
  };

  const handleSend = async (text: string, attachments?: File[]) => {
    const trimmedText = text.trim();
    const files = Array.isArray(attachments) ? attachments : [];
    if (!trimmedText && files.length === 0) return;

    if (isThinking) {
      console.log('[Chat] Blocked - already processing a request');
      return;
    }

    const allowed = await checkClientSubscriptionAccess('AI Chat');
    if (!allowed) {
      return;
    }

    const persistUserId: string | undefined = undefined;
    const requestStartedAt = Date.now();
    // Ensure placeholder session id '1' is promoted to a globally unique D1 conversation id before persisting
    let persistSessionId = activeSession?.id || generateConversationId();
    if (persistSessionId === '1') {
      const mintedId = generateConversationId();
      persistSessionId = mintedId;
      const autoTitle = trimmedText
        ? trimmedText.slice(0, 56)
        : files[0]?.name
          ? `File: ${files[0].name.slice(0, 46)}`
          : 'New Chat';
      setSessions((prev) =>
        prev.map((s) => (s.active && s.id === '1' ? { ...s, id: mintedId, name: s.name === 'New Chat' ? autoTitle : s.name } : s)),
      );
    }

    if (files.length > 0) {
      analytics.trackEvent('file_upload', {
        targetId: 'chat_composer',
        elementName: `Uploaded ${files.length} file(s)`,
        pagePath: '/mint',
        metadata: {
          count: files.length,
          types: files.slice(0, 10).map((f) => f.type || f.name.split('.').pop() || 'unknown'),
          totalBytes: files.reduce((sum, f) => sum + f.size, 0),
        },
      });
    }

    setIsThinking(true);

    // Prepare any staged attachments (images -> vision base64 + preview; docs/text -> extracted context)
    const displayAttachments: FileAttachment[] = [];
    const visionImages: ImageData[] = [];
    const fileContextBlocks: string[] = [];
    const MAX_PER_FILE_CHARS = 24000;
    const MAX_TOTAL_CONTEXT_CHARS = 48000;
    let totalContextChars = 0;

    if (files.length > 0) {
      for (const file of files) {
        const ext = file.name.split('.').pop()?.toLowerCase() || '';
        const isImage = file.type.startsWith('image/');
        const isBinaryDoc = ['pdf', 'doc', 'docx'].includes(ext);
        const isSpreadsheet = ['csv', 'tsv'].includes(ext);
        const sizeKB = Math.max(1, Math.round(file.size / 1024));
        const attType = classifyFileType(file);

        try {
          if (isImage) {
            const dataUrl = await readFileAsDataUrl(file);
            const match = dataUrl.match(/^data:([^;]+);base64,(.+)$/);
            if (match) {
              visionImages.push({
                mimeType: match[1],
                base64: match[2],
                fileName: file.name,
              });
            }
            displayAttachments.push({
              name: file.name,
              type: 'image',
              sizeKB,
              sizeBytes: file.size,
              mimeType: file.type,
              previewUrl: dataUrl,
            });
          } else if (isBinaryDoc) {
            const docData = await extractDocumentText(file);
            const remainingBudget = Math.max(2000, MAX_TOTAL_CONTEXT_CHARS - totalContextChars);
            const cap = Math.min(MAX_PER_FILE_CHARS, remainingBudget);
            const snippet =
              docData.content.length > cap
                ? `${docData.content.slice(0, cap)}\n... (truncated due to length)`
                : docData.content;
            totalContextChars += snippet.length;
            fileContextBlocks.push(
              `[Attached Document: ${file.name}${docData.pageCount ? ` (${docData.pageCount} pages)` : ''}]\n---\n${snippet}\n---`,
            );
            displayAttachments.push({
              name: file.name,
              type: attType,
              sizeKB,
              sizeBytes: file.size,
              mimeType: file.type,
              meta: docData.pageCount ? `${docData.pageCount} pages` : undefined,
            });
          } else {
            const rawText = await file.text();
            let snippet = rawText;
            let meta: string | undefined;
            if (isSpreadsheet) {
              const delimiter = ext === 'tsv' ? '\t' : ',';
              const lines = rawText.split('\n').filter((l) => l.trim());
              const totalRows = Math.max(0, lines.length - 1);
              const totalCols = lines[0] ? lines[0].split(delimiter).length : 0;
              meta = `${totalRows.toLocaleString()} rows, ${totalCols} columns`;
              const previewLines = lines.slice(0, 51).join('\n');
              snippet =
                lines.length > 51
                  ? `${previewLines}\n... (${(totalRows - 50).toLocaleString()} more rows truncated)`
                  : previewLines;
            }
            const remainingBudget = Math.max(2000, MAX_TOTAL_CONTEXT_CHARS - totalContextChars);
            const cap = Math.min(MAX_PER_FILE_CHARS, remainingBudget);
            if (snippet.length > cap) {
              snippet = `${snippet.slice(0, cap)}\n... (truncated due to length)`;
            }
            totalContextChars += snippet.length;
            fileContextBlocks.push(
              `[Attached File: ${file.name}${meta ? ` (${meta})` : ''}]\n\`\`\`${ext || 'text'}\n${snippet}\n\`\`\``,
            );
            displayAttachments.push({
              name: file.name,
              type: attType,
              sizeKB,
              sizeBytes: file.size,
              mimeType: file.type,
              meta,
            });
          }
        } catch (fileErr) {
          console.error('[Chat] Failed reading attachment:', file.name, fileErr);
          displayAttachments.push({
            name: file.name,
            type: attType,
            sizeKB,
            sizeBytes: file.size,
            mimeType: file.type,
            meta: 'Read failed',
          });
          fileContextBlocks.push(`[Attached File: ${file.name} — unable to extract text content]`);
        }
      }
    }

    const aiPromptParts: string[] = [];
    if (trimmedText) {
      aiPromptParts.push(trimmedText);
    } else if (visionImages.length > 0 && fileContextBlocks.length > 0) {
      aiPromptParts.push('Please analyze the attached images and files in detail.');
    } else if (visionImages.length > 0) {
      aiPromptParts.push(
        visionImages.length === 1
          ? 'Please analyze this image in detail. Describe what you see, any text, objects, and key details.'
          : `Please analyze these ${visionImages.length} images in detail and describe what you see in each.`,
      );
    } else {
      aiPromptParts.push('Please analyze the attached file(s) and summarize the key points.');
    }

    if (fileContextBlocks.length > 0) {
      aiPromptParts.push(fileContextBlocks.join('\n\n'));
    }
    const aiPrompt = aiPromptParts.join('\n\n');

    const timestamp = new Date().toLocaleTimeString();
    const userMsg: Message = {
      id: `msg-u-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      sender: 'YOU',
      text: trimmedText,
      timestamp,
      ...(displayAttachments.length > 0 ? { attachments: displayAttachments } : {}),
    };

    setSessions(prev => prev.map(s =>
      s.active ? { ...s, messages: [...s.messages, userMsg] } : s
    ));

    // Persist user message + attachments to Cloudflare D1 (non-blocking)
    if (!isStudioMode) {
      sessionApiService.saveMessage(persistSessionId, {
        id: userMsg.id,
        sender: 'YOU',
        text: userMsg.text,
        timestamp,
        conversationTitle: activeSession?.name === 'New Chat' && trimmedText ? trimmedText.slice(0, 60) : activeSession?.name,
        agentId: initialAgentId,
        model: activeSession?.settings?.model,
        attachments: displayAttachments,
      }).catch(() => {});
    }

    // Create abort controller for this request
    abortControllerRef.current = new AbortController();

    // Create placeholder message for streaming
    const activeComposerMode =
      activeSession.settings.activeTool === 'web_search' ? 'web-search' :
      activeSession.settings.activeTool === 'deep_research' ? 'deep-search' :
      activeSession.settings.activeTool === 'thinking' ? 'thinking' :
      activeSession.settings.activeTool === 'image_gen' ? 'create-image' :
      activeSession.settings.activeTool === 'video_generate' ? 'create-video' :
      'chat';
    const agentMsgId = `msg-a-${Date.now() + 1}-${Math.random().toString(36).slice(2, 7)}`;
    const streamingMsg: Message = {
      id: agentMsgId,
      sender: 'AGENT',
      text: '',
      timestamp: new Date().toLocaleTimeString(),
      isStreaming: true,
      mode: activeComposerMode,
      ...(activeComposerMode === 'deep-search'
        ? { researchStage: 'planning' as const }
        : activeComposerMode === 'web-search'
          ? { researchStage: 'searching' as const }
          : {}),
      ...(activeComposerMode === 'create-image' || activeComposerMode === 'create-video'
        ? { mediaProgress: 8, mediaStatusLabel: activeComposerMode === 'create-video' ? 'Submitting video job...' : 'Initializing image synth...' }
        : {}),
    };

    // Add empty agent message immediately for streaming
    setSessions(prev => prev.map(s =>
      s.active ? { ...s, messages: [...s.messages, streamingMsg] } : s
    ));

    try {
      // Build conversation history for backend API
      const history = formatConversationHistory(
        activeSession.messages.map(m => ({ sender: m.sender, text: m.text }))
      );

      // If there are staged images, use multimodal vision endpoint
      if (visionImages.length > 0) {
        console.log(`[Chat] Sending request with ${visionImages.length} image(s) for vision...`);
        const result = await sendMessage(
          aiPrompt,
          activeSession.settings,
          history,
          visionImages,
          abortControllerRef.current.signal,
          persistSessionId,
          persistUserId
        );

        // Update the streaming message with final result
        setSessions(prev => prev.map(s =>
          s.active ? {
            ...s,
            messages: s.messages.map(m =>
              m.id === agentMsgId
                ? { ...m, text: result.text, isStreaming: false }
                : m
            )
          } : s
        ));

        if (!isStudioMode) {
          sessionApiService.saveMessage(persistSessionId, {
            id: agentMsgId,
            sender: 'AGENT',
            text: result.text,
            timestamp: streamingMsg.timestamp,
            mode: activeComposerMode,
            model: activeSession?.settings?.model,
            provider: result.provider,
            latencyMs: Date.now() - requestStartedAt,
            agentId: initialAgentId,
          }).catch(() => {});
        }
      } else {
        // Auto-extract user profile/facts/reminders immediately before calling API so even this turn remembers them
        try {
          if (trimmedText) {
            extractAndSaveMemoriesFromMessage(trimmedText, activeSession.id);
          }
        } catch {
          // Non-fatal
        }
        // Use streaming API for text & document requests
        console.log('[Chat] Starting streaming response...');
        const requestSignal = abortControllerRef.current.signal;
        const videoJobHolder: { current: VideoJobState | null } = { current: null };
        const streamCapture: { media?: unknown; sources?: unknown[]; toolEvents: unknown[] } = { toolEvents: [] };

        await sendMessageStream(
          aiPrompt,
          activeSession.settings,
          history,
          {
            onToken: (token: string) => {
              // Immediate token-by-token rendering (React 18 auto-batches)
              setSessions(prev => prev.map(s =>
                s.active ? {
                  ...s,
                  messages: s.messages.map(m =>
                    m.id === agentMsgId
                      ? { ...m, text: m.text + token }
                      : m
                  )
                } : s
              ));
            },
            onMeta: (meta) => {
              setSessions(prev => prev.map(s =>
                s.active ? {
                  ...s,
                  messages: s.messages.map(m =>
                    m.id === agentMsgId
                      ? { ...m, dataMode: meta.dataMode ?? m.dataMode, provider: meta.provider ?? m.provider, mode: meta.mode ?? m.mode }
                      : m
                  )
                } : s
              ));
            },
            onThinkingStep: (step: string) => {
              setSessions(prev => prev.map(s =>
                s.active ? {
                  ...s,
                  messages: s.messages.map(m =>
                    m.id === agentMsgId
                      ? { ...m, thinkingSteps: [...(m.thinkingSteps || []), step] }
                      : m
                  )
                } : s
              ));
            },
            onReasoning: (delta: string) => {
              setSessions(prev => prev.map(s =>
                s.active ? {
                  ...s,
                  messages: s.messages.map(m =>
                    m.id === agentMsgId
                      ? { ...m, reasoningTrace: (m.reasoningTrace || '') + delta, hasReasoning: true }
                      : m
                  )
                } : s
              ));
            },
            onThinkingMeta: (meta) => {
              setSessions(prev => prev.map(s =>
                s.active ? {
                  ...s,
                  messages: s.messages.map(m =>
                    m.id === agentMsgId
                      ? { ...m, hasReasoning: meta.hasReasoning, thinkingNote: meta.note }
                      : m
                  )
                } : s
              ));
            },
            onResearchStage: (stage) => {
              setSessions(prev => prev.map(s =>
                s.active ? {
                  ...s,
                  messages: s.messages.map(m =>
                    m.id === agentMsgId ? { ...m, researchStage: stage } : m
                  )
                } : s
              ));
            },
            onSources: (sources) => {
              streamCapture.sources = sources;
              setSessions(prev => prev.map(s =>
                s.active ? {
                  ...s,
                  messages: s.messages.map(m =>
                    m.id === agentMsgId ? { ...m, sources } : m
                  )
                } : s
              ));
            },
            onMediaProgress: (progress, label) => {
              setSessions(prev => prev.map(s =>
                s.active ? {
                  ...s,
                  messages: s.messages.map(m =>
                    m.id === agentMsgId ? { ...m, mediaProgress: progress, mediaStatusLabel: label } : m
                  )
                } : s
              ));
            },
            onMedia: (media) => {
              const isRealMediaUrl =
                media.url.startsWith('https://') ||
                media.url.startsWith('http://') ||
                media.url.startsWith('data:image/') ||
                media.url.startsWith('data:video/') ||
                media.url.startsWith('blob:');
              if (!isRealMediaUrl) {
                setSessions(prev => prev.map(s =>
                  s.active ? {
                    ...s,
                    messages: s.messages.map(m =>
                      m.id === agentMsgId
                        ? { ...m, dataMode: 'unavailable', mediaProgress: 100, mediaStatusLabel: 'UNAVAILABLE' }
                        : m
                    )
                  } : s
                ));
                return;
              }
              streamCapture.media = media;
              analytics.trackEvent('image_generate', {
                targetId: media.kind || 'image',
                elementName: media.alt || 'Generated Media',
                pagePath: '/mint',
                metadata: { kind: media.kind || 'image', mode: activeComposerMode },
              });
              setSessions(prev => prev.map(s =>
                s.active ? {
                  ...s,
                  messages: s.messages.map(m =>
                    m.id === agentMsgId ? { ...m, media, mediaProgress: 100 } : m
                  )
                } : s
              ));
            },
            onVideoJob: (job: VideoJobState) => {
              videoJobHolder.current = job;
              setSessions(prev => prev.map(s =>
                s.active ? {
                  ...s,
                  messages: s.messages.map(m =>
                    m.id === agentMsgId
                      ? {
                          ...m,
                          videoJob: job,
                          mediaProgress: 20,
                          mediaStatusLabel: `QUEUED · ${job.provider.toUpperCase()}`,
                        }
                      : m
                  )
                } : s
              ));
            },
            onToolEvent: (toolEvent) => {
              streamCapture.toolEvents.push(toolEvent);
              setSessions(prev => prev.map(s =>
                s.active ? {
                  ...s,
                  messages: s.messages.map(m =>
                    m.id === agentMsgId
                      ? { ...m, toolEvents: [...(m.toolEvents || []), toolEvent] }
                      : m
                  )
                } : s
              ));
            },
            onMemorySave: (memItem) => {
              try {
                upsertMemoryItem({
                  id: memItem.id,
                  category: memItem.category,
                  key: memItem.key,
                  value: memItem.value,
                  sourceSessionId: memItem.sourceSessionId || activeSession.id,
                  pinned: memItem.pinned,
                  createdAt: memItem.createdAt,
                  updatedAt: memItem.updatedAt,
                });
              } catch {
                // Non-fatal
              }
            },
            onMemoryClear: (category) => {
              try {
                clearMemoryItemsByCategory(category);
                toast.info(
                  'Memory Updated',
                  category && category !== 'all'
                    ? `Cleared ${category.replace(/_/g, ' ')} memories.`
                    : 'Cleared Unified Memory vault.',
                );
              } catch {
                // Non-fatal
              }
            },
            onComplete: (fullText: string, provider: string, meta) => {
              console.log(`[My Mickey AI] Streaming complete from: ${provider}`);
              const keepStreamingForVideo = Boolean(videoJobHolder.current && !requestSignal.aborted);
              // Set final complete text and mark done (unless async video polling follows)
              setSessions(prev => prev.map(s =>
                s.active ? {
                  ...s,
                  messages: s.messages.map(m =>
                    m.id === agentMsgId
                      ? {
                          ...m,
                          text: fullText,
                          isStreaming: keepStreamingForVideo,
                          provider: provider || m.provider,
                          dataMode: meta?.dataMode ?? m.dataMode,
                          mode: meta?.mode ?? m.mode,
                          researchStage: m.researchStage ? 'done' : m.researchStage,
                        }
                      : m
                  )
                } : s
              ));
              if (!isStudioMode) {
                sessionApiService.saveMessage(persistSessionId, {
                  id: agentMsgId,
                  sender: 'AGENT',
                  text: fullText,
                  timestamp: streamingMsg.timestamp,
                  mode: meta?.mode ?? activeComposerMode,
                  model: activeSession?.settings?.model,
                  provider: provider || undefined,
                  dataMode: meta?.dataMode,
                  latencyMs: Date.now() - requestStartedAt,
                  agentId: initialAgentId,
                  media: streamCapture.media,
                  sources: streamCapture.sources,
                  toolEvents: streamCapture.toolEvents.length > 0 ? streamCapture.toolEvents : undefined,
                }).catch(() => {});
              }
            },
            onError: (error: Error) => {
              console.error('[Chat] Streaming error:', error);
              const message = sanitizeErrorMessage(error);
              const isMissingEnv = message.includes('MISSING_ENV');
              const friendly = isMissingEnv
                ? 'This feature is temporarily unavailable. Please try again shortly.'
                : message.replace(/^(?:UNAVAILABLE:|LIVE_API_ERROR:|MISSING_ENV:)\s*/i, '').trim() ||
                  'Something went wrong while processing your request. Please try again in a moment.';
              setSessions(prev => prev.map(s =>
                s.active ? {
                  ...s,
                  messages: s.messages.map(m =>
                    m.id === agentMsgId
                      ? {
                          ...m,
                          text: friendly,
                          dataMode: isMissingEnv ? 'missing_env' : 'unavailable',
                          isStreaming: false,
                          researchStage: m.researchStage ? 'done' : m.researchStage,
                        }
                      : m
                  )
                } : s
              ));
              analytics.trackEvent('error', {
                targetId: 'chat_stream',
                elementName: isMissingEnv ? 'missing_env' : 'stream_error',
                pagePath: '/mint',
                metadata: { mode: activeComposerMode, message: friendly.slice(0, 180) },
              });
            },
            onFileOperation: (op: FileOperation) => {
              console.log('[Chat] File operation received:', op.action, op.path);
              setProjectFiles(prev => {
                const next = { ...prev };
                switch (op.action) {
                  case 'update_file':
                  case 'create_folder':
                  case 'append_to_file':
                    if (op.path && op.content !== undefined) {
                      next[op.path] = op.content;
                    }
                    break;
                  case 'delete_file':
                    if (op.path) delete next[op.path];
                    break;
                  case 'rename_file':
                    if (op.oldPath && op.newPath && next[op.oldPath] !== undefined) {
                      next[op.newPath] = next[op.oldPath];
                      delete next[op.oldPath];
                    }
                    break;
                  case 'copy_file':
                    if (op.sourcePath && op.destinationPath && next[op.sourcePath] !== undefined) {
                      next[op.destinationPath] = next[op.sourcePath];
                    }
                    break;
                }
                return next;
              });
              // File panel available via toolbar button — code renders inline in chat
            },
            onAgentUI: (event: AgentUIEvent) => {
              const { uiAction, text, title, level } = event;
              switch (uiAction) {
                case 'show_map': {
                  const tab = parseMapTab(event.data);
                  if (!tab) {
                    toast.warning('Map unavailable', 'The map event did not contain valid coordinates.');
                    break;
                  }
                  setMapTabs(prev => [...prev, tab]);
                  setActiveMapTabId(tab.id);
                  openOnlyOuterPanel('map');
                  break;
                }
                case 'show_message':
                case 'show_toast':
                  toast.info(title || 'Agent', text || '');
                  break;
                case 'show_warning':
                  toast.warning(title || 'Warning', text || '');
                  break;
                case 'show_error':
                  toast.error(title || 'Error', text || '');
                  break;
                case 'show_progress':
                  toast.info(event.label || 'Working...', event.percent != null ? `${event.percent}%` : undefined);
                  break;
                case 'mode_change':
                  toast.info('Mode Changed', `Agent switched to ${event.mode || 'default'} mode`);
                  break;
                case 'workflow_started':
                  toast.info('Workflow Started', title || 'Executing multi-step workflow');
                  break;
                case 'workflow_step_update':
                  // Show step progress inline
                  if (event.step && typeof event.step === 'object') {
                    const step = event.step as { name?: string; status?: string };
                    toast.info(step.name || 'Step Update', step.status || 'in progress');
                  }
                  break;
                case 'workflow_cancelled':
                  toast.warning('Workflow Cancelled', title || 'Workflow was cancelled');
                  break;
                case 'request_approval': {
                  const actionPrompt = event.action || text || 'Approve proposed action?';
                  const options = Array.isArray(event.options) && event.options.length > 0
                    ? event.options
                    : ['Approve', 'Cancel'];
                  setSessions(prev => prev.map(s =>
                    s.active ? {
                      ...s,
                      messages: s.messages.map(m =>
                        m.id === agentMsgId
                          ? {
                              ...m,
                              interactivePrompt: {
                                kind: 'approval',
                                title: title || 'Approval Required',
                                prompt: actionPrompt,
                                detail: text && text !== actionPrompt ? text : undefined,
                                impact: event.impact,
                                options,
                              },
                            }
                          : m
                      )
                    } : s
                  ));
                  break;
                }
                case 'ask_user': {
                  const q = event.question || text || 'Please clarify how you would like to proceed.';
                  const options = Array.isArray(event.options) ? event.options : [];
                  setSessions(prev => prev.map(s =>
                    s.active ? {
                      ...s,
                      messages: s.messages.map(m =>
                        m.id === agentMsgId
                          ? {
                              ...m,
                              interactivePrompt: {
                                kind: 'question',
                                title: title || 'Quick Question',
                                prompt: q,
                                detail: text && text !== q ? text : undefined,
                                options,
                              },
                            }
                          : m
                      )
                    } : s
                  ));
                  break;
                }
                default:
                  if (text) toast.info(title || 'Agent', text);
              }
            },
          },
          abortControllerRef.current.signal,
          projectFiles,  // Send current files so backend can read/list them
          persistSessionId,
          persistUserId
        );

        // If the backend queued an async video job, poll until COMPLETED / FAILED / abort / timeout
        const queuedVideoJob = videoJobHolder.current;
        if (queuedVideoJob && !requestSignal.aborted) {
          const job: VideoJobState = queuedVideoJob;
          const maxAttempts = 45;
          const pollIntervalMs = 4000;
          const waitWithAbort = (ms: number) =>
            new Promise<void>((resolve) => {
              if (requestSignal.aborted) {
                resolve();
                return;
              }
              const timer = window.setTimeout(() => {
                requestSignal.removeEventListener('abort', onAbort);
                resolve();
              }, ms);
              const onAbort = () => {
                window.clearTimeout(timer);
                resolve();
              };
              requestSignal.addEventListener('abort', onAbort, { once: true });
            });

          let finished = false;
          for (let attempt = 1; attempt <= maxAttempts; attempt++) {
            await waitWithAbort(pollIntervalMs);
            if (requestSignal.aborted) return;

            let pollRes;
            try {
              pollRes = await pollVideoStatus(job.provider, job.jobId, requestSignal);
            } catch (pollErr: any) {
              if (pollErr?.name === 'AbortError' || requestSignal.aborted) return;
              finished = true;
              setSessions(prev => prev.map(s =>
                s.active ? {
                  ...s,
                  messages: s.messages.map(m =>
                    m.id === agentMsgId
                      ? {
                          ...m,
                          isStreaming: false,
                          dataMode: 'unavailable',
                          videoJob: { ...job, status: 'FAILED' },
                          mediaProgress: 100,
                          mediaStatusLabel: 'FAILED',
                          text: 'This feature is temporarily unavailable. Please try again shortly.',
                        }
                      : m
                  )
                } : s
              ));
              break;
            }

            if (requestSignal.aborted) return;

            if (!pollRes.ok) {
              finished = true;
              const isMissingEnv = pollRes.status === 'MISSING_ENV';
              setSessions(prev => prev.map(s =>
                s.active ? {
                  ...s,
                  messages: s.messages.map(m =>
                    m.id === agentMsgId
                      ? {
                          ...m,
                          isStreaming: false,
                          dataMode: isMissingEnv ? 'missing_env' : 'unavailable',
                          videoJob: { ...job, status: 'FAILED' },
                          mediaProgress: 100,
                          mediaStatusLabel: 'UNAVAILABLE',
                          text: 'This feature is temporarily unavailable. Please try again shortly.',
                        }
                      : m
                  )
                } : s
              ));
              break;
            }

            if (pollRes.status === 'COMPLETED') {
              finished = true;
              const rawUrl = pollRes.videoUrl || '';
              const isPlayable =
                rawUrl.startsWith('https://') ||
                rawUrl.startsWith('http://') ||
                rawUrl.startsWith('data:video/') ||
                rawUrl.startsWith('blob:');
              if (!isPlayable) {
                setSessions(prev => prev.map(s =>
                  s.active ? {
                    ...s,
                    messages: s.messages.map(m =>
                      m.id === agentMsgId
                        ? {
                            ...m,
                            isStreaming: false,
                            dataMode: 'unavailable',
                            videoJob: { ...job, status: 'FAILED' },
                            mediaProgress: 100,
                            mediaStatusLabel: 'FAILED',
                            text: 'Video generation is temporarily unavailable. Please try again shortly.',
                          }
                        : m
                    )
                  } : s
                ));
              } else {
                const videoPrompt = job.prompt || text;
                setSessions(prev => prev.map(s =>
                  s.active ? {
                    ...s,
                    messages: s.messages.map(m =>
                      m.id === agentMsgId
                        ? {
                            ...m,
                            isStreaming: false,
                            dataMode: 'live',
                            provider: 'mickey',
                            videoJob: { ...job, status: 'COMPLETED' },
                            mediaProgress: 100,
                            mediaStatusLabel: 'COMPLETED',
                            media: {
                              kind: 'video',
                              url: rawUrl,
                              prompt: videoPrompt,
                              alt: 'Generated Video',
                            },
                            text: `Generated video for: **"${videoPrompt.slice(0, 140)}"**`,
                          }
                        : m
                    )
                  } : s
                ));
              }
              break;
            }

            if (pollRes.status === 'FAILED') {
              finished = true;
              setSessions(prev => prev.map(s =>
                s.active ? {
                  ...s,
                  messages: s.messages.map(m =>
                    m.id === agentMsgId
                      ? {
                          ...m,
                          isStreaming: false,
                          dataMode: 'unavailable',
                          videoJob: { ...job, status: 'FAILED' },
                          mediaProgress: 100,
                          mediaStatusLabel: 'FAILED',
                          text: 'Something went wrong while generating your video. Please try again in a moment.',
                        }
                      : m
                  )
                } : s
              ));
              break;
            }

            const nextProgress = pollRes.status === 'QUEUED'
              ? Math.min(34, 20 + attempt * 2)
              : Math.min(92, 35 + attempt * 2);
            setSessions(prev => prev.map(s =>
              s.active ? {
                ...s,
                messages: s.messages.map(m =>
                  m.id === agentMsgId
                    ? {
                        ...m,
                        videoJob: { ...job, status: pollRes.status === 'QUEUED' ? 'QUEUED' : 'PROCESSING' },
                        mediaProgress: nextProgress,
                        mediaStatusLabel: `${pollRes.status} · MICKEY AI`,
                      }
                    : m
                )
              } : s
            ));
          }

          if (!finished && !requestSignal.aborted) {
            setSessions(prev => prev.map(s =>
              s.active ? {
                ...s,
                messages: s.messages.map(m =>
                  m.id === agentMsgId
                    ? {
                        ...m,
                        isStreaming: false,
                        dataMode: 'unavailable',
                        videoJob: { ...job, status: 'FAILED' },
                        mediaProgress: 100,
                        mediaStatusLabel: 'TIMEOUT',
                        text: 'Video generation took too long and timed out. Please try again in a moment.',
                      }
                    : m
                )
              } : s
            ));
          }
        }
      }

    } catch (error: any) {
      console.error('[Chat] Error:', error);

      // If user aborted, handleStopGeneration already handled the UI — skip
      if (error.name === 'AbortError') return;

      // Update the streaming message with user-friendly error
      setSessions(prev => prev.map(s =>
        s.active ? {
          ...s,
          messages: s.messages.map(m =>
            m.id === agentMsgId
              ? { ...m, text: `❌ Error: ${sanitizeErrorMessage(error)}`, isStreaming: false }
              : m
          )
        } : s
      ));
    } finally {
      setIsThinking(false);
      abortControllerRef.current = null;
    }
  };

  // Stop generation handler
  const handleStopGeneration = useCallback(() => {
    if (abortControllerRef.current) {
      console.log('[Chat] User requested to stop generation');
      abortControllerRef.current.abort();
      setIsThinking(false);

      // Mark the streaming message as complete (keep partial text) and append stop notice
      setSessions(prev => prev.map(s => {
        if (!s.active) return s;
        return {
          ...s,
          messages: s.messages.map(m =>
            m.isStreaming
              ? { ...m, text: (m.text || '') + '\n\n⏹️ *Generation stopped by user.*', isStreaming: false }
              : m
          ),
        };
      }));
    }
  }, []);

  // Regenerate last response — remove last agent message and resend the last user message
  const handleRegenerateResponse = useCallback(() => {
    if (isThinking) return;
    const msgs = activeSession.messages;
    // Find the last user message
    let lastUserIdx = -1;
    for (let i = msgs.length - 1; i >= 0; i--) {
      if (msgs[i].sender === 'YOU') { lastUserIdx = i; break; }
    }
    if (lastUserIdx === -1) return;
    const lastUserText = msgs[lastUserIdx].text;
    // Delete removed messages (agent responses after last user msg) from D1
    const removedMsgs = msgs.slice(lastUserIdx + 1);
    if (!isStudioMode && activeSession.id !== '1') {
      removedMsgs.forEach(m => {
        sessionApiService.deleteMessage(activeSession.id, m.id).catch(() => {});
      });
    }
    // Remove all messages after the last user message (the agent responses)
    setSessions(prev => prev.map(s =>
      s.active ? { ...s, messages: s.messages.slice(0, lastUserIdx + 1) } : s
    ));
    // Re-send the same message
    setTimeout(() => handleSend(lastUserText), 100);
  }, [activeSession, isThinking, handleSend, getUserId]);

  const handleFileUpload = (file: File) => {
    console.log('[App] handleFileUpload called with:', file.name, file.type, file.size);

    // Prevent uploading while already thinking
    if (isThinking) {
      console.log('[Upload] Blocked - already processing');
      return;
    }

    const fileExt = file.name.split('.').pop()?.toLowerCase() || '';
    const isImage = file.type.startsWith('image/');
    const isVideo = file.type.startsWith('video/');
    const isDocument = ['pdf', 'doc', 'docx'].includes(fileExt);
    const isCode = ['js', 'ts', 'jsx', 'tsx', 'py', 'html', 'css', 'scss', 'json', 'xml', 'yaml', 'yml', 'sql', 'sh'].includes(fileExt);
    const isSpreadsheet = ['csv', 'tsv'].includes(fileExt);
    const fileSizeKB = file.size / 1024;
    const fileSizeMB = fileSizeKB / 1024;

    console.log('[Upload] File type detection:', { isImage, isVideo, isDocument, isCode, isSpreadsheet, fileExt, fileSizeMB: fileSizeMB.toFixed(2) });

    // --- File size limits ---
    const MAX_IMAGE_MB = 10;
    const MAX_VIDEO_MB = 25;
    const MAX_DOCUMENT_MB = 10;
    const MAX_TEXT_MB = 5;

    const getFileTypeLabel = () => {
      if (isImage) return 'image';
      if (isVideo) return 'video';
      if (isDocument) return fileExt.toUpperCase();
      if (isSpreadsheet) return fileExt.toUpperCase();
      if (isCode) return fileExt.toUpperCase();
      return 'file';
    };

    const getMaxSize = () => {
      if (isImage) return MAX_IMAGE_MB;
      if (isVideo) return MAX_VIDEO_MB;
      if (isDocument) return MAX_DOCUMENT_MB;
      return MAX_TEXT_MB;
    };

    const maxSize = getMaxSize();
    if (fileSizeMB > maxSize) {
      // Show friendly error as a system message — don't send to AI
      const errorMsg: Message = {
        id: Date.now().toString(),
        sender: 'AGENT',
        text: `📁 **File too large**\n\nThe ${getFileTypeLabel()} file **${file.name}** (${fileSizeMB.toFixed(1)}MB) exceeds the ${maxSize}MB limit.\n\nPlease try a smaller file, or if it's a spreadsheet, consider reducing the number of rows before uploading.`,
        timestamp: new Date().toLocaleTimeString()
      };
      setSessions(prev => prev.map(s =>
        s.active ? { ...s, messages: [...s.messages, errorMsg] } : s
      ));
      return;
    }

    // Determine file attachment type for display
    const getAttachmentType = (): 'pdf' | 'doc' | 'docx' | 'csv' | 'tsv' | 'code' | 'text' | 'image' | 'video' | 'spreadsheet' | 'unknown' => {
      if (['pdf'].includes(fileExt)) return 'pdf';
      if (['doc', 'docx'].includes(fileExt)) return 'docx';
      if (['csv'].includes(fileExt)) return 'csv';
      if (['tsv'].includes(fileExt)) return 'tsv';
      if (isCode) return 'code';
      if (isImage) return 'image';
      if (isVideo) return 'video';
      if (['txt', 'md'].includes(fileExt)) return 'text';
      return 'unknown';
    };

    // Handle PDF/DOCX documents - extract text server-side
    if (isDocument) {
      setIsThinking(true);

      // Show processing message
      const processingMsg: Message = {
        id: Date.now().toString(),
        sender: 'YOU',
        text: `Uploaded: **${file.name}**\n\n_Extracting text content..._`,
        timestamp: new Date().toLocaleTimeString(),
        fileAttachment: {
          name: file.name,
          type: getAttachmentType(),
          sizeKB: Math.round(fileSizeKB),
          meta: 'Extracting...'
        }
      };
      setSessions(prev => prev.map(s =>
        s.active ? { ...s, messages: [...s.messages, processingMsg] } : s
      ));

      // Extract document text via server API
      extractDocumentText(file)
        .then(async (docData) => {
          console.log('[Upload] Document extracted:', {
            fileName: docData.fileName,
            type: docData.fileType,
            pages: docData.pageCount,
            chars: docData.content.length
          });

          // Update the user message — keep it clean (no content dump in the chat bubble)
          setSessions(prev => prev.map(s => {
            if (!s.active) return s;
            const msgs = [...s.messages];
            const lastIdx = msgs.length - 1;
            if (msgs[lastIdx]?.id === processingMsg.id) {
              msgs[lastIdx] = {
                ...msgs[lastIdx],
                text: '',
                fileAttachment: {
                  name: file.name,
                  type: getAttachmentType(),
                  sizeKB: Math.round(fileSizeKB),
                  meta: docData.pageCount ? `${docData.pageCount} pages` : undefined
                }
              };
            }
            return { ...s, messages: msgs };
          }));

          // Cap document content to prevent context overflow
          const MAX_DOC_CHARS = 40000;
          const docContent = docData.content.length > MAX_DOC_CHARS
            ? docData.content.slice(0, MAX_DOC_CHARS) + '\n\n... (document truncated due to length)'
            : docData.content;

          // Send the document to AI for analysis
          try {
            const history = formatConversationHistory(
              activeSession.messages.map(m => ({ sender: m.sender, text: m.text }))
            );

            const prompt = `I have uploaded a document: "${docData.fileName}"${docData.pageCount ? ` with ${docData.pageCount} pages` : ''}.\n\nHere is the extracted text content:\n\n---\n${docContent}\n---\n\nPlease analyze this document and provide a summary of its key points.`;

            // Use streaming for the response
            const agentMsgId = (Date.now() + 1).toString();
            const agentMsg: Message = {
              id: agentMsgId,
              sender: 'AGENT',
              text: '',
              timestamp: new Date().toLocaleTimeString(),
              isStreaming: true
            };

            setSessions(prev => prev.map(s =>
              s.active ? { ...s, messages: [...s.messages, agentMsg] } : s
            ));

            await sendMessageStream(
              prompt,
              activeSession.settings,
              history,
              {
                onToken: (token) => {
                  setSessions(prev => prev.map(s => {
                    if (!s.active) return s;
                    return {
                      ...s,
                      messages: s.messages.map(m =>
                        m.id === agentMsgId ? { ...m, text: m.text + token } : m
                      )
                    };
                  }));
                },
                onComplete: () => {
                  console.log(`[My Mickey AI] Document analysis complete`);
                  setSessions(prev => prev.map(s => {
                    if (!s.active) return s;
                    return {
                      ...s,
                      messages: s.messages.map(m =>
                        m.id === agentMsgId ? { ...m, isStreaming: false } : m
                      )
                    };
                  }));
                  setIsThinking(false);
                },
                onError: (error) => {
                  console.error('[Upload] Document analysis failed:', error);
                  setSessions(prev => prev.map(s => {
                    if (!s.active) return s;
                    return {
                      ...s,
                      messages: s.messages.map(m =>
                        m.id === agentMsgId ? {
                          ...m,
                          text: `❌ Error analyzing document: ${error}`,
                          isStreaming: false
                        } : m
                      )
                    };
                  }));
                  setIsThinking(false);
                }
              }
            );
          } catch (err) {
            console.error('[Upload] Document analysis failed:', err);
            const errorMsg: Message = {
              id: (Date.now() + 1).toString(),
              sender: 'AGENT',
              text: `❌ Error analyzing document: ${err instanceof Error ? err.message : 'Unknown error'}`,
              timestamp: new Date().toLocaleTimeString()
            };
            setSessions(prev => prev.map(s =>
              s.active ? { ...s, messages: [...s.messages, errorMsg] } : s
            ));
            setIsThinking(false);
          }
        })
        .catch((err) => {
          console.error('[Upload] Document extraction failed:', err);
          const errorMsg: Message = {
            id: (Date.now() + 1).toString(),
            sender: 'AGENT',
            text: `❌ Error extracting document text: ${err instanceof Error ? err.message : 'Unknown error'}`,
            timestamp: new Date().toLocaleTimeString()
          };
          setSessions(prev => prev.map(s =>
            s.active ? { ...s, messages: [...s.messages, errorMsg] } : s
          ));
          setIsThinking(false);
        });
      return;
    }

    // Handle other file types with FileReader
    const reader = new FileReader();
    reader.onload = async (e) => {
      console.log('[Upload] FileReader loaded');
      const content = e.target?.result as string;
      const isImage = file.type.startsWith('image/');
      const isVideo = file.type.startsWith('video/');
      const isCode = file.name.endsWith('.js') || file.name.endsWith('.py') || file.name.endsWith('.html') || file.name.endsWith('.css');

      console.log('[Upload] File type detection:', { isImage, isVideo, isCode });

      let type: CanvasState['type'] = 'text';
      if (isImage) type = 'image';
      else if (isVideo) type = 'video';
      else if (isCode) type = 'code';

      // Update canvas with the file content
      updateActiveSettings({
        ...activeSession.settings,
        workspaceMode: 'CANVAS',
        canvas: {
          ...activeSession.settings.canvas,
          content: content,
          type: type,
          title: `UPLOAD_${file.name.toUpperCase()}`
        }
      });

      // For images: Extract base64 and send to AI with vision capability
      if (isImage && content.startsWith('data:')) {
        const base64Match = content.match(/^data:([^;]+);base64,(.+)$/);
        if (base64Match) {
          const mimeType = base64Match[1];
          const base64Data = base64Match[2];

          console.log(`[Upload] Sending image to vision AI: ${file.name} (${(base64Data.length / 1024).toFixed(0)}KB base64)`);

          // Switch to CHAT view to see the AI response
          updateActiveSettings({
            ...activeSession.settings,
            workspaceMode: 'CHAT'
          });

          // Add user message with image preview to chat
          // NOTE: Don't store base64 in message text - use a placeholder
          const timestamp = new Date().toLocaleTimeString();
          const userMsgWithImage: Message = {
            id: Date.now().toString(),
            sender: 'YOU',
            text: `[Uploaded Image: ${file.name}]\n\nAnalyze this image`,
            timestamp,
            imagePreview: content, // Store image separately for display only
            fileAttachment: {
              name: file.name,
              type: 'image',
              sizeKB: Math.round(fileSizeKB)
            }
          };

          setSessions(prev => prev.map(s =>
            s.active ? { ...s, messages: [...s.messages, userMsgWithImage] } : s
          ));

          setIsThinking(true);

          // Send image with vision-enabled AI for real analysis
          try {
            const history = formatConversationHistory(
              activeSession.messages.map(m => ({ sender: m.sender, text: m.text }))
            );

            const result = await sendMessage(
              `Please analyze this image in detail. Describe what you see, any text, objects, people, colors, and any relevant information.`,
              activeSession.settings,
              history,
              { base64: base64Data, mimeType, fileName: file.name }
            );

            console.log(`[My Mickey AI] Response from: ${result.provider} (${result.durationMs}ms) [Vision]`);

            const agentMsg: Message = {
              id: (Date.now() + 1).toString(),
              sender: 'AGENT',
              text: result.text,
              timestamp: new Date().toLocaleTimeString()
            };

            setSessions(prev => prev.map(s =>
              s.active ? { ...s, messages: [...s.messages, agentMsg] } : s
            ));
          } catch (err) {
            console.error('[Upload] Vision request failed:', err);
            const errorMsg: Message = {
              id: (Date.now() + 1).toString(),
              sender: 'AGENT',
              text: `❌ Error analyzing image: ${err instanceof Error ? err.message : 'Unknown error'}`,
              timestamp: new Date().toLocaleTimeString()
            };
            setSessions(prev => prev.map(s =>
              s.active ? { ...s, messages: [...s.messages, errorMsg] } : s
            ));
          } finally {
            setIsThinking(false);
          }
          return;
        }
      }

      // For text files (code, documents, CSV): Include content in message
      if (!isImage && !isVideo) {
        const MAX_CONTENT_CHARS = 40000; // ~10K tokens, safe for any model context
        let displayContent = content;
        let fileMeta = '';
        let attachmentMeta: string | undefined;

        if (isSpreadsheet) {
          // Smart CSV/TSV handling: parse headers + first N rows
          const delimiter = fileExt === 'tsv' ? '\t' : ',';
          const lines = content.split('\n').filter((l: string) => l.trim());
          const totalRows = lines.length - 1; // exclude header
          const totalCols = lines[0] ? lines[0].split(delimiter).length : 0;
          fileMeta = `File: ${file.name} (${(fileSizeKB).toFixed(1)}KB, ${totalRows.toLocaleString()} rows, ${totalCols} columns)\n\n`;
          attachmentMeta = `${totalRows.toLocaleString()} rows, ${totalCols} columns`;

          // Take header + first 50 rows (or fewer if file is small)
          const previewRows = Math.min(51, lines.length); // 1 header + 50 data rows
          displayContent = lines.slice(0, previewRows).join('\n');
          if (lines.length > previewRows) {
            displayContent += `\n... (${(totalRows - 50).toLocaleString()} more rows truncated)`;
          }
        } else if (content.length > MAX_CONTENT_CHARS) {
          // Universal size cap for any text file
          fileMeta = `File: ${file.name} (${(fileSizeKB).toFixed(1)}KB, truncated to first ~${MAX_CONTENT_CHARS.toLocaleString()} characters)\n\n`;
          displayContent = content.slice(0, MAX_CONTENT_CHARS) + '\n... (content truncated)';
        }

        // Build the full prompt for the AI (content not shown in the chat bubble)
        const aiPrompt = `${fileMeta}I have uploaded a file: ${file.name}\n\nHere is the content:\n\`\`\`\n${displayContent}\n\`\`\`\n\nPlease analyze this file.`;

        // Add a user message with file attachment card only (no content dump)
        const fileMsg: Message = {
          id: Date.now().toString(),
          sender: 'YOU',
          text: '',
          timestamp: new Date().toLocaleTimeString(),
          fileAttachment: {
            name: file.name,
            type: getAttachmentType(),
            sizeKB: Math.round(fileSizeKB),
            meta: attachmentMeta
          }
        };
        setSessions(prev => prev.map(s =>
          s.active ? { ...s, messages: [...s.messages, fileMsg] } : s
        ));

        // Trigger AI analysis using streaming
        setIsThinking(true);
        abortControllerRef.current = new AbortController();

        const agentMsgId = (Date.now() + 1).toString();
        const streamingMsg: Message = {
          id: agentMsgId,
          sender: 'AGENT',
          text: '',
          timestamp: new Date().toLocaleTimeString(),
          isStreaming: true,
        };
        setSessions(prev => prev.map(s =>
          s.active ? { ...s, messages: [...s.messages, streamingMsg] } : s
        ));

        try {
          const history = formatConversationHistory(
            activeSession.messages.map(m => ({ sender: m.sender, text: m.text }))
          );

          await sendMessageStream(
            aiPrompt,
            activeSession.settings,
            history,
            {
              onToken: (token) => {
                setSessions(prev => prev.map(s => {
                  if (!s.active) return s;
                  return {
                    ...s,
                    messages: s.messages.map(m =>
                      m.id === agentMsgId ? { ...m, text: m.text + token } : m
                    )
                  };
                }));
              },
              onComplete: () => {
                setSessions(prev => prev.map(s => {
                  if (!s.active) return s;
                  return {
                    ...s,
                    messages: s.messages.map(m =>
                      m.id === agentMsgId ? { ...m, isStreaming: false } : m
                    )
                  };
                }));
                setIsThinking(false);
              },
              onError: (error) => {
                setSessions(prev => prev.map(s => {
                  if (!s.active) return s;
                  return {
                    ...s,
                    messages: s.messages.map(m =>
                      m.id === agentMsgId ? {
                        ...m,
                        text: `❌ Error analyzing file: ${error}`,
                        isStreaming: false
                      } : m
                    )
                  };
                }));
                setIsThinking(false);
              }
            },
            abortControllerRef.current.signal
          );
        } catch (err) {
          console.error('[Upload] File analysis failed:', err);
          setSessions(prev => prev.map(s => {
            if (!s.active) return s;
            return {
              ...s,
              messages: s.messages.map(m =>
                m.id === agentMsgId ? {
                  ...m,
                  text: `❌ Error analyzing file: ${err instanceof Error ? err.message : 'Unknown error'}`,
                  isStreaming: false
                } : m
              )
            };
          }));
          setIsThinking(false);
        }
        return;
      }

      // Fallback for other file types
      await handleSend(`I have uploaded a file: ${file.name}. Please analyze it in the workspace.`);
    };

    reader.onerror = (err) => {
      console.error('[Upload] File read error:', err);
    };

    if (file.type.startsWith('image/') || file.type.startsWith('video/')) {
      reader.readAsDataURL(file);
    } else {
      reader.readAsText(file);
    }
  };

  const toggleSTT = () => {
    if (isRecordingSTT) {
      // Stop recording - set flag to prevent restart
      if (recognitionRef.current) {
        (recognitionRef.current as any).__shouldRestart = false;
        recognitionRef.current.stop();
        recognitionRef.current = null;
      }
      setIsRecordingSTT(false);
    } else {
      const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
      if (!SpeechRecognition) {
        toast.warning('Speech Recognition not supported in this browser.');
        return;
      }
      const recognition = new SpeechRecognition();
      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.lang = 'en-US';

      // Track final transcripts to avoid duplicates
      let finalTranscript = '';

      recognition.onresult = (event: any) => {
        let interimTranscript = '';

        // Process results - only add new final results
        for (let i = event.resultIndex; i < event.results.length; i++) {
          const result = event.results[i];
          if (result.isFinal) {
            finalTranscript += result[0].transcript + ' ';
          } else {
            interimTranscript += result[0].transcript;
          }
        }

        // Update voice text with final + interim (interim shown in grey in input)
        setVoiceText(finalTranscript + interimTranscript);
      };

      // Don't auto-close - only close when user manually stops
      // Use a flag on the recognition object to track if we should restart
      (recognition as any).__shouldRestart = true;

      recognition.onend = () => {
        // If still supposed to be recording, restart (handles browser auto-stop)
        if (recognitionRef.current && (recognitionRef.current as any).__shouldRestart) {
          try {
            recognition.start();
          } catch (e) {
            // Already started or other error
            console.log('[STT] Could not restart:', e);
            setIsRecordingSTT(false);
          }
        } else {
          setIsRecordingSTT(false);
        }
      };

      recognition.onerror = (event: any) => {
        console.error('[STT] Error:', event.error);
        if (event.error === 'aborted') {
          // User stopped - this is fine
          return;
        }
        // Prevent onend from restarting after a real error
        (recognition as any).__shouldRestart = false;
        recognitionRef.current = null;
        setIsRecordingSTT(false);
      };

      recognition.start();
      setIsRecordingSTT(true);
      setVoiceText(''); // Clear previous transcript
      recognitionRef.current = recognition;
    }
  };


  const deleteSession = (id: string) => {
    setSessions(prev => {
      const filtered = prev.filter(s => s.id !== id);
      if (filtered.length === 0) return [
        { id: generateConversationId(), name: "NEW_PROTOCOL", active: true, messages: [], settings: initialSettings }
      ];
      if (prev.find(s => s.id === id)?.active) filtered[0].active = true;
      return filtered;
    });
    // Sync delete to D1 (fire-and-forget)
    if (!isStudioMode && id !== '1') {
      sessionApiService.deleteSession(id).catch(() => { });
    }
  };

  const renameSession = (id: string, newName: string) => {
    setSessions(prev => prev.map(s =>
      s.id === id ? { ...s, name: newName } : s
    ));
    // Sync rename to D1 (fire-and-forget)
    if (!isStudioMode && id !== '1') {
      sessionApiService.renameSession(id, null, newName).catch(() => { });
    }
  };

  const handleApplyPreset = (type: string) => {
    const agentConfig = getAgentCatalog(type);
    const preset = agentConfig || NEURAL_PRESETS[type];
    if (!preset) return;
    const nextTemperature = agentConfig?.temperature ?? preset.temp;
    const nextAgentId = normalizeAgentId(agentConfig?.id || type);
    const nextAgentName = preset.label;
    const isSwitchingToDefault = nextAgentId === 'default';
    updateActiveSettings({
      ...activeSession.settings,
      agentId: nextAgentId,
      agentName: nextAgentName,
      // Keep customPrompt strictly for user's own optional instructions in default mode;
      // server-side strict prompts for default and all persona agents stay completely hidden.
      customPrompt: isSwitchingToDefault
        ? sanitizeClientCustomPrompt('default', activeSession.settings.customPrompt)
        : '',
      ...(typeof nextTemperature === 'number' ? { temperature: nextTemperature } : {}),
      ...(agentConfig?.provider ? { provider: agentConfig.provider } : {}),
      ...(agentConfig?.model ? { model: agentConfig.model } : {}),
    });
  };

  const createNewSession = () => {
    const id = generateConversationId();
    const newSession: ChatSession = {
      id, name: `PROTOCOL_LOG_${id.slice(-4)}`, active: true,
      messages: [{ id: `init-${id}`, sender: 'AGENT', text: 'Hi! How can I help you today?', timestamp: new Date().toLocaleTimeString() }],
      settings: initialSettings
    };
    setSessions(prev => prev.map(s => ({ ...s, active: false })).concat(newSession));
    // Sync create to D1 (fire-and-forget)
    if (!isStudioMode) {
      sessionApiService.createSession(null, {
        title: newSession.name,
        agentId: initialAgentId,
        settings: newSession.settings,
        localId: id,
        model: newSession.settings.model,
      }).catch(() => { });
    }
  };

  const selectSession = (id: string) => {
    setSessions(prev => prev.map(s => ({ ...s, active: s.id === id })));
    // Load virtual files for newly selected session (only for DB-synced sessions)
    if (isLoggedIn && id.startsWith('sess-')) {
      const userId = getUserId();
      if (userId) {
        sessionApiService.loadFiles(id, userId).then(data => {
          if (data.success && data.files) {
            setProjectFiles(data.files as Record<string, string>);
          } else {
            setProjectFiles({});
          }
        }).catch(() => { setProjectFiles({}); });
      }
    }
  };

  const updateActiveSettings = (settings: SettingsState) => {
    setSessions(prev => prev.map(s => s.active ? { ...s, settings } : s));
    savePersistedSettings(initialAgentId, settings);
  };

  const closeMapTab = (id: string) => {
    const remaining = mapTabs.filter(tab => tab.id !== id);
    setMapTabs(remaining);
    if (activeMapTabId === id) setActiveMapTabId(remaining[remaining.length - 1]?.id || null);
    if (remaining.length === 0) setIsMapPanelOpen(false);
  };

  return (
    <div className="text-gray-300 h-screen flex flex-col overflow-hidden relative selection:bg-green-500/30 selection:text-white font-mono" style={{ background: 'radial-gradient(circle at 20% 50%, rgba(74, 222, 128, 0.08) 0%, transparent 40%), radial-gradient(circle at 80% 20%, rgba(34, 211, 238, 0.08) 0%, transparent 40%), linear-gradient(135deg, #0A0A0A 0%, #111111 100%)' }}>
      <ToastContainer />
      <Overlay active={isOverlayActive} onActivate={() => setIsOverlayActive(false)} agentName={initialAgentName} />
      <div className={`flex flex-col h-full transition-opacity duration-300 ${isNavDrawerOpen ? 'opacity-0 pointer-events-none' : 'opacity-100'}`}>
        <Header
          onToggleLeft={() => toggleOuterPanel('left')}
          onToggleRight={() => toggleOuterPanel('right')}
          onToggleNav={() => toggleOuterPanel('nav')}
          onToggleFiles={() => toggleOuterPanel('files')}
          onToggleMap={() => {
            if (!isMapPanelOpen && mapTabs.length === 0) {
              const id = `map-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
              setMapTabs([{
                id,
                type: 'location',
                title: 'World map',
                locations: [],
                toolName: 'user',
                timestamp: new Date(),
              }]);
              setActiveMapTabId(id);
            }
            toggleOuterPanel('map');
          }}
          onToggleHelp={() => toggleOuterPanel('help')}
          onToggleInfo={() => toggleOuterPanel('info')}
          fileCount={Object.keys(projectFiles).length}
          onClear={() => {
            const active = sessions.find(s => s.active);
            setSessions(prev => prev.map(s => s.active ? { ...s, messages: [] } : s));
            // Sync clear to D1
            if (!isStudioMode && active && active.id !== '1') {
              sessionApiService.deleteAllMessages(active.id).catch(() => {});
            }
          }}
          onLock={() => {
            closeAllOuterPanels();
            notifyChatBoxClosePanels('lock');
            setIsOverlayActive(true);
          }}
          leftOpen={isLeftPanelOpen} rightOpen={isRightPanelOpen} helpOpen={isHelpPanelOpen}
          infoOpen={isInfoHubOpen}
          navOpen={isNavDrawerOpen} mapOpen={isMapPanelOpen}
        />
        <div className="flex-grow flex min-h-0 relative overflow-hidden z-10">
          {(isLeftPanelOpen || isRightPanelOpen || isHelpPanelOpen || isMapPanelOpen) && (
            <div className="absolute inset-0 bg-black/40 backdrop-blur-[2px] z-[50] transition-opacity animate-in fade-in duration-300" onClick={closeAllOuterPanels}></div>
          )}
          <Sidebar
            sessions={sessions}
            onSelect={selectSession}
            onCreate={createNewSession}
            onDelete={deleteSession}
            onRename={renameSession}
            isOpen={isLeftPanelOpen}
          />
          <ChatBox
            messages={activeSession.messages} isThinking={isThinking}
            isRecordingSTT={isRecordingSTT}
            onSend={handleSend} onFileUpload={handleFileUpload}
            onToggleSTT={toggleSTT}
            agentSettings={activeSession.settings} onUpdateSettings={updateActiveSettings}
            onStopGeneration={handleStopGeneration}
            onRegenerateResponse={handleRegenerateResponse}
            voiceText={voiceText}
            onClearVoiceText={() => setVoiceText('')}
            onEditMessage={(messageId: string, newContent: string) => {
              // Update local state
              setSessions(prev => prev.map(s =>
                s.active ? { ...s, messages: s.messages.map(m => m.id === messageId ? { ...m, text: newContent } : m) } : s
              ));
              // Sync edit to D1
              if (!isStudioMode && activeSession.id !== '1') {
                sessionApiService.updateMessage(activeSession.id, messageId, null, newContent).catch(() => {});
              }
            }}
            onPinChange={(pinnedIds: string[]) => {
              // Persist pinned message IDs to DB via session settings
              const userId = getUserId();
              if (userId && activeSession.id.startsWith('sess-')) {
                sessionApiService.updateSettings(activeSession.id, userId, { pinnedMessageIds: pinnedIds }).catch(() => {});
              }
            }}
            pinnedMessageIds={(activeSession.settings as any)?.pinnedMessageIds || []}
            activeSessionId={activeSession.id}
            totalSessionsCount={sessions.length}
          />
          <SettingsPanel
            settings={activeSession.settings}
            onChange={updateActiveSettings}
            onApplyPreset={handleApplyPreset}
            onReset={() => {
              clearPersistedSettings(initialAgentId);
              setSessions(prev => prev.map(s => s.active ? { ...s, settings: { ...initialSettings } } : s));
            }}
            isOpen={isRightPanelOpen}
          />
          <HelpPanel isOpen={isHelpPanelOpen} onClose={() => setIsHelpPanelOpen(false)} userEmail={undefined} userId={getUserId() || undefined} />
          <LegalInfoHub isOpen={isInfoHubOpen} onClose={() => setIsInfoHubOpen(false)} />
          <MapPanel
            isOpen={isMapPanelOpen}
            tabs={mapTabs}
            activeTabId={activeMapTabId}
            onClose={() => setIsMapPanelOpen(false)}
            onSelectTab={setActiveMapTabId}
            onCloseTab={closeMapTab}
          />
        </div>
        <Footer />
      </div>
      <NavigationDrawer
        isOpen={isNavDrawerOpen}
        onClose={() => setIsNavDrawerOpen(false)}
        currentSettings={activeSession.settings}
        onSettingsChange={updateActiveSettings}
        agentId={initialAgentId}
        agentName={initialAgentName}
        agentIcon={agentIcon}
        agentSpecialty={agentSpecialty}
        agentColor={agentColor}
        agentCategory={agentCategory}
        agentProvider={'openai'}
        agentModel={'gpt-4o'}
        agentFallbacks={[]}
        messages={activeSession.messages}
        sessions={sessions}
        onModuleSelect={(item: NavItem) => {
          // Canvas App — redirect to standalone Canvas Studio
          if (item.tool === 'canvas_app') {
            setIsNavDrawerOpen(false);
            window.open('https://mymickey.ai/canvas', '_blank');
            return;
          }

          let mode: WorkspaceMode = 'CHAT';
          if (item.tool === 'browser') mode = 'PORTAL';
          else if (item.tool === 'canvas') mode = 'CANVAS';
          updateActiveSettings({ ...activeSession.settings, activeTool: item.tool, workspaceMode: mode });
          setIsNavDrawerOpen(false);
        }} />

      <FilePanel
        files={projectFiles}
        isOpen={isFilePanelOpen}
        onClose={() => setIsFilePanelOpen(false)}
        onAddFile={(path, content) => {
          setProjectFiles(prev => ({ ...prev, [path]: content }));
        }}
        onDeleteFile={(path) => {
          setProjectFiles(prev => {
            const next = { ...prev };
            delete next[path];
            return next;
          });
          // Sync delete to DB
          const userId = getUserId();
          const active = sessions.find(s => s.active);
          if (userId && active && active.id.startsWith('sess-')) {
            sessionApiService.deleteFile(active.id, path, userId).catch(() => {});
          }
        }}
      />
    </div>
  );
};

export default App;
