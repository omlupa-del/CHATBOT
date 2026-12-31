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

// Always returns Vega's pre-rendered, Vite content-hashed studio MP3 URL for instant (<80ms),
// zero-quota, fixed-voice playback every day of the year (including holidays such as Dec 31 / Jan 1)
// so live TTS slowness or quota limits can never delay or change the welcome voice.
export function getInstantWelcomeAudioUrl(
  _persona: PersonaId,
  greeting: ContextualGreeting
): string | null {
  return VEGA_INSTANT_GREETINGS[greeting.timeGreeting] ?? null;
}
