import { useState } from "react";
import { Download, Share, PlusSquare, MoreVertical, ExternalLink, X } from "lucide-react";
import { usePWAInstall } from "../hooks/usePWAInstall";
import { ASSETS } from "../types/presenter";

interface PWAInstallButtonProps {
  compact?: boolean;
}

export function PWAInstallButton({ compact = false }: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, isIOS, isAndroid, isInAppBrowser, install } =
    usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  const buttonClasses = compact
    ? "flex min-h-[42px] shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-[#1E3A5F] bg-[#0B172A] px-3.5 text-xs font-medium whitespace-nowrap text-[#7DD3FC] transition-colors hover:border-[#38BDF8] hover:text-white"
    : "inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#1E3A5F] bg-[#0B172A] px-3 py-1.5 text-xs font-medium whitespace-nowrap text-[#7DD3FC] transition-colors hover:border-[#38BDF8] hover:text-white";

  const handleClick = async () => {
    if (isInstallable) {
      await install();
      return;
    }
    setShowGuide(true);
  };

  // Show the button on mobile devices even when Chrome hasn't fired beforeinstallprompt
  // (e.g. opened from WhatsApp/Instagram, Firefox, or first visit), and always on iOS.
  if (!isInstallable && !isIOS && !isAndroid) {
    return null;
  }

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        aria-label="Instalar Vortex ID en el celular"
        className={buttonClasses}
      >
        <Download className="h-3.5 w-3.5" />
        <span>Instalar app</span>
      </button>

      {showGuide && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="pwa-install-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#02060D]/80 p-4 backdrop-blur-sm"
          onClick={() => setShowGuide(false)}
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
                    id="pwa-install-title"
                    className="font-display text-base font-semibold text-white"
                  >
                    Instalar Vortex ID
                  </h3>
                  <p className="text-xs text-[#94A3B8]">
                    {isIOS ? "En iPhone o iPad (Safari)" : "En tu celular Android"}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                aria-label="Cerrar guía"
                className="cursor-pointer rounded-lg p-1 text-[#94A3B8] transition-colors hover:bg-[#132036] hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {isIOS ? (
              <ol className="mt-4 space-y-3 text-sm text-[#CBD5E1]">
                {isInAppBrowser && (
                  <li className="flex items-start gap-3 rounded-xl border border-[#38BDF8]/35 bg-[#082238]/60 p-3">
                    <ExternalLink className="mt-0.5 h-4 w-4 shrink-0 text-[#38BDF8]" />
                    <span>
                      Primero abrí este enlace en <strong className="text-white">Safari</strong>{" "}
                      (no desde WhatsApp ni Instagram).
                    </span>
                  </li>
                )}
                <li className="flex items-start gap-3 rounded-xl border border-[#1E2E47] bg-[#08101E] p-3">
                  <Share className="mt-0.5 h-4 w-4 shrink-0 text-[#38BDF8]" />
                  <span>
                    1. Tocá el botón <strong className="text-white">Compartir</strong> en la barra
                    inferior de Safari.
                  </span>
                </li>
                <li className="flex items-start gap-3 rounded-xl border border-[#1E2E47] bg-[#08101E] p-3">
                  <PlusSquare className="mt-0.5 h-4 w-4 shrink-0 text-[#38BDF8]" />
                  <span>
                    2. Deslizá y elegí{" "}
                    <strong className="text-white">Agregar a pantalla de inicio</strong>.
                  </span>
                </li>
              </ol>
            ) : (
              <ol className="mt-4 space-y-3 text-sm text-[#CBD5E1]">
                {isInAppBrowser && (
                  <li className="flex items-start gap-3 rounded-xl border border-[#38BDF8]/35 bg-[#082238]/60 p-3">
                    <ExternalLink className="mt-0.5 h-4 w-4 shrink-0 text-[#38BDF8]" />
                    <span>
                      Primero tocá el menú <strong className="text-white">⋮</strong> y elegí{" "}
                      <strong className="text-white">Abrir en Chrome</strong> (WhatsApp e Instagram
                      bloquean la instalación).
                    </span>
                  </li>
                )}
                <li className="flex items-start gap-3 rounded-xl border border-[#1E2E47] bg-[#08101E] p-3">
                  <MoreVertical className="mt-0.5 h-4 w-4 shrink-0 text-[#38BDF8]" />
                  <span>
                    1. En Chrome, tocá los tres puntitos <strong className="text-white">⋮</strong>{" "}
                    arriba a la derecha.
                  </span>
                </li>
                <li className="flex items-start gap-3 rounded-xl border border-[#1E2E47] bg-[#08101E] p-3">
                  <Download className="mt-0.5 h-4 w-4 shrink-0 text-[#38BDF8]" />
                  <span>
                    2. Elegí <strong className="text-white">Instalar app</strong> o{" "}
                    <strong className="text-white">Agregar a la pantalla principal</strong>.
                  </span>
                </li>
              </ol>
            )}

            <p className="mt-3 text-xs text-[#94A3B8]">
              Quedará con el ícono de Vortex ID en tu pantalla y abrirá a pantalla completa.
            </p>

            <button
              type="button"
              onClick={() => setShowGuide(false)}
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
