import { useEffect, useState } from "react";
import { ASSETS, type PersonaId, type VoiceState } from "../types/presenter";

interface AnimatedPresenterProps {
  persona: PersonaId;
  voiceState: VoiceState;
  ampLevel: number;
  mouthOpen: number;
  bars: number[];
  showChrome?: boolean;
}

export function AnimatedPresenter({
  persona,
  voiceState,
  ampLevel,
  mouthOpen,
  bars,
  showChrome = true,
}: AnimatedPresenterProps) {
  const [blink, setBlink] = useState(0); // 0 = open, 1 = closed
  const [phase, setPhase] = useState(0);

  const isSpeaking = voiceState === "speaking";
  const isListening = voiceState === "listening" || voiceState === "recording";

  // Smooth natural blinking loop (real eyelid clip path)
  useEffect(() => {
    let timer = 0;
    let closeRaf = 0;
    const schedule = () => {
      const wait = 2600 + Math.random() * 2600;
      timer = window.setTimeout(() => {
        const start = performance.now();
        const dur = 190;
        const animateBlink = (now: number) => {
          const p = (now - start) / dur;
          if (p >= 1) {
            setBlink(0);
            schedule();
            return;
          }
          // Smooth triangle wave: close fast, open smoothly
          setBlink(p < 0.42 ? p / 0.42 : 1 - (p - 0.42) / 0.58);
          closeRaf = requestAnimationFrame(animateBlink);
        };
        closeRaf = requestAnimationFrame(animateBlink);
      }, wait);
    };
    schedule();
    return () => {
      window.clearTimeout(timer);
      cancelAnimationFrame(closeRaf);
    };
  }, [persona]);

  // Continuous gentle breathing + subtle head cadence
  useEffect(() => {
    let raf = 0;
    const tick = (now: number) => {
      setPhase(now * 0.001);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  const breatheY = Math.sin(phase * 1.45) * 2.8;
  const idleTilt = Math.sin(phase * 0.78) * 1.3;
  const speakNod = isSpeaking ? Math.sin(phase * 6.2) * (1.5 + ampLevel * 5.2) : 0;
  const speakTilt = isSpeaking ? Math.sin(phase * 2.8) * (0.8 + ampLevel * 3.0) : 0;
  const headTransform = `translate(0, ${(breatheY + speakNod).toFixed(2)}) rotate(${(idleTilt + speakTilt).toFixed(2)} 200 285)`;
  const eyeScaleY = Math.max(0.08, 1 - blink * 0.92);
  const browLift = isSpeaking ? mouthOpen * 5.2 : isListening ? 3.5 : 0;

  if (persona === "atlas") {
    const jawDrop = isSpeaking ? 1.5 + mouthOpen * 9.5 : 0;
    const glowStrength = isSpeaking ? 0.55 + mouthOpen * 0.45 : isListening ? 0.5 : 0.24;

    return (
      <div className="relative flex h-full w-full items-center justify-center overflow-hidden bg-[radial-gradient(ellipse_at_50%_38%,#142844_0%,#0B1628_58%,#060B14_100%)]">
        <svg
          viewBox="0 0 400 440"
          preserveAspectRatio="xMidYMax meet"
          className="h-full w-full select-none"
          role="img"
          aria-label="Atlas, androide animado hablando sobre Vortex ID"
        >
          <defs>
            <linearGradient id="atlasShell" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#DCE4EE" />
              <stop offset="50%" stopColor="#94A3B8" />
              <stop offset="100%" stopColor="#475569" />
            </linearGradient>
            <linearGradient id="atlasDark" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#1E293B" />
              <stop offset="100%" stopColor="#09101D" />
            </linearGradient>
            <linearGradient id="atlasFace" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#101E33" />
              <stop offset="100%" stopColor="#070E1A" />
            </linearGradient>
            <linearGradient id="atlasCyan" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#06B6D4" />
              <stop offset="50%" stopColor="#67E8F9" />
              <stop offset="100%" stopColor="#0284C7" />
            </linearGradient>
            <radialGradient id="atlasAura" cx="50%" cy="42%" r="48%">
              <stop offset="0%" stopColor="#06B6D4" stopOpacity={glowStrength * 0.35} />
              <stop offset="100%" stopColor="#06B6D4" stopOpacity="0" />
            </radialGradient>
            <filter id="cyanGlow" x="-40%" y="-40%" width="180%" height="180%">
              <feGaussianBlur stdDeviation="3.5" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
            <clipPath id="atlasLogoClip">
              <rect x="168" y="338" width="64" height="64" rx="12" />
            </clipPath>
          </defs>

          {/* Ambient Studio Halo */}
          <circle cx="200" cy="185" r="165" fill="url(#atlasAura)" />

          {/* Subtle Tech Halo Ring behind head */}
          <circle
            cx="200"
            cy="185"
            r="128"
            fill="none"
            stroke="#38BDF8"
            strokeOpacity={isSpeaking ? 0.25 + ampLevel * 0.35 : 0.12}
            strokeWidth="1"
            strokeDasharray="6 8"
          />

          {/* Shoulders & Torso */}
          <g transform={`translate(0, ${(breatheY * 0.7).toFixed(2)})`}>
            <path
              d="M72 440 C78 352 118 320 162 314 L238 314 C282 320 322 352 328 440 Z"
              fill="url(#atlasShell)"
              stroke="#334155"
              strokeWidth="1.5"
            />
            <path
              d="M118 440 C124 366 146 334 176 326 L224 326 C254 334 276 366 282 440 Z"
              fill="url(#atlasDark)"
            />
            {/* Real Official Vortex ID Logo on Atlas Chest Core */}
            <rect
              x="166"
              y="336"
              width="68"
              height="68"
              rx="13"
              fill="#051329"
              stroke="#38BDF8"
              strokeOpacity={0.6 + ampLevel * 0.4}
              strokeWidth="2"
              filter="url(#cyanGlow)"
            />
            <image
              href={ASSETS.vortexLogo}
              x="168"
              y="338"
              width="64"
              height="64"
              preserveAspectRatio="xMidYMid slice"
              clipPath="url(#atlasLogoClip)"
            />

            {/* Neck hydraulics */}
            <rect x="172" y="274" width="56" height="48" rx="10" fill="url(#atlasDark)" />
            <line x1="184" y1="280" x2="184" y2="318" stroke="#475569" strokeWidth="3" />
            <line x1="216" y1="280" x2="216" y2="318" stroke="#475569" strokeWidth="3" />
            {/* Neck acoustic rings */}
            {[290, 299, 308].map((y, idx) => (
              <line
                key={y}
                x1="190"
                y1={y}
                x2="210"
                y2={y}
                stroke="#38BDF8"
                strokeOpacity={
                  isSpeaking ? Math.min(1, 0.25 + (bars[idx * 2 + 2] ?? 0) * 0.85) : 0.2
                }
                strokeWidth="2"
                strokeLinecap="round"
              />
            ))}
          </g>

          {/* Animated Head Assembly */}
          <g transform={headTransform}>
            {/* Ear Acoustic Pods */}
            <rect x="96" y="160" width="22" height="62" rx="10" fill="url(#atlasShell)" />
            <rect x="282" y="160" width="22" height="62" rx="10" fill="url(#atlasShell)" />
            <rect
              x="103"
              y="174"
              width="4"
              height="34"
              rx="2"
              fill="#38BDF8"
              opacity={glowStrength}
              filter="url(#cyanGlow)"
            />
            <rect
              x="293"
              y="174"
              width="4"
              height="34"
              rx="2"
              fill="#38BDF8"
              opacity={glowStrength}
              filter="url(#cyanGlow)"
            />

            {/* Main Cranium */}
            <path
              d="M118 162 C118 96 154 68 200 68 C246 68 282 96 282 162 L276 226 C272 262 240 286 200 286 C160 286 128 262 124 226 Z"
              fill="url(#atlasShell)"
              stroke="#64748B"
              strokeWidth="1.5"
            />
            {/* Forehead brushed seam */}
            <path
              d="M148 92 Q200 108 252 92"
              fill="none"
              stroke="#475569"
              strokeWidth="1.4"
              opacity="0.65"
            />
            {/* Chin articulate plate moves clearly downward when speaking */}
            <g transform={`translate(0, ${jawDrop.toFixed(2)})`}>
              <path
                d="M148 248 Q200 278 252 248 L244 268 Q200 294 156 268 Z"
                fill="#CBD5E1"
                stroke={isSpeaking ? "#38BDF8" : "#64748B"}
                strokeOpacity={isSpeaking ? 0.55 + mouthOpen * 0.45 : 1}
                strokeWidth="1.2"
              />
            </g>

            {/* Full Dark Optical Visor Screen */}
            <path
              d="M134 156 C134 126 154 116 200 116 C246 116 266 126 266 156 L262 216 C258 242 232 256 200 256 C168 256 142 242 138 216 Z"
              fill="url(#atlasFace)"
              stroke="#334155"
              strokeWidth="2"
            />
            {/* Subtle glass reflection */}
            <path
              d="M146 134 C166 124 205 123 230 128"
              fill="none"
              stroke="#94A3B8"
              strokeOpacity="0.22"
              strokeWidth="3"
              strokeLinecap="round"
            />

            {/* Expressive Android Eyes (real eyelid scaleY blink) */}
            <g transform={`translate(168, ${172 - browLift * 0.4}) scale(1, ${eyeScaleY.toFixed(3)})`}>
              <rect
                x="-21"
                y="-11"
                width="42"
                height="22"
                rx="11"
                fill="#38BDF8"
                opacity={isListening ? 1 : 0.92}
                filter="url(#cyanGlow)"
              />
              <rect x="-12" y="-6" width="24" height="12" rx="6" fill="#E0F2FE" />
            </g>
            <g transform={`translate(232, ${172 - browLift * 0.4}) scale(1, ${eyeScaleY.toFixed(3)})`}>
              <rect
                x="-21"
                y="-11"
                width="42"
                height="22"
                rx="11"
                fill="#38BDF8"
                opacity={isListening ? 1 : 0.92}
                filter="url(#cyanGlow)"
              />
              <rect x="-12" y="-6" width="24" height="12" rx="6" fill="#E0F2FE" />
            </g>

            {/* Real-time Audio-Reactive Speech Mouth Array inside Visor */}
            <g transform="translate(200, 222)">
              {isSpeaking || mouthOpen > 0.03 ? (
                <g>
                  {/* Dark recessed mouth cavity that expands as Atlas speaks */}
                  <rect
                    x="-46"
                    y={-(8 + mouthOpen * 13)}
                    width="92"
                    height={16 + mouthOpen * 26}
                    rx="10"
                    fill="#030914"
                    stroke="#38BDF8"
                    strokeOpacity={0.35 + mouthOpen * 0.5}
                    strokeWidth="1.4"
                  />
                  <g filter="url(#cyanGlow)">
                    {[-36, -24, -12, 0, 12, 24, 36].map((x, idx) => {
                      const barIdx = Math.min(bars.length - 1, idx + 2);
                      const centerBoost = 1 - Math.abs(idx - 3) * 0.12;
                      const wave = Math.sin(phase * 14 + idx * 1.15) * 0.5 + 0.5;
                      const h = Math.max(
                        5,
                        (mouthOpen * 22 + (bars[barIdx] ?? 0) * 18 + wave * mouthOpen * 8) *
                          centerBoost
                      );
                      return (
                        <rect
                          key={x}
                          x={x - 3.8}
                          y={-h / 2}
                          width="7.6"
                          height={h}
                          rx="3.8"
                          fill="url(#atlasCyan)"
                        />
                      );
                    })}
                  </g>
                </g>
              ) : isListening ? (
                <path
                  d="M-34 0 Q0 8 34 0"
                  fill="none"
                  stroke="#38BDF8"
                  strokeWidth="3.8"
                  strokeLinecap="round"
                  filter="url(#cyanGlow)"
                />
              ) : (
                <path
                  d="M-30 -1 Q0 10 30 -1"
                  fill="none"
                  stroke="#38BDF8"
                  strokeWidth="3.2"
                  strokeLinecap="round"
                  opacity="0.78"
                />
              )}
            </g>
          </g>
        </svg>

        {showChrome && (
          <>
            {/* Official Vortex ID Logo Plaque (top-left) */}
            <div className="pointer-events-none absolute top-3 left-3 z-10 flex items-center gap-2 rounded-lg border border-[#1E3A5F]/90 bg-[#060B14]/82 p-1.5 pr-2.5 backdrop-blur-sm">
              <img
                src={ASSETS.vortexLogo}
                alt="Logo oficial Vortex ID"
                referrerPolicy="no-referrer"
                className="h-8 w-8 rounded-md object-cover"
              />
              <div className="leading-tight">
                <p className="font-display text-[11px] font-semibold tracking-wide text-white">
                  VORTEX <span className="text-[#38BDF8]">ID</span>
                </p>
                <p className="text-[9px] text-[#94A3B8]">SOS · QR</p>
              </div>
            </div>

            {/* Real Vortex ID QR Keychain presented beside Atlas with gentle float & speech glow */}
            <div
              className="pointer-events-none absolute right-3 bottom-[82px] z-10 w-[86px] overflow-hidden rounded-xl border border-[#38BDF8]/45 bg-[#060B14]/90 p-1 shadow-[0_8px_24px_rgba(6,182,212,0.22)] will-change-transform sm:w-[96px]"
              style={{
                transform: `translate3d(0, ${(Math.sin(phase * 1.45) * 3.5).toFixed(2)}px, 0) rotate(${(Math.sin(phase * 0.9) * 1.8).toFixed(2)}deg) scale(${(1 + (isSpeaking ? ampLevel * 0.05 : 0)).toFixed(3)})`,
                boxShadow: isSpeaking
                  ? `0 8px 28px rgba(56, 189, 248, ${(0.28 + ampLevel * 0.42).toFixed(2)})`
                  : "0 8px 22px rgba(6, 182, 212, 0.18)",
              }}
            >
              <div className="aspect-[3/4.2] w-full overflow-hidden rounded-lg bg-[#050A12]">
                <img
                  src={ASSETS.vortexKeychain}
                  alt="Llavero físico Vortex ID con código QR SOS"
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover object-left"
                />
              </div>
            </div>
          </>
        )}
      </div>
    );
  }

  // VEGA — Stylized Editorial Virtual Human Presenter with smooth Bezier lip-sync & real blinking
  const mouthOpenH = mouthOpen * 22; // 0..22 px vertical opening
  const mouthHalfW = 19 + (1 - mouthOpen) * 5;
  const upperLipPath = `M ${200 - mouthHalfW} 228 Q 200 ${223 - mouthOpen * 3} ${200 + mouthHalfW} 228`;
  const lowerLipPath = `Q 200 ${233 + mouthOpenH} ${200 - mouthHalfW} 228 Z`;

  return (
    <div className="relative flex h-full w-full items-center justify-center overflow-hidden bg-[radial-gradient(ellipse_at_50%_35%,#1B2F4A_0%,#0E1A2D_58%,#060B14_100%)]">
      <svg
        viewBox="0 0 400 440"
        preserveAspectRatio="xMidYMax meet"
        className="h-full w-full select-none"
        role="img"
        aria-label="Vega, presentadora virtual animada hablando sobre Vortex ID"
      >
        <defs>
          <linearGradient id="vegaSkin" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#E6B89A" />
            <stop offset="100%" stopColor="#CC9574" />
          </linearGradient>
          <linearGradient id="vegaSkinShadow" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#B87F5F" />
            <stop offset="100%" stopColor="#9E684B" />
          </linearGradient>
          <linearGradient id="vegaHair" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#262C3A" />
            <stop offset="100%" stopColor="#0F141E" />
          </linearGradient>
          <linearGradient id="vegaTop" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#2B394F" />
            <stop offset="100%" stopColor="#141E2E" />
          </linearGradient>
          <radialGradient id="vegaAura" cx="50%" cy="40%" r="48%">
            <stop
              offset="0%"
              stopColor="#38BDF8"
              stopOpacity={isSpeaking ? 0.14 + ampLevel * 0.18 : 0.08}
            />
            <stop offset="100%" stopColor="#38BDF8" stopOpacity="0" />
          </radialGradient>
          <clipPath id="vegaMouthClip">
            <path d={`${upperLipPath} ${lowerLipPath}`} />
          </clipPath>
          <clipPath id="vegaLogoClip">
            <rect x="166" y="346" width="68" height="68" rx="10" />
          </clipPath>
        </defs>

        {/* Soft Studio Rim Light */}
        <circle cx="200" cy="180" r="165" fill="url(#vegaAura)" />

        {/* Subtle Acoustic Pulse Arcs when speaking */}
        {isSpeaking && (
          <g fill="none" stroke="#38BDF8" strokeLinecap="round">
            <path
              d="M92 182 Q76 210 92 238"
              strokeOpacity={0.2 + ampLevel * 0.4}
              strokeWidth="2"
            />
            <path
              d="M308 182 Q324 210 308 238"
              strokeOpacity={0.2 + ampLevel * 0.4}
              strokeWidth="2"
            />
          </g>
        )}

        {/* Back Hair Layer */}
        <g transform={headTransform}>
          <path
            d="M116 174 C104 94 148 56 200 56 C252 56 296 94 284 174 L292 256 C292 288 268 308 238 308 L162 308 C132 308 108 288 108 256 Z"
            fill="url(#vegaHair)"
          />
        </g>

        {/* Shoulders & Minimalist Mock-Neck Sweater */}
        <g transform={`translate(0, ${(breatheY * 0.7).toFixed(2)})`}>
          <path
            d="M66 440 C74 344 120 318 166 308 L234 308 C280 318 326 344 334 440 Z"
            fill="url(#vegaTop)"
          />
          {/* Neck */}
          <path
            d="M174 268 L226 268 L232 324 Q200 342 168 324 Z"
            fill="url(#vegaSkinShadow)"
          />
          {/* Collar Rim */}
          <path
            d="M164 316 Q200 334 236 316 L236 334 Q200 352 164 334 Z"
            fill="#243146"
          />
          {/* Real Official Vortex ID Logo printed on Vega's shirt */}
          <rect
            x="165"
            y="345"
            width="70"
            height="70"
            rx="11"
            fill="#051329"
            stroke="#38BDF8"
            strokeOpacity="0.45"
            strokeWidth="1.4"
          />
          <image
            href={ASSETS.vortexLogo}
            x="166"
            y="346"
            width="68"
            height="68"
            preserveAspectRatio="xMidYMid slice"
            clipPath="url(#vegaLogoClip)"
          />
        </g>

        {/* Animated Head */}
        <g transform={headTransform}>
          {/* Ears & subtle hoop earrings */}
          <ellipse cx="128" cy="188" rx="11" ry="18" fill="url(#vegaSkinShadow)" />
          <ellipse cx="272" cy="188" rx="11" ry="18" fill="url(#vegaSkinShadow)" />
          <circle cx="126" cy="206" r="5" fill="none" stroke="#E2C08D" strokeWidth="2" />
          <circle cx="274" cy="206" r="5" fill="none" stroke="#E2C08D" strokeWidth="2" />

          {/* Face Contour */}
          <path
            d="M132 162 C132 104 162 78 200 78 C238 78 268 104 268 162 C268 228 242 276 200 280 C158 276 132 228 132 162 Z"
            fill="url(#vegaSkin)"
          />
          {/* Soft warm cheeks */}
          <ellipse cx="156" cy="205" rx="18" ry="10" fill="#D98276" opacity="0.2" />
          <ellipse cx="244" cy="205" rx="18" ry="10" fill="#D98276" opacity="0.2" />

          {/* Front Swept Hair */}
          <path
            d="M126 164 C126 102 156 64 202 64 C248 64 276 100 274 162 C256 122 232 104 198 106 C170 108 148 122 126 164 Z"
            fill="url(#vegaHair)"
          />
          <path
            d="M138 118 Q174 88 224 92"
            fill="none"
            stroke="#475569"
            strokeWidth="2.5"
            strokeLinecap="round"
            opacity="0.35"
          />

          {/* Eyebrows (expressive micro-lift) */}
          <path
            d={`M150 ${152 - browLift} Q168 ${144 - browLift} 184 ${150 - browLift}`}
            fill="none"
            stroke="#1F2430"
            strokeWidth="4.2"
            strokeLinecap="round"
          />
          <path
            d={`M216 ${150 - browLift} Q232 ${144 - browLift} 250 ${152 - browLift}`}
            fill="none"
            stroke="#1F2430"
            strokeWidth="4.2"
            strokeLinecap="round"
          />

          {/* Eyes (smooth eyelid scaleY blink — never crude circles!) */}
          <g transform={`translate(168, 174) scale(1, ${eyeScaleY.toFixed(3)})`}>
            <ellipse cx="0" cy="0" rx="14" ry="9" fill="#FFFFFF" />
            <circle cx="0" cy="0.5" r="6.2" fill="#3B261A" />
            <circle cx="0" cy="0.5" r="3.1" fill="#120A06" />
            <circle cx="2.5" cy="-2.2" r="1.8" fill="#FFFFFF" />
            <path
              d="M-15 -1 Q0 -11 15 -1"
              fill="none"
              stroke="#141820"
              strokeWidth="2.6"
              strokeLinecap="round"
            />
          </g>
          <g transform={`translate(232, 174) scale(1, ${eyeScaleY.toFixed(3)})`}>
            <ellipse cx="0" cy="0" rx="14" ry="9" fill="#FFFFFF" />
            <circle cx="0" cy="0.5" r="6.2" fill="#3B261A" />
            <circle cx="0" cy="0.5" r="3.1" fill="#120A06" />
            <circle cx="2.5" cy="-2.2" r="1.8" fill="#FFFFFF" />
            <path
              d="M-15 -1 Q0 -11 15 -1"
              fill="none"
              stroke="#141820"
              strokeWidth="2.6"
              strokeLinecap="round"
            />
          </g>

          {/* Subtle Sculpted Nose */}
          <path
            d="M198 176 L195 202 Q200 207 207 203"
            fill="none"
            stroke="#B47C5D"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* Smooth Real-Time Morphing Mouth (Lip-Sync Viseme) */}
          <g>
            {/* Outer warm lip contour */}
            <path
              d={`${upperLipPath} ${lowerLipPath}`}
              fill="#6B282B"
              stroke="#B85C5C"
              strokeWidth={mouthOpen > 0.08 ? "3.2" : "2.8"}
              strokeLinejoin="round"
            />
            {mouthOpen > 0.06 ? (
              <g clipPath="url(#vegaMouthClip)">
                {/* Upper teeth edge */}
                <rect x="178" y="220" width="44" height="10" rx="3" fill="#F8F4F0" />
                {/* Natural shaded tongue */}
                <ellipse
                  cx="200"
                  cy={236 + mouthOpenH * 0.55}
                  rx="16"
                  ry={6 + mouthOpen * 4}
                  fill="#B9565C"
                />
              </g>
            ) : (
              /* Friendly calm closed smile when idle/listening */
              <path
                d={
                  isListening
                    ? "M180 227 Q200 237 220 227"
                    : "M178 226 Q200 239 222 226"
                }
                fill="none"
                stroke="#B25858"
                strokeWidth="3"
                strokeLinecap="round"
              />
            )}
          </g>
        </g>
      </svg>

      {showChrome && (
        <>
          {/* Official Vortex ID Logo Plaque (top-left) */}
          <div className="pointer-events-none absolute top-3 left-3 z-10 flex items-center gap-2 rounded-lg border border-[#1E3A5F]/90 bg-[#060B14]/82 p-1.5 pr-2.5 backdrop-blur-sm">
            <img
              src={ASSETS.vortexLogo}
              alt="Logo oficial Vortex ID"
              referrerPolicy="no-referrer"
              className="h-8 w-8 rounded-md object-cover"
            />
            <div className="leading-tight">
              <p className="font-display text-[11px] font-semibold tracking-wide text-white">
                VORTEX <span className="text-[#38BDF8]">ID</span>
              </p>
              <p className="text-[9px] text-[#94A3B8]">SOS · QR</p>
            </div>
          </div>

          {/* Real Vortex ID QR Keychain held/presented beside Vega with gentle float & speech glow */}
          <div
            className="pointer-events-none absolute right-3 bottom-[82px] z-10 w-[86px] overflow-hidden rounded-xl border border-[#38BDF8]/45 bg-[#060B14]/90 p-1 shadow-[0_8px_24px_rgba(6,182,212,0.22)] will-change-transform sm:w-[96px]"
            style={{
              transform: `translate3d(0, ${(Math.sin(phase * 1.45) * 3.5).toFixed(2)}px, 0) rotate(${(Math.sin(phase * 0.9) * 1.8).toFixed(2)}deg) scale(${(1 + (isSpeaking ? ampLevel * 0.05 : 0)).toFixed(3)})`,
              boxShadow: isSpeaking
                ? `0 8px 28px rgba(56, 189, 248, ${(0.28 + ampLevel * 0.42).toFixed(2)})`
                : "0 8px 22px rgba(6, 182, 212, 0.18)",
            }}
          >
            <div className="aspect-[3/4.2] w-full overflow-hidden rounded-lg bg-[#050A12]">
              <img
                src={ASSETS.vortexKeychain}
                alt="Llavero físico Vortex ID con código QR SOS"
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover object-left"
              />
            </div>
          </div>
        </>
      )}
    </div>
  );
}
