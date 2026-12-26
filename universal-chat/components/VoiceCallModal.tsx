'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  Phone,
  PhoneOff,
  Mic,
  MicOff,
  Volume2,
  VolumeX,
  X,
  Loader2,
  MessageSquare,
  Activity,
  Zap,
  Cpu,
  Hand,
  RotateCcw,
} from 'lucide-react';
import MickeyCoinIcon from './MickeyCoinIcon';
import {
  realtimeVoiceService,
  type RealtimeVoiceConfig,
  type RealtimeCallStatus,
  type RealtimeVoiceName,
  type AudioLevelSource,
} from '../services/realtimeVoiceService';

interface TranscriptEntry {
  role: 'user' | 'agent';
  text: string;
}

interface VoiceCallModalProps {
  isOpen: boolean;
  onClose: () => void;
  agentId?: string;
  agentName?: string;
  agentAvatar?: string;
  voice?: RealtimeVoiceName;
  onSaveTranscript?: (transcript: TranscriptEntry[]) => void;
}

// Persona voice profile mapping (keys match src/agents/* IDs & aliases)
const AGENT_VOICE_MAP: Record<string, RealtimeVoiceName> = {
  girlfriend: 'shimmer',
  'julie-girlfriend': 'shimmer',
  'drama-queen': 'coral',
  'emma-emotional': 'shimmer',
  'mrs-boss': 'sage',
  'chef-biew': 'shimmer',
  'nid-gaming': 'coral',
  'professor-astrology': 'sage',
  einstein: 'echo',
  'comedy-king': 'verse',
  'fitness-guru': 'ballad',
  'tech-wizard': 'echo',
  lazy: 'ash',
  'lazy-pawn': 'ash',
  'knight-logic': 'echo',
  'bishop-burger': 'sage',
  jockey: 'verse',
  'rook-jokey': 'verse',
  'travel-buddy': 'verse',
  'ben-sega': 'echo',
  'chess-player': 'echo',
};

const STATUS_META: Record<
  RealtimeCallStatus,
  { label: string; pillClass: string; dotClass: string; hint: string }
> = {
  idle: {
    label: 'READY',
    pillClass: 'bg-[#031018] border-[#00f0ff]/30 text-[#00f0ff]',
    dotClass: 'bg-[#00f0ff]',
    hint: 'Tap Start to begin a live voice call',
  },
  connecting: {
    label: 'CONNECTING',
    pillClass: 'bg-[#120c02] border-[#ffaa00]/40 text-[#ffaa00] animate-pulse',
    dotClass: 'bg-[#ffaa00]',
    hint: 'Setting up your live voice link...',
  },
  listening: {
    label: 'LISTENING',
    pillClass: 'bg-[#03120c] border-[#00ff88]/40 text-[#00ff88]',
    dotClass: 'bg-[#00ff88]',
    hint: 'Speak naturally — interrupt anytime',
  },
  thinking: {
    label: 'THINKING',
    pillClass: 'bg-[#031018] border-[#00f0ff]/45 text-[#00f0ff] animate-pulse',
    dotClass: 'bg-[#00f0ff]',
    hint: 'Processing what you said...',
  },
  speaking: {
    label: 'SPEAKING',
    pillClass: 'bg-[#0c0614] border-violet-400/50 text-violet-300',
    dotClass: 'bg-violet-400',
    hint: 'Speak or tap Interrupt to jump in',
  },
  muted: {
    label: 'MUTED',
    pillClass: 'bg-[#140e04] border-amber-500/40 text-amber-300',
    dotClass: 'bg-amber-400',
    hint: 'Microphone muted — unmute to speak',
  },
  error: {
    label: 'ERROR',
    pillClass: 'bg-[#140507] border-red-500/45 text-red-400',
    dotClass: 'bg-red-400',
    hint: 'Live voice could not connect right now',
  },
};

function formatDuration(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
}

export const VoiceCallModal: React.FC<VoiceCallModalProps> = ({
  isOpen,
  onClose,
  agentId,
  agentName = 'Mickey AI',
  voice = 'alloy',
  onSaveTranscript,
}) => {
  const agentVoice: RealtimeVoiceName = agentId ? AGENT_VOICE_MAP[agentId] || voice : voice;

  const [callStatus, setCallStatus] = useState<RealtimeCallStatus>('idle');
  const [isMuted, setIsMuted] = useState(false);
  const [isSpeakerOn, setIsSpeakerOn] = useState(true);
  const [callDuration, setCallDuration] = useState(0);
  const [transcript, setTranscript] = useState<TranscriptEntry[]>([]);
  const [currentUserText, setCurrentUserText] = useState('');
  const [currentAgentText, setCurrentAgentText] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [showTranscript, setShowTranscript] = useState(false);

  const remoteAudioRef = useRef<HTMLAudioElement | null>(null);
  const ampOuterRef = useRef<HTMLDivElement | null>(null);
  const ampInnerRef = useRef<HTMLDivElement | null>(null);
  const transcriptScrollRef = useRef<HTMLDivElement | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Latest-value refs so WebRTC callbacks & teardown never read stale closures
  const transcriptRef = useRef<TranscriptEntry[]>([]);
  const currentUserRef = useRef('');
  const currentAgentRef = useRef('');
  const transcriptSavedRef = useRef(false);

  const isCallLive =
    callStatus === 'listening' ||
    callStatus === 'thinking' ||
    callStatus === 'speaking' ||
    callStatus === 'muted';
  const canInterrupt = callStatus === 'speaking' || callStatus === 'thinking';

  useEffect(() => {
    transcriptRef.current = transcript;
  }, [transcript]);

  useEffect(() => {
    if (transcriptScrollRef.current) {
      transcriptScrollRef.current.scrollTop = transcriptScrollRef.current.scrollHeight;
    }
  }, [transcript, currentUserText, currentAgentText, showTranscript]);

  // Attach incoming WebRTC <audio> element whenever modal opens
  useEffect(() => {
    if (isOpen && remoteAudioRef.current) {
      realtimeVoiceService.setRemoteAudioElement(remoteAudioRef.current);
    }
  }, [isOpen]);

  // Live MM:SS timer runs strictly while connected
  useEffect(() => {
    if (isCallLive) {
      if (!timerRef.current) {
        timerRef.current = setInterval(() => {
          setCallDuration((prev) => prev + 1);
        }, 1000);
      }
    } else if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    return () => {
      if (timerRef.current && !isCallLive) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
    };
  }, [isCallLive]);

  // Guarantee full WebRTC / AudioContext / mic teardown on unmount
  useEffect(() => {
    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
      realtimeVoiceService.disconnect({ silent: true });
      realtimeVoiceService.setRemoteAudioElement(null);
    };
  }, []);

  const applyAmplitudeRing = useCallback((level: number, source: AudioLevelSource) => {
    const outer = ampOuterRef.current;
    const inner = ampInnerRef.current;
    if (!outer || !inner) return;

    if (level <= 0.008 || source === 'idle') {
      outer.style.transform = 'scale(1)';
      outer.style.opacity = '0.28';
      outer.style.borderColor = 'rgba(100, 116, 139, 0.35)';
      outer.style.boxShadow = 'none';

      inner.style.transform = 'scale(1)';
      inner.style.opacity = '0.32';
      inner.style.borderColor = 'rgba(100, 116, 139, 0.3)';
      inner.style.boxShadow = 'none';
      return;
    }

    const outerScale = 1 + level * 0.42;
    const innerScale = 1 + level * 0.22;
    const rgb = source === 'agent' ? '0, 240, 255' : '0, 255, 136';
    const glow = Math.round(14 + level * 34);

    outer.style.transform = `scale(${outerScale.toFixed(3)})`;
    outer.style.opacity = (0.35 + level * 0.55).toFixed(3);
    outer.style.borderColor = `rgba(${rgb}, ${(0.4 + level * 0.55).toFixed(3)})`;
    outer.style.boxShadow = `0 0 ${glow}px rgba(${rgb}, ${(0.18 + level * 0.38).toFixed(3)})`;

    inner.style.transform = `scale(${innerScale.toFixed(3)})`;
    inner.style.opacity = (0.45 + level * 0.5).toFixed(3);
    inner.style.borderColor = `rgba(${rgb}, ${(0.5 + level * 0.45).toFixed(3)})`;
    inner.style.boxShadow = `inset 0 0 ${Math.round(glow * 0.6)}px rgba(${rgb}, ${(0.12 + level * 0.25).toFixed(3)})`;
  }, []);

  const commitPartialTurns = useCallback((): TranscriptEntry[] => {
    const next = [...transcriptRef.current];
    if (currentUserRef.current.trim()) {
      next.push({ role: 'user', text: currentUserRef.current.trim() });
      currentUserRef.current = '';
      setCurrentUserText('');
    }
    if (currentAgentRef.current.trim()) {
      next.push({ role: 'agent', text: currentAgentRef.current.trim() });
      currentAgentRef.current = '';
      setCurrentAgentText('');
    }
    transcriptRef.current = next;
    setTranscript(next);
    return next;
  }, []);

  const persistTranscriptOnce = useCallback(() => {
    if (transcriptSavedRef.current || !onSaveTranscript) return;
    const finalTurns = commitPartialTurns();
    if (finalTurns.length > 0) {
      transcriptSavedRef.current = true;
      onSaveTranscript(finalTurns);
    }
  }, [commitPartialTurns, onSaveTranscript]);

  const startCall = useCallback(async () => {
    transcriptSavedRef.current = false;
    currentUserRef.current = '';
    currentAgentRef.current = '';
    transcriptRef.current = [];
    setTranscript([]);
    setCurrentUserText('');
    setCurrentAgentText('');
    setErrorMessage('');
    setCallDuration(0);
    setIsMuted(false);
    setIsSpeakerOn(true);
    setCallStatus('connecting');
    applyAmplitudeRing(0, 'idle');

    if (remoteAudioRef.current) {
      realtimeVoiceService.setRemoteAudioElement(remoteAudioRef.current);
    }
    realtimeVoiceService.setSpeakerOn(true);

    realtimeVoiceService.setCallbacks({
      onStateChange: (next) => {
        setCallStatus(next);
        if (next === 'idle' || next === 'error') {
          applyAmplitudeRing(0, 'idle');
        }
      },
      onSpeechStarted: () => {
        if (currentAgentRef.current.trim()) {
          const text = currentAgentRef.current.trim();
          currentAgentRef.current = '';
          setCurrentAgentText('');
          setTranscript((prev) => [...prev, { role: 'agent', text }]);
        }
      },
      onUserTranscript: (text, isFinal) => {
        if (isFinal) {
          currentUserRef.current = '';
          setCurrentUserText('');
          setTranscript((prev) => [...prev, { role: 'user', text }]);
        } else {
          currentUserRef.current += text;
          setCurrentUserText(currentUserRef.current);
        }
      },
      onAgentTranscript: (text, isFinal) => {
        if (isFinal) {
          currentAgentRef.current = '';
          setCurrentAgentText('');
          setTranscript((prev) => [...prev, { role: 'agent', text }]);
        } else {
          currentAgentRef.current += text;
          setCurrentAgentText(currentAgentRef.current);
        }
      },
      onAudioLevel: (level, source) => {
        applyAmplitudeRing(level, source);
      },
      onError: (friendlyError) => {
        setErrorMessage(friendlyError || 'Live voice is temporarily unavailable. Please try again shortly.');
        setCallStatus('error');
        applyAmplitudeRing(0, 'idle');
      },
      onDisconnected: () => {
        applyAmplitudeRing(0, 'idle');
      },
    });

    const config: RealtimeVoiceConfig = {
      agentId: agentId || 'default',
      agentName,
      voice: agentVoice,
      turnDetection: {
        type: 'server_vad',
        threshold: 0.5,
        prefix_padding_ms: 300,
        silence_duration_ms: 550,
      },
      inputAudioTranscription: { model: 'whisper-1' },
    };

    await realtimeVoiceService.connect(config);
  }, [agentId, agentName, agentVoice, applyAmplitudeRing]);

  const toggleMute = useCallback(() => {
    setIsMuted((prev) => {
      const next = !prev;
      realtimeVoiceService.setMuted(next);
      return next;
    });
  }, []);

  const toggleSpeaker = useCallback(() => {
    setIsSpeakerOn((prev) => {
      const next = !prev;
      realtimeVoiceService.setSpeakerOn(next);
      return next;
    });
  }, []);

  const handleInterrupt = useCallback(() => {
    realtimeVoiceService.interrupt();
    if (currentAgentRef.current.trim()) {
      const text = currentAgentRef.current.trim();
      currentAgentRef.current = '';
      setCurrentAgentText('');
      setTranscript((prev) => [...prev, { role: 'agent', text }]);
    }
  }, []);

  const handleEndCall = useCallback(() => {
    realtimeVoiceService.disconnect();
    applyAmplitudeRing(0, 'idle');
    setIsMuted(false);
    setCallStatus('idle');
    persistTranscriptOnce();
    onClose();
  }, [applyAmplitudeRing, onClose, persistTranscriptOnce]);

  if (!isOpen) return null;

  const statusMeta = STATUS_META[callStatus];
  const displayName = agentName || 'Mickey AI';

  return (
    <div className="fixed inset-0 z-50 bg-[#020408] font-mono text-[#e2e8f0] overflow-hidden flex flex-col">
      {/* Hidden WebRTC remote audio output */}
      <audio ref={remoteAudioRef} autoPlay playsInline className="hidden" />

      {/* Subtle Grid & Ambient Glows */}
      <div
        className="absolute inset-0 pointer-events-none opacity-20"
        style={{
          backgroundImage:
            'linear-gradient(rgba(0,240,255,0.035) 1px, transparent 1px), linear-gradient(90deg, rgba(0,240,255,0.035) 1px, transparent 1px)',
          backgroundSize: '36px 36px',
        }}
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute -top-24 left-1/3 h-80 w-80 rounded-full bg-cyan-500/[0.045] blur-[140px]"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute -bottom-24 right-1/3 h-80 w-80 rounded-full bg-violet-500/[0.05] blur-[140px]"
        aria-hidden="true"
      />

      {/* TOP HUD HEADER BAR */}
      <div className="relative z-10 flex items-center justify-between px-5 py-3.5 border-b border-slate-800/85 bg-[#03060b]">
        <div className="flex items-center gap-3">
          <div className="relative p-2 rounded-lg bg-[#031018] border border-[#00f0ff]/35">
            <Cpu size={16} className="text-[#00f0ff]" />
            <span className="absolute -top-0.5 -left-0.5 w-1.5 h-1.5 border-t border-l border-[#00f0ff]/80" />
            <span className="absolute -bottom-0.5 -right-0.5 w-1.5 h-1.5 border-b border-r border-[#00ff88]/80" />
          </div>
          <div>
            <div className="text-xs sm:text-sm font-bold text-[#e2e8f0] tracking-[0.22em] uppercase">
              VOICE_NEURAL_LINK
            </div>
            <div className="text-[9px] text-[#64748b] uppercase tracking-[0.22em] mt-0.5">
              MICKEY AI // LIVE VOICE
            </div>
          </div>
        </div>

        <button
          onClick={handleEndCall}
          className="p-2 rounded-full bg-[#04080f] border border-slate-800/90 text-[#64748b] hover:text-red-400 hover:border-red-500/50 transition-all"
          title="Back to Chat"
          aria-label="Close voice call modal"
        >
          <X size={20} />
        </button>
      </div>

      {/* MAIN CONTENT */}
      <div className="relative z-10 flex-1 flex flex-col items-center justify-center px-6 py-5 overflow-y-auto">
        {/* Status Pill */}
        <div className="mb-6">
          <div
            className={`inline-flex items-center gap-2 text-[10px] font-bold tracking-[0.24em] uppercase px-3.5 py-1.5 rounded-full border ${statusMeta.pillClass}`}
          >
            <span className={`w-1.5 h-1.5 rounded-full ${statusMeta.dotClass}`} />
            <span>{statusMeta.label}</span>
          </div>
        </div>

        {/* Real-Time Amplitude Rings around Rotating MickeyCoinIcon */}
        <div className="relative w-52 h-52 mb-5 flex items-center justify-center">
          {/* Outer real-time amplitude ring (flat & calm when silent) */}
          <div
            ref={ampOuterRef}
            className="absolute w-40 h-40 rounded-full border border-slate-700/40 pointer-events-none transition-[border-color,opacity,box-shadow] duration-75"
            style={{ opacity: 0.28, transform: 'scale(1)' }}
            aria-hidden="true"
          />
          {/* Inner real-time amplitude ring */}
          <div
            ref={ampInnerRef}
            className="absolute w-32 h-32 rounded-full border border-slate-700/35 pointer-events-none transition-[border-color,opacity,box-shadow] duration-75"
            style={{ opacity: 0.32, transform: 'scale(1)' }}
            aria-hidden="true"
          />
          {/* Rotating MickeyCoinIcon Core */}
          <div className="relative flex items-center justify-center w-28 h-28 rounded-full bg-[#03060b] border border-slate-800/90 shadow-[0_0_32px_rgba(0,0,0,0.9)]">
            <MickeyCoinIcon
              size="2xl"
              showOuterRing
              spinMode={callStatus === 'speaking' || callStatus === 'thinking' ? 'rotate' : 'coin'}
              alt="Mickey AI"
            />
          </div>
        </div>

        {/* Persona Name & Real MM:SS Timer */}
        <h2 className="text-xl sm:text-2xl font-bold text-[#e2e8f0] tracking-[0.14em] uppercase mb-1 text-center">
          {displayName}
        </h2>
        <div className="h-7 flex items-center justify-center mb-5">
          {isCallLive ? (
            <p className="text-lg text-[#00ff88] font-mono tracking-widest tabular-nums">
              {formatDuration(callDuration)}
            </p>
          ) : (
            <p className="text-[11px] text-[#64748b] uppercase tracking-[0.16em]">
              {statusMeta.hint}
            </p>
          )}
        </div>

        {/* Friendly Error Banner */}
        {callStatus === 'error' && errorMessage && (
          <div className="w-full max-w-sm mb-6 px-4 py-3 rounded-xl bg-[#140507] border border-red-500/35 text-center">
            <p className="text-red-300 text-xs leading-relaxed">{errorMessage}</p>
          </div>
        )}

        {/* Live Transcript Toggle */}
        {(isCallLive || transcript.length > 0) && (
          <button
            onClick={() => setShowTranscript((prev) => !prev)}
            className={`mb-4 flex items-center gap-2 px-4 py-2 rounded-full text-[10px] font-bold uppercase tracking-[0.18em] border transition-all ${
              showTranscript
                ? 'bg-[#0c0614] border-violet-400/50 text-violet-300'
                : 'bg-[#04080f] border-slate-800/90 text-[#64748b] hover:text-[#e2e8f0] hover:border-[#00f0ff]/45'
            }`}
          >
            <MessageSquare size={14} />
            {showTranscript ? 'Hide Transcript' : 'Show Transcript'}
            {transcript.length > 0 && (
              <span className="text-[9px] text-[#00f0ff]/90 tabular-nums">({transcript.length})</span>
            )}
          </button>
        )}

        {/* Live Transcript Drawer */}
        {showTranscript && (
          <div className="relative w-full max-w-md mb-6 rounded-xl bg-[#04080f] border border-slate-800/90 overflow-hidden">
            <span className="absolute top-0 left-0 w-2 h-2 border-t border-l border-[#00f0ff]/65 pointer-events-none" />
            <span className="absolute bottom-0 right-0 w-2 h-2 border-b border-r border-[#00ff88]/65 pointer-events-none" />
            <div ref={transcriptScrollRef} className="w-full h-44 overflow-y-auto p-4 space-y-2.5">
              {transcript.length === 0 && !currentUserText && !currentAgentText ? (
                <p className="text-[#475569] text-center text-xs tracking-wider py-8">
                  Live transcript will appear here as you speak...
                </p>
              ) : (
                <>
                  {transcript.map((entry, idx) => (
                    <div
                      key={idx}
                      className={`flex ${entry.role === 'user' ? 'justify-end' : 'justify-start'}`}
                    >
                      <div
                        className={`max-w-[82%] px-3 py-2 rounded-xl text-xs leading-relaxed border ${
                          entry.role === 'user'
                            ? 'bg-[#03120c] border-[#00ff88]/30 text-[#e2e8f0] rounded-br-sm'
                            : 'bg-[#0c0614] border-violet-400/30 text-[#e2e8f0] rounded-bl-sm'
                        }`}
                      >
                        {entry.text}
                      </div>
                    </div>
                  ))}
                  {currentUserText && (
                    <div className="flex justify-end">
                      <div className="max-w-[82%] px-3 py-2 rounded-xl rounded-br-sm bg-[#03120c] border border-[#00ff88]/20 text-[#00ff88]/85 text-xs italic">
                        {currentUserText}
                      </div>
                    </div>
                  )}
                  {currentAgentText && (
                    <div className="flex justify-start">
                      <div className="max-w-[82%] px-3 py-2 rounded-xl rounded-bl-sm bg-[#0c0614] border border-violet-400/20 text-violet-300/85 text-xs italic">
                        {currentAgentText}
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        )}

        {/* Call Controls */}
        <div className="flex items-center justify-center gap-4 sm:gap-6">
          {/* Mute / Unmute */}
          {isCallLive && (
            <button
              onClick={toggleMute}
              className={`p-4 rounded-full border transition-all ${
                isMuted
                  ? 'bg-[#140e04] border-amber-500/60 text-amber-300'
                  : 'bg-[#04080f] border-slate-800/90 text-[#e2e8f0] hover:border-[#00f0ff]/55 hover:text-[#00f0ff]'
              }`}
              title={isMuted ? 'Unmute Microphone' : 'Mute Microphone'}
              aria-label={isMuted ? 'Unmute Microphone' : 'Mute Microphone'}
            >
              {isMuted ? <MicOff size={22} /> : <Mic size={22} />}
            </button>
          )}

          {/* Primary Call / Retry / Connecting / End Call Action */}
          {callStatus === 'idle' ? (
            <button
              onClick={startCall}
              className="p-7 rounded-full bg-[#03120c] hover:bg-[#051d13] border border-[#00ff88]/70 text-[#00ff88] shadow-[0_0_24px_rgba(0,255,136,0.2)] transition-all hover:scale-105 active:scale-95"
              title="Start Voice Call"
              aria-label="Start Voice Call"
            >
              <Phone size={32} />
            </button>
          ) : callStatus === 'error' ? (
            <button
              onClick={startCall}
              className="flex items-center gap-2.5 px-7 py-4 rounded-full bg-[#031018] hover:bg-[#061d29] border border-[#00f0ff]/65 text-[#00f0ff] shadow-[0_0_22px_rgba(0,240,255,0.18)] text-xs font-bold uppercase tracking-[0.2em] transition-all hover:scale-105 active:scale-95"
              title="Retry Voice Call"
            >
              <RotateCcw size={18} />
              Retry
            </button>
          ) : callStatus === 'connecting' ? (
            <button
              disabled
              className="p-7 rounded-full bg-[#120c02] border border-[#ffaa00]/65 text-[#ffaa00]"
              aria-label="Connecting"
            >
              <Loader2 size={32} className="animate-spin" />
            </button>
          ) : (
            <button
              onClick={handleEndCall}
              className="p-7 rounded-full bg-[#140507] hover:bg-[#1f070a] border border-red-500/70 text-red-400 shadow-[0_0_24px_rgba(239,68,68,0.22)] transition-all hover:scale-105 active:scale-95"
              title="End Call"
              aria-label="End Call"
            >
              <PhoneOff size={32} />
            </button>
          )}

          {/* Interrupt Button (visible during live call) */}
          {isCallLive && (
            <button
              onClick={handleInterrupt}
              disabled={!canInterrupt}
              className={`p-4 rounded-full border transition-all ${
                canInterrupt
                  ? 'bg-[#0c0614] border-violet-400/60 text-violet-300 hover:border-violet-300 hover:text-white'
                  : 'bg-[#04080f] border-slate-800/60 text-slate-600 cursor-not-allowed'
              }`}
              title="Interrupt"
              aria-label="Interrupt current response"
            >
              <Hand size={22} />
            </button>
          )}

          {/* Speaker On / Off */}
          {isCallLive && (
            <button
              onClick={toggleSpeaker}
              className={`p-4 rounded-full border transition-all ${
                !isSpeakerOn
                  ? 'bg-[#140507] border-red-500/60 text-red-400'
                  : 'bg-[#04080f] border-slate-800/90 text-[#e2e8f0] hover:border-[#00f0ff]/55 hover:text-[#00f0ff]'
              }`}
              title={isSpeakerOn ? 'Mute Speaker' : 'Unmute Speaker'}
              aria-label={isSpeakerOn ? 'Mute Speaker' : 'Unmute Speaker'}
            >
              {isSpeakerOn ? <Volume2 size={22} /> : <VolumeX size={22} />}
            </button>
          )}
        </div>

        {/* Contextual Hint while live */}
        {isCallLive && (
          <p className="text-[#64748b] text-[10px] uppercase tracking-[0.18em] mt-6 text-center max-w-xs">
            {statusMeta.hint}
          </p>
        )}

        {/* Back to Chat */}
        <button
          onClick={handleEndCall}
          className="mt-5 flex items-center gap-2 px-6 py-2.5 rounded-full bg-[#04080f] border border-slate-800/90 text-[#e2e8f0]/80 hover:text-[#e2e8f0] hover:border-[#00f0ff]/50 text-xs font-bold uppercase tracking-[0.18em] transition-all"
        >
          <MessageSquare size={15} />
          Back to Chat
        </button>
      </div>

      {/* BOTTOM STATUS FOOTER BAR */}
      <div className="relative z-10 px-5 py-2.5 bg-[#020408] border-t border-slate-800/85 flex items-center justify-between text-[9px] text-[#64748b] uppercase tracking-[0.2em]">
        <div className="flex items-center gap-2">
          <Activity size={12} className="text-[#00ff88]" />
          <span>MICKEY_AI: VOICE_HUD // ENCRYPTED</span>
        </div>
        <div className="flex items-center gap-2">
          <span className={isCallLive ? 'text-[#00ff88]' : callStatus === 'error' ? 'text-red-400' : 'text-[#64748b]'}>
            {statusMeta.label}
          </span>
          <Zap size={12} className="text-[#00f0ff]/80" />
        </div>
      </div>
    </div>
  );
};

export default VoiceCallModal;