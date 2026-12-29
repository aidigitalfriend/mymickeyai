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
  id: 'default',
  name: 'My Mickey AI Assistant',
  icon: '🧠',
  description: 'Your personal My Mickey AI companion',
  systemPrompt: '',
  welcomeMessage: 'Hello! I am My Mickey AI Assistant. How can I help you today?',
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
