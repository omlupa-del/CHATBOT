import vegaManana from "../assets/audio/vega-manana.mp3";
import vegaTarde from "../assets/audio/vega-tarde.mp3";
import vegaNoche from "../assets/audio/vega-noche.mp3";
import atlasManana from "../assets/audio/atlas-manana.mp3";
import atlasTarde from "../assets/audio/atlas-tarde.mp3";
import atlasNoche from "../assets/audio/atlas-noche.mp3";
import type { PersonaId } from "../types/presenter";
import type { ContextualGreeting } from "./contextualGreeting";

const INSTANT_GREETINGS: Record<
  PersonaId,
  Record<ContextualGreeting["timeGreeting"], string>
> = {
  vega: {
    "Buenos días": vegaManana,
    "Buenas tardes": vegaTarde,
    "Buenas noches": vegaNoche,
  },
  atlas: {
    "Buenos días": atlasManana,
    "Buenas tardes": atlasTarde,
    "Buenas noches": atlasNoche,
  },
};

// Returns a pre-rendered, Vite content-hashed studio MP3 URL for instant (<80ms),
// zero-quota playback on normal days. Returns null on special holidays so live TTS
// speaks the personalized occasion greeting.
export function getInstantWelcomeAudioUrl(
  persona: PersonaId,
  greeting: ContextualGreeting
): string | null {
  if (greeting.occasion) return null;
  return INSTANT_GREETINGS[persona][greeting.timeGreeting] ?? null;
}
