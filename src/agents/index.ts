import type { AgentPersonaDefinition } from './default';
import { normalizeAgentId } from './catalog';
import defaultAgent from './default';
import comedyKingAgent from './comedy-king';
import girlfriendAgent from './girlfriend';
import lazyAgent from './lazy';
import travelBuddyAgent from './travel-buddy';
import jockeyAgent from './jockey';
import emmaEmotionalAgent from './emma-emotional';
import mrsBossAgent from './mrs-boss';
import aiStudioAssistantAgent from './ai-studio-assistant';
import knightLogicAgent from './knight-logic';
import techWizardAgent from './tech-wizard';
import einsteinAgent from './einstein';
import bishopBurgerAgent from './bishop-burger';
import chessPlayerAgent from './chess-player';
import lapaQueenAgent from './lapa-queen';

export type { AgentPersonaDefinition };

/**
 * Server-side central registry map (`AGENTS`) linking each unique preset ID
 * to its dedicated module and strict system prompt.
 * Client UI components must import metadata from `./catalog` instead so
 * built-in strict prompts are never bundled into browser JavaScript.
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
  'ai-studio-assistant': aiStudioAssistantAgent,
  'knight-logic': knightLogicAgent,
  'tech-wizard': techWizardAgent,
  einstein: einsteinAgent,
  'bishop-burger': bishopBurgerAgent,
  'chess-player': chessPlayerAgent,
  'lapa-queen': lapaQueenAgent,
};

export const AGENT_PERSONAS: Record<string, AgentPersonaDefinition> = AGENTS;
export const AGENT_PERSONA_LIST: AgentPersonaDefinition[] = Object.values(AGENTS);

export function getAgentConfig(id: string): AgentPersonaDefinition | undefined {
  const normalized = normalizeAgentId(id);
  if (AGENTS[normalized]) return AGENTS[normalized];
  return undefined;
}

export const getAgentPersona = getAgentConfig;
