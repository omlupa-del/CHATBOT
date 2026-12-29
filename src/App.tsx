import { useCallback, useEffect, useRef, useState } from "react";
import { PresenterStage } from "./components/PresenterStage";
import { OfflineIndicator } from "./components/OfflineIndicator";
import { WelcomeChooser } from "./components/WelcomeChooser";
import {
  PRESENTERS,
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
import { buildClientLocalFactsReply } from "./lib/localFacts";
import { getInstantWelcomeAudioUrl } from "./lib/welcomeAudio";
import { getInstantTopicReply } from "./lib/topicAudio";
import { detectClosingIntent, VEGA_FAREWELL_REPLY } from "./lib/farewell";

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
  const [conversationEnded, setConversationEnded] = useState(false);
  const [isEmbed] = useState<boolean>(() =>
    typeof window !== "undefined" &&
    new URLSearchParams(window.location.search).get("embed") === "1"
  );
  const [showWelcomeChooser, setShowWelcomeChooser] = useState<boolean>(
    () =>
      !(
        typeof window !== "undefined" &&
        new URLSearchParams(window.location.search).get("embed") === "1"
      )
  );
  const detectMobileDevice = () => {
    if (typeof window === "undefined") return false;
    const isNarrow = window.matchMedia("(max-width: 1023px)").matches;
    const isMobileUA = /android|iphone|ipad|ipod|mobile/i.test(
      window.navigator.userAgent || ""
    );
    return isNarrow || isMobileUA;
  };
  const [isMobileViewport, setIsMobileViewport] = useState<boolean>(detectMobileDevice);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const mq = window.matchMedia("(max-width: 1023px)");
    const onChange = () => setIsMobileViewport(detectMobileDevice());
    setIsMobileViewport(detectMobileDevice());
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
  const recognitionRef = useRef<any>(null);
  const startBrowserRecognitionRef = useRef<(continuousMode: boolean) => boolean>(() => false);
  const browserLiveActiveRef = useRef(false);
  const browserRestartTimerRef = useRef<number | null>(null);
  const noSpeechCountRef = useRef(0);
  const personaRef = useRef<PersonaId>(persona);
  const liveActiveRef = useRef(liveActive);
  const liveInputAccRef = useRef("");
  const liveOutputAccRef = useRef("");
  const messagesRef = useRef<ChatMessage[]>(messages);
  const speechReqIdRef = useRef(0);
  const clientTtsCacheRef = useRef<Map<string, string>>(new Map());
  const clientChatCacheRef = useRef<Map<string, string>>(new Map());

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

  const stopBrowserRecognition = useCallback(() => {
    if (browserRestartTimerRef.current !== null) {
      window.clearTimeout(browserRestartTimerRef.current);
      browserRestartTimerRef.current = null;
    }
    if (recognitionRef.current) {
      try {
        recognitionRef.current.onend = null;
        recognitionRef.current.onerror = null;
        recognitionRef.current.onresult = null;
        recognitionRef.current.stop();
      } catch {
        // Ignore stop error
      }
      recognitionRef.current = null;
    }
  }, []);

  const pauseHandsFreeQuietly = useCallback(() => {
    browserLiveActiveRef.current = false;
    liveActiveRef.current = false;
    noSpeechCountRef.current = 0;
    stopBrowserRecognition();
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
    setLiveActive(false);
    setLiveInputDraft("");
    setLiveOutputDraft("");
    liveInputAccRef.current = "";
    liveOutputAccRef.current = "";
  }, [stopBrowserRecognition, stopMicCapture]);

  const closeLiveSession = useCallback(() => {
    pauseHandsFreeQuietly();
    speechReqIdRef.current += 1;
    audioEngineRef.current?.stopSpeechPlayback();
    setVoiceState("idle");
  }, [pauseHandsFreeQuietly]);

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

  // Fetch a single TTS chunk from /api/tts with caching and bounded timeout
  const fetchTtsAudio = useCallback(
    async (chunkText: string, activePersona: PersonaId): Promise<string | null> => {
      const cleaned = chunkText.trim();
      if (!cleaned) return null;
      const cacheKey = `${activePersona}:${cleaned}`;
      const cached = clientTtsCacheRef.current.get(cacheKey);
      if (cached) return cached;

      const controller = new AbortController();
      const timeoutId = window.setTimeout(() => controller.abort(), 11500);
      try {
        const res = await fetch("/api/tts", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ text: cleaned, persona: activePersona }),
          signal: controller.signal,
        });
        window.clearTimeout(timeoutId);
        const contentType = res.headers.get("content-type") || "";
        if (!res.ok || !contentType.includes("application/json")) return null;
        const data = (await res.json()) as { audioBase64?: string };
        if (!data.audioBase64) return null;
        if (clientTtsCacheRef.current.size >= 40) {
          const oldest = clientTtsCacheRef.current.keys().next().value;
          if (oldest) clientTtsCacheRef.current.delete(oldest);
        }
        clientTtsCacheRef.current.set(cacheKey, data.audioBase64);
        return data.audioBase64;
      } catch {
        window.clearTimeout(timeoutId);
        return null;
      }
    },
    []
  );

  // Synthesize & play a Spanish response via /api/tts in one single request so voice timbre
  // stays 100% consistent across every sentence and API quota lasts 4x longer
  const speakText = useCallback(
    async (
      text: string,
      activePersona: PersonaId,
      onFinished?: () => void,
      instantAudioUrl?: string | null
    ) => {
      const reqId = ++speechReqIdRef.current;
      audioEngineRef.current?.stopSpeechPlayback();
      // Stay in "thinking" until audio genuinely starts playing so lips never look frozen while waiting on network
      setVoiceState("thinking");
      const finishSpeaking = () => {
        if (reqId !== speechReqIdRef.current) return;
        setVoiceState(liveActiveRef.current ? "listening" : "idle");
        if (onFinished) onFinished();
      };

      const startBrowserFallback = (fallbackText: string = text) => {
        if (reqId !== speechReqIdRef.current) return;
        setVoiceState("speaking");
        const started = audioEngineRef.current?.speakWithBrowserFallback(
          fallbackText,
          activePersona,
          finishSpeaking
        );
        if (!started) {
          finishSpeaking();
        }
      };

      // Instant bundled studio MP3 path for welcome greetings (<80ms, zero quota spent!)
      if (instantAudioUrl) {
        const ok = await audioEngineRef.current?.playAudioUrl(instantAudioUrl, finishSpeaking);
        if (reqId !== speechReqIdRef.current) return;
        if (ok) {
          setVoiceState("speaking");
          return;
        }
      }

      const fullTrimmed = text.trim();
      const audio = await fetchTtsAudio(fullTrimmed, activePersona);
      if (reqId !== speechReqIdRef.current) return;
      if (audio) {
        const ok = await audioEngineRef.current?.playWavBase64(audio, finishSpeaking);
        if (reqId !== speechReqIdRef.current) return;
        if (ok) {
          setVoiceState("speaking");
          return;
        }
      }
      startBrowserFallback(fullTrimmed);
    },
    [fetchTtsAudio]
  );

  // Ask question via Gemini Helium (or send directly into Live session when liveActive!)
  const handleAskQuestion = useCallback(
    async (question: string, via: "voice" | "text" | "topic") => {
      const cleaned = question.trim();
      if (!cleaned) return;
      audioEngineRef.current?.unlock();
      setErrorMsg(null);
      noSpeechCountRef.current = 0;

      // Graceful closing detection ("muchas gracias", "chau", "eso es todo", etc.):
      // stop continuous mic/WebSocket immediately so there are ZERO trailing beeps,
      // play Vega's serene studio farewell, and rest in idle until next inquiry.
      const closingIntent = via !== "topic" ? detectClosingIntent(cleaned) : null;
      if (closingIntent === "spanish") {
        pauseHandsFreeQuietly();
        audioEngineRef.current?.stopSpeechPlayback();
        const activePersona = personaRef.current;
        const stamp = nowLabel();
        setConversationEnded(true);
        setMessages((prev) => [
          ...prev,
          { id: makeId(), role: "user", text: cleaned, via, timestamp: stamp },
          {
            id: makeId(),
            role: "assistant",
            persona: activePersona,
            text: VEGA_FAREWELL_REPLY.text,
            via,
            timestamp: stamp,
          },
        ]);
        await speakText(
          VEGA_FAREWELL_REPLY.text,
          activePersona,
          undefined,
          VEGA_FAREWELL_REPLY.audioUrl
        );
        return;
      }

      if (closingIntent === "other") {
        pauseHandsFreeQuietly();
        setConversationEnded(true);
      } else {
        setConversationEnded(false);
      }

      // Instant zero-quota studio MP3 path for the 4 fixed topic cards beside Vega (<80ms)
      if (via === "topic") {
        const instantTopic = getInstantTopicReply(cleaned);
        if (instantTopic) {
          audioEngineRef.current?.stopSpeechPlayback();
          const activePersona = personaRef.current;
          const stamp = nowLabel();
          setMessages((prev) => [
            ...prev,
            { id: makeId(), role: "user", text: cleaned, via, timestamp: stamp },
            {
              id: makeId(),
              role: "assistant",
              persona: activePersona,
              text: instantTopic.text,
              via,
              timestamp: stamp,
            },
          ]);
          const wasHandsFree = browserLiveActiveRef.current;
          if (wasHandsFree && recognitionRef.current) {
            stopBrowserRecognition();
          }
          const resumeHandsFree = wasHandsFree
            ? () => {
                browserRestartTimerRef.current = window.setTimeout(() => {
                  if (
                    browserLiveActiveRef.current &&
                    !audioEngineRef.current?.hasActiveAudio() &&
                    !recognitionRef.current
                  ) {
                    startBrowserRecognitionRef.current(true);
                  }
                }, 140);
              }
            : undefined;
          await speakText(instantTopic.text, activePersona, resumeHandsFree, instantTopic.audioUrl);
          return;
        }
      }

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
      const recentHistory = messagesRef.current.slice(-4).map((m) => ({
        role: m.role,
        text: m.text,
      }));
      setMessages((prev) => [...prev, userMsg]);
      setVoiceState("thinking");

      const contextual = buildContextualGreeting(activePersona);
      const localDateContext = {
        timeGreeting: contextual.timeGreeting,
        occasionTitle: contextual.occasion?.title ?? "",
        occasionLine: contextual.occasion?.spokenLine ?? "",
      };

      const deliverReply = async (replyText: string) => {
        const assistantMsg: ChatMessage = {
          id: makeId(),
          role: "assistant",
          persona: activePersona,
          text: replyText,
          via,
          timestamp: nowLabel(),
        };
        setMessages((prev) => [...prev, assistantMsg]);
        await speakText(replyText, activePersona);
      };

      const lastAssistantMsg = [...messagesRef.current]
        .reverse()
        .find((m) => m.role === "assistant")?.text;

      // Instant 0ms replay when user asks to repeat the previous response (or a named recent topic)
      const normalizedQ = cleaned
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "");
      const isRepeatRequest =
        /(repet|repite|repit|otra vez|de nuevo|no escuch|no te escuch|lo anterior|volver a decir|decilo|decime de nuevo)/.test(
          normalizedQ
        );
      if (isRepeatRequest && messagesRef.current.some((m) => m.role === "assistant")) {
        const topicMatchGroups = [
          /(tormenta|viento|lluvia|pronostico|clima|meteo|alerta|punta alta|viaj|comisar|hospital|gps|farmacia)/,
          /(gratis|gratuit|precio|costo|cuota|membresi|3000|3\.000|mercado pago)/,
          /(identidad|foto|dni|robo|extravio)/,
          /(validez|verificad|sangre|sanguineo|donante|incucai)/,
          /(pin|clave|privac|confidenc)/,
          /(primeros auxilios|rcp|heimlich|herida|convulsion)/,
          /(sin bater|descargad|se rompio)/,
          /(bloqueo|bloqueado|pantalla|reposo|fondo)/,
          /(llavero|qr)/,
        ];
        const requestedTopic = topicMatchGroups.find((rx) => rx.test(normalizedQ));
        const matchedPrev = requestedTopic
          ? [...messagesRef.current].reverse().find(
              (m) =>
                m.role === "assistant" &&
                requestedTopic.test(
                  m.text
                    .toLowerCase()
                    .normalize("NFD")
                    .replace(/[\u0300-\u036f]/g, "")
                )
            )?.text
          : undefined;
        const replyToRepeat = matchedPrev || lastAssistantMsg;
        if (replyToRepeat) {
          await deliverReply(replyToRepeat);
          return;
        }
      }

      const chatCacheKey = `${activePersona}:${cleaned.toLowerCase()}`;
      if (via === "topic" || recentHistory.length === 0) {
        const cachedReply = clientChatCacheRef.current.get(chatCacheKey);
        if (cachedReply) {
          await deliverReply(cachedReply);
          return;
        }
      }

      const shouldIncludeGreeting =
        via !== "topic" && !messagesRef.current.some((m) => m.role === "assistant");

      const controller = new AbortController();
      const timeoutId = window.setTimeout(() => controller.abort(), 6500);
      try {
        const res = await fetch("/api/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            message: cleaned,
            persona: activePersona,
            history: recentHistory,
            ...(shouldIncludeGreeting ? localDateContext : {}),
          }),
          signal: controller.signal,
        });
        window.clearTimeout(timeoutId);
        const contentType = res.headers.get("content-type") || "";
        if (!res.ok || !contentType.includes("application/json")) {
          // Graceful static-host fallback (e.g., free Netlify without server.ts)
          const fallbackReply = buildClientLocalFactsReply(
            cleaned,
            PRESENTERS[activePersona].name,
            localDateContext,
            lastAssistantMsg
          );
          await deliverReply(fallbackReply);
          return;
        }
        const data = (await res.json()) as { reply?: string; fallback?: string };
        const replyText =
          data.reply ||
          buildClientLocalFactsReply(
            cleaned,
            PRESENTERS[activePersona].name,
            localDateContext,
            lastAssistantMsg
          );
        if (data.fallback !== "local_facts" && (via === "topic" || recentHistory.length === 0)) {
          if (clientChatCacheRef.current.size >= 40) {
            const oldest = clientChatCacheRef.current.keys().next().value;
            if (oldest) clientChatCacheRef.current.delete(oldest);
          }
          clientChatCacheRef.current.set(chatCacheKey, replyText);
        }
        await deliverReply(replyText);
      } catch {
        window.clearTimeout(timeoutId);
        const fallbackReply = buildClientLocalFactsReply(
          cleaned,
          PRESENTERS[activePersona].name,
          localDateContext,
          lastAssistantMsg
        );
        await deliverReply(fallbackReply);
      }
    },
    [speakText, stopBrowserRecognition, pauseHandsFreeQuietly]
  );

  // Play curated welcome greeting with live TTS voice (including local time-of-day & holiday)
  const handlePlayWelcome = useCallback(async () => {
    audioEngineRef.current?.unlock();
    setErrorMsg(null);
    setConversationEnded(false);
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
    const instantUrl = getInstantWelcomeAudioUrl(activePersona, contextual);
    await speakText(contextual.fullText, activePersona, undefined, instantUrl);
  }, [speakText]);

  // Solo presenter mode: Vega stays active for a consistent, trustworthy voice identity
  const handleSelectPersona = useCallback((_nextId: PersonaId) => {
    setPersona("vega");
    personaRef.current = "vega";
  }, []);

  // Free browser-native voice recognition fallback (works seamlessly on static Netlify!)
  const startBrowserRecognition = useCallback(
    (continuousMode: boolean): boolean => {
      if (typeof window === "undefined") return false;
      const win = window as unknown as {
        SpeechRecognition?: new () => any;
        webkitSpeechRecognition?: new () => any;
      };
      const RecognitionCtor = win.SpeechRecognition || win.webkitSpeechRecognition;
      if (!RecognitionCtor) return false;

      stopBrowserRecognition();
      const recognition = new RecognitionCtor();
      recognition.lang = "es-AR";
      recognition.interimResults = true;
      recognition.maxAlternatives = 1;
      recognition.continuous = false;
      recognitionRef.current = recognition;

      let finalCaptured = "";
      let sawSpeech = false;
      let sawNoSpeechErr = false;

      recognition.onstart = () => {
        setLiveInputDraft("");
        setVoiceState(continuousMode ? "listening" : "recording");
      };

      recognition.onresult = (event: any) => {
        sawSpeech = true;
        noSpeechCountRef.current = 0;
        let interim = "";
        let finalText = "";
        for (let i = event.resultIndex; i < event.results.length; i++) {
          const chunk = event.results[i][0]?.transcript || "";
          if (event.results[i].isFinal) {
            finalText += chunk;
          } else {
            interim += chunk;
          }
        }
        if (finalText.trim()) {
          finalCaptured = finalText.trim();
        }
        setLiveInputDraft(finalCaptured || interim);
      };

      recognition.onerror = (event: any) => {
        const errCode = event?.error;
        if (errCode === "not-allowed" || errCode === "service-not-allowed") {
          setErrorMsg(
            "Necesitamos permiso de micrófono para escucharte. Autorizá el acceso en tu navegador o escribí tu pregunta."
          );
          browserLiveActiveRef.current = false;
          liveActiveRef.current = false;
          setLiveActive(false);
          setVoiceState("idle");
          return;
        }
        // Gently auto-pause after 2 consecutive silent cycles so mobile browsers stop beeping
        if (continuousMode && browserLiveActiveRef.current && errCode === "no-speech") {
          sawNoSpeechErr = true;
          noSpeechCountRef.current += 1;
          if (noSpeechCountRef.current >= 2) {
            pauseHandsFreeQuietly();
            setConversationEnded(true);
            setVoiceState("idle");
            return;
          }
          browserRestartTimerRef.current = window.setTimeout(() => {
            if (browserLiveActiveRef.current && !audioEngineRef.current?.hasActiveAudio()) {
              startBrowserRecognition(true);
            }
          }, 320);
          return;
        }
        // Quietly keep listening on benign interruptions during hands-free mode
        if (
          continuousMode &&
          browserLiveActiveRef.current &&
          (errCode === "aborted" || errCode === "network")
        ) {
          browserRestartTimerRef.current = window.setTimeout(() => {
            if (browserLiveActiveRef.current && !audioEngineRef.current?.hasActiveAudio()) {
              startBrowserRecognition(true);
            }
          }, errCode === "network" ? 900 : 320);
          return;
        }
        if (!continuousMode) {
          setVoiceState("idle");
          setLiveInputDraft("");
        }
      };

      recognition.onend = () => {
        recognitionRef.current = null;
        const captured = finalCaptured.trim();
        finalCaptured = "";
        setLiveInputDraft("");

        if (captured) {
          noSpeechCountRef.current = 0;
          // Short release gap so mobile Chrome restores full speaker volume without feeling sluggish
          window.setTimeout(() => {
            handleAskQuestion(captured, "voice").finally(() => {
              if (continuousMode && browserLiveActiveRef.current) {
                // Resume listening promptly once the presenter finishes speaking
                const waitToListen = () => {
                  if (!browserLiveActiveRef.current) return;
                  if (audioEngineRef.current?.hasActiveAudio()) {
                    browserRestartTimerRef.current = window.setTimeout(waitToListen, 80);
                    return;
                  }
                  browserRestartTimerRef.current = window.setTimeout(() => {
                    if (browserLiveActiveRef.current) {
                      startBrowserRecognition(true);
                    }
                  }, 80);
                };
                browserRestartTimerRef.current = window.setTimeout(waitToListen, 90);
              }
            });
          }, 60);
          return;
        }

        if (continuousMode && browserLiveActiveRef.current) {
          if (!sawSpeech && !sawNoSpeechErr) {
            noSpeechCountRef.current += 1;
            if (noSpeechCountRef.current >= 2) {
              pauseHandsFreeQuietly();
              setConversationEnded(true);
              setVoiceState("idle");
              return;
            }
          }
          if (!audioEngineRef.current?.hasActiveAudio()) {
            browserRestartTimerRef.current = window.setTimeout(() => {
              if (browserLiveActiveRef.current) {
                startBrowserRecognition(true);
              }
            }, 90);
          }
        } else if (!continuousMode) {
          setVoiceState("idle");
        }
      };

      try {
        recognition.start();
        if (continuousMode) {
          browserLiveActiveRef.current = true;
          liveActiveRef.current = true;
          setLiveActive(true);
        }
        return true;
      } catch {
        // Mobile/desktop Chrome can throw briefly while releasing audio focus after TTS;
        // retry up to 3 times smoothly so hands-free listening resumes automatically
        if (continuousMode && browserLiveActiveRef.current) {
          const retryDelays = [250, 700, 1300];
          const attemptRetry = (idx: number) => {
            if (!browserLiveActiveRef.current || audioEngineRef.current?.hasActiveAudio()) return;
            browserRestartTimerRef.current = window.setTimeout(() => {
              if (!browserLiveActiveRef.current || audioEngineRef.current?.hasActiveAudio()) return;
              try {
                recognition.start();
              } catch {
                if (idx + 1 < retryDelays.length) {
                  attemptRetry(idx + 1);
                } else {
                  setVoiceState("idle");
                  browserLiveActiveRef.current = false;
                  liveActiveRef.current = false;
                  setLiveActive(false);
                }
              }
            }, retryDelays[idx]);
          };
          attemptRetry(0);
          return true;
        }
        return false;
      }
    },
    [handleAskQuestion, stopBrowserRecognition, pauseHandsFreeQuietly]
  );

  useEffect(() => {
    startBrowserRecognitionRef.current = startBrowserRecognition;
  }, [startBrowserRecognition]);

  // Start / Stop real-time voice (uses Gemini Live WebSocket when server.ts is running,
  // and seamlessly switches to browser-native hands-free voice on free static Netlify!)
  const handleToggleLive = useCallback(async () => {
    setErrorMsg(null);
    setConversationEnded(false);
    noSpeechCountRef.current = 0;
    if (liveActiveRef.current || browserLiveActiveRef.current) {
      closeLiveSession();
      return;
    }

    audioEngineRef.current?.unlock();
    audioEngineRef.current?.stopSpeechPlayback();
    setVoiceState("connecting");

    const isStaticNetlify =
      typeof window !== "undefined" &&
      window.location.hostname.endsWith(".netlify.app");

    if (isStaticNetlify) {
      const started = startBrowserRecognition(true);
      if (!started) {
        setVoiceState("idle");
        setErrorMsg(
          "Tu navegador no admite micrófono en vivo aquí. Escribí tu pregunta o tocá «Escuchar»."
        );
      }
      return;
    }

    let wsOpened = false;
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
        wsOpened = true;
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
            closeLiveSession();
            startBrowserRecognition(true);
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
        if (!wsOpened) {
          stopMicCapture();
          try {
            ws.close();
          } catch {
            // Ignore close error
          }
          wsRef.current = null;
          const started = startBrowserRecognition(true);
          if (!started) {
            setVoiceState("idle");
            setErrorMsg(
              "Tu navegador no admite voz en vivo aquí. Escribí tu pregunta o tocá «Escuchar»."
            );
          }
          return;
        }
        closeLiveSession();
      };

      ws.onclose = () => {
        if (wsOpened && liveActiveRef.current && !browserLiveActiveRef.current) {
          stopMicCapture();
          setLiveActive(false);
          setVoiceState("idle");
        }
      };
    } catch {
      stopMicCapture();
      const started = startBrowserRecognition(true);
      if (!started) {
        setVoiceState("idle");
        setErrorMsg(
          "Necesitamos permiso de micrófono para conversar por voz. Autoriza el acceso en tu navegador o escribe tu pregunta."
        );
      }
    }
  }, [closeLiveSession, flushLiveTurn, startBrowserRecognition, stopMicCapture]);

  // One-tap Welcome entry: launches solo Vega's instant studio presentation (<80ms),
  // requests mic permission in parallel, and automatically enters hands-free listening afterward
  const handleChooseAssistant = useCallback(
    async (_chosenId: PersonaId) => {
      const soloId: PersonaId = "vega";
      setShowWelcomeChooser(false);
      setErrorMsg(null);
      audioEngineRef.current?.unlock();

      personaRef.current = soloId;
      setPersona(soloId);

      // Request microphone permission IN PARALLEL so Vega starts speaking immediately
      const micPromise: Promise<boolean> = (async () => {
        if (
          typeof navigator !== "undefined" &&
          navigator.mediaDevices &&
          typeof navigator.mediaDevices.getUserMedia === "function"
        ) {
          try {
            const tempStream = await navigator.mediaDevices.getUserMedia({ audio: true });
            tempStream.getTracks().forEach((t) => t.stop());
            return true;
          } catch {
            return false;
          }
        }
        return true;
      })();

      void micPromise.then((allowed) => {
        if (allowed) {
          browserLiveActiveRef.current = true;
          liveActiveRef.current = true;
          setLiveActive(true);
        }
      });

      const contextual = buildContextualGreeting(soloId);
      const assistantMsg: ChatMessage = {
        id: makeId(),
        role: "assistant",
        persona: soloId,
        text: contextual.fullText,
        via: "voice",
        timestamp: nowLabel(),
      };
      setMessages((prev) => [...prev, assistantMsg]);

      const instantUrl = getInstantWelcomeAudioUrl(soloId, contextual);
      await speakText(
        contextual.fullText,
        soloId,
        () => {
          void micPromise.then((allowed) => {
            if (!allowed || !browserLiveActiveRef.current) return;
            browserRestartTimerRef.current = window.setTimeout(() => {
              if (browserLiveActiveRef.current && !audioEngineRef.current?.hasActiveAudio()) {
                const ok = startBrowserRecognition(true);
                if (!ok) {
                  browserLiveActiveRef.current = false;
                  liveActiveRef.current = false;
                  setLiveActive(false);
                  setVoiceState("idle");
                }
              }
            }, 120);
          });
        },
        instantUrl
      );
    },
    [speakText, startBrowserRecognition]
  );

  // Push-to-Talk microphone dictation (uses Gemini transcribe when available, browser SpeechRecognition on Netlify)
  const handleRecordPushToTalk = useCallback(async () => {
    setErrorMsg(null);
    if (voiceState === "recording") {
      if (recognitionRef.current) {
        stopBrowserRecognition();
        setVoiceState("idle");
        return;
      }
      if (recorderRef.current) {
        recorderRef.current.stop();
        return;
      }
    }

    audioEngineRef.current?.unlock();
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
            const contentType = res.headers.get("content-type") || "";
            if (!res.ok || !contentType.includes("application/json")) {
              setVoiceState("idle");
              startBrowserRecognition(false);
              return;
            }
            const data = (await res.json()) as { transcript?: string; error?: string };
            if (!data.transcript) {
              setErrorMsg(data.error || "No se pudo transcribir tu audio.");
              setVoiceState("idle");
              return;
            }
            await handleAskQuestion(data.transcript, "voice");
          };
          reader.readAsDataURL(blob);
        } catch {
          setVoiceState("idle");
          startBrowserRecognition(false);
        }
      };

      recorder.start();
      setVoiceState("recording");
    } catch {
      const started = startBrowserRecognition(false);
      if (!started) {
        setErrorMsg("No pudimos acceder al micrófono. Revisa los permisos de audio.");
        setVoiceState("idle");
      }
    }
  }, [voiceState, handleAskQuestion, startBrowserRecognition, stopBrowserRecognition]);

  const handlePrimaryCta = () => {
    document.getElementById("presentador")?.scrollIntoView({ behavior: "smooth" });
    if (!liveActive) {
      handleToggleLive();
    }
  };

  if (isMobileViewport && !isEmbed) {
    return (
      <div className="min-h-[100dvh] bg-[#060B14] text-[#F1F5F9]">
        <PresenterStage
          mobileOnly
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
            setConversationEnded(false);
          }}
          idleLabel={conversationEnded ? "En descanso · Tocá para consultar" : undefined}
          messages={messages}
          liveInputDraft={liveInputDraft}
          liveOutputDraft={liveOutputDraft}
          errorMsg={errorMsg}
          onDismissError={() => setErrorMsg(null)}
          audioEngineRef={audioEngineRef}
        />
        <OfflineIndicator />
        {showWelcomeChooser && (
          <WelcomeChooser
            onChooseAssistant={handleChooseAssistant}
            onDismissTextOnly={() => setShowWelcomeChooser(false)}
          />
        )}
      </div>
    );
  }

  if (isEmbed) {
    return (
      <div className="min-h-[100dvh] bg-[#060B14] text-[#F1F5F9]">
        <PresenterStage
          mobileOnly
          embedMode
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
            setConversationEnded(false);
          }}
          idleLabel={conversationEnded ? "En descanso · Tocá para consultar" : undefined}
          messages={messages}
          liveInputDraft={liveInputDraft}
          liveOutputDraft={liveOutputDraft}
          errorMsg={errorMsg}
          onDismissError={() => setErrorMsg(null)}
          audioEngineRef={audioEngineRef}
        />
        <OfflineIndicator />
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#060B14] text-[#F1F5F9]">
      {/* Clean Minimal Top Bar */}
      <header className="sticky top-0 z-40 border-b border-[#1E2E47] bg-[#060B14]/92 backdrop-blur-sm">
        <div className="mx-auto flex h-16 max-w-[1280px] items-center justify-between gap-6 px-5 sm:px-8">
          <a
            href="#presentador"
            className="font-display text-xl font-bold tracking-tight whitespace-nowrap shrink-0 text-white"
          >
            Vortex <span className="text-[#22D3EE]">ID</span>
          </a>

          <button
            type="button"
            onClick={handlePrimaryCta}
            className="min-h-[40px] shrink-0 cursor-pointer rounded-lg bg-[#0891B2] px-4 py-2 text-xs font-semibold whitespace-nowrap text-white transition-colors hover:bg-[#0E7490]"
          >
            {liveActive ? "Conversación activa" : "Iniciar conversación"}
          </button>
        </div>
      </header>

      <main className="flex-1">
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
            setConversationEnded(false);
          }}
          idleLabel={conversationEnded ? "En descanso · Tocá para consultar" : undefined}
          messages={messages}
          liveInputDraft={liveInputDraft}
          liveOutputDraft={liveOutputDraft}
          errorMsg={errorMsg}
          onDismissError={() => setErrorMsg(null)}
          audioEngineRef={audioEngineRef}
        />
      </main>

      {/* Quiet Minimal Footer */}
      <footer className="border-t border-[#1E2E47] bg-[#060B14] py-6">
        <div className="mx-auto flex max-w-[1280px] flex-col items-start justify-between gap-4 px-5 sm:flex-row sm:items-center sm:px-8">
          <div className="flex flex-wrap items-baseline gap-3">
            <span className="font-display text-base font-bold tracking-tight text-white">
              Vortex <span className="text-[#22D3EE]">ID</span>
            </span>
            <span className="text-xs text-[#94A3B8]">
              Sistema de Asistencia Médica
            </span>
          </div>
          <a
            href="https://proyectososvortexid.netlify.app"
            target="_blank"
            rel="noopener noreferrer"
            className="text-xs font-medium text-[#7DD3FC] hover:text-white"
          >
            Entrar a Vortex ID
          </a>
        </div>
      </footer>
      <OfflineIndicator />
      {showWelcomeChooser && (
        <WelcomeChooser
          onChooseAssistant={handleChooseAssistant}
          onDismissTextOnly={() => setShowWelcomeChooser(false)}
        />
      )}
    </div>
  );
}
