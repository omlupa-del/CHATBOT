import { useState } from "react";
import { ChevronDown, Volume2, ExternalLink } from "lucide-react";
import { FAQ_ITEMS, PRESENTERS, VORTEX_APP_URL, type PersonaId } from "../types/presenter";

interface SpecsAndFaqProps {
  persona: PersonaId;
  onListenFaq: (question: string) => void;
}

const SPEC_ROWS = [
  { label: "Auxilio 107 / 911 y farmacias", value: "Siempre gratuito para todos" },
  { label: "Membresía oficial hoy", value: "$3.000 (Mercado Pago)" },
  { label: "Llavero físico real QR", value: "Obsequio con tu alta" },
  { label: "Ficha médica SOS", value: "Cifrada · Disponible 24/7" },
  { label: "Código QR HD", value: "Pantalla bloqueada y llavero" },
  { label: "Control de Identidad", value: "Foto oficial y DNI (ID OK)" },
  { label: "Validez Verificada", value: "Estudio sanguíneo + INCUCAI" },
  { label: "Confidencialidad", value: "Protegida con clave PIN" },
  { label: "Nube y soporte", value: "Nube segura y soporte local" },
  { label: "Primeros Auxilios", value: "RCP · Heimlich · Heridas · Convulsiones" },
  { label: "Modo Viajero", value: "Clima, alertas y servicios por GPS" },
];

export function SpecsAndFaq({ persona, onListenFaq }: SpecsAndFaqProps) {
  const [openIndex, setOpenIndex] = useState<number | null>(0);
  const presenterName = PRESENTERS[persona].name;

  return (
    <section
      id="especificaciones"
      className="mx-auto max-w-[1280px] px-5 py-16 sm:px-8 lg:py-24"
    >
      <div className="grid grid-cols-1 gap-12 lg:grid-cols-12 lg:gap-14">
        <div className="lg:col-span-5">
          <p className="text-xs font-medium text-[#38BDF8]">Resumen de membresía</p>
          <h2 className="mt-2 font-display text-2xl font-semibold tracking-tight text-white sm:text-3xl">
            Todo lo que incluye Vortex ID
          </h2>
          <p className="mt-2 text-sm text-[#94A3B8]">
            Una sola membresía de $3.000 con tu llavero QR de regalo y acceso completo a la
            aplicación.
          </p>

          <dl className="mt-8 divide-y divide-[#1E2E47] border-t border-b border-[#1E2E47]">
            {SPEC_ROWS.map((row) => (
              <div
                key={row.label}
                className="flex items-baseline justify-between gap-4 py-3 text-sm"
              >
                <dt className="text-[#94A3B8]">{row.label}</dt>
                <dd className="text-right font-mono text-[13px] font-medium text-white tabular-nums">
                  {row.value}
                </dd>
              </div>
            ))}
          </dl>

          <a
            href={VORTEX_APP_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-6 inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg bg-[#0891B2] px-5 py-2.5 text-sm font-semibold whitespace-nowrap text-white transition-colors hover:bg-[#0E7490] sm:w-auto"
          >
            <span>Ingresar a la app oficial</span>
            <ExternalLink className="h-4 w-4" />
          </a>
        </div>

        <div className="lg:col-span-7">
          <p className="text-xs font-medium text-[#38BDF8]">Preguntas frecuentes</p>
          <h2 className="mt-2 font-display text-2xl font-semibold tracking-tight text-white sm:text-3xl">
            Dudas habituales sobre la membresía y el PIN
          </h2>
          <p className="mt-2 text-sm text-[#94A3B8]">
            Abrí cualquier pregunta para leer la respuesta o pedile a {presenterName} que te la
            explique por voz.
          </p>

          <div className="mt-8 divide-y divide-[#1E2E47] border-t border-b border-[#1E2E47]">
            {FAQ_ITEMS.map((item, idx) => {
              const isOpen = openIndex === idx;
              return (
                <div key={item.q} className="py-1">
                  <button
                    type="button"
                    onClick={() => setOpenIndex(isOpen ? null : idx)}
                    aria-expanded={isOpen}
                    className="flex w-full cursor-pointer items-center justify-between gap-4 py-4 text-left text-[15px] font-medium text-white transition-colors hover:text-[#38BDF8]"
                  >
                    <span>{item.q}</span>
                    <ChevronDown
                      className={`h-4 w-4 shrink-0 text-[#94A3B8] transition-transform duration-200 ${
                        isOpen ? "rotate-180" : ""
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <div className="pb-5">
                      <p className="max-w-[64ch] text-sm leading-relaxed text-[#B4C0D3]">
                        {item.a}
                      </p>
                      <button
                        type="button"
                        onClick={() => onListenFaq(item.q)}
                        className="mt-3 inline-flex cursor-pointer items-center gap-1.5 text-xs font-medium text-[#38BDF8] transition-colors hover:text-[#7DD3FC]"
                      >
                        <Volume2 className="h-3.5 w-3.5" />
                        <span>Escuchar explicación de {presenterName}</span>
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
