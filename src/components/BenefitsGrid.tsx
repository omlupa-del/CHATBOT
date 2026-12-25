import { useState } from "react";
import {
  ArrowUpRight,
  MessageSquare,
  HeartPulse,
  MapPin,
  PhoneCall,
  ShieldCheck,
  Lock,
  ExternalLink,
} from "lucide-react";
import { ASSETS, PRESENTERS, VORTEX_APP_URL, type PersonaId } from "../types/presenter";

interface BenefitsGridProps {
  persona: PersonaId;
  onAskAboutBenefit: (question: string) => void;
}

const PILLARS = [
  {
    index: "01",
    title: "Salud e Historia Clínica QR",
    icon: HeartPulse,
    accentClass: "text-[#FB7185]",
    desc: "Tu foto, grupo sanguíneo, alergias, medicación habitual y datos de auxilio listos en segundos al escanear tu llavero QR numerado.",
    prompt:
      "¿Qué datos de mi historia clínica se cargan en la ficha médica SOS de Vortex ID y por qué es vital tenerla en el llavero QR?",
  },
  {
    index: "02",
    title: "Ubicación y Farmacias 24h",
    icon: MapPin,
    accentClass: "text-[#38BDF8]",
    desc: "Farmacias de turno en Punta Alta con geolocalización en vivo y lectura por voz, más aviso GPS por WhatsApp a tus familiares.",
    prompt:
      "Contame cómo funcionan las farmacias de turno con geolocalización y voz en Punta Alta, y cómo envío mi ubicación GPS por WhatsApp.",
  },
  {
    index: "03",
    title: "Contacto y 107 / 911",
    icon: PhoneCall,
    accentClass: "text-[#38BDF8]",
    desc: "Llamadas en un toque al 107 (Ambulancia), 911 (Policía), Bomberos Voluntarios, Defensa Civil y a tus contactos familiares.",
    prompt:
      "¿Qué teléfonos de emergencia y hospitales puedo contactar directamente en un toque desde la app Vortex ID?",
  },
  {
    index: "04",
    title: "Seguridad PIN y Modo Viajero",
    icon: ShieldCheck,
    accentClass: "text-[#38BDF8]",
    desc: "Cargás y confirmás tus datos con tu propia clave PIN confidencial. Cuando salís de viaje, accedés a guardias y farmacias de todo el país.",
    prompt:
      "Explícame cómo protege mi privacidad la clave PIN en Vortex ID y para qué sirve el Modo Viajero cuando salgo de Punta Alta.",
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
          <p className="text-xs font-medium text-[#38BDF8]">
            Vortex ID · Punta Alta · Membresía Oficial
          </p>
          <h2
            className="mt-2 font-display font-semibold tracking-tight text-white"
            style={{
              fontSize: "clamp(1.75rem, 3vw, 2.5rem)",
              lineHeight: 1.12,
              textWrap: "balance",
            }}
          >
            Membresía de $3.000 con llavero QR de regalo
          </h2>
        </div>
        <a
          href={VORTEX_APP_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-[42px] shrink-0 items-center gap-2 rounded-lg border border-[#38BDF8]/50 bg-[#0891B2]/15 px-4 py-2 text-xs font-semibold whitespace-nowrap text-[#7DD3FC] transition-colors hover:bg-[#0891B2] hover:text-white"
        >
          <span>Abrir aplicación oficial</span>
          <ExternalLink className="h-3.5 w-3.5" />
        </a>
      </div>

      {/* Real Uploaded Vortex ID Keychain + Official Logo / PIN Security Card */}
      <div className="mt-10 grid grid-cols-1 items-stretch gap-6 lg:grid-cols-12">
        <article className="flex flex-col overflow-hidden rounded-2xl border border-[#1E2E47] bg-[#0B1424] lg:col-span-8">
          <div className="relative aspect-[3/2] w-full overflow-hidden bg-[#050A12]">
            {!imgErrors.keychain ? (
              <img
                src={ASSETS.vortexKeychain}
                alt="Llavero inteligente Vortex ID de regalo con código QR de historia clínica y los 4 pilares Salud, Ubicación, Contacto y Asistencia"
                referrerPolicy="no-referrer"
                onError={() => setImgErrors((p) => ({ ...p, keychain: true }))}
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center bg-[#0A1220] text-sm text-[#94A3B8]">
                Llavero físico numerado Vortex ID
              </div>
            )}
          </div>
          <div className="flex flex-1 flex-col justify-between gap-4 p-6 sm:flex-row sm:items-end sm:p-7">
            <div>
              <p className="font-mono text-xs font-medium text-[#38BDF8] tabular-nums">
                Incluido de regalo con tu membresía de $3.000
              </p>
              <h3 className="mt-1 font-display text-xl font-semibold tracking-tight text-white">
                Llavero físico numerado con el QR de tu historia clínica
              </h3>
              <p className="mt-2 max-w-[56ch] text-sm leading-relaxed text-[#B4C0D3]">
                Suscribite por Mercado Pago, cargá tus datos médicos en la app, confirmalos con tu
                clave PIN y vinculamos tu llavero físico numerado para que siempre tengas tu ficha
                SOS a mano sin depender de batería.
              </p>
            </div>
            <button
              type="button"
              onClick={() =>
                onAskAboutBenefit(
                  "¿Cómo funciona el regalo del llavero físico numerado con la membresía de $3.000 y cómo lo vinculo a mi historia clínica?"
                )
              }
              className="flex shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap text-xs font-medium text-[#38BDF8] transition-colors hover:text-[#7DD3FC]"
            >
              <MessageSquare className="h-3.5 w-3.5" />
              <span>Escuchar detalles</span>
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
            <div className="flex items-center gap-2 text-xs font-medium text-[#38BDF8]">
              <Lock className="h-3.5 w-3.5" />
              <span>Confidencialidad con PIN personal</span>
            </div>
            <h3 className="mt-1.5 font-display text-lg font-semibold text-white">
              Vos cargás, confirmás y protegés tus datos
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-[#94A3B8]">
              Solo el suscriptor con su clave PIN puede editar o confirmar su historia clínica
              dentro de la aplicación. Si cambiás de medicación o teléfono, se actualiza al
              instante sin cambiar tu llavero.
            </p>
            <button
              type="button"
              onClick={() =>
                onAskAboutBenefit(
                  "¿Cómo funciona el PIN de seguridad en la aplicación Vortex ID para asegurar la confidencialidad de mis datos médicos?"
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

      {/* 4 Real App Pillars */}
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
                <h3 className="mt-4 font-display text-lg font-semibold tracking-tight text-white">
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

      {/* Compact Local Services & Coverage Bar (Unboxed editorial strip) */}
      <div className="mt-10 grid grid-cols-1 gap-6 border-t border-[#1E2E47] pt-8 sm:grid-cols-3">
        <div>
          <p className="text-xs font-medium text-[#38BDF8]">Farmacias de turno</p>
          <p className="mt-1.5 text-sm leading-relaxed text-[#B4C0D3]">
            Consulta diaria de guardias en Punta Alta (08:30 a 08:30) con geolocalización en mapa
            y lectura por voz.
          </p>
        </div>
        <div className="sm:border-l sm:border-[#1E2E47] sm:pl-6">
          <p className="text-xs font-medium text-[#38BDF8]">Hospitales y guardias 24 hs</p>
          <p className="mt-1.5 text-sm leading-relaxed text-[#B4C0D3]">
            Acceso rápido al Hospital Municipal Eva Perón, Hospital Naval Puerto Belgrano y centros
            CAPS de la ciudad.
          </p>
        </div>
        <div className="sm:border-l sm:border-[#1E2E47] sm:pl-6">
          <p className="text-xs font-medium text-[#38BDF8]">App instalable</p>
          <p className="mt-1.5 text-sm leading-relaxed text-[#B4C0D3]">
            Funciona en Android y iPhone desde{" "}
            <a
              href={VORTEX_APP_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="text-white underline underline-offset-4 hover:text-[#7DD3FC]"
            >
              proyectososvortexid.netlify.app
            </a>
            .
          </p>
        </div>
      </div>
    </section>
  );
}
