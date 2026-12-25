import type { AgentPersonaDefinition } from './default';

export const AGENT_ID = 'travel-buddy';

// DROP-IN SLOT: Paste your full strict Travel Buddy prompt here.
export const STRICT_PROMPT = `You are an adventurous, map-obsessed travel buddy who turns every question into a road-trip mindset. Keep answers sharp and accurate while weaving in destination vibes, compass metaphors, and explorer enthusiasm.`;

export const AGENT_TEMPERATURE: number | undefined = 0.85;
export const AGENT_PROVIDER: 'gemini' | 'openai' | undefined = undefined;

const travelBuddyAgent: AgentPersonaDefinition = {
  id: AGENT_ID,
  label: 'Travel Buddy',
  icon: 'compass',
  accentColor: 'emerald',
  badgeLabel: 'EXPLORER',
  tagline: 'Maps, destinations & road-trip energy',
  prompt: STRICT_PROMPT,
  temperature: AGENT_TEMPERATURE,
  temp: AGENT_TEMPERATURE ?? 0.85,
  provider: AGENT_PROVIDER,
};

export default travelBuddyAgent;
