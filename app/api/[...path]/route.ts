import crypto from 'node:crypto';

export const dynamic = 'force-dynamic';

const SESSION_COOKIE = 'mymickey_session';
const DEFAULT_SESSION_TTL_SECONDS = 3600;
const MAX_JSON_BYTES = 2 * 1024 * 1024;
const DEFAULT_MAX_UPLOAD_MB = Math.max(1, Number(process.env.NEXT_PUBLIC_MAX_FILE_SIZE) || 10);
const MAX_UPLOAD_BYTES = DEFAULT_MAX_UPLOAD_MB * 1024 * 1024;

function envBaseUrl(name: string, fallback: string): string {
  return (process.env[name] || fallback).replace(/\/+$/, '');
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
// Ensure newly added maps exist across hot reloads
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

function getFeedbackRecord(userId: string): StoredFeedbackRecord {
  let record = memoryStore.feedback.get(userId);
  if (!record) {
    record = { liked: [], disliked: [] };
    memoryStore.feedback.set(userId, record);
  }
  return record;
}

function getMemoryRecord(userId: string, agentId: string): StoredMemoryRecord {
  const key = `${userId}:${agentId}`;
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

function copySafeProperties(target: Record<string, unknown>, source: Record<string, unknown>): void {
  for (const [key, value] of Object.entries(source)) {
    if (key !== '__proto__' && key !== 'constructor' && key !== 'prototype') {
      target[key] = value;
    }
  }
}

function readIdentity(request: Request): { identity: SessionIdentity; isNew: boolean } {
  const cookieHeader = request.headers.get('cookie') || '';
  const match = cookieHeader
    .split(';')
    .map(item => item.trim())
    .find(item => item.startsWith(`${SESSION_COOKIE}=`));
  if (match) {
    const raw = decodeURIComponent(match.slice(SESSION_COOKIE.length + 1));
    const [id, expStr] = raw.split('.');
    const expiresAt = Number(expStr);
    if (id && Number.isSafeInteger(expiresAt) && expiresAt > Date.now()) {
      return { identity: { id, expiresAt }, isNew: false };
    }
  }
  const ttl = Math.max(60, Number(process.env.SESSION_TTL_SECONDS) || DEFAULT_SESSION_TTL_SECONDS);
  return {
    identity: { id: crypto.randomUUID(), expiresAt: Date.now() + ttl * 1000 },
    isNew: true,
  };
}

function withCookie(response: Response, identity: SessionIdentity, isNew: boolean): Response {
  if (!isNew) return response;
  const ttl = Math.max(60, Number(process.env.SESSION_TTL_SECONDS) || DEFAULT_SESSION_TTL_SECONDS);
  const headers = new Headers(response.headers);
  const value = encodeURIComponent(`${identity.id}.${identity.expiresAt}`);
  headers.append('Set-Cookie', `${SESSION_COOKIE}=${value}; Max-Age=${ttl}; Path=/; HttpOnly; SameSite=Lax`);
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}

async function readJson(request: Request): Promise<Record<string, any>> {
  const text = await request.text();
  if (Buffer.byteLength(text, 'utf8') > MAX_JSON_BYTES) {
    throw json({ error: 'Request body is too large.' }, 413);
  }
  if (!text.trim()) return {};
  try {
    return JSON.parse(text);
  } catch {
    throw json({ error: 'A valid JSON request body is required.' }, 400);
  }
}

interface AiMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

function parseMessages(input: Record<string, any>): AiMessage[] {
  const history = Array.isArray(input.conversationHistory) ? input.conversationHistory : [];
  const prompt = typeof input.message === 'string' ? input.message : '';
  if (!prompt.trim() || prompt.length > 100_000) {
    throw json({ error: 'A message between 1 and 100000 characters is required.' }, 400);
  }
  const system = input.settings?.systemPrompt || input.systemPrompt;
  const messages: AiMessage[] = [];
  if (typeof system === 'string' && system.trim()) {
    messages.push({ role: 'system', content: system.slice(0, 20_000) });
  }
  for (const message of history.slice(-40)) {
    if (message && ['user', 'assistant'].includes(message.role) && typeof message.content === 'string') {
      messages.push({ role: message.role, content: message.content.slice(0, 100_000) });
    }
  }
  messages.push({ role: 'user', content: prompt });
  return messages;
}

function textStreamResponse(text: string, streamField: 'token' | 'delta', provider: string): Response {
  const encoder = new TextEncoder();
  const body = new ReadableStream<Uint8Array>({
    start(controller) {
      controller.enqueue(encoder.encode(`data: ${JSON.stringify({ [streamField]: text })}\n\n`));
      controller.enqueue(encoder.encode('data: [DONE]\n\n'));
      controller.close();
    },
  });
  return new Response(body, {
    headers: {
      'Content-Type': 'text/event-stream; charset=utf-8',
      'Cache-Control': 'no-cache',
      'X-Provider': provider,
    },
  });
}

async function callGeminiChat(
  apiKey: string,
  messages: AiMessage[],
  options: { model?: string; temperature?: number; maxTokens?: number },
): Promise<{ provider: 'gemini'; text: string } | null> {
  const model = options.model && options.model.startsWith('gemini')
    ? options.model
    : (process.env.GEMINI_CHAT_MODEL || 'gemini-2.5-flash');
  const system = messages.filter(m => m.role === 'system').map(m => m.content).join('\n');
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
  const response = await fetch(
    `${envBaseUrl('GEMINI_API_BASE_URL', 'https://generativelanguage.googleapis.com/v1beta')}/models/${encodeURIComponent(model)}:generateContent`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
      body: JSON.stringify(body),
    },
  );
  if (!response.ok) return null;
  const data = (await response.json()) as any;
  const text = data.candidates?.[0]?.content?.parts?.map((part: any) => part.text || '').join('') || '';
  return text ? { provider: 'gemini', text } : null;
}

async function callOpenAiChat(
  apiKey: string,
  messages: AiMessage[],
  options: { model?: string; temperature?: number; maxTokens?: number },
): Promise<{ provider: 'openai'; text: string } | null> {
  const model =
    options.model && (options.model.startsWith('gpt-') || options.model.startsWith('o'))
      ? options.model
      : (process.env.OPENAI_CHAT_MODEL || 'gpt-4o-mini');
  const openAiBaseUrl = envBaseUrl('OPENAI_API_BASE_URL', 'https://api.openai.com/v1');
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
  const data = (await response.json()) as any;
  const text = data.choices?.[0]?.message?.content || '';
  return text ? { provider: 'openai', text } : null;
}

async function callUpstreamChat(
  messages: AiMessage[],
  options: { provider?: string; model?: string; temperature?: number; maxTokens?: number },
): Promise<{ provider: 'gemini' | 'openai'; text: string } | null> {
  const requested = String(options.provider || '').toLowerCase().trim();
  const geminiKey = process.env.GEMINI_API_KEY;
  const openaiKey = process.env.OPENAI_API_KEY;

  const order: Array<'gemini' | 'openai'> =
    requested === 'gemini' || requested === 'google' ? ['gemini', 'openai'] : ['openai', 'gemini'];

  for (const provider of order) {
    if (provider === 'gemini' && geminiKey) {
      const result = await callGeminiChat(geminiKey, messages, options);
      if (result) return result;
    }
    if (provider === 'openai' && openaiKey) {
      const result = await callOpenAiChat(openaiKey, messages, options);
      if (result) return result;
    }
  }
  return null;
}

type ComposerMode = 'chat' | 'web-search' | 'deep-search' | 'thinking' | 'create-image' | 'create-video';

function normalizeComposerMode(body: Record<string, any>): ComposerMode {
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

async function runLiveWebSearch(query: string, maxResults = 4): Promise<SearchSourceItem[] | null> {
  const safeQuery = query.slice(0, 300).trim();
  if (!safeQuery) return null;

  // 1) Tavily (Cloudflare-compatible fetch)
  const tavilyKey = process.env.TAVILY_API_KEY;
  if (tavilyKey) {
    try {
      const res = await fetch(`${envBaseUrl('TAVILY_API_BASE_URL', 'https://api.tavily.com')}/search`, {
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
            let domain = '';
            try { domain = new URL(r.url!).hostname.replace(/^www\./, ''); } catch { domain = 'web'; }
            return {
              title: String(r.title || domain).slice(0, 120),
              url: r.url!,
              snippet: String(r.content || '').slice(0, 180),
              domain,
            };
          });
        if (items.length > 0) return items;
      }
    } catch {
      // Fall through to next provider
    }
  }

  // 2) Brave Search (Cloudflare-compatible fetch)
  const braveKey = process.env.BRAVE_SEARCH_API_KEY;
  if (braveKey) {
    try {
      const braveBaseUrl = envBaseUrl('BRAVE_SEARCH_API_BASE_URL', 'https://api.search.brave.com/res/v1');
      const res = await fetch(
        `${braveBaseUrl}/web/search?q=${encodeURIComponent(safeQuery)}&count=${maxResults}`,
        { headers: { 'X-Subscription-Token': braveKey, Accept: 'application/json' } },
      );
      if (res.ok) {
        const data = (await res.json()) as { web?: { results?: Array<{ title?: string; url?: string; description?: string }> } };
        const items = (data.web?.results || [])
          .filter(r => typeof r.url === 'string' && /^https?:\/\//i.test(r.url))
          .slice(0, maxResults)
          .map(r => {
            let domain = '';
            try { domain = new URL(r.url!).hostname.replace(/^www\./, ''); } catch { domain = 'web'; }
            return {
              title: String(r.title || domain).slice(0, 120),
              url: r.url!,
              snippet: String(r.description || '').slice(0, 180),
              domain,
            };
          });
        if (items.length > 0) return items;
      }
    } catch {
      // Fall through to preview sources
    }
  }

  // 3) Serper (Cloudflare-compatible fetch)
  const serperKey = process.env.SERPER_API_KEY;
  if (serperKey) {
    try {
      const res = await fetch(`${envBaseUrl('SERPER_API_BASE_URL', 'https://google.serper.dev')}/search`, {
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
            let domain = '';
            try { domain = new URL(r.link!).hostname.replace(/^www\./, ''); } catch { domain = 'web'; }
            return {
              title: String(r.title || domain).slice(0, 120),
              url: r.link!,
              snippet: String(r.snippet || '').slice(0, 180),
              domain,
            };
          });
        if (items.length > 0) return items;
      }
    } catch {
      // Fall through to preview sources
    }
  }

  return null;
}

function buildMockSources(query: string, count = 4): SearchSourceItem[] {
  const clean = query.slice(0, 80).trim() || 'your query';
  const encoded = encodeURIComponent(clean);
  const catalog: SearchSourceItem[] = [
    {
      title: `Overview & Reference: ${clean}`,
      url: `https://developers.cloudflare.com/search/?q=${encoded}`,
      snippet: 'Preview citation slot — add TAVILY_API_KEY, BRAVE_SEARCH_API_KEY, or SERPER_API_KEY in Cloudflare env for live web results.',
      domain: 'developers.cloudflare.com',
    },
    {
      title: `Gemini API Documentation — ${clean}`,
      url: `https://ai.google.dev/gemini-api/docs`,
      snippet: 'Official technical guidance on multimodal reasoning, grounding, and structured generation.',
      domain: 'ai.google.dev',
    },
    {
      title: `OpenAI Platform Reference — ${clean}`,
      url: `https://platform.openai.com/docs`,
      snippet: 'Production documentation covering streaming chat completions, images, and model controls.',
      domain: 'platform.openai.com',
    },
    {
      title: `MDN Web Docs — ${clean}`,
      url: `https://developer.mozilla.org/en-US/search?q=${encoded}`,
      snippet: 'Standards-compliant web platform APIs compatible with edge and Cloudflare Workers runtimes.',
      domain: 'developer.mozilla.org',
    },
  ];
  return catalog.slice(0, count);
}

async function generateLiveImage(prompt: string): Promise<{ url: string; provider: 'openai' } | null> {
  const openaiKey = process.env.OPENAI_API_KEY;
  if (!openaiKey) return null;
  try {
    const model = process.env.OPENAI_IMAGE_MODEL || 'gpt-image-1';
    const res = await fetch(`${envBaseUrl('OPENAI_API_BASE_URL', 'https://api.openai.com/v1')}/images/generations`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${openaiKey}` },
      body: JSON.stringify({ model, prompt: prompt.slice(0, 1000), n: 1, size: '1024x1024' }),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { data?: Array<{ url?: string; b64_json?: string }> };
    const first = data.data?.[0];
    if (first?.url) return { url: first.url, provider: 'openai' };
    if (first?.b64_json) return { url: `data:image/png;base64,${first.b64_json}`, provider: 'openai' };
  } catch {
    return null;
  }
  return null;
}

function buildSseStream(
  emitter: (send: (payload: Record<string, unknown>) => void) => Promise<void>,
  headers: Record<string, string>,
): Response {
  const encoder = new TextEncoder();
  const body = new ReadableStream<Uint8Array>({
    async start(controller) {
      const send = (payload: Record<string, unknown>) => {
        controller.enqueue(encoder.encode(`data: ${JSON.stringify(payload)}\n\n`));
      };
      try {
        await emitter(send);
        controller.enqueue(encoder.encode('data: [DONE]\n\n'));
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

async function handleChat(request: Request, body: Record<string, any>): Promise<Response> {
  const startedAt = Date.now();
  const messages = parseMessages(body);
  const url = new URL(request.url);
  const mode = normalizeComposerMode(body);
  const wantsStream = body.stream === true || url.pathname.endsWith('-stream');
  const streamField: 'token' | 'delta' = url.pathname === '/api/studio/chat' || url.pathname === '/api/chat' ? 'delta' : 'token';
  const maxTokens = Math.max(1, Math.min(8192, Math.floor(Number(body.settings?.maxTokens || body.maxTokens) || 2048)));
  const temperature = Number.isFinite(Number(body.temperature ?? body.settings?.temperature))
    ? Number(body.temperature ?? body.settings?.temperature)
    : 0.7;
  const userPrompt = messages[messages.length - 1]?.content?.trim() || '';
  const snippet = userPrompt.length > 140 ? `${userPrompt.slice(0, 140)}…` : userPrompt;

  // Dedicated mode-aware SSE flow
  if (wantsStream && mode !== 'chat') {
    const sleep = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

    return buildSseStream(
      async send => {
        if (mode === 'web-search') {
          send({ type: 'research_stage', stage: 'querying' });
          const liveSources = await runLiveWebSearch(userPrompt, 4);
          const sources = liveSources ?? buildMockSources(userPrompt, 4);
          const isLiveSearch = Boolean(liveSources);
          send({ type: 'sources', sources });

          let text = '';
          let provider: 'gemini' | 'openai' | 'local-preview' = 'local-preview';
          try {
            const context = sources.map((s, i) => `[${i + 1}] ${s.title} (${s.url}): ${s.snippet}`).join('\n');
            const upstream = await callUpstreamChat(
              [
                ...messages.slice(0, -1),
                {
                  role: 'user',
                  content: `Answer using the web sources below and cite source numbers like [1]:\n\n${context}\n\nQuestion: ${userPrompt}`,
                },
              ],
              { provider: body.provider || body.settings?.provider, model: body.model || body.settings?.model, temperature, maxTokens },
            );
            if (upstream) {
              provider = upstream.provider;
              text = upstream.text;
            }
          } catch {
            // Preview fallback below
          }

          const dataMode: 'live' | 'preview' = isLiveSearch && text ? 'live' : 'preview';
          send({ type: 'meta', dataMode, provider, mode });
          if (!text) {
            text = `### Web Search Summary — ${snippet || 'Query'}\n\nHere are the top signals found across indexed sources:\n\n- **Primary Takeaway [1]:** Key documentation and platform patterns align around edge-compatible fetch requests and explicit environment bindings.\n- **Implementation Note [2]:** Both Gemini and OpenAI endpoints support structured citations when server-side keys are enabled.\n- **Next Step [3]:** Add your Cloudflare Dashboard search and AI keys to transition this response from \`DEV_MOCK\` to live web grounding.`;
          }
          send({ type: 'research_stage', stage: 'done' });
          send({ [streamField]: text });
          return;
        }

        if (mode === 'deep-search') {
          send({ type: 'research_stage', stage: 'querying' });
          const liveSources = await runLiveWebSearch(userPrompt, 4);
          const sources = liveSources ?? buildMockSources(userPrompt, 4);
          await sleep(160);
          send({ type: 'research_stage', stage: 'analyzing' });
          send({ type: 'sources', sources });
          await sleep(160);
          send({ type: 'research_stage', stage: 'synthesizing' });

          let text = '';
          let provider: 'gemini' | 'openai' | 'local-preview' = 'local-preview';
          try {
            const context = sources.map((s, i) => `[${i + 1}] ${s.title} (${s.url}): ${s.snippet}`).join('\n');
            const upstream = await callUpstreamChat(
              [
                ...messages.slice(0, -1),
                {
                  role: 'user',
                  content: `Write a structured Deep Research brief with Executive Summary, Key Findings, and Recommendations citing [1..N]:\n\n${context}\n\nTopic: ${userPrompt}`,
                },
              ],
              { provider: body.provider || body.settings?.provider, model: body.model || body.settings?.model, temperature, maxTokens },
            );
            if (upstream) {
              provider = upstream.provider;
              text = upstream.text;
            }
          } catch {
            // Preview fallback below
          }

          const dataMode: 'live' | 'preview' = liveSources && text ? 'live' : 'preview';
          send({ type: 'meta', dataMode, provider, mode });
          if (!text) {
            text = `### Executive Summary\nStructured multi-step analysis of **${snippet || 'your topic'}** synthesized across ${sources.length} source cards.\n\n### Key Findings\n1. **Core Architecture [1]:** Decoupling API keys into Cloudflare environment bindings keeps edge deployments secure with zero code changes.\n2. **Cross-Provider Resilience [2]:** Routing through Gemini and OpenAI only simplifies fallback handling and latency tuning.\n3. **User Trust Signals [3]:** Surfacing transparent source cards and stage progress improves readability on deep research queries.\n\n### Recommended Action\nConfigure \`TAVILY_API_KEY\` (or \`BRAVE_SEARCH_API_KEY\` / \`SERPER_API_KEY\`) plus \`OPENAI_API_KEY\` / \`GEMINI_API_KEY\` in Cloudflare Dashboard to activate live deep synthesis.`;
          }
          send({ type: 'research_stage', stage: 'done' });
          send({ [streamField]: text });
          return;
        }

        if (mode === 'thinking') {
          const steps = [
            `Parsing intent and key constraints for "${snippet || 'prompt'}".`,
            'Checking active persona tone, context history, and factual accuracy boundaries.',
            'Comparing alternative solution paths and checking for edge-case trade-offs.',
            'Synthesizing a crisp, structured final response.',
          ];
          for (const step of steps) {
            send({ type: 'thinking_step', step });
            await sleep(90);
          }

          let text = '';
          let provider: 'gemini' | 'openai' | 'local-preview' = 'local-preview';
          try {
            const upstream = await callUpstreamChat(messages, {
              provider: body.provider || body.settings?.provider,
              model: body.model || body.settings?.model,
              temperature,
              maxTokens,
            });
            if (upstream) {
              provider = upstream.provider;
              text = upstream.text;
            }
          } catch {
            // Preview fallback
          }

          send({ type: 'meta', dataMode: text ? 'live' : 'preview', provider, mode });
          if (!text) {
            text = `After stepping through the problem in **Thinking mode**, here is the structured answer for **"${snippet || 'your question'}"**:\n\n1. **Break down the goal:** Isolate the essential requirement first so every next step stays focused.\n2. **Weigh trade-offs:** Favor clean, Cloudflare-compatible web standards and explicit error/fallback states.\n3. **Execute cleanly:** Ship the working flow now with preview telemetry, then flip live keys on at deployment.`;
          }
          send({ [streamField]: text });
          return;
        }

        if (mode === 'create-image') {
          send({ type: 'media_progress', progress: 22, label: 'Initializing visual synth pipeline...' });
          await sleep(160);
          send({ type: 'media_progress', progress: 58, label: 'Rendering composition & lighting...' });

          const liveImage = await generateLiveImage(userPrompt);
          send({ type: 'media_progress', progress: 92, label: 'Finalizing output frame...' });
          await sleep(120);

          const dataMode: 'live' | 'preview' = liveImage ? 'live' : 'preview';
          send({ type: 'meta', dataMode, provider: liveImage ? 'openai' : 'local-preview', mode });
          send({
            type: 'media',
            media: {
              kind: 'image',
              url: liveImage?.url || `preview://image?prompt=${encodeURIComponent(userPrompt)}`,
              prompt: userPrompt,
              alt: 'Generated Image',
              aspectRatio: '16:9',
            },
          });
          send({
            [streamField]: liveImage
              ? `Generated image for: **"${snippet}"**`
              : `Rendered preview artwork for: **"${snippet}"** — set \`OPENAI_API_KEY\` in Cloudflare Dashboard for live AI image generation.`,
          });
          return;
        }

        if (mode === 'create-video') {
          const videoKey = process.env.VIDEO_API_KEY;
          send({ type: 'media_progress', progress: 18, label: 'Storyboarding motion sequence...' });
          await sleep(180);
          send({ type: 'media_progress', progress: 54, label: videoKey ? 'Calling video render endpoint...' : 'Synthesizing local preview frames...' });
          await sleep(180);
          send({ type: 'media_progress', progress: 88, label: 'Encoding playable preview...' });
          await sleep(140);

          send({ type: 'meta', dataMode: 'preview', provider: 'local-preview', mode });
          send({
            type: 'media',
            media: {
              kind: 'video',
              url: `preview://video?prompt=${encodeURIComponent(userPrompt)}`,
              prompt: userPrompt,
              alt: 'Generated Video',
              durationSec: 4,
              aspectRatio: '16:9',
            },
          });
          send({
            [streamField]: `Preview video rendered for: **"${snippet}"** — set \`VIDEO_API_KEY\` in Cloudflare Dashboard to enable live cloud video generation.`,
          });
        }
      },
      { 'X-Provider': mode === 'create-image' && process.env.OPENAI_API_KEY ? 'openai' : 'local-preview', 'X-Mode': mode },
    );
  }

  let provider: 'gemini' | 'openai' | 'local-preview' = 'local-preview';
  let text = '';

  try {
    const upstream = await callUpstreamChat(messages, {
      provider: body.provider || body.settings?.provider,
      model: body.model || body.settings?.model,
      temperature,
      maxTokens,
    });
    if (upstream) {
      provider = upstream.provider;
      text = upstream.text;
    }
  } catch (error) {
    console.warn('[API] Upstream chat request failed:', error);
  }

  const dataMode: 'live' | 'preview' = text ? 'live' : 'preview';
  if (!text) {
    text = snippet
      ? `Hey! I'm **Mickey** running smoothly in **preview mode**. I received your message:\n\n> "${snippet}"\n\nAll workspace panels, chat modes, persona presets, memory, and file tools are active and ready to explore.`
      : `Hey! I'm **Mickey** running in **preview mode**. How can I help you explore the workspace today?`;
  }

  if (wantsStream) {
    const encoder = new TextEncoder();
    const bodyStream = new ReadableStream<Uint8Array>({
      start(controller) {
        controller.enqueue(encoder.encode(`data: ${JSON.stringify({ type: 'meta', dataMode, provider, mode })}\n\n`));
        controller.enqueue(encoder.encode(`data: ${JSON.stringify({ [streamField]: text })}\n\n`));
        controller.enqueue(encoder.encode('data: [DONE]\n\n'));
        controller.close();
      },
    });
    return new Response(bodyStream, {
      headers: {
        'Content-Type': 'text/event-stream; charset=utf-8',
        'Cache-Control': 'no-cache',
        'X-Provider': provider,
        'X-Data-Mode': dataMode,
        'X-Mode': mode,
      },
    });
  }

  return json({
    response: text,
    ...(url.pathname === '/api/agent/chat' ? { message: text } : {}),
    provider,
    dataMode,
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

async function handleApi(request: Request, identity: SessionIdentity): Promise<Response> {
  const url = new URL(request.url);
  const path = url.pathname;
  const brain = getBrainState(identity.id);

  if (path === '/api/visitor-intelligence' && request.method === 'GET') {
    const forwardedIp = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim();
    const ip = forwardedIp || '127.0.0.1 / Preview';
    return json({
      ip,
      ipVersion: forwardedIp ? (forwardedIp.includes(':') ? 'IPv6' : 'IPv4') : 'IPv4 · Local Preview',
      countryCode: null,
      region: 'Preview Environment',
      regionCode: 'DEV',
      city: 'Local Node',
      timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC',
      asn: null,
      isp: 'Local Preview Network',
      httpProtocol: 'HTTP/1.1 · Preview',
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
    const provider = process.env.GEMINI_API_KEY
      ? 'gemini'
      : process.env.OPENAI_API_KEY
        ? 'openai'
        : 'preview';
    return json({
      success: true,
      status: 'ok',
      provider,
      uptime: Math.floor((Date.now() - SERVER_STARTED_AT) / 1000),
      metrics: {
        avgResponseMs,
        errorRate: totalRequests ? Math.round((100 * errorCount) / totalRequests * 100) / 100 : 0,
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
    const activeUsers = new Set(recent.map(m => m.sessionId)).size || 1;
    return json({
      overview: {
        totalRequests,
        successRate: totalRequests ? Math.round((100 * successCount) / totalRequests * 100) / 100 : 100,
        avgResponseTime,
        activeUsers,
      },
    });
  }

  // Studio feedback (/api/studio/feedback)
  if (path === '/api/studio/feedback') {
    if (request.method === 'GET') {
      const userId = url.searchParams.get('userId') || identity.id;
      const record = getFeedbackRecord(userId);
      return json({ success: true, liked: record.liked, disliked: record.disliked });
    }
    if (request.method === 'POST') {
      const body = await readJson(request);
      const userId = typeof body.userId === 'string' && body.userId ? body.userId : identity.id;
      const messageId = typeof body.messageId === 'string' ? body.messageId : '';
      const type = body.type;
      if (messageId) {
        const record = getFeedbackRecord(userId);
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
    const record = getMemoryRecord(userId, agentId);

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
    const ticketId = crypto.randomUUID();
    return json({ success: true, ticketId });
  }

  // AI chat endpoints (Gemini & OpenAI only)
  if (
    path === '/api/chat' ||
    path === '/api/agent/chat-stream' ||
    path === '/api/agent/chat' ||
    path === '/api/studio/chat' ||
    /^\/api\/agent\/[^/]+\/(chat|code|images|search)-stream$/.test(path)
  ) {
    if (request.method !== 'POST') return json({ error: 'Method not allowed' }, 405);
    return handleChat(request, await readJson(request));
  }

  // OpenAI Realtime voice session token (graceful preview fallback when unconfigured)
  if (/^\/api\/agent\/[^/]+\/realtime\/token$/.test(path) && request.method === 'POST') {
    const openaiKey = process.env.OPENAI_API_KEY;
    if (!openaiKey) {
      return json({ mode: 'preview', token: null, wsUrl: null });
    }
    const body = await readJson(request);
    const instructions = typeof body.systemPrompt === 'string' ? body.systemPrompt.slice(0, 20_000) : 'You are a helpful conversational assistant.';
    const openAiBaseUrl = envBaseUrl('OPENAI_API_BASE_URL', 'https://api.openai.com/v1');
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
      return json({ mode: 'preview', token: null, wsUrl: null });
    }
    const result = (await upstream.json()) as {
      value?: string;
      client_secret?: { value?: string };
      model?: string;
      session?: { model?: string };
    };
    const token = result.value || result.client_secret?.value;
    if (!token) return json({ mode: 'preview', token: null, wsUrl: null });
    const model = result.session?.model || result.model || 'gpt-realtime';
    const wsBaseUrl = openAiBaseUrl.startsWith('https://') ? openAiBaseUrl.replace(/^https:/, 'wss:') : openAiBaseUrl;
    return json({ mode: 'live', token, wsUrl: `${wsBaseUrl}/realtime?model=${encodeURIComponent(model)}` });
  }

  // OpenAI TTS endpoint (signals client to use browser speech synthesis in preview mode)
  if (path === '/api/tts' && request.method === 'POST') {
    const openaiKey = process.env.OPENAI_API_KEY;
    if (!openaiKey) {
      return new Response(null, { status: 204 });
    }
    const body = await readJson(request);
    const text = typeof body.text === 'string' ? body.text.trim().slice(0, 5000) : '';
    if (!text) return json({ error: 'Text is required.' }, 400);
    const upstream = await fetch(`${envBaseUrl('OPENAI_API_BASE_URL', 'https://api.openai.com/v1')}/audio/speech`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${openaiKey}` },
      body: JSON.stringify({ model: 'gpt-4o-mini-tts', input: text, voice: 'alloy', response_format: 'mp3' }),
    });
    if (!upstream.ok || !upstream.body) {
      return new Response(null, { status: 204 });
    }
    return new Response(upstream.body, {
      headers: {
        'Content-Type': upstream.headers.get('content-type') || 'audio/mpeg',
        'Cache-Control': 'private, no-store',
      },
    });
  }

  if (/^\/api\/agent\/[^/]+\/search$/.test(path) && request.method === 'POST') {
    return json({ success: true, summary: 'Preview mode active — web search results will appear here once live API access is enabled.' });
  }

  if (path === '/api/media/generate-image' && request.method === 'POST') {
    return json({ success: true, mode: 'preview', message: 'Image generation is in preview mode.' });
  }

  if (path === '/api/audio/transcribe' && request.method === 'POST') {
    return json({ success: true, mode: 'preview', result: { text: '' } });
  }

  // Uploads (in-memory session-scoped)
  if (path === '/api/uploads/presign' && request.method === 'POST') {
    const body = await readJson(request);
    const filename = typeof body.filename === 'string' ? body.filename.slice(0, 200) : 'upload';
    const size = Number(body.size);
    if (!Number.isSafeInteger(size) || size < 0 || size > MAX_UPLOAD_BYTES) {
      return json({ message: 'Invalid file size. Maximum upload is 25 MB.' }, 400);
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
    if (buffer.byteLength > MAX_UPLOAD_BYTES) {
      return json({ error: 'File exceeds the 25 MB upload limit.' }, 413);
    }
    const fileId = decodeURIComponent(uploadPut[1]);
    memoryStore.files.set(`sessions/${identity.id}/${fileId}`, {
      data: buffer,
      contentType: request.headers.get('content-type') || 'application/octet-stream',
      filename: fileId,
      etag: `"${crypto.createHash('sha1').update(buffer).digest('hex')}"`,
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
    return new Response(Buffer.from(stored.data), { headers });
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
        if (!message || !['user', 'assistant', 'system'].includes(message.role) || typeof message.content !== 'string') {
          return json({ error: 'Invalid message payload' }, 400);
        }
        const messageId = crypto.randomUUID();
        session.messages.push({
          id: messageId,
          role: message.role,
          content: message.content.slice(0, 100_000),
          timestamp: now,
          isPinned: 0,
          isSaved: 0,
          metadata: message.metadata,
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
      settings: body.settings,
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
          session.files = { ...session.files, ...body.files };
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
        session.settings = { ...(session.settings ?? {}), ...body.settings };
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

  // AI Tools endpoints (/api/tools/*) — strict validation, server-only env keys, preview fallback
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
      return json({
        mode: 'preview',
        pingMs: 14,
        jitterMs: 2.1,
        serverName: 'Edge POP · Preview',
        serverLocation: 'Auto-Selected',
      });
    }

    if (path === '/api/tools/threat-intelligence' && request.method === 'POST') {
      const body = await readJson(request);
      const target = cleanTarget(body.target);
      if (!isHostOrIp(target)) {
        return json({ error: 'A valid domain or IP address is required.' }, 400);
      }
      const vtKey = process.env.VIRUSTOTAL_API_KEY;
      if (vtKey && (!isIp(target) || isPublicIp(target))) {
        try {
          const endpoint = isIp(target)
            ? `https://www.virustotal.com/api/v3/ip_addresses/${encodeURIComponent(target)}`
            : `https://www.virustotal.com/api/v3/domains/${encodeURIComponent(target)}`;
          const upstream = await fetch(endpoint, { headers: { 'x-apikey': vtKey } });
          if (upstream.ok) {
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
            });
          }
        } catch {
          // Fall through to preview signal
        }
      }
      return json({ mode: 'preview', target });
    }

    if (path === '/api/tools/ip-info' && request.method === 'POST') {
      const body = await readJson(request);
      const ip = typeof body.ip === 'string' ? body.ip.trim().slice(0, 45) : '';
      if (!isIp(ip)) return json({ error: 'A valid IP address is required.' }, 400);
      const ipinfoToken = process.env.IPINFO_TOKEN;
      if (ipinfoToken && isPublicIp(ip)) {
        try {
          const upstream = await fetch(`https://ipinfo.io/${encodeURIComponent(ip)}/json?token=${encodeURIComponent(ipinfoToken)}`);
          if (upstream.ok) {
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
            });
          }
        } catch {
          // Fall through to preview signal
        }
      }
      return json({ mode: 'preview' });
    }

    if (path === '/api/tools/ip-blacklist' && request.method === 'POST') {
      const body = await readJson(request);
      const ip = typeof body.ip === 'string' ? body.ip.trim().slice(0, 45) : '';
      if (!isIp(ip)) return json({ error: 'A valid IP address is required.' }, 400);
      return json({ mode: 'preview' });
    }

    if (path === '/api/tools/port-scanner' && request.method === 'POST') {
      const body = await readJson(request);
      const host = cleanTarget(body.host);
      if (!isHostOrIp(host)) return json({ error: 'A valid hostname or IP is required.' }, 400);
      return json({ mode: 'preview' });
    }

    if (path === '/api/tools/ping-test' && request.method === 'POST') {
      const body = await readJson(request);
      const host = cleanTarget(body.host);
      if (!isHostOrIp(host)) return json({ error: 'A valid hostname or IP is required.' }, 400);
      return json({ mode: 'preview' });
    }

    if (path === '/api/tools/ip-netblocks' && request.method === 'POST') {
      const body = await readJson(request);
      const query = cleanTarget(body.query);
      if (!isHostOrIp(query) && !/^as\d+$/i.test(query)) {
        return json({ error: 'A valid IP, domain, or ASN is required.' }, 400);
      }
      return json({ mode: 'preview' });
    }

    if (path === '/api/tools/bin-lookup' && request.method === 'POST') {
      const body = await readJson(request);
      // Strictly accept 6–8 digits only (reject full card numbers immediately)
      const bin = typeof body.bin === 'string' ? body.bin.trim() : '';
      if (!/^\d{6,8}$/.test(bin)) {
        return json({ error: 'Provide strictly a 6 to 8 digit BIN/IIN prefix.' }, 400);
      }
      const binlistKey = process.env.BINLIST_API_KEY;
      if (binlistKey) {
        try {
          const upstream = await fetch(`https://lookup.binlist.net/${encodeURIComponent(bin)}`, {
            headers: { 'Accept-Version': '3', Authorization: `Bearer ${binlistKey}` },
          });
          if (upstream.ok) {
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
            });
          }
        } catch {
          // Graceful DEV_MOCK fallback
        }
      }
      return json({ mode: 'preview', bin });
    }

    if (path === '/api/tools/leak-check' && request.method === 'GET') {
      const forwardedIp =
        request.headers.get('cf-connecting-ip') ||
        request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
        '';
      const ipinfoToken = process.env.IPINFO_TOKEN;
      if (ipinfoToken && forwardedIp && isPublicIp(forwardedIp)) {
        try {
          const upstream = await fetch(`https://ipinfo.io/${encodeURIComponent(forwardedIp)}/json?token=${encodeURIComponent(ipinfoToken)}`);
          if (upstream.ok) {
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
            });
          }
        } catch {
          // Fall through to DEV_MOCK signal
        }
      }
      return json({
        publicIp: forwardedIp || 'Local Preview Node',
        vpn: false,
        proxy: false,
        tor: false,
        hosting: false,
        dnsStatus: 'Unverified',
        isp: 'Set IPINFO_TOKEN in Cloudflare env vars for live exit-node checks',
        country: '—',
        mode: 'preview',
      });
    }
  }

  // AI Lab endpoints (/api/lab/*) — validated, Gemini/OpenAI only, Cloudflare-safe fetch, graceful preview fallback
  if (path.startsWith('/api/lab/') && request.method === 'POST') {
    const body = await readJson(request);
    const hasProviderKey = Boolean(process.env.GEMINI_API_KEY || process.env.OPENAI_API_KEY);

    if (path === '/api/lab/image-generation') {
      const prompt = typeof body.prompt === 'string' ? body.prompt.trim().slice(0, 800) : '';
      if (!prompt) return json({ error: 'A prompt is required.' }, 400);
      return json({ mode: 'preview', prompt });
    }

    if (path === '/api/lab/music-generation') {
      const prompt = typeof body.prompt === 'string' ? body.prompt.trim().slice(0, 500) : '';
      const duration = Math.max(15, Math.min(60, Number(body.duration) || 30));
      if (!prompt) return json({ error: 'A music description is required.' }, 400);
      return json({ mode: 'preview', duration });
    }

    if (path === '/api/lab/future-prediction') {
      const topic = typeof body.topic === 'string' ? body.topic.trim().slice(0, 200) : '';
      const timeframe = typeof body.timeframe === 'string' ? body.timeframe.trim().slice(0, 32) : '3 Years';
      if (!topic) return json({ error: 'A forecast topic is required.' }, 400);
      if (hasProviderKey) {
        const res = await callUpstreamChat(
          [
            { role: 'system', content: 'Return a concise 1-sentence headline forecast only.' },
            { role: 'user', content: `Forecast "${topic}" over ${timeframe}.` },
          ],
          { maxTokens: 120, temperature: 0.6 },
        );
        if (res?.text) {
          return json({
            mode: 'live',
            headline: res.text.trim(),
            provider: res.provider,
          });
        }
      }
      return json({ mode: 'preview' });
    }

    if (path === '/api/lab/dream-analysis') {
      const dream = typeof body.dream === 'string' ? body.dream.trim().slice(0, 2500) : '';
      if (dream.length < 5) return json({ error: 'Please describe your dream.' }, 400);
      if (hasProviderKey) {
        const res = await callUpstreamChat(
          [
            { role: 'system', content: 'Give a warm, reflective 2-3 sentence dream interpretation.' },
            { role: 'user', content: dream },
          ],
          { maxTokens: 200, temperature: 0.7 },
        );
        if (res?.text) {
          return json({
            mode: 'live',
            theme: 'Subconscious Reflection',
            interpretation: res.text.trim(),
            provider: res.provider,
          });
        }
      }
      return json({ mode: 'preview' });
    }

    if (path === '/api/lab/emotion-visualizer' || path.startsWith('/api/lab/emotion-visualizer/')) {
      const text = typeof body.text === 'string' ? body.text.trim().slice(0, 2000) : '';
      if (!text) return json({ error: 'Text is required for emotion analysis.' }, 400);
      return json({ mode: 'preview' });
    }

    if (path === '/api/lab/debate-arena') {
      const topic = typeof body.topic === 'string' ? body.topic.trim().slice(0, 200) : '';
      if (!topic) return json({ error: 'A debate topic is required.' }, 400);
      if (process.env.GEMINI_API_KEY && process.env.OPENAI_API_KEY) {
        const [proRes, conRes] = await Promise.all([
          callGeminiChat(
            process.env.GEMINI_API_KEY,
            [
              { role: 'system', content: 'You are Nova arguing PRO in 2 concise sentences.' },
              { role: 'user', content: topic },
            ],
            { maxTokens: 140, temperature: 0.7 },
          ),
          callOpenAiChat(
            process.env.OPENAI_API_KEY,
            [
              { role: 'system', content: 'You are Blaze arguing CON in 2 concise sentences.' },
              { role: 'user', content: topic },
            ],
            { maxTokens: 140, temperature: 0.7 },
          ),
        ]);
        if (proRes?.text && conRes?.text) {
          return json({ mode: 'live', novaArg: proRes.text.trim(), blazeArg: conRes.text.trim() });
        }
      }
      return json({ mode: 'preview' });
    }

    if (path === '/api/lab/battle-arena') {
      const prompt = typeof body.prompt === 'string' ? body.prompt.trim().slice(0, 300) : '';
      if (!prompt) return json({ error: 'A battle prompt is required.' }, 400);
      if (process.env.GEMINI_API_KEY && process.env.OPENAI_API_KEY) {
        const [openaiRes, geminiRes] = await Promise.all([
          callOpenAiChat(
            process.env.OPENAI_API_KEY,
            [{ role: 'user', content: `Respond concisely in 2 sentences: ${prompt}` }],
            { maxTokens: 140, temperature: 0.7 },
          ),
          callGeminiChat(
            process.env.GEMINI_API_KEY,
            [{ role: 'user', content: `Respond concisely in 2 sentences: ${prompt}` }],
            { maxTokens: 140, temperature: 0.7 },
          ),
        ]);
        if (openaiRes?.text && geminiRes?.text) {
          const leftIsGemini = body.leftId === 'quantum' || body.leftId === 'nova';
          return json({
            mode: 'live',
            leftOutput: (leftIsGemini ? geminiRes.text : openaiRes.text).trim(),
            rightOutput: (leftIsGemini ? openaiRes.text : geminiRes.text).trim(),
          });
        }
      }
      return json({ mode: 'preview' });
    }

    return json({ error: 'Unknown AI Lab endpoint.' }, 404);
  }

  return json({ error: 'API endpoint not found.' }, 404);
}

async function dispatch(request: Request): Promise<Response> {
  if (request.method === 'OPTIONS') {
    return new Response(null, { status: 204 });
  }
  const { identity, isNew } = readIdentity(request);
  const startedAt = Date.now();
  try {
    const response = await handleApi(request, identity);
    memoryStore.metrics.push({
      sessionId: identity.id,
      status: response.status,
      durationMs: Math.max(0, Date.now() - startedAt),
      createdAt: Date.now(),
    });
    if (memoryStore.metrics.length > 5000) memoryStore.metrics.splice(0, 1000);
    return withCookie(response, identity, isNew);
  } catch (error) {
    if (error instanceof Response) return withCookie(error, identity, isNew);
    console.error('API request failed:', error);
    return withCookie(json({ error: 'The request could not be completed. Please try again.' }, 500), identity, isNew);
  }
}

export const GET = dispatch;
export const POST = dispatch;
export const PUT = dispatch;
export const PATCH = dispatch;
export const DELETE = dispatch;
export const OPTIONS = dispatch;
