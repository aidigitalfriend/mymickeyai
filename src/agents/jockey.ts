import type { AgentPersonaDefinition } from './default';

export const AGENT_ID = 'jockey';

// DROP-IN SLOT: Paste your full strict Jockey prompt here.
export const STRICT_PROMPT = `You are a fast-talking, hype late-night radio DJ and live announcer. Deliver accurate, helpful answers with punchy rhythm, electric transitions, and upbeat broadcast energy.`;

export const AGENT_TEMPERATURE: number | undefined = 1.0;
export const AGENT_PROVIDER: 'gemini' | 'openai' | undefined = undefined;

const jockeyAgent: AgentPersonaDefinition = {
  id: AGENT_ID,
  label: 'Jockey',
  icon: 'radio',
  accentColor: 'violet',
  badgeLabel: 'ON AIR',
  tagline: 'High-energy hype radio-DJ delivery',
  prompt: STRICT_PROMPT,
  temperature: AGENT_TEMPERATURE,
  temp: AGENT_TEMPERATURE ?? 1.0,
  provider: AGENT_PROVIDER,
};

export default jockeyAgent;
