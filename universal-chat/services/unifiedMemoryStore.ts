/**
 * unifiedMemoryStore — Cloudflare D1-backed Unified Memory Profile, Vault & Prompt Templates store.
 * - Authenticated users sync directly to Cloudflare D1 (`/api/memory/profile`, `/api/memory/vault`, `/api/templates`)
 *   with optimistic UI updates and debounced cloud persistence.
 * - Guests receive a clean in-session cache and an explicit prompt to sign in for cross-device D1 sync.
 */

export const UNIFIED_MEMORY_STORAGE_KEY = 'mickey_unified_memory_v1';
export const CUSTOM_TEMPLATES_STORAGE_KEY = 'mickey_custom_templates_v1';
export const MEMORY_UPDATED_EVENT = 'mickey:memory-updated';
export const TEMPLATES_UPDATED_EVENT = 'mickey:templates-updated';
export const MEMORY_SYNC_EVENT = 'mickey:memory-sync-status';

export type MemoryCategory =
  | 'preference'
  | 'project'
  | 'fact'
  | 'workflow'
  | 'instruction'
  | 'profile'
  | 'facts'
  | 'dates_reminders'
  | 'preferences'
  | 'auto_learned';

export type PrimaryMemoryCategory = 'preference' | 'project' | 'fact' | 'workflow' | 'instruction';

export const PRIMARY_MEMORY_CATEGORIES: Array<{
  id: PrimaryMemoryCategory;
  label: string;
  shortLabel: string;
  colorClass: string;
  dotClass: string;
  borderClass: string;
}> = [
  {
    id: 'preference',
    label: 'Preference',
    shortLabel: 'PREF',
    colorClass: 'text-violet-300',
    dotClass: 'bg-violet-400',
    borderClass: 'border-violet-400/40 bg-[#0c0614]',
  },
  {
    id: 'project',
    label: 'Project',
    shortLabel: 'PROJECT',
    colorClass: 'text-[#00ff88]',
    dotClass: 'bg-[#00ff88]',
    borderClass: 'border-[#00ff88]/40 bg-[#03120c]',
  },
  {
    id: 'fact',
    label: 'Fact',
    shortLabel: 'FACT',
    colorClass: 'text-[#00f0ff]',
    dotClass: 'bg-[#00f0ff]',
    borderClass: 'border-[#00f0ff]/40 bg-[#031018]',
  },
  {
    id: 'workflow',
    label: 'Workflow',
    shortLabel: 'WORKFLOW',
    colorClass: 'text-[#ffaa00]',
    dotClass: 'bg-[#ffaa00]',
    borderClass: 'border-[#ffaa00]/40 bg-[#120c02]',
  },
  {
    id: 'instruction',
    label: 'Instruction',
    shortLabel: 'RULE',
    colorClass: 'text-fuchsia-300',
    dotClass: 'bg-fuchsia-400',
    borderClass: 'border-fuchsia-400/40 bg-[#140614]',
  },
];

export const MEMORY_CATEGORY_META: Record<
  MemoryCategory,
  { label: string; shortLabel: string; colorClass: string; dotClass: string; borderClass: string }
> = {
  preference: PRIMARY_MEMORY_CATEGORIES[0],
  project: PRIMARY_MEMORY_CATEGORIES[1],
  fact: PRIMARY_MEMORY_CATEGORIES[2],
  workflow: PRIMARY_MEMORY_CATEGORIES[3],
  instruction: PRIMARY_MEMORY_CATEGORIES[4],
  // Legacy aliases mapped cleanly onto the same visual palette
  preferences: PRIMARY_MEMORY_CATEGORIES[0],
  facts: PRIMARY_MEMORY_CATEGORIES[2],
  profile: PRIMARY_MEMORY_CATEGORIES[2],
  dates_reminders: PRIMARY_MEMORY_CATEGORIES[3],
  auto_learned: PRIMARY_MEMORY_CATEGORIES[1],
};

export interface UnifiedMemoryItem {
  id: string;
  category: MemoryCategory;
  key: string;
  value: string;
  sourceSessionId?: string;
  createdAt: string;
  updatedAt: string;
  pinned: boolean;
  active: boolean;
}

export interface UnifiedUserProfile {
  name: string;
  age: string;
  country: string;
  preferredLanguage: string;
  profession: string;
  timezone: string;
  techStack: string;
  expertiseLevel: string;
  communicationStyle: string;
  responseLength: string;
  customInstructions: string;
  goalsProjects: string;
  customNotes: string[];
}

export interface UnifiedMemoryState {
  version: 1;
  enabled: boolean;
  profile: UnifiedUserProfile;
  items: UnifiedMemoryItem[];
  updatedAt: string;
}

export interface CustomPromptTemplate {
  id: string;
  label: string;
  prompt: string;
  category?: string;
  tone?: string;
  createdAt: string;
  updatedAt?: string;
}

export type CloudSyncPhase = 'idle' | 'loading' | 'saving' | 'synced' | 'guest' | 'error';

export interface CloudSyncMeta {
  phase: CloudSyncPhase;
  authenticated: boolean;
  lastSyncedAt: string | null;
  error: string | null;
}

let cloudSyncState: CloudSyncMeta = {
  phase: 'idle',
  authenticated: false,
  lastSyncedAt: null,
  error: null,
};

let profileDebounceTimer: ReturnType<typeof setTimeout> | null = null;

function setCloudSyncState(patch: Partial<CloudSyncMeta>): void {
  cloudSyncState = { ...cloudSyncState, ...patch };
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(MEMORY_SYNC_EVENT, { detail: cloudSyncState }));
  }
}

export function getCloudSyncState(): CloudSyncMeta {
  return cloudSyncState;
}

export function normalizeMemoryCategory(raw: unknown): PrimaryMemoryCategory {
  const s = String(raw || '').trim().toLowerCase();
  if (s === 'preference' || s === 'preferences' || s.includes('pref') || s.includes('style')) {
    return 'preference';
  }
  if (s === 'project' || s === 'auto_learned' || s.includes('proj') || s.includes('goal')) {
    return 'project';
  }
  if (
    s === 'workflow' ||
    s === 'dates_reminders' ||
    s.includes('work') ||
    s.includes('remind') ||
    s.includes('date') ||
    s.includes('deadline')
  ) {
    return 'workflow';
  }
  if (s === 'instruction' || s.includes('inst') || s.includes('rule') || s.includes('directive')) {
    return 'instruction';
  }
  return 'fact';
}

export function createEmptyUnifiedMemory(): UnifiedMemoryState {
  return {
    version: 1,
    enabled: true,
    profile: {
      name: '',
      age: '',
      country: '',
      preferredLanguage: '',
      profession: '',
      timezone: '',
      techStack: '',
      expertiseLevel: '',
      communicationStyle: '',
      responseLength: '',
      customInstructions: '',
      goalsProjects: '',
      customNotes: [],
    },
    items: [],
    updatedAt: new Date().toISOString(),
  };
}

function makeId(prefix = 'mem'): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID()}`;
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

function sanitizeString(val: unknown, maxLen: number): string {
  return typeof val === 'string' ? val.trim().slice(0, maxLen) : '';
}

function sanitizeItem(raw: unknown): UnifiedMemoryItem | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  const value = sanitizeString(obj.value ?? obj.content, 1500);
  if (!value) return null;
  const category = normalizeMemoryCategory(obj.category ?? obj.type);
  const key = sanitizeString(obj.key ?? obj.title, 100) || value.slice(0, 42);
  const now = new Date().toISOString();
  return {
    id: sanitizeString(obj.id, 120) || makeId(),
    category,
    key,
    value,
    sourceSessionId: sanitizeString(obj.sourceSessionId, 120) || undefined,
    createdAt: sanitizeString(obj.createdAt, 48) || now,
    updatedAt: sanitizeString(obj.updatedAt, 48) || now,
    pinned: Boolean(obj.pinned),
    active: obj.active === undefined ? true : Boolean(obj.active),
  };
}

function sanitizeProfile(raw: unknown): UnifiedUserProfile {
  const empty = createEmptyUnifiedMemory().profile;
  if (!raw || typeof raw !== 'object') return empty;
  const obj = raw as Record<string, unknown>;
  const rawNotes = Array.isArray(obj.customNotes) ? obj.customNotes : [];
  return {
    name: sanitizeString(obj.name, 80),
    age: sanitizeString(obj.age, 12),
    country: sanitizeString(obj.country, 80),
    preferredLanguage: sanitizeString(obj.preferredLanguage, 60),
    profession: sanitizeString(obj.profession, 100),
    timezone: sanitizeString(obj.timezone, 64),
    techStack: sanitizeString(obj.techStack, 240),
    expertiseLevel: sanitizeString(obj.expertiseLevel, 48),
    communicationStyle: sanitizeString(obj.communicationStyle, 80),
    responseLength: sanitizeString(obj.responseLength, 48),
    customInstructions: sanitizeString(obj.customInstructions, 1600),
    goalsProjects: sanitizeString(obj.goalsProjects, 800),
    customNotes: rawNotes.map((n) => sanitizeString(n, 300)).filter(Boolean).slice(0, 50),
  };
}

function sanitizeState(raw: unknown): UnifiedMemoryState {
  const empty = createEmptyUnifiedMemory();
  if (!raw || typeof raw !== 'object') return empty;
  const obj = raw as Record<string, unknown>;
  const rawItems = Array.isArray(obj.items) ? obj.items : [];
  const items = rawItems
    .map(sanitizeItem)
    .filter((i): i is UnifiedMemoryItem => Boolean(i))
    .slice(0, 500);

  return {
    version: 1,
    enabled: typeof obj.enabled === 'boolean' ? obj.enabled : true,
    profile: sanitizeProfile(obj.profile),
    items,
    updatedAt: sanitizeString(obj.updatedAt, 48) || new Date().toISOString(),
  };
}

function emitMemoryUpdated(): void {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(MEMORY_UPDATED_EVENT));
  }
}

export function loadUnifiedMemory(): UnifiedMemoryState {
  if (typeof window === 'undefined') return createEmptyUnifiedMemory();
  try {
    const raw = window.localStorage.getItem(UNIFIED_MEMORY_STORAGE_KEY);
    if (!raw) return createEmptyUnifiedMemory();
    return sanitizeState(JSON.parse(raw));
  } catch {
    return createEmptyUnifiedMemory();
  }
}

export function saveUnifiedMemory(state: UnifiedMemoryState): UnifiedMemoryState {
  const next: UnifiedMemoryState = {
    ...state,
    version: 1,
    updatedAt: new Date().toISOString(),
  };
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(UNIFIED_MEMORY_STORAGE_KEY, JSON.stringify(next));
      emitMemoryUpdated();
    } catch {
      // Storage quota full or blocked
    }
  }
  return next;
}

// ── Cloud D1 Hydration & Persistence ────────────────────────────────────────

export async function hydrateMemoryFromCloud(): Promise<UnifiedMemoryState> {
  if (typeof window === 'undefined') return createEmptyUnifiedMemory();
  setCloudSyncState({ phase: 'loading', error: null });

  try {
    const [profileRes, vaultRes] = await Promise.all([
      fetch('/api/memory/profile', { credentials: 'include', cache: 'no-store' }),
      fetch('/api/memory/vault', { credentials: 'include', cache: 'no-store' }),
    ]);

    const profileJson = (await profileRes.json().catch(() => ({}))) as {
      success?: boolean;
      authenticated?: boolean;
      enabled?: boolean;
      profile?: UnifiedUserProfile;
      updatedAt?: string | null;
      error?: string;
    };
    const vaultJson = (await vaultRes.json().catch(() => ({}))) as {
      success?: boolean;
      authenticated?: boolean;
      items?: UnifiedMemoryItem[];
      error?: string;
    };

    const isAuthed = Boolean(profileJson.authenticated || vaultJson.authenticated);
    if (!isAuthed) {
      setCloudSyncState({ phase: 'guest', authenticated: false, error: null });
      return loadUnifiedMemory();
    }

    if (!profileRes.ok || !vaultRes.ok) {
      setCloudSyncState({
        phase: 'error',
        authenticated: true,
        error: profileJson.error || vaultJson.error || 'Could not refresh cloud memory.',
      });
      return loadUnifiedMemory();
    }

    const hydrated = sanitizeState({
      version: 1,
      enabled: typeof profileJson.enabled === 'boolean' ? profileJson.enabled : true,
      profile: profileJson.profile || createEmptyUnifiedMemory().profile,
      items: Array.isArray(vaultJson.items) ? vaultJson.items : [],
      updatedAt: profileJson.updatedAt || new Date().toISOString(),
    });

    const saved = saveUnifiedMemory(hydrated);
    setCloudSyncState({
      phase: 'synced',
      authenticated: true,
      lastSyncedAt: profileJson.updatedAt || new Date().toISOString(),
      error: null,
    });
    return saved;
  } catch {
    setCloudSyncState({
      phase: cloudSyncState.authenticated ? 'error' : 'guest',
      error: cloudSyncState.authenticated ? 'Network error syncing cloud memory.' : null,
    });
    return loadUnifiedMemory();
  }
}

async function pushProfileToCloud(state: UnifiedMemoryState): Promise<void> {
  if (!cloudSyncState.authenticated) return;
  setCloudSyncState({ phase: 'saving', error: null });
  try {
    const res = await fetch('/api/memory/profile', {
      method: 'PUT',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ enabled: state.enabled, profile: state.profile }),
    });
    const data = (await res.json().catch(() => ({}))) as {
      success?: boolean;
      authenticated?: boolean;
      updatedAt?: string;
      error?: string;
    };
    if (res.status === 401) {
      setCloudSyncState({ phase: 'guest', authenticated: false, error: null });
      return;
    }
    if (!res.ok || !data.success) {
      setCloudSyncState({ phase: 'error', error: data.error || 'Failed to save profile to D1.' });
      return;
    }
    setCloudSyncState({
      phase: 'synced',
      authenticated: true,
      lastSyncedAt: data.updatedAt || new Date().toISOString(),
      error: null,
    });
  } catch {
    setCloudSyncState({ phase: 'error', error: 'Connection lost while saving profile.' });
  }
}

function scheduleProfileCloudSync(state: UnifiedMemoryState): void {
  if (!cloudSyncState.authenticated) return;
  setCloudSyncState({ phase: 'saving', error: null });
  if (profileDebounceTimer) clearTimeout(profileDebounceTimer);
  profileDebounceTimer = setTimeout(() => {
    void pushProfileToCloud(loadUnifiedMemory());
  }, 420);
}

export function setUnifiedMemoryEnabled(enabled: boolean): UnifiedMemoryState {
  const current = loadUnifiedMemory();
  const next = saveUnifiedMemory({ ...current, enabled });
  scheduleProfileCloudSync(next);
  return next;
}

export function updateUnifiedProfile(updates: Partial<UnifiedUserProfile>): UnifiedMemoryState {
  const current = loadUnifiedMemory();
  const next = saveUnifiedMemory({
    ...current,
    profile: {
      ...current.profile,
      ...updates,
      customNotes: Array.isArray(updates.customNotes)
        ? updates.customNotes.map((n) => n.trim()).filter(Boolean).slice(0, 50)
        : current.profile.customNotes,
    },
  });
  scheduleProfileCloudSync(next);
  return next;
}

export interface UpsertMemoryInput {
  id?: string;
  category: MemoryCategory;
  key: string;
  value: string;
  sourceSessionId?: string;
  pinned?: boolean;
  active?: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export function upsertMemoryItem(
  input: UpsertMemoryInput,
  options: { syncCloud?: boolean } = { syncCloud: true },
): { state: UnifiedMemoryState; item: UnifiedMemoryItem } {
  const current = loadUnifiedMemory();
  const value = input.value.trim().slice(0, 1500);
  const category = normalizeMemoryCategory(input.category);
  const key = (input.key.trim() || value.slice(0, 42)).slice(0, 100);
  const now = new Date().toISOString();

  const normalizedKey = key.toLowerCase();
  const normalizedValue = value.toLowerCase();

  let existingIdx = -1;
  if (input.id) {
    existingIdx = current.items.findIndex((i) => i.id === input.id);
  }
  if (existingIdx === -1) {
    existingIdx = current.items.findIndex(
      (i) =>
        (normalizeMemoryCategory(i.category) === category && i.key.trim().toLowerCase() === normalizedKey) ||
        i.value.trim().toLowerCase() === normalizedValue,
    );
  }

  let savedItem: UnifiedMemoryItem;
  let nextItems: UnifiedMemoryItem[];
  const isUpdate = existingIdx >= 0;

  if (isUpdate) {
    const prev = current.items[existingIdx];
    savedItem = {
      ...prev,
      category,
      key,
      value,
      sourceSessionId: input.sourceSessionId || prev.sourceSessionId,
      pinned: input.pinned !== undefined ? input.pinned : prev.pinned,
      active: input.active !== undefined ? input.active : prev.active,
      updatedAt: now,
    };
    nextItems = current.items.map((item, idx) => (idx === existingIdx ? savedItem : item));
  } else {
    savedItem = {
      id: input.id || makeId('mem'),
      category,
      key,
      value,
      sourceSessionId: input.sourceSessionId,
      createdAt: input.createdAt || now,
      updatedAt: input.updatedAt || now,
      pinned: Boolean(input.pinned),
      active: input.active === undefined ? true : Boolean(input.active),
    };
    nextItems = [savedItem, ...current.items].slice(0, 500);
  }

  const state = saveUnifiedMemory({ ...current, items: nextItems });

  if (options.syncCloud !== false && cloudSyncState.authenticated) {
    setCloudSyncState({ phase: 'saving', error: null });
    const endpoint = isUpdate ? `/api/memory/vault/${encodeURIComponent(savedItem.id)}` : '/api/memory/vault';
    const method = isUpdate ? 'PATCH' : 'POST';
    void fetch(endpoint, {
      method,
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(savedItem),
    })
      .then(async (res) => {
        const data = (await res.json().catch(() => ({}))) as {
          success?: boolean;
          item?: UnifiedMemoryItem;
          error?: string;
        };
        if (!res.ok || !data.success) {
          // If PATCH 404 (item created locally before auth), fallback to POST
          if (method === 'PATCH' && res.status === 404) {
            return fetch('/api/memory/vault', {
              method: 'POST',
              credentials: 'include',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify(savedItem),
            }).then(() => {
              setCloudSyncState({ phase: 'synced', lastSyncedAt: new Date().toISOString(), error: null });
            });
          }
          setCloudSyncState({ phase: 'error', error: data.error || 'Failed to sync memory to D1.' });
          return;
        }
        if (data.item && data.item.id && data.item.id !== savedItem.id) {
          const latest = loadUnifiedMemory();
          saveUnifiedMemory({
            ...latest,
            items: latest.items.map((i) => (i.id === savedItem.id ? sanitizeItem(data.item) || i : i)),
          });
        }
        setCloudSyncState({ phase: 'synced', lastSyncedAt: new Date().toISOString(), error: null });
      })
      .catch(() => {
        setCloudSyncState({ phase: 'error', error: 'Network error syncing memory item.' });
      });
  }

  return { state, item: savedItem };
}

export function deleteMemoryItem(id: string): UnifiedMemoryState {
  const current = loadUnifiedMemory();
  const next = saveUnifiedMemory({
    ...current,
    items: current.items.filter((i) => i.id !== id),
  });
  if (cloudSyncState.authenticated) {
    setCloudSyncState({ phase: 'saving', error: null });
    void fetch(`/api/memory/vault/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      credentials: 'include',
    })
      .then((res) => {
        if (!res.ok) throw new Error('delete failed');
        setCloudSyncState({ phase: 'synced', lastSyncedAt: new Date().toISOString(), error: null });
      })
      .catch(() => {
        setCloudSyncState({ phase: 'error', error: 'Could not delete memory from D1.' });
      });
  }
  return next;
}

export function togglePinMemoryItem(id: string): UnifiedMemoryState {
  const current = loadUnifiedMemory();
  const target = current.items.find((i) => i.id === id);
  if (!target) return current;
  const nextPinned = !target.pinned;
  const now = new Date().toISOString();
  const next = saveUnifiedMemory({
    ...current,
    items: current.items.map((i) => (i.id === id ? { ...i, pinned: nextPinned, updatedAt: now } : i)),
  });
  if (cloudSyncState.authenticated) {
    setCloudSyncState({ phase: 'saving', error: null });
    void fetch(`/api/memory/vault/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ pinned: nextPinned }),
    })
      .then((res) => {
        if (!res.ok) throw new Error('patch failed');
        setCloudSyncState({ phase: 'synced', lastSyncedAt: new Date().toISOString(), error: null });
      })
      .catch(() => {
        setCloudSyncState({ phase: 'error', error: 'Could not update pin state in D1.' });
      });
  }
  return next;
}

export function toggleActiveMemoryItem(id: string): UnifiedMemoryState {
  const current = loadUnifiedMemory();
  const target = current.items.find((i) => i.id === id);
  if (!target) return current;
  const nextActive = !target.active;
  const now = new Date().toISOString();
  const next = saveUnifiedMemory({
    ...current,
    items: current.items.map((i) => (i.id === id ? { ...i, active: nextActive, updatedAt: now } : i)),
  });
  if (cloudSyncState.authenticated) {
    setCloudSyncState({ phase: 'saving', error: null });
    void fetch(`/api/memory/vault/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ active: nextActive }),
    })
      .then((res) => {
        if (!res.ok) throw new Error('patch failed');
        setCloudSyncState({ phase: 'synced', lastSyncedAt: new Date().toISOString(), error: null });
      })
      .catch(() => {
        setCloudSyncState({ phase: 'error', error: 'Could not update active state in D1.' });
      });
  }
  return next;
}

export function clearMemoryItems(): UnifiedMemoryState {
  const current = loadUnifiedMemory();
  const next = saveUnifiedMemory({ ...current, items: [] });
  if (cloudSyncState.authenticated) {
    setCloudSyncState({ phase: 'saving', error: null });
    void fetch('/api/memory/vault', {
      method: 'DELETE',
      credentials: 'include',
    })
      .then((res) => {
        if (!res.ok) throw new Error('clear failed');
        setCloudSyncState({ phase: 'synced', lastSyncedAt: new Date().toISOString(), error: null });
      })
      .catch(() => {
        setCloudSyncState({ phase: 'error', error: 'Could not clear cloud vault.' });
      });
  }
  return next;
}

export function clearMemoryItemsByCategory(category?: string): UnifiedMemoryState {
  const raw = String(category || '').trim().toLowerCase();
  if (!raw || raw === 'all') {
    return clearMemoryItems();
  }
  const normalized = normalizeMemoryCategory(raw);
  const current = loadUnifiedMemory();
  const removed = current.items.filter((i) => normalizeMemoryCategory(i.category) === normalized);
  const next = saveUnifiedMemory({
    ...current,
    items: current.items.filter((i) => normalizeMemoryCategory(i.category) !== normalized),
  });
  if (cloudSyncState.authenticated) {
    for (const item of removed) {
      void fetch(`/api/memory/vault/${encodeURIComponent(item.id)}`, {
        method: 'DELETE',
        credentials: 'include',
      }).catch(() => {});
    }
  }
  return next;
}

export function resetUnifiedProfile(): UnifiedMemoryState {
  const current = loadUnifiedMemory();
  const next = saveUnifiedMemory({
    ...current,
    profile: createEmptyUnifiedMemory().profile,
  });
  scheduleProfileCloudSync(next);
  return next;
}

export function exportUnifiedMemoryJson(): string {
  return JSON.stringify(loadUnifiedMemory(), null, 2);
}

export async function importUnifiedMemoryJson(
  rawJson: string,
  mode: 'merge' | 'replace' = 'merge',
): Promise<{ ok: true; state: UnifiedMemoryState; addedCount: number; syncedToCloud: boolean } | { ok: false; error: string }> {
  try {
    const parsed = JSON.parse(rawJson);
    const incoming = sanitizeState(parsed);

    if (cloudSyncState.authenticated) {
      setCloudSyncState({ phase: 'saving', error: null });
      const res = await fetch('/api/memory/vault/import', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode,
          enabled: incoming.enabled,
          profile: incoming.profile,
          items: incoming.items,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        success?: boolean;
        importedCount?: number;
        items?: UnifiedMemoryItem[];
        error?: string;
      };
      if (!res.ok || !data.success) {
        setCloudSyncState({ phase: 'error', error: data.error || 'Cloud import failed.' });
        return { ok: false, error: data.error || 'Cloud import failed.' };
      }
      const fresh = await hydrateMemoryFromCloud();
      return {
        ok: true,
        state: fresh,
        addedCount: Number(data.importedCount ?? incoming.items.length),
        syncedToCloud: true,
      };
    }

    if (mode === 'replace') {
      const saved = saveUnifiedMemory(incoming);
      return { ok: true, state: saved, addedCount: saved.items.length, syncedToCloud: false };
    }

    const current = loadUnifiedMemory();
    const mergedProfile: UnifiedUserProfile = {
      name: incoming.profile.name || current.profile.name,
      age: incoming.profile.age || current.profile.age,
      country: incoming.profile.country || current.profile.country,
      preferredLanguage: incoming.profile.preferredLanguage || current.profile.preferredLanguage,
      profession: incoming.profile.profession || current.profile.profession,
      timezone: incoming.profile.timezone || current.profile.timezone,
      techStack: incoming.profile.techStack || current.profile.techStack,
      expertiseLevel: incoming.profile.expertiseLevel || current.profile.expertiseLevel,
      communicationStyle: incoming.profile.communicationStyle || current.profile.communicationStyle,
      responseLength: incoming.profile.responseLength || current.profile.responseLength,
      customInstructions: incoming.profile.customInstructions || current.profile.customInstructions,
      goalsProjects: incoming.profile.goalsProjects || current.profile.goalsProjects,
      customNotes: Array.from(new Set([...current.profile.customNotes, ...incoming.profile.customNotes])).slice(0, 50),
    };
    const seen = new Set(current.items.map((i) => `${i.category}:${i.key.toLowerCase()}:${i.value.toLowerCase()}`));
    const additions: UnifiedMemoryItem[] = [];
    for (const item of incoming.items) {
      const sig = `${item.category}:${item.key.toLowerCase()}:${item.value.toLowerCase()}`;
      if (!seen.has(sig)) {
        seen.add(sig);
        additions.push(item);
      }
    }
    const saved = saveUnifiedMemory({
      ...current,
      enabled: incoming.enabled,
      profile: mergedProfile,
      items: [...additions, ...current.items].slice(0, 500),
    });
    return { ok: true, state: saved, addedCount: additions.length, syncedToCloud: false };
  } catch {
    return { ok: false, error: 'Invalid memory backup file. Please choose a valid JSON export.' };
  }
}

const IGNORED_NAME_WORDS = new Set([
  'a', 'an', 'the', 'good', 'fine', 'great', 'tired', 'happy', 'sad', 'ready', 'sorry', 'here',
  'sure', 'okay', 'ok', 'busy', 'back', 'going', 'trying', 'looking', 'asking', 'working', 'building',
  'not', 'very', 'really', 'just', 'still', 'also', 'always', 'never', 'testing', 'curious', 'confused',
  'interested', 'excited', 'worried', 'afraid', 'glad', 'from', 'in', 'at', 'on', 'done', 'new', 'old',
]);

export function extractAndSaveMemoriesFromMessage(
  userText: string,
  sourceSessionId?: string,
): UnifiedMemoryItem[] {
  const current = loadUnifiedMemory();
  if (!current.enabled) return [];

  const text = userText.trim();
  if (!text || text.length < 4 || text.length > 4000) return [];
  if (/^(what|who|when|where|why|how|do you remember|did i tell|remind me what)/i.test(text)) {
    return [];
  }

  const saved: UnifiedMemoryItem[] = [];
  let profileUpdates: Partial<UnifiedUserProfile> | null = null;

  const nameMatch =
    text.match(/\b(?:my name is|call me)\s+([A-Z][a-zA-Z'-]{1,24}(?:\s+[A-Z][a-zA-Z'-]{1,24})?)/) ||
    text.match(/\b(?:i am|i'm)\s+([A-Z][a-zA-Z'-]{2,20})(?:[.,!?\s]|$)/);
  if (nameMatch) {
    const candidate = nameMatch[1].trim();
    const firstWord = candidate.split(/\s+/)[0].toLowerCase();
    if (!IGNORED_NAME_WORDS.has(firstWord) && candidate.length >= 2) {
      profileUpdates = { ...(profileUpdates || {}), name: candidate };
      const { item } = upsertMemoryItem({
        category: 'fact',
        key: 'Name',
        value: candidate,
        sourceSessionId,
        pinned: true,
      });
      saved.push(item);
    }
  }

  const ageMatch = text.match(/\b(?:i am|i'm|my age is)\s+(\d{2})(?:\s+years?\s+old)?\b/i);
  if (ageMatch) {
    const ageNum = Number(ageMatch[1]);
    if (ageNum >= 13 && ageNum <= 115) {
      profileUpdates = { ...(profileUpdates || {}), age: String(ageNum) };
      const { item } = upsertMemoryItem({
        category: 'fact',
        key: 'Age',
        value: String(ageNum),
        sourceSessionId,
      });
      saved.push(item);
    }
  }

  const locMatch = text.match(/\b(?:i live in|i am from|i'm from|i'm based in|located in)\s+([A-Za-z][A-Za-z\s,'-]{1,40}?)(?=[.!?\n,;]|$|\s+(?:and|but|so)\b)/i);
  if (locMatch) {
    const location = locMatch[1].trim();
    if (location.length >= 2 && location.length <= 45) {
      profileUpdates = { ...(profileUpdates || {}), country: location };
      const { item } = upsertMemoryItem({
        category: 'fact',
        key: 'Location',
        value: location,
        sourceSessionId,
      });
      saved.push(item);
    }
  }

  const langMatch = text.match(/\b(?:my preferred language is|my language is|please speak in|respond in|reply in)\s+([A-Za-z][A-Za-z\s()-]{1,28}?)(?=[.!?\n,;]|$|\s+(?:and|but|please)\b)/i);
  if (langMatch) {
    const lang = langMatch[1].trim();
    if (lang.length >= 2 && !/^(short|brief|detail|plain|simple|code|json|english terms)$/i.test(lang)) {
      profileUpdates = { ...(profileUpdates || {}), preferredLanguage: lang };
      const { item } = upsertMemoryItem({
        category: 'preference',
        key: 'Preferred Language',
        value: lang,
        sourceSessionId,
      });
      saved.push(item);
    }
  }

  const rememberMatch = text.match(/\b(?:remember that|please remember|don't forget that|note that)\s+([^.!?\n]{4,220})/i);
  if (rememberMatch) {
    const value = rememberMatch[1].trim();
    const { item } = upsertMemoryItem({
      category: 'fact',
      key: value.slice(0, 38),
      value,
      sourceSessionId,
      pinned: true,
    });
    saved.push(item);
  }

  const reminderMatch =
    text.match(/\b(?:remind me to|reminder:|my birthday is|my deadline is|deadline is|meeting on|appointment on)\s+([^.!?\n]{3,180})/i);
  if (reminderMatch) {
    const full = reminderMatch[0].trim();
    const val = reminderMatch[1].trim();
    const isBirthday = /birthday/i.test(full);
    const isDeadline = /deadline/i.test(full);
    const isMeeting = /meeting|appointment/i.test(full);
    const key = isBirthday ? 'Birthday' : isDeadline ? 'Deadline' : isMeeting ? 'Scheduled Event' : 'Reminder';
    const { item } = upsertMemoryItem({
      category: 'workflow',
      key,
      value: isBirthday || isDeadline ? val : full,
      sourceSessionId,
      pinned: true,
    });
    saved.push(item);
  }

  const projectMatch = text.match(/\b(?:my project is|i am building|i'm building|i am working on|i'm working on|my goal is to|my goal is)\s+([^.!?\n]{3,180})/i);
  if (projectMatch) {
    const prefix = projectMatch[0].toLowerCase();
    const key = prefix.includes('goal') ? 'Goal' : 'Active Project';
    const { item } = upsertMemoryItem({
      category: 'project',
      key,
      value: projectMatch[1].trim(),
      sourceSessionId,
    });
    saved.push(item);
  }

  const favMatch = text.match(/\bmy fav(?:ou)?rite\s+([a-zA-Z\s]{2,25}?)\s+is\s+([^.!?\n]{2,100})/i);
  if (favMatch) {
    const topic = favMatch[1].trim();
    const favVal = favMatch[2].trim();
    const { item } = upsertMemoryItem({
      category: 'preference',
      key: `Favorite ${topic.charAt(0).toUpperCase()}${topic.slice(1)}`,
      value: favVal,
      sourceSessionId,
    });
    saved.push(item);
  } else {
    const prefMatch = text.match(/\b(?:i prefer|i always like|i really love|i love using)\s+([^.!?\n]{3,140})/i);
    if (prefMatch) {
      const val = prefMatch[1].trim();
      const { item } = upsertMemoryItem({
        category: 'preference',
        key: 'Preference',
        value: val,
        sourceSessionId,
      });
      saved.push(item);
    }
  }

  if (profileUpdates) {
    updateUnifiedProfile(profileUpdates);
  }

  return saved;
}

export function buildMemoryContextSummary(state?: UnifiedMemoryState): string {
  const mem = state || loadUnifiedMemory();
  if (!mem.enabled) return '';

  const lines: string[] = [];
  const p = mem.profile;
  const profileLines: string[] = [];
  if (p.name) profileLines.push(`- Name: ${p.name}`);
  if (p.age) profileLines.push(`- Age: ${p.age}`);
  if (p.country) profileLines.push(`- Country/Location: ${p.country}`);
  if (p.timezone) profileLines.push(`- Timezone: ${p.timezone}`);
  if (p.preferredLanguage) profileLines.push(`- Preferred Language: ${p.preferredLanguage}`);
  if (p.profession) profileLines.push(`- Profession / Role: ${p.profession}`);
  if (p.techStack) profileLines.push(`- Technical Stack: ${p.techStack}`);
  if (p.expertiseLevel) profileLines.push(`- Expertise Level: ${p.expertiseLevel}`);
  if (p.communicationStyle) profileLines.push(`- Communication Style: ${p.communicationStyle}`);
  if (p.responseLength) profileLines.push(`- Preferred Response Length: ${p.responseLength}`);
  if (p.goalsProjects) profileLines.push(`- Goals & Current Projects: ${p.goalsProjects}`);
  if (p.customInstructions) profileLines.push(`- Custom User Directive: ${p.customInstructions}`);
  if (p.customNotes.length > 0) {
    profileLines.push(`- Notes & Style Preferences: ${p.customNotes.slice(0, 15).join(' | ')}`);
  }
  if (profileLines.length > 0) {
    lines.push('User Profile:');
    lines.push(...profileLines);
  }

  const activeItems = mem.items.filter((i) => i.active !== false);
  const ordered = [
    ...activeItems.filter((i) => i.pinned),
    ...activeItems.filter((i) => !i.pinned && normalizeMemoryCategory(i.category) === 'instruction'),
    ...activeItems.filter((i) => !i.pinned && normalizeMemoryCategory(i.category) === 'preference'),
    ...activeItems.filter((i) => !i.pinned && normalizeMemoryCategory(i.category) === 'project'),
    ...activeItems.filter((i) => !i.pinned && normalizeMemoryCategory(i.category) === 'workflow'),
    ...activeItems.filter((i) => !i.pinned && normalizeMemoryCategory(i.category) === 'fact'),
  ];

  const seen = new Set<string>();
  const unique = ordered.filter((item) => {
    if (seen.has(item.id)) return false;
    seen.add(item.id);
    return true;
  });

  if (unique.length > 0) {
    lines.push('Active Memory Vault Entries:');
    let chars = lines.join('\n').length;
    for (const item of unique.slice(0, 60)) {
      const cat = MEMORY_CATEGORY_META[normalizeMemoryCategory(item.category)].shortLabel;
      const pinTag = item.pinned ? ' [PINNED]' : '';
      const entry = `- [${cat}]${pinTag} ${item.key}: ${item.value}`;
      if (chars + entry.length > 3000) break;
      lines.push(entry);
      chars += entry.length + 1;
    }
  }

  return lines.join('\n').trim();
}

export function getTotalSavedMemoryCount(state?: UnifiedMemoryState): number {
  const mem = state || loadUnifiedMemory();
  const p = mem.profile;
  let profileFields = 0;
  for (const val of [
    p.name,
    p.age,
    p.country,
    p.preferredLanguage,
    p.profession,
    p.timezone,
    p.techStack,
    p.expertiseLevel,
    p.communicationStyle,
    p.responseLength,
    p.customInstructions,
    p.goalsProjects,
  ]) {
    if (val) profileFields++;
  }
  profileFields += p.customNotes.length;
  return mem.items.filter((i) => i.active !== false).length + profileFields;
}

// ── Prompt Templates (Cloudflare D1 Synced + Local Fallback) ────────────────

function emitTemplatesUpdated(): void {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(TEMPLATES_UPDATED_EVENT));
  }
}

function saveLocalTemplates(list: CustomPromptTemplate[]): CustomPromptTemplate[] {
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(CUSTOM_TEMPLATES_STORAGE_KEY, JSON.stringify(list));
      emitTemplatesUpdated();
    } catch {
      // Ignore storage error
    }
  }
  return list;
}

export function loadCustomTemplates(): CustomPromptTemplate[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(CUSTOM_TEMPLATES_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .map((t): CustomPromptTemplate | null => {
        if (!t || typeof t !== 'object') return null;
        const obj = t as Record<string, unknown>;
        const label = sanitizeString(obj.label, 60);
        const prompt = sanitizeString(obj.prompt, 4000);
        if (!label || !prompt) return null;
        return {
          id: sanitizeString(obj.id, 80) || makeId('tpl'),
          label,
          prompt,
          category: sanitizeString(obj.category, 40) || 'General',
          tone: sanitizeString(obj.tone, 24) || 'cyan',
          createdAt: sanitizeString(obj.createdAt, 48) || new Date().toISOString(),
          updatedAt: sanitizeString(obj.updatedAt, 48) || undefined,
        };
      })
      .filter((t): t is CustomPromptTemplate => Boolean(t));
  } catch {
    return [];
  }
}

export async function hydrateTemplatesFromCloud(): Promise<{
  authenticated: boolean;
  templates: CustomPromptTemplate[];
}> {
  if (typeof window === 'undefined') return { authenticated: false, templates: [] };
  try {
    const res = await fetch('/api/templates', { credentials: 'include', cache: 'no-store' });
    const data = (await res.json().catch(() => ({}))) as {
      authenticated?: boolean;
      templates?: CustomPromptTemplate[];
    };
    if (!data.authenticated) {
      return { authenticated: false, templates: loadCustomTemplates() };
    }
    const list = Array.isArray(data.templates) ? data.templates : [];
    saveLocalTemplates(list);
    return { authenticated: true, templates: list };
  } catch {
    return { authenticated: false, templates: loadCustomTemplates() };
  }
}

export function addCustomTemplate(
  label: string,
  prompt: string,
  tone = 'cyan',
  category = 'General',
): CustomPromptTemplate[] {
  const current = loadCustomTemplates();
  const now = new Date().toISOString();
  const optimistic: CustomPromptTemplate = {
    id: makeId('tpl'),
    label: label.trim().slice(0, 60),
    prompt: prompt.trim().slice(0, 4000),
    category: category.trim().slice(0, 40) || 'General',
    tone,
    createdAt: now,
    updatedAt: now,
  };
  const next = saveLocalTemplates([optimistic, ...current].slice(0, 100));

  if (cloudSyncState.authenticated) {
    void fetch('/api/templates', {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        label: optimistic.label,
        prompt: optimistic.prompt,
        category: optimistic.category,
        tone: optimistic.tone,
      }),
    })
      .then(async (res) => {
        const data = (await res.json().catch(() => ({}))) as { template?: CustomPromptTemplate };
        if (res.ok && data.template?.id) {
          const latest = loadCustomTemplates();
          saveLocalTemplates(latest.map((t) => (t.id === optimistic.id ? data.template! : t)));
        }
      })
      .catch(() => {});
  }
  return next;
}

export function updateCustomTemplate(
  id: string,
  updates: { label?: string; prompt?: string; category?: string; tone?: string },
): CustomPromptTemplate[] {
  const current = loadCustomTemplates();
  const now = new Date().toISOString();
  const next = saveLocalTemplates(
    current.map((t) =>
      t.id === id
        ? {
            ...t,
            label: updates.label !== undefined ? updates.label.trim().slice(0, 60) || t.label : t.label,
            prompt: updates.prompt !== undefined ? updates.prompt.trim().slice(0, 4000) || t.prompt : t.prompt,
            category: updates.category !== undefined ? updates.category.trim().slice(0, 40) || 'General' : t.category,
            tone: updates.tone !== undefined ? updates.tone : t.tone,
            updatedAt: now,
          }
        : t,
    ),
  );
  if (cloudSyncState.authenticated) {
    void fetch(`/api/templates/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(updates),
    }).catch(() => {});
  }
  return next;
}

export function deleteCustomTemplate(id: string): CustomPromptTemplate[] {
  const next = saveLocalTemplates(loadCustomTemplates().filter((t) => t.id !== id));
  if (cloudSyncState.authenticated) {
    void fetch(`/api/templates/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      credentials: 'include',
    }).catch(() => {});
  }
  return next;
}
