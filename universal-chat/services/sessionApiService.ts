/**
 * sessionApiService — D1-backed persistent conversations, messages & attachments API client
 * Works seamlessly for BOTH logged-in users (HttpOnly `mymickey_auth` cookie)
 * and anonymous returning visitors (`x-visitor-id` header + `mymickey_visitor` cookie).
 */
import analytics from '@/lib/analytics';

export interface SessionApiResult {
    success: boolean;
    sessions?: unknown[];
    conversations?: unknown[];
    activeSessionId?: string | null;
    files?: Record<string, string>;
    id?: string;
    [key: string]: unknown;
}

function buildHeaders(userId?: string | null, includeJson = false): Record<string, string> {
    const headers: Record<string, string> = {};
    if (includeJson) headers['Content-Type'] = 'application/json';
    if (userId) headers['x-user-id'] = userId;
    if (typeof window !== 'undefined') {
        const visitorId = analytics.getVisitorId();
        if (visitorId && visitorId !== 'ssr') {
            headers['x-visitor-id'] = visitorId;
        }
    }
    return headers;
}

export const sessionApiService = {
    /** Load conversations + messages + attachments from Cloudflare D1 */
    async loadSessions(agentId: string, userId?: string | null, limit = 50): Promise<SessionApiResult> {
        const res = await fetch(`/api/conversations?agentId=${encodeURIComponent(agentId)}&limit=${limit}`, {
            credentials: 'include',
            headers: buildHeaders(userId, false),
        });
        return res.json();
    },

    /** Persist a single message (plus attachments / generated media) to D1 */
    async saveMessage(
        conversationId: string,
        payload: {
            id: string;
            sender: 'YOU' | 'AGENT';
            text: string;
            timestamp?: string;
            mode?: string;
            model?: string;
            provider?: string;
            dataMode?: string;
            tokensUsed?: number;
            latencyMs?: number;
            conversationTitle?: string;
            agentId?: string;
            attachments?: unknown[];
            media?: unknown;
            sources?: unknown[];
            toolEvents?: unknown[];
        },
        userId?: string | null,
    ): Promise<SessionApiResult> {
        const res = await fetch(`/api/conversations/${encodeURIComponent(conversationId)}/messages`, {
            method: 'POST',
            credentials: 'include',
            headers: buildHeaders(userId, true),
            body: JSON.stringify(payload),
        });
        return res.json();
    },

    /** Load virtual files for a session */
    async loadFiles(sessionId: string, userId?: string | null): Promise<SessionApiResult> {
        const res = await fetch(`/api/sessions/${encodeURIComponent(sessionId)}/files`, {
            credentials: 'include',
            headers: buildHeaders(userId, false),
        });
        return res.json();
    },

    /** Save virtual files for a session */
    async saveFiles(sessionId: string, userId: string | null, files: Record<string, string>): Promise<void> {
        await fetch(`/api/sessions/${encodeURIComponent(sessionId)}/files`, {
            method: 'POST',
            credentials: 'include',
            headers: buildHeaders(userId, true),
            body: JSON.stringify({ files }),
        });
    },

    /** Set active conversation in D1 */
    async setActive(sessionId: string, userId?: string | null): Promise<void> {
        await fetch('/api/sessions/active', {
            method: 'PUT',
            credentials: 'include',
            headers: buildHeaders(userId, true),
            body: JSON.stringify({ sessionId }),
        });
    },

    /** Delete a conversation from D1 */
    async deleteSession(sessionId: string, userId?: string | null): Promise<void> {
        await fetch(`/api/conversations/${encodeURIComponent(sessionId)}`, {
            method: 'DELETE',
            credentials: 'include',
            headers: buildHeaders(userId, false),
        });
    },

    /** Rename a conversation in D1 */
    async renameSession(sessionId: string, userId: string | null, title: string): Promise<void> {
        await fetch(`/api/conversations/${encodeURIComponent(sessionId)}`, {
            method: 'PUT',
            credentials: 'include',
            headers: buildHeaders(userId, true),
            body: JSON.stringify({ title }),
        });
    },

    /** Create/upsert a conversation in D1 */
    async createSession(
        userId: string | null,
        data: { title: string; agentId: string; settings: unknown; localId: string; model?: string },
    ): Promise<SessionApiResult> {
        const res = await fetch('/api/conversations', {
            method: 'POST',
            credentials: 'include',
            headers: buildHeaders(userId, true),
            body: JSON.stringify({ id: data.localId, ...data }),
        });
        return res.json();
    },

    /** Update a message's content in D1 (for edits) */
    async updateMessage(sessionId: string, messageId: string, userId: string | null, content: string): Promise<SessionApiResult> {
        const res = await fetch(`/api/conversations/${encodeURIComponent(sessionId)}/messages/${encodeURIComponent(messageId)}`, {
            method: 'PUT',
            credentials: 'include',
            headers: buildHeaders(userId, true),
            body: JSON.stringify({ content }),
        });
        return res.json();
    },

    /** Delete a single message from D1 */
    async deleteMessage(sessionId: string, messageId: string, userId?: string | null): Promise<void> {
        await fetch(`/api/conversations/${encodeURIComponent(sessionId)}/messages/${encodeURIComponent(messageId)}`, {
            method: 'DELETE',
            credentials: 'include',
            headers: buildHeaders(userId, false),
        });
    },

    /** Delete all messages in a conversation (clear chat) */
    async deleteAllMessages(sessionId: string, userId?: string | null): Promise<SessionApiResult> {
        const res = await fetch(`/api/conversations/${encodeURIComponent(sessionId)}/messages`, {
            method: 'DELETE',
            credentials: 'include',
            headers: buildHeaders(userId, false),
        });
        return res.json();
    },

    /** Delete a canvas file */
    async deleteFile(sessionId: string, fileName: string, userId?: string | null): Promise<void> {
        await fetch(`/api/sessions/${encodeURIComponent(sessionId)}/files/${encodeURIComponent(fileName)}`, {
            method: 'DELETE',
            credentials: 'include',
            headers: buildHeaders(userId, false),
        });
    },

    /** Update session settings */
    async updateSettings(sessionId: string, userId: string | null, settings: Record<string, unknown>): Promise<SessionApiResult> {
        const res = await fetch(`/api/sessions/${encodeURIComponent(sessionId)}/settings`, {
            method: 'PUT',
            credentials: 'include',
            headers: buildHeaders(userId, true),
            body: JSON.stringify({ settings }),
        });
        return res.json();
    },
};

export default sessionApiService;
