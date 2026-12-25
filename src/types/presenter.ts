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
  vegaPortrait: "/src/assets/images/presenter_virtual_vega_1798159666699.jpg",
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
      "Hola, soy Vega. Te presento Vortex ID Punta Alta: nuestra aplicación de emergencias y farmacias de turno con membresía de $3.000 que incluye de regalo el llavero físico con el código QR de tu historia clínica, protegido con tu clave PIN. ¿Qué te gustaría saber?",
  },
  atlas: {
    id: "atlas",
    name: "Atlas",
    roleLabel: "Androide",
    shortDesc: "Especialista enfocado en seguridad con PIN, respuesta SOS y beneficios.",
    imageUrl: ASSETS.atlasPortrait,
    imageClassName: "object-cover object-[50%_16%]",
    greetingText:
      "Hola, soy Atlas. Con la membresía Vortex ID de $3.000 activás tu ficha médica SOS protegida por PIN en la aplicación y recibís de regalo tu llavero QR físico numerado, además de farmacias de turno 24 horas, llamadas al 107 y 911, y aviso GPS por WhatsApp. Preguntame lo que necesites.",
  },
};

export const QUICK_PROMPTS = [
  {
    label: "Membresía $3.000 y llavero",
    question: "¿Qué incluye exactamente la membresía de $3.000 y cómo obtengo el llavero físico con el QR de regalo?",
  },
  {
    label: "Seguridad con PIN",
    question: "¿Cómo funciona la clave PIN en la aplicación para proteger la confidencialidad de mi historia clínica?",
  },
  {
    label: "Farmacias y emergencias",
    question: "¿Cómo funcionan las farmacias de turno con geolocalización y voz, y las llamadas al 107 y 911?",
  },
  {
    label: "GPS y Modo Viajero",
    question: "¿Qué es el aviso GPS por WhatsApp a familiares y para qué sirve el Modo Viajero?",
  },
];

export const HERO_SPECS = [
  { value: "$3.000", label: "Membresía con llavero QR de regalo" },
  { value: "PIN", label: "Confidencialidad y carga segura" },
  { value: "24 h", label: "Farmacias de turno y guardias" },
  { value: "107 / 911", label: "Llamadas directas y GPS WhatsApp" },
];

export const FAQ_ITEMS = [
  {
    q: "¿Cuánto cuesta la membresía y el llavero QR se paga aparte?",
    a: "La membresía oficial hoy tiene un valor de $3.000 (suscripción por débito automático con Mercado Pago) y te entregamos de regalo el llavero físico numerado con el código QR vinculado a tu historia clínica.",
  },
  {
    q: "¿Cómo protegen la confidencialidad de mis datos médicos en la aplicación?",
    a: "En la app cargás tus propios datos personales y de salud, los confirmás y los protegés con tu clave PIN personal. De esta forma, solo vos podés editar o actualizar tu ficha médica con total seguridad.",
  },
  {
    q: "¿Qué funciones trae la aplicación Vortex ID además del QR?",
    a: "Incluye farmacias de turno en tiempo real en Punta Alta (con geolocalización y lectura por voz), llamadas en un toque al 107, 911, Bomberos Voluntarios y Defensa Civil, guardias 24 hs del Hospital Eva Perón y Naval, aviso GPS por WhatsApp a tu familia y Modo Viajero para todo el país.",
  },
  {
    q: "¿Necesito cambiar el llavero si cambio de medicación o teléfono?",
    a: "No. Ingresás a la aplicación con tu clave PIN, actualizás tus datos o contactos y tu llavero físico numerado sigue funcionando al instante con la información renovada.",
  },
  {
    q: "¿Dónde ingreso para cargar mis datos y activar mi cuenta?",
    a: "Directamente desde nuestra aplicación oficial en proyectososvortexid.netlify.app, que además podés instalar en la pantalla de inicio de tu celular Android o iPhone.",
  },
];
