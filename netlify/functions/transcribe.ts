import {
  describeApiError,
  getAudioClient,
  isRateLimitError,
  jsonResponse,
  optionsResponse,
  safeParseJsonBody,
  type NetlifyEvent,
  type NetlifyResponse,
} from "./_shared.ts";

export async function handler(event: NetlifyEvent): Promise<NetlifyResponse> {
  if (event.httpMethod === "OPTIONS") return optionsResponse();
  if (event.httpMethod !== "POST") {
    return jsonResponse(405, { error: "Método no permitido." });
  }

  const body = safeParseJsonBody(event.body);
  const audioBase64 =
    typeof body.audioBase64 === "string" ? body.audioBase64.trim() : "";
  const mimeType =
    typeof body.mimeType === "string" ? body.mimeType.trim() : "audio/webm";

  if (!audioBase64) {
    return jsonResponse(400, { error: "No se recibió audio para transcribir." });
  }

  const audioAi = getAudioClient();
  if (!audioAi) {
    console.warn("[transcribe] Falta GEMINI_API_KEY en Netlify.");
    return jsonResponse(503, {
      error: "Configura GEMINI_API_KEY en Netlify para habilitar la transcripción en la nube.",
    });
  }

  try {
    const interaction = await audioAi.interactions.create({
      model: "gemini-3.5-transcribe",
      input: [
        {
          type: "audio",
          data: audioBase64,
          mime_type: mimeType,
        },
        {
          type: "text",
          text: "Transcribe exactamente lo que dice el usuario en el mismo idioma en que habló (español, inglés, portugués, italiano, francés, etc.), sin traducir ni añadir comentarios ni formato.",
        },
      ],
      store: false,
    });

    const transcript = (interaction.output_text ?? "").trim();
    if (!transcript) {
      return jsonResponse(422, {
        error: "No se escuchó voz clara. Acércate al micrófono e intenta de nuevo.",
      });
    }

    return jsonResponse(200, { transcript });
  } catch (err) {
    console.warn(`[transcribe] ${describeApiError(err)}.`);
    if (isRateLimitError(err)) {
      return jsonResponse(429, {
        error: "Se alcanzó el límite temporal de transcripción. Intenta en unos segundos.",
      });
    }
    return jsonResponse(500, {
      error: "No fue posible transcribir el audio en este momento. Intenta nuevamente.",
    });
  }
}
