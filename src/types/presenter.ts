export type PersonaId = "vega" | "atlas";

export type VoiceState =
  | "idle"
  | "connecting"
  | "listening"
  | "thinking"
  | "speaking"
  | "recording";

export interface PresenterMeta {
  id: PersonaId;
  name: string;
  roleLabel: string;
  shortDesc: string;
  imageUrl: string;
  imageClassName: string;
  greetingText: string;
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  persona?: PersonaId;
  text: string;
  via: "voice" | "text" | "topic";
  timestamp: string;
}

export const VORTEX_APP_URL = "https://proyectososvortexid.netlify.app";

export const ASSETS = {
  vortexLogo: "/assets/aistudio/WhatsApp_Image_2026-11-19_at_18.31.07_7af786a3.jpeg",
  vortexKeychain: "/assets/aistudio/LLAVERO_VORTEX_ID_e349ee91.png",
  vegaPortrait: "/src/assets/images/vega_vortex_keychain_1798205446906.jpg",
  atlasPortrait: "/src/assets/images/presenter_android_atlas_1798159667703.jpg",
} as const;

export const PRESENTERS: Record<PersonaId, PresenterMeta> = {
  vega: {
    id: "vega",
    name: "Vega",
    roleLabel: "Persona virtual",
    shortDesc: "Asesora cercana para explicar la membresía, la app y tu llavero QR.",
    imageUrl: ASSETS.vegaPortrait,
    imageClassName: "object-cover object-[50%_20%]",
    greetingText:
      "Si mañana vos o alguien que querés tuviera una emergencia y no pudiera hablar, ¿quién le diría al médico su grupo sanguíneo, sus alergias o a quién llamar? Para esos segundos que valen una vida nació Vortex ID, un Sistema de Asistencia Médica pensado para cuidar a tu familia en Punta Alta y en cada viaje. El auxilio urgente es siempre gratuito para todos, y cuando elegís sumarte para sostener esta red, te regalamos el llavero QR con tu ficha médica verificada y protegida con tu PIN. Soy Vega, preguntame lo que necesites.",
  },
  atlas: {
    id: "atlas",
    name: "Atlas",
    roleLabel: "Androide",
    shortDesc: "Especialista enfocado en seguridad con PIN, respuesta SOS y respaldo médico.",
    imageUrl: ASSETS.atlasPortrait,
    imageClassName: "object-cover object-[50%_16%]",
    greetingText:
      "En una emergencia en la calle o en la ruta, cada segundo cuenta y a veces no podemos hablar ni desbloquear el teléfono. Soy Atlas, de Vortex ID: un Sistema de Asistencia Médica que resguarda a tu familia en Punta Alta y en cada viaje con auxilio urgente siempre gratuito. Cuando elegís sumarte para sostener esta red, te regalamos el llavero físico QR vinculado a tu ficha médica verificada y protegida con tu clave PIN. ¿En qué te puedo ayudar?",
  },
};

export const QUICK_PROMPTS = [
  {
    label: "Sistema de Asistencia",
    question: "Contame qué es el Sistema de Asistencia Médica Vortex ID y cómo protege a mi familia en Punta Alta y de viaje.",
  },
  {
    label: "Qué es gratis y cómo se sostiene",
    question: "¿Qué servicios son siempre gratuitos para todos y cómo ayuda la membresía a sostener el sistema y regalar el llavero QR?",
  },
  {
    label: "Identidad y doble respaldo",
    question: "¿Cómo funcionan el Control de Identidad con foto y la Distinción de Validez Verificada (grupo sanguíneo y donante INCUCAI)?",
  },
  {
    label: "Modo Viajero y alertas",
    question: "¿Qué informa el Modo Viajero sobre el clima, alertas meteorológicas, hospitales, comisarías y farmacias según mi ubicación?",
  },
];

export const HERO_SPECS = [
  { value: "Gratis", label: "Auxilio 107 / 911 y farmacias de turno" },
  { value: "24/7", label: "Ficha médica cifrada + QR HD" },
  { value: "PIN", label: "Confidencialidad bajo tu control" },
  { value: "$3.000", label: "Aporte que sostiene el sistema + llavero" },
];

export const FAQ_ITEMS = [
  {
    q: "¿Qué servicios son siempre gratuitos y qué sostiene la membresía de $3.000?",
    a: "El auxilio urgente es siempre gratuito para todos: llamadas directas al 107 y 911, farmacias de turno 24 hs con alertas y escaneo de tu QR ante cualquier emergencia. Tu cuota de $3.000 sostiene tu ficha médica cifrada 24/7, el QR HD para pantalla bloqueada y llavero, la nube segura, mejoras continuas y soporte local, e incluye de regalo tu llavero físico real Vortex ID SOS.",
  },
  {
    q: "¿Qué es el Control de Identidad con foto oficial en la Ficha Médica SOS?",
    a: "La ficha principal muestra tu fotografía oficial, nombre, DNI y domicilio (ID OK) para que quien te socorre confirme que la persona asistida coincide con el titular y verifique que el llavero no pertenezca a un tercero por robo o extravío.",
  },
  {
    q: "¿Qué significa la Distinción de Validez Verificada (Doble Respaldo)?",
    a: "Permite respaldar dos datos críticos con constancia visible en la ficha: tu grupo sanguíneo validado con estudio médico y laboratorio de respaldo (recordando que en transfusión siempre rige la prueba hospitalaria), y tu condición de donante INCUCAI confirmado.",
  },
  {
    q: "¿Cómo protegen la confidencialidad de mis datos médicos en la aplicación?",
    a: "Tu ficha médica cifrada está resguardada con tu clave PIN personal. Solo vos podés cargar, confirmar o modificar tus datos, alergias, medicación y contactos en proyectososvortexid.netlify.app sin necesidad de cambiar tu llavero.",
  },
  {
    q: "¿Qué ofrece el Modo Viajero cuando salgo de Punta Alta?",
    a: "Te acompaña adonde vayas: informa las condiciones climáticas, las alertas meteorológicas y, ante cualquier desperfecto o emergencia, ubica hospitales, comisarías y farmacias según tu ubicación actual.",
  },
  {
    q: "¿Qué guías de Primeros Auxilios incluye el Sistema de Asistencia Médica?",
    a: "Cuenta con información práctica sobre RCP, maniobra de Heimlich, atención de heridas y cómo actuar ante convulsiones, pensada para acompañarte mientras llega la ambulancia o llamás al 107 / 911.",
  },
  {
    q: "¿Dónde ingreso para cargar mis datos y activar mi escudo personal?",
    a: "Directamente desde nuestra aplicación oficial en proyectososvortexid.netlify.app, que podés instalar en Android y iPhone, generar tu QR HD para la pantalla bloqueada y vincular tu llavero físico de regalo.",
  },
];
