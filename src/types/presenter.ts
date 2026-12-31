import familiaVortex5Url from "../assets/familia-vortex-5.jpg";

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
  vortexShield: "/assets/vortex-shield.png",
  vortexKeychain: "/assets/aistudio/LLAVERO_VORTEX_ID_e349ee91.png",
  vortexKeychainFront: "/assets/llavero-dorso.png",
  vortexKeychainBack: "/assets/llavero-frente.png",
  vortexFamilyBanner: familiaVortex5Url,
} as const;

export const PRESENTERS: Record<PersonaId, PresenterMeta> = {
  vega: {
    id: "vega",
    name: "Vega",
    roleLabel: "Persona virtual",
    shortDesc: "Asesora cercana para explicar la membresía, la app y tu llavero QR.",
    greetingText:
      "Soy Vega, de Vortex ID. Hay momentos en la vida en los que cada segundo importa y no poder hablar puede cambiarlo todo. Por eso nació Vortex ID: un Sistema de Asistencia Médica diseñado para cuidar lo que más querés, a tu familia y a vos — grandes, chicos y quienes más te necesitan —, reuniendo en tu llavero QR y tu pantalla bloqueada tu ficha médica verificada y protegida con PIN, farmacias de turno y acompañamiento estés donde estés. Un escaneo puede salvar una vida. ¿Querés preguntarme algo o tocar los botones que ves a mi lado para descubrir cómo te protegemos?",
  },
  atlas: {
    id: "atlas",
    name: "Atlas",
    roleLabel: "Androide",
    shortDesc: "Especialista enfocado en seguridad con PIN, respuesta SOS y respaldo médico.",
    greetingText:
      "Soy Atlas, tu especialista virtual de Vortex ID. Cuando ocurre una emergencia, los médicos necesitan respuestas claras al instante. Por eso nació Vortex ID: tecnología que protege, un Sistema de Asistencia Médica que vincula tu llavero QR físico y tu pantalla de bloqueo con tu ficha clínica verificada, control de identidad con foto y respaldo protegido con PIN, además de alertas y Modo Viajero. Un escaneo puede salvar una vida. ¿En qué te puedo ayudar?",
  },
};

export const QUICK_PROMPTS = [
  {
    label: "Sistema de Asistencia",
    question: "Contame qué es el Sistema de Asistencia Médica Vortex ID y cómo protege a mi familia estés donde estés y de viaje.",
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
    label: "QR en pantalla bloqueada",
    question: "¿Cómo funciona el QR en pantalla bloqueada y cómo lo coloco paso a paso como fondo en Android o iPhone?",
  },
  {
    label: "Alertas clima y Modo Viajero",
    question: "¿Cómo funcionan el clima y las alertas meteorológicas en Punta Alta y en el Modo Viajero?",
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
    q: "¿Pueden escanear mi ficha médica si la pantalla se apaga, está bloqueada o sin batería?",
    a: "Si el celular tiene batería y solo entró en reposo o está bloqueado, sí: al tocar la pantalla o el botón lateral se enciende y escanean tu QR sin pedir tu clave, huella ni rostro (y tus chats, fotos y cuentas siguen cerrados). Si el celular se queda sin batería (descargado) o se rompe, la pantalla no enciende y es imposible escanearlo: ahí la única opción es tu llavero físico impreso Vortex ID.",
  },
  {
    q: "¿Cómo coloco el QR como fondo de pantalla de bloqueo en Android o iPhone?",
    a: "Primero guardás tu imagen QR HD en tu galería desde la aplicación. En Android abrís la foto, tocás los tres puntos, elegís «Establecer como fondo de pantalla» y luego «Pantalla de bloqueo». En iPhone abrís la foto, tocás Compartir, «Fondo de pantalla», la centrás para que el reloj no tape el QR y la dejás solo en «Pantalla de bloqueo». Luego probá escanearla con otro celular.",
  },
  {
    q: "¿Dónde aparecen las alertas meteorológicas y qué ofrece el Modo Viajero?",
    a: "El clima y las alertas meteorológicas están en dos módulos: en la pantalla principal de Punta Alta (antes de activar el Modo Viajero) para tu cuidado diario en la ciudad, y dentro del Modo Viajero cuando salís de viaje, donde además te muestra hospitales, comisarías, farmacias y estaciones de servicio cercanos según tu ubicación.",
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
