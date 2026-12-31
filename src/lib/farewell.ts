import vegaDespedidaUrl from "../assets/audio/vega-despedida.mp3";

export const VEGA_FAREWELL_REPLY = {
  text: "¡Muchas gracias a vos! Fue un gusto acompañarte con Vortex ID. Quedo aquí en descanso; cuando necesites otra consulta, tocá el micrófono o cualquiera de los botones a mi lado. ¡Que estés muy bien!",
  audioUrl: vegaDespedidaUrl,
} as const;

export type ClosingIntent = "spanish" | "other" | null;

const QUESTION_CONTINUATION_RX =
  /(\?|¿|\b(pero|otra duda|otra pregunta|una pregunta|y como|y cuanto|y donde|y que|como |cuanto|donde |cuando |cual|por que|decime|contame|explicame|podes|puedes|quiero saber|necesito saber|ademas|tambien|what |how |where |when |why |can you|could you|como funciona|quanto)\b)/;

const SPANISH_CLOSING_RX =
  /\b(muchas gracias|mil gracias|muchisimas gracias|gracias por todo|te agradezco|muy amable|excelente gracias|perfecto gracias|buenisimo gracias|genial gracias|listo gracias|ya esta gracias|todo claro|no tengo mas preguntas|no tengo mas dudas|eso es todo|eso era todo|nada mas|solo eso|chau|chao|adios|hasta luego|hasta pronto|nos vemos|bueno gracias|ok gracias|dale gracias|joya gracias|barbaro gracias|si gracias|gracias vega)\b/;

const OTHER_CLOSING_RX =
  /\b(thank you|thanks|many thanks|bye|goodbye|see you|that is all|thats all|nothing else|obrigado|obrigada|muito obrigado|muito obrigada|tchau|ate logo|ate mais)\b/;

// Detects polite closing phrases ("muchas gracias", "chau", "eso es todo", etc.)
// while ignoring turns that continue with a real follow-up question.
export function detectClosingIntent(rawInput: string): ClosingIntent {
  const cleaned = rawInput
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");

  if (!cleaned || cleaned.length > 72) return null;
  if (QUESTION_CONTINUATION_RX.test(cleaned)) return null;

  const bare = cleaned.replace(/[.,!;:"'()[\]{}]+/g, " ").replace(/\s+/g, " ").trim();
  if (bare === "gracias" || bare === "listo" || bare === "perfecto gracias") {
    return "spanish";
  }
  if (SPANISH_CLOSING_RX.test(bare)) {
    return "spanish";
  }
  if (OTHER_CLOSING_RX.test(bare)) {
    return "other";
  }
  return null;
}
