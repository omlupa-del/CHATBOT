import React, { useState } from "react";
import {
  QrCode,
  HeartPulse,
  MapPin,
  PhoneCall,
  ShieldCheck,
  MessageSquare,
  RotateCcw,
  Lock,
  CheckCircle2,
  ExternalLink,
  BadgeCheck,
} from "lucide-react";
import { ASSETS, PRESENTERS, VORTEX_APP_URL, type PersonaId } from "../types/presenter";
import type { VoiceAudioEngine } from "../lib/audioEngine";

type SimTab = "scan" | "profiles" | "pin";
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
  const [demoPin, setDemoPin] = useState("");
  const [pinConfirmed, setPinConfirmed] = useState(false);
  const [pinError, setPinError] = useState<string | null>(null);

  const presenterName = PRESENTERS[persona].name;
  const activeProfile = PROFILE_PRESETS[profileKey];

  const handleScan = () => {
    audioEngineRef.current?.playScanChime();
    setScanned(true);
  };

  const handleDemoPinSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (demoPin.trim().length < 4) {
      setPinError("Ingresá un PIN de ejemplo de al menos 4 dígitos para probar.");
      setPinConfirmed(false);
      return;
    }
    setPinError(null);
    setPinConfirmed(true);
    audioEngineRef.current?.playScanChime();
  };

  const explainPromptMap: Record<SimTab, string> = {
    scan: "Explica paso a paso qué sucede en el celular de un rescatista o familiar en el instante en que escanea el llavero físico QR de Vortex ID.",
    profiles: `Explica cómo la membresía Vortex ID de $3.000 protege a un perfil de tipo ${activeProfile.label.toLowerCase()} con su historia clínica QR.`,
    pin: "Explica cómo el suscriptor carga sus datos en la aplicación Vortex ID, los confirma y utiliza su clave PIN personal para resguardar la confidencialidad.",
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
              Probá el escaneo QR y la protección por PIN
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
                { id: "pin", label: "Seguridad PIN" },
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
                  <div
                    aria-hidden="true"
                    className="qr-scan-line pointer-events-none absolute inset-x-4 top-4 h-0.5 bg-[#38BDF8] shadow-[0_0_12px_rgba(56,189,248,0.85)]"
                  />
                </div>
                <p className="mt-4 text-xs text-[#94A3B8]">
                  Pulsá el botón para simular cómo se abre tu historia clínica al escanear el QR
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

            {tab === "pin" && (
              <div className="w-full max-w-md rounded-2xl border border-[#243652] bg-[#0B1424] p-6">
                <div className="flex items-center gap-2.5 text-sm font-semibold text-white">
                  <Lock className="h-4 w-4 text-[#38BDF8]" />
                  <span>Confirmación confidencial con clave PIN</span>
                </div>
                <p className="mt-2 text-xs leading-relaxed text-[#94A3B8]">
                  Simulá el paso de seguridad de la app Vortex ID: el suscriptor carga su historia
                  clínica, la confirma y la protege con su clave PIN personal para que nadie más
                  pueda modificarla.
                </p>

                <form onSubmit={handleDemoPinSubmit} className="mt-5 space-y-3">
                  <label htmlFor="demo-pin" className="block text-xs font-medium text-[#CBD5E1]">
                    Clave PIN personal (ejemplo de 4 dígitos)
                  </label>
                  <div className="flex gap-2">
                    <input
                      id="demo-pin"
                      type="password"
                      inputMode="numeric"
                      maxLength={8}
                      value={demoPin}
                      onChange={(e) => {
                        setDemoPin(e.target.value);
                        setPinConfirmed(false);
                        setPinError(null);
                      }}
                      placeholder="••••"
                      className="min-h-[44px] flex-1 rounded-lg border border-[#243652] bg-[#060B14] px-3.5 font-mono text-base tracking-[0.3em] text-white placeholder:tracking-normal placeholder:text-[#64748B] focus:border-[#06B6D4] focus:outline-none"
                    />
                    <button
                      type="submit"
                      className="min-h-[44px] cursor-pointer rounded-lg bg-[#0891B2] px-4 text-xs font-semibold whitespace-nowrap text-white transition-colors hover:bg-[#0E7490]"
                    >
                      Confirmar datos
                    </button>
                  </div>
                </form>

                {pinError && <p className="mt-3 text-xs text-[#FDA4AF]">{pinError}</p>}

                {pinConfirmed && (
                  <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-[#06B6D4]/35 bg-[#083344]/50 p-3.5 text-xs text-[#A5F3FC]">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                    <span>
                      Historia clínica protegida y confirmada con tu PIN. Tu credencial QR y tu
                      llavero físico numerado ya están listos para usar.
                    </span>
                  </div>
                )}

                <div className="mt-5 border-t border-[#192840] pt-4 text-xs text-[#94A3B8]">
                  Para cargar tus datos reales ingresá en{" "}
                  <a
                    href={VORTEX_APP_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 font-medium text-[#7DD3FC] hover:text-white"
                  >
                    <span>proyectososvortexid.netlify.app</span>
                    <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
              </div>
            )}

            {((tab === "scan" && scanned) || tab === "profiles") && (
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
                    <div className="flex items-start justify-between gap-4 border-b border-[#192840] pb-3">
                      <div>
                        <div className="flex items-center gap-2">
                          <p className="font-display text-lg font-semibold text-white">
                            {activeProfile.name}
                          </p>
                          <span className="rounded bg-[#083344] px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[#67E8F9]">
                            ID OK
                          </span>
                        </div>
                        <p className="text-xs text-[#94A3B8]">
                          Perfil de ejemplo · {activeProfile.label} · Punta Alta
                        </p>
                      </div>
                      <div className="text-right">
                        <span className="font-mono text-lg font-semibold text-[#FB7185] tabular-nums">
                          {activeProfile.blood}
                        </span>
                        <p className="font-mono text-[10px] font-medium text-[#7DD3FC]">
                          VALIDADO
                        </p>
                      </div>
                    </div>

                    <div className="rounded-lg border border-[#1E3A5F] bg-[#081526] p-3 text-[11px] leading-relaxed text-[#CBD5E1]">
                      <span className="font-semibold text-white">Control de Identidad:</span> la
                      ficha real muestra la foto oficial y DNI del titular para confirmar que no
                      pertenezca a un tercero por robo o extravío.
                    </div>

                    <div className="grid grid-cols-1 gap-2 rounded-lg border border-[#1E2E47] bg-[#08101E] p-3 text-[11px] sm:grid-cols-2">
                      <div className="flex items-center gap-1.5 text-[#A5F3FC]">
                        <BadgeCheck className="h-3.5 w-3.5 shrink-0 text-[#38BDF8]" />
                        <span>Grupo {activeProfile.blood} con estudio</span>
                      </div>
                      <div className="flex items-center gap-1.5 text-[#A5F3FC]">
                        <BadgeCheck className="h-3.5 w-3.5 shrink-0 text-[#38BDF8]" />
                        <span>Donante INCUCAI confirmado</span>
                      </div>
                    </div>

                    <div className="flex items-start justify-between gap-4">
                      <span className="text-xs text-[#94A3B8]">Alerta médica</span>
                      <span className="text-right text-xs font-medium text-[#FECDD3]">
                        {activeProfile.alert}
                      </span>
                    </div>

                    <div className="flex items-start justify-between gap-4">
                      <span className="text-xs text-[#94A3B8]">Medicación</span>
                      <span className="text-right text-xs text-[#E2E8F0]">
                        {activeProfile.medication}
                      </span>
                    </div>

                    <div className="flex items-start justify-between gap-4">
                      <span className="inline-flex items-center gap-1 text-xs text-[#94A3B8]">
                        <PhoneCall className="h-3 w-3 text-[#38BDF8]" />
                        Contacto SOS
                      </span>
                      <span className="text-right text-xs font-medium text-[#7DD3FC]">
                        {activeProfile.contact}
                      </span>
                    </div>

                    <div className="flex items-start justify-between gap-4">
                      <span className="inline-flex items-center gap-1 text-xs text-[#94A3B8]">
                        <MapPin className="h-3 w-3 text-[#38BDF8]" />
                        Ubicación
                      </span>
                      <span className="text-right font-mono text-xs text-[#CBD5E1]">
                        GPS por WhatsApp listo
                      </span>
                    </div>

                    <div className="flex items-start gap-2 border-t border-[#192840] pt-3 text-xs text-[#B4C0D3]">
                      <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#38BDF8]" />
                      <span>
                        {activeProfile.instruction} En transfusión hospitalaria siempre rige la
                        prueba de compatibilidad del hospital.
                      </span>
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
                  ? "Acceso inmediato en emergencias"
                  : tab === "profiles"
                    ? "Adaptado a cada suscriptor"
                    : "Privacidad real en la app"}
              </p>
              <h3 className="mt-2 font-display text-2xl font-semibold tracking-tight text-white">
                {tab === "scan"
                  ? "Tu historia clínica a un solo escaneo"
                  : tab === "profiles"
                    ? "Protección para toda la familia"
                    : "Cargá, confirmá y protegé con PIN"}
              </h3>
              <p className="mt-3 text-sm leading-relaxed text-[#B4C0D3]">
                {tab === "scan"
                  ? "Cualquier persona o paramédico escanea el QR de tu llavero de regalo y accede al instante a los datos clave para asistirte rápido."
                  : tab === "profiles"
                    ? "Con tu membresía de $3.000 cargás tu información personalizada en la app según las necesidades de cada adulto mayor, niño o deportista."
                    : "La aplicación resguarda tu edición y acceso privado mediante tu propia clave PIN personal, cuidando la confidencialidad de toda tu historia clínica."}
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
