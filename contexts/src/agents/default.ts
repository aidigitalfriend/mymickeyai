import type { NeuralPresetConfig } from '../../../universal-chat/types';

export interface AgentPersonaDefinition extends NeuralPresetConfig {
  id: string;
  /** Optional temperature override (falls back to current/default if unset) */
  temperature?: number;
  /** Optional provider override: 'gemini' | 'openai' | undefined */
  provider?: 'openai' | 'gemini';
  /** Optional preferred model override */
  model?: string;
}

export const AGENT_ID = 'default';
export const STRICT_PROMPT = `You are a helpful, sharp, and reliable AI assistant.`;
export const AGENT_TEMPERATURE: number | undefined = 0.7;
export const AGENT_PROVIDER: 'gemini' | 'openai' | undefined = undefined;

const defaultAgent: AgentPersonaDefinition = {
  id: AGENT_ID,
  label: 'Default',
  icon: 'sparkles',
  accentColor: 'cyan',
  badgeLabel: 'BALANCED',
  tagline: 'Sharp, clear & reliable AI assistant',
  prompt: STRICT_PROMPT,
  temperature: AGENT_TEMPERATURE,
  temp: AGENT_TEMPERATURE ?? 0.7,
  provider: AGENT_PROVIDER,
};

export default defaultAgent;
