import { useState } from "react";
import { ArrowUpRight, MessageSquare, HeartPulse, MapPin, PhoneCall, ShieldCheck } from "lucide-react";
import { ASSETS, PRESENTERS, type PersonaId } from "../types/presenter";

interface BenefitsGridProps {
  persona: PersonaId;
  onAskAboutBenefit: (question: string) => void;
}

const PILLARS = [
  {
    index: "01",
    title: "Salud",
    icon: HeartPulse,
    accentClass: "text-[#FB7185]",
    desc: "Muestra tipo de sangre, alergias graves, enfermedades crónicas, medicamentos actuales y cobertura médica en segundos.",
    prompt:
      "¿Qué información médica muestra la sección Salud de Vortex ID y por qué es vital en una emergencia?",
  },
  {
    index: "02",
    title: "Ubicación",
    icon: MapPin,
    accentClass: "text-[#38BDF8]",
    desc: "Permite registrar y compartir el punto exacto donde se realizó el escaneo para orientar a familiares o rescatistas.",
    prompt:
      "Explícame cómo funciona el pilar de Ubicación de Vortex ID cuando alguien escanea el código QR.",
  },
  {
    index: "03",
    title: "Contacto",
    icon: PhoneCall,
    accentClass: "text-[#38BDF8]",
    desc: "Botones de llamada o mensaje directo a familiares y contactos de emergencia sin desbloquear el móvil de la persona.",
    prompt:
      "¿Cómo ayuda Vortex ID a contactar rápidamente a la familia si el teléfono de la persona está bloqueado o sin batería?",
  },
  {
    index: "04",
    title: "Asistencia",
    icon: ShieldCheck,
    accentClass: "text-[#38BDF8]",
    desc: "Orientación clara e inmediata para primeros auxilios y personal de rescate durante los primeros minutos críticos.",
    prompt:
      "Cuéntame cómo funciona el pilar de Asistencia en Vortex ID para ayudar durante los primeros minutos de una emergencia.",
  },
];

export function BenefitsGrid({ persona, onAskAboutBenefit }: BenefitsGridProps) {
  const [imgErrors, setImgErrors] = useState<Record<string, boolean>>({});
  const presenterName = PRESENTERS[persona].name;

  return (
    <section
      id="beneficios"
      className="mx-auto max-w-[1280px] px-5 py-16 sm:px-8 lg:py-24"
    >
      <div className="flex flex-col justify-between gap-4 border-b border-[#1E2E47] pb-8 md:flex-row md:items-end">
        <div className="max-w-2xl">
          <p className="text-xs font-medium text-[#38BDF8]">Tecnología que protege</p>
          <h2
            className="mt-2 font-display font-semibold tracking-tight text-white"
            style={{
              fontSize: "clamp(1.75rem, 3vw, 2.5rem)",
              lineHeight: 1.12,
              textWrap: "balance",
            }}
          >
            Tu identidad de emergencia en un solo llavero con código QR
          </h2>
        </div>
        <p className="max-w-sm text-sm leading-relaxed text-[#94A3B8]">
          Pulsa en cualquiera de los 4 pilares para pedirle a {presenterName} una explicación por
          voz con situaciones reales.
        </p>
      </div>

      {/* Asymmetric Showcase featuring the USER'S REAL Vortex ID Keychain Photo + Official Logo */}
      <div className="mt-10 grid grid-cols-1 items-stretch gap-6 lg:grid-cols-12">
        <article className="flex flex-col overflow-hidden rounded-2xl border border-[#1E2E47] bg-[#0B1424] lg:col-span-8">
          <div className="relative aspect-[3/2] w-full overflow-hidden bg-[#050A12]">
            {!imgErrors.keychain ? (
              <img
                src={ASSETS.vortexKeychain}
                alt="Llavero inteligente Vortex ID mostrando el código QR SOS frontal y los cuatro pilares Salud, Ubicación, Contacto y Asistencia en el reverso"
                referrerPolicy="no-referrer"
                onError={() => setImgErrors((p) => ({ ...p, keychain: true }))}
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center bg-[#0A1220] text-sm text-[#94A3B8]">
                Llavero inteligente Vortex ID
              </div>
            )}
          </div>
          <div className="flex flex-1 flex-col justify-between gap-4 p-6 sm:flex-row sm:items-end sm:p-7">
            <div>
              <h3 className="font-display text-xl font-semibold tracking-tight text-white">
                Doble cara: acceso QR frontal y guía SOS en el reverso
              </h3>
              <p className="mt-2 max-w-[56ch] text-sm leading-relaxed text-[#B4C0D3]">
                El frente integra el código QR de alta visibilidad con la frase «Un escaneo puede
                salvar una vida». El reverso resume los cuatro módulos de respuesta: Salud,
                Ubicación, Contacto y Asistencia.
              </p>
            </div>
            <button
              type="button"
              onClick={() =>
                onAskAboutBenefit(
                  "Describe el diseño físico del llavero Vortex ID, qué trae al frente y qué trae atrás, y por qué facilita el escaneo rápido."
                )
              }
              className="flex shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap text-xs font-medium text-[#38BDF8] transition-colors hover:text-[#7DD3FC]"
            >
              <MessageSquare className="h-3.5 w-3.5" />
              <span>Escuchar sobre el diseño</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </article>

        <article className="flex flex-col justify-between overflow-hidden rounded-2xl border border-[#1E2E47] bg-[#0B1424] lg:col-span-4">
          <div className="relative flex aspect-square w-full items-center justify-center overflow-hidden bg-[#060C18] p-4">
            {!imgErrors.logo ? (
              <img
                src={ASSETS.vortexLogo}
                alt="Escudo oficial de Vortex ID Emergency Health & SOS Identity System"
                referrerPolicy="no-referrer"
                onError={() => setImgErrors((p) => ({ ...p, logo: true }))}
                className="h-full w-full rounded-xl object-contain"
              />
            ) : (
              <div className="text-center font-display text-xl font-bold text-white">
                VORTEX ID
              </div>
            )}
          </div>
          <div className="border-t border-[#192840] p-6">
            <h3 className="font-display text-lg font-semibold text-white">
              Listo cuando no puedes hablar
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-[#94A3B8]">
              En un accidente o emergencia médica, tu llavero comunica lo esencial al instante
              aunque tu móvil esté bloqueado o sin batería.
            </p>
            <button
              type="button"
              onClick={() =>
                onAskAboutBenefit(
                  "¿Por qué un llavero QR como Vortex ID marca la diferencia en una emergencia cuando la persona no puede comunicarse?"
                )
              }
              className="mt-5 flex cursor-pointer items-center gap-1.5 text-xs font-medium text-[#38BDF8] transition-colors hover:text-[#7DD3FC]"
            >
              <MessageSquare className="h-3.5 w-3.5" />
              <span>Preguntar a {presenterName}</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </article>
      </div>

      {/* 4 Core Pillars Grid matching the exact back of the Vortex ID keychain */}
      <div className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {PILLARS.map((pillar) => {
          const Icon = pillar.icon;
          return (
            <article
              key={pillar.title}
              className="flex flex-col justify-between rounded-2xl border border-[#1E2E47] bg-[#0B1424] p-6"
            >
              <div>
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs text-[#7D8EA8] tabular-nums">
                    {pillar.index}.
                  </span>
                  <Icon className={`h-5 w-5 ${pillar.accentClass}`} />
                </div>
                <h3 className="mt-4 font-display text-xl font-semibold tracking-tight text-white">
                  {pillar.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#94A3B8]">{pillar.desc}</p>
              </div>
              <button
                type="button"
                onClick={() => onAskAboutBenefit(pillar.prompt)}
                className="mt-6 flex cursor-pointer items-center gap-1.5 border-t border-[#192840] pt-4 text-xs font-medium text-[#38BDF8] transition-colors hover:text-[#7DD3FC]"
              >
                <span>Preguntar a {presenterName}</span>
                <ArrowUpRight className="h-3.5 w-3.5" />
              </button>
            </article>
          );
        })}
      </div>
    </section>
  );
}
