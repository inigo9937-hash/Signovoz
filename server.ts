import "dotenv/config";
import http from "http";
import path from "path";
import { fileURLToPath } from "url";
import express from "express";
import { WebSocketServer, WebSocket } from "ws";
import {
  GoogleGenAI,
  Modality,
  ThinkingLevel,
  Type,
  type LiveServerMessage,
} from "@google/genai";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      "User-Agent": "aistudio-build",
    },
  },
});

// Dedicated v1beta client for Gemini Live API (BidiGenerateContent) and TTS
const liveAi = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  apiVersion: "v1beta",
  httpOptions: {
    headers: {
      "User-Agent": "aistudio-build",
    },
  },
});

const ttsAi = liveAi;

const ALLOWED_PRESET_VOICES = new Set([
  "Kore",
  "Zephyr",
  "Puck",
  "Charon",
  "Fenrir",
  "Aoede",
]);

const KNOWN_SIGN_GLOSSES = [
  "HOLA",
  "ADIOS",
  "BIENVENIDO",
  "GRACIAS",
  "POR_FAVOR",
  "PERDON",
  "SI",
  "NO",
  "AYUDA",
  "ESPERA",
  "BIEN",
  "MAL",
  "ENTIENDO",
  "NO_ENTIENDO",
  "REPETIR",
  "DESPACIO",
  "YO",
  "TU",
  "DONDE",
  "CUANDO",
  "QUE",
  "NOMBRE",
  "AGUA",
  "MEDICO",
  "HOSPITAL",
  "NECESITO",
  "HABLAR",
  "SIGNAR",
  "CASA",
  "TRABAJO",
];

function safeSend(ws: WebSocket, payload: Record<string, unknown>) {
  if (ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(payload));
  }
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: "6mb" }));

  app.get("/api/health", (_req, res) => {
    res.json({
      ok: true,
      hasApiKey: Boolean(process.env.GEMINI_API_KEY),
    });
  });

  app.get("/api/voices", async (_req, res) => {
    if (!process.env.GEMINI_API_KEY) {
      res.status(500).json({
        error: "La clave de API de Gemini no está configurada en el servidor.",
      });
      return;
    }

    try {
      const { voices = [] } = await liveAi.voices.list({
        type: ["prebuilt"],
        page_size: 40,
      });
      res.json({
        voices: voices.map((v) => ({
          id: v.id,
          displayName: v.display_name || v.id,
          gender: v.gender || null,
          languageCode: v.language_code || null,
        })),
      });
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Error al consultar las voces disponibles.";
      res.status(502).json({ error: message });
    }
  });

  app.post("/api/mediator/to-signs", async (req, res) => {
    if (!process.env.GEMINI_API_KEY) {
      res.status(500).json({
        error: "GEMINI_API_KEY no está configurada en el servidor.",
      });
      return;
    }

    const { text, sourceLang = "es", signSystem = "LSE" } = req.body as {
      text?: string;
      sourceLang?: "es" | "en";
      signSystem?: "LSE" | "BSL" | "ASL";
    };

    const trimmed = (text || "").trim();
    if (!trimmed) {
      res.status(400).json({ error: "Escribe o dicta un mensaje para traducir a signos." });
      return;
    }

    const systemDesc =
      signSystem === "LSE"
        ? "Lengua de Signos Española (LSE, España)"
        : signSystem === "BSL"
          ? "British Sign Language (BSL, UK)"
          : "American Sign Language (ASL, English)";

    try {
      const response = await ai.models.generateContent({
        model: "gemini-4-hydrogen",
        contents: `Convierte el siguiente mensaje del emisor (${sourceLang === "es" ? "Español" : "Inglés"}) a una secuencia de glosas y expresión facial para un avatar mediador en ${systemDesc}.

Mensaje: "${trimmed}"

Reglas estrictas:
1. Usa preferentemente estas claves de glosa conocidas cuando correspondan al significado: ${KNOWN_SIGN_GLOSSES.join(", ")}.
2. Sigue el orden sintáctico natural de la lengua de signos elegida (por ejemplo, en LSE y BSL/ASL las partículas interrogativas como DONDE, CUANDO o QUE suelen ir al final; omite artículos y preposiciones innecesarias).
3. Si una palabra esencial (como un nombre propio o sustantivo fuera de la lista) requiere deletreo manual, usa "FINGERSPELL:PALABRA" (máximo 10 letras, sin tildes salvo Ñ en LSE) con isFingerspelled: true.
4. Indica la expresión facial no manual adecuada en "expression": "neutral", "question" (cejas arriba/fruncidas en pregunta), "emphasis" (énfasis o negación) o "warm" (saludo/cortesía).
5. Devuelve "targetText" en el idioma oral asociado (${signSystem === "LSE" ? "Español" : "Inglés"}) y "grammarNote" explicando brevemente por qué se ordenaron así las glosas.`,
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              targetText: { type: Type.STRING },
              grammarNote: { type: Type.STRING },
              glossSequence: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    gloss: { type: Type.STRING },
                    displayLabel: { type: Type.STRING },
                    meaning: { type: Type.STRING },
                    expression: { type: Type.STRING },
                    isFingerspelled: { type: Type.BOOLEAN },
                  },
                  required: [
                    "gloss",
                    "displayLabel",
                    "meaning",
                    "expression",
                    "isFingerspelled",
                  ],
                },
              },
            },
            required: ["targetText", "grammarNote", "glossSequence"],
          },
        },
      });

      const parsed = JSON.parse((response.text ?? "{}").trim());
      res.json(parsed);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Error al generar la secuencia de signos.";
      res.status(502).json({ error: message });
    }
  });

  app.post("/api/mediator/recognize-sign", async (req, res) => {
    if (!process.env.GEMINI_API_KEY) {
      res.status(500).json({
        error: "GEMINI_API_KEY no está configurada en el servidor.",
      });
      return;
    }

    const {
      imageBase64,
      mimeType = "image/jpeg",
      signSystem = "LSE",
      targetSpokenLang = "es",
    } = req.body as {
      imageBase64?: string;
      mimeType?: string;
      signSystem?: "LSE" | "BSL" | "ASL";
      targetSpokenLang?: "es" | "en";
    };

    if (!imageBase64) {
      res.status(400).json({ error: "No se recibió imagen de la cámara." });
      return;
    }

    const cleanBase64 = imageBase64.replace(/^data:image\/\w+;base64,/, "");
    const systemDesc =
      signSystem === "LSE"
        ? "Lengua de Signos Española (LSE)"
        : signSystem === "BSL"
          ? "British Sign Language (BSL)"
          : "American Sign Language (ASL)";

    try {
      const response = await ai.models.generateContent({
        model: "gemini-4-hydrogen",
        contents: {
          parts: [
            {
              inlineData: {
                mimeType,
                data: cleanBase64,
              },
            },
            {
              text: `Analiza esta captura de cámara de una persona realizando un signo o letra dactilológica en ${systemDesc}.
1. Describe objetivamente la postura de las manos, dedos visibles y expresión facial en "visualObservation" (en español).
2. Si se identifica un signo claro o letra dactilológica reconocible en ${systemDesc} (como Hola, Gracias, Sí, No, Ayuda, Bien, Mal, Por favor, Perdón, Agua, Médico, o una letra del alfabeto), indícalo en "detectedSign" y escribe una frase natural breve en ${targetSpokenLang === "es" ? "español" : "inglés"} en "spokenText".
3. Si no hay manos visibles, la imagen es borrosa o el signo estático es ambiguo sin movimiento, sé completamente honesto: pon confidence "baja" y explícalo sin inventar un mensaje que el usuario no haya signado.`,
            },
          ],
        },
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              detectedSign: { type: Type.STRING },
              spokenText: { type: Type.STRING },
              confidence: { type: Type.STRING },
              visualObservation: { type: Type.STRING },
            },
            required: [
              "detectedSign",
              "spokenText",
              "confidence",
              "visualObservation",
            ],
          },
        },
      });

      const parsed = JSON.parse((response.text ?? "{}").trim());
      res.json(parsed);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Error al analizar la captura de cámara.";
      res.status(502).json({ error: message });
    }
  });

  app.post("/api/mediator/tts", async (req, res) => {
    if (!process.env.GEMINI_API_KEY) {
      res.status(500).json({
        error: "GEMINI_API_KEY no está configurada en el servidor.",
      });
      return;
    }

    const { text, lang = "es", voiceName = "Kore" } = req.body as {
      text?: string;
      lang?: "es" | "en";
      voiceName?: string;
    };

    const trimmed = (text || "").trim();
    if (!trimmed) {
      res.status(400).json({ error: "Texto vacío para sintetizar voz." });
      return;
    }

    const safeVoice = ALLOWED_PRESET_VOICES.has(voiceName) ? voiceName : "Kore";

    try {
      const response = await ttsAi.models.generateContent({
        model: "gemini-3.8-flash-lite-tts",
        contents: [
          {
            role: "user",
            parts: [
              {
                text: trimmed,
                speechMetadata: {
                  style:
                    lang === "es"
                      ? "Voz clara, natural y cercana de mediador en español"
                      : "Clear, warm, natural interpreter voice in English",
                },
              },
            ],
          },
        ],
        config: {
          responseModalities: ["AUDIO"],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName: safeVoice },
            },
          },
        },
      });

      const audioBase64 =
        response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;

      if (!audioBase64) {
        res.status(502).json({ error: "El servicio de voz no devolvió audio." });
        return;
      }

      res.json({ audioBase64, mimeType: "audio/wav" });
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Error al sintetizar la voz del mediador.";
      res.status(502).json({ error: message });
    }
  });

  const server = http.createServer(app);

  const wss = new WebSocketServer({
    server,
    path: "/api/live-translate",
  });

  wss.on("connection", (clientWs, req) => {
    if (!process.env.GEMINI_API_KEY) {
      safeSend(clientWs, {
        type: "error",
        message:
          "No se encontró GEMINI_API_KEY en el servidor. Configúrala en el panel de secretos para usar la traducción en vivo.",
      });
      clientWs.close(1011, "Missing API key");
      return;
    }

    const requestUrl = new URL(req.url || "/api/live-translate", `http://${req.headers.host || "localhost"}`);
    const targetLanguageCode = (requestUrl.searchParams.get("targetLanguageCode") || "en").slice(0, 16);
    const voiceNameParam = requestUrl.searchParams.get("voiceName") || "";
    const echoTargetLanguage = requestUrl.searchParams.get("echoTargetLanguage") === "true";

    const usePresetVoice = voiceNameParam && voiceNameParam !== "mirror" && ALLOWED_PRESET_VOICES.has(voiceNameParam);

    let isClosing = false;
    let activeSession: Awaited<ReturnType<typeof liveAi.live.connect>> | null = null;

    const sessionPromise = liveAi.live
      .connect({
        model: "gemini-4-live-translate",
        config: {
          responseModalities: [Modality.AUDIO],
          inputAudioTranscription: {},
          outputAudioTranscription: {},
          translationConfig: {
            targetLanguageCode,
            echoTargetLanguage,
          },
          ...(usePresetVoice
            ? {
                speechConfig: {
                  voiceConfig: {
                    prebuiltVoiceConfig: { voiceName: voiceNameParam },
                  },
                },
              }
            : {}),
        },
        callbacks: {
          onopen: () => {
            safeSend(clientWs, {
              type: "ready",
              targetLanguageCode,
              voiceMode: usePresetVoice ? voiceNameParam : "mirror",
            });
          },
          onmessage: (message: LiveServerMessage) => {
            const content = message.serverContent;
            if (!content) return;

            if (content.inputTranscription?.text) {
              safeSend(clientWs, {
                type: "inputTranscript",
                text: content.inputTranscription.text,
              });
            }

            if (content.outputTranscription?.text) {
              safeSend(clientWs, {
                type: "outputTranscript",
                text: content.outputTranscription.text,
              });
            }

            for (const part of content.modelTurn?.parts ?? []) {
              if (part.inlineData?.data) {
                safeSend(clientWs, {
                  type: "audio",
                  data: part.inlineData.data,
                });
              }
            }

            if (content.interrupted) {
              safeSend(clientWs, { type: "interrupted" });
            }

            if (content.turnComplete) {
              safeSend(clientWs, { type: "turnComplete" });
            }
          },
          onerror: (event) => {
            const errMessage =
              event instanceof Error
                ? event.message
                : typeof event === "object" && event !== null && "message" in event
                  ? String((event as { message: unknown }).message)
                  : "Error en la conexión en vivo con el servicio de traducción.";
            safeSend(clientWs, { type: "error", message: errMessage });
          },
          onclose: (event) => {
            if (!isClosing && clientWs.readyState === WebSocket.OPEN) {
              safeSend(clientWs, {
                type: "closed",
                reason: event?.reason || "Sesión finalizada.",
              });
              clientWs.close();
            }
          },
        },
      })
      .then((session) => {
        activeSession = session;
        if (isClosing) {
          try {
            session.close();
          } catch {
            // Ignore close errors during teardown
          }
        }
        return session;
      })
      .catch((err) => {
        const message =
          err instanceof Error
            ? err.message
            : "No se pudo establecer la sesión de traducción en tiempo real.";
        safeSend(clientWs, { type: "error", message });
        if (clientWs.readyState === WebSocket.OPEN) {
          clientWs.close(1011, "Live connect failed");
        }
        return null;
      });

    clientWs.on("message", (raw) => {
      if (isClosing) return;
      try {
        const parsed = JSON.parse(raw.toString()) as { audio?: string };
        if (!parsed.audio) return;

        sessionPromise.then((session) => {
          if (!session || isClosing) return;
          try {
            session.sendRealtimeInput({
              audio: {
                data: parsed.audio!,
                mimeType: "audio/pcm;rate=16000",
              },
            });
          } catch (sendErr) {
            const msg =
              sendErr instanceof Error ? sendErr.message : "Error enviando audio al intérprete.";
            safeSend(clientWs, { type: "error", message: msg });
          }
        });
      } catch {
        // Ignore malformed client frames
      }
    });

    const cleanup = () => {
      if (isClosing) return;
      isClosing = true;
      if (activeSession) {
        try {
          activeSession.close();
        } catch {
          // Ignore teardown error
        }
      }
    };

    clientWs.on("close", cleanup);
    clientWs.on("error", cleanup);
  });

  if (process.env.NODE_ENV !== "production") {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, "dist");
    app.use(express.static(distPath));
    app.get("/{*path}", (_req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  server.listen(PORT, "0.0.0.0", () => {
    console.log(`SignoVoz server running at http://localhost:${PORT}`);
  });
}

startServer();
