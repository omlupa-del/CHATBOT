import React, { useState } from "react";
import {
  QrCode,
  HeartPulse,
  MapPin,
  PhoneCall,
  ShieldCheck,
  MessageSquare,
  RotateCcw,
} from "lucide-react";
import { ASSETS, PRESENTERS, type PersonaId } from "../types/presenter";
import type { VoiceAudioEngine } from "../lib/audioEngine";

type SimTab = "scan" | "profiles" | "privacy";
type ProfileKey = "diario" | "mayor" | "deportista" | "nino";

interface InteractiveSimulatorProps {
  persona: PersonaId;
  audioEngineRef: React.RefObject<VoiceAudioEngine | null>;
  onExplainMode: (prompt: string) => void;
}

const PROFILE_PRESETS: Record<
  ProfileKey,
  {
    label: string;
    name: string;
    blood: string;
    alert: string;
    medication: string;
    contact: string;
    instruction: string;
  }
> = {
  diario: {
    label: "Uso diario",
    name: "Carlos Méndez",
    blood: "O+",
    alert: "Alergia severa a la penicilina",
    medication: "Ninguna permanente",
    contact: "Ana Méndez (Esposa)",
    instruction: "Notificar alergia antes de administrar antibióticos.",
  },
  mayor: {
    label: "Adulto mayor",
    name: "Rosa Herrera",
    blood: "A+",
    alert: "Hipertensión y diabetes tipo 2",
    medication: "Metformina · Losartán",
    contact: "Luis Herrera (Hijo)",
    instruction: "En caso de desorientación llamar de inmediato al contacto familiar.",
  },
  deportista: {
    label: "Deportista",
    name: "Mateo Silva",
    blood: "B-",
    alert: "Asma inducida por esfuerzo",
    medication: "Inhalador en mochila lateral",
    contact: "Elena Silva (Hermana)",
    instruction: "Verificar respiración y asistir con inhalador si está consciente.",
  },
  nino: {
    label: "Niños",
    name: "Sofía Torres",
    blood: "O-",
    alert: "Alergia a frutos secos",
    medication: "Autoinyector de emergencia",
    contact: "Paula Torres (Madre)",
    instruction: "Contactar de inmediato a madre o tutor escolar autorizado.",
  },
};

export function InteractiveSimulator({
  persona,
  audioEngineRef,
  onExplainMode,
}: InteractiveSimulatorProps) {
  const [tab, setTab] = useState<SimTab>("scan");
  const [scanned, setScanned] = useState(false);
  const [profileKey, setProfileKey] = useState<ProfileKey>("diario");
  const [visibility, setVisibility] = useState({
    blood: true,
    alert: true,
    medication: true,
    contact: true,
    location: true,
  });

  const presenterName = PRESENTERS[persona].name;
  const activeProfile = PROFILE_PRESETS[profileKey];

  const handleScan = () => {
    audioEngineRef.current?.playScanChime();
    setScanned(true);
  };

  const explainPromptMap: Record<SimTab, string> = {
    scan: "Explica paso a paso qué sucede en el teléfono de un rescatista o familiar en el instante en que escanea el código QR de Vortex ID.",
    profiles: `Explica cómo Vortex ID protege específicamente a un perfil de tipo ${activeProfile.label.toLowerCase()} y por qué tener sus datos médicos visibles ayuda en una emergencia.`,
    privacy:
      "Explica cómo el usuario controla la privacidad en Vortex ID eligiendo exactamente qué datos de salud y contacto se muestran al escanear el código QR.",
  };

  return (
    <section
      id="demostracion"
      className="border-t border-b border-[#1E2E47] bg-[#08101E] py-16 lg:py-24"
    >
      <div className="mx-auto max-w-[1280px] px-5 sm:px-8">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div className="max-w-xl">
            <p className="text-xs font-medium text-[#38BDF8]">Demostración interactiva</p>
            <h2
              className="mt-2 font-display font-semibold tracking-tight text-white"
              style={{
                fontSize: "clamp(1.75rem, 3vw, 2.5rem)",
                lineHeight: 1.12,
                textWrap: "balance",
              }}
            >
              Experimenta lo que ocurre al escanear Vortex ID
            </h2>
          </div>

          <div
            role="tablist"
            aria-label="Seleccionar escenario de simulación"
            className="flex flex-wrap gap-1 rounded-lg bg-[#050A12] p-1"
          >
            {(
              [
                { id: "scan", label: "Escanear QR" },
                { id: "profiles", label: "Por usuario" },
                { id: "privacy", label: "Privacidad" },
              ] as const
            ).map((item) => {
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  role="tab"
                  aria-selected={active}
                  onClick={() => setTab(item.id)}
                  className={`cursor-pointer rounded-md px-3.5 py-2 text-xs font-medium whitespace-nowrap transition-colors ${
                    active
                      ? "bg-[#152238] text-white"
                      : "text-[#94A3B8] hover:text-white"
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="mt-8 grid grid-cols-1 overflow-hidden rounded-2xl border border-[#1E2E47] bg-[#0B1424] lg:grid-cols-12">
          {/* Interactive Visual Preview */}
          <div className="flex min-h-[340px] flex-col items-center justify-center bg-[#060B14] p-6 sm:p-10 lg:col-span-7">
            {tab === "scan" && !scanned && (
              <div className="flex flex-col items-center text-center">
                <div className="relative flex h-56 w-56 items-center justify-center overflow-hidden rounded-2xl border border-[#1E2E47] bg-[#0B1424] p-3">
                  <img
                    src={ASSETS.vortexKeychain}
                    alt="Código QR frontal del llavero inteligente Vortex ID"
                    referrerPolicy="no-referrer"
                    className="h-full w-full rounded-xl object-cover object-left"
                  />
                  {/* Subtle scanner sweep line */}
                  <div
                    aria-hidden="true"
                    className="qr-scan-line pointer-events-none absolute inset-x-4 top-4 h-0.5 bg-[#38BDF8] shadow-[0_0_12px_rgba(56,189,248,0.85)]"
                  />
                </div>
                <p className="mt-4 text-xs text-[#94A3B8]">
                  Pulsa el botón para simular el escaneo desde cualquier cámara móvil
                </p>
                <button
                  type="button"
                  onClick={handleScan}
                  className="mt-4 flex min-h-[44px] cursor-pointer items-center gap-2 rounded-lg bg-[#0891B2] px-5 py-2.5 text-sm font-semibold whitespace-nowrap text-white transition-colors hover:bg-[#0E7490]"
                >
                  <QrCode className="h-4 w-4" />
                  <span>Simular escaneo QR</span>
                </button>
              </div>
            )}

            {(tab !== "scan" || scanned) && (
              <div className="w-full max-w-md space-y-4">
                {tab === "profiles" && (
                  <div className="grid grid-cols-2 gap-1 rounded-lg bg-[#0B1424] p-1 sm:grid-cols-4">
                    {(Object.keys(PROFILE_PRESETS) as ProfileKey[]).map((key) => (
                      <button
                        key={key}
                        type="button"
                        onClick={() => setProfileKey(key)}
                        className={`cursor-pointer rounded-md px-2.5 py-2 text-xs font-medium whitespace-nowrap transition-colors ${
                          profileKey === key
                            ? "bg-[#192B45] text-white"
                            : "text-[#94A3B8] hover:text-white"
                        }`}
                      >
                        {PROFILE_PRESETS[key].label}
                      </button>
                    ))}
                  </div>
                )}

                {tab === "privacy" && (
                  <div className="flex flex-wrap gap-3 rounded-xl border border-[#1E2E47] bg-[#0B1424] p-4 text-xs text-[#E2E8F0]">
                    {(
                      [
                        { key: "blood", label: "Tipo de sangre" },
                        { key: "alert", label: "Alergias / condiciones" },
                        { key: "medication", label: "Medicación" },
                        { key: "contact", label: "Contacto SOS" },
                        { key: "location", label: "Ubicación" },
                      ] as const
                    ).map((opt) => (
                      <label key={opt.key} className="flex cursor-pointer items-center gap-2">
                        <input
                          type="checkbox"
                          checked={visibility[opt.key]}
                          onChange={(e) =>
                            setVisibility((prev) => ({ ...prev, [opt.key]: e.target.checked }))
                          }
                          className="h-3.5 w-3.5 accent-[#06B6D4]"
                        />
                        <span>{opt.label}</span>
                      </label>
                    ))}
                  </div>
                )}

                {/* Emergency SOS Preview Card (example data clearly labeled as sample) */}
                <div className="overflow-hidden rounded-2xl border border-[#243652] bg-[#0B1424]">
                  <div className="flex items-center justify-between border-b border-[#192840] bg-[#4C0519]/45 px-5 py-3">
                    <div className="flex items-center gap-2 text-xs font-semibold text-[#FECDD3]">
                      <HeartPulse className="h-4 w-4 text-[#FB7185]" />
                      <span>Ficha SOS de ejemplo · Vortex ID</span>
                    </div>
                    {tab === "scan" && (
                      <button
                        type="button"
                        onClick={() => setScanned(false)}
                        className="flex cursor-pointer items-center gap-1 text-[11px] text-[#FECDD3] hover:text-white"
                      >
                        <RotateCcw className="h-3 w-3" />
                        <span>Volver</span>
                      </button>
                    )}
                  </div>

                  <div className="space-y-3 p-5 text-sm">
                    <div className="flex items-baseline justify-between border-b border-[#192840] pb-3">
                      <div>
                        <p className="font-display text-lg font-semibold text-white">
                          {activeProfile.name}
                        </p>
                        <p className="text-xs text-[#94A3B8]">Perfil: {activeProfile.label}</p>
                      </div>
                      {visibility.blood && (
                        <span className="font-mono text-lg font-semibold text-[#FB7185] tabular-nums">
                          {activeProfile.blood}
                        </span>
                      )}
                    </div>

                    {visibility.alert && (
                      <div className="flex items-start justify-between gap-4">
                        <span className="text-xs text-[#94A3B8]">Alerta médica</span>
                        <span className="text-right text-xs font-medium text-[#FECDD3]">
                          {activeProfile.alert}
                        </span>
                      </div>
                    )}

                    {visibility.medication && (
                      <div className="flex items-start justify-between gap-4">
                        <span className="text-xs text-[#94A3B8]">Medicación</span>
                        <span className="text-right text-xs text-[#E2E8F0]">
                          {activeProfile.medication}
                        </span>
                      </div>
                    )}

                    {visibility.contact && (
                      <div className="flex items-start justify-between gap-4">
                        <span className="inline-flex items-center gap-1 text-xs text-[#94A3B8]">
                          <PhoneCall className="h-3 w-3 text-[#38BDF8]" />
                          Contacto SOS
                        </span>
                        <span className="text-right text-xs font-medium text-[#7DD3FC]">
                          {activeProfile.contact}
                        </span>
                      </div>
                    )}

                    {visibility.location && (
                      <div className="flex items-start justify-between gap-4">
                        <span className="inline-flex items-center gap-1 text-xs text-[#94A3B8]">
                          <MapPin className="h-3 w-3 text-[#38BDF8]" />
                          Ubicación
                        </span>
                        <span className="text-right font-mono text-xs text-[#CBD5E1]">
                          Lista para enviar al familiar
                        </span>
                      </div>
                    )}

                    <div className="flex items-start gap-2 border-t border-[#192840] pt-3 text-xs text-[#B4C0D3]">
                      <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#38BDF8]" />
                      <span>{activeProfile.instruction}</span>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Right Explanation Column */}
          <div className="flex flex-col justify-between border-t border-[#1E2E47] p-6 sm:p-8 lg:col-span-5 lg:border-t-0 lg:border-l">
            <div>
              <p className="text-xs font-medium text-[#38BDF8]">
                {tab === "scan"
                  ? "Acceso en segundos"
                  : tab === "profiles"
                    ? "Adaptado a cada persona"
                    : "Privacidad bajo tu control"}
              </p>
              <h3 className="mt-2 font-display text-2xl font-semibold tracking-tight text-white">
                {tab === "scan"
                  ? "Sin aplicaciones ni desbloqueos"
                  : tab === "profiles"
                    ? "Un solo sistema para toda la familia"
                    : "Tú decides qué datos mostrar"}
              </h3>
              <p className="mt-3 text-sm leading-relaxed text-[#B4C0D3]">
                {tab === "scan"
                  ? "Cualquier persona que auxilie abre la cámara de su teléfono, apunta al QR de Vortex ID y ve inmediatamente la información crítica para actuar rápido."
                  : tab === "profiles"
                    ? "Desde alergias alimentarias en niños hasta medicación crónica en adultos mayores o incidentes deportivos: cada perfil se edita cuando lo necesites sin cambiar el llavero."
                    : "Marca o desmarca los campos que deseas mantener visibles. Actualiza tus contactos o datos médicos en cualquier momento y la información queda lista al instante."}
              </p>
            </div>

            <div className="mt-8 border-t border-[#192840] pt-5">
              <button
                type="button"
                onClick={() => onExplainMode(explainPromptMap[tab])}
                className="flex min-h-[44px] w-full cursor-pointer items-center justify-center gap-2 rounded-lg border border-[#38BDF8]/60 bg-[#0891B2]/15 px-4 py-2.5 text-sm font-medium whitespace-nowrap text-[#7DD3FC] transition-colors hover:bg-[#0891B2] hover:text-white"
              >
                <MessageSquare className="h-4 w-4" />
                <span>Que {presenterName} me lo explique por voz</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
