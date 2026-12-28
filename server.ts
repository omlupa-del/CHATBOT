import dotenv from "dotenv";
dotenv.config();

import http from "node:http";
import path from "node:path";
import fs from "node:fs";
import express from "express";
import { WebSocketServer, WebSocket } from "ws";
import { GoogleGenAI, LiveServerMessage, Modality } from "@google/genai";
import {
  buildLocalFactsReply,
  buildSystemInstruction,
  PERSONA_PROFILES,
  type PersonaId,
} from "./server/knowledge.js";

// Shared module-scope Gemini clients (per gemini-api skill guidelines)
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: { headers: { "User-Agent": "aistudio-build" } },
});

const audioAi = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  apiVersion: "v1beta",
  httpOptions: { headers: { "User-Agent": "aistudio-build" } },
});

const liveAi = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  apiVersion: "v1beta",
  httpOptions: { headers: { "User-Agent": "aistudio-build" } },
});

function parsePersona(raw: unknown): PersonaId {
  return raw === "atlas" ? "atlas" : "vega";
}

function isRateLimitError(err: unknown): boolean {
  const raw = (err instanceof Error ? err.message : String(err)).toLowerCase();
  return (
    raw.includes("429") ||
    raw.includes("rate limit") ||
    raw.includes("rate exceeded") ||
    raw.includes("resource_exhausted") ||
    raw.includes("quota")
  );
}

function isDailyQuotaError(err: unknown): boolean {
  const raw = (err instanceof Error ? err.message : String(err)).toLowerCase();
  return raw.includes("per day") || raw.includes("daily") || raw.includes("requests per day");
}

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

function extractErrorMessage(err: unknown): { status: number; message: string } {
  const raw = err instanceof Error ? err.message : String(err);
  if (raw.includes("API_KEY_INVALID") || raw.includes("PERMISSION_DENIED") || raw.includes("403")) {
    return {
      status: 403,
      message:
        "No se pudo conectar con el servicio de voz. Verifica la clave de API configurada en Settings > Secrets.",
    };
  }
  if (isRateLimitError(err)) {
    return {
      status: 429,
      message:
        "Se alcanzó el límite temporal de solicitudes. Intenta nuevamente en unos segundos.",
    };
  }
  return {
    status: 500,
    message: "No fue posible procesar la solicitud en este momento. Intenta nuevamente.",
  };
}

function cleanTextForSpeech(input: string): string {
  return input
    .replace(/\b(?:en|a|desde|ingresá a|ingresa a|entrá a|entra a|visitá|visita)\s+https?:\/\/\S+/gi, (match) => {
      const lower = match.toLowerCase();
      if (lower.startsWith("desde")) return "desde el botón Entrar a Vortex ID en pantalla";
      if (lower.startsWith("a ")) return "al botón Entrar a Vortex ID en pantalla";
      if (lower.startsWith("en ")) return "en el botón Entrar a Vortex ID en pantalla";
      if (lower.startsWith("ingresá")) return "tocá el botón Entrar a Vortex ID en pantalla";
      if (lower.startsWith("ingresa")) return "toca el botón Entrar a Vortex ID en pantalla";
      if (lower.startsWith("entrá")) return "tocá el botón Entrar a Vortex ID en pantalla";
      if (lower.startsWith("entra")) return "toca el botón Entrar a Vortex ID en pantalla";
      return "tocá el botón Entrar a Vortex ID en pantalla";
    })
    .replace(/https?:\/\/[^\s)]+/gi, "el botón Entrar a Vortex ID en pantalla")
    .replace(/\b(?:www\.)?proyectososvortexid\.netlify\.app\b/gi, "el botón Entrar a Vortex ID en pantalla")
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

const app = express();
const ALLOWED_ORIGINS = new Set([
  "https://proyectososvortexid.netlify.app",
  "http://localhost:3000",
  "http://localhost:5173",
]);

app.use("/api", (req, res, next) => {
  const origin = req.headers.origin;
  if (origin && ALLOWED_ORIGINS.has(origin)) {
    res.setHeader("Access-Control-Allow-Origin", origin);
    res.setHeader("Vary", "Origin");
    res.setHeader("Access-Control-Allow-Methods", "GET,POST,OPTIONS");
    res.setHeader("Access-Control-Allow-Headers", "Content-Type");
  }
  if (req.method === "OPTIONS") {
    res.sendStatus(204);
    return;
  }
  next();
});

app.use(express.json({ limit: "15mb" }));

interface ChatHistoryTurn {
  role: "user" | "assistant";
  text: string;
}

// In-memory store for optional demo reservation submissions during runtime
const demoRequests: Array<{
  name: string;
  email: string;
  mode: string;
  notes: string;
  createdAt: string;
}> = [];

// In-memory cache & rate-limit cooldown for /api/chat and /api/tts (preserves quota)
const chatCache = new Map<string, string>();
const CHAT_CACHE_MAX = 60;
let chatCooldownUntil = 0;

// 1. Conversational Q&A via Interactions API (gemini-helium)
app.post("/api/chat", async (req, res) => {
  const message = typeof req.body?.message === "string" ? req.body.message.trim() : "";
  const persona = parsePersona(req.body?.persona);
  const history: ChatHistoryTurn[] = Array.isArray(req.body?.history)
    ? req.body.history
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
    res.status(400).json({ error: "Escribe o dicta una pregunta para continuar." });
    return;
  }

  const timeGreeting =
    typeof req.body?.timeGreeting === "string" ? req.body.timeGreeting.trim().slice(0, 40) : "";
  const occasionTitle =
    typeof req.body?.occasionTitle === "string" ? req.body.occasionTitle.trim().slice(0, 80) : "";
  const occasionLine =
    typeof req.body?.occasionLine === "string" ? req.body.occasionLine.trim().slice(0, 180) : "";
  const dateContext = timeGreeting ? { timeGreeting, occasionTitle, occasionLine } : undefined;

  const cacheKey = `${persona}:${message.toLowerCase()}`;
  if (history.length === 0) {
    const cachedReply = chatCache.get(cacheKey);
    if (cachedReply) {
      res.json({ reply: cachedReply, persona });
      return;
    }
  }

  if (Date.now() < chatCooldownUntil) {
    const reply = cleanTextForSpeech(buildLocalFactsReply(message, persona, dateContext));
    res.json({ reply, persona, fallback: "local_facts" });
    return;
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
      res.status(502).json({
        error: "El presentador no generó una respuesta. Intenta formular la pregunta de nuevo.",
      });
      return;
    }

    if (history.length === 0) {
      if (chatCache.size >= CHAT_CACHE_MAX) {
        const oldest = chatCache.keys().next().value;
        if (oldest) chatCache.delete(oldest);
      }
      chatCache.set(cacheKey, reply);
    }

    res.json({ reply, persona });
  } catch (err) {
    if (isRateLimitError(err)) {
      chatCooldownUntil = Date.now() + 60 * 1000;
      console.warn("[/api/chat] Límite temporal alcanzado; respondiendo con datos oficiales locales.");
      const reply = cleanTextForSpeech(buildLocalFactsReply(message, persona, dateContext));
      res.json({ reply, persona, fallback: "local_facts" });
      return;
    }
    console.error("[/api/chat]", err);
    const mapped = extractErrorMessage(err);
    res.status(mapped.status).json({ error: mapped.message });
  }
});

// In-memory cache & per-model cooldowns for /api/tts
const TTS_MODELS = ["gemini-3.8-flash-tts", "gemini-3.8-flash-lite-tts"] as const;
const TTS_ATTEMPT_TIMEOUT_MS = 9000;
const ttsCache = new Map<string, { audioBase64: string; mimeType: string; voice: string }>();
const TTS_CACHE_MAX = 60;
const ttsModelCooldownUntil = new Map<string, number>();

// 2. Neural Spanish Speech Synthesis via Gemini TTS (dual-model with automatic failover)
app.post("/api/tts", async (req, res) => {
  const rawText = typeof req.body?.text === "string" ? req.body.text.trim() : "";
  const persona = parsePersona(req.body?.persona);
  const profile = PERSONA_PROFILES[persona];

  const text = cleanTextForSpeech(rawText).slice(0, 900);
  if (!text) {
    res.status(400).json({ error: "No hay texto para convertir a voz." });
    return;
  }

  const cacheKey = `${persona}:${text}`;
  const cached = ttsCache.get(cacheKey);
  if (cached) {
    res.json(cached);
    return;
  }

  const now = Date.now();
  const availableModels = TTS_MODELS.filter((m) => (ttsModelCooldownUntil.get(m) ?? 0) <= now);
  if (availableModels.length === 0) {
    res.json({ fallback: "browser_tts", voice: profile.voiceName });
    return;
  }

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
        console.warn(`[/api/tts] ${model} no devolvió audio; probando modelo alternativo.`);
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

      res.json(payload);
      return;
    } catch (err) {
      if (isDailyQuotaError(err)) {
        ttsModelCooldownUntil.set(model, Date.now() + 30 * 60 * 1000);
        console.warn(`[/api/tts] ${model} agotó cuota diaria; cambiando a modelo alternativo.`);
      } else if (isRateLimitError(err)) {
        ttsModelCooldownUntil.set(model, Date.now() + 12 * 1000);
        console.warn(`[/api/tts] ${model} límite temporal; cambiando a modelo alternativo.`);
      } else {
        console.warn(`[/api/tts] Error en ${model}; probando alternativa.`);
      }
    }
  }

  res.json({ fallback: "browser_tts", voice: profile.voiceName });
});

// 3. Push-to-Talk Audio Transcription (gemini-3.5-transcribe)
app.post("/api/transcribe", async (req, res) => {
  try {
    const audioBase64 =
      typeof req.body?.audioBase64 === "string" ? req.body.audioBase64.trim() : "";
    const mimeType =
      typeof req.body?.mimeType === "string" ? req.body.mimeType.trim() : "audio/webm";

    if (!audioBase64) {
      res.status(400).json({ error: "No se recibió audio para transcribir." });
      return;
    }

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
      res.status(422).json({
        error: "No se escuchó voz clara. Acércate al micrófono e intenta de nuevo.",
      });
      return;
    }

    res.json({ transcript });
  } catch (err) {
    console.error("[/api/transcribe]", err);
    const mapped = extractErrorMessage(err);
    res.status(mapped.status).json({ error: mapped.message });
  }
});

// 4. Demo / Order Inquiry Submission
app.post("/api/demo-request", (req, res) => {
  const name = typeof req.body?.name === "string" ? req.body.name.trim() : "";
  const email = typeof req.body?.email === "string" ? req.body.email.trim() : "";
  const mode = typeof req.body?.mode === "string" ? req.body.mode.trim() : "individual";
  const notes = typeof req.body?.notes === "string" ? req.body.notes.trim() : "";

  if (!name || name.length < 2) {
    res.status(400).json({ error: "Ingresa tu nombre completo." });
    return;
  }
  const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  if (!emailOk) {
    res.status(400).json({ error: "Ingresa un correo electrónico válido." });
    return;
  }

  demoRequests.push({
    name,
    email,
    mode,
    notes,
    createdAt: new Date().toISOString(),
  });

  res.status(201).json({
    ok: true,
    message: `Gracias, ${name}. Registramos tu solicitud para recibir información de Vortex ID en modalidad ${
      mode === "empresa"
        ? "empresarial"
        : mode === "distribuidor"
          ? "distribuidor"
          : "individual"
    }.`,
  });
});

// Setup HTTP server + WebSocket bridge for Gemini Live API
const server = http.createServer(app);
const wss = new WebSocketServer({ noServer: true });

server.on("upgrade", (req, socket, head) => {
  const pathname = (req.url || "").split("?")[0];
  if (pathname === "/api/live") {
    wss.handleUpgrade(req, socket, head, (ws) => {
      wss.emit("connection", ws, req);
    });
  }
});

wss.on("connection", (clientWs: WebSocket, req) => {
  const url = new URL(req.url || "/api/live", "http://localhost");
  const initialPersona = parsePersona(url.searchParams.get("persona"));
  const timeGreeting = (url.searchParams.get("timeGreeting") || "").trim().slice(0, 40);
  const occasionTitle = (url.searchParams.get("occasionTitle") || "").trim().slice(0, 80);
  const occasionLine = (url.searchParams.get("occasionLine") || "").trim().slice(0, 180);
  const dateContext = timeGreeting ? { timeGreeting, occasionTitle, occasionLine } : undefined;
  const sendSafe = (payload: Record<string, unknown>) => {
    if (clientWs.readyState === WebSocket.OPEN) {
      clientWs.send(JSON.stringify(payload));
    }
  };

  let closed = false;
  let activeSession: Awaited<ReturnType<typeof liveAi.live.connect>> | null = null;
  let sessionReady = false;
  const pendingAudioChunks: string[] = [];

  const profile = PERSONA_PROFILES[initialPersona];

  const connectPromise = liveAi.live
    .connect({
      model: "gemini-4-live",
      config: {
        responseModalities: [Modality.AUDIO],
        inputAudioTranscription: {},
        outputAudioTranscription: {},
        speechConfig: {
          voiceConfig: { prebuiltVoiceConfig: { voiceName: profile.voiceName } },
        },
        systemInstruction: buildSystemInstruction(initialPersona, "live", dateContext),
      },
      callbacks: {
        onopen: () => {
          sendSafe({ type: "ready", persona: initialPersona });
        },
        onmessage: (message: LiveServerMessage) => {
          const content = message.serverContent;
          if (content?.inputTranscription?.text) {
            sendSafe({
              type: "input_transcript",
              text: content.inputTranscription.text,
            });
          }
          if (content?.outputTranscription?.text) {
            sendSafe({
              type: "output_transcript",
              text: content.outputTranscription.text,
            });
          }
          for (const part of content?.modelTurn?.parts ?? []) {
            if (part.inlineData?.data) {
              sendSafe({
                type: "audio",
                data: part.inlineData.data,
              });
            }
          }
          if (content?.interrupted) {
            sendSafe({ type: "interrupted" });
          }
          if (content?.turnComplete) {
            sendSafe({ type: "turn_complete" });
          }
        },
        onerror: (err) => {
          console.error("[/api/live session error]", err);
          sendSafe({
            type: "error",
            message:
              "La sesión de voz en vivo encontró un error. Puedes continuar usando el micrófono por turno o escribir tu pregunta.",
          });
        },
        onclose: () => {
          if (!closed) {
            sendSafe({ type: "closed" });
          }
        },
      },
    })
    .then((session) => {
      if (closed) {
        session.close();
        return null;
      }
      activeSession = session;
      sessionReady = true;

      // Flush any early mic frames
      for (const chunk of pendingAudioChunks.splice(0, 12)) {
        session.sendRealtimeInput({
          audio: { data: chunk, mimeType: "audio/pcm;rate=16000" },
        });
      }
      const openingPrefix = timeGreeting
        ? `Comenzá exactamente diciendo "¡${timeGreeting}!"${occasionLine ? ` seguido de "${occasionLine}"` : ""}. `
        : "";
      // Greet the user naturally when live session opens, introducing name & role first
      session.sendRealtimeInput({
        text: `${openingPrefix}Luego presentate en español usando exactamente este mensaje natural de apertura: "${profile.greetingText}" No agregues otra despedida ni repitas tu nombre.`,
      });
      return session;
    })
    .catch((err) => {
      console.error("[/api/live connect failed]", err);
      const mapped = extractErrorMessage(err);
      sendSafe({ type: "error", message: mapped.message });
      return null;
    });

  clientWs.on("message", async (rawData) => {
    try {
      const msg = JSON.parse(rawData.toString()) as {
        type?: string;
        data?: string;
        text?: string;
        persona?: string;
      };

      if (msg.type === "audio" && typeof msg.data === "string" && msg.data.length > 0) {
        if (sessionReady && activeSession) {
          activeSession.sendRealtimeInput({
            audio: { data: msg.data, mimeType: "audio/pcm;rate=16000" },
          });
        } else if (pendingAudioChunks.length < 12) {
          pendingAudioChunks.push(msg.data);
        }
      } else if (msg.type === "text" && typeof msg.text === "string" && msg.text.trim()) {
        const session = await connectPromise;
        if (session && !closed) {
          session.sendRealtimeInput({ text: msg.text.trim() });
        }
      } else if (msg.type === "switch_persona" && (msg.persona === "vega" || msg.persona === "atlas")) {
        const session = await connectPromise;
        if (session && !closed) {
          session.sendContextUpdate({
            systemInstruction: buildSystemInstruction(msg.persona, "live"),
          });
        }
      } else if (msg.type === "close") {
        closed = true;
        if (activeSession) {
          activeSession.close();
          activeSession = null;
        }
        clientWs.close();
      }
    } catch (err) {
      console.error("[/api/live message error]", err);
    }
  });

  clientWs.on("close", () => {
    closed = true;
    if (activeSession) {
      try {
        activeSession.close();
      } catch {
        // Already closed
      }
      activeSession = null;
    }
  });
});

// Mount Vite in development or static dist in production
async function startServer() {
  const PORT = Number(process.env.PORT) || 3000;
  const distDir = path.resolve(process.cwd(), "dist");
  const isProd = process.env.NODE_ENV === "production" && fs.existsSync(distDir);

  if (isProd) {
    const indexHtmlPath = path.join(distDir, "index.html");
    const rawIndexHtml = fs.existsSync(indexHtmlPath)
      ? fs.readFileSync(indexHtmlPath, "utf8")
      : "";
    app.use(express.static(distDir, { index: false }));
    app.get("*", (req, res) => {
      if (!rawIndexHtml) {
        res.sendFile(indexHtmlPath);
        return;
      }
      const protoHeader = String(req.headers["x-forwarded-proto"] || req.protocol || "https")
        .split(",")[0]
        .trim()
        .toLowerCase();
      const proto = protoHeader === "http" ? "http" : "https";
      const rawHost = String(req.headers["x-forwarded-host"] || req.get("host") || "")
        .split(",")[0]
        .trim();
      const safeHost = /^[a-z0-9.:-]+$/i.test(rawHost) ? rawHost : "";
      if (!safeHost) {
        res.type("html").send(rawIndexHtml);
        return;
      }
      const origin = `${proto}://${safeHost}`;
      const absoluteLogoUrl = `${origin}/assets/aistudio/WhatsApp_Image_2026-11-19_at_18.31.07_7af786a3.jpeg`;
      const html = rawIndexHtml
        .replace(
          /content="\/assets\/aistudio\/WhatsApp_Image_2026-11-19_at_18\.31\.07_7af786a3\.jpeg"/g,
          `content="${absoluteLogoUrl}"`
        )
        .replace(
          `<meta property="og:type" content="website" />`,
          `<meta property="og:type" content="website" />\n    <meta property="og:url" content="${origin}/" />`
        );
      res.type("html").send(html);
    });
  } else {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false, ws: false },
      plugins: [
        {
          name: "disable-hmr-ws-client",
          enforce: "post",
          transform(code, id) {
            if (id.includes("vite/dist/client/client.mjs") || id.endsWith("/@vite/client")) {
              return {
                code: code
                  .replace(
                    "transport.connect(createHMRHandler(handleMessage));",
                    "/* HMR WebSocket disabled in preview */"
                  )
                  .replace(
                    'else throw new SendBeforeConnectError("send was called before connect");',
                    "else return;"
                  ),
                map: null,
              };
            }
            return null;
          },
        },
      ],
      appType: "spa",
    });
    app.use(vite.middlewares);
  }

  server.listen(PORT, "0.0.0.0", () => {
    console.log(`Vortex ID server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});
