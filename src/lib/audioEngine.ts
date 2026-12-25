// Audio helpers for real-time Gemini Live 16kHz/24kHz PCM, Gemini TTS WAV playback,
// live amplitude analysis, and smart-keychain locator beacon sound simulation.

export function float32ToInt16Base64(input: Float32Array): string {
  const pcm16 = new Int16Array(input.length);
  for (let i = 0; i < input.length; i++) {
    const clamped = Math.max(-1, Math.min(1, input[i]));
    pcm16[i] = clamped < 0 ? clamped * 0x8000 : clamped * 0x7fff;
  }
  const bytes = new Uint8Array(pcm16.buffer);
  let binary = "";
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

export function base64ToInt16Float32(base64: string): Float32Array {
  const binary = atob(base64);
  const len = binary.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  const int16 = new Int16Array(bytes.buffer, bytes.byteOffset, Math.floor(bytes.byteLength / 2));
  const float32 = new Float32Array(int16.length);
  for (let i = 0; i < int16.length; i++) {
    float32[i] = int16[i] / 32768;
  }
  return float32;
}

export function downsampleFloat32(
  buffer: Float32Array,
  inputSampleRate: number,
  targetSampleRate: number
): Float32Array {
  if (inputSampleRate === targetSampleRate) {
    return buffer;
  }
  const ratio = inputSampleRate / targetSampleRate;
  const outLength = Math.floor(buffer.length / ratio);
  const result = new Float32Array(outLength);
  for (let i = 0; i < outLength; i++) {
    const start = Math.floor(i * ratio);
    const end = Math.min(buffer.length, Math.floor((i + 1) * ratio));
    let sum = 0;
    let count = 0;
    for (let j = start; j < end; j++) {
      sum += buffer[j];
      count++;
    }
    result[i] = count > 0 ? sum / count : 0;
  }
  return result;
}

export class VoiceAudioEngine {
  private playbackCtx: AudioContext | null = null;
  private analyser: AnalyserNode | null = null;
  private gainNode: GainNode | null = null;
  private activeSources = new Set<AudioBufferSourceNode>();
  private nextStartTime = 0;
  private muted = false;
  private chimeInterval: number | null = null;
  private dataArray: Uint8Array<ArrayBuffer> | null = null;
  private onEndedCallback: (() => void) | null = null;

  private ensurePlaybackContext(): AudioContext {
    if (!this.playbackCtx || this.playbackCtx.state === "closed") {
      this.playbackCtx = new AudioContext({ sampleRate: 24000 });
      this.gainNode = this.playbackCtx.createGain();
      this.gainNode.gain.value = this.muted ? 0 : 1;

      this.analyser = this.playbackCtx.createAnalyser();
      this.analyser.fftSize = 256;
      this.analyser.smoothingTimeConstant = 0.55;
      this.dataArray = new Uint8Array(new ArrayBuffer(this.analyser.frequencyBinCount));

      // Route analyser BEFORE mute gain so mouth/lip-sync tracks speech even when muted
      this.analyser.connect(this.gainNode);
      this.gainNode.connect(this.playbackCtx.destination);
      this.nextStartTime = this.playbackCtx.currentTime;
    }
    if (this.playbackCtx.state === "suspended") {
      this.playbackCtx.resume().catch(() => {});
    }
    return this.playbackCtx;
  }

  public setMuted(muted: boolean) {
    this.muted = muted;
    if (this.gainNode && this.playbackCtx) {
      this.gainNode.gain.setTargetAtTime(muted ? 0 : 1, this.playbackCtx.currentTime, 0.02);
    }
  }

  public getAmplitude(): { level: number; mouthOpen: number; bars: number[] } {
    if (!this.analyser || !this.dataArray || this.activeSources.size === 0) {
      return { level: 0, mouthOpen: 0, bars: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0] };
    }
    this.analyser.getByteFrequencyData(this.dataArray);
    // Speech formant bins (~250Hz - 3200Hz at 24kHz / 256 FFT ≈ bin width 93.75Hz -> bins 3..34)
    let speechSum = 0;
    let peak = 0;
    const startBin = 2;
    const endBin = Math.min(34, this.dataArray.length);
    for (let i = startBin; i < endBin; i++) {
      const v = this.dataArray[i];
      speechSum += v;
      if (v > peak) peak = v;
    }
    const avgSpeech = speechSum / Math.max(1, endBin - startBin);
    const level = Math.min(1, avgSpeech / 130);
    // Emphasize vowel dynamics so lips open and close clearly on each syllable
    const combined = (avgSpeech * 0.65 + peak * 0.35) / 145;
    const mouthOpen = combined < 0.09 ? 0 : Math.min(1, Math.pow(combined, 0.92));

    const bars: number[] = [];
    for (let i = 0; i < 12; i++) {
      const idx = startBin + Math.floor((i / 12) * Math.min(28, this.dataArray.length - startBin - 1));
      const v = this.dataArray[idx] / 255;
      bars.push(Math.max(0.08, v));
    }
    return { level, mouthOpen, bars };
  }

  public hasActiveAudio(): boolean {
    return this.activeSources.size > 0;
  }

  public setOnAllEnded(cb: (() => void) | null) {
    this.onEndedCallback = cb;
  }

  public playPcmChunk24k(base64: string) {
    const ctx = this.ensurePlaybackContext();
    if (!this.analyser) return;

    const floatData = base64ToInt16Float32(base64);
    if (floatData.length === 0) return;

    const buffer = ctx.createBuffer(1, floatData.length, 24000);
    buffer.getChannelData(0).set(floatData);

    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.connect(this.analyser);

    const startAt = Math.max(ctx.currentTime + 0.02, this.nextStartTime);
    this.nextStartTime = startAt + buffer.duration;

    this.activeSources.add(source);
    source.onended = () => {
      this.activeSources.delete(source);
      if (this.activeSources.size === 0 && this.onEndedCallback) {
        this.onEndedCallback();
      }
    };

    source.start(startAt);
  }

  public async playWavBase64(base64: string, onEnd?: () => void): Promise<void> {
    this.stopSpeechPlayback();
    const ctx = this.ensurePlaybackContext();
    if (!this.analyser) return;

    const binary = atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }

    const decoded = await ctx.decodeAudioData(bytes.buffer.slice(0));
    const source = ctx.createBufferSource();
    source.buffer = decoded;
    source.connect(this.analyser);

    this.activeSources.add(source);
    this.nextStartTime = ctx.currentTime + decoded.duration;

    source.onended = () => {
      this.activeSources.delete(source);
      if (onEnd) onEnd();
      if (this.activeSources.size === 0 && this.onEndedCallback) {
        this.onEndedCallback();
      }
    };

    source.start(0);
  }

  public stopSpeechPlayback() {
    for (const source of this.activeSources) {
      try {
        source.onended = null;
        source.stop();
      } catch {
        // Already stopped
      }
    }
    this.activeSources.clear();
    if (this.playbackCtx) {
      this.nextStartTime = this.playbackCtx.currentTime;
    }
  }

  // Realistic piezo smart-keychain locator chime simulation
  public startKeychainChime() {
    this.stopKeychainChime();
    const ctx = this.ensurePlaybackContext();

    const triggerPing = () => {
      const now = ctx.currentTime;
      const freqs = [1567.98, 2093.0]; // G6 -> C7 crisp precision beacon
      freqs.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const env = ctx.createGain();
        osc.type = "triangle";
        osc.frequency.setValueAtTime(freq, now + idx * 0.11);
        env.gain.setValueAtTime(0.0001, now + idx * 0.11);
        env.gain.exponentialRampToValueAtTime(0.12, now + idx * 0.11 + 0.015);
        env.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.11 + 0.24);
        osc.connect(env);
        env.connect(ctx.destination);
        osc.start(now + idx * 0.11);
        osc.stop(now + idx * 0.11 + 0.26);
      });
    };

    triggerPing();
    this.chimeInterval = window.setInterval(triggerPing, 900);
  }

  // Subtle confirmation tone for the QR scan simulator
  public playScanChime() {
    const ctx = this.ensurePlaybackContext();
    const now = ctx.currentTime;
    const notes = [880, 1318.51]; // A5 -> E6 clean medical-scan confirmation
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const env = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, now + idx * 0.085);
      env.gain.setValueAtTime(0.0001, now + idx * 0.085);
      env.gain.exponentialRampToValueAtTime(0.09, now + idx * 0.085 + 0.015);
      env.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.085 + 0.22);
      osc.connect(env);
      env.connect(ctx.destination);
      osc.start(now + idx * 0.085);
      osc.stop(now + idx * 0.085 + 0.24);
    });
  }

  public stopKeychainChime() {
    if (this.chimeInterval !== null) {
      clearInterval(this.chimeInterval);
      this.chimeInterval = null;
    }
  }

  public dispose() {
    this.stopSpeechPlayback();
    this.stopKeychainChime();
    if (this.playbackCtx) {
      this.playbackCtx.close().catch(() => {});
      this.playbackCtx = null;
    }
  }
}
