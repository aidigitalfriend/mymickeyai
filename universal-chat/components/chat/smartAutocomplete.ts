/**
 * Smart lightweight inline word autocomplete for the /mint chat composer.
 * Runs synchronously in-memory (<1ms) with zero network latency or cursor jitter.
 */

export interface InlineWordSuggestion {
  /** Word shown to the user inside the suggestion chip */
  word: string;
  /** The trailing prefix being completed (empty string for next-word prediction) */
  prefix: string;
  /** Remainder characters after prefix (useful for ghost preview) */
  remainder: string;
  /** Whether this completes a partially typed word or predicts the next word */
  kind: 'completion' | 'next-word';
}

const CORE_DICTIONARY: readonly string[] = [
  // Prompt verbs & actions
  'analyze', 'answer', 'architecture', 'automate', 'automation', 'audit',
  'brainstorm', 'build', 'calculate', 'categorize', 'check', 'clarify',
  'classify', 'code', 'compare', 'compile', 'compose', 'configure',
  'convert', 'create', 'critique', 'debug', 'deploy', 'deployment',
  'describe', 'design', 'detect', 'develop', 'diagnose', 'diagram',
  'difference', 'document', 'documentation', 'draft', 'edit', 'enhance',
  'estimate', 'evaluate', 'example', 'examples', 'execute', 'expand',
  'explain', 'explanation', 'explore', 'extract', 'find', 'format',
  'formula', 'generate', 'guide', 'highlight', 'identify', 'illustrate',
  'imagine', 'implement', 'implementation', 'improve', 'improvement',
  'inspect', 'install', 'integrate', 'integration', 'interpret', 'investigate',
  'launch', 'layout', 'learn', 'list', 'migrate', 'migration', 'monitor',
  'optimize', 'optimization', 'organize', 'outline', 'overview', 'parse',
  'performance', 'plan', 'polish', 'predict', 'prepare', 'present',
  'prioritize', 'profile', 'proofread', 'prototype', 'provide', 'publish',
  'query', 'recommend', 'recommendation', 'refactor', 'refine', 'release',
  'remember', 'remove', 'render', 'repair', 'replace', 'report', 'research',
  'resolve', 'respond', 'response', 'restructure', 'review', 'rewrite',
  'roadmap', 'schedule', 'search', 'secure', 'security', 'select',
  'simplify', 'simulate', 'sketch', 'solve', 'solution', 'sort',
  'specify', 'strategy', 'streamline', 'structure', 'suggest', 'suggestion',
  'summarize', 'summary', 'support', 'syntax', 'system', 'template',
  'test', 'testing', 'think', 'timeline', 'title', 'transform', 'translate',
  'translation', 'troubleshoot', 'tutorial', 'understand', 'update',
  'upgrade', 'validate', 'validation', 'verify', 'visualize', 'workflow',
  'write',

  // Tech, AI, coding & security terms
  'algorithm', 'analytics', 'android', 'animation', 'application', 'array',
  'assistant', 'authentication', 'authorization', 'backend', 'backup',
  'banner', 'benchmark', 'browser', 'button', 'cache', 'callback',
  'certificate', 'checklist', 'client', 'cloudflare', 'cluster', 'command',
  'component', 'compression', 'config', 'configuration', 'connection',
  'container', 'content', 'context', 'contract', 'controller', 'cookie',
  'credentials', 'crypto', 'custom', 'cybersecurity', 'dashboard', 'database',
  'dataset', 'default', 'dependency', 'desktop', 'developer', 'device',
  'digital', 'directory', 'docker', 'domain', 'download', 'dynamic',
  'element', 'email', 'encryption', 'endpoint', 'engine', 'environment',
  'error', 'event', 'export', 'extension', 'feature', 'feedback', 'filter',
  'firewall', 'footer', 'framework', 'frontend', 'function', 'gateway',
  'github', 'gradient', 'graphic', 'handler', 'header', 'health', 'history',
  'hosting', 'html', 'http', 'https', 'image', 'import', 'index', 'input',
  'insight', 'instance', 'intelligence', 'interactive', 'interface', 'internet',
  'invoice', 'javascript', 'json', 'keyboard', 'keyword', 'landing',
  'language', 'latency', 'library', 'license', 'linux', 'loading', 'local',
  'logging', 'login', 'machine', 'malware', 'manifest', 'markdown',
  'marketing', 'memory', 'message', 'metadata', 'metric', 'metrics',
  'middleware', 'mobile', 'modal', 'model', 'modern', 'module', 'network',
  'neural', 'nextjs', 'notification', 'object', 'offline', 'online',
  'package', 'packet', 'panel', 'parameter', 'password', 'pattern',
  'payment', 'payload', 'permission', 'persona', 'phishing', 'pipeline',
  'platform', 'plugin', 'policy', 'portal', 'postgres', 'preview', 'pricing',
  'privacy', 'private', 'process', 'product', 'production', 'project',
  'promise', 'prompt', 'protocol', 'provider', 'public', 'python', 'queue',
  'react', 'realtime', 'record', 'redirect', 'refresh', 'register',
  'regex', 'registry', 'remote', 'render', 'repository', 'request',
  'responsive', 'restore', 'result', 'return', 'revenue', 'route', 'router',
  'routing', 'runtime', 'sandbox', 'scanner', 'schema', 'screen', 'script',
  'scroll', 'secret', 'section', 'server', 'service', 'session', 'setting',
  'settings', 'shader', 'shortcut', 'signal', 'signup', 'sitemap', 'snippet',
  'socket', 'software', 'source', 'speech', 'sqlite', 'state', 'static',
  'status', 'storage', 'stream', 'streaming', 'stripe', 'style', 'styling',
  'submit', 'subscription', 'surface', 'switch', 'symbol', 'table', 'tailwind',
  'target', 'telemetry', 'terminal', 'theme', 'thread', 'threat', 'timeout',
  'toggle', 'token', 'tokens', 'toolbar', 'toolkit', 'tooltip', 'traffic',
  'transcript', 'transition', 'trigger', 'typescript', 'upload', 'usage',
  'utility', 'value', 'variable', 'vector', 'version', 'video', 'viewport',
  'virtual', 'voice', 'vulnerability', 'warning', 'weather', 'webhook',
  'website', 'widget', 'window', 'worker', 'workspace',

  // Everyday conversational & writing words
  'about', 'above', 'according', 'account', 'across', 'actually', 'additional',
  'advanced', 'after', 'again', 'against', 'almost', 'already', 'always',
  'amazing', 'another', 'anything', 'around', 'article', 'awesome',
  'beautiful', 'because', 'before', 'beginning', 'behind', 'believe',
  'benefit', 'benefits', 'better', 'between', 'birthday', 'brief', 'budget',
  'business', 'calendar', 'campaign', 'caption', 'carefully', 'category',
  'celebrate', 'challenge', 'change', 'changes', 'chapter', 'character',
  'choose', 'clean', 'clear', 'clearly', 'complete', 'completely', 'complex',
  'concept', 'concise', 'conclusion', 'condition', 'confirm', 'consider',
  'consistent', 'continue', 'conversation', 'correct', 'country', 'course',
  'creative', 'critical', 'current', 'currently', 'customer', 'daily',
  'decision', 'definition', 'deliver', 'detailed', 'details', 'different',
  'difficult', 'direct', 'direction', 'discover', 'discuss', 'discussion',
  'effective', 'efficient', 'email', 'enable', 'english', 'enough', 'ensure',
  'entire', 'essential', 'everything', 'exactly', 'excellent', 'exercise',
  'experience', 'favorite', 'finally', 'financial', 'first', 'fitness',
  'flexible', 'focus', 'follow', 'following', 'friendly', 'future', 'general',
  'getting', 'global', 'goals', 'grateful', 'great', 'growth', 'habit',
  'happy', 'healthy', 'helpful', 'holiday', 'however', 'ideas', 'immediately',
  'impact', 'important', 'include', 'including', 'increase', 'individual',
  'industry', 'information', 'initial', 'innovative', 'instead', 'instruction',
  'instructions', 'interesting', 'internal', 'interview', 'introduce',
  'introduction', 'issue', 'issues', 'journey', 'knowledge', 'latest',
  'leader', 'leadership', 'learning', 'letter', 'level', 'lifestyle',
  'limited', 'location', 'looking', 'manage', 'management', 'manager',
  'manual', 'market', 'material', 'meaning', 'meeting', 'member', 'method',
  'million', 'minimal', 'minute', 'minutes', 'mission', 'mistake', 'moment',
  'monthly', 'morning', 'motivation', 'multiple', 'music', 'natural',
  'necessary', 'needed', 'newsletter', 'nothing', 'number', 'objective',
  'official', 'operation', 'opinion', 'opportunity', 'option', 'options',
  'original', 'otherwise', 'outcome', 'paragraph', 'partner', 'people',
  'percent', 'perfect', 'personal', 'perspective', 'phrase', 'picture',
  'planning', 'please', 'podcast', 'point', 'points', 'popular', 'portfolio',
  'position', 'positive', 'possible', 'potential', 'powerful', 'practice',
  'practical', 'precise', 'prefer', 'premium', 'presentation', 'previous',
  'primary', 'principle', 'priority', 'problem', 'problems', 'procedure',
  'productivity', 'professional', 'profile', 'profit', 'program', 'progress',
  'proposal', 'protect', 'purpose', 'quality', 'question', 'questions',
  'quickly', 'quote', 'reading', 'ready', 'really', 'reason', 'reasons',
  'recent', 'recipe', 'reduce', 'reference', 'regarding', 'regular',
  'related', 'relationship', 'relevant', 'reliable', 'reminder', 'reply',
  'request', 'require', 'requirement', 'requirements', 'resource', 'resources',
  'respect', 'responsibility', 'resume', 'routine', 'safety', 'sample',
  'scenario', 'science', 'second', 'secret', 'sentence', 'separate',
  'sequence', 'series', 'serious', 'several', 'should', 'similar', 'simple',
  'simply', 'single', 'situation', 'skills', 'smooth', 'social', 'something',
  'sometimes', 'special', 'specific', 'specifically', 'standard', 'starting',
  'statement', 'statistics', 'step-by-step', 'story', 'strength', 'strong',
  'student', 'studio', 'study', 'subject', 'success', 'successful', 'suddenly',
  'support', 'surprise', 'system', 'technical', 'technique', 'technology',
  'thank', 'thanks', 'therefore', 'thinking', 'thought', 'thoughts', 'through',
  'together', 'tomorrow', 'tonight', 'topic', 'topics', 'total', 'training',
  'travel', 'trending', 'trying', 'ultimate', 'understanding', 'unique',
  'university', 'unless', 'useful', 'usually', 'vacation', 'valuable',
  'various', 'vision', 'visual', 'weather', 'website', 'weekend', 'weekly',
  'welcome', 'whatever', 'whenever', 'wherever', 'whether', 'without',
  'wonderful', 'working', 'world', 'writing', 'written', 'yesterday',
];

const NEXT_WORD_MAP: Record<string, readonly string[]> = {
  'write': ['a', 'an', 'the'],
  'write a': ['summary', 'script', 'message'],
  'write an': ['email', 'article', 'outline'],
  'create': ['a', 'an', 'the'],
  'create a': ['plan', 'component', 'checklist'],
  'create an': ['image', 'outline', 'app'],
  'generate': ['a', 'an', 'ideas'],
  'generate a': ['list', 'report', 'prompt'],
  'generate an': ['image', 'example', 'overview'],
  'explain': ['how', 'why', 'this'],
  'explain how': ['to', 'this', 'it'],
  'summarize': ['this', 'the', 'key'],
  'analyze': ['this', 'the', 'my'],
  'compare': ['these', 'the', 'and'],
  'translate': ['this', 'to', 'into'],
  'debug': ['this', 'my', 'the'],
  'optimize': ['this', 'the', 'my'],
  'refactor': ['this', 'the', 'my'],
  'improve': ['this', 'my', 'the'],
  'rewrite': ['this', 'it', 'the'],
  'review': ['this', 'my', 'the'],
  'check': ['this', 'if', 'my'],
  'design': ['a', 'an', 'the'],
  'design a': ['clean', 'modern', 'system'],
  'build': ['a', 'an', 'the'],
  'build a': ['simple', 'modern', 'responsive'],
  'can': ['you', 'we', 'I'],
  'can you': ['help', 'explain', 'write'],
  'could you': ['please', 'explain', 'help'],
  'how': ['do', 'can', 'to'],
  'how do': ['I', 'you', 'we'],
  'how do i': ['fix', 'build', 'create'],
  'how to': ['build', 'fix', 'create'],
  'what': ['is', 'are', 'should'],
  'what is': ['the', 'a', 'best'],
  'what are': ['the', 'some', 'best'],
  'help': ['me', 'with', 'us'],
  'help me': ['write', 'build', 'fix'],
  'give': ['me', 'us', 'an'],
  'give me': ['a', 'some', 'examples'],
  'tell': ['me', 'us'],
  'tell me': ['about', 'how', 'more'],
  'please': ['explain', 'summarize', 'help'],
  'make': ['it', 'this', 'a'],
  'make it': ['shorter', 'cleaner', 'simpler'],
  'make this': ['clearer', 'shorter', 'better'],
  'find': ['the', 'all', 'a'],
  'list': ['the', 'top', 'all'],
  'show': ['me', 'how', 'the'],
  'show me': ['how', 'an', 'the'],
};

function matchCasing(template: string, suggestion: string): string {
  if (!template) return suggestion;
  if (template.length > 1 && template === template.toUpperCase() && /[A-Z]/.test(template)) {
    return suggestion.toUpperCase();
  }
  if (template[0] === template[0].toUpperCase() && template[0] !== template[0].toLowerCase()) {
    return suggestion[0].toUpperCase() + suggestion.slice(1);
  }
  return suggestion;
}

/**
 * Extract clean vocabulary words from recent conversation messages so
 * domain-specific words already discussed are prioritized in autocomplete.
 */
export function extractContextVocabulary(texts: string[], maxWords = 160): string[] {
  const seen = new Set<string>();
  const words: string[] = [];
  for (let i = texts.length - 1; i >= 0 && words.length < maxWords; i--) {
    const raw = texts[i];
    if (!raw) continue;
    const matches = raw.match(/[A-Za-z][A-Za-z0-9_-]{3,28}/g);
    if (!matches) continue;
    for (let j = matches.length - 1; j >= 0 && words.length < maxWords; j--) {
      const lower = matches[j].toLowerCase();
      if (!seen.has(lower) && !/^\d+$/.test(lower)) {
        seen.add(lower);
        words.push(lower);
      }
    }
  }
  return words;
}

/**
 * Compute up to `limit` inline word suggestions at `cursorPos` inside `text`.
 */
export function getInlineWordSuggestions(
  text: string,
  cursorPos: number,
  contextWords: readonly string[] = [],
  limit = 3,
): InlineWordSuggestion[] {
  if (!text || cursorPos <= 0) return [];
  const safeCursor = Math.min(cursorPos, text.length);
  const beforeCursor = text.slice(0, safeCursor);
  const afterCursor = text.slice(safeCursor);

  // Do not suggest in the middle of an existing word
  if (afterCursor.length > 0 && /^[A-Za-z0-9_-]/.test(afterCursor)) {
    return [];
  }

  // Case 1: Ends with whitespace → next-word prediction
  if (/\s$/.test(beforeCursor)) {
    const trimmed = beforeCursor.trimEnd();
    if (!trimmed) return [];
    const tokens = trimmed.toLowerCase().split(/\s+/);
    const last3 = tokens.slice(-3).join(' ');
    const last2 = tokens.slice(-2).join(' ');
    const last1 = tokens[tokens.length - 1] || '';

    const candidates = NEXT_WORD_MAP[last3] || NEXT_WORD_MAP[last2] || NEXT_WORD_MAP[last1];
    if (!candidates || candidates.length === 0) return [];

    return candidates.slice(0, limit).map((word) => ({
      word,
      prefix: '',
      remainder: word,
      kind: 'next-word',
    }));
  }

  // Case 2: Ends with a partial alphabetic word (at least 2 chars)
  const wordMatch = beforeCursor.match(/(?:^|[\s([{"'.,;!?])([A-Za-z][A-Za-z-]{1,24})$/);
  if (!wordMatch) return [];

  const rawPrefix = wordMatch[1];
  const lowerPrefix = rawPrefix.toLowerCase();

  // Ignore slash commands or URLs
  if (beforeCursor.endsWith(`/${rawPrefix}`) || /https?:\/\/\S*$/i.test(beforeCursor)) {
    return [];
  }

  const results: InlineWordSuggestion[] = [];
  const seen = new Set<string>();

  const tryAdd = (candidate: string) => {
    if (results.length >= limit) return;
    const lower = candidate.toLowerCase();
    if (lower.length <= lowerPrefix.length) return;
    if (!lower.startsWith(lowerPrefix)) return;
    if (seen.has(lower)) return;
    seen.add(lower);
    const cased = matchCasing(rawPrefix, candidate);
    results.push({
      word: cased,
      prefix: rawPrefix,
      remainder: cased.slice(rawPrefix.length),
      kind: 'completion',
    });
  };

  // Prioritize context words first, then core dictionary
  for (let i = 0; i < contextWords.length && results.length < limit; i++) {
    tryAdd(contextWords[i]);
  }
  for (let i = 0; i < CORE_DICTIONARY.length && results.length < limit; i++) {
    tryAdd(CORE_DICTIONARY[i]);
  }

  return results;
}

/**
 * Apply a chosen suggestion cleanly at `cursorPos`, returning the updated text
 * and the exact next cursor index with a single trailing space.
 */
export function applyInlineWordSuggestion(
  text: string,
  cursorPos: number,
  suggestion: InlineWordSuggestion,
): { nextText: string; nextCursor: number } {
  const safeCursor = Math.min(Math.max(cursorPos, 0), text.length);
  const before = text.slice(0, safeCursor);
  const after = text.slice(safeCursor);

  const replaceStart =
    suggestion.kind === 'completion'
      ? Math.max(0, safeCursor - suggestion.prefix.length)
      : safeCursor;

  const needsTrailingSpace = after.length === 0 || !/^\s/.test(after);
  const inserted = suggestion.word + (needsTrailingSpace ? ' ' : '');
  const nextText = before.slice(0, replaceStart) + inserted + after;
  const nextCursor = replaceStart + inserted.length;

  return { nextText, nextCursor };
}
