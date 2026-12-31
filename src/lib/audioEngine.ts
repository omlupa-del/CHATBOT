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
  private browserKeepAliveTimer: number | null = null;
  private browserSentenceSafetyTimer: number | null = null;
  private wavSafetyTimer: number | null = null;
  private pinnedBrowserVoiceUri: Partial<Record<"vega" | "atlas", string>> = {};
  private audioBufferCache = new Map<string, AudioBuffer>();
  private lastPlaybackEndedAt = 0;
  private activeHtmlAudio: HTMLAudioElement | null = null;
  private htmlAudioPlaying = false;

  private ensurePlaybackContext(): AudioContext {
    if (!this.playbackCtx || this.playbackCtx.state === "closed") {
      // Use device native sample rate to avoid resampling crackle/noise across phones and PCs
      this.playbackCtx = new AudioContext();
      this.gainNode = this.playbackCtx.createGain();
      this.gainNode.gain.value = this.muted ? 0 : 1;

      // Gentle broadcast leveling so every reply keeps the same crisp loudness & energy as the greeting
      const compressor = this.playbackCtx.createDynamicsCompressor();
      compressor.threshold.value = -20;
      compressor.knee.value = 18;
      compressor.ratio.value = 3.2;
      compressor.attack.value = 0.006;
      compressor.release.value = 0.16;

      const makeupGain = this.playbackCtx.createGain();
      makeupGain.gain.value = 1.25;

      this.analyser = this.playbackCtx.createAnalyser();
      this.analyser.fftSize = 512;
      this.analyser.smoothingTimeConstant = 0.5;
      this.dataArray = new Uint8Array(new ArrayBuffer(this.analyser.frequencyBinCount));

      // Route analyser -> compressor -> makeup -> mute gain so lip-sync and voice energy stay vibrant
      this.analyser.connect(compressor);
      compressor.connect(makeupGain);
      makeupGain.connect(this.gainNode);
      this.gainNode.connect(this.playbackCtx.destination);
      this.nextStartTime = this.playbackCtx.currentTime;
    }
    if (this.playbackCtx.state === "suspended") {
      this.playbackCtx.resume().catch(() => {});
    }
    return this.playbackCtx;
  }

  // Call synchronously inside user click/tap handlers so iOS Safari and Android Chrome unlock AudioContext
  public unlock() {
    try {
      const ctx = this.ensurePlaybackContext();
      if (ctx.state === "suspended") {
        ctx.resume().catch(() => {});
      }
      // Play a brief 120ms silent buffer so phone speakers and Bluetooth earbuds wake up
      // BEFORE Vega's first spoken syllable ("¡Buenos días!").
      const frameCount = Math.max(1, Math.floor(ctx.sampleRate * 0.12));
      const silentBuffer = ctx.createBuffer(1, frameCount, ctx.sampleRate);
      const source = ctx.createBufferSource();
      source.buffer = silentBuffer;
      source.connect(ctx.destination);
      source.start(0);
    } catch {
      // Ignore unlock failures on restricted browsers
    }
  }

  public setMuted(muted: boolean) {
    this.muted = muted;
    if (this.gainNode && this.playbackCtx) {
      this.gainNode.gain.setTargetAtTime(muted ? 0 : 1, this.playbackCtx.currentTime, 0.02);
    }
    if (this.activeHtmlAudio) {
      this.activeHtmlAudio.muted = muted;
    }
  }

  public getAmplitude(): { level: number; mouthOpen: number; bars: number[] } {
    if (this.browserSpeaking || this.htmlAudioPlaying) {
      const t = performance.now() * 0.001;
      // Decay word boundary pulse for natural syllable opening/closing during fallback playback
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
    // Wide speech formant band (~100Hz - 4200Hz at 48kHz / 512 FFT -> bins 1..48)
    // so both Atlas's deep male voice and Vega's warm voice drive crisp lip-sync
    let speechSum = 0;
    let peak = 0;
    const startBin = 1;
    const endBin = Math.min(48, this.dataArray.length);
    for (let i = startBin; i < endBin; i++) {
      const v = this.dataArray[i];
      speechSum += v;
      if (v > peak) peak = v;
    }
    const avgSpeech = speechSum / Math.max(1, endBin - startBin);
    const level = Math.min(1, avgSpeech / 115);
    // Emphasize vowel dynamics so lips open and close clearly on each syllable
    const combined = (avgSpeech * 0.62 + peak * 0.38) / 132;
    const mouthOpen = combined < 0.07 ? 0 : Math.min(1, Math.pow(combined, 0.88));

    const bars: number[] = [];
    for (let i = 0; i < 12; i++) {
      const idx = startBin + Math.floor((i / 12) * Math.min(42, this.dataArray.length - startBin - 1));
      const v = this.dataArray[idx] / 255;
      bars.push(Math.max(0.08, v));
    }
    return { level, mouthOpen, bars };
  }

  public hasActiveAudio(): boolean {
    return this.activeSources.size > 0 || this.browserSpeaking || this.htmlAudioPlaying;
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

  public async playWavBase64(base64: string, onEnd?: () => void): Promise<boolean> {
    this.stopSpeechPlayback();
    const myReqId = this.playbackReqId;
    try {
      const ctx = this.ensurePlaybackContext();
      if (!this.analyser) return false;

      if (ctx.state === "suspended") {
        await Promise.race([
          ctx.resume().catch(() => {}),
          new Promise((resolve) => window.setTimeout(resolve, 450)),
        ]);
      }
      if (myReqId !== this.playbackReqId) return false;
      // If browser still blocks Web Audio after resume attempt, signal caller to use fallback voice
      if (ctx.state !== "running") return false;

      const binary = atob(base64);
      const bytes = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i++) {
        bytes[i] = binary.charCodeAt(i);
      }

      const decoded = await ctx.decodeAudioData(bytes.buffer.slice(0));
      if (myReqId !== this.playbackReqId) return false;

      const source = ctx.createBufferSource();
      source.buffer = decoded;
      source.connect(this.analyser);

      let completed = false;
      const finish = () => {
        if (completed) return;
        completed = true;
        this.activeSources.delete(source);
        this.lastPlaybackEndedAt = Date.now();
        if (this.activeSources.size === 0 && this.wavSafetyTimer !== null) {
          window.clearTimeout(this.wavSafetyTimer);
          this.wavSafetyTimer = null;
        }
        if (myReqId !== this.playbackReqId) return;
        if (onEnd) onEnd();
        if (this.activeSources.size === 0 && !this.browserSpeaking && this.onEndedCallback) {
          this.onEndedCallback();
        }
      };

      this.activeSources.add(source);
      const isColdOutput = Date.now() - this.lastPlaybackEndedAt > 8000;
      const startAt = ctx.currentTime + (isColdOutput ? 0.28 : 0.1);
      this.nextStartTime = startAt + decoded.duration;

      source.onended = finish;
      source.start(startAt);

      // Guaranteed completion even if a mobile browser drops AudioBufferSourceNode.onended
      this.wavSafetyTimer = window.setTimeout(
        finish,
        Math.ceil((decoded.duration + (isColdOutput ? 0.3 : 0.1) + 1.2) * 1000)
      );
      return true;
    } catch {
      return false;
    }
  }

  // Play a bundled MP3/WAV asset URL through Web Audio analyser for instant lip-sync (<80ms),
  // falling back to native HTML <audio> with the exact same studio MP3 if Web Audio stays suspended on mobile
  public async playAudioUrl(url: string, onEnd?: () => void): Promise<boolean> {
    this.stopSpeechPlayback();
    const myReqId = this.playbackReqId;

    const tryHtmlAudio = async (): Promise<boolean> => {
      if (myReqId !== this.playbackReqId || typeof Audio === "undefined") return false;
      try {
        const audioEl = new Audio(url);
        audioEl.preload = "auto";
        audioEl.muted = this.muted;
        this.activeHtmlAudio = audioEl;

        let completed = false;
        const finish = () => {
          if (completed) return;
          completed = true;
          this.htmlAudioPlaying = false;
          if (this.activeHtmlAudio === audioEl) {
            this.activeHtmlAudio = null;
          }
          this.lastPlaybackEndedAt = Date.now();
          if (this.wavSafetyTimer !== null) {
            window.clearTimeout(this.wavSafetyTimer);
            this.wavSafetyTimer = null;
          }
          if (myReqId !== this.playbackReqId) return;
          if (onEnd) onEnd();
          if (this.activeSources.size === 0 && !this.browserSpeaking && this.onEndedCallback) {
            this.onEndedCallback();
          }
        };

        audioEl.onended = finish;
        audioEl.onerror = finish;
        await audioEl.play();
        if (myReqId !== this.playbackReqId) {
          audioEl.pause();
          return false;
        }
        this.htmlAudioPlaying = true;
        const estMs = Number.isFinite(audioEl.duration) && audioEl.duration > 0
          ? Math.ceil((audioEl.duration + 1.5) * 1000)
          : 45000;
        this.wavSafetyTimer = window.setTimeout(finish, estMs);
        return true;
      } catch {
        this.htmlAudioPlaying = false;
        this.activeHtmlAudio = null;
        return false;
      }
    };

    try {
      const ctx = this.ensurePlaybackContext();
      if (!this.analyser) return await tryHtmlAudio();

      if (ctx.state === "suspended") {
        await Promise.race([
          ctx.resume().catch(() => {}),
          new Promise((resolve) => window.setTimeout(resolve, 900)),
        ]);
      }
      if (myReqId !== this.playbackReqId) return false;
      if (ctx.state !== "running") return await tryHtmlAudio();

      let decoded = this.audioBufferCache.get(url);
      if (!decoded) {
        const res = await fetch(url);
        if (!res.ok) return await tryHtmlAudio();
        const arrBuf = await res.arrayBuffer();
        if (myReqId !== this.playbackReqId) return false;
        decoded = await ctx.decodeAudioData(arrBuf);
        if (myReqId !== this.playbackReqId) return false;
        this.audioBufferCache.set(url, decoded);
      }

      const source = ctx.createBufferSource();
      source.buffer = decoded;
      source.connect(this.analyser);

      let completed = false;
      const finish = () => {
        if (completed) return;
        completed = true;
        this.activeSources.delete(source);
        this.lastPlaybackEndedAt = Date.now();
        if (this.activeSources.size === 0 && this.wavSafetyTimer !== null) {
          window.clearTimeout(this.wavSafetyTimer);
          this.wavSafetyTimer = null;
        }
        if (myReqId !== this.playbackReqId) return;
        if (onEnd) onEnd();
        if (this.activeSources.size === 0 && !this.browserSpeaking && this.onEndedCallback) {
          this.onEndedCallback();
        }
      };

      this.activeSources.add(source);
      // Give cold phone speakers / Bluetooth earbuds a clean cushion so the opening
      // greeting ("¡Buenos días!") is never clipped on mobile playback.
      const isColdOutput = Date.now() - this.lastPlaybackEndedAt > 8000;
      const leadSec = isColdOutput ? 0.34 : 0.1;
      const startAt = ctx.currentTime + leadSec;
      this.nextStartTime = startAt + decoded.duration;
      source.onended = finish;
      source.start(startAt);

      this.wavSafetyTimer = window.setTimeout(
        finish,
        Math.ceil((decoded.duration + leadSec + 1.2) * 1000)
      );
      return true;
    } catch {
      return await tryHtmlAudio();
    }
  }

  // Queue a second WAV chunk seamlessly right after the currently playing chunk (zero gap)
  public async appendWavBase64(base64: string, onEnd?: () => void): Promise<boolean> {
    const myReqId = this.playbackReqId;
    try {
      const ctx = this.ensurePlaybackContext();
      if (!this.analyser || ctx.state !== "running") return false;

      const binary = atob(base64);
      const bytes = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i++) {
        bytes[i] = binary.charCodeAt(i);
      }

      const decoded = await ctx.decodeAudioData(bytes.buffer.slice(0));
      if (myReqId !== this.playbackReqId) return false;

      const source = ctx.createBufferSource();
      source.buffer = decoded;
      source.connect(this.analyser);

      let completed = false;
      const startAt = Math.max(ctx.currentTime + 0.02, this.nextStartTime);
      this.nextStartTime = startAt + decoded.duration;
      const totalRemainMs = Math.ceil((this.nextStartTime - ctx.currentTime + 1.2) * 1000);

      const finish = () => {
        if (completed) return;
        completed = true;
        this.activeSources.delete(source);
        if (myReqId !== this.playbackReqId) return;
        if (this.activeSources.size === 0) {
          if (this.wavSafetyTimer !== null) {
            window.clearTimeout(this.wavSafetyTimer);
            this.wavSafetyTimer = null;
          }
          if (onEnd) onEnd();
          if (!this.browserSpeaking && this.onEndedCallback) {
            this.onEndedCallback();
          }
        }
      };

      this.activeSources.add(source);
      source.onended = finish;
      source.start(startAt);

      if (this.wavSafetyTimer !== null) {
        window.clearTimeout(this.wavSafetyTimer);
      }
      this.wavSafetyTimer = window.setTimeout(finish, Math.max(1500, totalRemainMs));
      return true;
    } catch {
      return false;
    }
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

    const pickDistinctVoice = (
      voices: SpeechSynthesisVoice[],
      targetPrefix: string,
      targetPersona: "vega" | "atlas"
    ): { voice: SpeechSynthesisVoice | null; matchesRequestedGender: boolean } => {
      const normLang = (v: SpeechSynthesisVoice) =>
        v.lang.replace("_", "-").toLowerCase();
      const candidates = voices.filter((v) =>
        normLang(v).startsWith(targetPrefix)
      );
      if (candidates.length === 0) {
        return { voice: null, matchesRequestedGender: false };
      }

      const femaleHint =
        /\b(female|mujer|femenin\w*|dalia|elena|paloma|salome|isabela|paulina|monica|helena|sabina|lucia|sofia|laura|camila|mia|samantha|victoria|karen|zira|aria|jenny|amelie|alice|anna|vitoria|francisca|elsa|marisol|conchita|penelope|lupe|maria|esmeralda|rosa|beatriz|valeria|catalina|alejandra|fernanda|veronica|natalia|andrea|daniela|gabriela|carolina|patricia|martha|sandra|claudia|ana|elvira|carmen|mónica|lucía|sofía|maría|verónica|sfb|eec|eea|tpf)\b/i;
      const maleHint =
        /\b(male|hombre|masculin\w*|alonso|tomas|jorge|diego|gonzalo|emilio|pablo|carlos|juan|raul|alvaro|daniel|david|mark|alex|thomas|lucas|ricardo|felipe|antonio|enrique|miguel|andres|pedro|roberto|fernando|sergio|hector|mateo|santiago|rafael|eduardo|gerardo|oscar|nicolas|dario|ramiro|emiliano|tomás|raúl|álvaro|andrés|héctor|óscar|nicolás|darío|tpc|tpd|eed|eee|eef|sfd|cfd|cfc|efd|efe)\b/i;
      const harshHint = /\b(espeak|compact|eloquence|festival|fred|albert|zarvox|trinoids)\b/i;
      const naturalHint = /\b(natural|neural|online|google|wavenet|enhanced|premium|studio|microsoft)\b/i;

      const detectVoiceGender = (v: SpeechSynthesisVoice): "female" | "male" | "unknown" => {
        const text = `${v.name || ""} ${v.voiceURI || ""}`;
        const hasMale = maleHint.test(text);
        const hasFemale = femaleHint.test(text);
        if (hasMale && !hasFemale) return "male";
        if (hasFemale && !hasMale) return "female";
        // Chrome's generic "Google español" and "Google español de Estados Unidos" voices are female
        if (/google\s+español|google\s+spanish/i.test(text)) return "female";
        return "unknown";
      };

      const scoreFor = (v: SpeechSynthesisVoice, p: "vega" | "atlas") => {
        const lang = normLang(v);
        const text = `${v.name || ""} ${v.voiceURI || ""}`;
        const gender = detectVoiceGender(v);
        let score = 0;

        // Gender accuracy MUST outweigh cloud/natural hints so Atlas never grabs a female Google voice over a real male voice
        if (p === "vega") {
          if (gender === "female") score += 220;
          else if (gender === "male") score -= 280;
        } else {
          if (gender === "male") score += 240;
          else if (gender === "female") score -= 300;
          // On Android Chrome, local voices actually obey pitch shifting, whereas cloud Google voices ignore it
          else if (v.localService) score += 60;
        }

        if (naturalHint.test(text) && !(p === "atlas" && gender !== "male")) score += 40;
        if (harshHint.test(text)) score -= 120;

        if (targetPrefix === "es") {
          if (lang === "es-ar" || lang === "es-uy") score += 22;
          else if (lang === "es-us" || lang === "es-419" || lang === "es-mx") score += 16;
          else if (lang === "es-es") score += 10;
        }
        if (!v.localService && /google|microsoft/i.test(text) && !(p === "atlas" && gender !== "male")) {
          score += 15;
        }

        return score;
      };

      const rankedFor = (p: "vega" | "atlas") =>
        [...candidates].sort((a, b) => scoreFor(b, p) - scoreFor(a, p));

      const vegaRanked = rankedFor("vega");
      const atlasRanked = rankedFor("atlas");
      const vegaVoice = vegaRanked[0];
      let atlasVoice = atlasRanked[0];

      // Guarantee Atlas picks a different voice than Vega if 2+ voices exist
      if (candidates.length >= 2 && atlasVoice.voiceURI === vegaVoice.voiceURI) {
        const alt = atlasRanked.find((v) => v.voiceURI !== vegaVoice.voiceURI);
        if (alt) atlasVoice = alt;
      }

      const chosen = (() => {
        const pinnedUri = this.pinnedBrowserVoiceUri[targetPersona];
        if (pinnedUri) {
          const match = candidates.find((v) => v.voiceURI === pinnedUri);
          if (match) return match;
        }
        const picked = targetPersona === "vega" ? vegaVoice : atlasVoice;
        const pickedGender = detectVoiceGender(picked);
        const matches =
          targetPersona === "vega" ? pickedGender === "female" : pickedGender === "male";
        // Only lock in the fallback voice when its gender genuinely matches the presenter,
        // so a late-loading real male voice can still replace a temporary female fallback for Atlas!
        if (picked && targetPrefix === "es" && matches) {
          this.pinnedBrowserVoiceUri[targetPersona] = picked.voiceURI;
        }
        return picked;
      })();
      const chosenGender = detectVoiceGender(chosen);
      const matchesRequestedGender =
        targetPersona === "vega"
          ? chosenGender === "female"
          : chosenGender === "male";

      return { voice: chosen, matchesRequestedGender };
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
      const { voice: chosenVoice, matchesRequestedGender } = pickDistinctVoice(
        voices,
        prefix,
        persona
      );
      const sentences = splitSentences(text);

      if (sentences.length === 0) {
        if (onEnd) onEnd();
        return;
      }

      let idx = 0;
      let finished = false;

      const clearTimers = () => {
        if (this.browserKeepAliveTimer !== null) {
          window.clearInterval(this.browserKeepAliveTimer);
          this.browserKeepAliveTimer = null;
        }
        if (this.browserSentenceSafetyTimer !== null) {
          window.clearTimeout(this.browserSentenceSafetyTimer);
          this.browserSentenceSafetyTimer = null;
        }
      };

      const finishAll = () => {
        if (finished || myReqId !== this.playbackReqId) return;
        finished = true;
        clearTimers();
        this.browserSpeaking = false;
        this.browserWordPulse = 0;
        if (onEnd) onEnd();
        if (this.activeSources.size === 0 && this.onEndedCallback) {
          this.onEndedCallback();
        }
      };

      // Chrome/Android anti-freeze keep-alive for utterances longer than ~15s
      this.browserKeepAliveTimer = window.setInterval(() => {
        if (myReqId !== this.playbackReqId || finished) {
          clearTimers();
          return;
        }
        try {
          if (window.speechSynthesis.paused) {
            window.speechSynthesis.resume();
          }
        } catch {
          // Ignore resume failure
        }
      }, 3500);

      const speakNextSentence = () => {
        if (myReqId !== this.playbackReqId || finished) return;
        if (this.browserSentenceSafetyTimer !== null) {
          window.clearTimeout(this.browserSentenceSafetyTimer);
          this.browserSentenceSafetyTimer = null;
        }
        if (idx >= sentences.length) {
          finishAll();
          return;
        }

        const sentence = sentences[idx++];
        const utterance = new SpeechSynthesisUtterance(sentence);
        let sentenceDone = false;

        if (chosenVoice) {
          utterance.voice = chosenVoice;
        }
        utterance.lang = chosenVoice?.lang || locale;
        // Distinct vocal identity for Vega (warm female) vs Atlas (deep male android).
        // If the browser only exposes female/unknown voices for Atlas, drop pitch decisively so he sounds clearly male.
        if (persona === "vega") {
          utterance.rate = matchesRequestedGender ? 1.0 : 1.01;
          utterance.pitch = matchesRequestedGender ? 1.09 : 1.2;
        } else {
          utterance.rate = matchesRequestedGender ? 0.94 : 0.92;
          utterance.pitch = matchesRequestedGender ? 0.92 : 0.72;
        }
        utterance.volume = this.muted ? 0 : 1;

        const advance = () => {
          if (sentenceDone || myReqId !== this.playbackReqId || finished) return;
          sentenceDone = true;
          if (this.browserSentenceSafetyTimer !== null) {
            window.clearTimeout(this.browserSentenceSafetyTimer);
            this.browserSentenceSafetyTimer = null;
          }
          if (idx >= sentences.length) {
            finishAll();
            return;
          }
          // Crisp natural breathing pause between sentences
          this.browserWordPulse = 0.12;
          this.browserSpeakTimer = window.setTimeout(() => {
            this.browserSpeakTimer = null;
            speakNextSentence();
          }, 90);
        };

        utterance.onstart = () => {
          if (myReqId !== this.playbackReqId) return;
          this.browserSpeaking = true;
          this.browserWordPulse = 0.85;
        };
        utterance.onboundary = () => {
          if (myReqId !== this.playbackReqId) return;
          this.browserSpeaking = true;
          this.browserWordPulse = 1;
        };
        utterance.onend = advance;
        utterance.onerror = (ev) => {
          if (myReqId !== this.playbackReqId) return;
          const errName = (ev as unknown as { error?: string })?.error;
          if (errName === "canceled" || errName === "interrupted") {
            finishAll();
            return;
          }
          // Skip transient Android sentence hiccup instead of cutting off the whole reply
          advance();
        };

        // Mark speaking immediately so lip-sync runs even on browsers that skip onstart
        this.browserSpeaking = true;
        this.browserWordPulse = 0.72;
        try {
          window.speechSynthesis.speak(utterance);
        } catch {
          advance();
          return;
        }

        // Safety timer in case mobile Chrome drops onend silently
        const maxMs = Math.max(4500, sentence.length * 140 + 2500);
        this.browserSentenceSafetyTimer = window.setTimeout(advance, maxMs);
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
    }, 50);
    return true;
  }

  public stopSpeechPlayback() {
    this.playbackReqId += 1;
    if (this.browserSpeakTimer !== null) {
      window.clearTimeout(this.browserSpeakTimer);
      this.browserSpeakTimer = null;
    }
    if (this.browserKeepAliveTimer !== null) {
      window.clearInterval(this.browserKeepAliveTimer);
      this.browserKeepAliveTimer = null;
    }
    if (this.browserSentenceSafetyTimer !== null) {
      window.clearTimeout(this.browserSentenceSafetyTimer);
      this.browserSentenceSafetyTimer = null;
    }
    if (this.wavSafetyTimer !== null) {
      window.clearTimeout(this.wavSafetyTimer);
      this.wavSafetyTimer = null;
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
    if (this.activeHtmlAudio) {
      try {
        this.activeHtmlAudio.onended = null;
        this.activeHtmlAudio.onerror = null;
        this.activeHtmlAudio.pause();
        this.activeHtmlAudio.currentTime = 0;
      } catch {
        // Already stopped
      }
      this.activeHtmlAudio = null;
    }
    this.htmlAudioPlaying = false;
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
