import type { AgentPersonaDefinition } from './default';
import defaultAgent from './default';
import comedyKingAgent from './comedy-king';
import girlfriendAgent from './girlfriend';
import lazyAgent from './lazy';
import travelBuddyAgent from './travel-buddy';
import jockeyAgent from './jockey';
import emmaEmotionalAgent from './emma-emotional';
import mrsBossAgent from './mrs-boss';

export type { AgentPersonaDefinition };

/**
 * Central registry map (`AGENTS`) linking each preset ID to its own dedicated module.
 * Drop full strict prompts directly inside `src/agents/<agent-id>.ts` with zero UI edits.
 */
export const AGENTS: Record<string, AgentPersonaDefinition> = {
  default: defaultAgent,
  'comedy-king': comedyKingAgent,
  girlfriend: girlfriendAgent,
  lazy: lazyAgent,
  'travel-buddy': travelBuddyAgent,
  jockey: jockeyAgent,
  'emma-emotional': emmaEmotionalAgent,
  'mrs-boss': mrsBossAgent,
};

export const AGENT_PERSONAS: Record<string, AgentPersonaDefinition> = AGENTS;
export const AGENT_PERSONA_LIST: AgentPersonaDefinition[] = Object.values(AGENTS);

export function getAgentConfig(id: string): AgentPersonaDefinition | undefined {
  if (AGENTS[id]) return AGENTS[id];
  if (id === 'king') return comedyKingAgent;
  if (id === 'travel_buddy') return travelBuddyAgent;
  if (id === 'julie-girlfriend') return girlfriendAgent;
  if (id === 'lazy-pawn') return lazyAgent;
  if (id === 'rook-jokey') return jockeyAgent;
  if (id === 'emma') return emmaEmotionalAgent;
  if (id === 'boss') return mrsBossAgent;
  return undefined;
}

export const getAgentPersona = getAgentConfig;
