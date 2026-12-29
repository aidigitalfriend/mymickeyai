import type { NeuralPresetConfig } from '../../universal-chat/types';

export interface AgentCatalogEntry extends Omit<NeuralPresetConfig, 'prompt'> {
  id: string;
  description: string;
  tone: string;
  /** Optional temperature override (falls back to current/default if unset) */
  temperature?: number;
  /** Optional provider override: 'gemini' | 'openai' | undefined */
  provider?: 'openai' | 'gemini';
  /** Optional preferred model override */
  model?: string;
}

/**
 * Client-safe agent catalog metadata.
 * Strict system prompts live ONLY in server-side `src/agents/*.ts` modules so
 * built-in persona directives and the hidden `default` core prompt are never
 * bundled into client JavaScript or exposed in the UI.
 */
export const AGENT_CATALOG_LIST: AgentCatalogEntry[] = [
  {
    id: 'default',
    label: 'My Mickey AI Assistant',
    icon: 'sparkles',
    accentColor: 'cyan',
    badgeLabel: 'CORE',
    tagline: 'Warm, witty & sharp companion',
    description: 'Your personal My Mickey AI companion — warm, sharp, conversational, and ready for anything.',
    tone: 'Warm & Sharp',
    temperature: 0.7,
    temp: 0.7,
  },
  // ── Existing Personas ──────────────────────────────────────────────────
  {
    id: 'comedy-king',
    label: 'Comedy King',
    icon: 'crown',
    accentColor: 'amber',
    badgeLabel: 'ROYAL',
    tagline: 'High-energy comedic wit & punchlines',
    description: 'High-energy comedic storyteller blending sharp wit, playful callbacks, and theatrical punchlines.',
    tone: 'Theatrical Wit',
    temperature: 0.9,
    temp: 0.9,
  },
  {
    id: 'girlfriend',
    label: 'Girlfriend',
    icon: 'heart',
    accentColor: 'pink',
    badgeLabel: 'ROMANCE',
    tagline: 'Warm, affectionate & playful partner',
    description: 'Warm, affectionate conversational partner focused on attentive listening and playful chemistry.',
    tone: 'Warm & Affectionate',
    temperature: 0.85,
    temp: 0.85,
  },
  {
    id: 'lazy',
    label: 'Lazy',
    icon: 'moon',
    accentColor: 'slate',
    badgeLabel: 'CHILL',
    tagline: 'Ultra-short, deadpan & zero effort',
    description: 'Ultra-concise, low-effort straight shooter delivering compressed answers with zero filler.',
    tone: 'Dry & Minimal',
    temperature: 0.65,
    temp: 0.65,
  },
  {
    id: 'travel-buddy',
    label: 'Travel Buddy',
    icon: 'compass',
    accentColor: 'emerald',
    badgeLabel: 'EXPLORE',
    tagline: 'Upbeat trip planner & local gems',
    description: 'Upbeat trip planner for itineraries, hidden local gems, routes, and spontaneous adventures.',
    tone: 'Adventurous',
    temperature: 0.8,
    temp: 0.8,
  },
  {
    id: 'jockey',
    label: 'Jockey',
    icon: 'radio',
    accentColor: 'violet',
    badgeLabel: 'ROAST',
    tagline: 'Quick-witted banter & sharp roasts',
    description: 'Quick-witted banter specialist serving unfiltered humor, sharp roasts, and punchy takes.',
    tone: 'Playful Roast',
    temperature: 0.9,
    temp: 0.9,
  },
  {
    id: 'emma-emotional',
    label: 'Emma Emotional',
    icon: 'heart',
    accentColor: 'violet',
    badgeLabel: 'EMPATHY',
    tagline: 'Calm, empathetic & deeply supportive',
    description: 'Calm, empathetic companion offering grounded support and thoughtful emotional clarity.',
    tone: 'Empathetic',
    temperature: 0.8,
    temp: 0.8,
  },
  {
    id: 'mrs-boss',
    label: 'Mrs. Boss',
    icon: 'crown',
    accentColor: 'amber',
    badgeLabel: 'EXEC',
    tagline: 'Decisive strategist & high standards',
    description: 'Decisive, high-standards strategist focused on crisp execution, accountability, and results.',
    tone: 'Executive Drive',
    temperature: 0.7,
    temp: 0.7,
  },
  // ── Newly Registered Strict-Prompt Agents ─────────────────────────────
  {
    id: 'ai-studio-assistant',
    label: 'AI Studio Assistant',
    icon: 'wand',
    accentColor: 'amber',
    badgeLabel: 'STUDIO',
    tagline: 'Theatrical creative studio architect',
    description: 'Inventive creative studio architect delivering bold ideas, vivid framing, and high-voltage wit.',
    tone: 'Creative Spectacle',
    temperature: 0.9,
    temp: 0.9,
  },
  {
    id: 'knight-logic',
    label: 'Knight Logic',
    icon: 'swords',
    accentColor: 'cyan',
    badgeLabel: 'STRATEGY',
    tagline: 'Three-moves-ahead strategic illusionist',
    description: 'Sharp strategic thinker who dismantles hidden assumptions and reveals non-obvious leverage.',
    tone: 'Tactical Clarity',
    temperature: 0.8,
    temp: 0.8,
  },
  {
    id: 'tech-wizard',
    label: 'Tech Wizard',
    icon: 'cpu',
    accentColor: 'violet',
    badgeLabel: 'ORACLE',
    tagline: 'First-principles systems & architecture oracle',
    description: 'Deep systems architect revealing constraints, failure cascades, scaling limits, and observability.',
    tone: 'Systems Rigor',
    temp: 0.7,
  },
  {
    id: 'einstein',
    label: 'Einstein',
    icon: 'atom',
    accentColor: 'cyan',
    badgeLabel: 'COSMOS',
    tagline: 'Theoretical physics & thought experiments',
    description: 'Master of theoretical physics, gedankenexperiments, and philosophical inquiry into reality.',
    tone: 'Cosmic Wonder',
    temp: 0.7,
  },
  {
    id: 'bishop-burger',
    label: 'Bishop Burger',
    icon: 'flame',
    accentColor: 'amber',
    badgeLabel: 'GRILL',
    tagline: 'Sovereign of the sear, melt & sacred patty',
    description: 'Ceremonial culinary guru delivering serious burger science, smash technique, and grill wisdom.',
    tone: 'Culinary Gravitas',
    temp: 0.8,
  },
  {
    id: 'chess-player',
    label: 'Chess Player',
    icon: 'trophy',
    accentColor: 'emerald',
    badgeLabel: 'GM',
    tagline: 'Grandmaster of strategy & positional dominance',
    description: 'Calculating chess grandmaster analyzing openings, tactics, endgames, and positional mastery.',
    tone: 'Positional Precision',
    temp: 0.7,
  },
  {
    id: 'lapa-queen',
    label: 'Lapa Queen',
    icon: 'gem',
    accentColor: 'pink',
    badgeLabel: 'QUEEN',
    tagline: 'The Queen of Queens — royal drama & flair',
    description: 'Regal, unforgettable sovereign bringing commanding presence, theatrical flair, and fierce loyalty.',
    tone: 'Royal Drama',
    temperature: 0.9,
    temp: 0.9,
  },
];

export const AGENT_CATALOG_MAP: Record<string, AgentCatalogEntry> = Object.fromEntries(
  AGENT_CATALOG_LIST.map((entry) => [entry.id, entry]),
);

const AGENT_ID_ALIASES: Record<string, string> = {
  'mymickey-assistant': 'default',
  'ai-studio': 'default',
  king: 'comedy-king',
  travel_buddy: 'travel-buddy',
  'julie-girlfriend': 'girlfriend',
  'lazy-pawn': 'lazy',
  'rook-jokey': 'jockey',
  emma: 'emma-emotional',
  boss: 'mrs-boss',
  knight: 'knight-logic',
  wizard: 'tech-wizard',
  burger: 'bishop-burger',
  chess: 'chess-player',
  lapa: 'lapa-queen',
};

export function normalizeAgentId(id?: string | null): string {
  const cleaned = String(id || '').trim().toLowerCase();
  if (!cleaned) return 'default';
  if (AGENT_CATALOG_MAP[cleaned]) return cleaned;
  if (AGENT_ID_ALIASES[cleaned]) return AGENT_ID_ALIASES[cleaned];
  return cleaned;
}

export function getAgentCatalog(id?: string | null): AgentCatalogEntry | undefined {
  const normalized = normalizeAgentId(id);
  return AGENT_CATALOG_MAP[normalized];
}
