import { useCallback, useEffect, useRef, useState } from "react";
import { PresenterStage } from "./components/PresenterStage";
import { BenefitsGrid } from "./components/BenefitsGrid";
import { InteractiveSimulator } from "./components/InteractiveSimulator";
import { SpecsAndFaq } from "./components/SpecsAndFaq";
import { DemoRequestSection } from "./components/DemoRequestSection";
import { ShareQrSection } from "./components/ShareQrSection";
import {
  type ChatMessage,
  type PersonaId,
  type VoiceState,
} from "./types/presenter";
import {
  VoiceAudioEngine,
  downsampleFloat32,
  float32ToInt16Base64,
} from "./lib/audioEngine";
import { buildContextualGreeting } from "./lib/contextualGreeting";

function nowLabel(): string {
  return new Date().toLocaleTimeString("es-ES", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

function makeId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export default function App() {
  const [persona, setPersona] = useState<PersonaId>("vega");
  const [voiceState, setVoiceState] = useState<VoiceState>("idle");
  const [liveActive, setLiveActive] = useState(false);
  const [muted, setMuted] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [liveInputDraft, setLiveInputDraft] = useState("");
  const [liveOutputDraft, setLiveOutputDraft] = useState("");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isEmbed] = useState<boolean>(() =>
    typeof window !== "undefined" &&
    new URLSearchParams(window.location.search).get("embed") === "1"
  );
  const [isMobileViewport, setIsMobileViewport] = useState<boolean>(() =>
    typeof window !== "undefined" ? window.matchMedia("(max-width: 767px)").matches : false
  );
  const [showFullOnMobile, setShowFullOnMobile] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const mq = window.matchMedia("(max-width: 767px)");
    const onChange = (ev: MediaQueryListEvent) => setIsMobileViewport(ev.matches);
    setIsMobileViewport(mq.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  const audioEngineRef = useRef<VoiceAudioEngine | null>(null);
  const wsRef = useRef<WebSocket | null>(null);
  const micStreamRef = useRef<MediaStream | null>(null);
  const micCtxRef = useRef<AudioContext | null>(null);
  const micProcessorRef = useRef<ScriptProcessorNode | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const recordedChunksRef = useRef<Blob[]>([]);
  const personaRef = useRef<PersonaId>(persona);
  const liveActiveRef = useRef(liveActive);
  const liveInputAccRef = useRef("");
  const liveOutputAccRef = useRef("");
  const messagesRef = useRef<ChatMessage[]>(messages);
  const speechReqIdRef = useRef(0);

  useEffect(() => {
    personaRef.current = persona;
  }, [persona]);

  useEffect(() => {
    liveActiveRef.current = liveActive;
  }, [liveActive]);

  useEffect(() => {
    messagesRef.current = messages;
  }, [messages]);

  // Initialize shared audio engine once
  useEffect(() => {
    const engine = new VoiceAudioEngine();
    engine.setOnAllEnded(() => {
      if (liveActiveRef.current) {
        setVoiceState("listening");
      } else {
        setVoiceState("idle");
      }
    });
    audioEngineRef.current = engine;
    return () => {
      engine.dispose();
      audioEngineRef.current = null;
    };
  }, []);

  const stopMicCapture = useCallback(() => {
    if (micProcessorRef.current) {
      micProcessorRef.current.disconnect();
      micProcessorRef.current.onaudioprocess = null;
      micProcessorRef.current = null;
    }
    if (micCtxRef.current) {
      micCtxRef.current.close().catch(() => {});
      micCtxRef.current = null;
    }
    if (micStreamRef.current) {
      micStreamRef.current.getTracks().forEach((t) => t.stop());
      micStreamRef.current = null;
    }
  }, []);

  const closeLiveSession = useCallback(() => {
    stopMicCapture();
    if (wsRef.current) {
      try {
        if (wsRef.current.readyState === WebSocket.OPEN) {
          wsRef.current.send(JSON.stringify({ type: "close" }));
        }
        wsRef.current.close();
      } catch {
        // Ignore close error
      }
      wsRef.current = null;
    }
    speechReqIdRef.current += 1;
    audioEngineRef.current?.stopSpeechPlayback();
    setLiveActive(false);
    setLiveInputDraft("");
    setLiveOutputDraft("");
    liveInputAccRef.current = "";
    liveOutputAccRef.current = "";
    setVoiceState("idle");
  }, [stopMicCapture]);

  // Clean up on unmount
  useEffect(() => {
    return () => {
      closeLiveSession();
    };
  }, [closeLiveSession]);

  const handleToggleMute = () => {
    setMuted((prev) => {
      const next = !prev;
      audioEngineRef.current?.setMuted(next);
      return next;
    });
  };

  const handleStopSpeech = () => {
    speechReqIdRef.current += 1;
    audioEngineRef.current?.stopSpeechPlayback();
    if (!liveActiveRef.current) {
      setVoiceState("idle");
    }
  };

  const flushLiveTurn = useCallback(() => {
    const userText = liveInputAccRef.current.trim();
    const botText = liveOutputAccRef.current.trim();
    if (userText || botText) {
      const additions: ChatMessage[] = [];
      if (userText) {
        additions.push({
          id: makeId(),
          role: "user",
          text: userText,
          via: "voice",
          timestamp: nowLabel(),
        });
      }
      if (botText) {
        additions.push({
          id: makeId(),
          role: "assistant",
          persona: personaRef.current,
          text: botText,
          via: "voice",
          timestamp: nowLabel(),
        });
      }
      setMessages((prev) => [...prev, ...additions]);
    }
    liveInputAccRef.current = "";
    liveOutputAccRef.current = "";
    setLiveInputDraft("");
    setLiveOutputDraft("");
  }, []);

  // Synthesize & play a Spanish response via /api/tts, seamlessly falling back to browser voice if quota is reached
  const speakText = useCallback(async (text: string, activePersona: PersonaId) => {
    const reqId = ++speechReqIdRef.current;
    audioEngineRef.current?.stopSpeechPlayback();
    setVoiceState("speaking");
    const finishSpeaking = () => {
      if (reqId !== speechReqIdRef.current) return;
      if (!liveActiveRef.current) {
        setVoiceState("idle");
      }
    };
    try {
      const res = await fetch("/api/tts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text, persona: activePersona }),
      });
      if (reqId !== speechReqIdRef.current) return;
      const data = (await res.json()) as {
        audioBase64?: string;
        fallback?: string;
        error?: string;
      };
      if (reqId !== speechReqIdRef.current) return;
      if (res.ok && data.audioBase64) {
        await audioEngineRef.current?.playWavBase64(data.audioBase64, finishSpeaking);
        return;
      }
      // Seamless local Spanish voice fallback (keeps lip-sync & waveform alive with zero errors)
      const started = audioEngineRef.current?.speakWithBrowserFallback(
        text,
        activePersona,
        finishSpeaking
      );
      if (!started) {
        finishSpeaking();
      }
    } catch {
      if (reqId !== speechReqIdRef.current) return;
      const started = audioEngineRef.current?.speakWithBrowserFallback(
        text,
        activePersona,
        finishSpeaking
      );
      if (!started) {
        finishSpeaking();
      }
    }
  }, []);

  // Ask question via Gemini Helium (or send directly into Live session when liveActive!)
  const handleAskQuestion = useCallback(
    async (question: string, via: "voice" | "text" | "topic") => {
      const cleaned = question.trim();
      if (!cleaned) return;
      setErrorMsg(null);

      // If Gemini Live is open, send straight into the live voice session
      if (liveActiveRef.current && wsRef.current?.readyState === WebSocket.OPEN) {
        audioEngineRef.current?.stopSpeechPlayback();
        setMessages((prev) => [
          ...prev,
          { id: makeId(), role: "user", text: cleaned, via, timestamp: nowLabel() },
        ]);
        wsRef.current.send(JSON.stringify({ type: "text", text: cleaned }));
        setVoiceState("thinking");
        return;
      }

      audioEngineRef.current?.stopSpeechPlayback();
      const activePersona = personaRef.current;

      const userMsg: ChatMessage = {
        id: makeId(),
        role: "user",
        text: cleaned,
        via,
        timestamp: nowLabel(),
      };
      const recentHistory = messagesRef.current.slice(-6).map((m) => ({
        role: m.role,
        text: m.text,
      }));
      setMessages((prev) => [...prev, userMsg]);
      setVoiceState("thinking");

      try {
        const contextual = buildContextualGreeting(activePersona);
        const res = await fetch("/api/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            message: cleaned,
            persona: activePersona,
            history: recentHistory,
            timeGreeting: contextual.timeGreeting,
            occasionTitle: contextual.occasion?.title ?? "",
            occasionLine: contextual.occasion?.spokenLine ?? "",
          }),
        });
        const data = (await res.json()) as { reply?: string; error?: string };
        if (!res.ok || !data.reply) {
          setErrorMsg(data.error || "No se pudo obtener respuesta del presentador.");
          setVoiceState("idle");
          return;
        }

        const assistantMsg: ChatMessage = {
          id: makeId(),
          role: "assistant",
          persona: activePersona,
          text: data.reply,
          via,
          timestamp: nowLabel(),
        };
        setMessages((prev) => [...prev, assistantMsg]);

        await speakText(data.reply, activePersona);
      } catch {
        setErrorMsg("No se pudo conectar con el servidor de preguntas.");
        setVoiceState("idle");
      }
    },
    [speakText]
  );

  // Play curated welcome greeting with live TTS voice (including local time-of-day & holiday)
  const handlePlayWelcome = useCallback(async () => {
    setErrorMsg(null);
    if (liveActiveRef.current) return;
    const activePersona = personaRef.current;
    const contextual = buildContextualGreeting(activePersona);

    const assistantMsg: ChatMessage = {
      id: makeId(),
      role: "assistant",
      persona: activePersona,
      text: contextual.fullText,
      via: "voice",
      timestamp: nowLabel(),
    };
    setMessages((prev) => [...prev, assistantMsg]);
    await speakText(contextual.fullText, activePersona);
  }, [speakText]);

  // Switch between virtual human (Vega) and android (Atlas)
  const handleSelectPersona = useCallback(
    (nextId: PersonaId) => {
      if (nextId === personaRef.current) return;
      setPersona(nextId);
      setErrorMsg(null);
      if (liveActiveRef.current) {
        // Restart live session with matching persona voice name
        closeLiveSession();
      } else {
        speechReqIdRef.current += 1;
        audioEngineRef.current?.stopSpeechPlayback();
        setVoiceState("idle");
      }
    },
    [closeLiveSession]
  );

  // Start / Stop real-time full-duplex Gemini Live Voice session over WebSocket
  const handleToggleLive = useCallback(async () => {
    setErrorMsg(null);
    if (liveActiveRef.current) {
      closeLiveSession();
      return;
    }

    audioEngineRef.current?.stopSpeechPlayback();
    setVoiceState("connecting");

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });
      micStreamRef.current = stream;

      const contextual = buildContextualGreeting(personaRef.current);
      const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
      const params = new URLSearchParams({
        persona: personaRef.current,
        timeGreeting: contextual.timeGreeting,
      });
      if (contextual.occasion) {
        params.set("occasionTitle", contextual.occasion.title);
        params.set("occasionLine", contextual.occasion.spokenLine);
      }
      const wsUrl = `${protocol}//${window.location.host}/api/live?${params.toString()}`;
      const ws = new WebSocket(wsUrl);
      wsRef.current = ws;

      ws.onopen = () => {
        setLiveActive(true);
        setVoiceState("listening");

        // Capture microphone PCM at 16kHz
        const inputCtx = new AudioContext();
        micCtxRef.current = inputCtx;
        const source = inputCtx.createMediaStreamSource(stream);
        const processor = inputCtx.createScriptProcessor(4096, 1, 1);
        micProcessorRef.current = processor;

        processor.onaudioprocess = (event) => {
          if (ws.readyState !== WebSocket.OPEN) return;
          const channelData = event.inputBuffer.getChannelData(0);
          const pcm16k = downsampleFloat32(channelData, inputCtx.sampleRate, 16000);
          const base64 = float32ToInt16Base64(pcm16k);
          ws.send(JSON.stringify({ type: "audio", data: base64 }));
        };

        source.connect(processor);
        // Connect through silent gain so browser fires onaudioprocess without feedback loop
        const silentGain = inputCtx.createGain();
        silentGain.gain.value = 0;
        processor.connect(silentGain);
        silentGain.connect(inputCtx.destination);
      };

      ws.onmessage = (event) => {
        try {
          const msg = JSON.parse(event.data) as {
            type?: string;
            data?: string;
            text?: string;
            message?: string;
          };

          if (msg.type === "audio" && msg.data) {
            setVoiceState("speaking");
            audioEngineRef.current?.playPcmChunk24k(msg.data);
          } else if (msg.type === "input_transcript" && msg.text) {
            liveInputAccRef.current += msg.text;
            setLiveInputDraft(liveInputAccRef.current);
          } else if (msg.type === "output_transcript" && msg.text) {
            liveOutputAccRef.current += msg.text;
            setLiveOutputDraft(liveOutputAccRef.current);
          } else if (msg.type === "interrupted") {
            audioEngineRef.current?.stopSpeechPlayback();
            flushLiveTurn();
            setVoiceState("listening");
          } else if (msg.type === "turn_complete") {
            flushLiveTurn();
            if (!audioEngineRef.current?.hasActiveAudio()) {
              setVoiceState("listening");
            }
          } else if (msg.type === "error") {
            setErrorMsg(
              msg.message ||
                "Se interrumpió la voz en vivo. Puedes seguir preguntando con el micrófono por turno o por texto."
            );
            closeLiveSession();
          } else if (msg.type === "closed") {
            if (liveActiveRef.current) {
              closeLiveSession();
            }
          }
        } catch {
          // Ignore malformed frame
        }
      };

      ws.onerror = () => {
        setErrorMsg(
          "No se pudo abrir la conexión de voz en tiempo real. Puedes usar el botón de dictado junto al cuadro de texto."
        );
        closeLiveSession();
      };

      ws.onclose = () => {
        if (liveActiveRef.current) {
          stopMicCapture();
          setLiveActive(false);
          setVoiceState("idle");
        }
      };
    } catch {
      stopMicCapture();
      setVoiceState("idle");
      setErrorMsg(
        "Necesitamos permiso de micrófono para conversar por voz. Autoriza el acceso en tu navegador o escribe tu pregunta."
      );
    }
  }, [closeLiveSession, flushLiveTurn, stopMicCapture]);

  // Push-to-Talk microphone recording using gemini-3.5-transcribe
  const handleRecordPushToTalk = useCallback(async () => {
    setErrorMsg(null);
    if (voiceState === "recording" && recorderRef.current) {
      recorderRef.current.stop();
      return;
    }

    audioEngineRef.current?.stopSpeechPlayback();
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const preferredMime = MediaRecorder.isTypeSupported("audio/webm;codecs=opus")
        ? "audio/webm;codecs=opus"
        : MediaRecorder.isTypeSupported("audio/webm")
          ? "audio/webm"
          : "audio/mp4";

      const recorder = new MediaRecorder(stream, { mimeType: preferredMime });
      recorderRef.current = recorder;
      recordedChunksRef.current = [];

      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) recordedChunksRef.current.push(ev.data);
      };

      recorder.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        recorderRef.current = null;
        const mime = preferredMime.split(";")[0];
        const blob = new Blob(recordedChunksRef.current, { type: mime });
        if (blob.size < 400) {
          setVoiceState("idle");
          return;
        }
        setVoiceState("thinking");
        try {
          const reader = new FileReader();
          reader.onloadend = async () => {
            const result = typeof reader.result === "string" ? reader.result : "";
            const base64 = result.includes(",") ? result.split(",")[1] : result;
            const res = await fetch("/api/transcribe", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ audioBase64: base64, mimeType: mime }),
            });
            const data = (await res.json()) as { transcript?: string; error?: string };
            if (!res.ok || !data.transcript) {
              setErrorMsg(data.error || "No se pudo transcribir tu audio.");
              setVoiceState("idle");
              return;
            }
            await handleAskQuestion(data.transcript, "voice");
          };
          reader.readAsDataURL(blob);
        } catch {
          setErrorMsg("Error al enviar la grabación de voz.");
          setVoiceState("idle");
        }
      };

      recorder.start();
      setVoiceState("recording");
    } catch {
      setErrorMsg("No pudimos acceder al micrófono. Revisa los permisos de audio.");
      setVoiceState("idle");
    }
  }, [voiceState, handleAskQuestion]);

  // Smooth jump to presenter stage & ask a specific benefit/FAQ question aloud
  const jumpAndAsk = useCallback(
    (question: string) => {
      document.getElementById("presentador")?.scrollIntoView({ behavior: "smooth" });
      setTimeout(() => {
        handleAskQuestion(question, "topic");
      }, 280);
    },
    [handleAskQuestion]
  );

  const handlePrimaryCta = () => {
    document.getElementById("presentador")?.scrollIntoView({ behavior: "smooth" });
    if (!liveActive) {
      handleToggleLive();
    }
  };

  if (isMobileViewport && !showFullOnMobile && !isEmbed) {
    return (
      <div className="min-h-[100dvh] bg-[#060B14] text-[#F1F5F9]">
        <PresenterStage
          mobileOnly
          onShowFull={() => setShowFullOnMobile(true)}
          persona={persona}
          onSelectPersona={handleSelectPersona}
          voiceState={voiceState}
          liveActive={liveActive}
          muted={muted}
          onToggleMute={handleToggleMute}
          onToggleLive={handleToggleLive}
          onPlayWelcome={handlePlayWelcome}
          onStopSpeech={handleStopSpeech}
          onAskQuestion={handleAskQuestion}
          onRecordPushToTalk={handleRecordPushToTalk}
          onClearHistory={() => {
            setMessages([]);
            setLiveInputDraft("");
            setLiveOutputDraft("");
          }}
          messages={messages}
          liveInputDraft={liveInputDraft}
          liveOutputDraft={liveOutputDraft}
          errorMsg={errorMsg}
          onDismissError={() => setErrorMsg(null)}
          audioEngineRef={audioEngineRef}
        />
      </div>
    );
  }

  if (isEmbed) {
    return (
      <div className="min-h-screen bg-[#060B14] text-[#F1F5F9]">
        <main className="py-2">
          <PresenterStage
            persona={persona}
            onSelectPersona={handleSelectPersona}
            voiceState={voiceState}
            liveActive={liveActive}
            muted={muted}
            onToggleMute={handleToggleMute}
            onToggleLive={handleToggleLive}
            onPlayWelcome={handlePlayWelcome}
            onStopSpeech={handleStopSpeech}
            onAskQuestion={handleAskQuestion}
            onRecordPushToTalk={handleRecordPushToTalk}
            onClearHistory={() => {
              setMessages([]);
              setLiveInputDraft("");
              setLiveOutputDraft("");
            }}
            messages={messages}
            liveInputDraft={liveInputDraft}
            liveOutputDraft={liveOutputDraft}
            errorMsg={errorMsg}
            onDismissError={() => setErrorMsg(null)}
            audioEngineRef={audioEngineRef}
          />
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#060B14] text-[#F1F5F9]">
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-40 border-b border-[#1E2E47] bg-[#060B14]/92 backdrop-blur-sm">
        <div className="mx-auto flex h-16 max-w-[1280px] items-center justify-between gap-8 px-5 sm:px-8">
          {/* Zone 1: Single text element wordmark */}
          <a
            href="#presentador"
            className="font-display text-xl font-bold tracking-tight whitespace-nowrap shrink-0 text-white"
          >
            Vortex <span className="text-[#22D3EE]">ID</span>
          </a>

          {/* Zone 2: 4 single-line nav links */}
          <nav
            aria-label="Navegación principal"
            className="hidden items-center gap-7 text-sm font-medium text-[#94A3B8] md:flex"
          >
            <a
              href="#presentador"
              className="whitespace-nowrap shrink-0 transition-colors hover:text-white hover:underline hover:underline-offset-4"
            >
              Presentador
            </a>
            <a
              href="#beneficios"
              className="whitespace-nowrap shrink-0 transition-colors hover:text-white hover:underline hover:underline-offset-4"
            >
              Beneficios
            </a>
            <a
              href="#demostracion"
              className="whitespace-nowrap shrink-0 transition-colors hover:text-white hover:underline hover:underline-offset-4"
            >
              Demostración
            </a>
            <a
              href="#especificaciones"
              className="whitespace-nowrap shrink-0 transition-colors hover:text-white hover:underline hover:underline-offset-4"
            >
              Especificaciones
            </a>
          </nav>

          {/* Zone 3: 1 primary action */}
          <button
            type="button"
            onClick={handlePrimaryCta}
            className="min-h-[40px] shrink-0 cursor-pointer rounded-lg bg-[#0891B2] px-4 py-2 text-xs font-semibold whitespace-nowrap text-white transition-colors hover:bg-[#0E7490]"
          >
            {liveActive ? "Conversación activa" : "Iniciar conversación"}
          </button>
        </div>
      </header>

      <main>
        <PresenterStage
          persona={persona}
          onSelectPersona={handleSelectPersona}
          voiceState={voiceState}
          liveActive={liveActive}
          muted={muted}
          onToggleMute={handleToggleMute}
          onToggleLive={handleToggleLive}
          onPlayWelcome={handlePlayWelcome}
          onStopSpeech={handleStopSpeech}
          onAskQuestion={handleAskQuestion}
          onRecordPushToTalk={handleRecordPushToTalk}
          onClearHistory={() => {
            setMessages([]);
            setLiveInputDraft("");
            setLiveOutputDraft("");
          }}
          messages={messages}
          liveInputDraft={liveInputDraft}
          liveOutputDraft={liveOutputDraft}
          errorMsg={errorMsg}
          onDismissError={() => setErrorMsg(null)}
          audioEngineRef={audioEngineRef}
        />

        <BenefitsGrid persona={persona} onAskAboutBenefit={jumpAndAsk} />

        <InteractiveSimulator
          persona={persona}
          audioEngineRef={audioEngineRef}
          onExplainMode={jumpAndAsk}
        />

        <SpecsAndFaq persona={persona} onListenFaq={jumpAndAsk} />

        <DemoRequestSection />

        <ShareQrSection />
      </main>

      {/* Quiet Editorial Footer */}
      <footer className="border-t border-[#1E2E47] bg-[#060B14] py-10">
        <div className="mx-auto flex max-w-[1280px] flex-col items-start justify-between gap-6 px-5 sm:flex-row sm:items-center sm:px-8">
          <div className="flex flex-wrap items-baseline gap-3">
            <span className="font-display text-lg font-bold tracking-tight text-white">
              Vortex <span className="text-[#22D3EE]">ID</span>
            </span>
            <span className="text-xs text-[#94A3B8]">
              Sistema de Asistencia Médica
            </span>
          </div>
          <nav className="flex flex-wrap items-center gap-6 text-xs text-[#94A3B8]">
            <a href="#presentador" className="hover:text-white">
              Presentador
            </a>
            <a href="#beneficios" className="hover:text-white">
              Beneficios
            </a>
            <a href="#demostracion" className="hover:text-white">
              Demostración
            </a>
            <a href="#especificaciones" className="hover:text-white">
              Membresía
            </a>
            <a href="#compartir" className="hover:text-white">
              Compartir / QR
            </a>
            <a
              href="https://proyectososvortexid.netlify.app"
              target="_blank"
              rel="noopener noreferrer"
              className="text-[#7DD3FC] hover:text-white"
            >
              Ir al sistema
            </a>
          </nav>
        </div>
      </footer>
    </div>
  );
}
