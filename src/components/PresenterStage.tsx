import React, { useEffect, useRef, useState } from "react";
import {
  Mic,
  MicOff,
  Send,
  Volume2,
  VolumeX,
  Play,
  Square,
  RotateCcw,
  Loader2,
  AlertCircle,
  ExternalLink,
  Share2,
  Check,
  PhoneCall,
  ShieldCheck,
  QrCode,
  CloudSun,
} from "lucide-react";
import {
  ASSETS,
  PRESENTERS,
  QUICK_PROMPTS,
  VORTEX_APP_URL,
  type PersonaId,
  type ChatMessage,
  type VoiceState,
} from "../types/presenter";
import type { VoiceAudioEngine } from "../lib/audioEngine";
import { buildContextualGreeting } from "../lib/contextualGreeting";
import { AnimatedPresenter } from "./AnimatedPresenter";
import { PWAInstallButton } from "./PWAInstallButton";
import { SpatialKeychain } from "./SpatialKeychain";

interface PresenterStageProps {
  persona: PersonaId;
  onSelectPersona: (id: PersonaId) => void;
  voiceState: VoiceState;
  liveActive: boolean;
  muted: boolean;
  onToggleMute: () => void;
  onToggleLive: () => void;
  onPlayWelcome: () => void;
  onStopSpeech: () => void;
  onAskQuestion: (text: string, via: "voice" | "text" | "topic") => void;
  onRecordPushToTalk: () => void;
  onClearHistory: () => void;
  messages: ChatMessage[];
  liveInputDraft: string;
  liveOutputDraft: string;
  errorMsg: string | null;
  onDismissError: () => void;
  audioEngineRef: React.RefObject<VoiceAudioEngine | null>;
  mobileOnly?: boolean;
  embedMode?: boolean;
  idleLabel?: string;
}

const STATE_LABELS: Record<VoiceState, string> = {
  idle: "Listo para conversar",
  connecting: "Conectando voz en vivo...",
  listening: "Escuchando tu pregunta...",
  recording: "Grabando pregunta...",
  thinking: "Preparando respuesta...",
  speaking: "Respondiendo por voz",
};

function AnimatedVortexLogoBadge({
  isSpeaking,
  compact = false,
}: {
  isSpeaking: boolean;
  compact?: boolean;
}) {
  const sizeClass = compact ? "h-[58px] w-[58px]" : "h-[66px] w-[66px]";
  const innerClass = compact ? "h-[44px] w-[44px]" : "h-[50px] w-[50px]";

  return (
    <div
      className={`logo-magic-float relative z-10 flex shrink-0 ${sizeClass} items-center justify-center`}
    >
      {/* Breathing cyan aura */}
      <div
        aria-hidden="true"
        className="logo-glow-pulse pointer-events-none absolute -inset-1.5 rounded-full bg-[radial-gradient(circle,rgba(56,189,248,0.6)_0%,rgba(6,182,212,0.22)_50%,transparent_75%)]"
        style={{ opacity: isSpeaking ? 1 : 0.78 }}
      />

      {/* Outer counter-rotating orbital energy ring */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 rounded-full border-[1.5px] border-[#38BDF8]/55 border-t-[#E0F2FE] border-r-transparent ${
          isSpeaking ? "logo-orbit-cw-fast" : "logo-orbit-cw"
        }`}
      >
        <span className="absolute -top-[3px] left-1/2 h-[6px] w-[6px] -translate-x-1/2 rounded-full bg-[#E0F2FE] shadow-[0_0_10px_#38BDF8]" />
      </div>

      {/* Inner opposite-spinning dashed ring */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-[3px] rounded-full border border-dashed border-[#06B6D4]/70 ${
          isSpeaking ? "logo-orbit-ccw-fast" : "logo-orbit-ccw"
        }`}
      >
        <span className="absolute -bottom-[2.5px] left-1/2 h-[4.5px] w-[4.5px] -translate-x-1/2 rounded-full bg-[#38BDF8] shadow-[0_0_8px_#06B6D4]" />
      </div>

      {/* Official Vortex ID shield medallion with diagonal light sheen */}
      <div
        className={`relative z-10 ${innerClass} overflow-hidden rounded-full border border-[#38BDF8]/85 bg-[#041020] shadow-[0_0_20px_rgba(6,182,212,0.5)]`}
      >
        <img
          src={ASSETS.vortexShield}
          alt="Logo oficial Vortex ID"
          referrerPolicy="no-referrer"
          className="h-full w-full scale-105 object-cover"
        />
        <span
          aria-hidden="true"
          className="logo-sheen pointer-events-none absolute inset-y-0 left-0 w-1/2 bg-gradient-to-r from-transparent via-white/55 to-transparent"
        />
      </div>
    </div>
  );
}

const FEATURE_PILLARS = [
  {
    id: "auxilio",
    icon: PhoneCall,
    title: "Auxilio 107 / 911",
    subtitle: "Gratis + farmacias 24 hs",
    question: "¿Qué servicios son siempre gratuitos para todos y cómo ayuda la membresía a sostener el sistema y regalar el llavero QR?",
  },
  {
    id: "ficha",
    icon: ShieldCheck,
    title: "Ficha SOS con PIN",
    subtitle: "Identidad, sangre e INCUCAI",
    question: "¿Cómo funcionan el Control de Identidad con foto y la Distinción de Validez Verificada (grupo sanguíneo y donante INCUCAI)?",
  },
  {
    id: "bloqueo",
    icon: QrCode,
    title: "QR en bloqueo",
    subtitle: "Sin desbloquear el celular",
    question: "¿Cómo funciona el QR en pantalla bloqueada y cómo lo coloco paso a paso como fondo en Android o iPhone?",
  },
  {
    id: "clima",
    icon: CloudSun,
    title: "Clima y Viajero",
    subtitle: "Punta Alta y GPS en ruta",
    question: "¿Cómo funcionan el clima y las alertas meteorológicas en Punta Alta y en el Modo Viajero?",
  },
] as const;

interface SoloVegaStageProps {
  voiceState: VoiceState;
  ampLevel: number;
  mouthOpen: number;
  bars: number[];
  onAskQuestion: (text: string, via: "voice" | "text" | "topic") => void;
  compact?: boolean;
}

function SoloVegaStage({
  voiceState,
  ampLevel,
  mouthOpen,
  bars,
  onAskQuestion,
  compact = false,
}: SoloVegaStageProps) {
  const [activePillarId, setActivePillarId] = useState<string | null>(null);
  const [visitedPillars, setVisitedPillars] = useState<Record<string, boolean>>({});
  const isSpeaking = voiceState === "speaking";
  const isListening = voiceState === "listening" || voiceState === "recording";
  const isBusy = voiceState === "thinking" || voiceState === "connecting";
  const activeGlow = isSpeaking
    ? 0.4 + ampLevel * 0.55
    : isListening
      ? 0.52
      : 0.28;

  useEffect(() => {
    if (voiceState === "idle" || voiceState === "listening") {
      setActivePillarId(null);
    }
  }, [voiceState]);

  const handlePillarClick = (pillarId: string, question: string) => {
    setActivePillarId(pillarId);
    setVisitedPillars((prev) => (prev[pillarId] ? prev : { ...prev, [pillarId]: true }));
    onAskQuestion(question, "topic");
  };

  return (
    <div className="relative flex h-full w-full flex-col bg-[#070D19]">
      {/* Clean top badge centered across the stage */}
      <div className="pointer-events-none absolute top-2.5 left-1/2 z-20 flex -translate-x-1/2 items-center gap-2 rounded-lg border border-[#1E3A5F]/90 bg-[#060B14]/92 px-3 py-1 shadow-md backdrop-blur-sm">
        <img
          src={ASSETS.vortexShield}
          alt="Logo oficial Vortex ID"
          referrerPolicy="no-referrer"
          className="h-5 w-5 rounded object-cover"
        />
        <span className="font-display text-[11px] font-semibold tracking-wide whitespace-nowrap text-white">
          VORTEX <span className="text-[#38BDF8]">ID</span>
        </span>
      </div>

      {/* Balanced Solo Vega + Side Showcase Grid (fills sides with real life-saving value) */}
      <div
        className={`grid flex-1 gap-2.5 px-2.5 pb-2.5 ${
          compact
            ? "grid-cols-[1.08fr_0.92fr] pt-11"
            : "grid-cols-[1.12fr_0.88fr] pt-12"
        }`}
      >
        {/* Left Dominant Focal Portrait: Vega */}
        <div
          className={`relative flex h-full w-full flex-col overflow-hidden rounded-xl border border-[#06B6D4]/80 bg-[#0B172A] shadow-[0_0_26px_rgba(6,182,212,0.2)] ${
            compact ? "min-h-[248px]" : "min-h-[340px] lg:min-h-[392px]"
          }`}
        >
          <div className="relative flex-1 w-full overflow-hidden">
            <AnimatedPresenter
              persona="vega"
              showChrome={false}
              voiceState={voiceState}
              ampLevel={ampLevel}
              mouthOpen={mouthOpen}
              bars={bars}
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 rounded-t-xl border-2 border-[#38BDF8] transition-opacity duration-150"
              style={{ opacity: activeGlow }}
            />
            <div className="pointer-events-none absolute inset-x-0 bottom-0 h-8 bg-gradient-to-t from-[#060B14]/75 to-transparent" />
          </div>

          <div className="flex items-center justify-between gap-2 border-t border-[#06B6D4]/45 bg-[#0C1D33] px-3 py-2">
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span
                  className={`h-2 w-2 shrink-0 rounded-full ${
                    isListening ? "animate-pulse bg-[#22D3EE]" : "bg-[#38BDF8]"
                  }`}
                />
                <span className="truncate font-display text-sm font-semibold text-white">
                  Vega
                </span>
              </div>
              <p className="truncate pl-3.5 text-[10px] text-[#94A3B8]">
                Asistente oficial · Vortex ID
              </p>
            </div>
            <span className="shrink-0 rounded-md bg-[#0891B2]/30 px-2 py-0.5 text-[9px] font-semibold tracking-wide text-[#7DD3FC]">
              {isSpeaking ? "Habla" : isListening ? "Escucha" : "Activa"}
            </span>
          </div>
        </div>

        {/* Right Side Panel: Enlarged Orbital 3D Keychain + 4 Interactive Vortex ID Pillar Cards */}
        <div className="flex h-full flex-col justify-between gap-1.5">
          {/* Orbital 3D Keychain Showcase */}
          <div
            className={`relative flex flex-col items-center justify-center overflow-hidden rounded-xl border border-[#1E3A5F] bg-[radial-gradient(ellipse_at_50%_45%,rgba(6,182,212,0.16),rgba(7,16,32,0.96)_72%)] ${
              compact ? "px-1 pt-1.5 pb-1.5" : "px-2 pt-2.5 pb-2"
            }`}
          >
            <SpatialKeychain
              persona="vega"
              isSpeaking={isSpeaking}
              ampLevel={ampLevel}
              compact={compact}
              inline
            />
            <p
              className={`mt-0.5 text-center font-medium text-[#BAE6FD] ${
                compact ? "text-[9px]" : "text-[10.5px]"
              }`}
            >
              Llavero QR · Tocá para ampliar
            </p>
          </div>

          {/* Crisp minimal invitation cue above the 4 tappable audio cards */}
          <div
            className={`flex items-center justify-center gap-1 text-[#7DD3FC] ${
              compact ? "pt-0.5 text-[8.5px]" : "pt-0.5 text-[9.5px]"
            }`}
          >
            <Volume2 className={compact ? "h-2.5 w-2.5 shrink-0" : "h-3 w-3 shrink-0"} />
            <span className="font-semibold tracking-[0.12em] uppercase whitespace-nowrap">
              Tocá para escuchar
            </span>
          </div>

          {/* 4 Interactive Vortex ID Pillar Cards (instant voice guides with gentle wave cue) */}
          <div className="flex flex-1 flex-col justify-between gap-1.5">
            {FEATURE_PILLARS.map((pillar, idx) => {
              const Icon = pillar.icon;
              const isCardPlaying = activePillarId === pillar.id && isSpeaking;
              const isVisited = Boolean(visitedPillars[pillar.id]);
              return (
                <button
                  key={pillar.id}
                  type="button"
                  disabled={isBusy}
                  aria-label={`${pillar.title}: ${pillar.subtitle}. Tocá para escuchar a Vega`}
                  onClick={() => handlePillarClick(pillar.id, pillar.question)}
                  className={`group relative flex flex-1 cursor-pointer items-center justify-between gap-1.5 overflow-hidden rounded-lg border text-left transition-all duration-150 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#38BDF8] disabled:cursor-not-allowed disabled:opacity-55 ${
                    isCardPlaying
                      ? "border-[#38BDF8] bg-[#0E2847] shadow-[0_0_16px_rgba(56,189,248,0.28)]"
                      : isVisited
                        ? "border-[#1E3A5F] bg-[#0C1A30] hover:border-[#38BDF8]/80 hover:bg-[#10223C]"
                        : "border-[#1E3554] bg-[#0B1628] hover:border-[#38BDF8]/85 hover:bg-[#10223C]"
                  } ${compact ? "px-2 py-1.5" : "px-2.5 py-2"}`}
                >
                  {/* Subtle sequential glint inviting touch when no card is currently playing */}
                  {!isCardPlaying && !isSpeaking && (
                    <span
                      aria-hidden="true"
                      className="card-invite-sweep pointer-events-none absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-[#38BDF8]/25 to-transparent"
                      style={{ animationDelay: `${idx * 1.15}s` }}
                    />
                  )}

                  <div className="relative z-10 flex min-w-0 items-center gap-2">
                    <span
                      className={`flex shrink-0 items-center justify-center rounded-md border transition-colors ${
                        isCardPlaying
                          ? "border-[#38BDF8] bg-[#0891B2] text-white"
                          : "border-[#38BDF8]/35 bg-[#0891B2]/18 text-[#7DD3FC] group-hover:bg-[#0891B2] group-hover:text-white"
                      } ${compact ? "h-6 w-6" : "h-7 w-7"}`}
                    >
                      <Icon className={compact ? "h-3.5 w-3.5" : "h-4 w-4"} />
                    </span>
                    <div className="min-w-0">
                      <p
                        className={`truncate font-display font-semibold leading-tight text-white ${
                          compact ? "text-[10.5px]" : "text-xs"
                        }`}
                      >
                        {pillar.title}
                      </p>
                      <p
                        className={`truncate leading-tight text-[#94A3B8] ${
                          compact ? "text-[9px]" : "text-[10px]"
                        }`}
                      >
                        {pillar.subtitle}
                      </p>
                    </div>
                  </div>

                  {/* Right audio affordance: animated bars while playing, subtle speaker otherwise */}
                  <span
                    aria-hidden="true"
                    className={`relative z-10 flex shrink-0 items-center justify-center transition-colors ${
                      compact ? "h-5 w-5" : "h-6 w-6"
                    } ${
                      isCardPlaying
                        ? "text-[#38BDF8]"
                        : isVisited
                          ? "text-[#38BDF8]/65 group-hover:text-[#7DD3FC]"
                          : "text-[#7DD3FC]/75 group-hover:text-white"
                    }`}
                  >
                    {isCardPlaying ? (
                      <span className="flex h-3 items-end gap-[2px]">
                        <span
                          className="card-eq-bar w-[2px] rounded-full bg-[#38BDF8]"
                          style={{ height: "100%", animationDelay: "0s" }}
                        />
                        <span
                          className="card-eq-bar w-[2px] rounded-full bg-[#7DD3FC]"
                          style={{ height: "100%", animationDelay: "0.22s" }}
                        />
                        <span
                          className="card-eq-bar w-[2px] rounded-full bg-[#38BDF8]"
                          style={{ height: "100%", animationDelay: "0.42s" }}
                        />
                      </span>
                    ) : isVisited ? (
                      <Check className={compact ? "h-3 w-3" : "h-3.5 w-3.5"} />
                    ) : (
                      <Volume2 className={compact ? "h-3 w-3" : "h-3.5 w-3.5"} />
                    )}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

export function PresenterStage({
  persona,
  onSelectPersona,
  voiceState,
  liveActive,
  muted,
  onToggleMute,
  onToggleLive,
  onPlayWelcome,
  onStopSpeech,
  onAskQuestion,
  onRecordPushToTalk,
  onClearHistory,
  messages,
  liveInputDraft,
  liveOutputDraft,
  errorMsg,
  onDismissError,
  audioEngineRef,
  mobileOnly = false,
  embedMode = false,
  idleLabel,
}: PresenterStageProps) {
  const [inputValue, setInputValue] = useState("");
  const [shareCopied, setShareCopied] = useState(false);
  const [ampLevel, setAmpLevel] = useState(0);
  const [mouthOpen, setMouthOpen] = useState(0);
  const [bars, setBars] = useState<number[]>(() => Array(12).fill(0.08));
  const transcriptEndRef = useRef<HTMLDivElement | null>(null);
  const mouthSmoothRef = useRef(0);

  const currentPresenter = PRESENTERS[persona];
  const contextualGreeting = buildContextualGreeting(persona);

  const handleShareApp = async () => {
    const shareUrl = `${window.location.origin}${window.location.pathname}`;
    const shareData = {
      title: "Vortex ID — Sistema de Asistencia Médica",
      text: "Conversá en vivo con Vega para conocer Vortex ID: auxilio urgente, ficha médica verificada con PIN y llavero QR.",
      url: shareUrl,
    };

    if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
      try {
        await navigator.share(shareData);
        return;
      } catch (err) {
        // User canceled share sheet — stay quiet
        if (err instanceof DOMException && err.name === "AbortError") {
          return;
        }
      }
    }

    try {
      await navigator.clipboard.writeText(shareUrl);
      setShareCopied(true);
      window.setTimeout(() => setShareCopied(false), 2200);
    } catch {
      // Clipboard blocked in restricted context
    }
  };

  useEffect(() => {
    if (mobileOnly) return;
    transcriptEndRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, liveInputDraft, liveOutputDraft, voiceState, mobileOnly]);

  // Smooth 60fps audio-reactive waveform & mouth lip-sync synced directly to real spoken audio
  useEffect(() => {
    let rafId = 0;
    const tick = () => {
      const engine = audioEngineRef.current;
      if (engine && (voiceState === "speaking" || engine.hasActiveAudio())) {
        const sample = engine.getAmplitude();
        const t = performance.now();
        const cadence = sample.mouthOpen > 0.08 ? 0.68 + 0.32 * Math.sin(t * 0.022) : 0;
        const target = Math.min(1, sample.mouthOpen * cadence * 1.15);
        const speed = target > mouthSmoothRef.current ? 0.48 : 0.28;
        mouthSmoothRef.current += (target - mouthSmoothRef.current) * speed;

        setAmpLevel(sample.level);
        setMouthOpen(mouthSmoothRef.current);
        setBars(sample.bars);
      } else if (voiceState === "listening" || voiceState === "recording") {
        const t = performance.now() / 220;
        mouthSmoothRef.current *= 0.72;
        setAmpLevel(0.18);
        setMouthOpen(mouthSmoothRef.current);
        setBars(
          Array.from({ length: 12 }, (_, idx) => {
            const centerWeight = 1 - Math.abs(idx - 5.5) / 6;
            return Math.max(0.08, 0.1 + centerWeight * (0.14 + Math.sin(t + idx * 0.7) * 0.09));
          })
        );
      } else {
        mouthSmoothRef.current = mouthSmoothRef.current > 0.01 ? mouthSmoothRef.current * 0.7 : 0;
        setAmpLevel(0);
        setMouthOpen(mouthSmoothRef.current);
        setBars((prev) => (prev.some((v) => v > 0.09) ? Array(12).fill(0.08) : prev));
      }
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [voiceState, audioEngineRef]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = inputValue.trim();
    if (!cleaned || voiceState === "thinking") return;
    setInputValue("");
    onAskQuestion(cleaned, "text");
  };

  const isBusy = voiceState === "thinking" || voiceState === "connecting";
  const isSpeaking = voiceState === "speaking";

  if (mobileOnly) {
    return (
      <section
        id="presentador"
        className="flex min-h-[100dvh] w-full flex-col bg-[#060B14]"
      >
        <div className="relative flex flex-1 flex-col overflow-hidden bg-[#0B1424]">
          <div className="relative flex flex-1 flex-col overflow-hidden bg-[#0A1322]">
            <div className="flex-1 overflow-hidden">
              <SoloVegaStage
                voiceState={voiceState}
                ampLevel={ampLevel}
                mouthOpen={mouthOpen}
                bars={bars}
                onAskQuestion={onAskQuestion}
                compact
              />
            </div>

            {/* Warm Family Protection Banner (5 family members + magical animated Vortex ID logo on the left) */}
            <div
              className={`relative h-[136px] w-full shrink-0 overflow-hidden border-t transition-colors duration-200 ${
                isSpeaking ? "border-[#38BDF8]/70" : "border-[#1E2E47]"
              }`}
            >
              <img
                src={ASSETS.vortexFamilyBanner}
                alt="Familia de cinco integrantes protegida con Vortex ID"
                className="absolute inset-0 h-full w-full object-cover object-[84%_26%]"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#060D1A] via-[#060D1A]/85 via-44% to-transparent"
              />
              <div className="relative z-10 flex h-full max-w-[58%] items-center gap-2.5 px-3">
                <AnimatedVortexLogoBadge isSpeaking={isSpeaking} compact />
                <div className="min-w-0">
                  <p className="font-display text-[13px] leading-tight font-semibold tracking-tight text-white">
                    Protegé a quienes más querés
                  </p>
                  <p className="mt-1 text-[10.5px] leading-snug text-[#BAE6FD]">
                    Auxilio 107 / 911 gratis · Ficha SOS · En cada viaje
                  </p>
                </div>
              </div>
            </div>

            {/* Compact active-speaker status + real-time audio waveform strip */}
            <div className="flex items-center justify-between gap-3 border-t border-[#1E2E47] bg-[#081222] px-4 py-2 text-white">
              <p className="flex min-w-0 items-center gap-1.5 truncate text-[11px] text-[#CBD5E1]">
                {voiceState === "listening" && (
                  <span
                    aria-hidden="true"
                    className="h-2 w-2 shrink-0 animate-pulse rounded-full bg-[#22D3EE]"
                  />
                )}
                <span className="font-semibold text-[#38BDF8]">{currentPresenter.name}</span>
                <span aria-hidden="true">·</span>
                <span className={voiceState === "listening" ? "font-medium text-[#7DD3FC]" : ""}>
                  {voiceState === "idle" && idleLabel ? idleLabel : STATE_LABELS[voiceState]}
                </span>
              </p>
              <div
                aria-label="Nivel de voz en tiempo real"
                className="flex h-5 shrink-0 items-center gap-[2.5px]"
              >
                {bars.map((val, i) => (
                  <span
                    key={i}
                    className="w-[2.5px] rounded-full bg-[#38BDF8] transition-transform duration-75 will-change-transform"
                    style={{
                      height: "18px",
                      opacity: voiceState === "idle" ? 0.3 : 0.95,
                      transform: `scaleY(${voiceState === "idle" ? 0.18 : val})`,
                    }}
                  />
                ))}
              </div>
            </div>
          </div>

          {/* Compact live captions + 1-tap direct button to enter Vortex ID */}
          <div className="border-t border-[#1E2E47] bg-[#08101E] px-4 py-2.5">
            {(() => {
              const lastUser =
                liveInputDraft ||
                [...messages].reverse().find((m) => m.role === "user")?.text ||
                "";
              const lastReply =
                liveOutputDraft ||
                [...messages].reverse().find((m) => m.role === "assistant")?.text ||
                "";

              return (
                <div className="max-h-[84px] space-y-1.5 overflow-y-auto text-xs leading-relaxed">
                  {lastUser && (
                    <p className="text-[#7DD3FC]">
                      <span className="font-semibold">Tú:</span> {lastUser}
                    </p>
                  )}
                  {voiceState === "thinking" ? (
                    <p className="flex items-center gap-1.5 text-[#94A3B8]">
                      <Loader2 className="h-3 w-3 animate-spin text-[#38BDF8]" />
                      <span>{currentPresenter.name} está preparando su respuesta...</span>
                    </p>
                  ) : lastReply ? (
                    <p className="text-[#F1F5F9]">
                      <span className="font-semibold text-[#38BDF8]">
                        {currentPresenter.name}:
                      </span>{" "}
                      {lastReply}
                    </p>
                  ) : (
                    <p className="text-[#CBD5E1]">
                      <span className="font-semibold text-[#38BDF8]">
                        {contextualGreeting.openingPhrase}
                      </span>{" "}
                      <span className="text-[#94A3B8]">
                        Tocá «Escuchar» o escribí tu pregunta abajo.
                      </span>
                    </p>
                  )}
                </div>
              );
            })()}

            <div className="mt-2.5 flex flex-wrap items-center gap-2">
              <a
                href={VORTEX_APP_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="flex min-h-[42px] flex-1 items-center justify-center gap-2 rounded-lg border border-[#38BDF8]/55 bg-[#0891B2]/20 px-4 text-xs font-semibold whitespace-nowrap text-[#7DD3FC] transition-colors hover:bg-[#0891B2] hover:text-white"
              >
                <span>Entrar a Vortex ID</span>
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
              {!embedMode && (
                <>
                  <button
                    type="button"
                    onClick={handleShareApp}
                    aria-label="Compartir en redes sociales"
                    className="flex min-h-[42px] shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-[#243652] bg-[#101C30] px-3.5 text-xs font-medium whitespace-nowrap text-[#E2E8F0] transition-colors hover:border-[#38BDF8] hover:text-white"
                  >
                    {shareCopied ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-[#38BDF8]" />
                        <span>Copiado</span>
                      </>
                    ) : (
                      <>
                        <Share2 className="h-3.5 w-3.5" />
                        <span>Compartir</span>
                      </>
                    )}
                  </button>
                  <PWAInstallButton compact />
                </>
              )}
            </div>
          </div>

          {errorMsg && (
            <div
              role="alert"
              className="flex items-center justify-between gap-2 border-t border-[#F43F5E]/35 bg-[#4C0519]/60 px-4 py-2 text-xs text-[#FECDD3]"
            >
              <span>{errorMsg}</span>
              <button
                type="button"
                onClick={onDismissError}
                className="cursor-pointer font-medium underline"
              >
                Cerrar
              </button>
            </div>
          )}

          {/* Clean voice + quick-type controls anchored at bottom of phone screen */}
          <div className="flex flex-col gap-2.5 border-t border-[#1E2E47] bg-[#0B1424] px-4 pt-3 pb-4">
            <form onSubmit={handleSubmit} className="flex items-center gap-2">
              <button
                type="button"
                onClick={onRecordPushToTalk}
                disabled={liveActive || voiceState === "thinking"}
                aria-label={
                  voiceState === "recording" ? "Detener grabación" : "Dictar pregunta por voz"
                }
                className={`flex min-h-[42px] min-w-[42px] shrink-0 cursor-pointer items-center justify-center rounded-lg border transition-colors disabled:opacity-50 ${
                  voiceState === "recording"
                    ? "border-[#E11D48] bg-[#E11D48] text-white"
                    : "border-[#243652] bg-[#101C30] text-[#E2E8F0]"
                }`}
              >
                {voiceState === "recording" ? (
                  <Square className="h-3.5 w-3.5 fill-current" />
                ) : (
                  <Mic className="h-4 w-4" />
                )}
              </button>
              <input
                type="text"
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                placeholder={
                  voiceState === "recording"
                    ? "Escuchando..."
                    : `Escribile a ${currentPresenter.name}...`
                }
                disabled={voiceState === "recording"}
                className="min-h-[42px] flex-1 rounded-lg border border-[#243652] bg-[#060B14] px-3 text-sm text-white placeholder:text-[#6B7C96] focus:border-[#06B6D4] focus:outline-none disabled:opacity-60"
              />
              <button
                type="submit"
                disabled={
                  !inputValue.trim() || voiceState === "thinking" || voiceState === "recording"
                }
                aria-label="Enviar pregunta"
                className="flex min-h-[42px] min-w-[42px] shrink-0 cursor-pointer items-center justify-center rounded-lg bg-[#E2E8F0] text-[#060B14] disabled:opacity-40"
              >
                <Send className="h-4 w-4" />
              </button>
            </form>

            <p className="text-center text-[11px] text-[#94A3B8]">
              Tocá cualquier tarjeta o hablá con Vega para conocer Vortex ID
            </p>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onToggleLive}
                disabled={voiceState === "connecting"}
                className={`flex min-h-[46px] flex-1 cursor-pointer items-center justify-center gap-2 rounded-lg px-4 text-sm font-semibold whitespace-nowrap transition-colors disabled:opacity-70 ${
                  liveActive
                    ? "bg-[#E11D48] text-white hover:bg-[#BE123C]"
                    : "bg-[#0891B2] text-white hover:bg-[#0E7490]"
                }`}
              >
                {voiceState === "connecting" ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Conectando...</span>
                  </>
                ) : liveActive ? (
                  <>
                    <MicOff className="h-4 w-4" />
                    <span>Detener voz</span>
                  </>
                ) : (
                  <>
                    <Mic className="h-4 w-4" />
                    <span>Hablar en vivo</span>
                  </>
                )}
              </button>

              {isSpeaking && !liveActive ? (
                <button
                  type="button"
                  onClick={onStopSpeech}
                  aria-label="Detener audio"
                  className="flex min-h-[46px] cursor-pointer items-center gap-1.5 rounded-lg border border-[#243652] bg-[#101C30] px-4 text-xs font-medium text-[#E2E8F0]"
                >
                  <Square className="h-3.5 w-3.5 fill-current" />
                  <span>Parar</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onPlayWelcome}
                  disabled={isBusy || liveActive}
                  className="flex min-h-[46px] cursor-pointer items-center gap-1.5 rounded-lg border border-[#243652] bg-[#101C30] px-4 text-xs font-medium text-[#E2E8F0] disabled:opacity-50"
                >
                  <Play className="h-3.5 w-3.5" />
                  <span>Escuchar</span>
                </button>
              )}

              <button
                type="button"
                onClick={onToggleMute}
                aria-label={muted ? "Activar sonido" : "Silenciar sonido"}
                className="flex min-h-[46px] min-w-[46px] cursor-pointer items-center justify-center rounded-lg border border-[#243652] bg-[#101C30] text-[#94A3B8]"
              >
                {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
              </button>
            </div>

          </div>
        </div>
      </section>
    );
  }

  return (
    <section
      id="presentador"
      className="mx-auto max-w-[1280px] px-5 pt-8 pb-12 sm:px-8 lg:pt-12 lg:pb-16"
    >
      <div className="grid grid-cols-1 items-stretch gap-8 lg:grid-cols-12 lg:gap-10">
        {/* Left Dominant Focal Anchor: Animated Virtual Presenter Stage */}
        <div className="flex flex-col justify-between gap-4 lg:col-span-5">
          <div className="relative flex flex-1 flex-col overflow-hidden rounded-2xl border border-[#1E2E47] bg-[#0B1424]">
            <div className="relative flex w-full flex-1 flex-col overflow-hidden bg-[#0A1322]">
              <div className="flex-1 overflow-hidden">
                <SoloVegaStage
                  voiceState={voiceState}
                  ampLevel={ampLevel}
                  mouthOpen={mouthOpen}
                  bars={bars}
                  onAskQuestion={onAskQuestion}
                />
              </div>

              {/* Warm Family Protection Banner (5 family members + magical animated Vortex ID logo on the left) */}
              <div
                className={`relative h-[120px] w-full shrink-0 overflow-hidden border-t transition-colors duration-200 ${
                  isSpeaking ? "border-[#38BDF8]/70" : "border-[#1E2E47]"
                }`}
              >
                <img
                  src={ASSETS.vortexFamilyBanner}
                  alt="Familia de cinco integrantes protegida con Vortex ID"
                  className="absolute inset-0 h-full w-full object-cover object-[84%_28%]"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#060D1A] via-[#060D1A]/88 via-45% to-transparent"
                />
                <div className="relative z-10 flex h-full max-w-[56%] items-center gap-3 px-3.5">
                  <AnimatedVortexLogoBadge isSpeaking={isSpeaking} />
                  <div className="min-w-0">
                    <p className="font-display text-[15px] leading-tight font-semibold tracking-tight text-white">
                      Protegé a quienes más querés
                    </p>
                    <p className="mt-1 text-[11.5px] leading-snug text-[#BAE6FD]">
                      Auxilio 107 / 911 gratis · Ficha SOS verificada · En cada viaje
                    </p>
                  </div>
                </div>
              </div>

              {/* Active Presenter Status + Live Audio-Reactive Bars */}
              <div className="flex items-center justify-between gap-4 border-t border-[#1E2E47] bg-[#081222] px-4 py-2.5 text-white">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 text-xs text-[#CBD5E1]">
                    {voiceState === "listening" && (
                      <span
                        aria-hidden="true"
                        className="h-2 w-2 shrink-0 animate-pulse rounded-full bg-[#22D3EE]"
                      />
                    )}
                    <span className="font-semibold text-[#38BDF8]">{currentPresenter.name}</span>
                    <span aria-hidden="true">·</span>
                    <span
                      className={`truncate ${
                        voiceState === "listening" ? "font-medium text-[#7DD3FC]" : ""
                      }`}
                    >
                      {voiceState === "idle" && idleLabel ? idleLabel : STATE_LABELS[voiceState]}
                    </span>
                  </div>
                </div>

                <div
                  aria-label="Nivel de voz en tiempo real"
                  className="flex h-6 shrink-0 items-center gap-[3px]"
                >
                  {bars.map((val, i) => (
                    <span
                      key={i}
                      className="w-[3px] rounded-full bg-[#38BDF8] transition-transform duration-75 will-change-transform"
                      style={{
                        height: "22px",
                        opacity: voiceState === "idle" ? 0.3 : 0.95,
                        transform: `scaleY(${voiceState === "idle" ? 0.16 : val})`,
                      }}
                    />
                  ))}
                </div>
              </div>
            </div>

            {/* Primary Voice Controls */}
            <div className="flex flex-col gap-2.5 border-t border-[#1E2E47] bg-[#0B1424] p-4">
              <p className="text-center text-xs text-[#94A3B8]">
                Tocá las tarjetas junto a <span className="font-medium text-[#E2E8F0]">Vega</span> o
                hablá en vivo para resolver cualquier duda
              </p>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={onToggleLive}
                  disabled={voiceState === "connecting"}
                  className={`flex min-h-[44px] flex-1 cursor-pointer items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold whitespace-nowrap transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#06B6D4] disabled:cursor-wait disabled:opacity-70 ${
                    liveActive
                      ? "bg-[#E11D48] text-white hover:bg-[#BE123C]"
                      : "bg-[#0891B2] text-white hover:bg-[#0E7490]"
                  }`}
                >
                  {voiceState === "connecting" ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span>Conectando...</span>
                    </>
                  ) : liveActive ? (
                    <>
                      <MicOff className="h-4 w-4" />
                      <span>Detener voz en vivo</span>
                    </>
                  ) : (
                    <>
                      <Mic className="h-4 w-4" />
                      <span>Hablar en vivo</span>
                    </>
                  )}
                </button>

                {isSpeaking && !liveActive ? (
                  <button
                    type="button"
                    onClick={onStopSpeech}
                    aria-label="Detener audio"
                    className="flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-lg border border-[#243652] bg-[#101C30] px-3.5 py-2.5 text-xs font-medium whitespace-nowrap text-[#E2E8F0] transition-colors hover:bg-[#192942]"
                  >
                    <Square className="h-3.5 w-3.5 fill-current" />
                    <span>Parar</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={onPlayWelcome}
                    disabled={isBusy || liveActive}
                    className="flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-lg border border-[#243652] bg-[#101C30] px-3.5 py-2.5 text-xs font-medium whitespace-nowrap text-[#E2E8F0] transition-colors hover:bg-[#192942] disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <Play className="h-3.5 w-3.5" />
                    <span>Presentación</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={onToggleMute}
                  aria-label={muted ? "Activar sonido" : "Silenciar sonido"}
                  title={muted ? "Activar sonido" : "Silenciar sonido"}
                  className="flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center rounded-lg border border-[#243652] bg-[#101C30] text-[#94A3B8] transition-colors hover:bg-[#192942] hover:text-white"
                >
                  {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Action Buttons, Live Transcript, Quick Prompts & Question Input */}
        <div className="flex flex-col justify-between lg:col-span-7">
          <div className="flex flex-wrap items-center justify-end gap-2">
            <a
              href={VORTEX_APP_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[#1E3A5F] bg-[#0B172A] px-3.5 py-1.5 text-xs font-semibold whitespace-nowrap text-[#67E8F9] transition-colors hover:border-[#06B6D4] hover:bg-[#11243E] hover:text-white"
            >
              <span>Entrar a Vortex ID</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
            <button
              type="button"
              onClick={handleShareApp}
              className="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-lg border border-[#243652] bg-[#0B172A] px-3.5 py-1.5 text-xs font-medium whitespace-nowrap text-[#E2E8F0] transition-colors hover:border-[#38BDF8] hover:text-white"
            >
              {shareCopied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-[#38BDF8]" />
                  <span>Copiado</span>
                </>
              ) : (
                <>
                  <Share2 className="h-3.5 w-3.5" />
                  <span>Compartir</span>
                </>
              )}
            </button>
            <PWAInstallButton />
          </div>

          {errorMsg && (
            <div
              role="alert"
              className="mt-4 flex items-start justify-between gap-3 rounded-xl border border-[#F43F5E]/35 bg-[#4C0519]/40 px-4 py-3 text-sm text-[#FECDD3]"
            >
              <div className="flex items-start gap-2.5">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{errorMsg}</span>
              </div>
              <button
                type="button"
                onClick={onDismissError}
                className="cursor-pointer text-xs font-medium underline underline-offset-2 hover:text-white"
              >
                Cerrar
              </button>
            </div>
          )}

          {/* Live Conversation Transcript */}
          <div className="mt-3 flex min-h-[260px] flex-1 flex-col overflow-hidden rounded-2xl border border-[#1E2E47] bg-[#0B1424]">
            <div className="flex items-center justify-between border-b border-[#192840] px-5 py-3">
              <span className="text-xs font-medium text-[#94A3B8]">
                Conversación con {currentPresenter.name}
              </span>
              {messages.length > 0 && (
                <button
                  type="button"
                  onClick={onClearHistory}
                  className="flex cursor-pointer items-center gap-1.5 text-xs text-[#94A3B8] transition-colors hover:text-white"
                >
                  <RotateCcw className="h-3 w-3" />
                  <span>Reiniciar charla</span>
                </button>
              )}
            </div>

            <div className="transcript-scroll max-h-[360px] flex-1 space-y-4 overflow-y-auto px-5 py-4 lg:max-h-[420px]">
              {messages.length === 0 && !liveInputDraft && !liveOutputDraft ? (
                <div className="flex h-full min-h-[160px] flex-col justify-center gap-2 py-4">
                  {contextualGreeting.occasion && (
                    <p className="text-xs font-medium tracking-wide text-[#38BDF8]">
                      {contextualGreeting.occasion.title} · {contextualGreeting.timeGreeting}
                    </p>
                  )}
                  <p className="text-sm font-medium leading-relaxed text-[#F1F5F9]">
                    {contextualGreeting.fullText}
                  </p>
                  <p className="text-xs text-[#94A3B8]">
                    Pulsa «Hablar en vivo» para usar tu micrófono o selecciona una pregunta rápida
                    para escuchar la respuesta al instante.
                  </p>
                </div>
              ) : (
                messages.map((msg) => {
                  const isUser = msg.role === "user";
                  const msgPresenter = msg.persona ? PRESENTERS[msg.persona] : currentPresenter;
                  return (
                    <div
                      key={msg.id}
                      className={`flex flex-col ${isUser ? "items-end" : "items-start"}`}
                    >
                      <div className="mb-1 flex items-center gap-1.5 text-[11px] text-[#7D8EA8]">
                        <span>
                          {isUser
                            ? "Tú"
                            : `${msgPresenter.name} · ${msgPresenter.roleLabel}`}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>
                          {msg.via === "voice"
                            ? "Voz"
                            : msg.via === "topic"
                              ? "Tema"
                              : "Texto"}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">{msg.timestamp}</span>
                      </div>
                      <p
                        className={`max-w-[88%] rounded-xl px-4 py-2.5 text-sm leading-relaxed ${
                          isUser
                            ? "bg-[#0891B2] text-white"
                            : "bg-[#132036] text-[#E2E8F0]"
                        }`}
                      >
                        {msg.text}
                      </p>
                    </div>
                  );
                })
              )}

              {liveInputDraft && (
                <div className="flex flex-col items-end">
                  <span className="mb-1 text-[11px] text-[#7D8EA8]">Tú · En vivo</span>
                  <p className="max-w-[88%] rounded-xl bg-[#0891B2]/85 px-4 py-2.5 text-sm leading-relaxed text-white">
                    {liveInputDraft}
                  </p>
                </div>
              )}

              {liveOutputDraft && (
                <div className="flex flex-col items-start">
                  <span className="mb-1 text-[11px] text-[#7D8EA8]">
                    {currentPresenter.name} · Hablando
                  </span>
                  <p className="max-w-[88%] rounded-xl bg-[#132036] px-4 py-2.5 text-sm leading-relaxed text-[#E2E8F0]">
                    {liveOutputDraft}
                  </p>
                </div>
              )}

              {voiceState === "thinking" && (
                <div className="flex items-center gap-2 text-xs text-[#94A3B8]">
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-[#38BDF8]" />
                  <span>{currentPresenter.name} está preparando su respuesta con voz...</span>
                </div>
              )}

              <div ref={transcriptEndRef} />
            </div>

            {/* Interactive Quick Topics Strip */}
            <div className="border-t border-[#192840] bg-[#08101E] px-5 py-3">
              <div className="flex flex-wrap gap-2">
                {QUICK_PROMPTS.map((item) => (
                  <button
                    key={item.label}
                    type="button"
                    onClick={() => onAskQuestion(item.question, "topic")}
                    disabled={isBusy}
                    className="cursor-pointer rounded-md border border-[#243652] bg-[#0E182B] px-3 py-1.5 text-xs font-medium whitespace-nowrap text-[#E2E8F0] transition-colors hover:border-[#06B6D4] hover:text-[#67E8F9] disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Text & Push-to-Talk Input */}
            <form
              onSubmit={handleSubmit}
              className="flex items-center gap-2 border-t border-[#192840] bg-[#0B1424] p-3"
            >
              <button
                type="button"
                onClick={onRecordPushToTalk}
                disabled={liveActive || voiceState === "thinking"}
                aria-label={
                  voiceState === "recording"
                    ? "Detener grabación de pregunta"
                    : "Dictar pregunta por micrófono"
                }
                title={
                  voiceState === "recording"
                    ? "Detener grabación"
                    : "Dictar pregunta por voz"
                }
                className={`flex min-h-[42px] min-w-[42px] shrink-0 cursor-pointer items-center justify-center rounded-lg border transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#06B6D4] disabled:cursor-not-allowed disabled:opacity-50 ${
                  voiceState === "recording"
                    ? "border-[#E11D48] bg-[#E11D48] text-white"
                    : "border-[#243652] bg-[#101C30] text-[#E2E8F0] hover:border-[#06B6D4]"
                }`}
              >
                {voiceState === "recording" ? (
                  <Square className="h-3.5 w-3.5 fill-current" />
                ) : (
                  <Mic className="h-4 w-4" />
                )}
              </button>

              <input
                type="text"
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                placeholder={
                  voiceState === "recording"
                    ? "Escuchando... pulsa el botón para enviar"
                    : `Pregúntale a ${currentPresenter.name} sobre Vortex ID...`
                }
                disabled={voiceState === "recording"}
                className="min-h-[42px] flex-1 bg-transparent px-2 text-sm text-white placeholder:text-[#6B7C96] focus:outline-none disabled:opacity-60"
              />

              <button
                type="submit"
                disabled={!inputValue.trim() || voiceState === "thinking" || voiceState === "recording"}
                className="flex min-h-[42px] shrink-0 cursor-pointer items-center gap-1.5 rounded-lg bg-[#E2E8F0] px-4 py-2 text-xs font-semibold whitespace-nowrap text-[#060B14] transition-colors hover:bg-white disabled:cursor-not-allowed disabled:opacity-40"
              >
                <span>Preguntar</span>
                <Send className="h-3.5 w-3.5" />
              </button>
            </form>
          </div>
        </div>
      </div>
    </section>
  );
}
