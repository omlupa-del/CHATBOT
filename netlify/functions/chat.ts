import {
  buildLocalFactsReply,
  buildSystemInstruction,
} from "../../server/knowledge.ts";
import {
  cleanTextForSpeech,
  describeApiError,
  getChatClient,
  isRateLimitError,
  jsonResponse,
  optionsResponse,
  parsePersona,
  safeParseJsonBody,
  type NetlifyEvent,
  type NetlifyResponse,
} from "./_shared.ts";

interface ChatHistoryTurn {
  role: "user" | "assistant";
  text: string;
}

const chatCache = new Map<string, string>();
const CHAT_CACHE_MAX = 50;
let chatCooldownUntil = 0;

export async function handler(event: NetlifyEvent): Promise<NetlifyResponse> {
  if (event.httpMethod === "OPTIONS") return optionsResponse();
  if (event.httpMethod !== "POST") {
    return jsonResponse(405, { error: "Método no permitido." });
  }

  const body = safeParseJsonBody(event.body);
  const message = typeof body.message === "string" ? body.message.trim() : "";
  const persona = parsePersona(body.persona);
  const history: ChatHistoryTurn[] = Array.isArray(body.history)
    ? body.history
        .slice(-4)
        .filter(
          (t: unknown): t is ChatHistoryTurn =>
            typeof t === "object" &&
            t !== null &&
            ((t as ChatHistoryTurn).role === "user" ||
              (t as ChatHistoryTurn).role === "assistant") &&
            typeof (t as ChatHistoryTurn).text === "string"
        )
    : [];

  if (!message) {
    return jsonResponse(400, { error: "Escribe o dicta una pregunta para continuar." });
  }

  const timeGreeting =
    typeof body.timeGreeting === "string" ? body.timeGreeting.trim().slice(0, 40) : "";
  const occasionTitle =
    typeof body.occasionTitle === "string" ? body.occasionTitle.trim().slice(0, 80) : "";
  const occasionLine =
    typeof body.occasionLine === "string" ? body.occasionLine.trim().slice(0, 180) : "";
  const dateContext = timeGreeting ? { timeGreeting, occasionTitle, occasionLine } : undefined;

  const cacheKey = `${persona}:${message.toLowerCase()}`;
  if (history.length === 0) {
    const cachedReply = chatCache.get(cacheKey);
    if (cachedReply) {
      return jsonResponse(200, { reply: cachedReply, persona });
    }
  }

  const lastAssistantReply = [...history]
    .reverse()
    .find((t) => t.role === "assistant")?.text;

  const ai = getChatClient();
  if (!ai) {
    console.warn("[chat] Falta GEMINI_API_KEY en Netlify; usando respuesta local de respaldo.");
    const reply = cleanTextForSpeech(
      buildLocalFactsReply(message, persona, dateContext, lastAssistantReply)
    );
    return jsonResponse(200, { reply, persona, fallback: "local_facts" });
  }
  if (Date.now() < chatCooldownUntil) {
    console.warn("[chat] En pausa temporal por cuota (429); usando respuesta local de respaldo.");
    const reply = cleanTextForSpeech(
      buildLocalFactsReply(message, persona, dateContext, lastAssistantReply)
    );
    return jsonResponse(200, { reply, persona, fallback: "local_facts" });
  }

  try {
    const inputSteps = [
      ...history.map((turn) =>
        turn.role === "user"
          ? { type: "user_input" as const, content: [{ type: "text" as const, text: turn.text }] }
          : { type: "model_output" as const, content: [{ type: "text" as const, text: turn.text }] }
      ),
      { type: "user_input" as const, content: [{ type: "text" as const, text: message }] },
    ];

    const interaction = await (async () => {
      try {
        return await ai.interactions.create({
          model: "gemini-3.5-flash-lite",
          input: history.length > 0 ? inputSteps : message,
          system_instruction: buildSystemInstruction(persona, "chat", dateContext),
          generation_config: { thinking_level: "minimal" },
          store: false,
        });
      } catch (fastErr) {
        if (isRateLimitError(fastErr)) throw fastErr;
        return await ai.interactions.create({
          model: "gemini-helium",
          input: history.length > 0 ? inputSteps : message,
          system_instruction: buildSystemInstruction(persona, "chat", dateContext),
          generation_config: { thinking_level: "low" },
          store: false,
        });
      }
    })();

    const reply = cleanTextForSpeech(interaction.output_text ?? "");
    if (!reply) {
      console.warn("[chat] Gemini devolvió una respuesta vacía; usando respuesta local de respaldo.");
      const fallbackReply = cleanTextForSpeech(
        buildLocalFactsReply(message, persona, dateContext, lastAssistantReply)
      );
      return jsonResponse(200, { reply: fallbackReply, persona, fallback: "local_facts" });
    }

    if (history.length === 0) {
      if (chatCache.size >= CHAT_CACHE_MAX) {
        const oldest = chatCache.keys().next().value;
        if (oldest) chatCache.delete(oldest);
      }
      chatCache.set(cacheKey, reply);
    }

    return jsonResponse(200, { reply, persona });
  } catch (err) {
    if (isRateLimitError(err)) {
      chatCooldownUntil = Date.now() + 60 * 1000;
    }
    console.warn(`[chat] ${describeApiError(err)} — usando respuesta local de respaldo.`);
    const reply = cleanTextForSpeech(
      buildLocalFactsReply(message, persona, dateContext, lastAssistantReply)
    );
    return jsonResponse(200, { reply, persona, fallback: "local_facts" });
  }
}
