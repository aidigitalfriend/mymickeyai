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
} from 'lucide-react';
import { realtimeVoice, RealtimeVoiceConfig, RealtimeCallbacks } from '../lib/openai-realtime-voice';

interface VoiceCallModalProps {
  isOpen: boolean;
  onClose: () => void;
  agentId?: string;
  agentName?: string;
  agentAvatar?: string;
  voice?: 'alloy' | 'echo' | 'shimmer' | 'ash' | 'ballad' | 'coral' | 'sage' | 'verse';
  onSaveTranscript?: (transcript: { role: 'user' | 'agent'; text: string }[]) => void;
}

// Agent voice mapping based on gender/personality/character
const AGENT_VOICE_MAP: Record<string, 'alloy' | 'echo' | 'shimmer' | 'ash' | 'ballad' | 'coral' | 'sage' | 'verse'> = {
  'julie-girlfriend': 'shimmer',
  'drama-queen': 'coral',
  'emma-emotional': 'shimmer',
  'mrs-boss': 'sage',
  'chef-biew': 'shimmer',
  'nid-gaming': 'coral',
  'professor-astrology': 'sage',
  'einstein': 'echo',
  'comedy-king': 'verse',
  'fitness-guru': 'ballad',
  'tech-wizard': 'echo',
  'lazy-pawn': 'ash',
  'knight-logic': 'echo',
  'bishop-burger': 'sage',
  'rook-jokey': 'verse',
  'travel-buddy': 'verse',
  'ben-sega': 'echo',
  'chess-player': 'echo',
};

export const VoiceCallModal: React.FC<VoiceCallModalProps> = ({
  isOpen,
  onClose,
  agentId,
  agentName = 'AI Assistant',
  agentAvatar,
  voice = 'alloy',
  onSaveTranscript
}) => {
  const agentVoice = agentId ? (AGENT_VOICE_MAP[agentId] || voice) : voice;

  const [callState, setCallState] = useState<'idle' | 'connecting' | 'active' | 'error'>('idle');
  const [isMuted, setIsMuted] = useState(false);
  const [isSpeakerOn, setIsSpeakerOn] = useState(true);
  const [isUserSpeaking, setIsUserSpeaking] = useState(false);
  const [isAgentSpeaking, setIsAgentSpeaking] = useState(false);
  const [callDuration, setCallDuration] = useState(0);
  const [transcript, setTranscript] = useState<{ role: 'user' | 'agent'; text: string }[]>([]);
  const [currentUserText, setCurrentUserText] = useState('');
  const [currentAgentText, setCurrentAgentText] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [showTranscript, setShowTranscript] = useState(false);

  const callTimerRef = useRef<NodeJS.Timeout | null>(null);
  const transcriptRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (transcriptRef.current) {
      transcriptRef.current.scrollTop = transcriptRef.current.scrollHeight;
    }
  }, [transcript, currentUserText, currentAgentText]);

  useEffect(() => {
    if (callState === 'active') {
      callTimerRef.current = setInterval(() => {
        setCallDuration(prev => prev + 1);
      }, 1000);
    } else {
      if (callTimerRef.current) {
        clearInterval(callTimerRef.current);
        callTimerRef.current = null;
      }
    }
    return () => {
      if (callTimerRef.current) clearInterval(callTimerRef.current);
    };
  }, [callState]);

  const formatDuration = (seconds: number): string => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const startCall = useCallback(async () => {
    setCallState('connecting');
    setErrorMessage('');
    setCallDuration(0);
    setTranscript([]);
    setCurrentUserText('');
    setCurrentAgentText('');

    const callbacks: RealtimeCallbacks = {
      onConnected: () => setCallState('active'),
      onDisconnected: () => setCallState('idle'),
      onSpeechStarted: () => {
        setIsUserSpeaking(true);
        if (currentAgentText) {
          setTranscript(prev => [...prev, { role: 'agent', text: currentAgentText }]);
          setCurrentAgentText('');
        }
      },
      onSpeechStopped: () => setIsUserSpeaking(false),
      onUserTranscript: (text, isFinal) => {
        if (isFinal) {
          setTranscript(prev => [...prev, { role: 'user', text }]);
          setCurrentUserText('');
        } else {
          setCurrentUserText(text);
        }
      },
      onAgentTranscript: (text, isFinal) => {
        if (isFinal) {
          setTranscript(prev => [...prev, { role: 'agent', text }]);
          setCurrentAgentText('');
        } else {
          setCurrentAgentText(prev => prev + text);
        }
      },
      onAgentStartSpeaking: () => setIsAgentSpeaking(true),
      onAgentStopSpeaking: () => setIsAgentSpeaking(false),
      onError: (error) => {
        console.error('Voice call error:', error);
        setErrorMessage(error);
        setCallState('error');
      }
    };

    realtimeVoice.setCallbacks(callbacks);

    const config: RealtimeVoiceConfig = {
      agentId: agentId || 'default',
      instructions: `You are ${agentName}, a friendly conversational assistant for My Mickey AI.`,
      voice: agentVoice,
      turnDetection: { type: 'server_vad', threshold: 0.5, prefix_padding_ms: 300, silence_duration_ms: 600 },
      inputAudioTranscription: { model: 'whisper-1' },
      temperature: 0.8
    };

    try {
      const { realtimeSessionService } = await import('../services/realtimeSessionService');
      const session = await realtimeSessionService.create(
        config.agentId || 'default',
        config as Record<string, unknown>,
      );

      if (!session?.token || !session?.wsUrl) {
        // Smooth preview voice call using browser speech synthesis
        const greeting = `Hey! I'm ${agentName}. Voice call UI is live in preview mode — feel free to test mute, speaker, transcript, and call controls.`;
        setCallState('active');
        setIsAgentSpeaking(true);
        setTranscript([{ role: 'agent', text: greeting }]);
        if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
          try {
            window.speechSynthesis.cancel();
            const utterance = new SpeechSynthesisUtterance(greeting);
            utterance.onend = () => setIsAgentSpeaking(false);
            utterance.onerror = () => setIsAgentSpeaking(false);
            window.speechSynthesis.speak(utterance);
          } catch {
            window.setTimeout(() => setIsAgentSpeaking(false), 1800);
          }
        } else {
          setTimeout(() => setIsAgentSpeaking(false), 1800);
        }
        return;
      }

      await realtimeVoice.connect(config);
    } catch {
      const greeting = `Hey! I'm ${agentName}. Voice call preview is active.`;
      setCallState('active');
      setIsAgentSpeaking(false);
      setTranscript([{ role: 'agent', text: greeting }]);
    }
  }, [agentId, agentVoice, agentName, currentAgentText]);

  const endCall = useCallback(() => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    realtimeVoice.disconnect();
    setCallState('idle');
    setIsUserSpeaking(false);
    setIsAgentSpeaking(false);
  }, []);

  const handleClose = useCallback(() => {
    if (callState === 'active' || callState === 'connecting') endCall();
    // Save transcript to chat before closing
    if (onSaveTranscript && transcript.length > 0) {
      onSaveTranscript(transcript);
    }
    onClose();
  }, [callState, endCall, onClose, onSaveTranscript, transcript]);

  if (!isOpen) return null;

  // Audio Wave Animation Component
  const AudioWave = ({ active, color }: { active: boolean; color: string }) => (
    <div className="flex items-center justify-center gap-1.5 h-16 px-4 rounded-xl bg-[#04080f] border border-slate-800/90">
      {[...Array(16)].map((_, i) => (
        <div
          key={i}
          className="w-1.5 rounded-full transition-all duration-150"
          style={{
            backgroundColor: color,
            height: active ? `${((i * 17) % 34) + 12}px` : '8px',
            opacity: active ? 1 : 0.3,
            boxShadow: active ? `0 0 8px ${color}` : 'none',
            animation: active ? `voiceEqPulse ${0.55 + (i % 4) * 0.16}s ease-in-out infinite` : 'none',
            animationDelay: `${i * 45}ms`,
          }}
        />
      ))}
    </div>
  );

  return (
    <div className="fixed inset-0 z-50 bg-[#020408] font-mono text-[#e2e8f0] overflow-hidden flex flex-col">
      {/* Inline Keyframes for Cyberpunk HUD Animations */}
      <style>{`
        @keyframes voiceScanline {
          0% { transform: translateY(-100%); }
          100% { transform: translateY(100vh); }
        }
        @keyframes voiceSpinSlow {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
        @keyframes voiceSpinReverse {
          from { transform: rotate(360deg); }
          to { transform: rotate(0deg); }
        }
        @keyframes voiceEqPulse {
          0%, 100% { transform: scaleY(0.35); opacity: 0.65; }
          50% { transform: scaleY(1); opacity: 1; }
        }
      `}</style>

      {/* Deep Grid & Scanline Overlay */}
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
        className="absolute inset-0 pointer-events-none opacity-[0.03]"
        style={{
          backgroundImage:
            'repeating-linear-gradient(0deg, #00f0ff 0px, #00f0ff 1px, transparent 1px, transparent 4px)',
        }}
        aria-hidden="true"
      />
      <div
        className="absolute left-0 right-0 h-24 pointer-events-none opacity-[0.04] bg-gradient-to-b from-transparent via-[#00f0ff] to-transparent"
        style={{ animation: 'voiceScanline 9s linear infinite' }}
        aria-hidden="true"
      />

      {/* Ambient Neon Radial Glows */}
      <div className="pointer-events-none absolute -top-24 left-1/3 h-80 w-80 rounded-full bg-cyan-500/[0.04] blur-[140px]" aria-hidden="true" />
      <div className="pointer-events-none absolute -bottom-24 right-1/3 h-80 w-80 rounded-full bg-violet-500/[0.05] blur-[140px]" aria-hidden="true" />

      {/* Animated Background Pulse Rings */}
      {isAgentSpeaking && (
        <>
          <div
            className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[420px] h-[420px] rounded-full border border-[#00f0ff]/15 bg-[#00f0ff]/[0.02] animate-ping pointer-events-none"
            style={{ animationDuration: '2.2s' }}
          />
          <div
            className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-80 h-80 rounded-full border border-violet-400/18 bg-violet-500/[0.025] animate-ping pointer-events-none"
            style={{ animationDuration: '1.6s' }}
          />
        </>
      )}

      {/* TOP HUD HEADER BAR */}
      <div className="relative z-10 flex items-center justify-between px-5 py-3.5 border-b border-slate-800/85 bg-[#03060b]">
        <div className="flex items-center gap-3">
          <div className="relative p-2 rounded-lg bg-[#031018] border border-[#00f0ff]/35">
            <Cpu size={16} className="text-[#00f0ff] animate-pulse" />
            <span className="absolute -top-0.5 -left-0.5 w-1.5 h-1.5 border-t border-l border-[#00f0ff]/80" />
            <span className="absolute -bottom-0.5 -right-0.5 w-1.5 h-1.5 border-b border-r border-[#00ff88]/80" />
          </div>
          <div>
            <div className="text-xs sm:text-sm font-bold text-[#e2e8f0] tracking-[0.22em] uppercase">
              VOICE_NEURAL_LINK
            </div>
            <div className="text-[8px] text-[#64748b] uppercase tracking-[0.22em] mt-0.5">
              VOICE: <span className="text-violet-300">{agentVoice}</span> // PROTOCOL: REALTIME
            </div>
          </div>
        </div>

        <button
          onClick={handleClose}
          className="p-2 rounded-full bg-[#04080f] border border-slate-800/90 text-[#64748b] hover:text-red-400 hover:border-red-500/50 transition-all"
          title="Back to Chat"
          aria-label="Close voice call modal"
        >
          <X size={20} />
        </button>
      </div>

      {/* MAIN CONTENT */}
      <div className="relative z-10 flex-1 flex flex-col items-center justify-center px-6 py-4 overflow-y-auto">
        {/* Call Status Pill */}
        <div className="mb-5">
          {callState === 'idle' && (
            <p className="text-[#00f0ff]/80 text-[10px] font-bold tracking-[0.24em] uppercase px-3 py-1 rounded-full bg-[#031018] border border-[#00f0ff]/25">
              ● TAP TO INITIATE LINK
            </p>
          )}
          {callState === 'connecting' && (
            <p className="text-[#ffaa00] text-[10px] font-bold tracking-[0.24em] uppercase px-3 py-1 rounded-full bg-[#120c02] border border-[#ffaa00]/35 animate-pulse">
              ● CONNECTING...
            </p>
          )}
          {callState === 'active' && (
            <p className="text-[#00ff88] text-[10px] font-bold tracking-[0.24em] uppercase px-3 py-1 rounded-full bg-[#03120c] border border-[#00ff88]/35">
              ● LINK ESTABLISHED
            </p>
          )}
          {callState === 'error' && (
            <p className="text-red-400 text-[10px] font-bold tracking-[0.24em] uppercase px-3 py-1 rounded-full bg-[#140507] border border-red-500/40">
              ● CONNECTION FAILED
            </p>
          )}
        </div>

        {/* Agent Avatar with Rotating HUD Rings */}
        <div className="relative mb-5 flex items-center justify-center">
          {/* Outer Rotating Dashed Ring */}
          <div
            className={`w-44 h-44 rounded-full border border-dashed transition-all duration-500 flex items-center justify-center ${
              isAgentSpeaking
                ? 'border-[#00f0ff]/55'
                : isUserSpeaking
                ? 'border-[#00ff88]/55'
                : 'border-slate-700/80'
            }`}
            style={{ animation: 'voiceSpinSlow 16s linear infinite' }}
          />
          {/* Inner Counter-Rotating Ring */}
          <div
            className={`absolute w-36 h-36 rounded-full border border-dotted ${
              isAgentSpeaking ? 'border-violet-400/55' : 'border-slate-800'
            }`}
            style={{ animation: 'voiceSpinReverse 12s linear infinite' }}
          />

          {/* Avatar Core */}
          <div
            className={`absolute w-32 h-32 rounded-full bg-gradient-to-br from-cyan-500/75 via-violet-600/75 to-fuchsia-600/75 p-[1.5px] shadow-[0_0_24px_rgba(0,0,0,0.9)] transition-transform duration-300 ${
              isAgentSpeaking ? 'scale-105' : ''
            }`}
          >
            <div className="w-full h-full rounded-full bg-[#03060b] flex items-center justify-center overflow-hidden">
              {agentAvatar ? (
                <img src={agentAvatar} alt={agentName} className="w-full h-full rounded-full object-cover" />
              ) : (
                <img src="/logo.svg" alt="My Mickey AI" className="w-16 h-16 object-contain" />
              )}
            </div>
          </div>
        </div>

        {/* Agent Name & Duration */}
        <h2 className="text-2xl font-bold text-[#e2e8f0] tracking-[0.14em] uppercase mb-1">
          {agentName}
        </h2>
        {callState === 'active' ? (
          <p className="text-lg text-[#00ff88] font-mono tracking-widest mb-5">
            {formatDuration(callDuration)}
          </p>
        ) : (
          <div className="h-6 mb-2" />
        )}

        {/* Audio Visualization */}
        {callState === 'active' && (
          <div className="mb-6">
            <AudioWave
              active={isAgentSpeaking || isUserSpeaking}
              color={isUserSpeaking ? '#00ff88' : '#00f0ff'}
            />
            <p className="text-center text-[#64748b] text-[10px] uppercase tracking-[0.2em] mt-2">
              {isUserSpeaking
                ? 'You are speaking...'
                : isAgentSpeaking
                ? `${agentName} is speaking...`
                : 'Listening...'}
            </p>
          </div>
        )}

        {/* Live Transcript Toggle */}
        {callState === 'active' && (
          <button
            onClick={() => setShowTranscript(!showTranscript)}
            className={`mb-4 flex items-center gap-2 px-4 py-2 rounded-full text-[10px] font-bold uppercase tracking-[0.18em] border transition-all ${
              showTranscript
                ? 'bg-[#0c0614] border-violet-400/50 text-violet-300'
                : 'bg-[#04080f] border-slate-800/90 text-[#64748b] hover:text-[#e2e8f0] hover:border-[#00f0ff]/45'
            }`}
          >
            <MessageSquare size={14} />
            {showTranscript ? 'Hide Transcript' : 'Show Transcript'}
          </button>
        )}

        {/* Transcript HUD Panel */}
        {showTranscript && callState === 'active' && (
          <div className="relative w-full max-w-md mb-6 rounded-xl bg-[#04080f] border border-slate-800/90 overflow-hidden">
            <span className="absolute top-0 left-0 w-2 h-2 border-t border-l border-[#00f0ff]/65 pointer-events-none" />
            <span className="absolute bottom-0 right-0 w-2 h-2 border-b border-r border-[#00ff88]/65 pointer-events-none" />
            <div
              ref={transcriptRef}
              className="w-full h-44 overflow-y-auto p-4 space-y-2.5"
            >
              {transcript.length === 0 && !currentUserText && !currentAgentText ? (
                <p className="text-[#475569] text-center text-xs tracking-wider py-6">
                  Conversation will appear here...
                </p>
              ) : (
                <>
                  {transcript.map((t, i) => (
                    <div key={i} className={`flex ${t.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                      <div
                        className={`max-w-[82%] px-3 py-2 rounded-xl text-xs border ${
                          t.role === 'user'
                            ? 'bg-[#03120c] border-[#00ff88]/30 text-[#e2e8f0] rounded-br-sm'
                            : 'bg-[#0c0614] border-violet-400/30 text-[#e2e8f0] rounded-bl-sm'
                        }`}
                      >
                        {t.text}
                      </div>
                    </div>
                  ))}
                  {currentUserText && (
                    <div className="flex justify-end">
                      <div className="max-w-[82%] px-3 py-2 rounded-xl rounded-br-sm bg-[#03120c] border border-[#00ff88]/20 text-[#00ff88]/80 text-xs italic">
                        {currentUserText}...
                      </div>
                    </div>
                  )}
                  {currentAgentText && (
                    <div className="flex justify-start">
                      <div className="max-w-[82%] px-3 py-2 rounded-xl rounded-bl-sm bg-[#0c0614] border border-violet-400/20 text-violet-300/80 text-xs italic">
                        {currentAgentText}...
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        )}

        {/* Error Message */}
        {callState === 'error' && errorMessage && (
          <p className="text-red-400 text-xs mb-6 px-4 py-2 rounded-lg bg-[#140507] border border-red-500/35 tracking-wide">
            {errorMessage}
          </p>
        )}

        {/* Call Controls */}
        <div className="flex items-center justify-center gap-7">
          {/* Mute Button */}
          {callState === 'active' && (
            <button
              onClick={() => setIsMuted(!isMuted)}
              className={`p-4 rounded-full border transition-all ${
                isMuted
                  ? 'bg-[#140507] border-red-500/60 text-red-400'
                  : 'bg-[#04080f] border-slate-800/90 text-[#e2e8f0] hover:border-[#00f0ff]/55 hover:text-[#00f0ff]'
              }`}
              title={isMuted ? 'Unmute' : 'Mute'}
            >
              {isMuted ? <MicOff size={24} /> : <Mic size={24} />}
            </button>
          )}

          {/* Main Call Button */}
          {callState === 'idle' || callState === 'error' ? (
            <button
              onClick={startCall}
              className="p-7 rounded-full bg-[#03120c] hover:bg-[#051d13] border border-[#00ff88]/70 text-[#00ff88] shadow-[0_0_24px_rgba(0,255,136,0.2)] transition-all hover:scale-105 active:scale-95"
              title="Start Voice Call"
            >
              <Phone size={36} />
            </button>
          ) : callState === 'connecting' ? (
            <button
              disabled
              className="p-7 rounded-full bg-[#120c02] border border-[#ffaa00]/70 text-[#ffaa00]"
            >
              <Loader2 size={36} className="animate-spin" />
            </button>
          ) : (
            <button
              onClick={handleClose}
              className="p-7 rounded-full bg-[#140507] hover:bg-[#1f070a] border border-red-500/70 text-red-400 shadow-[0_0_24px_rgba(239,68,68,0.2)] transition-all hover:scale-105 active:scale-95"
              title="End Call"
            >
              <PhoneOff size={36} />
            </button>
          )}

          {/* Speaker Button */}
          {callState === 'active' && (
            <button
              onClick={() => setIsSpeakerOn(!isSpeakerOn)}
              className={`p-4 rounded-full border transition-all ${
                !isSpeakerOn
                  ? 'bg-[#140507] border-red-500/60 text-red-400'
                  : 'bg-[#04080f] border-slate-800/90 text-[#e2e8f0] hover:border-[#00f0ff]/55 hover:text-[#00f0ff]'
              }`}
              title={isSpeakerOn ? 'Mute Speaker' : 'Unmute Speaker'}
            >
              {isSpeakerOn ? <Volume2 size={24} /> : <VolumeX size={24} />}
            </button>
          )}
        </div>

        {/* Instructions */}
        <p className="text-[#64748b] text-[10px] uppercase tracking-[0.18em] mt-7 text-center max-w-xs">
          {callState === 'idle' && 'Tap the green button to start your voice conversation'}
          {callState === 'active' && 'Speak naturally — AI will respond when you pause'}
        </p>

        {/* Back to Chat Button — visible on idle, error, and active states */}
        <button
          onClick={handleClose}
          className="mt-5 flex items-center gap-2 px-6 py-2.5 rounded-full bg-[#04080f] border border-slate-800/90 text-[#e2e8f0]/80 hover:text-[#e2e8f0] hover:border-[#00f0ff]/50 text-xs font-bold uppercase tracking-[0.18em] transition-all"
        >
          <MessageSquare size={15} />
          Back to Chat
        </button>
      </div>

      {/* BOTTOM STATUS FOOTER BAR */}
      <div className="relative z-10 px-5 py-2.5 bg-[#020408] border-t border-slate-800/85 flex items-center justify-between text-[9px] text-[#64748b] uppercase tracking-[0.2em]">
        <div className="flex items-center gap-2">
          <Activity size={12} className="text-[#00ff88] animate-pulse" />
          <span>MY_MICKEY_AI: VOICE_HUD // ENCRYPTED</span>
        </div>
        <div className="flex items-center gap-2">
          <span className={callState === 'active' ? 'text-[#00ff88]' : 'text-[#64748b]'}>
            {callState.toUpperCase()}
          </span>
          <Zap size={12} className="text-[#00f0ff]/80" />
        </div>
      </div>
    </div>
  );
};

export default VoiceCallModal;