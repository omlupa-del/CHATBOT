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
  CheckCircle2,
} from "lucide-react";
import { ASSETS, PRESENTERS, VORTEX_APP_URL, type PersonaId } from "../types/presenter";

interface BenefitsGridProps {
  persona: PersonaId;
  onAskAboutBenefit: (question: string) => void;
}

const PILLARS = [
  {
    index: "01",
    title: "Ficha Médica SOS y Doble Respaldo",
    icon: HeartPulse,
    accentClass: "text-[#FB7185]",
    desc: "Control de identidad con foto y DNI, grupo sanguíneo validado con estudio de laboratorio y constancia de donante INCUCAI confirmado.",
    prompt:
      "¿Cómo funcionan el Control de Identidad con foto y la Distinción de Validez Verificada (grupo sanguíneo validado y donante INCUCAI) en la Ficha Médica SOS?",
  },
  {
    index: "02",
    title: "Farmacias 24h y Alertas",
    icon: MapPin,
    accentClass: "text-[#38BDF8]",
    desc: "Farmacias de turno en tiempo real con geolocalización en vivo, lectura por voz y alertas, más aviso GPS por WhatsApp a tus familiares.",
    prompt:
      "Contame cómo funcionan las farmacias de turno con geolocalización y voz, y cómo envío mi ubicación GPS por WhatsApp.",
  },
  {
    index: "03",
    title: "107 / 911 y Primeros Auxilios",
    icon: PhoneCall,
    accentClass: "text-[#38BDF8]",
    desc: "Llamadas gratuitas en un toque al 107, 911, Bomberos y Defensa Civil, más guías de RCP, maniobra de Heimlich, heridas y convulsiones.",
    prompt:
      "¿Qué servicios de auxilio urgente son siempre gratuitos y qué guías de Primeros Auxilios (RCP, Heimlich, heridas y convulsiones) incluye Vortex ID?",
  },
  {
    index: "04",
    title: "QR HD, PIN y Modo Viajero",
    icon: ShieldCheck,
    accentClass: "text-[#38BDF8]",
    desc: "QR HD para pantalla bloqueada y llavero, PIN personal y Modo Viajero con clima, alertas meteorológicas, hospitales, comisarías y farmacias por GPS.",
    prompt:
      "Explicame cómo protege mi privacidad la clave PIN, qué es el QR HD y qué informa el Modo Viajero sobre clima, alertas meteorológicas, hospitales, comisarías y farmacias.",
  },
];

const FREE_FOR_ALL = [
  "Llamadas directas al 107 y 911",
  "Farmacias de turno 24 hs y alertas",
  "Escaneo de tu QR ante cualquier emergencia",
];

const MEMBERSHIP_SUSTAINS = [
  "Tu ficha médica cifrada disponible 24/7",
  "QR HD para pantalla bloqueada y llavero",
  "Nube segura, mejoras y soporte local",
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
            Vortex ID · Sistema de Asistencia Médica
          </p>
          <h2
            className="mt-2 font-display font-semibold tracking-tight text-white"
            style={{
              fontSize: "clamp(1.75rem, 3vw, 2.5rem)",
              lineHeight: 1.12,
              textWrap: "balance",
            }}
          >
            El auxilio urgente siempre es gratuito
          </h2>
        </div>
        <a
          href={VORTEX_APP_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-[42px] shrink-0 items-center gap-2 rounded-lg border border-[#38BDF8]/50 bg-[#0891B2]/15 px-4 py-2 text-xs font-semibold whitespace-nowrap text-[#7DD3FC] transition-colors hover:bg-[#0891B2] hover:text-white"
        >
          <span>Ingresar al sistema</span>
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
                Doble Acceso Vital · Llavero QR + Pantalla de Bloqueo
              </p>
              <h3 className="mt-1 font-display text-xl font-semibold tracking-tight text-white">
                Escaneable aunque tu celular esté bloqueado
              </h3>
              <p className="mt-2 max-w-[58ch] text-sm leading-relaxed text-[#B4C0D3]">
                Al asociar tu llavero físico de regalo, también ponés tu QR clínico como fondo de
                pantalla de bloqueo. Mientras tenga batería —aunque esté en reposo— al tocarla se
                enciende y lo escanean{" "}
                <strong className="font-medium text-white">sin necesitar tu contraseña</strong>,
                dejando tus chats, fotos y cuentas protegidos. Solo si se queda sin batería o se
                rompe no enciende: ahí te respalda tu llavero físico QR.
              </p>
            </div>
            <button
              type="button"
              onClick={() =>
                onAskAboutBenefit(
                  "Explicame cómo funciona el QR en la pantalla de bloqueo sin clave y cómo lo pongo paso a paso de fondo de pantalla en Android y iPhone."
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

      {/* Compromiso Comunitario · Transparencia */}
      <div className="mt-6 rounded-2xl border border-[#1E2E47] bg-[#08101E] p-6 sm:p-8">
        <div className="flex flex-col justify-between gap-2 border-b border-[#192840] pb-5 md:flex-row md:items-end">
          <div>
            <p className="text-xs font-medium text-[#38BDF8]">
              Compromiso Comunitario · Transparencia
            </p>
            <h3 className="mt-1 font-display text-xl font-semibold tracking-tight text-white sm:text-2xl">
              El auxilio urgente es siempre gratuito · Tu cuota sostiene tu escudo personal
            </h3>
          </div>
          <button
            type="button"
            onClick={() =>
              onAskAboutBenefit(
                "Explicame el Compromiso Comunitario de Vortex ID: qué es siempre gratuito para todos y qué sostiene la membresía de $3.000."
              )
            }
            className="flex shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap text-xs font-medium text-[#38BDF8] transition-colors hover:text-[#7DD3FC]"
          >
            <MessageSquare className="h-3.5 w-3.5" />
            <span>Escuchar explicación</span>
          </button>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-8 md:grid-cols-2">
          <div>
            <p className="text-xs font-semibold tracking-wide text-[#7DD3FC] uppercase">
              Siempre gratuito para todos
            </p>
            <ul className="mt-3 space-y-2.5">
              {FREE_FOR_ALL.map((item) => (
                <li key={item} className="flex items-start gap-2.5 text-sm text-[#E2E8F0]">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#38BDF8]" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="md:border-l md:border-[#1E2E47] md:pl-8">
            <p className="text-xs font-semibold tracking-wide text-[#FECDD3] uppercase">
              Qué sostiene tu membresía ($3.000)
            </p>
            <ul className="mt-3 space-y-2.5">
              {MEMBERSHIP_SUSTAINS.map((item) => (
                <li key={item} className="flex items-start gap-2.5 text-sm text-[#E2E8F0]">
                  <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#FB7185]" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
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
            Consulta diaria de guardias (08:30 a 08:30) con geolocalización en mapa y lectura por
            voz según tu ubicación.
          </p>
        </div>
        <div className="sm:border-l sm:border-[#1E2E47] sm:pl-6">
          <p className="text-xs font-medium text-[#38BDF8]">Hospitales y guardias 24 hs</p>
          <p className="mt-1.5 text-sm leading-relaxed text-[#B4C0D3]">
            Acceso rápido a hospitales, guardias médicas y centros de salud más cercanos adonde te
            encuentres.
          </p>
        </div>
        <div className="sm:border-l sm:border-[#1E2E47] sm:pl-6">
          <p className="text-xs font-medium text-[#38BDF8]">Modo Viajero y alertas</p>
          <p className="mt-1.5 text-sm leading-relaxed text-[#B4C0D3]">
            Adonde vayas informa clima, alertas meteorológicas y hospitales, comisarías y farmacias
            según tu ubicación. Disponible en{" "}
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
