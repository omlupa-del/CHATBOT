import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { Check, Copy, Download, QrCode, Share2 } from "lucide-react";
import { VORTEX_APP_URL } from "../types/presenter";

type ShareTarget = "presenter" | "system";

const SHARE_COPY_TEXT =
  "¿Sabías que ante una emergencia un solo escaneo puede salvar una vida? Conocé Vortex ID, nuestro Sistema de Asistencia Médica: auxilio urgente 107 / 911 gratuito, Primeros Auxilios, Modo Viajero con alertas climáticas y tu ficha médica QR protegida con PIN. Conversá por voz con Vega o Atlas aquí:";

export function ShareQrSection() {
  const defaultPresenterUrl =
    typeof window !== "undefined" ? window.location.origin : VORTEX_APP_URL;

  const [target, setTarget] = useState<ShareTarget>("presenter");
  const [customUrl, setCustomUrl] = useState(defaultPresenterUrl);
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedText, setCopiedText] = useState(false);

  const activeUrl = (
    target === "system" ? VORTEX_APP_URL : customUrl.trim() || defaultPresenterUrl
  ).trim();

  useEffect(() => {
    let active = true;
    const isValid = /^https?:\/\/.+/i.test(activeUrl);
    if (!isValid) {
      setQrDataUrl(null);
      return;
    }

    QRCode.toDataURL(activeUrl, {
      width: 512,
      margin: 4,
      color: {
        dark: "#060B14",
        light: "#FFFFFF",
      },
      errorCorrectionLevel: "H",
    })
      .then((url) => {
        if (active) setQrDataUrl(url);
      })
      .catch(() => {
        if (active) setQrDataUrl(null);
      });

    return () => {
      active = false;
    };
  }, [activeUrl]);

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(activeUrl);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      // Ignore clipboard failure
    }
  };

  const handleCopySocialText = async () => {
    try {
      await navigator.clipboard.writeText(`${SHARE_COPY_TEXT} ${activeUrl}`);
      setCopiedText(true);
      setTimeout(() => setCopiedText(false), 2200);
    } catch {
      // Ignore clipboard failure
    }
  };

  const whatsappHref = `https://wa.me/?text=${encodeURIComponent(
    `${SHARE_COPY_TEXT} ${activeUrl}`
  )}`;

  const downloadFilename =
    target === "system" ? "vortex-id-sistema-qr.png" : "vortex-id-presentador-qr.png";

  return (
    <section
      id="compartir"
      className="border-t border-[#1E2E47] bg-[#060B14] py-16 lg:py-20"
    >
      <div className="mx-auto max-w-[1280px] px-5 sm:px-8">
        <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
          {/* Left: Share Controls & Copy */}
          <div className="lg:col-span-7">
            <p className="text-xs font-medium text-[#38BDF8]">Difusión en redes y WhatsApp</p>
            <h2
              className="mt-2 font-display font-semibold tracking-tight text-white"
              style={{
                fontSize: "clamp(1.6rem, 2.6vw, 2.25rem)",
                lineHeight: 1.15,
                textWrap: "balance",
              }}
            >
              Enlace directo y código QR listo para compartir
            </h2>
            <p className="mt-3 max-w-[58ch] text-sm leading-relaxed text-[#94A3B8]">
              Elegí si querés generar el QR para el <strong className="text-[#E2E8F0]">presentador por voz</strong>{" "}
              o para el <strong className="text-[#E2E8F0]">Sistema de Asistencia Médica oficial</strong>.
              Podés descargarlo en PNG para Instagram, Facebook, estados de WhatsApp o folletos.
            </p>

            <div
              role="tablist"
              aria-label="Elegir destino del código QR"
              className="mt-6 inline-flex flex-wrap gap-1 rounded-lg bg-[#0B1424] p-1 border border-[#1E2E47]"
            >
              <button
                type="button"
                role="tab"
                aria-selected={target === "presenter"}
                onClick={() => setTarget("presenter")}
                className={`cursor-pointer rounded-md px-3.5 py-2 text-xs font-medium whitespace-nowrap transition-colors ${
                  target === "presenter"
                    ? "bg-[#152238] text-white"
                    : "text-[#94A3B8] hover:text-white"
                }`}
              >
                Presentador con voz
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={target === "system"}
                onClick={() => setTarget("system")}
                className={`cursor-pointer rounded-md px-3.5 py-2 text-xs font-medium whitespace-nowrap transition-colors ${
                  target === "system"
                    ? "bg-[#152238] text-white"
                    : "text-[#94A3B8] hover:text-white"
                }`}
              >
                Sistema Vortex ID oficial
              </button>
            </div>

            <div className="mt-5">
              <label
                htmlFor="share-url-input"
                className="block text-xs font-medium text-[#CBD5E1]"
              >
                {target === "presenter"
                  ? "Enlace del presentador (pegá acá tu URL publicada si cambió)"
                  : "Enlace oficial del Sistema de Asistencia Médica"}
              </label>
              <div className="mt-1.5 flex flex-col gap-2 sm:flex-row">
                <input
                  id="share-url-input"
                  type="url"
                  value={activeUrl}
                  readOnly={target === "system"}
                  onChange={(e) => setCustomUrl(e.target.value)}
                  placeholder="https://..."
                  className="min-h-[44px] flex-1 rounded-lg border border-[#243652] bg-[#0B1424] px-3.5 font-mono text-xs text-white focus:border-[#06B6D4] focus:outline-none read-only:text-[#A5F3FC]"
                />
                <button
                  type="button"
                  onClick={handleCopyLink}
                  className="inline-flex min-h-[44px] shrink-0 cursor-pointer items-center justify-center gap-2 rounded-lg bg-[#0891B2] px-4 text-xs font-semibold whitespace-nowrap text-white transition-colors hover:bg-[#0E7490]"
                >
                  {copiedLink ? (
                    <>
                      <Check className="h-3.5 w-3.5" />
                      <span>Copiado</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      <span>Copiar enlace</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            <div className="mt-4 rounded-xl border border-[#1E2E47] bg-[#0B1424] p-4">
              <p className="text-[11px] font-medium text-[#94A3B8]">
                Descripción lista para acompañar el enlace o el QR:
              </p>
              <p className="mt-1.5 text-xs leading-relaxed text-[#E2E8F0]">
                {SHARE_COPY_TEXT} <span className="font-mono text-[#7DD3FC]">{activeUrl}</span>
              </p>
            </div>

            <div className="mt-4 flex flex-wrap gap-2.5">
              <a
                href={whatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[42px] items-center gap-2 rounded-lg border border-[#1E3A5F] bg-[#0B172A] px-4 text-xs font-medium whitespace-nowrap text-[#7DD3FC] transition-colors hover:border-[#06B6D4] hover:bg-[#11243E] hover:text-white"
              >
                <Share2 className="h-3.5 w-3.5" />
                <span>Compartir por WhatsApp</span>
              </a>
              <button
                type="button"
                onClick={handleCopySocialText}
                className="inline-flex min-h-[42px] cursor-pointer items-center gap-2 rounded-lg border border-[#243652] bg-[#0B1424] px-4 text-xs font-medium whitespace-nowrap text-[#E2E8F0] transition-colors hover:border-[#06B6D4] hover:text-white"
              >
                {copiedText ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-[#38BDF8]" />
                    <span>Descripción copiada</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    <span>Copiar descripción para redes</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Right: Live Generated PNG QR Card */}
          <div className="flex flex-col items-center rounded-2xl border border-[#1E2E47] bg-[#0B1424] p-6 text-center lg:col-span-5">
            <div className="flex h-56 w-56 items-center justify-center overflow-hidden rounded-2xl bg-white p-3">
              {qrDataUrl ? (
                <img
                  src={qrDataUrl}
                  alt={
                    target === "system"
                      ? "Código QR del Sistema de Asistencia Médica Vortex ID"
                      : "Código QR del presentador con voz Vortex ID"
                  }
                  className="h-full w-full object-contain"
                />
              ) : (
                <div className="flex flex-col items-center gap-2 text-[#475569]">
                  <QrCode className="h-10 w-10" />
                  <span className="text-xs">Ingresá una URL válida (https://...)</span>
                </div>
              )}
            </div>

            <p className="mt-4 text-xs font-medium text-white">
              {target === "system"
                ? "QR del Sistema Vortex ID oficial"
                : "QR del Presentador con voz"}
            </p>
            <p className="mt-1 max-w-[30ch] truncate font-mono text-[11px] text-[#7D8EA8]">
              {activeUrl}
            </p>

            {qrDataUrl && (
              <a
                href={qrDataUrl}
                download={downloadFilename}
                className="mt-4 inline-flex min-h-[42px] items-center gap-2 rounded-lg bg-[#E2E8F0] px-4 text-xs font-semibold whitespace-nowrap text-[#060B14] transition-colors hover:bg-white"
              >
                <Download className="h-3.5 w-3.5" />
                <span>Descargar QR (PNG)</span>
              </a>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
