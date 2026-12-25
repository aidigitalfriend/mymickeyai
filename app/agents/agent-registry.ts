export type AIProvider = 'openai' | 'gemini';

export interface AgentDefinition {
  id: string;
  name: string;
  icon: string;
  description: string;
  systemPrompt: string;
  welcomeMessage: string;
  specialties: string[];
  aiProvider: {
    primary: AIProvider;
    fallbacks: AIProvider[];
    model: string;
  };
}

export const DEFAULT_AGENT: AgentDefinition = {
  id: 'mymickey-assistant',
  name: 'Mickey',
  icon: '🧠',
  description: 'Your personal AI assistant',
  systemPrompt: 'You are Mickey, a helpful, thoughtful AI assistant. Be clear, accurate, and kind.',
  welcomeMessage: 'Hello! I am Mickey. How can I help you today?',
  specialties: ['chat', 'research', 'writing', 'coding'],
  aiProvider: {
    primary: 'openai',
    fallbacks: ['gemini'],
    model: 'gpt-4o-mini',
  },
};

export const AGENTS: AgentDefinition[] = [DEFAULT_AGENT];

export function getAgentById(id: string): AgentDefinition {
  return AGENTS.find(agent => agent.id === id) || DEFAULT_AGENT;
}
