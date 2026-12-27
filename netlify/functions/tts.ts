import { PERSONA_PROFILES } from "../../server/knowledge.ts";
import {
  cleanTextForSpeech,
  describeApiError,
  getAudioClient,
  isDailyQuotaError,
  isRateLimitError,
  jsonResponse,
  optionsResponse,
  parsePersona,
  safeParseJsonBody,
  type NetlifyEvent,
  type NetlifyResponse,
} from "./_shared.ts";

const TTS_MODELS = ["gemini-3.8-flash-tts", "gemini-3.8-flash-lite-tts"] as const;
const TTS_ATTEMPT_TIMEOUT_MS = 9000;
const ttsCache = new Map<string, { audioBase64: string; mimeType: string; voice: string }>();
const TTS_CACHE_MAX = 48;
const modelCooldownUntil = new Map<string, number>();

function withTimeout<T>(promise: Promise<T>, ms: number, label: string): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`timeout:${label}`)), ms);
    promise.then(
      (val) => {
        clearTimeout(timer);
        resolve(val);
      },
      (err) => {
        clearTimeout(timer);
        reject(err);
      }
    );
  });
}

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

  const now = Date.now();
  const availableModels = TTS_MODELS.filter((m) => (modelCooldownUntil.get(m) ?? 0) <= now);
  if (availableModels.length === 0) {
    console.warn(`[tts] Modelos TTS en pausa temporal por cuota (${persona}); usando voz del navegador.`);
    return jsonResponse(200, { fallback: "browser_tts", voice: profile.voiceName });
  }

  let lastErr: unknown = null;

  for (const model of availableModels) {
    try {
      const interaction = await withTimeout(
        audioAi.interactions.create({
          model,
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
        }),
        TTS_ATTEMPT_TIMEOUT_MS,
        model
      );

      const audio = interaction.output_audio;
      if (!audio?.data) {
        console.warn(`[tts] ${model} no devolvió audio (${persona}); probando alternativa.`);
        continue;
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
      lastErr = err;
      if (isDailyQuotaError(err)) {
        // Daily Free Tier limit reached on this model; avoid hitting it again for 30 min
        modelCooldownUntil.set(model, Date.now() + 30 * 60 * 1000);
        console.warn(`[tts] ${model} agotó cuota diaria (${persona}); cambiando a modelo alternativo.`);
      } else if (isRateLimitError(err)) {
        modelCooldownUntil.set(model, Date.now() + 12 * 1000);
        console.warn(`[tts] ${model} límite por minuto (${persona}); cambiando a modelo alternativo.`);
      } else {
        console.warn(`[tts] ${model} falló: ${describeApiError(err)} (${persona}).`);
      }
    }
  }

  console.warn(
    `[tts] Sin modelos TTS disponibles (${describeApiError(lastErr)}) — usando voz del navegador.`
  );
  return jsonResponse(200, { fallback: "browser_tts", voice: profile.voiceName });
}
