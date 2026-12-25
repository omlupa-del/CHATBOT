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
} from "lucide-react";
import {
  PRESENTERS,
  QUICK_PROMPTS,
  HERO_SPECS,
  VORTEX_APP_URL,
  type PersonaId,
  type ChatMessage,
  type VoiceState,
} from "../types/presenter";
import type { VoiceAudioEngine } from "../lib/audioEngine";
import { AnimatedPresenter } from "./AnimatedPresenter";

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
}

const STATE_LABELS: Record<VoiceState, string> = {
  idle: "Listo para conversar",
  connecting: "Conectando voz en vivo...",
  listening: "Escuchando tu pregunta...",
  recording: "Grabando pregunta...",
  thinking: "Preparando respuesta...",
  speaking: "Respondiendo por voz",
};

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
}: PresenterStageProps) {
  const [inputValue, setInputValue] = useState("");
  const [viewMode, setViewMode] = useState<"animated" | "photo">("animated");
  const [ampLevel, setAmpLevel] = useState(0);
  const [mouthOpen, setMouthOpen] = useState(0);
  const [bars, setBars] = useState<number[]>(() => Array(12).fill(0.08));
  const [photoMotion, setPhotoMotion] = useState({ y: 0, rot: 0, scale: 1 });
  const [imgFailed, setImgFailed] = useState<Record<string, boolean>>({});
  const transcriptEndRef = useRef<HTMLDivElement | null>(null);
  const mouthSmoothRef = useRef(0);

  const currentPresenter = PRESENTERS[persona];

  useEffect(() => {
    transcriptEndRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, liveInputDraft, liveOutputDraft, voiceState]);

  // Smooth 60fps audio-reactive waveform & mouth lip-sync synced directly to real spoken audio
  useEffect(() => {
    let rafId = 0;
    const tick = () => {
      const engine = audioEngineRef.current;
      const nowSec = performance.now() * 0.001;
      if (engine && (voiceState === "speaking" || engine.hasActiveAudio())) {
        const sample = engine.getAmplitude();
        const t = performance.now();
        // Natural syllable cadence modulation while voice energy is active
        const cadence = sample.mouthOpen > 0.08 ? 0.68 + 0.32 * Math.sin(t * 0.022) : 0;
        const target = Math.min(1, sample.mouthOpen * cadence * 1.15);
        const speed = target > mouthSmoothRef.current ? 0.48 : 0.28;
        mouthSmoothRef.current += (target - mouthSmoothRef.current) * speed;

        setAmpLevel(sample.level);
        setMouthOpen(mouthSmoothRef.current);
        setBars(sample.bars);

        if (viewMode === "photo") {
          setPhotoMotion({
            y: Math.sin(nowSec * 5.2) * (1.8 + sample.level * 4.5) - sample.level * 3,
            rot: Math.sin(nowSec * 2.4) * (0.45 + sample.level * 1.45),
            scale: 1.03 + sample.level * 0.045,
          });
        }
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
        if (viewMode === "photo") {
          setPhotoMotion({
            y: Math.sin(nowSec * 1.8) * 2.2,
            rot: Math.sin(nowSec * 1.0) * 0.55,
            scale: 1.028 + Math.sin(nowSec * 2.4) * 0.008,
          });
        }
      } else {
        mouthSmoothRef.current = mouthSmoothRef.current > 0.01 ? mouthSmoothRef.current * 0.7 : 0;
        setAmpLevel(0);
        setMouthOpen(mouthSmoothRef.current);
        setBars((prev) => (prev.some((v) => v > 0.09) ? Array(12).fill(0.08) : prev));
        if (viewMode === "photo") {
          setPhotoMotion({
            y: Math.sin(nowSec * 1.2) * 2.0,
            rot: Math.sin(nowSec * 0.65) * 0.35,
            scale: 1.018 + Math.sin(nowSec * 1.2) * 0.006,
          });
        }
      }
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [voiceState, viewMode, audioEngineRef]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = inputValue.trim();
    if (!cleaned || voiceState === "thinking") return;
    setInputValue("");
    onAskQuestion(cleaned, "text");
  };

  const isBusy = voiceState === "thinking" || voiceState === "connecting";
  const isSpeaking = voiceState === "speaking";

  return (
    <section
      id="presentador"
      className="mx-auto max-w-[1280px] px-5 pt-8 pb-12 sm:px-8 lg:pt-12 lg:pb-16"
    >
      <div className="grid grid-cols-1 items-stretch gap-8 lg:grid-cols-12 lg:gap-10">
        {/* Left Dominant Focal Anchor: Virtual Presenter Stage */}
        <div className="flex flex-col justify-between gap-4 lg:col-span-5">
          <div className="relative flex flex-1 flex-col overflow-hidden rounded-2xl border border-[#1E2E47] bg-[#0B1424]">
            <div className="relative aspect-[3/3.5] w-full overflow-hidden bg-[#0A1322] lg:aspect-auto lg:min-h-[440px] lg:flex-1">
              {/* Interactive Animated vs Photo View Switcher */}
              <div
                role="tablist"
                aria-label="Modo de visualización del presentador"
                className="absolute top-3 right-3 z-20 flex gap-0.5 rounded-lg border border-[#1E2E47]/90 bg-[#060B14]/80 p-0.5 backdrop-blur-sm"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={viewMode === "animated"}
                  onClick={() => setViewMode("animated")}
                  className={`cursor-pointer rounded-md px-2.5 py-1 text-[11px] font-medium whitespace-nowrap transition-colors ${
                    viewMode === "animated"
                      ? "bg-[#192A44] text-white"
                      : "text-[#94A3B8] hover:text-white"
                  }`}
                >
                  Animado
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={viewMode === "photo"}
                  onClick={() => setViewMode("photo")}
                  className={`cursor-pointer rounded-md px-2.5 py-1 text-[11px] font-medium whitespace-nowrap transition-colors ${
                    viewMode === "photo"
                      ? "bg-[#192A44] text-white"
                      : "text-[#94A3B8] hover:text-white"
                  }`}
                >
                  Foto
                </button>
              </div>

              {viewMode === "animated" ? (
                <AnimatedPresenter
                  persona={persona}
                  voiceState={voiceState}
                  ampLevel={ampLevel}
                  mouthOpen={mouthOpen}
                  bars={bars}
                />
              ) : !imgFailed[currentPresenter.id] ? (
                <div className="relative h-full w-full overflow-hidden bg-[#060B14]">
                  <img
                    key={currentPresenter.id}
                    src={currentPresenter.imageUrl}
                    alt={`${currentPresenter.name}, ${currentPresenter.roleLabel} presentando Vortex ID`}
                    referrerPolicy="no-referrer"
                    onError={() =>
                      setImgFailed((prev) => ({ ...prev, [currentPresenter.id]: true }))
                    }
                    className={`h-full w-full select-none object-cover will-change-transform ${
                      persona === "vega" ? "object-[50%_58%]" : "object-[50%_20%]"
                    }`}
                    style={{
                      transform: `translate3d(0, ${photoMotion.y.toFixed(2)}px, 0) scale(${photoMotion.scale.toFixed(4)}) rotate(${photoMotion.rot.toFixed(2)}deg)`,
                      transformOrigin: persona === "vega" ? "50% 42%" : "50% 38%",
                      filter: isSpeaking
                        ? `brightness(${(1.02 + ampLevel * 0.08).toFixed(3)}) saturate(${(1.03 + ampLevel * 0.08).toFixed(3)})`
                        : undefined,
                    }}
                  />

                  {/* Audio-reactive studio rim aura synced to real speech energy (no face slicing) */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 transition-opacity duration-100"
                    style={{
                      opacity: isSpeaking ? 0.25 + ampLevel * 0.65 : 0,
                      boxShadow: "inset 0 0 80px rgba(6, 182, 212, 0.55)",
                      background:
                        "radial-gradient(ellipse at 50% 85%, rgba(56,189,248,0.22) 0%, transparent 55%)",
                    }}
                  />

                  {/* Subtle honest hint in photo mode */}
                  <span className="pointer-events-none absolute top-3 left-3 z-10 rounded-md border border-[#1E2E47]/90 bg-[#060B14]/75 px-2 py-1 text-[10px] font-medium text-[#CBD5E1] backdrop-blur-sm">
                    {isSpeaking
                      ? "Movimiento reactivo · Usa «Animado» para labios"
                      : "Usa «Animado» para movimiento labial"}
                  </span>
                </div>
              ) : (
                <div className="flex h-full w-full flex-col items-center justify-center bg-[#0D1728] p-8 text-center">
                  <div className="mb-3 flex h-16 w-16 items-center justify-center rounded-full border border-[#06B6D4]/40 bg-[#06B6D4]/10 font-display text-2xl font-semibold text-[#67E8F9]">
                    {currentPresenter.name.charAt(0)}
                  </div>
                  <p className="font-display text-lg font-semibold text-white">
                    {currentPresenter.name}
                  </p>
                  <p className="mt-1 text-sm text-[#94A3B8]">{currentPresenter.roleLabel}</p>
                </div>
              )}

              {/* Subtle audio-reactive optical ring synced to real voice amplitude */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 rounded-2xl border-2 border-[#06B6D4] transition-opacity duration-150"
                style={{
                  opacity: isSpeaking
                    ? 0.22 + ampLevel * 0.58
                    : voiceState === "listening"
                      ? 0.3
                      : 0,
                }}
              />

              {/* Measured dark contrast scrim for legible identity & waveform */}
              <div className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-[#060B14]/90 via-[#060B14]/45 to-transparent" />

              <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-4 p-5 text-white">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 text-xs text-[#CBD5E1]">
                    <span>{currentPresenter.roleLabel}</span>
                    <span aria-hidden="true">·</span>
                    <span>{STATE_LABELS[voiceState]}</span>
                  </div>
                  <p className="mt-0.5 font-display text-2xl font-semibold tracking-tight text-white">
                    {currentPresenter.name}
                  </p>
                </div>

                {/* Live Audio-Reactive Bars */}
                <div
                  aria-label="Nivel de voz en tiempo real"
                  className="flex h-8 shrink-0 items-center gap-[3px]"
                >
                  {bars.map((val, i) => (
                    <span
                      key={i}
                      className="w-[3px] rounded-full bg-[#38BDF8] transition-transform duration-75 will-change-transform"
                      style={{
                        height: "28px",
                        opacity: voiceState === "idle" ? 0.3 : 0.95,
                        transform: `scaleY(${voiceState === "idle" ? 0.16 : val})`,
                      }}
                    />
                  ))}
                </div>
              </div>
            </div>

            {/* Presenter Selector & Primary Voice Controls */}
            <div className="flex flex-col gap-3 border-t border-[#1E2E47] bg-[#0B1424] p-4">
              <div
                role="tablist"
                aria-label="Elegir tipo de presentador"
                className="grid grid-cols-2 gap-1 rounded-lg bg-[#060B14] p-1"
              >
                {(["vega", "atlas"] as PersonaId[]).map((id) => {
                  const p = PRESENTERS[id];
                  const active = persona === id;
                  return (
                    <button
                      key={id}
                      role="tab"
                      aria-selected={active}
                      onClick={() => onSelectPersona(id)}
                      className={`cursor-pointer rounded-md px-3 py-2 text-xs font-medium whitespace-nowrap transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#06B6D4] ${
                        active
                          ? "bg-[#152238] text-white"
                          : "text-[#94A3B8] hover:text-white"
                      }`}
                    >
                      {p.name} · {p.roleLabel}
                    </button>
                  );
                })}
              </div>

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

        {/* Right Column: Headline, Live Transcript, Quick Prompts & Question Input */}
        <div className="flex flex-col justify-between lg:col-span-7">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-xs font-medium tracking-wide text-[#38BDF8]">
                Vortex ID · Punta Alta · Sistema de Asistencia Médica
              </p>
              <a
                href={VORTEX_APP_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#1E3A5F] bg-[#0B172A] px-3 py-1.5 text-xs font-medium whitespace-nowrap text-[#67E8F9] transition-colors hover:border-[#06B6D4] hover:bg-[#11243E] hover:text-white"
              >
                <span>Entrar al sistema</span>
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </div>
            <h1
              className="mt-2 font-display font-semibold tracking-tight text-white"
              style={{
                fontSize: "clamp(2rem, 3.4vw, 3rem)",
                lineHeight: 1.08,
                textWrap: "balance",
              }}
            >
              Tu vida protegida a un solo escaneo
            </h1>
            <p className="mt-3 max-w-[62ch] text-[15px] leading-relaxed tracking-wide text-[#B4C0D3]">
              Conversa con {currentPresenter.name} y descubre un Sistema de Asistencia Médica
              pensado para vos y tu familia: auxilio urgente siempre gratuito, historia clínica QR
              protegida con PIN, alertas climáticas en viaje y tu llavero físico de regalo al
              ayudar a sostener esta red.
            </p>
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
          <div className="mt-6 flex min-h-[260px] flex-1 flex-col overflow-hidden rounded-2xl border border-[#1E2E47] bg-[#0B1424]">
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

            <div className="transcript-scroll max-h-[290px] flex-1 space-y-4 overflow-y-auto px-5 py-4 lg:max-h-[320px]">
              {messages.length === 0 && !liveInputDraft && !liveOutputDraft ? (
                <div className="flex h-full min-h-[160px] flex-col justify-center gap-2 py-4">
                  <p className="text-sm font-medium leading-relaxed text-[#F1F5F9]">
                    {currentPresenter.greetingText}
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

      {/* Full-Width Unboxed Metric Strip */}
      <div className="mt-10 grid grid-cols-2 gap-y-6 border-t border-b border-[#1E2E47] py-6 sm:grid-cols-4 sm:gap-y-0">
        {HERO_SPECS.map((spec, idx) => (
          <div
            key={spec.label}
            className={`${
              idx > 0 ? "sm:border-l sm:border-[#1E2E47] sm:pl-6" : ""
            } ${idx % 2 === 1 ? "border-l border-[#1E2E47] pl-5 sm:border-l" : "pr-4"}`}
          >
            <p className="font-mono text-2xl font-medium tracking-tight text-white tabular-nums">
              {spec.value}
            </p>
            <p className="mt-1 text-xs text-[#94A3B8]">{spec.label}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
