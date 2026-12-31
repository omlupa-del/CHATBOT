import topicAuxilio from "../assets/audio/topic-auxilio.mp3";
import topicFicha from "../assets/audio/topic-ficha.mp3";
import topicBloqueo from "../assets/audio/topic-bloqueo.mp3";
import topicClima from "../assets/audio/topic-clima.mp3";

export interface InstantTopicReply {
  id: "auxilio" | "ficha" | "bloqueo" | "clima";
  text: string;
  audioUrl: string;
}

const TOPIC_ENTRIES: Array<InstantTopicReply & { matchQuestion: string }> = [
  {
    id: "auxilio",
    matchQuestion:
      "¿Qué servicios son siempre gratuitos para todos y cómo ayuda la membresía a sostener el sistema y regalar el llavero QR?",
    text: "El auxilio urgente en Vortex ID es siempre gratuito para todos: llamadas directas al 107 y 911, farmacias de turno las veinticuatro horas con alertas y el escaneo del QR en emergencias. Tu membresía de tres mil pesos por Mercado Pago ayuda a sostener la ficha médica cifrada, el QR HD, la nube segura y el soporte, y además te incluye de regalo el llavero físico Vortex ID.",
    audioUrl: topicAuxilio,
  },
  {
    id: "ficha",
    matchQuestion:
      "¿Cómo funcionan el Control de Identidad con foto y la Distinción de Validez Verificada (grupo sanguíneo y donante INCUCAI)?",
    text: "El Control de Identidad muestra tu foto oficial, nombre, DNI y domicilio para confirmar quién sos y evitar usos indebidos. Además, la Validez Verificada respalda tu grupo sanguíneo con estudio médico y laboratorio, recordando que en hospital siempre rige la prueba de compatibilidad, y tu constancia de donante confirmada ante INCUCAI; todo protegido con tu clave PIN.",
    audioUrl: topicFicha,
  },
  {
    id: "bloqueo",
    matchQuestion:
      "¿Cómo funciona el QR en pantalla bloqueada y cómo lo coloco paso a paso como fondo en Android o iPhone?",
    text: "Descargás tu QR HD desde el botón Entrar a Vortex ID y lo ponés como fondo de Pantalla de bloqueo en Android desde los tres puntos de tu galería, o en iPhone desde Compartir, Fondo de pantalla, sin que el reloj tape el código. Si el celular tiene batería en reposo, al tocar la pantalla se escanea sin pedir tu clave; si se queda sin batería o se rompe, te respalda tu llavero físico.",
    audioUrl: topicBloqueo,
  },
  {
    id: "clima",
    matchQuestion:
      "¿Cómo funcionan el clima y las alertas meteorológicas en Punta Alta y en el Modo Viajero?",
    text: "El clima y las alertas meteorológicas están en dos lugares: primero en la pantalla local de Punta Alta, incluso antes de activar el Modo Viajero, para cuidarte cada día; y dentro del Modo Viajero, te acompañan según tu ubicación GPS junto con los hospitales, comisarías, farmacias de turno y estaciones de servicio más cercanos.",
    audioUrl: topicClima,
  },
];

// Maps Vega's 4 interactive side cards (and matching quick prompt chips) to pre-rendered
// studio MP3s recorded with Vega's real Kore voice for instant (<80ms), zero-quota playback.
export function getInstantTopicReply(question: string): InstantTopicReply | null {
  const normalized = question.trim().toLowerCase();
  const match = TOPIC_ENTRIES.find((entry) => entry.matchQuestion.toLowerCase() === normalized);
  if (!match) return null;
  return {
    id: match.id,
    text: match.text,
    audioUrl: match.audioUrl,
  };
}
