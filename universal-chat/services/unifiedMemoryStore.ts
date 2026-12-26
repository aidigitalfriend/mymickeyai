/**
 * unifiedMemoryStore — Single cross-session Unified Memory & Custom Templates store
 * Persisted in localStorage (`mickey_unified_memory_v1` / `mickey_custom_templates_v1`)
 * with instant same-tab and cross-tab sync.
 */

export const UNIFIED_MEMORY_STORAGE_KEY = 'mickey_unified_memory_v1';
export const CUSTOM_TEMPLATES_STORAGE_KEY = 'mickey_custom_templates_v1';
export const MEMORY_UPDATED_EVENT = 'mickey:memory-updated';
export const TEMPLATES_UPDATED_EVENT = 'mickey:templates-updated';

export type MemoryCategory =
  | 'profile'
  | 'facts'
  | 'dates_reminders'
  | 'preferences'
  | 'auto_learned';

export const MEMORY_CATEGORY_META: Record<
  MemoryCategory,
  { label: string; shortLabel: string; colorClass: string; dotClass: string; borderClass: string }
> = {
  profile: {
    label: 'Profile',
    shortLabel: 'PROFILE',
    colorClass: 'text-[#ffaa00]',
    dotClass: 'bg-[#ffaa00]',
    borderClass: 'border-[#ffaa00]/40 bg-[#120c02]',
  },
  facts: {
    label: 'Facts',
    shortLabel: 'FACT',
    colorClass: 'text-[#00f0ff]',
    dotClass: 'bg-[#00f0ff]',
    borderClass: 'border-[#00f0ff]/40 bg-[#031018]',
  },
  dates_reminders: {
    label: 'Dates & Reminders',
    shortLabel: 'REMINDER',
    colorClass: 'text-[#00ff88]',
    dotClass: 'bg-[#00ff88]',
    borderClass: 'border-[#00ff88]/40 bg-[#03120c]',
  },
  preferences: {
    label: 'Preferences',
    shortLabel: 'PREF',
    colorClass: 'text-violet-300',
    dotClass: 'bg-violet-400',
    borderClass: 'border-violet-400/40 bg-[#0c0614]',
  },
  auto_learned: {
    label: 'Auto-Learned',
    shortLabel: 'LEARNED',
    colorClass: 'text-fuchsia-300',
    dotClass: 'bg-fuchsia-400',
    borderClass: 'border-fuchsia-400/40 bg-[#140614]',
  },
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
}

export interface UnifiedUserProfile {
  name: string;
  age: string;
  country: string;
  preferredLanguage: string;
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
  tone?: string;
  createdAt: string;
}

const VALID_CATEGORIES = new Set<MemoryCategory>([
  'profile',
  'facts',
  'dates_reminders',
  'preferences',
  'auto_learned',
]);

export function normalizeMemoryCategory(raw: unknown): MemoryCategory {
  const s = String(raw || '').trim().toLowerCase();
  if (VALID_CATEGORIES.has(s as MemoryCategory)) return s as MemoryCategory;
  if (s.includes('remind') || s.includes('date') || s.includes('event') || s.includes('birthday') || s.includes('deadline')) {
    return 'dates_reminders';
  }
  if (s.includes('pref') || s.includes('like') || s.includes('style') || s.includes('hobby')) {
    return 'preferences';
  }
  if (s.includes('prof') || s.includes('name') || s.includes('age') || s.includes('country') || s.includes('lang')) {
    return 'profile';
  }
  if (s.includes('auto') || s.includes('learn')) {
    return 'auto_learned';
  }
  return 'facts';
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
      customNotes: [],
    },
    items: [],
    updatedAt: new Date().toISOString(),
  };
}

function makeId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `mem-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

function sanitizeString(val: unknown, maxLen: number): string {
  return typeof val === 'string' ? val.trim().slice(0, maxLen) : '';
}

function sanitizeItem(raw: unknown): UnifiedMemoryItem | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  const value = sanitizeString(obj.value ?? obj.content, 1000);
  if (!value) return null;
  const category = normalizeMemoryCategory(obj.category ?? obj.type);
  const key = sanitizeString(obj.key ?? obj.title, 80) || value.slice(0, 40);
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
  };
}

function sanitizeState(raw: unknown): UnifiedMemoryState {
  const empty = createEmptyUnifiedMemory();
  if (!raw || typeof raw !== 'object') return empty;
  const obj = raw as Record<string, unknown>;
  const rawProfile = obj.profile && typeof obj.profile === 'object'
    ? (obj.profile as Record<string, unknown>)
    : {};
  const rawNotes = Array.isArray(rawProfile.customNotes) ? rawProfile.customNotes : [];
  const customNotes = rawNotes
    .map((n) => sanitizeString(n, 300))
    .filter(Boolean)
    .slice(0, 40);
  const rawItems = Array.isArray(obj.items) ? obj.items : [];
  const items = rawItems
    .map(sanitizeItem)
    .filter((i): i is UnifiedMemoryItem => Boolean(i))
    .slice(0, 500);

  return {
    version: 1,
    enabled: typeof obj.enabled === 'boolean' ? obj.enabled : true,
    profile: {
      name: sanitizeString(rawProfile.name, 80),
      age: sanitizeString(rawProfile.age, 12),
      country: sanitizeString(rawProfile.country, 80),
      preferredLanguage: sanitizeString(rawProfile.preferredLanguage, 60),
      customNotes,
    },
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

export function setUnifiedMemoryEnabled(enabled: boolean): UnifiedMemoryState {
  const current = loadUnifiedMemory();
  return saveUnifiedMemory({ ...current, enabled });
}

export function updateUnifiedProfile(updates: Partial<UnifiedUserProfile>): UnifiedMemoryState {
  const current = loadUnifiedMemory();
  return saveUnifiedMemory({
    ...current,
    profile: {
      ...current.profile,
      ...updates,
      customNotes: Array.isArray(updates.customNotes)
        ? updates.customNotes.map((n) => n.trim()).filter(Boolean).slice(0, 40)
        : current.profile.customNotes,
    },
  });
}

export interface UpsertMemoryInput {
  id?: string;
  category: MemoryCategory;
  key: string;
  value: string;
  sourceSessionId?: string;
  pinned?: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export function upsertMemoryItem(input: UpsertMemoryInput): { state: UnifiedMemoryState; item: UnifiedMemoryItem } {
  const current = loadUnifiedMemory();
  const value = input.value.trim().slice(0, 1000);
  const category = normalizeMemoryCategory(input.category);
  const key = (input.key.trim() || value.slice(0, 40)).slice(0, 80);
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
        (i.category === category && i.key.trim().toLowerCase() === normalizedKey) ||
        i.value.trim().toLowerCase() === normalizedValue,
    );
  }

  let savedItem: UnifiedMemoryItem;
  let nextItems: UnifiedMemoryItem[];

  if (existingIdx >= 0) {
    const prev = current.items[existingIdx];
    savedItem = {
      ...prev,
      category,
      key,
      value,
      sourceSessionId: input.sourceSessionId || prev.sourceSessionId,
      pinned: input.pinned !== undefined ? input.pinned : prev.pinned,
      updatedAt: now,
    };
    nextItems = current.items.map((item, idx) => (idx === existingIdx ? savedItem : item));
  } else {
    savedItem = {
      id: input.id || makeId(),
      category,
      key,
      value,
      sourceSessionId: input.sourceSessionId,
      createdAt: input.createdAt || now,
      updatedAt: input.updatedAt || now,
      pinned: Boolean(input.pinned),
    };
    nextItems = [savedItem, ...current.items].slice(0, 500);
  }

  const state = saveUnifiedMemory({ ...current, items: nextItems });
  return { state, item: savedItem };
}

export function deleteMemoryItem(id: string): UnifiedMemoryState {
  const current = loadUnifiedMemory();
  return saveUnifiedMemory({
    ...current,
    items: current.items.filter((i) => i.id !== id),
  });
}

export function togglePinMemoryItem(id: string): UnifiedMemoryState {
  const current = loadUnifiedMemory();
  const now = new Date().toISOString();
  return saveUnifiedMemory({
    ...current,
    items: current.items.map((i) => (i.id === id ? { ...i, pinned: !i.pinned, updatedAt: now } : i)),
  });
}

export function clearMemoryItems(): UnifiedMemoryState {
  const current = loadUnifiedMemory();
  return saveUnifiedMemory({ ...current, items: [] });
}

export function clearMemoryItemsByCategory(category?: string): UnifiedMemoryState {
  const raw = String(category || '').trim().toLowerCase();
  if (!raw || raw === 'all') {
    return clearMemoryItems();
  }
  const normalized = normalizeMemoryCategory(raw);
  const current = loadUnifiedMemory();
  return saveUnifiedMemory({
    ...current,
    items: current.items.filter((i) => i.category !== normalized),
  });
}

export function resetUnifiedProfile(): UnifiedMemoryState {
  const current = loadUnifiedMemory();
  return saveUnifiedMemory({
    ...current,
    profile: { name: '', age: '', country: '', preferredLanguage: '', customNotes: [] },
  });
}

export function exportUnifiedMemoryJson(): string {
  return JSON.stringify(loadUnifiedMemory(), null, 2);
}

export function importUnifiedMemoryJson(
  rawJson: string,
  mode: 'merge' | 'replace' = 'merge',
): { ok: true; state: UnifiedMemoryState; addedCount: number } | { ok: false; error: string } {
  try {
    const parsed = JSON.parse(rawJson);
    const incoming = sanitizeState(parsed);
    if (mode === 'replace') {
      const saved = saveUnifiedMemory(incoming);
      return { ok: true, state: saved, addedCount: saved.items.length };
    }
    const current = loadUnifiedMemory();
    const mergedProfile: UnifiedUserProfile = {
      name: incoming.profile.name || current.profile.name,
      age: incoming.profile.age || current.profile.age,
      country: incoming.profile.country || current.profile.country,
      preferredLanguage: incoming.profile.preferredLanguage || current.profile.preferredLanguage,
      customNotes: Array.from(new Set([...current.profile.customNotes, ...incoming.profile.customNotes])).slice(0, 40),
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
    return { ok: true, state: saved, addedCount: additions.length };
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

/**
 * Lightweight, deterministic post-turn memory extractor.
 * Saves user-shared facts, profile details, preferences, projects, and reminders automatically.
 */
export function extractAndSaveMemoriesFromMessage(
  userText: string,
  sourceSessionId?: string,
): UnifiedMemoryItem[] {
  const current = loadUnifiedMemory();
  if (!current.enabled) return [];

  const text = userText.trim();
  if (!text || text.length < 4 || text.length > 4000) return [];
  // Skip pure questions when they look like recall queries ("what is my name?")
  if (/^(what|who|when|where|why|how|do you remember|did i tell|remind me what)/i.test(text)) {
    return [];
  }

  const saved: UnifiedMemoryItem[] = [];
  let profileUpdates: Partial<UnifiedUserProfile> | null = null;

  // 1. Name
  const nameMatch =
    text.match(/\b(?:my name is|call me)\s+([A-Z][a-zA-Z'-]{1,24}(?:\s+[A-Z][a-zA-Z'-]{1,24})?)/) ||
    text.match(/\b(?:i am|i'm)\s+([A-Z][a-zA-Z'-]{2,20})(?:[.,!?\s]|$)/);
  if (nameMatch) {
    const candidate = nameMatch[1].trim();
    const firstWord = candidate.split(/\s+/)[0].toLowerCase();
    if (!IGNORED_NAME_WORDS.has(firstWord) && candidate.length >= 2) {
      profileUpdates = { ...(profileUpdates || {}), name: candidate };
      const { item } = upsertMemoryItem({
        category: 'profile',
        key: 'Name',
        value: candidate,
        sourceSessionId,
        pinned: true,
      });
      saved.push(item);
    }
  }

  // 2. Age
  const ageMatch = text.match(/\b(?:i am|i'm|my age is)\s+(\d{2})(?:\s+years?\s+old)?\b/i);
  if (ageMatch) {
    const ageNum = Number(ageMatch[1]);
    if (ageNum >= 13 && ageNum <= 115) {
      profileUpdates = { ...(profileUpdates || {}), age: String(ageNum) };
      const { item } = upsertMemoryItem({
        category: 'profile',
        key: 'Age',
        value: String(ageNum),
        sourceSessionId,
      });
      saved.push(item);
    }
  }

  // 3. Country / Location
  const locMatch = text.match(/\b(?:i live in|i am from|i'm from|i'm based in|located in)\s+([A-Za-z][A-Za-z\s,'-]{1,40}?)(?=[.!?\n,;]|$|\s+(?:and|but|so)\b)/i);
  if (locMatch) {
    const location = locMatch[1].trim();
    if (location.length >= 2 && location.length <= 45) {
      profileUpdates = { ...(profileUpdates || {}), country: location };
      const { item } = upsertMemoryItem({
        category: 'profile',
        key: 'Location',
        value: location,
        sourceSessionId,
      });
      saved.push(item);
    }
  }

  // 4. Preferred Language
  const langMatch = text.match(/\b(?:my preferred language is|my language is|please speak in|respond in|reply in)\s+([A-Za-z][A-Za-z\s()-]{1,28}?)(?=[.!?\n,;]|$|\s+(?:and|but|please)\b)/i);
  if (langMatch) {
    const lang = langMatch[1].trim();
    if (lang.length >= 2 && !/^(short|brief|detail|plain|simple|code|json|english terms)$/i.test(lang)) {
      profileUpdates = { ...(profileUpdates || {}), preferredLanguage: lang };
      const { item } = upsertMemoryItem({
        category: 'profile',
        key: 'Preferred Language',
        value: lang,
        sourceSessionId,
      });
      saved.push(item);
    }
  }

  // 5. Explicit "remember that..." / "please remember..."
  const rememberMatch = text.match(/\b(?:remember that|please remember|don't forget that|note that)\s+([^.!?\n]{4,220})/i);
  if (rememberMatch) {
    const value = rememberMatch[1].trim();
    const { item } = upsertMemoryItem({
      category: 'facts',
      key: value.slice(0, 38),
      value,
      sourceSessionId,
      pinned: true,
    });
    saved.push(item);
  }

  // 6. Reminders & Dates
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
      category: 'dates_reminders',
      key,
      value: isBirthday || isDeadline ? val : full,
      sourceSessionId,
      pinned: true,
    });
    saved.push(item);
  }

  // 7. Projects & Goals
  const projectMatch = text.match(/\b(?:my project is|i am building|i'm building|i am working on|i'm working on|my goal is to|my goal is)\s+([^.!?\n]{3,180})/i);
  if (projectMatch) {
    const prefix = projectMatch[0].toLowerCase();
    const key = prefix.includes('goal') ? 'Goal' : 'Active Project';
    const { item } = upsertMemoryItem({
      category: 'auto_learned',
      key,
      value: projectMatch[1].trim(),
      sourceSessionId,
    });
    saved.push(item);
  }

  // 8. Preferences ("I prefer...", "My favorite X is Y")
  const favMatch = text.match(/\bmy fav(?:ou)?rite\s+([a-zA-Z\s]{2,25}?)\s+is\s+([^.!?\n]{2,100})/i);
  if (favMatch) {
    const topic = favMatch[1].trim();
    const favVal = favMatch[2].trim();
    const { item } = upsertMemoryItem({
      category: 'preferences',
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
        category: 'preferences',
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

/**
 * Compact, prioritized system-context summary of Unified Memory
 * injected into POST /api/studio/chat and POST /api/realtime/session.
 */
export function buildMemoryContextSummary(state?: UnifiedMemoryState): string {
  const mem = state || loadUnifiedMemory();
  if (!mem.enabled) return '';

  const lines: string[] = [];
  const p = mem.profile;
  const profileLines: string[] = [];
  if (p.name) profileLines.push(`- Name: ${p.name}`);
  if (p.age) profileLines.push(`- Age: ${p.age}`);
  if (p.country) profileLines.push(`- Country/Location: ${p.country}`);
  if (p.preferredLanguage) profileLines.push(`- Preferred Language: ${p.preferredLanguage}`);
  if (p.customNotes.length > 0) {
    profileLines.push(`- Notes & Style Preferences: ${p.customNotes.slice(0, 12).join(' | ')}`);
  }
  if (profileLines.length > 0) {
    lines.push('User Profile:');
    lines.push(...profileLines);
  }

  const ordered = [
    ...mem.items.filter((i) => i.pinned),
    ...mem.items.filter((i) => !i.pinned && i.category === 'dates_reminders'),
    ...mem.items.filter((i) => !i.pinned && i.category === 'preferences'),
    ...mem.items.filter((i) => !i.pinned && i.category === 'facts'),
    ...mem.items.filter((i) => !i.pinned && i.category === 'profile'),
    ...mem.items.filter((i) => !i.pinned && i.category === 'auto_learned'),
  ];

  // Dedupe while preserving priority order
  const seen = new Set<string>();
  const unique = ordered.filter((item) => {
    if (seen.has(item.id)) return false;
    seen.add(item.id);
    return true;
  });

  if (unique.length > 0) {
    lines.push('Remembered Vault Items:');
    let chars = lines.join('\n').length;
    for (const item of unique.slice(0, 50)) {
      const cat = MEMORY_CATEGORY_META[item.category].shortLabel;
      const pinTag = item.pinned ? ' [PINNED]' : '';
      const entry = `- [${cat}]${pinTag} ${item.key}: ${item.value}`;
      if (chars + entry.length > 2600) break;
      lines.push(entry);
      chars += entry.length + 1;
    }
  }

  return lines.join('\n').trim();
}

export function getTotalSavedMemoryCount(state?: UnifiedMemoryState): number {
  const mem = state || loadUnifiedMemory();
  let profileFields = 0;
  if (mem.profile.name) profileFields++;
  if (mem.profile.age) profileFields++;
  if (mem.profile.country) profileFields++;
  if (mem.profile.preferredLanguage) profileFields++;
  profileFields += mem.profile.customNotes.length;
  return mem.items.length + profileFields;
}

// ── Custom Prompt Templates (localStorage persisted) ────────────────────────

function emitTemplatesUpdated(): void {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(TEMPLATES_UPDATED_EVENT));
  }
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
        const label = sanitizeString(obj.label, 40);
        const prompt = sanitizeString(obj.prompt, 2000);
        if (!label || !prompt) return null;
        return {
          id: sanitizeString(obj.id, 80) || makeId(),
          label,
          prompt,
          tone: sanitizeString(obj.tone, 24) || 'cyan',
          createdAt: sanitizeString(obj.createdAt, 48) || new Date().toISOString(),
        };
      })
      .filter((t): t is CustomPromptTemplate => Boolean(t));
  } catch {
    return [];
  }
}

export function addCustomTemplate(label: string, prompt: string, tone = 'cyan'): CustomPromptTemplate[] {
  const current = loadCustomTemplates();
  const next: CustomPromptTemplate[] = [
    {
      id: makeId(),
      label: label.trim().slice(0, 40),
      prompt: prompt.trim().slice(0, 2000),
      tone,
      createdAt: new Date().toISOString(),
    },
    ...current,
  ].slice(0, 50);
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(CUSTOM_TEMPLATES_STORAGE_KEY, JSON.stringify(next));
      emitTemplatesUpdated();
    } catch {
      // Ignore storage error
    }
  }
  return next;
}

export function deleteCustomTemplate(id: string): CustomPromptTemplate[] {
  const next = loadCustomTemplates().filter((t) => t.id !== id);
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(CUSTOM_TEMPLATES_STORAGE_KEY, JSON.stringify(next));
      emitTemplatesUpdated();
    } catch {
      // Ignore storage error
    }
  }
  return next;
}
