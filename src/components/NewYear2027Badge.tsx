import { useState } from "react";
import { Sparkles, X } from "lucide-react";

const DISMISS_KEY = "vortex_ny2027_badge_v2";

function isNewYear2027Season(date: Date = new Date()): boolean {
  const year = date.getFullYear();
  const month = date.getMonth(); // 0-indexed: 0 = Jan, 11 = Dec
  const day = date.getDate();
  if (year === 2026 && month === 11 && day >= 20) return true;
  if (year === 2027 && month === 0 && day <= 15) return true;
  return false;
}

const DIGIT_FACES = [
  { char: "2", front: "from-[#A5F3FC] via-[#22D3EE] to-[#0284C7]", side: "#0C4A6E" },
  { char: "0", front: "from-[#FEF9C3] via-[#FACC15] to-[#F97316]", side: "#9A3412" },
  { char: "2", front: "from-[#FECDD3] via-[#F43F5E] to-[#D946EF]", side: "#86198F" },
  { char: "7", front: "from-[#A7F3D0] via-[#34D399] to-[#06B6D4]", side: "#065F46" },
] as const;

const SPARKLES = [
  { cls: "-top-2 -left-2 h-3 w-3 bg-[#FACC15] shadow-[0_0_12px_#FACC15]", delay: "0s" },
  { cls: "-top-2.5 left-10 h-2 w-2 bg-[#22D3EE] shadow-[0_0_10px_#22D3EE]", delay: "0.35s" },
  { cls: "-top-2 right-6 h-2.5 w-2.5 bg-[#F43F5E] shadow-[0_0_12px_#F43F5E]", delay: "0.7s" },
  { cls: "-bottom-2 left-6 h-2.5 w-2.5 bg-[#34D399] shadow-[0_0_12px_#34D399]", delay: "0.5s" },
  { cls: "-bottom-2 right-10 h-2 w-2 bg-[#E879F9] shadow-[0_0_10px_#E879F9]", delay: "0.95s" },
  { cls: "top-1/2 -right-2 h-2.5 w-2.5 -translate-y-1/2 bg-[#FEF08A] shadow-[0_0_12px_#FACC15]", delay: "1.15s" },
] as const;

export function NewYear2027Badge() {
  const [dismissed, setDismissed] = useState<boolean>(() => {
    try {
      return window.sessionStorage.getItem(DISMISS_KEY) === "1";
    } catch {
      return false;
    }
  });

  if (dismissed || !isNewYear2027Season()) return null;

  const handleDismiss = () => {
    setDismissed(true);
    try {
      window.sessionStorage.setItem(DISMISS_KEY, "1");
    } catch {
      // Ignore storage errors
    }
  };

  return (
    <div
      role="status"
      aria-label="¡Feliz 2027!"
      className="pointer-events-none fixed top-2.5 left-1/2 z-[60] -translate-x-1/2 sm:top-3"
    >
      <div className="ny2027-stage pointer-events-auto relative flex items-center gap-2.5 rounded-2xl border-2 border-[#FACC15]/85 bg-gradient-to-r from-[#091229]/95 via-[#13112E]/95 to-[#081A2B]/95 px-4 py-1.5 backdrop-blur-md sm:gap-3 sm:px-5 sm:py-2">
        {/* Pure-CSS twinkling sparkle dots (zero images, zero network) */}
        {SPARKLES.map((s, idx) => (
          <span
            key={idx}
            aria-hidden="true"
            style={{ animationDelay: s.delay }}
            className={`ny2027-sparkle pointer-events-none absolute rounded-full ${s.cls}`}
          />
        ))}

        <Sparkles className="h-4 w-4 shrink-0 text-[#FACC15] drop-shadow-[0_0_8px_rgba(250,204,21,0.9)] sm:h-5 sm:w-5" />

        <div className="flex flex-col items-center leading-none">
          <span className="mb-0.5 text-[9px] font-bold tracking-[0.22em] text-[#FEF08A] uppercase drop-shadow-[0_0_6px_rgba(250,204,21,0.75)] sm:text-[10px]">
            ¡Feliz Año!
          </span>
          <span className="flex items-center gap-1 font-display text-3xl leading-none font-black tracking-tight tabular-nums sm:gap-1.5 sm:text-4xl">
            {DIGIT_FACES.map(({ char, front, side }, idx) => (
              <span
                key={idx}
                style={{ animationDelay: `${idx * 0.22}s` }}
                className="ny2027-digit relative inline-block"
              >
                <span
                  aria-hidden="true"
                  style={{
                    color: side,
                    textShadow: `1px 1px 0 ${side}, 2px 2px 0 ${side}, 3px 3px 0 ${side}, 4px 4px 0 #020617, 5px 6px 12px rgba(0,0,0,0.85)`,
                  }}
                  className="select-none"
                >
                  {char}
                </span>
                <span
                  className={`absolute inset-0 bg-gradient-to-b bg-clip-text text-transparent ${front}`}
                >
                  {char}
                </span>
              </span>
            ))}
          </span>
        </div>

        <button
          type="button"
          onClick={handleDismiss}
          aria-label="Cerrar saludo 2027"
          className="ml-0.5 flex h-6 w-6 shrink-0 cursor-pointer items-center justify-center rounded-full border border-white/15 bg-white/5 text-[#CBD5E1] transition-colors hover:bg-white/20 hover:text-white"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}
