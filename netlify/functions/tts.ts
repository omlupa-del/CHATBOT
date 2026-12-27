import { PERSONA_PROFILES } from "../../server/knowledge.ts";
import {
  cleanTextForSpeech,
  describeApiError,
  getAudioClient,
  isRateLimitError,
  jsonResponse,
  optionsResponse,
  parsePersona,
  safeParseJsonBody,
  type NetlifyEvent,
  type NetlifyResponse,
} from "./_shared.ts";

const ttsCache = new Map<string, { audioBase64: string; mimeType: string; voice: string }>();
const TTS_CACHE_MAX = 40;
let ttsCooldownUntil = 0;

export async function handler(event: NetlifyEvent): Promise<NetlifyResponse> {
  if (event.httpMethod === "OPTIONS") return optionsResponse();
  if (event.httpMethod !== "POST") {
    return jsonResponse(405, { error: "Método no permitido." });
  }

  const body = safeParseJsonBody(event.body);
  const rawText = typeof body.text === "string" ? body.text.trim() : "";
  const persona = parsePersona(body.persona);
  const profile = PERSONA_PROFILES[persona];

  const text = cleanTextForSpeech(rawText).slice(0, 900);
  if (!text) {
    return jsonResponse(400, { error: "No hay texto para convertir a voz." });
  }

  const cacheKey = `${persona}:${text}`;
  const cached = ttsCache.get(cacheKey);
  if (cached) {
    return jsonResponse(200, cached);
  }

  const audioAi = getAudioClient();
  if (!audioAi) {
    console.warn(`[tts] Falta GEMINI_API_KEY en Netlify (${persona}); usando voz del navegador.`);
    return jsonResponse(200, { fallback: "browser_tts", voice: profile.voiceName });
  }
  if (Date.now() < ttsCooldownUntil) {
    console.warn(`[tts] En pausa temporal por cuota (429) (${persona}); usando voz del navegador.`);
    return jsonResponse(200, { fallback: "browser_tts", voice: profile.voiceName });
  }

  try {
    const interaction = await audioAi.interactions.create({
      model: "gemini-3.8-flash-lite-tts",
      input: [
        {
          type: "text",
          text,
          annotations: [
            {
              type: "speech_metadata",
              style: profile.ttsStyle,
            },
          ],
        },
      ],
      response_format: { type: "audio" },
      generation_config: {
        speech_config: [
          {
            voice: profile.voiceName,
          },
        ],
      },
      store: false,
    });

    const audio = interaction.output_audio;
    if (!audio?.data) {
      console.warn(`[tts] Gemini no devolvió audio (${persona}); usando voz del navegador.`);
      return jsonResponse(200, { fallback: "browser_tts", voice: profile.voiceName });
    }

    const payload = {
      audioBase64: audio.data,
      mimeType: audio.mime_type || "audio/wav",
      voice: profile.voiceName,
    };

    if (ttsCache.size >= TTS_CACHE_MAX) {
      const oldestKey = ttsCache.keys().next().value;
      if (oldestKey) ttsCache.delete(oldestKey);
    }
    ttsCache.set(cacheKey, payload);

    return jsonResponse(200, payload);
  } catch (err) {
    if (isRateLimitError(err)) {
      ttsCooldownUntil = Date.now() + 30 * 60 * 1000;
    }
    console.warn(`[tts] ${describeApiError(err)} (${persona}) — usando voz del navegador.`);
    return jsonResponse(200, { fallback: "browser_tts", voice: profile.voiceName });
  }
}
