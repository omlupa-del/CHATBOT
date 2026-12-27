import React, { useEffect, useState } from "react";
import { RotateCw, Maximize2, X, ExternalLink } from "lucide-react";
import { ASSETS, PRESENTERS, VORTEX_APP_URL, type PersonaId } from "../types/presenter";

interface SpatialKeychainProps {
  persona: PersonaId;
  isSpeaking: boolean;
  ampLevel: number;
  compact?: boolean;
}

const STARS: Array<{
  top: string;
  left: string;
  size: string;
  delay: string;
  color: string;
}> = [
  { top: "14%", left: "6%", size: "h-1 w-1", delay: "0s", color: "bg-[#7DD3FC]" },
  { top: "76%", left: "9%", size: "h-1.5 w-1.5", delay: "0.7s", color: "bg-white" },
  { top: "22%", left: "24%", size: "h-1 w-1", delay: "1.3s", color: "bg-[#38BDF8]" },
  { top: "82%", left: "29%", size: "h-1 w-1", delay: "0.4s", color: "bg-[#BAE6FD]" },
  { top: "16%", left: "44%", size: "h-1.5 w-1.5", delay: "1.8s", color: "bg-[#7DD3FC]" },
  { top: "68%", left: "58%", size: "h-1 w-1", delay: "0.9s", color: "bg-white" },
  { top: "24%", left: "78%", size: "h-1 w-1", delay: "1.5s", color: "bg-[#38BDF8]" },
  { top: "74%", left: "89%", size: "h-1.5 w-1.5", delay: "0.2s", color: "bg-[#FDA4AF]" },
  { top: "30%", left: "93%", size: "h-1 w-1", delay: "2.1s", color: "bg-[#E0F2FE]" },
];

export function SpatialKeychain({
  persona,
  isSpeaking,
  ampLevel,
  compact = false,
}: SpatialKeychainProps) {
  const [showBack, setShowBack] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [modalShowBack, setModalShowBack] = useState(false);

  const speakerName = PRESENTERS[persona].name;

  // Gently auto-flip between Front QR and Back Shield so both sides shine naturally;
  // turns a bit more lively when Vega or Atlas is speaking.
  useEffect(() => {
    if (modalOpen) return;
    const intervalMs = isSpeaking ? 4200 : 7200;
    const id = window.setInterval(() => {
      setShowBack((prev) => !prev);
    }, intervalMs);
    return () => window.clearInterval(id);
  }, [isSpeaking, modalOpen]);

  // Close HD modal with Escape key
  useEffect(() => {
    if (!modalOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setModalOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [modalOpen]);

  const activeScale = isSpeaking ? 1.04 + Math.min(0.11, ampLevel * 0.14) : 1;
  const auraOpacity = isSpeaking ? 0.62 + Math.min(0.36, ampLevel * 0.45) : 0.38;

  const openModal = () => {
    setModalShowBack(showBack);
    setModalOpen(true);
  };

  return (
    <>
      {compact ? (
        /* Mobile zero-height mode: floats cleanly in the center seam above the presenter name bars,
           keeping 100% of both faces, chest logos, captions, and voice buttons unobstructed. */
        <div className="pointer-events-none absolute bottom-[48px] left-1/2 z-20 -translate-x-1/2">
          <button
            type="button"
            onClick={openModal}
            aria-label="Ampliar llavero QR Vortex ID en alta resolución"
            className="group pointer-events-auto relative flex h-[100px] w-[96px] cursor-pointer items-center justify-center focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#38BDF8]"
          >
            {/* Dynamic speech-reactive nebula glow */}
            <span
              aria-hidden="true"
              className="pointer-events-none absolute h-20 w-20 rounded-full bg-[#06B6D4]/35 blur-xl transition-opacity duration-150"
              style={{
                opacity: auraOpacity,
                transform: `scale(${isSpeaking ? 1.15 + ampLevel * 0.35 : 0.88})`,
              }}
            />
            <span
              aria-hidden="true"
              className={`pointer-events-none absolute h-14 w-14 rounded-full bg-[#E11D48]/28 blur-lg transition-opacity duration-200 ${
                isSpeaking ? "opacity-85" : "opacity-25"
              }`}
            />

            {/* Orbiting holographic rings */}
            <span
              aria-hidden="true"
              className={`pointer-events-none absolute h-[86px] w-[86px] rounded-full border border-dashed ${
                isSpeaking
                  ? "spatial-orbit-primary-fast border-[#67E8F9]/95 shadow-[0_0_14px_rgba(56,189,248,0.7)]"
                  : "spatial-orbit-primary border-[#38BDF8]/60 shadow-[0_0_8px_rgba(6,182,212,0.35)]"
              }`}
            />
            <span
              aria-hidden="true"
              className={`pointer-events-none absolute h-[94px] w-[94px] rounded-full border ${
                isSpeaking
                  ? "spatial-orbit-secondary-fast border-[#FDA4AF]/75"
                  : "spatial-orbit-secondary border-[#38BDF8]/32"
              }`}
            />

            {/* Subtle twinkling sparks */}
            <span
              aria-hidden="true"
              className="spatial-twinkle pointer-events-none absolute top-2 left-2 h-1.5 w-1.5 rounded-full bg-[#7DD3FC]"
              style={{ animationDuration: isSpeaking ? "1.1s" : "2.6s" }}
            />
            <span
              aria-hidden="true"
              className="spatial-twinkle pointer-events-none absolute right-2 bottom-4 h-1 w-1 rounded-full bg-white"
              style={{ animationDelay: "0.9s", animationDuration: isSpeaking ? "1.2s" : "2.9s" }}
            />
            <span
              aria-hidden="true"
              className="spatial-twinkle pointer-events-none absolute top-5 right-1.5 h-1 w-1 rounded-full bg-[#FDA4AF]"
              style={{ animationDelay: "1.4s", animationDuration: isSpeaking ? "1s" : "3.1s" }}
            />

            {/* Floating 3D Double-Sided Keychain */}
            <div
              className={`spatial-perspective transition-transform duration-150 ${
                isSpeaking ? "spatial-float-speaking" : "spatial-float"
              }`}
              style={{ scale: String(activeScale) }}
            >
              <div
                className="spatial-card-3d relative h-[84px] w-[55px]"
                style={{
                  transform: showBack ? "rotateY(180deg)" : "rotateY(0deg)",
                }}
              >
                <div
                  className={`spatial-face absolute inset-0 overflow-hidden rounded-[9px] border bg-[#050A14] ${
                    isSpeaking
                      ? "border-[#67E8F9] shadow-[0_0_20px_rgba(56,189,248,0.72),0_0_8px_rgba(244,63,94,0.4)]"
                      : "border-[#38BDF8]/80 shadow-[0_8px_20px_rgba(0,0,0,0.78),0_0_14px_rgba(6,182,212,0.42)]"
                  }`}
                >
                  <img
                    src={ASSETS.vortexKeychainFront}
                    alt="Llavero QR Vortex ID frente"
                    className="h-full w-full object-cover"
                  />
                  <span
                    aria-hidden="true"
                    className={`pointer-events-none absolute inset-y-0 -left-1/2 w-1/2 bg-gradient-to-r from-transparent via-white/40 to-transparent ${
                      isSpeaking ? "spatial-holo-sweep-fast" : "spatial-holo-sweep"
                    }`}
                  />
                </div>

                <div
                  className={`spatial-face spatial-face-back absolute inset-0 overflow-hidden rounded-[9px] border bg-[#050A14] ${
                    isSpeaking
                      ? "border-[#67E8F9] shadow-[0_0_20px_rgba(56,189,248,0.72),0_0_8px_rgba(244,63,94,0.4)]"
                      : "border-[#38BDF8]/80 shadow-[0_8px_20px_rgba(0,0,0,0.78),0_0_14px_rgba(6,182,212,0.42)]"
                  }`}
                >
                  <img
                    src={ASSETS.vortexKeychainBack}
                    alt="Llavero QR Vortex ID dorso"
                    className="h-full w-full object-cover"
                  />
                  <span
                    aria-hidden="true"
                    className={`pointer-events-none absolute inset-y-0 -left-1/2 w-1/2 bg-gradient-to-r from-transparent via-white/40 to-transparent ${
                      isSpeaking ? "spatial-holo-sweep-fast" : "spatial-holo-sweep"
                    }`}
                  />
                </div>
              </div>
            </div>

            {/* Crisp tiny tap-to-zoom indicator icon */}
            <span
              aria-hidden="true"
              className="pointer-events-none absolute right-2.5 bottom-1.5 flex h-5 w-5 items-center justify-center rounded-full border border-[#38BDF8]/75 bg-[#060B14]/92 text-[#7DD3FC] shadow-md"
            >
              <Maximize2 className="h-2.5 w-2.5" />
            </span>
          </button>
        </div>
      ) : (
        <div className="relative overflow-hidden border-t border-[#1E3A5F]/70 bg-[#040914] px-4 py-2.5">
          {/* Deep-space nebula glow (cyan core + subtle crimson SOS accent) */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_24%_50%,rgba(6,182,212,0.22),transparent_60%),radial-gradient(ellipse_at_82%_20%,rgba(225,29,72,0.13),transparent_52%),linear-gradient(180deg,rgba(8,18,34,0.88)_0%,rgba(3,7,15,0.98)_100%)]"
          />

          {/* Twinkling pinpoint starlight field */}
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
            {STARS.map((star, idx) => (
              <span
                key={idx}
                className={`spatial-twinkle absolute rounded-full ${star.size} ${star.color}`}
                style={{
                  top: star.top,
                  left: star.left,
                  animationDelay: star.delay,
                  animationDuration: isSpeaking ? "1.3s" : "2.8s",
                }}
              />
            ))}
          </div>

          {/* Dynamic speech-reactive aura sweep */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-[22%] h-28 w-28 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#06B6D4]/30 blur-2xl transition-opacity duration-150"
            style={{
              opacity: auraOpacity,
              transform: `translate(-50%, -50%) scale(${isSpeaking ? 1.12 + ampLevel * 0.35 : 0.92})`,
            }}
          />
          <div
            aria-hidden="true"
            className={`pointer-events-none absolute top-1/2 left-[26%] h-20 w-20 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#E11D48]/25 blur-2xl transition-opacity duration-200 ${
              isSpeaking ? "opacity-80" : "opacity-30"
            }`}
          />

          <div className="relative z-10 flex items-center justify-between gap-3">
            {/* Enlarged Floating Orbital Keychain Button (tap to open full HD modal) */}
            <button
              type="button"
              onClick={openModal}
              aria-label="Ampliar llavero QR Vortex ID en alta resolución"
              className="group relative flex h-[144px] w-[132px] shrink-0 cursor-pointer items-center justify-center focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#38BDF8]"
            >
              {/* Outer tilted holographic orbital ring */}
              <span
                aria-hidden="true"
                className={`pointer-events-none absolute h-[124px] w-[124px] rounded-full border border-dashed ${
                  isSpeaking
                    ? "spatial-orbit-primary-fast border-[#67E8F9]/90 shadow-[0_0_16px_rgba(56,189,248,0.65)]"
                    : "spatial-orbit-primary border-[#38BDF8]/55 shadow-[0_0_10px_rgba(6,182,212,0.3)]"
                }`}
              />

              {/* Secondary counter-rotating spatial gyroscope ring */}
              <span
                aria-hidden="true"
                className={`pointer-events-none absolute h-[136px] w-[136px] rounded-full border ${
                  isSpeaking
                    ? "spatial-orbit-secondary-fast border-[#FDA4AF]/75"
                    : "spatial-orbit-secondary border-[#38BDF8]/30"
                }`}
              />

              {/* Vertical fine energy meridian ring */}
              <span
                aria-hidden="true"
                className={`pointer-events-none absolute h-[122px] w-[122px] rounded-full border border-[#0EA5E9]/25 ${
                  isSpeaking ? "spatial-orbit-vertical opacity-90" : "spatial-orbit-vertical opacity-45"
                }`}
              />

              {/* Floating 3D Keychain Body */}
              <div
                className={`spatial-perspective transition-transform duration-150 ${
                  isSpeaking ? "spatial-float-speaking" : "spatial-float"
                }`}
                style={{
                  scale: String(activeScale),
                }}
              >
                <div
                  className="spatial-card-3d relative h-[132px] w-[86px]"
                  style={{
                    transform: showBack ? "rotateY(180deg)" : "rotateY(0deg)",
                  }}
                >
                  {/* FRONT FACE: Crisp QR SOS Keychain */}
                  <div
                    className={`spatial-face absolute inset-0 overflow-hidden rounded-[11px] border bg-[#050A14] ${
                      isSpeaking
                        ? "border-[#67E8F9] shadow-[0_0_24px_rgba(56,189,248,0.68),0_0_8px_rgba(244,63,94,0.38)]"
                        : "border-[#38BDF8]/75 shadow-[0_10px_24px_rgba(0,0,0,0.65),0_0_16px_rgba(6,182,212,0.38)]"
                    }`}
                  >
                    <img
                      src={ASSETS.vortexKeychainFront}
                      alt="Llavero QR Vortex ID frente"
                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.04]"
                    />
                    <span
                      aria-hidden="true"
                      className={`pointer-events-none absolute inset-y-0 -left-1/2 w-1/2 bg-gradient-to-r from-transparent via-white/40 to-transparent ${
                        isSpeaking ? "spatial-holo-sweep-fast" : "spatial-holo-sweep"
                      }`}
                    />
                  </div>

                  {/* BACK FACE: Vortex ID Shield & 4 SOS Icons */}
                  <div
                    className={`spatial-face spatial-face-back absolute inset-0 overflow-hidden rounded-[11px] border bg-[#050A14] ${
                      isSpeaking
                        ? "border-[#67E8F9] shadow-[0_0_24px_rgba(56,189,248,0.68),0_0_8px_rgba(244,63,94,0.38)]"
                        : "border-[#38BDF8]/75 shadow-[0_10px_24px_rgba(0,0,0,0.65),0_0_16px_rgba(6,182,212,0.38)]"
                    }`}
                  >
                    <img
                      src={ASSETS.vortexKeychainBack}
                      alt="Llavero QR Vortex ID dorso"
                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.04]"
                    />
                    <span
                      aria-hidden="true"
                      className={`pointer-events-none absolute inset-y-0 -left-1/2 w-1/2 bg-gradient-to-r from-transparent via-white/40 to-transparent ${
                        isSpeaking ? "spatial-holo-sweep-fast" : "spatial-holo-sweep"
                      }`}
                    />
                  </div>
                </div>
              </div>

              {/* Subtle soft reflection floor directly beneath floating keychain */}
              <span
                aria-hidden="true"
                className="spatial-aura pointer-events-none absolute bottom-1 h-2 w-12 rounded-full bg-[#38BDF8]/45 blur-md"
              />
            </button>

            {/* Clean concise info & tactile actions */}
            <div className="flex min-w-0 flex-1 flex-col justify-center gap-1.5">
              <div>
                <p className="font-display text-sm leading-tight font-semibold tracking-tight text-white">
                  Llavero QR <span className="text-[#38BDF8]">Vortex ID</span>
                </p>
                <p className="mt-0.5 text-[11px] leading-snug text-[#CBD5E1]">
                  {isSpeaking
                    ? `${speakerName} te está mostrando tu escudo físico en vivo`
                    : showBack
                      ? "Dorso metálico · Salud, ubicación, contacto y asistencia"
                      : "Frente con QR SOS · Un escaneo puede salvar una vida"}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-0.5">
                <button
                  type="button"
                  onClick={() => setShowBack((prev) => !prev)}
                  className="inline-flex min-h-[32px] cursor-pointer items-center gap-1.5 rounded-md border border-[#1E3A5F] bg-[#0B172A]/90 px-2.5 text-[11px] font-medium whitespace-nowrap text-[#BAE6FD] transition-colors hover:border-[#38BDF8] hover:text-white"
                >
                  <RotateCw className="h-3 w-3" />
                  <span>{showBack ? "Ver QR" : "Ver dorso"}</span>
                </button>

                <button
                  type="button"
                  onClick={openModal}
                  className="inline-flex min-h-[32px] cursor-pointer items-center gap-1.5 rounded-md border border-[#38BDF8]/55 bg-[#0891B2]/25 px-2.5 text-[11px] font-semibold whitespace-nowrap text-[#E0F2FE] transition-colors hover:bg-[#0891B2] hover:text-white"
                >
                  <Maximize2 className="h-3 w-3" />
                  <span>Ampliar HD</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Full-HD Double-Sided Spatial Lightbox Modal */}
      {modalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Vista en alta resolución del llavero QR Vortex ID"
          onClick={() => setModalOpen(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#02060E]/88 p-4 backdrop-blur-md"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="spatial-modal-in relative w-full max-w-[740px] overflow-hidden rounded-2xl border border-[#1E3A5F] bg-[#060D1A] shadow-[0_24px_80px_rgba(0,0,0,0.85),0_0_40px_rgba(6,182,212,0.2)]"
          >
            {/* Ambient cosmos glow inside modal */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_28%_45%,rgba(6,182,212,0.2),transparent_55%),radial-gradient(ellipse_at_75%_55%,rgba(225,29,72,0.12),transparent_52%)]"
            />

            <div className="relative z-10 flex items-center justify-between gap-3 border-b border-[#1E2E47] px-5 py-3.5">
              <div>
                <h2 className="font-display text-base font-semibold text-white">
                  Llavero físico <span className="text-[#38BDF8]">Vortex ID SOS</span>
                </h2>
                <p className="text-xs text-[#94A3B8]">
                  Incluido de regalo al sostener la red · Funciona aunque tu celular no tenga batería
                </p>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="Cerrar vista ampliada"
                className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-[#243652] bg-[#0E182B] text-[#CBD5E1] transition-colors hover:border-[#38BDF8] hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Desktop / Tablet: Both sides razor sharp side-by-side */}
            <div className="relative z-10 hidden items-center justify-center gap-8 px-6 py-7 sm:flex">
              <figure className="flex flex-col items-center gap-2.5">
                <div className="spatial-float relative w-[240px] overflow-hidden rounded-2xl border border-[#38BDF8]/70 bg-[#050A14] shadow-[0_18px_40px_rgba(0,0,0,0.75),0_0_26px_rgba(6,182,212,0.3)] md:w-[270px]">
                  <img
                    src={ASSETS.vortexKeychainFront}
                    alt="Frente del llavero QR Vortex ID SOS"
                    className="h-auto w-full object-contain"
                  />
                  <span
                    aria-hidden="true"
                    className="spatial-holo-sweep pointer-events-none absolute inset-y-0 -left-1/2 w-1/2 bg-gradient-to-r from-transparent via-white/30 to-transparent"
                  />
                </div>
                <figcaption className="text-xs font-medium text-[#BAE6FD]">
                  Frente · Código QR SOS
                </figcaption>
              </figure>

              <figure className="flex flex-col items-center gap-2.5">
                <div
                  className="spatial-float relative w-[240px] overflow-hidden rounded-2xl border border-[#38BDF8]/70 bg-[#050A14] shadow-[0_18px_40px_rgba(0,0,0,0.75),0_0_26px_rgba(225,29,72,0.22)] md:w-[270px]"
                  style={{ animationDelay: "1.4s" }}
                >
                  <img
                    src={ASSETS.vortexKeychainBack}
                    alt="Dorso del llavero metálico Vortex ID"
                    className="h-auto w-full object-contain"
                  />
                  <span
                    aria-hidden="true"
                    className="spatial-holo-sweep pointer-events-none absolute inset-y-0 -left-1/2 w-1/2 bg-gradient-to-r from-transparent via-white/30 to-transparent"
                    style={{ animationDelay: "1.8s" }}
                  />
                </div>
                <figcaption className="text-xs font-medium text-[#BAE6FD]">
                  Dorso · Escudo y funciones
                </figcaption>
              </figure>
            </div>

            {/* Mobile: Large interactive 3D flippable card */}
            <div className="relative z-10 flex flex-col items-center gap-4 px-5 py-6 sm:hidden">
              <div className="spatial-perspective">
                <button
                  type="button"
                  onClick={() => setModalShowBack((prev) => !prev)}
                  aria-label="Girar llavero para ver la otra cara"
                  className="spatial-card-3d relative block h-[370px] w-[240px] cursor-pointer"
                  style={{
                    transform: modalShowBack ? "rotateY(180deg)" : "rotateY(0deg)",
                  }}
                >
                  <div className="spatial-face absolute inset-0 overflow-hidden rounded-2xl border border-[#38BDF8]/75 bg-[#050A14] shadow-[0_16px_38px_rgba(0,0,0,0.8),0_0_28px_rgba(6,182,212,0.35)]">
                    <img
                      src={ASSETS.vortexKeychainFront}
                      alt="Frente del llavero QR Vortex ID SOS"
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <div className="spatial-face spatial-face-back absolute inset-0 overflow-hidden rounded-2xl border border-[#38BDF8]/75 bg-[#050A14] shadow-[0_16px_38px_rgba(0,0,0,0.8),0_0_28px_rgba(225,29,72,0.28)]">
                    <img
                      src={ASSETS.vortexKeychainBack}
                      alt="Dorso del llavero metálico Vortex ID"
                      className="h-full w-full object-cover"
                    />
                  </div>
                </button>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setModalShowBack(false)}
                  className={`min-h-[36px] cursor-pointer rounded-md border px-3.5 text-xs font-semibold transition-colors ${
                    !modalShowBack
                      ? "border-[#38BDF8] bg-[#0891B2]/30 text-white"
                      : "border-[#243652] bg-[#0B172A] text-[#94A3B8]"
                  }`}
                >
                  Frente QR
                </button>
                <button
                  type="button"
                  onClick={() => setModalShowBack(true)}
                  className={`min-h-[36px] cursor-pointer rounded-md border px-3.5 text-xs font-semibold transition-colors ${
                    modalShowBack
                      ? "border-[#38BDF8] bg-[#0891B2]/30 text-white"
                      : "border-[#243652] bg-[#0B172A] text-[#94A3B8]"
                  }`}
                >
                  Dorso escudo
                </button>
              </div>
            </div>

            <div className="relative z-10 flex flex-wrap items-center justify-between gap-3 border-t border-[#1E2E47] bg-[#050B16] px-5 py-3">
              <p className="text-xs text-[#94A3B8]">
                Tocá fuera o pulsá <span className="font-medium text-[#CBD5E1]">Cerrar</span> para volver
              </p>
              <a
                href={VORTEX_APP_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[#38BDF8]/60 bg-[#0891B2] px-4 text-xs font-semibold whitespace-nowrap text-white transition-colors hover:bg-[#0E7490]"
              >
                <span>Entrar a Vortex ID</span>
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
