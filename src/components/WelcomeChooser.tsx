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
      <div className="spatial-modal-in relative w-full max-w-[460px] overflow-hidden rounded-2xl border border-[#1E3A5F] bg-[#071020] shadow-[0_24px_80px_rgba(0,0,0,0.85),0_0_50px_rgba(6,182,212,0.18)]">
        {/* Family banner header strip with crisp Vortex ID shield */}
        <div className="relative h-28 w-full overflow-hidden border-b border-[#1E2E47]">
          <img
            src={ASSETS.vortexFamilyBanner}
            alt="Familia de cinco integrantes protegida con Vortex ID"
            className="absolute inset-0 h-full w-full object-cover object-[84%_28%]"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#071020] via-[#071020]/82 to-transparent"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-10 bg-gradient-to-t from-[#071020] to-transparent"
          />
          <div className="relative z-10 flex h-full items-center gap-3 px-5">
            <img
              src={ASSETS.vortexShield}
              alt="Logo oficial Vortex ID"
              className="h-11 w-11 shrink-0 rounded-full border border-[#38BDF8]/70 bg-[#041020] object-cover shadow-[0_0_16px_rgba(6,182,212,0.4)]"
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
            Conversá con Vega
          </h2>
          <p className="mx-auto mt-1.5 max-w-[360px] text-center text-xs leading-relaxed text-[#94A3B8] sm:text-sm">
            Tocá el botón para iniciar: Vega se presenta al instante y queda escuchando tus preguntas en vivo.
          </p>

          <button
            type="button"
            onClick={() => onChooseAssistant("vega")}
            className="group mt-5 flex min-h-[52px] w-full cursor-pointer items-center justify-center gap-2.5 rounded-xl border border-[#38BDF8]/70 bg-gradient-to-r from-[#0891B2] to-[#0284C7] px-5 py-3 text-sm font-semibold text-white shadow-[0_8px_28px_rgba(6,182,212,0.32)] transition-all duration-150 hover:from-[#06B6D4] hover:to-[#0EA5E9] hover:shadow-[0_10px_34px_rgba(56,189,248,0.44)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#38BDF8]"
          >
            <Mic className="h-5 w-5 transition-transform duration-150 group-hover:scale-110" />
            <span>Iniciar presentación y hablar con Vega</span>
          </button>

          <button
            type="button"
            onClick={onDismissTextOnly}
            className="mx-auto mt-3.5 flex cursor-pointer items-center justify-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium text-[#94A3B8] transition-colors hover:text-white"
          >
            <MessageSquare className="h-3.5 w-3.5" />
            <span>Prefiero escribir o tocar temas sin micrófono</span>
          </button>
        </div>
      </div>
    </div>
  );
}
