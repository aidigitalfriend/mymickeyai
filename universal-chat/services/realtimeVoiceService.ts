/**
 * realtimeVoiceService — Production-grade WebRTC full-duplex live voice engine.
 * Pure browser Web APIs (getUserMedia, RTCPeerConnection, RTCDataChannel, AudioContext).
 */

import { realtimeSessionService } from './realtimeSessionService';

export type RealtimeCallStatus =
  | 'idle'
  | 'connecting'
  | 'listening'
  | 'thinking'
  | 'speaking'
  | 'muted'
  | 'error';

export type AudioLevelSource = 'idle' | 'user' | 'agent';

export type RealtimeVoiceName =
  | 'alloy'
  | 'echo'
  | 'shimmer'
  | 'ash'
  | 'ballad'
  | 'coral'
  | 'sage'
  | 'verse';

export interface RealtimeVoiceConfig {
  agentId?: string;
  agentName?: string;
  voice?: RealtimeVoiceName;
  instructions?: string;
  turnDetection?: {
    type: 'server_vad';
    threshold?: number;
    prefix_padding_ms?: number;
    silence_duration_ms?: number;
  };
  inputAudioTranscription?: {
    model: 'whisper-1';
  };
  temperature?: number;
}

export interface RealtimeCallbacks {
  onConnected?: () => void;
  onDisconnected?: () => void;
  onStateChange?: (state: RealtimeCallStatus) => void;
  onSpeechStarted?: () => void;
  onSpeechStopped?: () => void;
  onUserTranscript?: (transcript: string, isFinal: boolean) => void;
  onAgentTranscript?: (transcript: string, isFinal: boolean) => void;
  onAgentStartSpeaking?: () => void;
  onAgentStopSpeaking?: () => void;
  onAudioLevel?: (level: number, source: AudioLevelSource) => void;
  onError?: (error: string) => void;
}

const FRIENDLY_MIC_DENIED =
  'Microphone access is required for live voice. Please allow microphone permissions and try again.';
const FRIENDLY_MIC_MISSING =
  'No microphone was detected on this device. Please connect a microphone and try again.';
const FRIENDLY_UNAVAILABLE =
  'Live voice is temporarily unavailable. Please try again shortly.';

function mapFriendlyVoiceError(err: unknown): string {
  const name = err instanceof DOMException ? err.name : '';
  const msg = err instanceof Error ? err.message.toLowerCase() : String(err || '').toLowerCase();

  if (
    name === 'NotAllowedError' ||
    name === 'PermissionDeniedError' ||
    msg.includes('permission') ||
    msg.includes('notallowed')
  ) {
    return FRIENDLY_MIC_DENIED;
  }
  if (
    name === 'NotFoundError' ||
    name === 'DevicesNotFoundError' ||
    msg.includes('no microphone') ||
    msg.includes('device not found')
  ) {
    return FRIENDLY_MIC_MISSING;
  }
  if (msg.includes('microphone access is required')) {
    return FRIENDLY_MIC_DENIED;
  }
  return FRIENDLY_UNAVAILABLE;
}

function computeRms(analyser: AnalyserNode, buffer: Uint8Array<ArrayBuffer>): number {
  analyser.getByteTimeDomainData(buffer);
  let sumSquares = 0;
  for (let i = 0; i < buffer.length; i++) {
    const normalized = (buffer[i] - 128) / 128;
    sumSquares += normalized * normalized;
  }
  const rms = Math.sqrt(sumSquares / buffer.length);
  // Subtle noise gate so calm silence reads as flat 0
  if (rms < 0.015) return 0;
  return Math.min(1, (rms - 0.015) * 4.5);
}

class RealtimeVoiceService {
  private pc: RTCPeerConnection | null = null;
  private dc: RTCDataChannel | null = null;
  private mediaStream: MediaStream | null = null;
  private remoteStream: MediaStream | null = null;
  private remoteAudioEl: HTMLAudioElement | null = null;
  private ownsRemoteAudioEl = false;

  private audioContext: AudioContext | null = null;
  private micSource: MediaStreamAudioSourceNode | null = null;
  private micAnalyser: AnalyserNode | null = null;
  private remoteSource: MediaStreamAudioSourceNode | null = null;
  private remoteAnalyser: AnalyserNode | null = null;
  private levelRafId: number | null = null;
  private levelBuffer: Uint8Array<ArrayBuffer> = new Uint8Array(new ArrayBuffer(512));

  private callbacks: RealtimeCallbacks = {};
  private sessionSeq = 0;
  private status: RealtimeCallStatus = 'idle';
  private isConnected = false;
  private isMuted = false;
  private isSpeakerOn = true;
  private isUserSpeaking = false;
  private isAgentSpeaking = false;
  private isResponseActive = false;
  private hasEmittedAudio = false;
  private sawOutputBufferEvent = false;
  private smoothedLevel = 0;
  private currentAgentTranscript = '';
  private lastConfig: RealtimeVoiceConfig = {};

  setCallbacks(callbacks: RealtimeCallbacks): void {
    this.callbacks = callbacks;
  }

  /** Provide the modal's <audio autoPlay playsInline /> element for incoming WebRTC voice. */
  setRemoteAudioElement(el: HTMLAudioElement | null): void {
    if (this.ownsRemoteAudioEl && this.remoteAudioEl && this.remoteAudioEl !== el) {
      this.remoteAudioEl.pause();
      this.remoteAudioEl.srcObject = null;
      this.remoteAudioEl.remove();
      this.ownsRemoteAudioEl = false;
    }
    this.remoteAudioEl = el;
    if (this.remoteAudioEl) {
      this.remoteAudioEl.autoplay = true;
      this.remoteAudioEl.setAttribute('playsinline', 'true');
      this.remoteAudioEl.muted = !this.isSpeakerOn;
      if (this.remoteStream) {
        this.remoteAudioEl.srcObject = this.remoteStream;
      }
    }
  }

  get connected(): boolean {
    return this.isConnected;
  }

  get muted(): boolean {
    return this.isMuted;
  }

  get callStatus(): RealtimeCallStatus {
    return this.status;
  }

  private setStatus(next: RealtimeCallStatus): void {
    if (this.status === next) return;
    this.status = next;
    this.callbacks.onStateChange?.(next);
  }

  private getActiveIdleStatus(): RealtimeCallStatus {
    return this.isMuted ? 'muted' : 'listening';
  }

  private ensureRemoteAudioElement(): HTMLAudioElement {
    if (this.remoteAudioEl) {
      this.remoteAudioEl.muted = !this.isSpeakerOn;
      return this.remoteAudioEl;
    }
    const el = document.createElement('audio');
    el.autoplay = true;
    el.setAttribute('playsinline', 'true');
    el.muted = !this.isSpeakerOn;
    el.style.display = 'none';
    document.body.appendChild(el);
    this.remoteAudioEl = el;
    this.ownsRemoteAudioEl = true;
    return el;
  }

  private ensureAudioContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.audioContext || this.audioContext.state === 'closed') {
      const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!Ctx) return null;
      this.audioContext = new Ctx();
    }
    if (this.audioContext.state === 'suspended') {
      this.audioContext.resume().catch(() => {
        // Browser autoplay policy may resume on next gesture
      });
    }
    return this.audioContext;
  }

  private setupMicAnalyser(stream: MediaStream): void {
    const ctx = this.ensureAudioContext();
    if (!ctx) return;
    try {
      this.micSource?.disconnect();
      this.micSource = ctx.createMediaStreamSource(stream);
      this.micAnalyser = ctx.createAnalyser();
      this.micAnalyser.fftSize = 512;
      this.micAnalyser.smoothingTimeConstant = 0.2;
      this.micSource.connect(this.micAnalyser);
    } catch (err) {
      console.error('Mic analyser setup failed:', err);
    }
  }

  private setupRemoteAnalyser(stream: MediaStream): void {
    const ctx = this.ensureAudioContext();
    if (!ctx) return;
    try {
      this.remoteSource?.disconnect();
      this.remoteSource = ctx.createMediaStreamSource(stream);
      this.remoteAnalyser = ctx.createAnalyser();
      this.remoteAnalyser.fftSize = 512;
      this.remoteAnalyser.smoothingTimeConstant = 0.2;
      this.remoteSource.connect(this.remoteAnalyser);
    } catch (err) {
      console.error('Remote analyser setup failed:', err);
    }
  }

  private startAmplitudeLoop(): void {
    this.stopAmplitudeLoop();
    const tick = () => {
      let target = 0;
      let source: AudioLevelSource = 'idle';

      if (this.isAgentSpeaking && this.remoteAnalyser) {
        target = computeRms(this.remoteAnalyser, this.levelBuffer);
        source = target > 0 ? 'agent' : 'idle';
      } else if (!this.isMuted && this.micAnalyser && this.isConnected) {
        target = computeRms(this.micAnalyser, this.levelBuffer);
        source = target > 0 ? 'user' : 'idle';
      }

      // Fast attack, smooth release back to flat 0
      const coeff = target > this.smoothedLevel ? 0.35 : 0.16;
      this.smoothedLevel += (target - this.smoothedLevel) * coeff;
      if (this.smoothedLevel < 0.008) {
        this.smoothedLevel = 0;
        if (target === 0) source = 'idle';
      }

      this.callbacks.onAudioLevel?.(this.smoothedLevel, source);
      this.levelRafId = window.requestAnimationFrame(tick);
    };
    this.levelRafId = window.requestAnimationFrame(tick);
  }

  private stopAmplitudeLoop(): void {
    if (this.levelRafId !== null) {
      window.cancelAnimationFrame(this.levelRafId);
      this.levelRafId = null;
    }
    this.smoothedLevel = 0;
    this.callbacks.onAudioLevel?.(0, 'idle');
  }

  private waitForIceGathering(pc: RTCPeerConnection, timeoutMs = 1500): Promise<void> {
    if (pc.iceGatheringState === 'complete') return Promise.resolve();
    return new Promise((resolve) => {
      let settled = false;
      const done = () => {
        if (settled) return;
        settled = true;
        window.clearTimeout(timer);
        pc.removeEventListener('icegatheringstatechange', onState);
        resolve();
      };
      const onState = () => {
        if (pc.iceGatheringState === 'complete') done();
      };
      const timer = window.setTimeout(done, timeoutMs);
      pc.addEventListener('icegatheringstatechange', onState);
    });
  }

  private sendEvent(payload: Record<string, unknown>): boolean {
    if (!this.dc || this.dc.readyState !== 'open') return false;
    try {
      this.dc.send(JSON.stringify(payload));
      return true;
    } catch (err) {
      console.error('Data channel send failed:', err);
      return false;
    }
  }

  private handleDataEvent(raw: string): void {
    let data: Record<string, any>;
    try {
      data = JSON.parse(raw) as Record<string, any>;
    } catch {
      return;
    }

    const type = String(data.type || '');
    switch (type) {
      case 'session.created':
      case 'session.updated':
        if (this.isConnected && !this.isAgentSpeaking) {
          this.setStatus(this.getActiveIdleStatus());
        }
        break;

      case 'input_audio_buffer.speech_started':
        this.isUserSpeaking = true;
        this.callbacks.onSpeechStarted?.();
        // Full-duplex barge-in: immediately interrupt active AI speech
        if (this.isResponseActive || this.isAgentSpeaking) {
          this.interrupt();
        }
        break;

      case 'input_audio_buffer.speech_stopped':
        this.isUserSpeaking = false;
        this.callbacks.onSpeechStopped?.();
        if (this.isConnected && !this.isAgentSpeaking && !this.isMuted) {
          this.setStatus('thinking');
        }
        break;

      case 'conversation.item.input_audio_transcription.delta':
        if (typeof data.delta === 'string' && data.delta) {
          this.callbacks.onUserTranscript?.(data.delta, false);
        }
        break;

      case 'conversation.item.input_audio_transcription.completed':
        if (typeof data.transcript === 'string' && data.transcript.trim()) {
          this.callbacks.onUserTranscript?.(data.transcript.trim(), true);
        }
        break;

      case 'response.created':
        this.isResponseActive = true;
        this.currentAgentTranscript = '';
        if (this.isConnected && !this.isAgentSpeaking && !this.isUserSpeaking) {
          this.setStatus('thinking');
        }
        break;

      case 'output_audio_buffer.started':
        this.sawOutputBufferEvent = true;
        this.hasEmittedAudio = true;
        this.isAgentSpeaking = true;
        this.callbacks.onAgentStartSpeaking?.();
        this.setStatus('speaking');
        break;

      case 'output_audio_buffer.stopped':
      case 'output_audio_buffer.cleared':
        this.isAgentSpeaking = false;
        this.callbacks.onAgentStopSpeaking?.();
        if (this.isConnected) {
          this.setStatus(this.getActiveIdleStatus());
        }
        break;

      case 'response.audio_transcript.delta':
      case 'response.output_audio_transcript.delta':
        if (typeof data.delta === 'string' && data.delta) {
          this.hasEmittedAudio = true;
          this.currentAgentTranscript += data.delta;
          this.callbacks.onAgentTranscript?.(data.delta, false);
          if (!this.sawOutputBufferEvent && !this.isAgentSpeaking) {
            this.isAgentSpeaking = true;
            this.callbacks.onAgentStartSpeaking?.();
            this.setStatus('speaking');
          }
        }
        break;

      case 'response.audio_transcript.done':
      case 'response.output_audio_transcript.done': {
        const finalText =
          typeof data.transcript === 'string' && data.transcript.trim()
            ? data.transcript.trim()
            : this.currentAgentTranscript.trim();
        this.currentAgentTranscript = '';
        if (finalText) {
          this.callbacks.onAgentTranscript?.(finalText, true);
        }
        break;
      }

      case 'response.done':
        this.isResponseActive = false;
        if (!this.sawOutputBufferEvent && this.isAgentSpeaking) {
          this.isAgentSpeaking = false;
          this.callbacks.onAgentStopSpeaking?.();
          if (this.isConnected) {
            this.setStatus(this.getActiveIdleStatus());
          }
        } else if (this.isConnected && !this.isAgentSpeaking && this.status === 'thinking') {
          this.setStatus(this.getActiveIdleStatus());
        }
        break;

      case 'error': {
        const code = String(data.error?.code || '');
        if (
          code === 'response_cancel_not_active' ||
          code === 'conversation_already_has_active_response'
        ) {
          return;
        }
        console.error('Realtime data channel error:', data.error);
        this.callbacks.onError?.(FRIENDLY_UNAVAILABLE);
        break;
      }

      default:
        break;
    }
  }

  /**
   * Establish a low-latency WebRTC full-duplex live voice call.
   */
  async connect(config: RealtimeVoiceConfig = {}): Promise<void> {
    this.disconnect({ silent: true });
    this.lastConfig = { ...config };
    const mySession = ++this.sessionSeq;
    this.isMuted = false;
    this.setStatus('connecting');

    try {
      if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
        throw new Error('Microphone access is required for live voice.');
      }
      if (typeof RTCPeerConnection === 'undefined') {
        throw new Error('WebRTC is not supported in this browser.');
      }

      // 1. Acquire microphone first so denied/missing mic fails immediately without creating a session token
      const micStream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
          channelCount: 1,
        },
      });
      if (mySession !== this.sessionSeq) {
        micStream.getTracks().forEach((t) => t.stop());
        return;
      }
      this.mediaStream = micStream;
      this.setupMicAnalyser(micStream);

      // 2. Fetch ephemeral session token from POST /api/realtime/session (single call)
      const session = await realtimeSessionService.create(config.agentId || 'default', {
        agentId: config.agentId || 'default',
        agentName: config.agentName,
        voice: config.voice,
        instructions: config.instructions,
        turnDetection: config.turnDetection,
      });
      if (mySession !== this.sessionSeq) {
        this.cleanup();
        return;
      }

      // 3. Build WebRTC peer connection & remote <audio> sink
      const pc = new RTCPeerConnection();
      this.pc = pc;
      const audioEl = this.ensureRemoteAudioElement();

      pc.ontrack = (event) => {
        if (mySession !== this.sessionSeq) return;
        const stream = event.streams?.[0] ?? new MediaStream([event.track]);
        this.remoteStream = stream;
        audioEl.srcObject = stream;
        audioEl.muted = !this.isSpeakerOn;
        audioEl.play().catch((playErr) => {
          console.error('Remote audio play error:', playErr);
        });
        this.setupRemoteAnalyser(stream);
      };

      pc.onconnectionstatechange = () => {
        if (mySession !== this.sessionSeq) return;
        const state = pc.connectionState;
        if (state === 'connected') {
          if (!this.isConnected) {
            this.isConnected = true;
            this.setStatus(this.getActiveIdleStatus());
            this.startAmplitudeLoop();
            this.callbacks.onConnected?.();
          }
        } else if (state === 'failed') {
          console.error('WebRTC connection failed.');
          this.cleanup();
          this.setStatus('error');
          this.callbacks.onError?.(FRIENDLY_UNAVAILABLE);
        } else if (state === 'closed') {
          if (this.isConnected) {
            this.cleanup();
            this.setStatus('idle');
            this.callbacks.onDisconnected?.();
          }
        }
      };

      // Attach local mic tracks
      micStream.getAudioTracks().forEach((track) => {
        track.enabled = !this.isMuted;
        pc.addTrack(track, micStream);
      });

      // 4. Create oai-events data channel for VAD, interrupts, and transcripts
      const dc = pc.createDataChannel('oai-events');
      this.dc = dc;

      dc.onopen = () => {
        if (mySession !== this.sessionSeq) return;
        if (!this.isConnected) {
          this.isConnected = true;
          this.setStatus(this.getActiveIdleStatus());
          this.startAmplitudeLoop();
          this.callbacks.onConnected?.();
        }
      };

      dc.onmessage = (event) => {
        if (mySession !== this.sessionSeq) return;
        if (typeof event.data === 'string') {
          this.handleDataEvent(event.data);
        }
      };

      dc.onerror = (event) => {
        if (mySession !== this.sessionSeq) return;
        console.error('Realtime data channel transport error:', event);
      };

      dc.onclose = () => {
        if (mySession !== this.sessionSeq) return;
        if (this.isConnected) {
          this.cleanup();
          this.setStatus('idle');
          this.callbacks.onDisconnected?.();
        }
      };

      // 5. Create SDP offer and complete handshake
      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);
      await this.waitForIceGathering(pc, 1500);
      if (mySession !== this.sessionSeq) {
        this.cleanup();
        return;
      }

      const localSdp = pc.localDescription?.sdp || offer.sdp || '';
      const sdpRes = await fetch(session.callsUrl, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${session.token}`,
          'Content-Type': 'application/sdp',
        },
        body: localSdp,
      });

      if (!sdpRes.ok) {
        const errBody = await sdpRes.text().catch(() => '');
        console.error('WebRTC SDP exchange failed:', sdpRes.status, errBody.slice(0, 400));
        throw new Error(FRIENDLY_UNAVAILABLE);
      }

      const answerSdp = await sdpRes.text();
      if (mySession !== this.sessionSeq) {
        this.cleanup();
        return;
      }

      await pc.setRemoteDescription({ type: 'answer', sdp: answerSdp });
    } catch (error) {
      if (mySession !== this.sessionSeq) return;
      console.error('Realtime voice connect error:', error);
      this.cleanup();
      this.setStatus('error');
      const friendly = mapFriendlyVoiceError(error);
      this.callbacks.onError?.(friendly);
    }
  }

  /** Switch the active voice immediately, updating session config or seamlessly reconnecting. */
  async updateVoice(voice: RealtimeVoiceName): Promise<'updated' | 'reconnected' | 'idle'> {
    this.lastConfig = { ...this.lastConfig, voice };
    if (!this.isConnected) {
      return 'idle';
    }
    if (!this.hasEmittedAudio && this.dc && this.dc.readyState === 'open') {
      const sent = this.sendEvent({
        type: 'session.update',
        session: {
          type: 'realtime',
          audio: {
            output: { voice },
          },
        },
      });
      if (sent) {
        return 'updated';
      }
    }
    const preserveMuted = this.isMuted;
    const preserveSpeaker = this.isSpeakerOn;
    await this.connect({ ...this.lastConfig, voice });
    if (preserveMuted) {
      this.setMuted(true);
    }
    this.setSpeakerOn(preserveSpeaker);
    return 'reconnected';
  }

  /** Toggle microphone mute on the live WebRTC track. */
  setMuted(muted: boolean): void {
    this.isMuted = muted;
    if (this.mediaStream) {
      this.mediaStream.getAudioTracks().forEach((track) => {
        track.enabled = !muted;
      });
    }
    if (this.isConnected && !this.isAgentSpeaking) {
      this.setStatus(muted ? 'muted' : 'listening');
    }
  }

  /** Toggle remote speaker playback volume. */
  setSpeakerOn(enabled: boolean): void {
    this.isSpeakerOn = enabled;
    if (this.remoteAudioEl) {
      this.remoteAudioEl.muted = !enabled;
    }
  }

  /** Immediately interrupt active AI speech (barge-in). */
  interrupt(): void {
    if (this.isResponseActive) {
      this.sendEvent({ type: 'response.cancel' });
      this.isResponseActive = false;
    }
    if (this.isAgentSpeaking || this.sawOutputBufferEvent) {
      this.sendEvent({ type: 'output_audio_buffer.clear' });
    }
    if (this.isAgentSpeaking) {
      this.isAgentSpeaking = false;
      this.callbacks.onAgentStopSpeaking?.();
    }
    if (this.isConnected) {
      this.setStatus(this.getActiveIdleStatus());
    }
  }

  /** Send a text message into the active voice session. */
  sendTextMessage(text: string): void {
    const trimmed = text.trim();
    if (!trimmed || !this.isConnected) return;
    this.sendEvent({
      type: 'conversation.item.create',
      item: {
        type: 'message',
        role: 'user',
        content: [{ type: 'input_text', text: trimmed }],
      },
    });
    this.sendEvent({ type: 'response.create' });
  }

  /** Disconnect call and tear down all WebRTC & audio resources cleanly. */
  disconnect(options: { silent?: boolean } = {}): void {
    const wasConnected = this.isConnected;
    this.sessionSeq += 1;
    this.cleanup();
    if (!options.silent) {
      this.setStatus('idle');
      if (wasConnected) {
        this.callbacks.onDisconnected?.();
      }
    }
  }

  private cleanup(): void {
    this.stopAmplitudeLoop();

    if (this.dc) {
      this.dc.onopen = null;
      this.dc.onmessage = null;
      this.dc.onerror = null;
      this.dc.onclose = null;
      try {
        this.dc.close();
      } catch {
        // Ignore already-closed channel
      }
      this.dc = null;
    }

    if (this.pc) {
      this.pc.ontrack = null;
      this.pc.onconnectionstatechange = null;
      try {
        this.pc.close();
      } catch {
        // Ignore already-closed peer connection
      }
      this.pc = null;
    }

    if (this.mediaStream) {
      this.mediaStream.getTracks().forEach((track) => track.stop());
      this.mediaStream = null;
    }

    if (this.remoteStream) {
      this.remoteStream.getTracks().forEach((track) => track.stop());
      this.remoteStream = null;
    }

    if (this.remoteAudioEl) {
      try {
        this.remoteAudioEl.pause();
      } catch {
        // Ignore
      }
      this.remoteAudioEl.srcObject = null;
      if (this.ownsRemoteAudioEl) {
        this.remoteAudioEl.remove();
        this.remoteAudioEl = null;
        this.ownsRemoteAudioEl = false;
      }
    }

    try {
      this.micSource?.disconnect();
      this.micAnalyser?.disconnect();
      this.remoteSource?.disconnect();
      this.remoteAnalyser?.disconnect();
    } catch {
      // Ignore
    }
    this.micSource = null;
    this.micAnalyser = null;
    this.remoteSource = null;
    this.remoteAnalyser = null;

    if (this.audioContext) {
      const ctx = this.audioContext;
      this.audioContext = null;
      if (ctx.state !== 'closed') {
        ctx.close().catch(() => {
          // Ignore close error
        });
      }
    }

    this.isConnected = false;
    this.isUserSpeaking = false;
    this.isAgentSpeaking = false;
    this.isResponseActive = false;
    this.hasEmittedAudio = false;
    this.sawOutputBufferEvent = false;
    this.currentAgentTranscript = '';
  }
}

export const realtimeVoiceService = new RealtimeVoiceService();
export const realtimeVoice = realtimeVoiceService;
export default realtimeVoiceService;
