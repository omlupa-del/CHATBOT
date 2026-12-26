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
  private browserSpeaking = false;
  private browserWordPulse = 0;
  private playbackReqId = 0;
  private browserSpeakTimer: number | null = null;

  private ensurePlaybackContext(): AudioContext {
    if (!this.playbackCtx || this.playbackCtx.state === "closed") {
      // Use device native sample rate to avoid resampling crackle/noise across phones and PCs
      this.playbackCtx = new AudioContext();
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
    if (this.browserSpeaking) {
      const t = performance.now() * 0.001;
      // Decay word boundary pulse for natural syllable opening/closing during browser TTS
      this.browserWordPulse *= 0.86;
      const syllable = 0.5 + 0.5 * Math.sin(t * 11.5);
      const envelope = Math.min(1, Math.max(0.18, syllable * 0.65 + this.browserWordPulse * 0.55));
      const level = Math.min(1, envelope * 0.85);
      const mouthOpen = Math.min(1, envelope * 0.92);
      const bars = Array.from({ length: 12 }, (_, i) => {
        const center = 1 - Math.abs(i - 5.5) / 6;
        const wave = 0.5 + 0.5 * Math.sin(t * 13 + i * 0.85);
        return Math.max(0.08, center * envelope * (0.45 + wave * 0.55));
      });
      return { level, mouthOpen, bars };
    }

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
    return this.activeSources.size > 0 || this.browserSpeaking;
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

    const startAt = Math.max(ctx.currentTime + 0.06, this.nextStartTime);
    this.nextStartTime = startAt + buffer.duration;

    this.activeSources.add(source);
    source.onended = () => {
      this.activeSources.delete(source);
      if (this.activeSources.size === 0 && !this.browserSpeaking && this.onEndedCallback) {
        this.onEndedCallback();
      }
    };

    source.start(startAt);
  }

  public async playWavBase64(base64: string, onEnd?: () => void): Promise<void> {
    this.stopSpeechPlayback();
    const myReqId = this.playbackReqId;
    const ctx = this.ensurePlaybackContext();
    if (!this.analyser) return;

    const binary = atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }

    const decoded = await ctx.decodeAudioData(bytes.buffer.slice(0));
    if (ctx.state === "suspended") {
      await ctx.resume().catch(() => {});
    }
    // Abort if another request superseded or stopped playback while decoding
    if (myReqId !== this.playbackReqId) return;

    const source = ctx.createBufferSource();
    source.buffer = decoded;
    source.connect(this.analyser);

    this.activeSources.add(source);
    const startAt = ctx.currentTime + 0.05;
    this.nextStartTime = startAt + decoded.duration;

    source.onended = () => {
      this.activeSources.delete(source);
      if (myReqId !== this.playbackReqId) return;
      if (onEnd) onEnd();
      if (this.activeSources.size === 0 && !this.browserSpeaking && this.onEndedCallback) {
        this.onEndedCallback();
      }
    };

    source.start(startAt);
  }

  public speakWithBrowserFallback(
    text: string,
    persona: "vega" | "atlas",
    onEnd?: () => void
  ): boolean {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      if (onEnd) onEnd();
      return false;
    }

    this.stopSpeechPlayback();
    const myReqId = this.playbackReqId;

    const detectLanguage = (input: string): { prefix: string; locale: string } => {
      const lowerText = ` ${input.toLowerCase()} `;
      const isClearlySpanish =
        /\b(gracias|hola|pantalla|llavero|asistencia|emergencia|ficha|batería|bateria|código|codigo|buenos días|buenas tardes|buenas noches|vos|tenés|podés|tocá|estás|nuestro|nuestra|que|para|pero|solo|también|el|la|los|las|un|una|con|por|sin|soy|del|muy|más|bloqueo|bloqueado|clave|familia|salud|viaje|médica|medica)\b/.test(
          lowerText
        ) || /[ñ¿¡]/.test(lowerText);

      if (isClearlySpanish) return { prefix: "es", locale: "es-AR" };
      if (
        /\b(you're|welcome|thank you|thanks|hello|your|with|button|screen|medical|emergency|phone|battery|keychain|please)\b/.test(
          lowerText
        )
      ) {
        return { prefix: "en", locale: "en-US" };
      }
      if (
        /\b(você|voce|obrigado|obrigada|olá|não|nao|botão|botao|chaveiro|assistência|emergência|bom dia|boa tarde|boa noite|posso ajudar|tudo bem|seu|sua)\b/.test(
          lowerText
        )
      ) {
        return { prefix: "pt", locale: "pt-BR" };
      }
      if (
        /\b(grazie|ciao|buongiorno|buonasera|schermo|chiave|batteria|emergenza|prego|posso aiutarti)\b/.test(
          lowerText
        )
      ) {
        return { prefix: "it", locale: "it-IT" };
      }
      if (
        /\b(merci|bonjour|bonsoir|avec|vous|votre|écran|ecran|urgence|médicale|batterie|puis-je)\b/.test(
          lowerText
        )
      ) {
        return { prefix: "fr", locale: "fr-FR" };
      }
      if (
        /\b(danke|hallo|guten tag|guten morgen|notfall|bildschirm|akku|schlüssel|helfen)\b/.test(
          lowerText
        )
      ) {
        return { prefix: "de", locale: "de-DE" };
      }
      return { prefix: "es", locale: "es-AR" };
    };

    const pickWarmestVoice = (
      voices: SpeechSynthesisVoice[],
      targetPrefix: string
    ): SpeechSynthesisVoice | null => {
      const normLang = (v: SpeechSynthesisVoice) =>
        v.lang.replace("_", "-").toLowerCase();
      const candidates = voices.filter((v) =>
        normLang(v).startsWith(targetPrefix)
      );
      if (candidates.length === 0) return null;

      const femaleHint =
        /female|dalia|elena|paloma|salome|isabela|paulina|monica|helena|sabina|lucia|sofia|laura|camila|mia|samantha|victoria|karen|zira|aria|jenny|amelie|alice|anna|vitoria|francisca|elsa|marisol/i;
      const maleHint =
        /male|alonso|tomas|jorge|diego|gonzalo|emilio|pablo|carlos|juan|raul|alvaro|daniel|david|mark|alex|thomas|lucas|ricardo|felipe|antonio/i;
      const harshHint = /espeak|compact|eloquence|festival|fred|albert|zarvox|trinoids/i;
      const naturalHint = /natural|neural|online|google|wavenet|enhanced|premium|studio/i;

      let best: SpeechSynthesisVoice = candidates[0];
      let bestScore = -999;

      for (const v of candidates) {
        const lang = normLang(v);
        const name = v.name || "";
        let score = 0;

        if (naturalHint.test(name)) score += 60;
        if (harshHint.test(name)) score -= 80;
        if (persona === "vega" && femaleHint.test(name)) score += 28;
        if (persona === "atlas" && maleHint.test(name)) score += 28;
        if (persona === "vega" && maleHint.test(name)) score -= 18;
        if (persona === "atlas" && femaleHint.test(name)) score -= 18;

        if (targetPrefix === "es") {
          if (lang === "es-ar" || lang === "es-uy") score += 24;
          else if (lang === "es-us" || lang === "es-419" || lang === "es-mx") score += 18;
          else if (lang === "es-es") score += 10;
        }
        // Prefer cloud/high-quality voices over low-fi legacy local synths when available
        if (!v.localService && /google|microsoft/i.test(name)) score += 20;

        if (score > bestScore) {
          bestScore = score;
          best = v;
        }
      }

      return best;
    };

    // Split text gently at sentence boundaries for natural human breathing pauses
    const splitSentences = (input: string): string[] => {
      const cleaned = input.replace(/\s+/g, " ").trim();
      if (!cleaned) return [];
      const parts = cleaned.match(/[^.!?]+[.!?]+|[^.!?]+$/g) || [cleaned];
      return parts.map((p) => p.trim()).filter((p) => p.length > 0);
    };

    const runWithVoices = () => {
      if (myReqId !== this.playbackReqId) return;

      const { prefix, locale } = detectLanguage(text);
      const voices = window.speechSynthesis.getVoices();
      const chosenVoice = pickWarmestVoice(voices, prefix);
      const sentences = splitSentences(text);

      if (sentences.length === 0) {
        if (onEnd) onEnd();
        return;
      }

      let idx = 0;
      let finished = false;

      const finishAll = () => {
        if (finished || myReqId !== this.playbackReqId) return;
        finished = true;
        this.browserSpeaking = false;
        this.browserWordPulse = 0;
        if (onEnd) onEnd();
        if (this.activeSources.size === 0 && this.onEndedCallback) {
          this.onEndedCallback();
        }
      };

      const speakNextSentence = () => {
        if (myReqId !== this.playbackReqId) return;
        if (idx >= sentences.length) {
          finishAll();
          return;
        }

        const sentence = sentences[idx++];
        const utterance = new SpeechSynthesisUtterance(sentence);
        if (chosenVoice) {
          utterance.voice = chosenVoice;
        }
        utterance.lang = chosenVoice?.lang || locale;
        // Warm, unhurried human cadence tuned softly per presenter (no robotic distortion)
        utterance.rate = persona === "vega" ? 0.94 : 0.93;
        utterance.pitch = persona === "vega" ? 1.03 : 0.96;
        utterance.volume = this.muted ? 0 : 1;

        utterance.onstart = () => {
          if (myReqId !== this.playbackReqId) return;
          this.browserSpeaking = true;
          this.browserWordPulse = 0.85;
        };
        utterance.onboundary = () => {
          if (myReqId !== this.playbackReqId) return;
          this.browserWordPulse = 1;
        };
        utterance.onend = () => {
          if (myReqId !== this.playbackReqId) return;
          if (idx >= sentences.length) {
            finishAll();
            return;
          }
          // Gentle natural breathing pause between sentences
          this.browserWordPulse = 0.12;
          this.browserSpeakTimer = window.setTimeout(() => {
            this.browserSpeakTimer = null;
            speakNextSentence();
          }, 150);
        };
        utterance.onerror = () => {
          if (myReqId !== this.playbackReqId) return;
          finishAll();
        };

        window.speechSynthesis.speak(utterance);
      };

      speakNextSentence();
    };

    // Short delay after cancel() prevents Chrome/Android from repeating or clipping the first words
    // Also wait briefly if Chrome hasn't populated voices yet on the very first tap
    this.browserSpeakTimer = window.setTimeout(() => {
      this.browserSpeakTimer = null;
      if (myReqId !== this.playbackReqId) return;
      if (window.speechSynthesis.getVoices().length > 0) {
        runWithVoices();
        return;
      }
      let started = false;
      const onVoices = () => {
        if (started) return;
        started = true;
        window.speechSynthesis.removeEventListener("voiceschanged", onVoices);
        runWithVoices();
      };
      window.speechSynthesis.addEventListener("voiceschanged", onVoices);
      this.browserSpeakTimer = window.setTimeout(() => {
        if (started) return;
        started = true;
        window.speechSynthesis.removeEventListener("voiceschanged", onVoices);
        runWithVoices();
      }, 280);
    }, 85);
    return true;
  }

  public stopSpeechPlayback() {
    this.playbackReqId += 1;
    if (this.browserSpeakTimer !== null) {
      window.clearTimeout(this.browserSpeakTimer);
      this.browserSpeakTimer = null;
    }
    for (const source of this.activeSources) {
      try {
        source.onended = null;
        source.stop();
      } catch {
        // Already stopped
      }
    }
    this.activeSources.clear();
    this.browserSpeaking = false;
    this.browserWordPulse = 0;
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore cancel error
      }
    }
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
