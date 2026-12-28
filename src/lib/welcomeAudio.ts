import vegaManana from "../assets/audio/vega-manana.mp3";
import vegaTarde from "../assets/audio/vega-tarde.mp3";
import vegaNoche from "../assets/audio/vega-noche.mp3";
import type { PersonaId } from "../types/presenter";
import type { ContextualGreeting } from "./contextualGreeting";

const VEGA_INSTANT_GREETINGS: Record<ContextualGreeting["timeGreeting"], string> = {
  "Buenos días": vegaManana,
  "Buenas tardes": vegaTarde,
  "Buenas noches": vegaNoche,
};

// Returns Vega's pre-rendered, Vite content-hashed studio MP3 URL for instant (<80ms),
// zero-quota playback on normal days. Returns null on special holidays so live TTS
// speaks the personalized occasion greeting.
export function getInstantWelcomeAudioUrl(
  _persona: PersonaId,
  greeting: ContextualGreeting
): string | null {
  if (greeting.occasion) return null;
  return VEGA_INSTANT_GREETINGS[greeting.timeGreeting] ?? null;
}
