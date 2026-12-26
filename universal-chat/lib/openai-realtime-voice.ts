/**
 * Re-export wrapper keeping legacy imports pointed at the WebRTC realtimeVoiceService.
 */
export {
  realtimeVoiceService,
  realtimeVoice,
  type RealtimeCallStatus,
  type AudioLevelSource,
  type RealtimeVoiceName,
  type RealtimeVoiceConfig,
  type RealtimeCallbacks,
} from '../services/realtimeVoiceService';

export { realtimeVoiceService as default } from '../services/realtimeVoiceService';
