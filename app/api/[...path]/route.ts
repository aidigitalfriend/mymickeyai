import { getCloudflareContext } from '@opennextjs/cloudflare';

export const dynamic = 'force-dynamic';

const SESSION_COOKIE = 'mymickey_session';
const DEFAULT_SESSION_TTL_SECONDS = 3600;
const MAX_JSON_BYTES = 2 * 1024 * 1024;
const TEXT_ENCODER = new TextEncoder();

type EnvMap = Record<string, unknown>;

interface CfProperties {
  country?: string;
  region?: string;
  regionCode?: string;
  city?: string;
  timezone?: string;
  asn?: number | string;
  asOrganization?: string;
  httpProtocol?: string;
}

interface RuntimeContext {
  env: EnvMap;
  cf?: CfProperties;
}

async function getRuntimeContext(): Promise<RuntimeContext> {
  try {
    const context = await getCloudflareContext({ async: true });
    return {
      env: (context.env ?? {}) as EnvMap,
      cf: context.cf as CfProperties | undefined,
    };
  } catch {
    return {
      env: {},
      cf: undefined,
    };
  }
}

function getEnv(env: EnvMap, name: string): string | undefined {
  const fromCf = env[name];
  if (typeof fromCf === 'string' && fromCf.trim().length > 0) return fromCf.trim();
  const fromProcess = typeof process !== 'undefined' ? process.env?.[name] : undefined;
  if (typeof fromProcess === 'string' && fromProcess.trim().length > 0) return fromProcess.trim();
  return undefined;
}

function envBaseUrl(env: EnvMap, name: string, fallback: string): string {
  return (getEnv(env, name) || fallback).replace(/\/+$/, '');
}

function getMaxUploadBytes(env: EnvMap): number {
  const mb = Math.max(1, Number(getEnv(env, 'NEXT_PUBLIC_MAX_FILE_SIZE')) || 10);
  return mb * 1024 * 1024;
}

function getSessionTtlSeconds(env: EnvMap): number {
  return Math.max(60, Number(getEnv(env, 'SESSION_TTL_SECONDS')) || DEFAULT_SESSION_TTL_SECONDS);
}

async function sha256Hex(bytes: Uint8Array): Promise<string> {
  const copied = new Uint8Array(bytes.byteLength);
  copied.set(bytes);
  const digest = await crypto.subtle.digest('SHA-256', copied.buffer);
  return Array.from(new Uint8Array(digest))
    .map(b => b.toString(16).padStart(2, '0'))
    .join('');
}

interface SessionIdentity {
  id: string;
  expiresAt: number;
}

interface StoredMessage {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  timestamp: number;
  isPinned: number;
  isSaved: number;
  metadata?: Record<string, unknown>;
}

interface StoredChatSession {
  id: string;
  name: string;
  agentId: string | null;
  createdAt: number;
  updatedAt: number;
  messages: StoredMessage[];
  files: Record<string, string>;
  settings?: Record<string, unknown>;
}

interface StoredFile {
  data: Uint8Array;
  contentType: string;
  filename: string;
  etag: string;
}

interface StoredMemoryRecord {
  userProfile: Record<string, unknown>;
  memories: Array<{ id: string; type: string; content: string; importance: number; createdAt: string }>;
  memoryEnabled: boolean;
}

interface StoredFeedbackRecord {
  liked: string[];
  disliked: string[];
}

interface SessionBrainState {
  sessions: Map<string, StoredChatSession>;
  artifacts: Map<string, Record<string, unknown>>;
  activeSessionId?: string;
}

interface ApiMetric {
  sessionId: string;
  status: number;
  durationMs: number;
  createdAt: number;
}

interface MemoryStore {
  brains: Map<string, SessionBrainState>;
  files: Map<string, StoredFile>;
  feedback: Map<string, StoredFeedbackRecord>;
  agentMemory: Map<string, StoredMemoryRecord>;
  studioStats: Map<string, Record<string, unknown>>;
  metrics: ApiMetric[];
}

const globalForStore = globalThis as unknown as { __mymickeyMemoryStore?: MemoryStore };
const memoryStore: MemoryStore = globalForStore.__mymickeyMemoryStore ?? {
  brains: new Map(),
  files: new Map(),
  feedback: new Map(),
  agentMemory: new Map(),
  studioStats: new Map(),
  metrics: [],
};
globalForStore.__mymickeyMemoryStore = memoryStore;
memoryStore.feedback ??= new Map();
memoryStore.agentMemory ??= new Map();
memoryStore.studioStats ??= new Map();

const SERVER_STARTED_AT = Date.now();

function getBrainState(identityId: string): SessionBrainState {
  let brain = memoryStore.brains.get(identityId);
  if (!brain) {
    brain = { sessions: new Map(), artifacts: new Map() };
    memoryStore.brains.set(identityId, brain);
  }
  return brain;
}

function getFeedbackRecord(identityId: string, userId: string): StoredFeedbackRecord {
  const key = `${identityId}:${userId}`;
  let record = memoryStore.feedback.get(key);
  if (!record) {
    record = { liked: [], disliked: [] };
    memoryStore.feedback.set(key, record);
  }
  return record;
}

function getMemoryRecord(identityId: string, userId: string, agentId: string): StoredMemoryRecord {
  const key = `${identityId}:${userId}:${agentId}`;
  let record = memoryStore.agentMemory.get(key);
  if (!record) {
    record = { userProfile: {}, memories: [], memoryEnabled: true };
    memoryStore.agentMemory.set(key, record);
  }
  return record;
}

function json(data: unknown, status = 200, headers?: HeadersInit): Response {
  const resultHeaders = new Headers(headers);
  resultHeaders.set('Content-Type', 'application/json; charset=utf-8');
  return new Response(JSON.stringify(data), { status, headers: resultHeaders });
}

function missingEnvResponse(keys: string[], message?: string): Response {
  return json(
    {
      success: false,
      status: 'MISSING_ENV',
      dataMode: 'missing_env',
      missingEnv: keys,
      error: message || `Missing required environment variable(s): ${keys.join(', ')}. Configure them in Cloudflare Dashboard.`,
    },
    503,
  );
}

function unavailableResponse(message: string, httpStatus = 502): Response {
  return json(
    {
      success: false,
      status: 'UNAVAILABLE',
      dataMode: 'unavailable',
      error: message,
    },
    httpStatus,
  );
}

function copySafeProperties(target: Record<string, unknown>, source: Record<string, unknown>): void {
  for (const [key, value] of Object.entries(source)) {
    if (key !== '__proto__' && key !== 'constructor' && key !== 'prototype') {
      target[key] = value;
    }
  }
}

function isSameOriginMutationAllowed(request: Request): boolean {
  if (!['POST', 'PUT', 'PATCH', 'DELETE'].includes(request.method)) return true;
  const origin = request.headers.get('origin');
  if (!origin) return true;
  try {
    const originHost = new URL(origin).host;
    const expectedHost = request.headers.get('x-forwarded-host') || request.headers.get('host') || new URL(request.url).host;
    return originHost === expectedHost;
  } catch {
    return false;
  }
}

function readIdentity(request: Request, env: EnvMap): { identity: SessionIdentity; isNew: boolean } {
  const cookieHeader = request.headers.get('cookie') || '';
  const match = cookieHeader
    .split(';')
    .map(item => item.trim())
    .find(item => item.startsWith(`${SESSION_COOKIE}=`));
  if (match) {
    const raw = decodeURIComponent(match.slice(SESSION_COOKIE.length + 1));
    const [id, expStr] = raw.split('.');
    const expiresAt = Number(expStr);
    if (id && /^[a-zA-Z0-9-]{8,128}$/.test(id) && Number.isSafeInteger(expiresAt) && expiresAt > Date.now()) {
      return { identity: { id, expiresAt }, isNew: false };
    }
  }
  const ttl = getSessionTtlSeconds(env);
  return {
    identity: { id: crypto.randomUUID(), expiresAt: Date.now() + ttl * 1000 },
    isNew: true,
  };
}

function withCookie(request: Request, response: Response, identity: SessionIdentity, isNew: boolean, env: EnvMap): Response {
  if (!isNew) return response;
  const ttl = getSessionTtlSeconds(env);
  const headers = new Headers(response.headers);
  const value = encodeURIComponent(`${identity.id}.${identity.expiresAt}`);
  const isHttps = new URL(request.url).protocol === 'https:';
  const attrs = isHttps ? 'HttpOnly; Secure; SameSite=Lax' : 'HttpOnly; SameSite=Lax';
  headers.append('Set-Cookie', `${SESSION_COOKIE}=${value}; Max-Age=${ttl}; Path=/; ${attrs}`);
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}

async function readJson(request: Request): Promise<Record<string, unknown>> {
  const text = await request.text();
  if (TEXT_ENCODER.encode(text).byteLength > MAX_JSON_BYTES) {
    throw json({ error: 'Request body is too large.' }, 413);
  }
  if (!text.trim()) return {};
  try {
    const parsed = JSON.parse(text);
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      return parsed as Record<string, unknown>;
    }
    throw json({ error: 'A JSON object request body is required.' }, 400);
  } catch (err) {
    if (err instanceof Response) throw err;
    throw json({ error: 'A valid JSON request body is required.' }, 400);
  }
}

interface AiMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

function parseMessages(input: Record<string, unknown>): AiMessage[] {
  const history = Array.isArray(input.conversationHistory) ? input.conversationHistory : [];
  const prompt = typeof input.message === 'string' ? input.message : '';
  if (!prompt.trim() || prompt.length > 100_000) {
    throw json({ error: 'A message between 1 and 100000 characters is required.' }, 400);
  }
  const settings = input.settings && typeof input.settings === 'object' ? (input.settings as Record<string, unknown>) : undefined;
  const system = settings?.systemPrompt || input.systemPrompt;
  const messages: AiMessage[] = [];
  if (typeof system === 'string' && system.trim()) {
    messages.push({ role: 'system', content: system.slice(0, 20_000) });
  }
  for (const message of history.slice(-40)) {
    if (
      message &&
      typeof message === 'object' &&
      ['user', 'assistant'].includes(String((message as Record<string, unknown>).role)) &&
      typeof (message as Record<string, unknown>).content === 'string'
    ) {
      const m = message as { role: 'user' | 'assistant'; content: string };
      messages.push({ role: m.role, content: m.content.slice(0, 100_000) });
    }
  }
  messages.push({ role: 'user', content: prompt });
  return messages;
}

async function callGeminiChat(
  env: EnvMap,
  apiKey: string,
  messages: AiMessage[],
  options: { model?: string; temperature?: number; maxTokens?: number },
): Promise<{ provider: 'gemini'; text: string } | null> {
  const model =
    options.model && options.model.startsWith('gemini')
      ? options.model
      : getEnv(env, 'GEMINI_CHAT_MODEL') || 'gemini-2.5-flash';
  const system = messages
    .filter(m => m.role === 'system')
    .map(m => m.content)
    .join('\n');
  const contents = messages
    .filter(m => m.role !== 'system')
    .map(m => ({ role: m.role === 'assistant' ? 'model' : 'user', parts: [{ text: m.content }] }));
  const body: Record<string, unknown> = {
    contents,
    generationConfig: {
      temperature: options.temperature ?? 0.7,
      maxOutputTokens: options.maxTokens ?? 2048,
    },
  };
  if (system) body.system_instruction = { parts: [{ text: system }] };
  const baseUrl = envBaseUrl(env, 'GEMINI_API_BASE_URL', 'https://generativelanguage.googleapis.com/v1beta');
  const response = await fetch(`${baseUrl}/models/${encodeURIComponent(model)}:generateContent`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
    body: JSON.stringify(body),
  });
  if (!response.ok) return null;
  const data = (await response.json()) as {
    candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
  };
  const text = data.candidates?.[0]?.content?.parts?.map(part => part.text || '').join('') || '';
  return text ? { provider: 'gemini', text } : null;
}

async function callOpenAiChat(
  env: EnvMap,
  apiKey: string,
  messages: AiMessage[],
  options: { model?: string; temperature?: number; maxTokens?: number },
): Promise<{ provider: 'openai'; text: string } | null> {
  const model =
    options.model && (options.model.startsWith('gpt-') || options.model.startsWith('o'))
      ? options.model
      : getEnv(env, 'OPENAI_CHAT_MODEL') || 'gpt-4o-mini';
  const openAiBaseUrl = envBaseUrl(env, 'OPENAI_API_BASE_URL', 'https://api.openai.com/v1');
  const response = await fetch(`${openAiBaseUrl}/chat/completions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` },
    body: JSON.stringify({
      model,
      messages,
      temperature: options.temperature ?? 0.7,
      max_tokens: options.maxTokens ?? 2048,
    }),
  });
  if (!response.ok) return null;
  const data = (await response.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
  };
  const text = data.choices?.[0]?.message?.content || '';
  return text ? { provider: 'openai', text } : null;
}

type UpstreamResult =
  | { ok: true; provider: 'gemini' | 'openai'; text: string }
  | { ok: false; status: 'MISSING_ENV' | 'UNAVAILABLE'; missingEnv?: string[]; error: string };

async function callUpstreamChat(
  env: EnvMap,
  messages: AiMessage[],
  options: { provider?: string; model?: string; temperature?: number; maxTokens?: number },
): Promise<UpstreamResult> {
  const geminiKey = getEnv(env, 'GEMINI_API_KEY');
  const openaiKey = getEnv(env, 'OPENAI_API_KEY');
  if (!geminiKey && !openaiKey) {
    return {
      ok: false,
      status: 'MISSING_ENV',
      missingEnv: ['OPENAI_API_KEY', 'GEMINI_API_KEY'],
      error: 'MISSING_ENV: Configure OPENAI_API_KEY or GEMINI_API_KEY in Cloudflare Dashboard.',
    };
  }

  const requested = String(options.provider || '').toLowerCase().trim();
  const order: Array<'gemini' | 'openai'> =
    requested === 'gemini' || requested === 'google' ? ['gemini', 'openai'] : ['openai', 'gemini'];

  for (const provider of order) {
    try {
      if (provider === 'gemini' && geminiKey) {
        const result = await callGeminiChat(env, geminiKey, messages, options);
        if (result) return { ok: true, ...result };
      }
      if (provider === 'openai' && openaiKey) {
        const result = await callOpenAiChat(env, openaiKey, messages, options);
        if (result) return { ok: true, ...result };
      }
    } catch {
      // Try next configured provider
    }
  }

  return {
    ok: false,
    status: 'UNAVAILABLE',
    error: 'UNAVAILABLE: Configured AI provider(s) did not return a valid response.',
  };
}

type ComposerMode = 'chat' | 'web-search' | 'deep-search' | 'thinking' | 'create-image' | 'create-video';

function normalizeComposerMode(body: Record<string, unknown>): ComposerMode {
  const raw = String(body.mode || body.activeTool || 'chat').toLowerCase().trim();
  if (raw === 'web-search' || raw === 'web_search') return 'web-search';
  if (raw === 'deep-search' || raw === 'deep_research') return 'deep-search';
  if (raw === 'thinking') return 'thinking';
  if (raw === 'create-image' || raw === 'image_gen') return 'create-image';
  if (raw === 'create-video' || raw === 'video_generate') return 'create-video';
  return 'chat';
}

interface SearchSourceItem {
  title: string;
  url: string;
  snippet: string;
  domain: string;
}

type SearchResult =
  | { ok: true; sources: SearchSourceItem[]; provider: 'tavily' | 'brave' | 'serper' }
  | { ok: false; status: 'MISSING_ENV' | 'UNAVAILABLE'; missingEnv?: string[]; error: string };

async function runLiveWebSearch(env: EnvMap, query: string, maxResults = 4): Promise<SearchResult> {
  const safeQuery = query.slice(0, 300).trim();
  if (!safeQuery) return { ok: false, status: 'UNAVAILABLE', error: 'A search query is required.' };

  const tavilyKey = getEnv(env, 'TAVILY_API_KEY');
  const braveKey = getEnv(env, 'BRAVE_SEARCH_API_KEY');
  const serperKey = getEnv(env, 'SERPER_API_KEY');

  if (!tavilyKey && !braveKey && !serperKey) {
    return {
      ok: false,
      status: 'MISSING_ENV',
      missingEnv: ['TAVILY_API_KEY', 'BRAVE_SEARCH_API_KEY', 'SERPER_API_KEY'],
      error: 'MISSING_ENV: Configure TAVILY_API_KEY, BRAVE_SEARCH_API_KEY, or SERPER_API_KEY in Cloudflare Dashboard.',
    };
  }

  if (tavilyKey) {
    try {
      const res = await fetch(`${envBaseUrl(env, 'TAVILY_API_BASE_URL', 'https://api.tavily.com')}/search`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ api_key: tavilyKey, query: safeQuery, max_results: maxResults }),
      });
      if (res.ok) {
        const data = (await res.json()) as { results?: Array<{ title?: string; url?: string; content?: string }> };
        const items = (data.results || [])
          .filter(r => typeof r.url === 'string' && /^https?:\/\//i.test(r.url))
          .slice(0, maxResults)
          .map(r => {
            let domain = 'web';
            try { domain = new URL(r.url!).hostname.replace(/^www\./, ''); } catch { domain = 'web'; }
            return {
              title: String(r.title || domain).slice(0, 120),
              url: r.url!,
              snippet: String(r.content || '').slice(0, 180),
              domain,
            };
          });
        if (items.length > 0) return { ok: true, sources: items, provider: 'tavily' };
      }
    } catch {
      // Try next provider
    }
  }

  if (braveKey) {
    try {
      const braveBaseUrl = envBaseUrl(env, 'BRAVE_SEARCH_API_BASE_URL', 'https://api.search.brave.com/res/v1');
      const res = await fetch(`${braveBaseUrl}/web/search?q=${encodeURIComponent(safeQuery)}&count=${maxResults}`, {
        headers: { 'X-Subscription-Token': braveKey, Accept: 'application/json' },
      });
      if (res.ok) {
        const data = (await res.json()) as {
          web?: { results?: Array<{ title?: string; url?: string; description?: string }> };
        };
        const items = (data.web?.results || [])
          .filter(r => typeof r.url === 'string' && /^https?:\/\//i.test(r.url))
          .slice(0, maxResults)
          .map(r => {
            let domain = 'web';
            try { domain = new URL(r.url!).hostname.replace(/^www\./, ''); } catch { domain = 'web'; }
            return {
              title: String(r.title || domain).slice(0, 120),
              url: r.url!,
              snippet: String(r.description || '').slice(0, 180),
              domain,
            };
          });
        if (items.length > 0) return { ok: true, sources: items, provider: 'brave' };
      }
    } catch {
      // Try next provider
    }
  }

  if (serperKey) {
    try {
      const res = await fetch(`${envBaseUrl(env, 'SERPER_API_BASE_URL', 'https://google.serper.dev')}/search`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-API-KEY': serperKey },
        body: JSON.stringify({ q: safeQuery, num: maxResults }),
      });
      if (res.ok) {
        const data = (await res.json()) as { organic?: Array<{ title?: string; link?: string; snippet?: string }> };
        const items = (data.organic || [])
          .filter(r => typeof r.link === 'string' && /^https?:\/\//i.test(r.link))
          .slice(0, maxResults)
          .map(r => {
            let domain = 'web';
            try { domain = new URL(r.link!).hostname.replace(/^www\./, ''); } catch { domain = 'web'; }
            return {
              title: String(r.title || domain).slice(0, 120),
              url: r.link!,
              snippet: String(r.snippet || '').slice(0, 180),
              domain,
            };
          });
        if (items.length > 0) return { ok: true, sources: items, provider: 'serper' };
      }
    } catch {
      // Fall through to unavailable
    }
  }

  return {
    ok: false,
    status: 'UNAVAILABLE',
    error: 'UNAVAILABLE: Search provider returned no results.',
  };
}

type ImageResult =
  | { ok: true; url: string; provider: 'openai' }
  | { ok: false; status: 'MISSING_ENV' | 'UNAVAILABLE'; missingEnv?: string[]; error: string };

async function generateLiveImage(env: EnvMap, prompt: string): Promise<ImageResult> {
  const openaiKey = getEnv(env, 'OPENAI_API_KEY');
  if (!openaiKey) {
    return {
      ok: false,
      status: 'MISSING_ENV',
      missingEnv: ['OPENAI_API_KEY'],
      error: 'MISSING_ENV: Configure OPENAI_API_KEY in Cloudflare Dashboard for live image generation.',
    };
  }
  try {
    const model = getEnv(env, 'OPENAI_IMAGE_MODEL') || 'gpt-image-1';
    const res = await fetch(`${envBaseUrl(env, 'OPENAI_API_BASE_URL', 'https://api.openai.com/v1')}/images/generations`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${openaiKey}` },
      body: JSON.stringify({ model, prompt: prompt.slice(0, 1000), n: 1, size: '1024x1024' }),
    });
    if (!res.ok) {
      return { ok: false, status: 'UNAVAILABLE', error: `UNAVAILABLE: Image API responded with status ${res.status}.` };
    }
    const data = (await res.json()) as { data?: Array<{ url?: string; b64_json?: string }> };
    const first = data.data?.[0];
    if (first?.url) return { ok: true, url: first.url, provider: 'openai' };
    if (first?.b64_json) return { ok: true, url: `data:image/png;base64,${first.b64_json}`, provider: 'openai' };
    return { ok: false, status: 'UNAVAILABLE', error: 'UNAVAILABLE: Image API returned an empty payload.' };
  } catch {
    return { ok: false, status: 'UNAVAILABLE', error: 'UNAVAILABLE: Image generation request failed.' };
  }
}

function buildSseStream(
  emitter: (send: (payload: Record<string, unknown>) => void) => Promise<void>,
  headers: Record<string, string>,
): Response {
  const body = new ReadableStream<Uint8Array>({
    async start(controller) {
      const send = (payload: Record<string, unknown>) => {
        controller.enqueue(TEXT_ENCODER.encode(`data: ${JSON.stringify(payload)}\n\n`));
      };
      try {
        await emitter(send);
        controller.enqueue(TEXT_ENCODER.encode('data: [DONE]\n\n'));
      } finally {
        controller.close();
      }
    },
  });
  return new Response(body, {
    headers: {
      'Content-Type': 'text/event-stream; charset=utf-8',
      'Cache-Control': 'no-cache',
      ...headers,
    },
  });
}

async function handleChat(request: Request, env: EnvMap, body: Record<string, unknown>): Promise<Response> {
  const startedAt = Date.now();
  const messages = parseMessages(body);
  const url = new URL(request.url);
  const mode = normalizeComposerMode(body);
  const wantsStream = body.stream === true || url.pathname.endsWith('-stream');
  const streamField: 'token' | 'delta' =
    url.pathname === '/api/studio/chat' || url.pathname === '/api/chat' ? 'delta' : 'token';
  const settings = body.settings && typeof body.settings === 'object' ? (body.settings as Record<string, unknown>) : undefined;
  const maxTokens = Math.max(1, Math.min(8192, Math.floor(Number(settings?.maxTokens || body.maxTokens) || 2048)));
  const rawTemp = Number(body.temperature ?? settings?.temperature);
  const temperature = Number.isFinite(rawTemp) ? rawTemp : 0.7;
  const requestedProvider = String(body.provider || settings?.provider || '');
  const requestedModel = String(body.model || settings?.model || '');
  const userPrompt = messages[messages.length - 1]?.content?.trim() || '';

  if (wantsStream && mode !== 'chat') {
    return buildSseStream(
      async send => {
        if (mode === 'web-search' || mode === 'deep-search') {
          send({ type: 'research_stage', stage: 'querying' });
          const searchResult = await runLiveWebSearch(env, userPrompt, mode === 'deep-search' ? 6 : 4);
          if (!searchResult.ok) {
            const dataMode = searchResult.status === 'MISSING_ENV' ? 'missing_env' : 'unavailable';
            send({ type: 'meta', dataMode, provider: 'unconfigured', mode, status: searchResult.status });
            send({ type: 'sources', sources: [] });
            send({ type: 'research_stage', stage: 'done' });
            send({ [streamField]: searchResult.error });
            return;
          }

          if (mode === 'deep-search') send({ type: 'research_stage', stage: 'analyzing' });
          send({ type: 'sources', sources: searchResult.sources });
          if (mode === 'deep-search') send({ type: 'research_stage', stage: 'synthesizing' });

          const context = searchResult.sources
            .map((s, i) => `[${i + 1}] ${s.title} (${s.url}): ${s.snippet}`)
            .join('\n');
          const promptPrefix =
            mode === 'deep-search'
              ? 'Write a structured Deep Research brief with Executive Summary, Key Findings, and Recommendations citing [1..N]:'
              : 'Answer using the web sources below and cite source numbers like [1]:';

          const upstream = await callUpstreamChat(
            env,
            [
              ...messages.slice(0, -1),
              { role: 'user', content: `${promptPrefix}\n\n${context}\n\nQuery: ${userPrompt}` },
            ],
            { provider: requestedProvider, model: requestedModel, temperature, maxTokens },
          );

          if (!upstream.ok) {
            const dataMode = upstream.status === 'MISSING_ENV' ? 'missing_env' : 'unavailable';
            send({ type: 'meta', dataMode, provider: 'unconfigured', mode, status: upstream.status });
            send({ type: 'research_stage', stage: 'done' });
            send({ [streamField]: upstream.error });
            return;
          }

          send({ type: 'meta', dataMode: 'live', provider: upstream.provider, mode });
          send({ type: 'research_stage', stage: 'done' });
          send({ [streamField]: upstream.text });
          return;
        }

        if (mode === 'thinking') {
          send({ type: 'thinking_step', step: 'Routing reasoning prompt to configured AI provider...' });
          const upstream = await callUpstreamChat(
            env,
            [
              {
                role: 'system',
                content: 'Analyze the request carefully step-by-step and return a clear, structured final response.',
              },
              ...messages,
            ],
            { provider: requestedProvider, model: requestedModel, temperature, maxTokens },
          );
          if (!upstream.ok) {
            const dataMode = upstream.status === 'MISSING_ENV' ? 'missing_env' : 'unavailable';
            send({ type: 'meta', dataMode, provider: 'unconfigured', mode, status: upstream.status });
            send({ [streamField]: upstream.error });
            return;
          }
          send({ type: 'meta', dataMode: 'live', provider: upstream.provider, mode });
          send({ [streamField]: upstream.text });
          return;
        }

        if (mode === 'create-image') {
          send({ type: 'media_progress', progress: 25, label: 'Submitting image request...' });
          const imageResult = await generateLiveImage(env, userPrompt);
          if (!imageResult.ok) {
            const dataMode = imageResult.status === 'MISSING_ENV' ? 'missing_env' : 'unavailable';
            send({ type: 'meta', dataMode, provider: 'unconfigured', mode, status: imageResult.status });
            send({ [streamField]: imageResult.error });
            return;
          }
          send({ type: 'media_progress', progress: 100, label: 'Complete' });
          send({ type: 'meta', dataMode: 'live', provider: imageResult.provider, mode });
          send({
            type: 'media',
            media: {
              kind: 'image',
              url: imageResult.url,
              prompt: userPrompt,
              alt: 'Generated Image',
              aspectRatio: '1:1',
            },
          });
          send({ [streamField]: `Generated image for: **"${userPrompt.slice(0, 140)}"**` });
          return;
        }

        if (mode === 'create-video') {
          const videoKey = getEnv(env, 'VIDEO_API_KEY');
          if (!videoKey) {
            send({ type: 'meta', dataMode: 'missing_env', provider: 'unconfigured', mode, status: 'MISSING_ENV' });
            send({ [streamField]: 'MISSING_ENV: Configure VIDEO_API_KEY in Cloudflare Dashboard to enable video generation.' });
            return;
          }
          send({ type: 'meta', dataMode: 'unavailable', provider: 'unconfigured', mode, status: 'UNAVAILABLE' });
          send({ [streamField]: 'UNAVAILABLE: Video provider endpoint is not yet connected for this deployment.' });
        }
      },
      { 'X-Mode': mode },
    );
  }

  const upstream = await callUpstreamChat(env, messages, {
    provider: requestedProvider,
    model: requestedModel,
    temperature,
    maxTokens,
  });

  if (!upstream.ok) {
    if (wantsStream) {
      const dataMode = upstream.status === 'MISSING_ENV' ? 'missing_env' : 'unavailable';
      return buildSseStream(
        async send => {
          send({ type: 'meta', dataMode, provider: 'unconfigured', mode, status: upstream.status });
          send({ [streamField]: upstream.error });
        },
        { 'X-Provider': 'unconfigured', 'X-Data-Mode': dataMode, 'X-Mode': mode },
      );
    }
    return upstream.status === 'MISSING_ENV'
      ? missingEnvResponse(upstream.missingEnv || ['OPENAI_API_KEY', 'GEMINI_API_KEY'], upstream.error)
      : unavailableResponse(upstream.error, 502);
  }

  if (wantsStream) {
    return buildSseStream(
      async send => {
        send({ type: 'meta', dataMode: 'live', provider: upstream.provider, mode });
        send({ [streamField]: upstream.text });
      },
      { 'X-Provider': upstream.provider, 'X-Data-Mode': 'live', 'X-Mode': mode },
    );
  }

  return json({
    response: upstream.text,
    ...(url.pathname === '/api/agent/chat' ? { message: upstream.text } : {}),
    provider: upstream.provider,
    dataMode: 'live',
    status: 'LIVE',
    mode,
    durationMs: Date.now() - startedAt,
    success: true,
  });
}

function handleArtifact(
  brain: SessionBrainState,
  key: string,
  field: string | null,
  entry: string | null,
  method: string,
  incoming?: Record<string, unknown>,
): Response {
  if (!key || key.length > 160) return json({ error: 'A valid artifact key is required' }, 400);
  if (method === 'GET') {
    const data = brain.artifacts.get(key) ?? {};
    if (!field) return json({ success: true, data });
    const value = data[field] as Record<string, unknown> | undefined;
    return json({ success: true, data: entry ? value?.[entry] : value || {} });
  }
  if (method !== 'PUT' && method !== 'POST' && method !== 'PATCH') {
    return json({ error: 'Method not allowed' }, 405);
  }
  const payload = incoming ?? {};
  const data: Record<string, unknown> = { ...(brain.artifacts.get(key) ?? {}) };
  if (field) {
    const target: Record<string, unknown> =
      data[field] && typeof data[field] === 'object' ? { ...(data[field] as Record<string, unknown>) } : {};
    if (entry) {
      if (entry === '__proto__' || entry === 'constructor' || entry === 'prototype') {
        return json({ error: 'Invalid preference key' }, 400);
      }
      if (field === 'agentThemes') target[entry] = payload.theme;
      else if (field === 'messageFeedback') target[entry] = payload.feedback;
      else target[entry] = payload;
    } else {
      copySafeProperties(target, payload);
    }
    data[field] = target;
  } else {
    copySafeProperties(data, payload);
  }
  brain.artifacts.set(key, data);
  return json({ success: true, data });
}

function safeHttpsPreview(rawUrl: string | null): Response {
  if (!rawUrl) return json({ success: false, error: 'URL is required.' }, 400);
  try {
    const parsed = new URL(rawUrl);
    if ((parsed.protocol !== 'https:' && parsed.protocol !== 'http:') || parsed.username || parsed.password) {
      return json({ success: false, error: 'Only public HTTP(S) URLs are accepted.' }, 400);
    }
    return json({
      success: true,
      url: parsed.href,
      title: parsed.hostname,
      description: '',
      image: '',
      data: {
        title: parsed.hostname,
        description: '',
        image: '',
        siteName: parsed.hostname,
        favicon: '',
        domain: parsed.hostname,
      },
    });
  } catch {
    return json({ success: false, error: 'A valid URL is required.' }, 400);
  }
}

async function handleApi(request: Request, identity: SessionIdentity, runtime: RuntimeContext): Promise<Response> {
  const { env, cf } = runtime;
  const url = new URL(request.url);
  const path = url.pathname;
  const brain = getBrainState(identity.id);
  const maxUploadBytes = getMaxUploadBytes(env);

  if (path === '/api/visitor-intelligence' && request.method === 'GET') {
    const forwardedIp =
      request.headers.get('cf-connecting-ip') ||
      request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
      null;
    const countryCode = cf?.country || request.headers.get('cf-ipcountry') || null;
    const region = cf?.region || request.headers.get('cf-region') || null;
    const regionCode = cf?.regionCode || request.headers.get('cf-region-code') || null;
    const city = cf?.city || request.headers.get('cf-ipcity') || null;
    const timezone = cf?.timezone || request.headers.get('cf-timezone') || null;
    const asn = cf?.asn ?? null;
    const isp = cf?.asOrganization || null;
    const httpProtocol = cf?.httpProtocol || null;
    const hasEdgeData = Boolean(forwardedIp || countryCode || city);
    return json({
      status: hasEdgeData ? 'LIVE' : 'UNAVAILABLE',
      ip: forwardedIp,
      ipVersion: forwardedIp ? (forwardedIp.includes(':') ? 'IPv6' : 'IPv4') : null,
      countryCode,
      region,
      regionCode,
      city,
      timezone,
      asn,
      isp,
      httpProtocol,
      secure: url.protocol === 'https:',
    });
  }

  if (path === '/api/auth/session' && request.method === 'GET') {
    return json({
      success: true,
      authenticated: true,
      user: { id: identity.id, name: 'Guest', email: null, role: 'guest' },
      expiresAt: identity.expiresAt,
    });
  }

  if (path === '/api/health' || path === '/api/status') {
    const since = Date.now() - 24 * 60 * 60 * 1000;
    const recent = memoryStore.metrics.filter(m => m.createdAt >= since);
    const totalRequests = recent.length;
    const errorCount = recent.filter(m => m.status >= 400).length;
    const avgResponseMs = totalRequests
      ? Math.round((recent.reduce((sum, m) => sum + m.durationMs, 0) / totalRequests) * 100) / 100
      : 0;
    const geminiKey = Boolean(getEnv(env, 'GEMINI_API_KEY'));
    const openaiKey = Boolean(getEnv(env, 'OPENAI_API_KEY'));
    const provider = geminiKey ? 'gemini' : openaiKey ? 'openai' : 'unconfigured';
    return json({
      success: true,
      status: geminiKey || openaiKey ? 'ok' : 'MISSING_ENV',
      envStatus: {
        OPENAI_API_KEY: openaiKey,
        GEMINI_API_KEY: geminiKey,
        TAVILY_API_KEY: Boolean(getEnv(env, 'TAVILY_API_KEY')),
        BRAVE_SEARCH_API_KEY: Boolean(getEnv(env, 'BRAVE_SEARCH_API_KEY')),
        SERPER_API_KEY: Boolean(getEnv(env, 'SERPER_API_KEY')),
        VIRUSTOTAL_API_KEY: Boolean(getEnv(env, 'VIRUSTOTAL_API_KEY')),
        ABUSEIPDB_API_KEY: Boolean(getEnv(env, 'ABUSEIPDB_API_KEY')),
        IPINFO_TOKEN: Boolean(getEnv(env, 'IPINFO_TOKEN')),
        BINLIST_API_KEY: Boolean(getEnv(env, 'BINLIST_API_KEY')),
        VIDEO_API_KEY: Boolean(getEnv(env, 'VIDEO_API_KEY')),
      },
      provider,
      uptime: Math.floor((Date.now() - SERVER_STARTED_AT) / 1000),
      metrics: {
        avgResponseMs,
        errorRate: totalRequests ? Math.round(((100 * errorCount) / totalRequests) * 100) / 100 : 0,
        totalRequests,
      },
    });
  }

  if (path === '/api/status/analytics' && request.method === 'GET') {
    const since = Date.now() - 24 * 60 * 60 * 1000;
    const recent = memoryStore.metrics.filter(m => m.createdAt >= since);
    const totalRequests = recent.length;
    const successCount = recent.filter(m => m.status < 400).length;
    const avgResponseTime = totalRequests
      ? Math.round((recent.reduce((sum, m) => sum + m.durationMs, 0) / totalRequests) * 100) / 100
      : 0;
    const activeUsers = new Set(recent.map(m => m.sessionId)).size;
    return json({
      overview: {
        totalRequests,
        successRate: totalRequests ? Math.round(((100 * successCount) / totalRequests) * 100) / 100 : 0,
        avgResponseTime,
        activeUsers,
      },
    });
  }

  // Studio feedback (/api/studio/feedback)
  if (path === '/api/studio/feedback') {
    if (request.method === 'GET') {
      const userId = url.searchParams.get('userId') || identity.id;
      const record = getFeedbackRecord(identity.id, userId);
      return json({ success: true, liked: record.liked, disliked: record.disliked });
    }
    if (request.method === 'POST') {
      const body = await readJson(request);
      const userId = typeof body.userId === 'string' && body.userId ? body.userId : identity.id;
      const messageId = typeof body.messageId === 'string' ? body.messageId : '';
      const type = body.type;
      if (messageId) {
        const record = getFeedbackRecord(identity.id, userId);
        record.liked = record.liked.filter(id => id !== messageId);
        record.disliked = record.disliked.filter(id => id !== messageId);
        if (type === 'like') record.liked.push(messageId);
        else if (type === 'dislike') record.disliked.push(messageId);
      }
      return json({ success: true });
    }
    return json({ error: 'Method not allowed' }, 405);
  }

  // Studio stats (/api/studio/stats and /api/studio/stats/:sessionId)
  if (path === '/api/studio/stats' && request.method === 'POST') {
    const body = await readJson(request);
    if (typeof body.sessionId === 'string' && body.sessionId) {
      memoryStore.studioStats.set(`${identity.id}:${body.sessionId}`, body);
    }
    return json({ success: true });
  }
  const studioStatsMatch = path.match(/^\/api\/studio\/stats\/([^/]+)$/);
  if (studioStatsMatch && request.method === 'GET') {
    const sessionId = decodeURIComponent(studioStatsMatch[1]);
    const stats = memoryStore.studioStats.get(`${identity.id}:${sessionId}`);
    return json({ success: true, stats });
  }

  // Agent memory (/api/agents/memory/:userId/:agentId[/profile|/learn|/add])
  const memoryMatch = path.match(/^\/api\/agents\/memory\/([^/]+)\/([^/]+)(?:\/(profile|learn|add))?$/);
  if (memoryMatch) {
    const userId = decodeURIComponent(memoryMatch[1]);
    const agentId = decodeURIComponent(memoryMatch[2]);
    const action = memoryMatch[3];
    const record = getMemoryRecord(identity.id, userId, agentId);

    if (!action && request.method === 'GET') {
      return json({
        success: true,
        data: {
          userProfile: record.userProfile,
          memories: record.memories,
          memoryEnabled: record.memoryEnabled,
        },
      });
    }
    if (!action && request.method === 'DELETE') {
      record.memories = [];
      return json({ success: true });
    }
    if (action === 'profile' && request.method === 'POST') {
      const body = await readJson(request);
      const updates = body.updates && typeof body.updates === 'object' ? (body.updates as Record<string, unknown>) : {};
      if (typeof updates._memoryEnabled === 'boolean') {
        record.memoryEnabled = updates._memoryEnabled;
      }
      const profileUpdates = { ...updates };
      delete profileUpdates._memoryEnabled;
      copySafeProperties(record.userProfile, profileUpdates);
      return json({ success: true });
    }
    if (action === 'add' && request.method === 'POST') {
      const body = await readJson(request);
      if (typeof body.content === 'string' && body.content.trim()) {
        record.memories.push({
          id: crypto.randomUUID(),
          type: typeof body.type === 'string' ? body.type : 'note',
          content: body.content.trim().slice(0, 2000),
          importance: typeof body.importance === 'number' ? body.importance : 5,
          createdAt: new Date().toISOString(),
        });
      }
      return json({ success: true });
    }
    if (action === 'learn' && request.method === 'POST') {
      return json({ success: true });
    }
    return json({ error: 'Method not allowed' }, 405);
  }

  // Link preview endpoints
  if ((path === '/api/og-preview' || path === '/api/agents/tools/link-preview') && request.method === 'GET') {
    return safeHttpsPreview(url.searchParams.get('url'));
  }

  // Support bug report
  if (path === '/api/support/bug-report' && request.method === 'POST') {
    const body = await readJson(request);
    const ticketId = crypto.randomUUID();
    return handleArtifact(brain, `bug-${ticketId}`, null, null, 'PUT', {
      ...body,
      ticketId,
      createdAt: new Date().toISOString(),
    });
  }

  // AI chat endpoints (Gemini & OpenAI via Cloudflare env bindings)
  if (
    path === '/api/chat' ||
    path === '/api/agent/chat-stream' ||
    path === '/api/agent/chat' ||
    path === '/api/studio/chat' ||
    /^\/api\/agent\/[^/]+\/(chat|code|images|search)-stream$/.test(path)
  ) {
    if (request.method !== 'POST') return json({ error: 'Method not allowed' }, 405);
    return handleChat(request, env, await readJson(request));
  }

  // OpenAI Realtime voice session token
  if (/^\/api\/agent\/[^/]+\/realtime\/token$/.test(path) && request.method === 'POST') {
    const openaiKey = getEnv(env, 'OPENAI_API_KEY');
    if (!openaiKey) {
      return missingEnvResponse(['OPENAI_API_KEY'], 'OPENAI_API_KEY is required for live realtime voice sessions.');
    }
    const body = await readJson(request);
    const instructions =
      typeof body.systemPrompt === 'string'
        ? body.systemPrompt.slice(0, 20_000)
        : 'You are a helpful conversational assistant.';
    const openAiBaseUrl = envBaseUrl(env, 'OPENAI_API_BASE_URL', 'https://api.openai.com/v1');
    const upstream = await fetch(`${openAiBaseUrl}/realtime/client_secrets`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${openaiKey}` },
      body: JSON.stringify({
        session: {
          type: 'realtime',
          model: 'gpt-realtime',
          instructions,
          audio: { output: { voice: 'alloy' } },
        },
      }),
    });
    if (!upstream.ok) {
      return unavailableResponse(`Realtime token request failed with status ${upstream.status}.`, 502);
    }
    const result = (await upstream.json()) as {
      value?: string;
      client_secret?: { value?: string };
      model?: string;
      session?: { model?: string };
    };
    const token = result.value || result.client_secret?.value;
    if (!token) {
      return unavailableResponse('Realtime token endpoint returned an empty token.', 502);
    }
    const model = result.session?.model || result.model || 'gpt-realtime';
    const wsBaseUrl = openAiBaseUrl.startsWith('https://') ? openAiBaseUrl.replace(/^https:/, 'wss:') : openAiBaseUrl;
    return json({ mode: 'live', status: 'LIVE', token, wsUrl: `${wsBaseUrl}/realtime?model=${encodeURIComponent(model)}` });
  }

  // OpenAI TTS endpoint
  if (path === '/api/tts' && request.method === 'POST') {
    const openaiKey = getEnv(env, 'OPENAI_API_KEY');
    if (!openaiKey) {
      return missingEnvResponse(['OPENAI_API_KEY'], 'OPENAI_API_KEY is required for server TTS.');
    }
    const body = await readJson(request);
    const text = typeof body.text === 'string' ? body.text.trim().slice(0, 5000) : '';
    if (!text) return json({ error: 'Text is required.' }, 400);
    const upstream = await fetch(`${envBaseUrl(env, 'OPENAI_API_BASE_URL', 'https://api.openai.com/v1')}/audio/speech`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${openaiKey}` },
      body: JSON.stringify({ model: 'gpt-4o-mini-tts', input: text, voice: 'alloy', response_format: 'mp3' }),
    });
    if (!upstream.ok || !upstream.body) {
      return unavailableResponse(`TTS provider returned status ${upstream.status}.`, 502);
    }
    return new Response(upstream.body, {
      headers: {
        'Content-Type': upstream.headers.get('content-type') || 'audio/mpeg',
        'Cache-Control': 'private, no-store',
      },
    });
  }

  // Per-agent web search endpoint
  if (/^\/api\/agent\/[^/]+\/search$/.test(path) && request.method === 'POST') {
    const body = await readJson(request);
    const query = typeof body.query === 'string' ? body.query : typeof body.message === 'string' ? body.message : '';
    const searchResult = await runLiveWebSearch(env, query, 5);
    if (!searchResult.ok) {
      return searchResult.status === 'MISSING_ENV'
        ? missingEnvResponse(searchResult.missingEnv || [], searchResult.error)
        : unavailableResponse(searchResult.error, 502);
    }
    const context = searchResult.sources.map((s, i) => `[${i + 1}] ${s.title} (${s.url}): ${s.snippet}`).join('\n');
    const summaryRes = await callUpstreamChat(
      env,
      [{ role: 'user', content: `Summarize these web results for "${query}" with [1..N] citations:\n\n${context}` }],
      { maxTokens: 600, temperature: 0.4 },
    );
    return json({
      success: true,
      status: 'LIVE',
      provider: searchResult.provider,
      sources: searchResult.sources,
      summary: summaryRes.ok ? summaryRes.text : null,
      aiStatus: summaryRes.ok ? 'LIVE' : summaryRes.status,
    });
  }

  if (path === '/api/media/generate-image' && request.method === 'POST') {
    const body = await readJson(request);
    const prompt = typeof body.prompt === 'string' ? body.prompt.trim().slice(0, 1000) : '';
    if (!prompt) return json({ error: 'A prompt is required.' }, 400);
    const imageResult = await generateLiveImage(env, prompt);
    if (!imageResult.ok) {
      return imageResult.status === 'MISSING_ENV'
        ? missingEnvResponse(imageResult.missingEnv || ['OPENAI_API_KEY'], imageResult.error)
        : unavailableResponse(imageResult.error, 502);
    }
    return json({ success: true, mode: 'live', status: 'LIVE', provider: imageResult.provider, imageUrl: imageResult.url });
  }

  if (path === '/api/audio/transcribe' && request.method === 'POST') {
    const openaiKey = getEnv(env, 'OPENAI_API_KEY');
    if (!openaiKey) {
      return missingEnvResponse(['OPENAI_API_KEY'], 'OPENAI_API_KEY is required for audio transcription.');
    }
    const contentType = request.headers.get('content-type') || '';
    if (!contentType.includes('multipart/form-data')) {
      return json({ error: 'multipart/form-data with an audio file is required.' }, 400);
    }
    const incomingForm = await request.formData();
    const audioFile = incomingForm.get('file') || incomingForm.get('audio');
    if (!(audioFile instanceof File)) {
      return json({ error: 'An audio file field is required.' }, 400);
    }
    const form = new FormData();
    form.append('file', audioFile, audioFile.name || 'audio.webm');
    form.append('model', 'whisper-1');
    const upstream = await fetch(`${envBaseUrl(env, 'OPENAI_API_BASE_URL', 'https://api.openai.com/v1')}/audio/transcriptions`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${openaiKey}` },
      body: form,
    });
    if (!upstream.ok) {
      return unavailableResponse(`Transcription provider returned status ${upstream.status}.`, 502);
    }
    const data = (await upstream.json()) as { text?: string };
    return json({ success: true, mode: 'live', status: 'LIVE', result: { text: data.text || '' } });
  }

  // Uploads (in-memory session-scoped until R2 binding is attached)
  if (path === '/api/uploads/presign' && request.method === 'POST') {
    const body = await readJson(request);
    const filename = typeof body.filename === 'string' ? body.filename.slice(0, 200) : 'upload';
    const size = Number(body.size);
    if (!Number.isSafeInteger(size) || size < 0 || size > maxUploadBytes) {
      return json({ message: `Invalid file size. Maximum upload is ${Math.floor(maxUploadBytes / (1024 * 1024))} MB.` }, 400);
    }
    const id = crypto.randomUUID();
    const base = url.origin;
    return json({
      uploadUrl: `${base}/api/uploads/upload/${id}`,
      fileUrl: `${base}/api/uploads/file/${id}`,
      fileId: id,
      filename,
    });
  }

  const uploadPut = path.match(/^\/api\/uploads\/upload\/([a-zA-Z0-9_-]{1,120})$/);
  if (uploadPut && request.method === 'PUT') {
    const buffer = new Uint8Array(await request.arrayBuffer());
    if (buffer.byteLength > maxUploadBytes) {
      return json({ error: `File exceeds the ${Math.floor(maxUploadBytes / (1024 * 1024))} MB upload limit.` }, 413);
    }
    const fileId = decodeURIComponent(uploadPut[1]);
    const digest = await sha256Hex(buffer);
    memoryStore.files.set(`sessions/${identity.id}/${fileId}`, {
      data: buffer,
      contentType: request.headers.get('content-type') || 'application/octet-stream',
      filename: fileId,
      etag: `"${digest.slice(0, 32)}"`,
    });
    return json({ success: true });
  }

  const uploadGet = path.match(/^\/api\/uploads\/file\/([a-zA-Z0-9_-]{1,120})$/);
  if ((uploadGet || path === '/api/agents/files/download') && request.method === 'GET') {
    const fileId = uploadGet
      ? decodeURIComponent(uploadGet[1])
      : url.searchParams.get('fileId') || url.searchParams.get('id');
    if (!fileId || !/^[a-zA-Z0-9_-]{1,120}$/.test(fileId)) {
      return json({ error: 'A valid file ID is required.' }, 400);
    }
    const stored = memoryStore.files.get(`sessions/${identity.id}/${fileId}`);
    if (!stored) return json({ error: 'File not found.' }, 404);
    const headers = new Headers({
      'Content-Type': stored.contentType,
      ETag: stored.etag,
      'Cache-Control': 'private, no-store',
      'X-Content-Type-Options': 'nosniff',
    });
    if (/^(text\/html|text\/css|text\/javascript|application\/javascript|image\/svg\+xml)$/i.test(stored.contentType)) {
      headers.set('Content-Disposition', 'attachment; filename="download"');
    }
    const blob = new Blob([new Uint8Array(stored.data)], { type: stored.contentType });
    return new Response(blob, { headers });
  }

  if (path === '/api/uploads/proxy-download') {
    return json({ error: 'Remote URL proxying is disabled to prevent server-side request forgery.' }, 403);
  }

  // Chat sessions (/api/chat/sessions*)
  if (path === '/api/chat/sessions' && request.method === 'GET') {
    const agentId = url.searchParams.get('agentId');
    const sessions = Array.from(brain.sessions.values())
      .filter(s => !agentId || s.agentId === agentId)
      .sort((a, b) => b.updatedAt - a.updatedAt)
      .map(s => ({
        id: s.id,
        name: s.name,
        agentId: s.agentId,
        updatedAt: s.updatedAt,
        messageCount: s.messages.length,
      }));
    return json({ success: true, sessions });
  }

  if (path === '/api/chat/sessions' && request.method === 'POST') {
    const input = await readJson(request);
    const id = `session-${crypto.randomUUID()}`;
    const now = Date.now();
    const name = typeof input.name === 'string' && input.name.trim() ? input.name.trim().slice(0, 120) : 'New Chat';
    const agentId = typeof input.agentId === 'string' ? input.agentId.slice(0, 100) : null;
    brain.sessions.set(id, { id, name, agentId, createdAt: now, updatedAt: now, messages: [], files: {} });
    return json({ success: true, session: { id, name, updatedAt: now } });
  }

  const chatSessionMatch = path.match(/^\/api\/chat\/sessions\/([^/]+)(?:\/(messages))?$/);
  if (chatSessionMatch) {
    const id = decodeURIComponent(chatSessionMatch[1]);
    const suffix = chatSessionMatch[2];
    const existing = brain.sessions.get(id);

    if (request.method === 'GET') {
      if (!existing) return json({ success: false, error: 'Session not found' }, 404);
      return json({
        success: true,
        session: {
          id: existing.id,
          name: existing.name,
          createdAt: existing.createdAt,
          updatedAt: existing.updatedAt,
          messages: existing.messages,
        },
      });
    }
    if (request.method === 'DELETE') {
      brain.sessions.delete(id);
      return json({ success: true });
    }
    if (request.method === 'PUT') {
      const input = await readJson(request);
      const name = typeof input.title === 'string' ? input.title.trim().slice(0, 120) : '';
      if (!name) return json({ error: 'A non-empty title is required' }, 400);
      if (existing) {
        existing.name = name;
        existing.updatedAt = Date.now();
      }
      return json({ success: true });
    }
    if (request.method === 'POST') {
      const input = await readJson(request);
      const incomingMessages = suffix === 'messages' ? input.messages : [input];
      if (!Array.isArray(incomingMessages) || incomingMessages.length > 100) {
        return json({ error: 'Invalid message batch' }, 400);
      }
      const now = Date.now();
      let session = existing;
      if (!session) {
        session = { id, name: 'New Chat', agentId: null, createdAt: now, updatedAt: now, messages: [], files: {} };
        brain.sessions.set(id, session);
      }
      const saved: Array<{ id: string }> = [];
      for (const message of incomingMessages) {
        if (!message || typeof message !== 'object') {
          return json({ error: 'Invalid message payload' }, 400);
        }
        const m = message as Record<string, unknown>;
        if (!['user', 'assistant', 'system'].includes(String(m.role)) || typeof m.content !== 'string') {
          return json({ error: 'Invalid message payload' }, 400);
        }
        const messageId = crypto.randomUUID();
        session.messages.push({
          id: messageId,
          role: m.role as 'user' | 'assistant' | 'system',
          content: m.content.slice(0, 100_000),
          timestamp: now,
          isPinned: 0,
          isSaved: 0,
          metadata: m.metadata && typeof m.metadata === 'object' ? (m.metadata as Record<string, unknown>) : undefined,
        });
        saved.push({ id: messageId });
      }
      session.updatedAt = now;
      return json({ success: true, messages: saved });
    }
    return json({ error: 'Method not allowed' }, 405);
  }

  const pinMatch = path.match(/^\/api\/chat\/messages\/([^/]+)\/(pin|save)$/);
  if (pinMatch && ['PATCH', 'POST'].includes(request.method)) {
    const messageId = decodeURIComponent(pinMatch[1]);
    const field = pinMatch[2] === 'pin' ? 'isPinned' : 'isSaved';
    for (const session of brain.sessions.values()) {
      const message = session.messages.find(m => m.id === messageId);
      if (message) {
        message[field] = message[field] ? 0 : 1;
        break;
      }
    }
    return json({ success: true });
  }

  // Session API routes (/api/sessions/*)
  if (path === '/api/sessions/load' && request.method === 'GET') {
    const agentId = url.searchParams.get('agentId');
    const sessions = Array.from(brain.sessions.values())
      .filter(s => !agentId || s.agentId === agentId)
      .sort((a, b) => b.updatedAt - a.updatedAt);
    return json({ success: true, sessions, activeSessionId: brain.activeSessionId });
  }
  if (path === '/api/sessions/active' && request.method === 'PUT') {
    const body = await readJson(request);
    if (typeof body.sessionId === 'string') brain.activeSessionId = body.sessionId;
    return json({ success: true });
  }
  if (path === '/api/sessions' && request.method === 'POST') {
    const body = await readJson(request);
    const id = typeof body.localId === 'string' && body.localId ? body.localId : `session-${crypto.randomUUID()}`;
    const now = Date.now();
    brain.sessions.set(id, {
      id,
      name: typeof body.title === 'string' && body.title.trim() ? body.title.trim() : 'New Chat',
      agentId: typeof body.agentId === 'string' ? body.agentId : null,
      createdAt: now,
      updatedAt: now,
      messages: [],
      files: {},
      settings: body.settings && typeof body.settings === 'object' ? (body.settings as Record<string, unknown>) : undefined,
    });
    return json({ success: true, id });
  }
  const legacySessionMatch = path.match(/^\/api\/sessions\/([^/]+)(?:\/(files|messages|settings)(?:\/([^/]+))?)?$/);
  if (legacySessionMatch) {
    const id = decodeURIComponent(legacySessionMatch[1]);
    const sub = legacySessionMatch[2];
    const subId = legacySessionMatch[3] ? decodeURIComponent(legacySessionMatch[3]) : undefined;
    const session = brain.sessions.get(id);
    if (!sub) {
      if (request.method === 'DELETE') {
        brain.sessions.delete(id);
        return json({ success: true });
      }
      if (request.method === 'PUT') {
        const body = await readJson(request);
        if (session && typeof body.title === 'string') {
          session.name = body.title;
          session.updatedAt = Date.now();
        }
        return json({ success: true });
      }
    } else if (sub === 'files') {
      if (request.method === 'GET') return json({ success: true, files: session?.files ?? {} });
      if (request.method === 'POST') {
        const body = await readJson(request);
        if (session && body.files && typeof body.files === 'object') {
          const nextFiles = { ...session.files };
          copySafeProperties(nextFiles as Record<string, unknown>, body.files as Record<string, unknown>);
          session.files = nextFiles;
        }
        return json({ success: true });
      }
      if (request.method === 'DELETE' && subId && session) {
        delete session.files[subId];
        return json({ success: true });
      }
    } else if (sub === 'messages') {
      if (request.method === 'DELETE' && !subId) {
        if (session) session.messages = [];
        return json({ success: true });
      }
      if (request.method === 'DELETE' && subId) {
        if (session) session.messages = session.messages.filter(m => m.id !== subId);
        return json({ success: true });
      }
      if (request.method === 'PUT' && subId) {
        const body = await readJson(request);
        const msg = session?.messages.find(m => m.id === subId);
        if (msg && typeof body.content === 'string') msg.content = body.content;
        return json({ success: true });
      }
    } else if (sub === 'settings' && request.method === 'PUT') {
      const body = await readJson(request);
      if (session && body.settings && typeof body.settings === 'object') {
        const nextSettings = { ...(session.settings ?? {}) };
        copySafeProperties(nextSettings, body.settings as Record<string, unknown>);
        session.settings = nextSettings;
      }
      return json({ success: true });
    }
  }

  // User preferences & memory
  if (path === '/api/user/preferences') {
    const body = request.method === 'GET' ? undefined : await readJson(request);
    return handleArtifact(brain, 'preferences', null, null, request.method, body);
  }
  const prefRoute = path.match(/^\/api\/user\/preferences\/(ui-flags|message-feedback|agent-settings\/([^/]+)|agent-theme\/([^/]+))$/);
  if (prefRoute) {
    const body = request.method === 'GET' ? undefined : await readJson(request);
    const field =
      prefRoute[1] === 'ui-flags'
        ? 'uiFlags'
        : prefRoute[1] === 'message-feedback'
          ? 'messageFeedback'
          : prefRoute[2]
            ? 'agentSettings'
            : 'agentThemes';
    const entry =
      field === 'agentSettings'
        ? decodeURIComponent(prefRoute[2])
        : field === 'agentThemes'
          ? decodeURIComponent(prefRoute[3] || '')
          : field === 'messageFeedback' && typeof body?.messageId === 'string'
            ? body.messageId
            : null;
    const value =
      field === 'messageFeedback'
        ? { feedback: body?.feedback }
        : field === 'agentThemes'
          ? { theme: body?.theme }
          : body;
    return handleArtifact(brain, 'preferences', field, entry, request.method, value);
  }
  if (path === '/api/user/memory') {
    const body = request.method === 'GET' ? undefined : await readJson(request);
    return handleArtifact(brain, 'memory', null, null, request.method, body);
  }
  if (path === '/api/live-support/ticket' && request.method === 'POST') {
    const body = await readJson(request);
    const ticketId = crypto.randomUUID();
    return handleArtifact(brain, `ticket-${ticketId}`, null, null, 'PUT', {
      ...body,
      createdAt: new Date().toISOString(),
    });
  }

  // Tools endpoints (/api/tools/*) — real upstream calls or honest MISSING_ENV / UNAVAILABLE
  if (path.startsWith('/api/tools/')) {
    const validDomainRe = /^(?:[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?\.)+[a-zA-Z]{2,63}$/;
    const validIpv4Re = /^(25[0-5]|2[0-4]\d|1?\d?\d)(\.(25[0-5]|2[0-4]\d|1?\d?\d)){3}$/;
    const validIpv6Re = /^[0-9a-fA-F:]{2,39}$/;
    const isPublicIp = (ip: string): boolean => {
      if (validIpv4Re.test(ip)) {
        const [a, b] = ip.split('.').map(Number);
        if (a === 10 || a === 127 || a === 0) return false;
        if (a === 169 && b === 254) return false;
        if (a === 172 && b >= 16 && b <= 31) return false;
        if (a === 192 && b === 168) return false;
        return true;
      }
      if (ip.includes(':') && validIpv6Re.test(ip)) {
        const lower = ip.toLowerCase();
        return lower !== '::1' && !lower.startsWith('fe80:') && !lower.startsWith('fc') && !lower.startsWith('fd');
      }
      return false;
    };
    const isIp = (val: string) => validIpv4Re.test(val) || (val.includes(':') && validIpv6Re.test(val));
    const isHostOrIp = (val: string) => validDomainRe.test(val) || isIp(val);
    const cleanTarget = (raw: unknown): string =>
      typeof raw === 'string'
        ? raw.trim().replace(/^https?:\/\//i, '').replace(/\/.*$/, '').replace(/:\d+$/, '').toLowerCase().slice(0, 253)
        : '';

    if (path === '/api/tools/speed-test' && request.method === 'GET') {
      return unavailableResponse('Server-side bandwidth measurement endpoint is not configured on Cloudflare Workers.', 503);
    }

    if (path === '/api/tools/threat-intelligence' && request.method === 'POST') {
      const body = await readJson(request);
      const target = cleanTarget(body.target);
      if (!isHostOrIp(target)) {
        return json({ error: 'A valid domain or IP address is required.' }, 400);
      }
      if (isIp(target) && !isPublicIp(target)) {
        return json({ error: 'Only public IP addresses can be scanned.' }, 400);
      }
      const vtKey = getEnv(env, 'VIRUSTOTAL_API_KEY');
      if (!vtKey) {
        return missingEnvResponse(['VIRUSTOTAL_API_KEY'], 'VIRUSTOTAL_API_KEY is required for threat intelligence lookups.');
      }
      try {
        const endpoint = isIp(target)
          ? `https://www.virustotal.com/api/v3/ip_addresses/${encodeURIComponent(target)}`
          : `https://www.virustotal.com/api/v3/domains/${encodeURIComponent(target)}`;
        const upstream = await fetch(endpoint, { headers: { 'x-apikey': vtKey } });
        if (!upstream.ok) {
          return unavailableResponse(`VirusTotal API responded with status ${upstream.status}.`, 502);
        }
        const payload = (await upstream.json()) as {
          data?: { attributes?: { last_analysis_stats?: Record<string, number> } };
        };
        const stats = payload.data?.attributes?.last_analysis_stats || {};
        const malicious = Number(stats.malicious || 0);
        const suspicious = Number(stats.suspicious || 0);
        const total = Math.max(1, malicious + suspicious + Number(stats.harmless || 0) + Number(stats.undetected || 0));
        const riskScore = Math.min(100, Math.round(((malicious * 2 + suspicious) / total) * 100));
        const severity = riskScore >= 80 ? 'Critical' : riskScore >= 60 ? 'High' : riskScore >= 35 ? 'Moderate' : riskScore >= 15 ? 'Low' : 'Clean';
        return json({
          target,
          targetType: isIp(target) ? 'IP' : 'Domain',
          riskScore,
          severity,
          reputation: malicious > 0 ? 'Flagged by VirusTotal security engines.' : 'Verified clean across VirusTotal engines.',
          indicators: {
            phishing: { detected: malicious > 0, confidence: Math.min(99, malicious * 14 + 5), detail: 'Derived from live VT engine analysis.' },
            malware: { detected: malicious >= 2, confidence: Math.min(99, malicious * 12 + 4), detail: 'Derived from live VT engine analysis.' },
            spam: { detected: suspicious >= 2, confidence: Math.min(95, suspicious * 15 + 6), detail: 'Derived from live VT suspicious ratio.' },
            suspicious: { detected: suspicious > 0, confidence: Math.min(95, suspicious * 18 + 6), detail: 'Derived from live VT heuristics.' },
          },
          threatTypes: malicious > 0 ? ['VT Flagged'] : ['Clean'],
          enginesFlagged: malicious + suspicious,
          enginesTotal: total,
          lastSeen: new Date().toISOString().replace('T', ' ').slice(0, 19) + ' UTC',
          mode: 'live',
          status: 'LIVE',
        });
      } catch {
        return unavailableResponse('VirusTotal request failed.', 502);
      }
    }

    if (path === '/api/tools/ip-info' && request.method === 'POST') {
      const body = await readJson(request);
      const ip = typeof body.ip === 'string' ? body.ip.trim().slice(0, 45) : '';
      if (!isIp(ip)) return json({ error: 'A valid IP address is required.' }, 400);
      if (!isPublicIp(ip)) return json({ error: 'Only public IP addresses can be looked up.' }, 400);
      const ipinfoToken = getEnv(env, 'IPINFO_TOKEN');
      if (!ipinfoToken) {
        return missingEnvResponse(['IPINFO_TOKEN'], 'IPINFO_TOKEN is required for IP intelligence lookups.');
      }
      try {
        const upstream = await fetch(`https://ipinfo.io/${encodeURIComponent(ip)}/json?token=${encodeURIComponent(ipinfoToken)}`);
        if (!upstream.ok) {
          return unavailableResponse(`IPinfo API responded with status ${upstream.status}.`, 502);
        }
        const d = (await upstream.json()) as Record<string, any>;
        const [latStr, lonStr] = String(d.loc || '0,0').split(',');
        return json({
          ip: d.ip || ip,
          version: ip.includes(':') ? 'IPv6' : 'IPv4',
          city: d.city || 'Unknown',
          region: d.region || 'Unknown',
          country: d.country || 'Unknown',
          countryCode: d.country || 'XX',
          postal: d.postal || '—',
          timezone: d.timezone || 'UTC',
          latitude: Number(latStr) || 0,
          longitude: Number(lonStr) || 0,
          isp: String(d.org || 'Unknown').replace(/^AS\d+\s+/, ''),
          org: d.org || 'Unknown',
          asn: String(d.org || '').match(/^AS\d+/)?.[0] || '—',
          domain: d.hostname || '—',
          security: {
            vpn: Boolean(d.privacy?.vpn),
            proxy: Boolean(d.privacy?.proxy),
            tor: Boolean(d.privacy?.tor),
            hosting: Boolean(d.privacy?.hosting),
            threatLevel: d.privacy?.tor ? 'High' : d.privacy?.proxy || d.privacy?.vpn ? 'Medium' : 'Low',
          },
          abuse: {
            name: d.abuse?.name || 'Network Abuse',
            email: d.abuse?.email || 'abuse@unknown',
            phone: d.abuse?.phone || '—',
            network: d.abuse?.network || '—',
          },
          mode: 'live',
          status: 'LIVE',
        });
      } catch {
        return unavailableResponse('IPinfo request failed.', 502);
      }
    }

    if (path === '/api/tools/ip-blacklist' && request.method === 'POST') {
      const body = await readJson(request);
      const ip = typeof body.ip === 'string' ? body.ip.trim().slice(0, 45) : '';
      if (!isIp(ip)) return json({ error: 'A valid IP address is required.' }, 400);
      if (!isPublicIp(ip)) return json({ error: 'Only public IP addresses can be checked.' }, 400);
      const abuseKey = getEnv(env, 'ABUSEIPDB_API_KEY');
      if (!abuseKey) {
        return missingEnvResponse(['ABUSEIPDB_API_KEY'], 'ABUSEIPDB_API_KEY is required for live IP blacklist checks.');
      }
      try {
        const upstream = await fetch(`https://api.abuseipdb.com/api/v2/check?ipAddress=${encodeURIComponent(ip)}&maxAgeInDays=90`, {
          headers: { Key: abuseKey, Accept: 'application/json' },
        });
        if (!upstream.ok) {
          return unavailableResponse(`AbuseIPDB API responded with status ${upstream.status}.`, 502);
        }
        const payload = (await upstream.json()) as { data?: Record<string, any> };
        const d = payload.data || {};
        return json({
          ip,
          abuseConfidenceScore: Number(d.abuseConfidenceScore || 0),
          totalReports: Number(d.totalReports || 0),
          isWhitelisted: Boolean(d.isWhitelisted),
          countryCode: d.countryCode || null,
          isp: d.isp || null,
          lastReportedAt: d.lastReportedAt || null,
          mode: 'live',
          status: 'LIVE',
        });
      } catch {
        return unavailableResponse('AbuseIPDB request failed.', 502);
      }
    }

    if (path === '/api/tools/port-scanner' && request.method === 'POST') {
      const body = await readJson(request);
      const host = cleanTarget(body.host);
      if (!isHostOrIp(host)) return json({ error: 'A valid hostname or IP is required.' }, 400);
      return unavailableResponse('Raw TCP port scanning is not supported on Cloudflare Workers runtime.', 503);
    }

    if (path === '/api/tools/ping-test' && request.method === 'POST') {
      const body = await readJson(request);
      const host = cleanTarget(body.host);
      if (!isHostOrIp(host)) return json({ error: 'A valid hostname or IP is required.' }, 400);
      return unavailableResponse('ICMP ping is not supported on Cloudflare Workers runtime.', 503);
    }

    if (path === '/api/tools/ip-netblocks' && request.method === 'POST') {
      const body = await readJson(request);
      const query = cleanTarget(body.query);
      if (!isHostOrIp(query) && !/^as\d+$/i.test(query)) {
        return json({ error: 'A valid IP, domain, or ASN is required.' }, 400);
      }
      const whoisKey = getEnv(env, 'WHOISXML_API_KEY');
      if (!whoisKey) {
        return missingEnvResponse(['WHOISXML_API_KEY'], 'WHOISXML_API_KEY is required for live netblock lookups.');
      }
      try {
        const param = isIp(query) ? `ip=${encodeURIComponent(query)}` : `asn=${encodeURIComponent(query.replace(/^as/i, ''))}`;
        const upstream = await fetch(`https://ip-netblocks.whoisxmlapi.com/api/v2?apiKey=${encodeURIComponent(whoisKey)}&${param}`);
        if (!upstream.ok) {
          return unavailableResponse(`WhoisXML API responded with status ${upstream.status}.`, 502);
        }
        const data = (await upstream.json()) as Record<string, unknown>;
        return json({ ...data, mode: 'live', status: 'LIVE' });
      } catch {
        return unavailableResponse('WhoisXML netblock lookup failed.', 502);
      }
    }

    if (path === '/api/tools/bin-lookup' && request.method === 'POST') {
      const body = await readJson(request);
      const bin = typeof body.bin === 'string' ? body.bin.trim() : '';
      if (!/^\d{6,8}$/.test(bin)) {
        return json({ error: 'Provide strictly a 6 to 8 digit BIN/IIN prefix.' }, 400);
      }
      const binlistKey = getEnv(env, 'BINLIST_API_KEY');
      if (!binlistKey) {
        return missingEnvResponse(['BINLIST_API_KEY'], 'BINLIST_API_KEY is required for live BIN/IIN lookups.');
      }
      try {
        const upstream = await fetch(`https://lookup.binlist.net/${encodeURIComponent(bin)}`, {
          headers: { 'Accept-Version': '3', Authorization: `Bearer ${binlistKey}` },
        });
        if (!upstream.ok) {
          return unavailableResponse(`Binlist API responded with status ${upstream.status}.`, 502);
        }
        const d = (await upstream.json()) as Record<string, any>;
        const rawScheme = String(d.scheme || '').toLowerCase();
        const networkMap: Record<string, string> = {
          visa: 'Visa',
          mastercard: 'Mastercard',
          amex: 'Amex',
          discover: 'Discover',
          jcb: 'JCB',
          unionpay: 'UnionPay',
        };
        return json({
          bin,
          maskedDisplay: `${bin}${'•'.repeat(Math.max(0, 16 - bin.length))}`.replace(/(.{4})/g, '$1 ').trim(),
          network: networkMap[rawScheme] || 'Unknown',
          type: d.prepaid ? 'Prepaid' : String(d.type || '').toLowerCase() === 'debit' ? 'Debit' : 'Credit',
          tier: d.brand || 'Standard',
          issuer: d.bank?.name || 'Unknown Issuer',
          issuerUrl: typeof d.bank?.url === 'string' ? d.bank.url : undefined,
          country: d.country?.name || 'Unknown',
          countryCode: d.country?.alpha2 || 'XX',
          currency: d.country?.currency || 'USD',
          mode: 'live',
          status: 'LIVE',
        });
      } catch {
        return unavailableResponse('Binlist lookup failed.', 502);
      }
    }

    if (path === '/api/tools/leak-check' && request.method === 'GET') {
      const forwardedIp =
        request.headers.get('cf-connecting-ip') ||
        request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
        '';
      const ipinfoToken = getEnv(env, 'IPINFO_TOKEN');
      if (!ipinfoToken) {
        return missingEnvResponse(['IPINFO_TOKEN'], 'IPINFO_TOKEN is required for live exit-node leak checks.');
      }
      if (!forwardedIp || !isPublicIp(forwardedIp)) {
        return unavailableResponse('No public client IP available from edge headers.', 503);
      }
      try {
        const upstream = await fetch(`https://ipinfo.io/${encodeURIComponent(forwardedIp)}/json?token=${encodeURIComponent(ipinfoToken)}`);
        if (!upstream.ok) {
          return unavailableResponse(`IPinfo API responded with status ${upstream.status}.`, 502);
        }
        const d = (await upstream.json()) as Record<string, any>;
        const isMasked = Boolean(d.privacy?.vpn || d.privacy?.tor || d.privacy?.proxy);
        return json({
          publicIp: d.ip || forwardedIp,
          vpn: Boolean(d.privacy?.vpn),
          proxy: Boolean(d.privacy?.proxy),
          tor: Boolean(d.privacy?.tor),
          hosting: Boolean(d.privacy?.hosting),
          dnsStatus: isMasked ? 'Masked / Secure' : 'Standard Resolver',
          isp: String(d.org || 'Unknown ISP').replace(/^AS\d+\s+/, ''),
          country: d.country || '—',
          mode: 'live',
          status: 'LIVE',
        });
      } catch {
        return unavailableResponse('IPinfo leak check failed.', 502);
      }
    }
  }

  // AI Lab endpoints (/api/lab/*) — real upstream providers or honest MISSING_ENV / UNAVAILABLE
  if (path.startsWith('/api/lab/') && request.method === 'POST') {
    const body = await readJson(request);
    const geminiKey = getEnv(env, 'GEMINI_API_KEY');
    const openaiKey = getEnv(env, 'OPENAI_API_KEY');

    if (path === '/api/lab/image-generation') {
      const prompt = typeof body.prompt === 'string' ? body.prompt.trim().slice(0, 800) : '';
      if (!prompt) return json({ error: 'A prompt is required.' }, 400);
      const result = await generateLiveImage(env, prompt);
      if (!result.ok) {
        return result.status === 'MISSING_ENV'
          ? missingEnvResponse(result.missingEnv || ['OPENAI_API_KEY'], result.error)
          : unavailableResponse(result.error, 502);
      }
      return json({ mode: 'live', status: 'LIVE', provider: result.provider, imageUrl: result.url, prompt });
    }

    if (path === '/api/lab/music-generation') {
      const prompt = typeof body.prompt === 'string' ? body.prompt.trim().slice(0, 500) : '';
      if (!prompt) return json({ error: 'A music description is required.' }, 400);
      return missingEnvResponse(['MUSIC_API_KEY'], 'No music generation provider key is configured in Cloudflare Dashboard.');
    }

    if (path === '/api/lab/future-prediction') {
      const topic = typeof body.topic === 'string' ? body.topic.trim().slice(0, 200) : '';
      const timeframe = typeof body.timeframe === 'string' ? body.timeframe.trim().slice(0, 32) : '3 Years';
      if (!topic) return json({ error: 'A forecast topic is required.' }, 400);
      const res = await callUpstreamChat(
        env,
        [
          { role: 'system', content: 'Return a concise 1-sentence headline forecast only.' },
          { role: 'user', content: `Forecast "${topic}" over ${timeframe}.` },
        ],
        { maxTokens: 120, temperature: 0.6 },
      );
      if (!res.ok) {
        return res.status === 'MISSING_ENV'
          ? missingEnvResponse(res.missingEnv || ['OPENAI_API_KEY', 'GEMINI_API_KEY'], res.error)
          : unavailableResponse(res.error, 502);
      }
      return json({ mode: 'live', status: 'LIVE', headline: res.text.trim(), provider: res.provider });
    }

    if (path === '/api/lab/dream-analysis') {
      const dream = typeof body.dream === 'string' ? body.dream.trim().slice(0, 2500) : '';
      if (dream.length < 5) return json({ error: 'Please describe your dream.' }, 400);
      const res = await callUpstreamChat(
        env,
        [
          { role: 'system', content: 'Give a warm, reflective 2-3 sentence dream interpretation.' },
          { role: 'user', content: dream },
        ],
        { maxTokens: 200, temperature: 0.7 },
      );
      if (!res.ok) {
        return res.status === 'MISSING_ENV'
          ? missingEnvResponse(res.missingEnv || ['OPENAI_API_KEY', 'GEMINI_API_KEY'], res.error)
          : unavailableResponse(res.error, 502);
      }
      return json({
        mode: 'live',
        status: 'LIVE',
        theme: 'Subconscious Reflection',
        interpretation: res.text.trim(),
        provider: res.provider,
      });
    }

    if (path === '/api/lab/emotion-visualizer' || path.startsWith('/api/lab/emotion-visualizer/')) {
      const text = typeof body.text === 'string' ? body.text.trim().slice(0, 2000) : '';
      if (!text) return json({ error: 'Text is required for emotion analysis.' }, 400);
      const res = await callUpstreamChat(
        env,
        [
          {
            role: 'system',
            content: 'Analyze the emotional tone of the text. Respond ONLY with a concise JSON object: {"primaryEmotion":"...","intensity":0-100,"summary":"..."}.',
          },
          { role: 'user', content: text },
        ],
        { maxTokens: 180, temperature: 0.3 },
      );
      if (!res.ok) {
        return res.status === 'MISSING_ENV'
          ? missingEnvResponse(res.missingEnv || ['OPENAI_API_KEY', 'GEMINI_API_KEY'], res.error)
          : unavailableResponse(res.error, 502);
      }
      return json({ mode: 'live', status: 'LIVE', provider: res.provider, rawAnalysis: res.text.trim() });
    }

    if (path === '/api/lab/debate-arena') {
      const topic = typeof body.topic === 'string' ? body.topic.trim().slice(0, 200) : '';
      if (!topic) return json({ error: 'A debate topic is required.' }, 400);
      const missing: string[] = [];
      if (!geminiKey) missing.push('GEMINI_API_KEY');
      if (!openaiKey) missing.push('OPENAI_API_KEY');
      if (missing.length > 0) {
        return missingEnvResponse(missing, 'Both GEMINI_API_KEY and OPENAI_API_KEY are required for live debate mode.');
      }
      try {
        const [proRes, conRes] = await Promise.all([
          callGeminiChat(
            env,
            geminiKey!,
            [
              { role: 'system', content: 'You are Nova arguing PRO in 2 concise sentences.' },
              { role: 'user', content: topic },
            ],
            { maxTokens: 140, temperature: 0.7 },
          ),
          callOpenAiChat(
            env,
            openaiKey!,
            [
              { role: 'system', content: 'You are Blaze arguing CON in 2 concise sentences.' },
              { role: 'user', content: topic },
            ],
            { maxTokens: 140, temperature: 0.7 },
          ),
        ]);
        if (proRes?.text && conRes?.text) {
          return json({ mode: 'live', status: 'LIVE', novaArg: proRes.text.trim(), blazeArg: conRes.text.trim() });
        }
        return unavailableResponse('One or both debate providers failed to respond.', 502);
      } catch {
        return unavailableResponse('Debate arena upstream request failed.', 502);
      }
    }

    if (path === '/api/lab/battle-arena') {
      const prompt = typeof body.prompt === 'string' ? body.prompt.trim().slice(0, 300) : '';
      if (!prompt) return json({ error: 'A battle prompt is required.' }, 400);
      const missing: string[] = [];
      if (!geminiKey) missing.push('GEMINI_API_KEY');
      if (!openaiKey) missing.push('OPENAI_API_KEY');
      if (missing.length > 0) {
        return missingEnvResponse(missing, 'Both GEMINI_API_KEY and OPENAI_API_KEY are required for live model battles.');
      }
      try {
        const [openaiRes, geminiRes] = await Promise.all([
          callOpenAiChat(env, openaiKey!, [{ role: 'user', content: `Respond concisely in 2 sentences: ${prompt}` }], {
            maxTokens: 140,
            temperature: 0.7,
          }),
          callGeminiChat(env, geminiKey!, [{ role: 'user', content: `Respond concisely in 2 sentences: ${prompt}` }], {
            maxTokens: 140,
            temperature: 0.7,
          }),
        ]);
        if (openaiRes?.text && geminiRes?.text) {
          const leftIsGemini = body.leftId === 'quantum' || body.leftId === 'nova';
          return json({
            mode: 'live',
            status: 'LIVE',
            leftOutput: (leftIsGemini ? geminiRes.text : openaiRes.text).trim(),
            rightOutput: (leftIsGemini ? openaiRes.text : geminiRes.text).trim(),
          });
        }
        return unavailableResponse('One or both battle providers failed to respond.', 502);
      } catch {
        return unavailableResponse('Battle arena upstream request failed.', 502);
      }
    }

    return json({ error: 'Unknown AI Lab endpoint.' }, 404);
  }

  return json({ error: 'API endpoint not found.' }, 404);
}

async function dispatch(request: Request): Promise<Response> {
  if (request.method === 'OPTIONS') {
    return new Response(null, { status: 204 });
  }
  if (!isSameOriginMutationAllowed(request)) {
    return json({ error: 'Cross-origin request denied.' }, 403);
  }
  const runtime = await getRuntimeContext();
  const { identity, isNew } = readIdentity(request, runtime.env);
  const startedAt = Date.now();
  try {
    const response = await handleApi(request, identity, runtime);
    memoryStore.metrics.push({
      sessionId: identity.id,
      status: response.status,
      durationMs: Math.max(0, Date.now() - startedAt),
      createdAt: Date.now(),
    });
    if (memoryStore.metrics.length > 5000) memoryStore.metrics.splice(0, 1000);
    return withCookie(request, response, identity, isNew, runtime.env);
  } catch (error) {
    if (error instanceof Response) return withCookie(request, error, identity, isNew, runtime.env);
    console.error('API request failed:', error);
    return withCookie(
      request,
      json({ error: 'The request could not be completed. Please try again.' }, 500),
      identity,
      isNew,
      runtime.env,
    );
  }
}

export const GET = dispatch;
export const POST = dispatch;
export const PUT = dispatch;
export const PATCH = dispatch;
export const DELETE = dispatch;
export const OPTIONS = dispatch;
