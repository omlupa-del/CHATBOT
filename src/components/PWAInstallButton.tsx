import { useState } from "react";
import { Download, Share, PlusSquare, X } from "lucide-react";
import { usePWAInstall } from "../hooks/usePWAInstall";
import { ASSETS } from "../types/presenter";

interface PWAInstallButtonProps {
  compact?: boolean;
}

export function PWAInstallButton({ compact = false }: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  const buttonClasses = compact
    ? "flex min-h-[42px] shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-[#1E3A5F] bg-[#0B172A] px-3.5 text-xs font-medium whitespace-nowrap text-[#7DD3FC] transition-colors hover:border-[#38BDF8] hover:text-white"
    : "inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#1E3A5F] bg-[#0B172A] px-3 py-1.5 text-xs font-medium whitespace-nowrap text-[#7DD3FC] transition-colors hover:border-[#38BDF8] hover:text-white";

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        aria-label="Instalar Vortex ID en el celular"
        className={buttonClasses}
      >
        <Download className="h-3.5 w-3.5" />
        <span>Instalar app</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          aria-label="Instalar Vortex ID en iPhone o iPad"
          className={buttonClasses}
        >
          <Download className="h-3.5 w-3.5" />
          <span>Instalar app</span>
        </button>

        {showIOSGuide && (
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="ios-install-title"
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#02060D]/80 p-4 backdrop-blur-sm"
            onClick={() => setShowIOSGuide(false)}
          >
            <div
              className="w-full max-w-sm rounded-2xl border border-[#1E3A5F] bg-[#0B1424] p-5 text-[#F1F5F9] shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <img
                    src={ASSETS.vortexLogo}
                    alt="Logo Vortex ID"
                    className="h-10 w-10 rounded-xl border border-[#1E3A5F] object-cover"
                  />
                  <div>
                    <h3
                      id="ios-install-title"
                      className="font-display text-base font-semibold text-white"
                    >
                      Instalar Vortex ID
                    </h3>
                    <p className="text-xs text-[#94A3B8]">
                      En iPhone o iPad (Safari)
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  aria-label="Cerrar guía"
                  className="cursor-pointer rounded-lg p-1 text-[#94A3B8] transition-colors hover:bg-[#132036] hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <ol className="mt-4 space-y-3 text-sm text-[#CBD5E1]">
                <li className="flex items-start gap-3 rounded-xl border border-[#1E2E47] bg-[#08101E] p-3">
                  <Share className="mt-0.5 h-4 w-4 shrink-0 text-[#38BDF8]" />
                  <span>
                    1. Tocá el botón <strong className="text-white">Compartir</strong>{" "}
                    en la barra inferior de Safari.
                  </span>
                </li>
                <li className="flex items-start gap-3 rounded-xl border border-[#1E2E47] bg-[#08101E] p-3">
                  <PlusSquare className="mt-0.5 h-4 w-4 shrink-0 text-[#38BDF8]" />
                  <span>
                    2. Deslizá y elegí{" "}
                    <strong className="text-white">
                      Agregar a pantalla de inicio
                    </strong>
                    .
                  </span>
                </li>
              </ol>

              <p className="mt-3 text-xs text-[#94A3B8]">
                Quedará con el ícono de Vortex ID en tu pantalla y abrirá a
                pantalla completa.
              </p>

              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="mt-4 min-h-[42px] w-full cursor-pointer rounded-lg bg-[#0891B2] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#0E7490]"
              >
                Entendido
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
}
