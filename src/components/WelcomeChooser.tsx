import { Mic, ShieldCheck, MessageSquare } from "lucide-react";
import { ASSETS, type PersonaId } from "../types/presenter";

interface WelcomeChooserProps {
  onChooseAssistant: (id: PersonaId) => void;
  onDismissTextOnly: () => void;
}

export function WelcomeChooser({
  onChooseAssistant,
  onDismissTextOnly,
}: WelcomeChooserProps) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="welcome-chooser-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#030712]/86 p-4 backdrop-blur-md"
    >
      <div className="spatial-modal-in relative w-full max-w-[540px] overflow-hidden rounded-2xl border border-[#1E3A5F] bg-[#071020] shadow-[0_24px_80px_rgba(0,0,0,0.85),0_0_50px_rgba(6,182,212,0.18)]">
        {/* Subtle family banner background strip along the top edge */}
        <div className="relative h-28 w-full overflow-hidden border-b border-[#1E2E47]">
          <img
            src={ASSETS.vortexFamilyBanner}
            alt="Familia protegida con Vortex ID"
            className="h-full w-full object-cover object-[78%_28%]"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#071020] via-[#071020]/75 to-transparent"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-10 bg-gradient-to-t from-[#071020] to-transparent"
          />
          <div className="relative z-10 flex h-full items-center gap-3 px-5">
            <img
              src={ASSETS.vortexLogo}
              alt="Logo oficial Vortex ID"
              className="h-11 w-11 shrink-0 rounded-xl border border-[#38BDF8]/50 object-cover shadow-lg"
            />
            <div className="min-w-0">
              <p className="font-display text-lg leading-tight font-bold text-white">
                Vortex <span className="text-[#38BDF8]">ID</span>
              </p>
              <p className="flex items-center gap-1.5 text-[11px] font-medium text-[#BAE6FD]">
                <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-[#38BDF8]" />
                <span>Sistema de Asistencia Médica</span>
              </p>
            </div>
          </div>
        </div>

        <div className="px-5 pt-5 pb-5 sm:px-6">
          <h2
            id="welcome-chooser-title"
            className="text-center font-display text-xl font-semibold tracking-tight text-white sm:text-2xl"
          >
            ¿Con quién querés hablar?
          </h2>
          <p className="mx-auto mt-1.5 max-w-[400px] text-center text-xs leading-relaxed text-[#94A3B8] sm:text-sm">
            Elegí con un solo toque: se presenta y queda escuchándote en vivo para conversar sin volver a tocar botones.
          </p>

          <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => onChooseAssistant("vega")}
              className="group flex cursor-pointer flex-col items-center gap-2 rounded-xl border border-[#06B6D4]/65 bg-gradient-to-b from-[#0C2138] to-[#081526] px-4 py-4 text-center transition-all duration-150 hover:border-[#67E8F9] hover:shadow-[0_0_26px_rgba(6,182,212,0.3)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#38BDF8]"
            >
              <span className="flex h-11 w-11 items-center justify-center rounded-full border border-[#38BDF8]/50 bg-[#0891B2]/25 text-[#7DD3FC] transition-transform duration-150 group-hover:scale-105 group-hover:bg-[#0891B2] group-hover:text-white">
                <Mic className="h-5 w-5" />
              </span>
              <div>
                <p className="font-display text-lg font-semibold text-white">Vega</p>
                <p className="text-[11px] text-[#94A3B8]">
                  Persona virtual · Cercana y cálida
                </p>
              </div>
              <span className="mt-1 inline-flex items-center gap-1.5 rounded-lg bg-[#0891B2] px-3.5 py-1.5 text-xs font-semibold text-white transition-colors group-hover:bg-[#06B6D4]">
                Hablar con Vega
              </span>
            </button>

            <button
              type="button"
              onClick={() => onChooseAssistant("atlas")}
              className="group flex cursor-pointer flex-col items-center gap-2 rounded-xl border border-[#1E3A5F] bg-gradient-to-b from-[#0B1B30] to-[#081322] px-4 py-4 text-center transition-all duration-150 hover:border-[#67E8F9] hover:shadow-[0_0_26px_rgba(56,189,248,0.26)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#38BDF8]"
            >
              <span className="flex h-11 w-11 items-center justify-center rounded-full border border-[#38BDF8]/40 bg-[#0E243D] text-[#7DD3FC] transition-transform duration-150 group-hover:scale-105 group-hover:bg-[#0891B2] group-hover:text-white">
                <Mic className="h-5 w-5" />
              </span>
              <div>
                <p className="font-display text-lg font-semibold text-white">Atlas</p>
                <p className="text-[11px] text-[#94A3B8]">
                  Androide · Seguridad y emergencias
                </p>
              </div>
              <span className="mt-1 inline-flex items-center gap-1.5 rounded-lg border border-[#38BDF8]/50 bg-[#0C2138] px-3.5 py-1.5 text-xs font-semibold text-[#E0F2FE] transition-colors group-hover:bg-[#0891B2] group-hover:text-white">
                Hablar con Atlas
              </span>
            </button>
          </div>

          <button
            type="button"
            onClick={onDismissTextOnly}
            className="mx-auto mt-4 flex cursor-pointer items-center justify-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium text-[#94A3B8] transition-colors hover:text-white"
          >
            <MessageSquare className="h-3.5 w-3.5" />
            <span>Prefiero escribir sin activar el micrófono</span>
          </button>
        </div>
      </div>
    </div>
  );
}
