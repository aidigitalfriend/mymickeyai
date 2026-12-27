/**
 * Cloudflare D1 Workspace Backend:
 *  - GET/PUT                         /api/memory/profile
 *  - GET/POST/DELETE                 /api/memory/vault
 *  - PATCH/DELETE                    /api/memory/vault/:id
 *  - POST                            /api/memory/vault/import
 *  - GET/POST                        /api/templates
 *  - PATCH/DELETE                    /api/templates/:id
 *  - GET                             /api/workspace/stats
 *  - loadServerUserMemoryContext()   (Injects D1 profile + active vault into chat & live voice)
 */
import {
  getAuthenticatedUserWithSubscription,
  type EnvMap,
} from './auth-billing';

interface D1QueryResult<T = Record<string, unknown>> {
  results?: T[];
  success?: boolean;
}

interface D1Statement {
  bind: (...values: unknown[]) => D1Statement;
  first: <T = Record<string, unknown>>() => Promise<T | null>;
  all: <T = Record<string, unknown>>() => Promise<D1QueryResult<T>>;
  run: () => Promise<{ success?: boolean }>;
}

interface D1Db {
  prepare: (sql: string) => D1Statement;
}

function getDb(env: EnvMap): D1Db | null {
  return env.DB && typeof (env.DB as D1Db).prepare === 'function' ? (env.DB as D1Db) : null;
}

function jsonResp(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  });
}

function cleanStr(val: unknown, maxLen: number): string {
  return typeof val === 'string' ? val.trim().slice(0, maxLen) : '';
}

export interface D1UserProfile {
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

export interface D1MemoryVaultItem {
  id: string;
  category: string;
  key: string;
  value: string;
  pinned: boolean;
  active: boolean;
  sourceSessionId?: string;
  createdAt: string;
  updatedAt: string;
}

export interface D1PromptTemplate {
  id: string;
  label: string;
  prompt: string;
  category: string;
  tone: string;
  createdAt: string;
  updatedAt: string;
}

function emptyProfile(): D1UserProfile {
  return {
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
  };
}

function normalizeCategory(raw: unknown): string {
  const s = String(raw || '').trim().toLowerCase();
  if (
    s === 'preference' ||
    s === 'project' ||
    s === 'fact' ||
    s === 'workflow' ||
    s === 'instruction' ||
    s === 'profile' ||
    s === 'facts' ||
    s === 'dates_reminders' ||
    s === 'preferences' ||
    s === 'auto_learned'
  ) {
    return s;
  }
  if (s.includes('pref') || s.includes('style')) return 'preference';
  if (s.includes('proj') || s.includes('goal')) return 'project';
  if (s.includes('work') || s.includes('process') || s.includes('remind') || s.includes('date')) return 'workflow';
  if (s.includes('inst') || s.includes('rule')) return 'instruction';
  return 'fact';
}

function parseNotesJson(raw: unknown): string[] {
  if (Array.isArray(raw)) {
    return raw.map((v) => cleanStr(v, 300)).filter(Boolean).slice(0, 50);
  }
  if (typeof raw === 'string' && raw.trim()) {
    try {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        return parsed.map((v) => cleanStr(v, 300)).filter(Boolean).slice(0, 50);
      }
    } catch {
      return [];
    }
  }
  return [];
}

function rowToProfile(row: Record<string, unknown> | null): { enabled: boolean; profile: D1UserProfile; updatedAt: string | null } {
  if (!row) return { enabled: true, profile: emptyProfile(), updatedAt: null };
  return {
    enabled: row.enabled === undefined || row.enabled === null ? true : Number(row.enabled) !== 0,
    profile: {
      name: cleanStr(row.display_name, 80),
      age: cleanStr(row.age, 12),
      country: cleanStr(row.country, 80),
      preferredLanguage: cleanStr(row.preferred_language, 60),
      profession: cleanStr(row.profession, 100),
      timezone: cleanStr(row.timezone, 64),
      techStack: cleanStr(row.tech_stack, 240),
      expertiseLevel: cleanStr(row.expertise_level, 48),
      communicationStyle: cleanStr(row.communication_style, 80),
      responseLength: cleanStr(row.response_length, 48),
      customInstructions: cleanStr(row.custom_instructions, 1600),
      goalsProjects: cleanStr(row.goals_projects, 800),
      customNotes: parseNotesJson(row.custom_notes_json),
    },
    updatedAt: typeof row.updated_at === 'string' ? row.updated_at : null,
  };
}

function rowToMemoryItem(row: Record<string, unknown>): D1MemoryVaultItem {
  const updatedAt = typeof row.updated_at === 'string' ? row.updated_at : new Date().toISOString();
  const createdAt = typeof row.created_at === 'string' && row.created_at ? row.created_at : updatedAt;
  return {
    id: String(row.id || ''),
    category: normalizeCategory(row.category),
    key: cleanStr(row.key, 100) || 'Note',
    value: cleanStr(row.value, 1500),
    pinned: Number(row.pinned || 0) === 1,
    active: row.active === undefined || row.active === null ? true : Number(row.active) !== 0,
    sourceSessionId: typeof row.source_session_id === 'string' && row.source_session_id ? row.source_session_id : undefined,
    createdAt,
    updatedAt,
  };
}

function rowToTemplate(row: Record<string, unknown>): D1PromptTemplate {
  const updatedAt = typeof row.updated_at === 'string' ? row.updated_at : new Date().toISOString();
  const createdAt = typeof row.created_at === 'string' && row.created_at ? row.created_at : updatedAt;
  return {
    id: String(row.id || ''),
    label: cleanStr(row.label, 60),
    prompt: cleanStr(row.prompt, 4000),
    category: cleanStr(row.category, 40) || 'General',
    tone: cleanStr(row.tone, 24) || 'cyan',
    createdAt,
    updatedAt,
  };
}

async function readProfileRow(db: D1Db, userId: string): Promise<Record<string, unknown> | null> {
  return db
    .prepare(
      `SELECT user_id, enabled, display_name, age, country, preferred_language,
              profession, timezone, tech_stack, expertise_level, communication_style,
              response_length, custom_instructions, goals_projects, custom_notes_json, updated_at
       FROM user_profiles
       WHERE user_id = ?
       LIMIT 1`,
    )
    .bind(userId)
    .first<Record<string, unknown>>();
}

// ── 1. User Profile (GET / PUT /api/memory/profile) ─────────────────────────

export async function handleGetMemoryProfile(request: Request, env: EnvMap): Promise<Response> {
  const db = getDb(env);
  const auth = await getAuthenticatedUserWithSubscription(request, env);
  if (!auth.authenticated || !auth.user) {
    return jsonResp({
      success: true,
      authenticated: false,
      syncedToCloud: false,
      enabled: true,
      profile: emptyProfile(),
      updatedAt: null,
    });
  }
  if (!db) {
    return jsonResp({ success: false, error: 'Cloud storage temporarily unavailable.' }, 503);
  }
  try {
    const row = await readProfileRow(db, auth.user.id);
    const parsed = rowToProfile(row);
    // Pre-fill display name from account if blank
    if (!parsed.profile.name && auth.user.name) {
      parsed.profile.name = auth.user.name;
    }
    return jsonResp({
      success: true,
      authenticated: true,
      syncedToCloud: true,
      enabled: parsed.enabled,
      profile: parsed.profile,
      updatedAt: parsed.updatedAt,
    });
  } catch (err) {
    console.error('[memory:profile:get] failed:', err);
    return jsonResp({ success: false, error: 'Unable to load profile.' }, 500);
  }
}

export async function handlePutMemoryProfile(request: Request, env: EnvMap): Promise<Response> {
  const db = getDb(env);
  const auth = await getAuthenticatedUserWithSubscription(request, env);
  if (!auth.authenticated || !auth.user) {
    return jsonResp(
      { success: false, authenticated: false, error: 'Sign in to sync your profile across devices.' },
      401,
    );
  }
  if (!db) {
    return jsonResp({ success: false, error: 'Cloud storage temporarily unavailable.' }, 503);
  }

  let body: Record<string, unknown> = {};
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return jsonResp({ success: false, error: 'Invalid profile payload.' }, 400);
  }

  const p = (body.profile && typeof body.profile === 'object'
    ? body.profile
    : body) as Record<string, unknown>;

  try {
    const existingRow = await readProfileRow(db, auth.user.id);
    const prev = rowToProfile(existingRow);

    const enabled =
      typeof body.enabled === 'boolean'
        ? body.enabled
        : typeof p.enabled === 'boolean'
          ? p.enabled
          : prev.enabled;

    const next: D1UserProfile = {
      name: p.name !== undefined ? cleanStr(p.name, 80) : prev.profile.name,
      age: p.age !== undefined ? cleanStr(p.age, 12) : prev.profile.age,
      country: p.country !== undefined ? cleanStr(p.country, 80) : prev.profile.country,
      preferredLanguage:
        p.preferredLanguage !== undefined
          ? cleanStr(p.preferredLanguage, 60)
          : prev.profile.preferredLanguage,
      profession: p.profession !== undefined ? cleanStr(p.profession, 100) : prev.profile.profession,
      timezone: p.timezone !== undefined ? cleanStr(p.timezone, 64) : prev.profile.timezone,
      techStack: p.techStack !== undefined ? cleanStr(p.techStack, 240) : prev.profile.techStack,
      expertiseLevel:
        p.expertiseLevel !== undefined ? cleanStr(p.expertiseLevel, 48) : prev.profile.expertiseLevel,
      communicationStyle:
        p.communicationStyle !== undefined
          ? cleanStr(p.communicationStyle, 80)
          : prev.profile.communicationStyle,
      responseLength:
        p.responseLength !== undefined ? cleanStr(p.responseLength, 48) : prev.profile.responseLength,
      customInstructions:
        p.customInstructions !== undefined
          ? cleanStr(p.customInstructions, 1600)
          : prev.profile.customInstructions,
      goalsProjects:
        p.goalsProjects !== undefined ? cleanStr(p.goalsProjects, 800) : prev.profile.goalsProjects,
      customNotes:
        p.customNotes !== undefined ? parseNotesJson(p.customNotes) : prev.profile.customNotes,
    };

    const now = new Date().toISOString();

    await db
      .prepare(
        `INSERT INTO user_profiles (
           user_id, enabled, display_name, age, country, preferred_language,
           profession, timezone, tech_stack, expertise_level, communication_style,
           response_length, custom_instructions, goals_projects, custom_notes_json, updated_at
         ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(user_id) DO UPDATE SET
           enabled = excluded.enabled,
           display_name = excluded.display_name,
           age = excluded.age,
           country = excluded.country,
           preferred_language = excluded.preferred_language,
           profession = excluded.profession,
           timezone = excluded.timezone,
           tech_stack = excluded.tech_stack,
           expertise_level = excluded.expertise_level,
           communication_style = excluded.communication_style,
           response_length = excluded.response_length,
           custom_instructions = excluded.custom_instructions,
           goals_projects = excluded.goals_projects,
           custom_notes_json = excluded.custom_notes_json,
           updated_at = excluded.updated_at`,
      )
      .bind(
        auth.user.id,
        enabled ? 1 : 0,
        next.name,
        next.age,
        next.country,
        next.preferredLanguage,
        next.profession,
        next.timezone,
        next.techStack,
        next.expertiseLevel,
        next.communicationStyle,
        next.responseLength,
        next.customInstructions,
        next.goalsProjects,
        JSON.stringify(next.customNotes),
        now,
      )
      .run();

    return jsonResp({
      success: true,
      authenticated: true,
      syncedToCloud: true,
      enabled,
      profile: next,
      updatedAt: now,
    });
  } catch (err) {
    console.error('[memory:profile:put] failed:', err);
    return jsonResp({ success: false, error: 'Unable to save profile to cloud.' }, 500);
  }
}

// ── 2. Memory Vault CRUD (/api/memory/vault) ────────────────────────────────

export async function handleGetMemoryVault(request: Request, env: EnvMap): Promise<Response> {
  const db = getDb(env);
  const auth = await getAuthenticatedUserWithSubscription(request, env);
  if (!auth.authenticated || !auth.user) {
    return jsonResp({
      success: true,
      authenticated: false,
      syncedToCloud: false,
      items: [],
    });
  }
  if (!db) {
    return jsonResp({ success: false, error: 'Cloud storage temporarily unavailable.' }, 503);
  }
  try {
    const res = await db
      .prepare(
        `SELECT id, key, value, category, pinned, active, source_session_id, created_at, updated_at
         FROM user_memory
         WHERE user_id = ?
         ORDER BY pinned DESC, updated_at DESC
         LIMIT 500`,
      )
      .bind(auth.user.id)
      .all<Record<string, unknown>>();
    const items = (res.results || []).map(rowToMemoryItem);
    return jsonResp({
      success: true,
      authenticated: true,
      syncedToCloud: true,
      items,
    });
  } catch (err) {
    console.error('[memory:vault:get] failed:', err);
    return jsonResp({ success: false, error: 'Unable to load memory vault.' }, 500);
  }
}

export async function handlePostMemoryVault(request: Request, env: EnvMap): Promise<Response> {
  const db = getDb(env);
  const auth = await getAuthenticatedUserWithSubscription(request, env);
  if (!auth.authenticated || !auth.user) {
    return jsonResp(
      { success: false, authenticated: false, error: 'Sign in to save memories to the cloud.' },
      401,
    );
  }
  if (!db) {
    return jsonResp({ success: false, error: 'Cloud storage temporarily unavailable.' }, 503);
  }

  let body: Record<string, unknown> = {};
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return jsonResp({ success: false, error: 'Invalid memory payload.' }, 400);
  }

  const value = cleanStr(body.value, 1500);
  if (!value) {
    return jsonResp({ success: false, error: 'Memory value is required.' }, 400);
  }
  const category = normalizeCategory(body.category);
  const key = cleanStr(body.key, 100) || value.slice(0, 42);
  const pinned = Boolean(body.pinned);
  const active = body.active === undefined ? true : Boolean(body.active);
  const sourceSessionId = cleanStr(body.sourceSessionId, 120) || null;
  const now = new Date().toISOString();
  const id = cleanStr(body.id, 120) || `mem-${crypto.randomUUID()}`;

  try {
    await db
      .prepare(
        `INSERT INTO user_memory (id, user_id, key, value, category, pinned, active, source_session_id, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(user_id, category, key) DO UPDATE SET
           value = excluded.value,
           pinned = excluded.pinned,
           active = excluded.active,
           source_session_id = COALESCE(excluded.source_session_id, user_memory.source_session_id),
           updated_at = excluded.updated_at`,
      )
      .bind(
        id,
        auth.user.id,
        key,
        value,
        category,
        pinned ? 1 : 0,
        active ? 1 : 0,
        sourceSessionId,
        now,
        now,
      )
      .run();

    const savedRow = await db
      .prepare(
        `SELECT id, key, value, category, pinned, active, source_session_id, created_at, updated_at
         FROM user_memory
         WHERE user_id = ? AND category = ? AND key = ?
         LIMIT 1`,
      )
      .bind(auth.user.id, category, key)
      .first<Record<string, unknown>>();

    return jsonResp(
      {
        success: true,
        syncedToCloud: true,
        item: savedRow ? rowToMemoryItem(savedRow) : {
          id,
          category,
          key,
          value,
          pinned,
          active,
          sourceSessionId: sourceSessionId || undefined,
          createdAt: now,
          updatedAt: now,
        },
      },
      201,
    );
  } catch (err) {
    console.error('[memory:vault:post] failed:', err);
    return jsonResp({ success: false, error: 'Unable to save memory item.' }, 500);
  }
}

export async function handlePatchMemoryVaultItem(
  request: Request,
  env: EnvMap,
  itemId: string,
): Promise<Response> {
  const db = getDb(env);
  const auth = await getAuthenticatedUserWithSubscription(request, env);
  if (!auth.authenticated || !auth.user) {
    return jsonResp({ success: false, authenticated: false, error: 'Sign in required.' }, 401);
  }
  if (!db) {
    return jsonResp({ success: false, error: 'Cloud storage temporarily unavailable.' }, 503);
  }

  let body: Record<string, unknown> = {};
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return jsonResp({ success: false, error: 'Invalid update payload.' }, 400);
  }

  try {
    const existing = await db
      .prepare(
        `SELECT id, key, value, category, pinned, active, source_session_id, created_at, updated_at
         FROM user_memory
         WHERE id = ? AND user_id = ?
         LIMIT 1`,
      )
      .bind(itemId, auth.user.id)
      .first<Record<string, unknown>>();

    if (!existing) {
      return jsonResp({ success: false, error: 'Memory item not found.' }, 404);
    }

    const prev = rowToMemoryItem(existing);
    const nextCategory = body.category !== undefined ? normalizeCategory(body.category) : prev.category;
    const nextKey = body.key !== undefined ? cleanStr(body.key, 100) || prev.key : prev.key;
    const nextValue = body.value !== undefined ? cleanStr(body.value, 1500) || prev.value : prev.value;
    const nextPinned = body.pinned !== undefined ? Boolean(body.pinned) : prev.pinned;
    const nextActive = body.active !== undefined ? Boolean(body.active) : prev.active;
    const now = new Date().toISOString();

    await db
      .prepare(
        `UPDATE user_memory
         SET category = ?, key = ?, value = ?, pinned = ?, active = ?, updated_at = ?
         WHERE id = ? AND user_id = ?`,
      )
      .bind(
        nextCategory,
        nextKey,
        nextValue,
        nextPinned ? 1 : 0,
        nextActive ? 1 : 0,
        now,
        itemId,
        auth.user.id,
      )
      .run();

    return jsonResp({
      success: true,
      syncedToCloud: true,
      item: {
        ...prev,
        category: nextCategory,
        key: nextKey,
        value: nextValue,
        pinned: nextPinned,
        active: nextActive,
        updatedAt: now,
      },
    });
  } catch (err) {
    console.error('[memory:vault:patch] failed:', err);
    return jsonResp({ success: false, error: 'Unable to update memory item.' }, 500);
  }
}

export async function handleDeleteMemoryVaultItem(
  request: Request,
  env: EnvMap,
  itemId: string,
): Promise<Response> {
  const db = getDb(env);
  const auth = await getAuthenticatedUserWithSubscription(request, env);
  if (!auth.authenticated || !auth.user) {
    return jsonResp({ success: false, authenticated: false, error: 'Sign in required.' }, 401);
  }
  if (!db) {
    return jsonResp({ success: false, error: 'Cloud storage temporarily unavailable.' }, 503);
  }
  try {
    await db
      .prepare('DELETE FROM user_memory WHERE id = ? AND user_id = ?')
      .bind(itemId, auth.user.id)
      .run();
    return jsonResp({ success: true, deletedId: itemId });
  } catch (err) {
    console.error('[memory:vault:delete] failed:', err);
    return jsonResp({ success: false, error: 'Unable to delete memory item.' }, 500);
  }
}

export async function handleClearMemoryVault(request: Request, env: EnvMap): Promise<Response> {
  const db = getDb(env);
  const auth = await getAuthenticatedUserWithSubscription(request, env);
  if (!auth.authenticated || !auth.user) {
    return jsonResp({ success: false, authenticated: false, error: 'Sign in required.' }, 401);
  }
  if (!db) {
    return jsonResp({ success: false, error: 'Cloud storage temporarily unavailable.' }, 503);
  }
  try {
    await db.prepare('DELETE FROM user_memory WHERE user_id = ?').bind(auth.user.id).run();
    return jsonResp({ success: true });
  } catch (err) {
    console.error('[memory:vault:clear] failed:', err);
    return jsonResp({ success: false, error: 'Unable to clear memory vault.' }, 500);
  }
}

export async function handleImportMemoryVault(request: Request, env: EnvMap): Promise<Response> {
  const db = getDb(env);
  const auth = await getAuthenticatedUserWithSubscription(request, env);
  if (!auth.authenticated || !auth.user) {
    return jsonResp({ success: false, authenticated: false, error: 'Sign in to import into cloud memory.' }, 401);
  }
  if (!db) {
    return jsonResp({ success: false, error: 'Cloud storage temporarily unavailable.' }, 503);
  }

  let body: Record<string, unknown> = {};
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return jsonResp({ success: false, error: 'Invalid JSON import payload.' }, 400);
  }

  const mode = body.mode === 'replace' ? 'replace' : 'merge';
  const rawItems = Array.isArray(body.items) ? body.items.slice(0, 200) : [];
  const now = new Date().toISOString();

  try {
    if (mode === 'replace') {
      await db.prepare('DELETE FROM user_memory WHERE user_id = ?').bind(auth.user.id).run();
    }

    let importedCount = 0;
    for (const raw of rawItems) {
      if (!raw || typeof raw !== 'object') continue;
      const obj = raw as Record<string, unknown>;
      const val = cleanStr(obj.value ?? obj.content, 1500);
      if (!val) continue;
      const cat = normalizeCategory(obj.category);
      const key = cleanStr(obj.key ?? obj.title, 100) || val.slice(0, 42);
      const id = `mem-${crypto.randomUUID()}`;
      await db
        .prepare(
          `INSERT INTO user_memory (id, user_id, key, value, category, pinned, active, source_session_id, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
           ON CONFLICT(user_id, category, key) DO UPDATE SET
             value = excluded.value,
             pinned = excluded.pinned,
             active = excluded.active,
             updated_at = excluded.updated_at`,
        )
        .bind(
          id,
          auth.user.id,
          key,
          val,
          cat,
          obj.pinned ? 1 : 0,
          obj.active === false ? 0 : 1,
          cleanStr(obj.sourceSessionId, 120) || null,
          cleanStr(obj.createdAt, 48) || now,
          now,
        )
        .run();
      importedCount++;
    }

    if (body.profile && typeof body.profile === 'object') {
      const pReq = new Request(request.url, {
        method: 'PUT',
        headers: request.headers,
        body: JSON.stringify({ profile: body.profile, enabled: body.enabled }),
      });
      await handlePutMemoryProfile(pReq, env);
    }

    const refreshed = await db
      .prepare(
        `SELECT id, key, value, category, pinned, active, source_session_id, created_at, updated_at
         FROM user_memory
         WHERE user_id = ?
         ORDER BY pinned DESC, updated_at DESC
         LIMIT 500`,
      )
      .bind(auth.user.id)
      .all<Record<string, unknown>>();

    return jsonResp({
      success: true,
      syncedToCloud: true,
      importedCount,
      items: (refreshed.results || []).map(rowToMemoryItem),
    });
  } catch (err) {
    console.error('[memory:vault:import] failed:', err);
    return jsonResp({ success: false, error: 'Import failed.' }, 500);
  }
}

// ── 3. Prompt Templates CRUD (/api/templates) ───────────────────────────────

export async function handleGetTemplates(request: Request, env: EnvMap): Promise<Response> {
  const db = getDb(env);
  const auth = await getAuthenticatedUserWithSubscription(request, env);
  if (!auth.authenticated || !auth.user) {
    return jsonResp({ success: true, authenticated: false, syncedToCloud: false, templates: [] });
  }
  if (!db) {
    return jsonResp({ success: false, error: 'Cloud storage temporarily unavailable.' }, 503);
  }
  try {
    const res = await db
      .prepare(
        `SELECT id, label, prompt, category, tone, created_at, updated_at
         FROM prompt_templates
         WHERE user_id = ?
         ORDER BY updated_at DESC
         LIMIT 100`,
      )
      .bind(auth.user.id)
      .all<Record<string, unknown>>();
    return jsonResp({
      success: true,
      authenticated: true,
      syncedToCloud: true,
      templates: (res.results || []).map(rowToTemplate),
    });
  } catch (err) {
    console.error('[templates:get] failed:', err);
    return jsonResp({ success: false, error: 'Unable to load templates.' }, 500);
  }
}

export async function handlePostTemplate(request: Request, env: EnvMap): Promise<Response> {
  const db = getDb(env);
  const auth = await getAuthenticatedUserWithSubscription(request, env);
  if (!auth.authenticated || !auth.user) {
    return jsonResp({ success: false, authenticated: false, error: 'Sign in to sync templates to cloud.' }, 401);
  }
  if (!db) {
    return jsonResp({ success: false, error: 'Cloud storage temporarily unavailable.' }, 503);
  }

  let body: Record<string, unknown> = {};
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return jsonResp({ success: false, error: 'Invalid template payload.' }, 400);
  }

  const label = cleanStr(body.label, 60);
  const prompt = cleanStr(body.prompt, 4000);
  if (!label || !prompt) {
    return jsonResp({ success: false, error: 'Template label and prompt are required.' }, 400);
  }

  const category = cleanStr(body.category, 40) || 'General';
  const tone = cleanStr(body.tone, 24) || 'cyan';
  const id = `tpl-${crypto.randomUUID()}`;
  const now = new Date().toISOString();

  try {
    await db
      .prepare(
        `INSERT INTO prompt_templates (id, user_id, label, prompt, category, tone, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      )
      .bind(id, auth.user.id, label, prompt, category, tone, now, now)
      .run();

    return jsonResp(
      {
        success: true,
        syncedToCloud: true,
        template: { id, label, prompt, category, tone, createdAt: now, updatedAt: now },
      },
      201,
    );
  } catch (err) {
    console.error('[templates:post] failed:', err);
    return jsonResp({ success: false, error: 'Unable to save template.' }, 500);
  }
}

export async function handlePatchTemplate(
  request: Request,
  env: EnvMap,
  templateId: string,
): Promise<Response> {
  const db = getDb(env);
  const auth = await getAuthenticatedUserWithSubscription(request, env);
  if (!auth.authenticated || !auth.user) {
    return jsonResp({ success: false, authenticated: false, error: 'Sign in required.' }, 401);
  }
  if (!db) {
    return jsonResp({ success: false, error: 'Cloud storage temporarily unavailable.' }, 503);
  }

  let body: Record<string, unknown> = {};
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return jsonResp({ success: false, error: 'Invalid update payload.' }, 400);
  }

  try {
    const existing = await db
      .prepare(
        `SELECT id, label, prompt, category, tone, created_at, updated_at
         FROM prompt_templates
         WHERE id = ? AND user_id = ?
         LIMIT 1`,
      )
      .bind(templateId, auth.user.id)
      .first<Record<string, unknown>>();
    if (!existing) {
      return jsonResp({ success: false, error: 'Template not found.' }, 404);
    }

    const prev = rowToTemplate(existing);
    const label = body.label !== undefined ? cleanStr(body.label, 60) || prev.label : prev.label;
    const prompt = body.prompt !== undefined ? cleanStr(body.prompt, 4000) || prev.prompt : prev.prompt;
    const category = body.category !== undefined ? cleanStr(body.category, 40) || prev.category : prev.category;
    const tone = body.tone !== undefined ? cleanStr(body.tone, 24) || prev.tone : prev.tone;
    const now = new Date().toISOString();

    await db
      .prepare(
        `UPDATE prompt_templates
         SET label = ?, prompt = ?, category = ?, tone = ?, updated_at = ?
         WHERE id = ? AND user_id = ?`,
      )
      .bind(label, prompt, category, tone, now, templateId, auth.user.id)
      .run();

    return jsonResp({
      success: true,
      syncedToCloud: true,
      template: { ...prev, label, prompt, category, tone, updatedAt: now },
    });
  } catch (err) {
    console.error('[templates:patch] failed:', err);
    return jsonResp({ success: false, error: 'Unable to update template.' }, 500);
  }
}

export async function handleDeleteTemplate(
  request: Request,
  env: EnvMap,
  templateId: string,
): Promise<Response> {
  const db = getDb(env);
  const auth = await getAuthenticatedUserWithSubscription(request, env);
  if (!auth.authenticated || !auth.user) {
    return jsonResp({ success: false, authenticated: false, error: 'Sign in required.' }, 401);
  }
  if (!db) {
    return jsonResp({ success: false, error: 'Cloud storage temporarily unavailable.' }, 503);
  }
  try {
    await db
      .prepare('DELETE FROM prompt_templates WHERE id = ? AND user_id = ?')
      .bind(templateId, auth.user.id)
      .run();
    return jsonResp({ success: true, deletedId: templateId });
  } catch (err) {
    console.error('[templates:delete] failed:', err);
    return jsonResp({ success: false, error: 'Unable to delete template.' }, 500);
  }
}

// ── 4. Live D1 Workspace Telemetry (GET /api/workspace/stats) ───────────────

export async function handleGetWorkspaceStats(
  request: Request,
  env: EnvMap,
  url: URL,
): Promise<Response> {
  const db = getDb(env);
  const auth = await getAuthenticatedUserWithSubscription(request, env);
  const visitorId = cleanStr(request.headers.get('x-visitor-id') || url.searchParams.get('visitorId'), 120);
  const sessionId = cleanStr(url.searchParams.get('sessionId'), 120);

  if (!db) {
    return jsonResp({ success: false, error: 'Telemetry unavailable.' }, 503);
  }

  try {
    const scopeColumn = auth.authenticated && auth.user ? 'user_id' : visitorId ? 'visitor_id' : null;
    const scopeValue = auth.authenticated && auth.user ? auth.user.id : visitorId || null;

    let totalMessages = 0;
    let userMessages = 0;
    let assistantMessages = 0;
    let inputTokens = 0;
    let outputTokens = 0;
    let avgLatencyMs = 0;
    let totalSessions = 0;
    let totalRequests = 0;
    let errorCount = 0;
    let activeMemoryCount = 0;
    let totalMemoryCount = 0;
    let modelBreakdown: Array<{ label: string; requests: number; tokens: number }> = [];
    let recentTransmissions: Array<{
      id: string;
      timestamp: string;
      tokens: number;
      latencyMs: number;
      mode: string;
      success: boolean;
    }> = [];

    if (scopeColumn && scopeValue) {
      const msgStats = await db
        .prepare(
          `SELECT
             COUNT(*) AS total_messages,
             SUM(CASE WHEN sender = 'YOU' THEN 1 ELSE 0 END) AS user_messages,
             SUM(CASE WHEN sender != 'YOU' THEN 1 ELSE 0 END) AS assistant_messages,
             SUM(CASE WHEN sender = 'YOU' THEN COALESCE(tokens_used, 0) ELSE 0 END) AS input_tokens,
             SUM(CASE WHEN sender != 'YOU' THEN COALESCE(tokens_used, 0) ELSE 0 END) AS output_tokens,
             AVG(CASE WHEN latency_ms > 0 THEN latency_ms ELSE NULL END) AS avg_latency_ms
           FROM messages
           WHERE ${scopeColumn} = ?`,
        )
        .bind(scopeValue)
        .first<Record<string, unknown>>();

      totalMessages = Number(msgStats?.total_messages || 0);
      userMessages = Number(msgStats?.user_messages || 0);
      assistantMessages = Number(msgStats?.assistant_messages || 0);
      inputTokens = Number(msgStats?.input_tokens || 0);
      outputTokens = Number(msgStats?.output_tokens || 0);
      avgLatencyMs = Math.round(Number(msgStats?.avg_latency_ms || 0));

      const convStats = await db
        .prepare(`SELECT COUNT(*) AS cnt FROM conversations WHERE ${scopeColumn} = ?`)
        .bind(scopeValue)
        .first<{ cnt?: number }>();
      totalSessions = Number(convStats?.cnt || 0);

      const modeRes = await db
        .prepare(
          `SELECT
             COALESCE(NULLIF(mode, ''), 'chat') AS label,
             COUNT(*) AS requests,
             SUM(COALESCE(tokens_used, 0)) AS tokens
           FROM messages
           WHERE ${scopeColumn} = ? AND sender != 'YOU'
           GROUP BY COALESCE(NULLIF(mode, ''), 'chat')
           ORDER BY requests DESC
           LIMIT 8`,
        )
        .bind(scopeValue)
        .all<Record<string, unknown>>();

      modelBreakdown = (modeRes.results || []).map((r) => ({
        label: String(r.label || 'chat'),
        requests: Number(r.requests || 0),
        tokens: Number(r.tokens || 0),
      }));

      const recentRes = await db
        .prepare(
          `SELECT id, created_at, COALESCE(tokens_used, 0) AS tokens, COALESCE(latency_ms, 0) AS latency_ms,
                  COALESCE(NULLIF(mode, ''), 'chat') AS mode
           FROM messages
           WHERE ${scopeColumn} = ? AND sender != 'YOU'
           ORDER BY created_at DESC
           LIMIT 20`,
        )
        .bind(scopeValue)
        .all<Record<string, unknown>>();

      recentTransmissions = (recentRes.results || []).map((r) => ({
        id: String(r.id || ''),
        timestamp: String(r.created_at || new Date().toISOString()),
        tokens: Number(r.tokens || 0),
        latencyMs: Number(r.latency_ms || 0),
        mode: String(r.mode || 'chat'),
        success: true,
      }));
    }

    if (auth.authenticated && auth.user) {
      const usageRow = await db
        .prepare(
          `SELECT
             COUNT(*) AS total_requests,
             SUM(CASE WHEN status = 'error' THEN 1 ELSE 0 END) AS error_count,
             SUM(COALESCE(tokens_used, 0)) AS usage_tokens
           FROM usage_logs
           WHERE user_id = ?`,
        )
        .bind(auth.user.id)
        .first<Record<string, unknown>>();

      totalRequests = Math.max(Number(usageRow?.total_requests || 0), assistantMessages);
      errorCount = Number(usageRow?.error_count || 0);
      const usageTokens = Number(usageRow?.usage_tokens || 0);
      if (inputTokens + outputTokens === 0 && usageTokens > 0) {
        inputTokens = Math.round(usageTokens * 0.4);
        outputTokens = usageTokens - inputTokens;
      }

      const memRow = await db
        .prepare(
          `SELECT
             COUNT(*) AS total_count,
             SUM(CASE WHEN COALESCE(active, 1) = 1 THEN 1 ELSE 0 END) AS active_count
           FROM user_memory
           WHERE user_id = ?`,
        )
        .bind(auth.user.id)
        .first<Record<string, unknown>>();
      totalMemoryCount = Number(memRow?.total_count || 0);
      activeMemoryCount = Number(memRow?.active_count || 0);
    } else {
      totalRequests = assistantMessages;
    }

    // Also include current-session breakdown if sessionId passed
    let currentSessionMessages = 0;
    let currentSessionTokens = 0;
    if (sessionId) {
      const sRow = await db
        .prepare(
          `SELECT COUNT(*) AS cnt, SUM(COALESCE(tokens_used, 0)) AS toks
           FROM messages
           WHERE conversation_id = ?`,
        )
        .bind(sessionId)
        .first<{ cnt?: number; toks?: number }>();
      currentSessionMessages = Number(sRow?.cnt || 0);
      currentSessionTokens = Number(sRow?.toks || 0);
    }

    const totalTokens = inputTokens + outputTokens;
    // Estimated credit units (1 credit = 1,000 tokens, informational only)
    const estimatedCredits = Number((totalTokens / 1000).toFixed(2));

    return jsonResp({
      success: true,
      authenticated: auth.authenticated,
      syncedToCloud: auth.authenticated,
      planName: auth.plan_name,
      stats: {
        totalMessages,
        userMessages,
        assistantMessages,
        totalRequests,
        errorCount,
        totalTokens,
        inputTokens,
        outputTokens,
        avgLatencyMs,
        totalSessions,
        activeMemoryCount,
        totalMemoryCount,
        currentSessionMessages,
        currentSessionTokens,
        estimatedCredits,
        modelBreakdown,
        recentTransmissions,
      },
    });
  } catch (err) {
    console.error('[workspace:stats] failed:', err);
    return jsonResp({ success: false, error: 'Unable to load workspace telemetry.' }, 500);
  }
}

// ── 5. Server-Side D1 Memory Context Builder (for Chat & Live Voice) ────────

export async function loadServerUserMemoryContext(
  request: Request,
  env: EnvMap,
): Promise<string> {
  const db = getDb(env);
  if (!db) return '';

  const auth = await getAuthenticatedUserWithSubscription(request, env);
  if (!auth.authenticated || !auth.user) return '';

  try {
    const profileRow = await readProfileRow(db, auth.user.id);
    const { enabled, profile } = rowToProfile(profileRow);
    if (!enabled) return '';

    const vaultRes = await db
      .prepare(
        `SELECT id, key, value, category, pinned, active, source_session_id, created_at, updated_at
         FROM user_memory
         WHERE user_id = ? AND COALESCE(active, 1) = 1
         ORDER BY pinned DESC, updated_at DESC
         LIMIT 60`,
      )
      .bind(auth.user.id)
      .all<Record<string, unknown>>();

    const items = (vaultRes.results || []).map(rowToMemoryItem);

    const lines: string[] = [];
    const pLines: string[] = [];
    if (profile.name) pLines.push(`- Name: ${profile.name}`);
    if (profile.age) pLines.push(`- Age: ${profile.age}`);
    if (profile.country) pLines.push(`- Country/Location: ${profile.country}`);
    if (profile.timezone) pLines.push(`- Timezone: ${profile.timezone}`);
    if (profile.preferredLanguage) pLines.push(`- Preferred Language: ${profile.preferredLanguage}`);
    if (profile.profession) pLines.push(`- Profession / Role: ${profile.profession}`);
    if (profile.techStack) pLines.push(`- Technical Stack: ${profile.techStack}`);
    if (profile.expertiseLevel) pLines.push(`- Expertise Level: ${profile.expertiseLevel}`);
    if (profile.communicationStyle) pLines.push(`- Communication Style / Tone: ${profile.communicationStyle}`);
    if (profile.responseLength) pLines.push(`- Preferred Response Length: ${profile.responseLength}`);
    if (profile.goalsProjects) pLines.push(`- Goals & Current Projects: ${profile.goalsProjects}`);
    if (profile.customInstructions) pLines.push(`- Custom User Directive: ${profile.customInstructions}`);
    if (profile.customNotes.length > 0) {
      pLines.push(`- Custom Notes & Preferences: ${profile.customNotes.slice(0, 15).join(' | ')}`);
    }

    if (pLines.length > 0) {
      lines.push('User Profile (Cloud Synced):');
      lines.push(...pLines);
    }

    if (items.length > 0) {
      lines.push('Active Memory Vault Entries:');
      let chars = lines.join('\n').length;
      for (const item of items) {
        const pinTag = item.pinned ? ' [PINNED]' : '';
        const entry = `- [${item.category.toUpperCase()}]${pinTag} ${item.key}: ${item.value}`;
        if (chars + entry.length > 3000) break;
        lines.push(entry);
        chars += entry.length + 1;
      }
    }

    return lines.join('\n').trim().slice(0, 3200);
  } catch (err) {
    console.error('[memory:server-context] failed:', err);
    return '';
  }
}
