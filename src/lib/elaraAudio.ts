export type LiveConnectionState = 'idle' | 'connecting' | 'connected' | 'error';

export interface ElaraLiveCallbacks {
  onStateChange: (state: LiveConnectionState, errorMessage?: string) => void;
  onInputTranscript: (text: string) => void;
  onOutputTranscript: (text: string) => void;
  onTurnComplete: () => void;
  onInterrupted: () => void;
  onSpeakingChange: (speaking: boolean) => void;
  onMicLevel: (level: number) => void;
  onAiLevel: (level: number) => void;
  onCoinsUpdate?: (info: {
    mode?: 'lifetime' | 'package' | 'trial' | 'expired';
    ai_coins: number;
    ai_voice_seconds: number;
    ai_unlimited_until: string;
    ai_package_expires_at?: string;
    ai_package_label?: string;
    ai_lifetime?: boolean;
    is_unlimited: boolean;
    has_voice_access: boolean;
    remaining_seconds?: number;
  }) => void;
  onOutOfCoins?: (message: string) => void;
}

function base64ToUint8Array(base64: string): Uint8Array {
  const binary = atob(base64);
  const len = binary.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const slice = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode(...slice);
  }
  return btoa(binary);
}

function downsampleTo16kInt16(input: Float32Array, sourceRate: number): ArrayBuffer {
  const targetRate = 16000;
  if (sourceRate === targetRate) {
    const out = new Int16Array(input.length);
    for (let i = 0; i < input.length; i++) {
      const s = Math.max(-1, Math.min(1, input[i]));
      out[i] = s < 0 ? s * 0x8000 : s * 0x7fff;
    }
    return out.buffer;
  }

  const ratio = sourceRate / targetRate;
  const newLength = Math.max(1, Math.round(input.length / ratio));
  const out = new Int16Array(newLength);
  let offsetResult = 0;
  let offsetBuffer = 0;
  while (offsetResult < out.length) {
    const nextOffsetBuffer = Math.round((offsetResult + 1) * ratio);
    let accum = 0;
    let count = 0;
    for (let i = offsetBuffer; i < nextOffsetBuffer && i < input.length; i++) {
      accum += input[i];
      count++;
    }
    const sample = count > 0 ? accum / count : 0;
    const clamped = Math.max(-1, Math.min(1, sample));
    out[offsetResult] = clamped < 0 ? clamped * 0x8000 : clamped * 0x7fff;
    offsetResult++;
    offsetBuffer = nextOffsetBuffer;
  }
  return out.buffer;
}

export class ElaraLiveClient {
  private ws: WebSocket | null = null;
  private micStream: MediaStream | null = null;
  private captureCtx: AudioContext | null = null;
  private playCtx: AudioContext | null = null;
  private processorNode: ScriptProcessorNode | null = null;
  private sourceNode: MediaStreamAudioSourceNode | null = null;
  private activeSources: Set<AudioBufferSourceNode> = new Set();
  private nextStartTime = 0;
  private muted = false;
  private callbacks: ElaraLiveCallbacks;
  private disposed = false;

  constructor(callbacks: ElaraLiveCallbacks) {
    this.callbacks = callbacks;
  }

  setMuted(muted: boolean) {
    this.muted = muted;
    if (muted) {
      this.callbacks.onMicLevel(0);
    }
  }

  async start(options: { mode?: 'onboarding' | 'lesson'; topic?: string; voice?: string; listeningStyle?: 'interactive' | 'listener' } = {}) {
    this.stop();
    this.disposed = false;
    this.callbacks.onStateChange('connecting');

    if (!navigator.mediaDevices?.getUserMedia) {
      this.callbacks.onStateChange(
        'error',
        'Microphone access is unavailable in this browser context. You can use Text Chat below.'
      );
      return;
    }

    try {
      this.micStream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });
    } catch (err: any) {
      const msg =
        err?.name === 'NotAllowedError'
          ? 'Microphone permission was denied. Please allow microphone access to use START VOICE, or switch to Text Chat.'
          : err?.message || 'Unable to access microphone.';
      this.callbacks.onStateChange('error', msg);
      return;
    }

    if (this.disposed) {
      this.stop();
      return;
    }

    try {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      this.captureCtx = new AudioCtx();
      this.playCtx = new AudioCtx({ sampleRate: 24000 });
      if (this.captureCtx.state === 'suspended') await this.captureCtx.resume();
      if (this.playCtx.state === 'suspended') await this.playCtx.resume();
    } catch {
      this.stop();
      this.callbacks.onStateChange('error', 'Unable to initialize browser Web Audio engine.');
      return;
    }

    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const params = new URLSearchParams();
    if (options.mode) params.set('mode', options.mode);
    if (options.topic) params.set('topic', options.topic);
    if (options.voice) params.set('voice', options.voice);
    if (options.listeningStyle) params.set('listeningStyle', options.listeningStyle);

    const wsUrl = `${protocol}//${window.location.host}/api/elara/live?${params.toString()}`;
    const ws = new WebSocket(wsUrl);
    this.ws = ws;

    ws.onmessage = (event) => {
      if (this.disposed) return;
      try {
        const msg = JSON.parse(event.data);
        switch (msg.type) {
          case 'ready':
            this.callbacks.onStateChange('connected');
            this.startMicCapture();
            break;
          case 'audio':
            if (typeof msg.data === 'string' && msg.data.length > 0) {
              this.enqueueAudio24k(msg.data);
            }
            break;
          case 'inputTranscript':
            if (msg.text) this.callbacks.onInputTranscript(msg.text);
            break;
          case 'outputTranscript':
            if (msg.text) this.callbacks.onOutputTranscript(msg.text);
            break;
          case 'interrupted':
            this.clearPlaybackQueue();
            this.callbacks.onInterrupted();
            break;
          case 'turnComplete':
            this.callbacks.onTurnComplete();
            break;
          case 'coins_update':
            this.callbacks.onCoinsUpdate?.({
              mode: msg.mode,
              ai_coins: Number(msg.ai_coins ?? 0),
              ai_voice_seconds: Number(msg.ai_voice_seconds ?? 0),
              ai_unlimited_until: String(msg.ai_unlimited_until ?? ''),
              ai_package_expires_at: String(msg.ai_package_expires_at ?? ''),
              ai_package_label: String(msg.ai_package_label ?? ''),
              ai_lifetime: Boolean(msg.ai_lifetime),
              is_unlimited: Boolean(msg.is_unlimited),
              has_voice_access: Boolean(msg.has_voice_access),
              remaining_seconds: msg.remaining_seconds !== undefined ? Number(msg.remaining_seconds) : undefined,
            });
            break;
          case 'out_of_coins':
            this.callbacks.onCoinsUpdate?.({
              mode: 'expired',
              ai_coins: Number(msg.ai_coins ?? 0),
              ai_voice_seconds: Number(msg.ai_voice_seconds ?? 0),
              ai_unlimited_until: String(msg.ai_unlimited_until ?? ''),
              ai_package_expires_at: String(msg.ai_package_expires_at ?? ''),
              ai_package_label: String(msg.ai_package_label ?? ''),
              ai_lifetime: Boolean(msg.ai_lifetime),
              is_unlimited: Boolean(msg.is_unlimited),
              has_voice_access: false,
              remaining_seconds: 0,
            });
            this.callbacks.onOutOfCoins?.(
              msg.message ||
                'Muda wako wa Try Dk 30 au Coin umeisha! Chagua kifurushi cha Coin na uweke namba yako ya malipo kuendelea.'
            );
            this.stopAudioOnly();
            this.callbacks.onStateChange('idle');
            break;
          case 'error':
            this.callbacks.onStateChange('error', msg.message || 'Live voice connection error.');
            this.stopAudioOnly();
            break;
          case 'closed':
            this.stop();
            break;
        }
      } catch {
        // ignore invalid json frames
      }
    };

    ws.onerror = () => {
      if (!this.disposed) {
        this.callbacks.onStateChange(
          'error',
          'Live voice WebSocket connection failed. Please try again or use Text Chat.'
        );
        this.stopAudioOnly();
      }
    };

    ws.onclose = () => {
      if (!this.disposed) {
        this.stopAudioOnly();
      }
    };
  }

  sendText(text: string) {
    if (this.ws && this.ws.readyState === WebSocket.OPEN && text.trim()) {
      this.ws.send(JSON.stringify({ type: 'text', text: text.trim() }));
    }
  }

  setListeningStyle(style: 'interactive' | 'listener') {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify({ type: 'set_listening_style', style }));
    }
  }

  private startMicCapture() {
    if (!this.captureCtx || !this.micStream || this.processorNode) return;
    const source = this.captureCtx.createMediaStreamSource(this.micStream);
    const processor = this.captureCtx.createScriptProcessor(4096, 1, 1);

    processor.onaudioprocess = (ev) => {
      if (this.disposed || !this.ws || this.ws.readyState !== WebSocket.OPEN) return;
      const input = ev.inputBuffer.getChannelData(0);

      if (this.muted) {
        this.callbacks.onMicLevel(0);
        return;
      }

      // Compute RMS level for real-time listening indicator
      let sum = 0;
      for (let i = 0; i < input.length; i++) {
        sum += input[i] * input[i];
      }
      const rms = Math.min(1, Math.sqrt(sum / input.length) * 4);
      this.callbacks.onMicLevel(rms);

      const pcmBuffer = downsampleTo16kInt16(input, this.captureCtx?.sampleRate || 48000);
      const base64 = arrayBufferToBase64(pcmBuffer);
      this.ws.send(JSON.stringify({ type: 'audio', data: base64 }));
    };

    source.connect(processor);
    processor.connect(this.captureCtx.destination);
    this.sourceNode = source;
    this.processorNode = processor;
  }

  private enqueueAudio24k(base64Pcm: string) {
    if (!this.playCtx) return;
    if (this.playCtx.state === 'suspended') {
      this.playCtx.resume().catch(() => {});
    }

    const bytes = base64ToUint8Array(base64Pcm);
    const sampleCount = Math.floor(bytes.byteLength / 2);
    if (sampleCount <= 0) return;

    const int16 = new Int16Array(bytes.buffer, bytes.byteOffset, sampleCount);
    const float32 = new Float32Array(sampleCount);
    let sumSq = 0;
    for (let i = 0; i < sampleCount; i++) {
      const f = int16[i] / 32768;
      float32[i] = f;
      sumSq += f * f;
    }

    const rms = Math.min(1, Math.sqrt(sumSq / sampleCount) * 3.5);
    this.callbacks.onAiLevel(rms);
    this.callbacks.onSpeakingChange(true);

    const buffer = this.playCtx.createBuffer(1, sampleCount, 24000);
    buffer.getChannelData(0).set(float32);

    const src = this.playCtx.createBufferSource();
    src.buffer = buffer;
    src.connect(this.playCtx.destination);

    const now = this.playCtx.currentTime;
    const startAt = Math.max(now + 0.01, this.nextStartTime);
    this.nextStartTime = startAt + buffer.duration;

    this.activeSources.add(src);
    src.onended = () => {
      this.activeSources.delete(src);
      if (this.activeSources.size === 0) {
        this.callbacks.onSpeakingChange(false);
        this.callbacks.onAiLevel(0);
      }
    };
    src.start(startAt);
  }

  private clearPlaybackQueue() {
    for (const src of this.activeSources) {
      try {
        src.stop();
      } catch {
        // ignore already stopped
      }
    }
    this.activeSources.clear();
    this.nextStartTime = 0;
    this.callbacks.onSpeakingChange(false);
    this.callbacks.onAiLevel(0);
  }

  private stopAudioOnly() {
    this.clearPlaybackQueue();
    try {
      this.processorNode?.disconnect();
    } catch {
      // ignore
    }
    try {
      this.sourceNode?.disconnect();
    } catch {
      // ignore
    }
    this.processorNode = null;
    this.sourceNode = null;

    if (this.micStream) {
      this.micStream.getTracks().forEach((track) => track.stop());
      this.micStream = null;
    }
    if (this.captureCtx) {
      this.captureCtx.close().catch(() => {});
      this.captureCtx = null;
    }
    if (this.playCtx) {
      this.playCtx.close().catch(() => {});
      this.playCtx = null;
    }
    this.callbacks.onMicLevel(0);
    this.callbacks.onAiLevel(0);
    this.callbacks.onSpeakingChange(false);
  }

  stop() {
    this.disposed = true;
    this.stopAudioOnly();
    if (this.ws) {
      try {
        this.ws.close();
      } catch {
        // ignore
      }
      this.ws = null;
    }
    this.callbacks.onStateChange('idle');
  }
}

let activeTtsAudio: HTMLAudioElement | null = null;

export function stopPlayingAudioClip() {
  if (activeTtsAudio) {
    try {
      activeTtsAudio.pause();
      activeTtsAudio.currentTime = 0;
    } catch {
      // ignore
    }
    activeTtsAudio = null;
  }
}

export function playBase64AudioClip(
  base64Data: string,
  mimeType = 'audio/wav',
  onEnded?: () => void
): HTMLAudioElement | null {
  stopPlayingAudioClip();
  if (!base64Data) return null;
  const audio = new Audio(`data:${mimeType};base64,${base64Data}`);
  activeTtsAudio = audio;
  audio.onended = () => {
    if (activeTtsAudio === audio) activeTtsAudio = null;
    onEnded?.();
  };
  audio.onerror = () => {
    if (activeTtsAudio === audio) activeTtsAudio = null;
    onEnded?.();
  };
  audio.play().catch(() => {
    onEnded?.();
  });
  return audio;
}
