/**
 * realtimeSessionService — Secure ephemeral live voice sessions via POST /api/realtime/session
 */

export interface RealtimeSessionResponse {
  mode: string;
  status: string;
  token: string;
  callsUrl: string;
  voice?: string;
  agentId?: string;
  agentName?: string;
  expiresAt?: number | null;
}

export interface CreateRealtimeSessionInput {
  agentId?: string;
  agentName?: string;
  voice?: string;
  instructions?: string;
  turnDetection?: {
    type: 'server_vad';
    threshold?: number;
    prefix_padding_ms?: number;
    silence_duration_ms?: number;
  };
}

export const realtimeSessionService = {
  /** Request an ephemeral voice session credential from the backend. */
  async create(
    agentId: string,
    config: CreateRealtimeSessionInput = {},
  ): Promise<RealtimeSessionResponse> {
    const res = await fetch('/api/realtime/session', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        agentId: agentId || config.agentId || 'default',
        agentName: config.agentName,
        voice: config.voice,
        turnDetection: config.turnDetection,
        systemPrompt: config.instructions,
      }),
    });

    if (!res.ok) {
      const errorBody = (await res.json().catch(() => null)) as { error?: string; message?: string } | null;
      console.error('Realtime session request failed:', res.status, errorBody);
      throw new Error('Live voice is temporarily unavailable. Please try again shortly.');
    }

    const data = (await res.json()) as Partial<RealtimeSessionResponse>;
    if (!data?.token || !data?.callsUrl) {
      console.error('Realtime session response missing required fields.');
      throw new Error('Live voice is temporarily unavailable. Please try again shortly.');
    }

    return data as RealtimeSessionResponse;
  },
};

export default realtimeSessionService;
