import { GoogleGenAI } from "@google/genai";
import type { PersonaId } from "../../server/knowledge.ts";

export interface NetlifyEvent {
  httpMethod: string;
  body: string | null;
  headers?: Record<string, string | undefined>;
}

export interface NetlifyResponse {
  statusCode: number;
  headers: Record<string, string>;
  body: string;
}

const BASE_HEADERS: Record<string, string> = {
  "Content-Type": "application/json; charset=utf-8",
  "Cache-Control": "no-store",
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST,OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
};

export function jsonResponse(
  statusCode: number,
  payload: Record<string, unknown>
): NetlifyResponse {
  return {
    statusCode,
    headers: BASE_HEADERS,
    body: JSON.stringify(payload),
  };
}

export function optionsResponse(): NetlifyResponse {
  return {
    statusCode: 204,
    headers: BASE_HEADERS,
    body: "",
  };
}

export function parsePersona(raw: unknown): PersonaId {
  return raw === "atlas" ? "atlas" : "vega";
}

export function isRateLimitError(err: unknown): boolean {
  const raw = (err instanceof Error ? err.message : String(err)).toLowerCase();
  return (
    raw.includes("429") ||
    raw.includes("too_many_requests") ||
    raw.includes("rate limit") ||
    raw.includes("rate exceeded") ||
    raw.includes("resource_exhausted") ||
    raw.includes("quota")
  );
}

export function isDailyQuotaError(err: unknown): boolean {
  const raw = (err instanceof Error ? err.message : String(err)).toLowerCase();
  return raw.includes("per day") || raw.includes("daily") || raw.includes("requests per day");
}

export function describeApiError(err: unknown): string {
  const raw = (err instanceof Error ? err.message : String(err)).toLowerCase();
  if (isRateLimitError(err)) {
    return "Límite de cuota temporal (429 / RESOURCE_EXHAUSTED)";
  }
  if (
    raw.includes("api_key_invalid") ||
    raw.includes("permission_denied") ||
    raw.includes("unauthorized") ||
    raw.includes("401") ||
    raw.includes("403")
  ) {
    return "Clave GEMINI_API_KEY inválida o sin permiso (401/403)";
  }
  if (raw.includes("timeout") || raw.includes("aborted") || raw.includes("etimedout")) {
    return "Tiempo de espera agotado al contactar Gemini";
  }
  const safeMsg = (err instanceof Error ? err.message : String(err))
    .replace(/AIza[0-9A-Za-z_-]+/g, "[CLAVE_OCULTA]")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 140);
  return `Error de API: ${safeMsg || "desconocido"}`;
}

export function cleanTextForSpeech(input: string): string {
  return input
    .replace(
      /\b(?:en|a|desde|ingresá a|ingresa a|entrá a|entra a|visitá|visita)\s+https?:\/\/\S+/gi,
      (match) => {
        const lower = match.toLowerCase();
        if (lower.startsWith("desde")) return "desde el botón Entrar a Vortex ID en pantalla";
        if (lower.startsWith("a ")) return "al botón Entrar a Vortex ID en pantalla";
        if (lower.startsWith("en ")) return "en el botón Entrar a Vortex ID en pantalla";
        if (lower.startsWith("ingresá")) return "tocá el botón Entrar a Vortex ID en pantalla";
        if (lower.startsWith("ingresa")) return "toca el botón Entrar a Vortex ID en pantalla";
        if (lower.startsWith("entrá")) return "tocá el botón Entrar a Vortex ID en pantalla";
        if (lower.startsWith("entra")) return "toca el botón Entrar a Vortex ID en pantalla";
        return "tocá el botón Entrar a Vortex ID en pantalla";
      }
    )
    .replace(/https?:\/\/[^\s)]+/gi, "el botón Entrar a Vortex ID en pantalla")
    .replace(
      /\b(?:www\.)?proyectososvortexid\.netlify\.app\b/gi,
      "el botón Entrar a Vortex ID en pantalla"
    )
    .replace(/\b\S*netlify\.app\b/gi, "el botón Entrar a Vortex ID en pantalla")
    .replace(/\ba\s+el\s+botón\b/gi, "al botón")
    .replace(/\*\*(.*?)\*\*/g, "$1")
    .replace(/\*(.*?)\*/g, "$1")
    .replace(/`(.*?)`/g, "$1")
    .replace(/#+\s?/g, "")
    .replace(/^\s*[-•]\s*/gm, "")
    .replace(/\s+/g, " ")
    .replace(/\s+([.,;:!?])/g, "$1")
    .trim();
}

export function getApiKey(): string {
  return (process.env.GEMINI_API_KEY || "").trim();
}

let cachedChatClient: GoogleGenAI | null = null;
let cachedAudioClient: GoogleGenAI | null = null;

export function getChatClient(): GoogleGenAI | null {
  const apiKey = getApiKey();
  if (!apiKey) return null;
  if (!cachedChatClient) {
    cachedChatClient = new GoogleGenAI({
      apiKey,
      httpOptions: { headers: { "User-Agent": "vortex-id-netlify" } },
    });
  }
  return cachedChatClient;
}

export function getAudioClient(): GoogleGenAI | null {
  const apiKey = getApiKey();
  if (!apiKey) return null;
  if (!cachedAudioClient) {
    cachedAudioClient = new GoogleGenAI({
      apiKey,
      apiVersion: "v1beta",
      httpOptions: { headers: { "User-Agent": "vortex-id-netlify" } },
    });
  }
  return cachedAudioClient;
}

export function safeParseJsonBody(body: string | null): Record<string, unknown> {
  if (!body) return {};
  try {
    const parsed: unknown = JSON.parse(body);
    return parsed && typeof parsed === "object" ? (parsed as Record<string, unknown>) : {};
  } catch {
    return {};
  }
}
