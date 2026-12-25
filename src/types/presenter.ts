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
    shortDesc: "Asesora cercana para explicar cómo Vortex ID protege tu vida y tu familia.",
    imageUrl: ASSETS.vegaPortrait,
    imageClassName: "object-cover object-[50%_18%] scale-[1.28] origin-top",
    greetingText:
      "Hola, soy Vega. Te presento Vortex ID, un llavero inteligente con código QR diseñado para proteger tu vida y la de tu familia. Con un solo escaneo, cualquier persona o paramédico accede a tu salud, ubicación y contactos de emergencia. ¿Qué te gustaría saber?",
  },
  atlas: {
    id: "atlas",
    name: "Atlas",
    roleLabel: "Androide",
    shortDesc: "Especialista robótico enfocado en respuesta SOS, privacidad y fiabilidad.",
    imageUrl: ASSETS.atlasPortrait,
    imageClassName: "object-cover object-[50%_14%] scale-[1.06] origin-top",
    greetingText:
      "Hola, soy Atlas. Vortex ID es un sistema de identidad médica y SOS integrado en un llavero con código QR de acceso inmediato. No necesita baterías ni aplicaciones instaladas: un escaneo puede salvar una vida. Pregúntame lo que necesites.",
  },
};

export const QUICK_PROMPTS = [
  {
    label: "¿Cómo funciona el QR?",
    question: "¿Cómo funciona exactamente el código QR de Vortex ID cuando ocurre una emergencia?",
  },
  {
    label: "Beneficios clave",
    question: "¿Cuáles son los principales beneficios de llevar el llavero inteligente Vortex ID todos los días?",
  },
  {
    label: "¿Necesita app o batería?",
    question: "¿Vortex ID necesita batería, recarga o que la otra persona tenga instalada alguna aplicación?",
  },
  {
    label: "¿Quién debería usarlo?",
    question: "¿Para qué personas o familias recomiendas Vortex ID?",
  },
];

export const HERO_SPECS = [
  { value: "0 baterías", label: "Siempre activo sin recargas" },
  { value: "Sin app", label: "Escaneo desde cualquier cámara" },
  { value: "4 pilares", label: "Salud, ubicación, contacto y asistencia" },
  { value: "24 / 7", label: "Identidad SOS disponible siempre" },
];

export const FAQ_ITEMS = [
  {
    q: "¿Quien escanea mi código QR necesita descargar una aplicación?",
    a: "No. El código QR de Vortex ID se lee directamente con la cámara nativa de cualquier teléfono iPhone o Android y abre la ficha de emergencia en el navegador al instante.",
  },
  {
    q: "¿El llavero Vortex ID lleva batería o requiere cargarse?",
    a: "No. Al funcionar mediante un código QR inteligente de alta visibilidad, nunca se queda sin batería, no requiere cables ni depende de que tu teléfono esté encendido o desbloqueado.",
  },
  {
    q: "¿Qué ocurre si cambio de medicamento, alergia o contacto de emergencia?",
    a: "Puedes actualizar tu información médica y contactos directamente en tu perfil digital. El código QR grabado en tu llavero físico se mantiene igual y muestra siempre los datos actualizados.",
  },
  {
    q: "¿Yo controlo qué información se muestra al escanearlo?",
    a: "Sí. Tú decides qué datos de salud y contacto de emergencia quedan visibles para proteger tu privacidad y asegurar al mismo tiempo una asistencia rápida cuando importa.",
  },
  {
    q: "¿Para quién es ideal llevar Vortex ID?",
    a: "Es útil para cualquier persona en su rutina diaria, y especialmente valioso para adultos mayores, niños, deportistas, ciclistas, viajeros, personas con alergias o condiciones médicas y equipos de trabajo.",
  },
];
