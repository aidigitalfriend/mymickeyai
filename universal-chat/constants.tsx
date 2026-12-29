
import { SettingsState, NavItem } from './types';
import { AGENT_CATALOG_MAP, type AgentCatalogEntry } from '../src/agents/catalog';

/**
 * PROVIDER_CONFIG - Display only; backend decides actual provider per agent
 * All calls go through secure backend which resolves provider from agentId
 */
export const PROVIDER_CONFIG = [
  {
    id: 'gemini',
    name: 'Mickey Pro',
    icon: '✨',
    models: [
      { id: 'gemini-2.5-flash', name: 'Mickey Fast' },
      { id: 'gemini-2.5-pro', name: 'Mickey Deep' }
    ],
    defaultModel: 'gemini-2.5-flash',
    description: 'High-speed reasoning & multimodal engine',
    status: 'active'
  },
  {
    id: 'openai',
    name: 'Mickey Standard',
    icon: '🧠',
    models: [
      { id: 'gpt-4o-mini', name: 'Mickey Core' },
      { id: 'gpt-4o', name: 'Mickey Studio' }
    ],
    defaultModel: 'gpt-4o-mini',
    description: 'Balanced conversational & creative engine',
    status: 'active'
  }
];

// Agent Voice Mapping - legacy voice IDs retained for TTS fallback compatibility
// Female agents use female voices, Male agents use male voices
export const AGENT_VOICE_MAP: Record<string, { voiceId: string; name: string; gender: 'female' | 'male' }> = {
  // Female Agents (6)
  'mrs-boss': { voiceId: 'MF3mGyEYCl7XYWbV9V6O', name: 'Elli', gender: 'female' },           // Professional, authoritative
  'julie-girlfriend': { voiceId: 'EXAVITQu4vr4xnSDxMaL', name: 'Sarah', gender: 'female' }, // Warm, romantic
  'emma-emotional': { voiceId: '21m00Tcm4TlvDq8ikWAM', name: 'Rachel', gender: 'female' },  // Empathetic, caring
  'lapa-queen': { voiceId: 'AZnzlk1XvdvUeBnXmlld', name: 'Domi', gender: 'female' },       // Regal, dramatic, Queen of Queens
  'chef-biew': { voiceId: 'ThT5KcBeYPX3keUQqHPh', name: 'Dorothy', gender: 'female' },      // Warm, culinary
  'nid-gaming': { voiceId: 'jsCqWAovK2LkecY7zXl4', name: 'Freya', gender: 'female' },       // Energetic, gamer

  // Male Agents (12)
  'einstein': { voiceId: 'pqHfZKP75CvOlQylNhV4', name: 'Bill', gender: 'male' },            // Wise, educational
  'tech-wizard': { voiceId: 'ErXwobaYiN019PkySvjV', name: 'Antoni', gender: 'male' },       // Tech-savvy
  'travel-buddy': { voiceId: 'TxGEqnHWrfWFTfGW9XjX', name: 'Josh', gender: 'male' },        // Adventurous
  'fitness-guru': { voiceId: 'VR6AewLTigWG4xSOukaG', name: 'Arnold', gender: 'male' },      // Energetic, motivational
  'comedy-king': { voiceId: 'yoZ06aMxZJJ28mfd3POQ', name: 'Sam', gender: 'male' },          // Funny, witty
  'ai-studio-assistant': { voiceId: 'yoZ06aMxZJJ28mfd3POQ', name: 'Sam', gender: 'male' },  // Creative studio architect
  'chess-player': { voiceId: 'pNInz6obpgDQGcFmaJgB', name: 'Adam', gender: 'male' },        // Strategic, calm
  'professor-astrology': { voiceId: 'ODq5zmih8GrVes37Dizd', name: 'Patrick', gender: 'male' }, // Mystical, wise
  'ben-sega': { voiceId: 'g5CIjZEefAph4nQFvHAz', name: 'Ethan', gender: 'male' },           // Retro, nostalgic
  'bishop-burger': { voiceId: 'SOYHLrjzK2X1ezoPC6cr', name: 'Harry', gender: 'male' },      // Fun, hungry
  'knight-logic': { voiceId: 'N2lVS1w4EtoT3dr4eOWO', name: 'Callum', gender: 'male' },      // Strategic
  'lazy-pawn': { voiceId: 'ZQe5CZNOzWyzPSCn5a3c', name: 'James', gender: 'male' },          // Relaxed, chill
  'rook-jokey': { voiceId: 'bVMeCyTHy58xNoL34h3p', name: 'Jeremy', gender: 'male' },        // Playful, humorous

  // Default fallback
  'default': { voiceId: 'EXAVITQu4vr4xnSDxMaL', name: 'Sarah', gender: 'female' },
};

export const DEFAULT_SETTINGS: SettingsState = {
  customPrompt: '',
  agentName: 'My Mickey AI Assistant',
  agentId: 'default',
  temperature: 0.7,
  maxTokens: 8192,
  provider: 'openai',
  model: 'gpt-4o-mini',
  activeTool: 'none',
  workspaceMode: 'CHAT',
  portalUrl: 'https://www.google.com/search?igu=1',
  canvas: {
    content: "// Welcome to the workspace!\n\nStart typing or ask the AI to generate content.",
    type: 'text',
    title: 'Workspace'
  }
};

export const NAV_ITEMS: NavItem[] = [
  { label: 'Create Image', icon: '🎨', tool: 'image_gen', description: 'Generate images with AI' },
  { label: 'Thinking', icon: '💡', tool: 'thinking', description: 'Step-by-step reasoning' },
  { label: 'Deep Research', icon: '🔭', tool: 'deep_research', description: 'In-depth analysis' },
  { label: 'Web Portal', icon: '🌐', tool: 'browser', description: 'Browse the web' },
  { label: 'Study and Learn', icon: '📚', tool: 'study', description: 'Educational assistance' },
  { label: 'Web Search', icon: '🔍', tool: 'web_search', description: 'Search the internet' },
  { label: 'Canvas', icon: '🖌️', tool: 'canvas', description: 'Writing workspace' },
  { label: 'Quizzes', icon: '📝', tool: 'quizzes', description: 'Test your knowledge' },
  { label: 'Canvas App', icon: '💻', tool: 'canvas_app', description: 'Build apps with code' }
];

export const NEURAL_PRESETS: Record<string, AgentCatalogEntry> = AGENT_CATALOG_MAP;
