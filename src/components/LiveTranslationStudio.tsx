import { useCallback, useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  Check,
  Copy,
  Mic,
  MicOff,
  RotateCcw,
  Square,
  Volume2,
  VolumeX,
} from "lucide-react";
import { TARGET_LANGUAGES, VOICE_PRESETS } from "../data/signLanguageData";
import {
  calculateRmsLevel,
  float32ToInt16Base64,
  pcm24kToAudioBuffer,
} from "../utils/pcmAudio";

type ConnectionState = "idle" | "connecting" | "live" | "error";

function downsampleTo16k(
  buffer: Float32Array,
  sourceSampleRate: number
): Float32Array {
  if (sourceSampleRate === 16000) return buffer;
  const ratio = sourceSampleRate / 16000;
  const targetLength = Math.round(buffer.length / ratio);
  const result = new Float32Array(targetLength);
  for (let i = 0; i < targetLength; i++) {
    const start = Math.floor(i * ratio);
    const end = Math.min(buffer.length, Math.floor((i + 1) * ratio));
    let sum = 0;
    let count = 0;
    for (let j = start; j < end; j++) {
      sum += buffer[j];
      count++;
    }
    result[i] = count > 0 ? sum / count : buffer[Math.min(start, buffer.length - 1)];
  }
  return result;
}

export default function LiveTranslationStudio() {
  const [targetLanguage, setTargetLanguage] = useState<string>("en");
  const [voiceName, setVoiceName] = useState<string>("mirror");
  const [echoTargetLanguage, setEchoTargetLanguage] = useState<boolean>(false);

  const [connectionState, setConnectionState] = useState<ConnectionState>("idle");
  const [statusMessage, setStatusMessage] = useState<string>(
    "Listo para traducir voz y generar subtítulos simultáneos."
  );
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [inputTranscript, setInputTranscript] = useState<string>("");
  const [outputTranscript, setOutputTranscript] = useState<string>("");
  const [micLevel, setMicLevel] = useState<number>(0);
  const [isMicMuted, setIsMicMuted] = useState<boolean>(false);
  const [isSpeakerMuted, setIsSpeakerMuted] = useState<boolean>(false);
  const [copied, setCopied] = useState<boolean>(false);

  const wsRef = useRef<WebSocket | null>(null);
  const inputCtxRef = useRef<AudioContext | null>(null);
  const outputCtxRef = useRef<AudioContext | null>(null);
  const processorRef = useRef<ScriptProcessorNode | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const nextStartTimeRef = useRef<number>(0);
  const activeSourcesRef = useRef<Set<AudioBufferSourceNode>>(new Set());

  const isMicMutedRef = useRef<boolean>(false);
  const isSpeakerMutedRef = useRef<boolean>(false);

  useEffect(() => {
    isMicMutedRef.current = isMicMuted;
  }, [isMicMuted]);

  useEffect(() => {
    isSpeakerMutedRef.current = isSpeakerMuted;
  }, [isSpeakerMuted]);

  const stopQueuedAudio = useCallback(() => {
    for (const src of activeSourcesRef.current) {
      try {
        src.stop();
      } catch {
        // Ignore already stopped buffer source
      }
    }
    activeSourcesRef.current.clear();
    nextStartTimeRef.current = 0;
  }, []);

  const cleanupSession = useCallback(
    (preserveError = false) => {
      stopQueuedAudio();

      if (processorRef.current) {
        processorRef.current.onaudioprocess = null;
        try {
          processorRef.current.disconnect();
        } catch {
          // Ignore disconnect errors
        }
        processorRef.current = null;
      }

      if (streamRef.current) {
        for (const track of streamRef.current.getTracks()) {
          track.stop();
        }
        streamRef.current = null;
      }

      if (inputCtxRef.current) {
        inputCtxRef.current.close().catch(() => {});
        inputCtxRef.current = null;
      }

      if (outputCtxRef.current) {
        outputCtxRef.current.close().catch(() => {});
        outputCtxRef.current = null;
      }

      if (wsRef.current) {
        const ws = wsRef.current;
        wsRef.current = null;
        if (
          ws.readyState === WebSocket.OPEN ||
          ws.readyState === WebSocket.CONNECTING
        ) {
          ws.close();
        }
      }

      setMicLevel(0);
      setIsMicMuted(false);
      if (!preserveError) {
        setConnectionState("idle");
        setStatusMessage("Sesión detenida. Puedes iniciar una nueva traducción cuando quieras.");
      }
    },
    [stopQueuedAudio]
  );

  useEffect(() => {
    return () => {
      cleanupSession(true);
    };
  }, [cleanupSession]);

  const playPcmChunk = useCallback((base64Data: string) => {
    if (isSpeakerMutedRef.current) return;
    const ctx = outputCtxRef.current;
    if (!ctx) return;

    if (ctx.state === "suspended") {
      ctx.resume().catch(() => {});
    }

    try {
      const audioBuffer = pcm24kToAudioBuffer(ctx, base64Data);
      const source = ctx.createBufferSource();
      source.buffer = audioBuffer;
      source.connect(ctx.destination);

      const startAt = Math.max(ctx.currentTime, nextStartTimeRef.current);
      source.start(startAt);
      nextStartTimeRef.current = startAt + audioBuffer.duration;

      activeSourcesRef.current.add(source);
      source.onended = () => {
        activeSourcesRef.current.delete(source);
      };
    } catch {
      // Skip malformed audio frames gracefully
    }
  }, []);

  const startLiveTranslation = async () => {
    if (connectionState === "connecting" || connectionState === "live") return;

    setErrorMessage(null);
    setConnectionState("connecting");
    setStatusMessage("Solicitando permiso de micrófono y conectando traducción en vivo...");

    let mediaStream: MediaStream;
    try {
      mediaStream = await navigator.mediaDevices.getUserMedia({
        audio: {
          channelCount: 1,
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });
    } catch {
      setConnectionState("error");
      setErrorMessage(
        "No se pudo acceder al micrófono. Comprueba los permisos del navegador para usar la traducción en vivo."
      );
      setStatusMessage("Permiso de micrófono denegado.");
      return;
    }

    streamRef.current = mediaStream;

    try {
      const inputCtx = new AudioContext({ sampleRate: 16000 });
      const outputCtx = new AudioContext({ sampleRate: 24000 });
      inputCtxRef.current = inputCtx;
      outputCtxRef.current = outputCtx;

      if (inputCtx.state === "suspended") await inputCtx.resume();
      if (outputCtx.state === "suspended") await outputCtx.resume();

      const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
      const params = new URLSearchParams({
        targetLanguageCode: targetLanguage,
        voiceName,
        echoTargetLanguage: String(echoTargetLanguage),
      });
      const ws = new WebSocket(
        `${protocol}//${window.location.host}/api/live-translate?${params.toString()}`
      );
      wsRef.current = ws;

      const source = inputCtx.createMediaStreamSource(mediaStream);
      const processor = inputCtx.createScriptProcessor(4096, 1, 1);
      const silentGain = inputCtx.createGain();
      silentGain.gain.value = 0;

      source.connect(processor);
      processor.connect(silentGain);
      silentGain.connect(inputCtx.destination);
      processorRef.current = processor;

      processor.onaudioprocess = (event) => {
        const rawSamples = event.inputBuffer.getChannelData(0);
        if (isMicMutedRef.current) {
          setMicLevel(0);
          return;
        }
        setMicLevel(calculateRmsLevel(rawSamples));

        if (ws.readyState === WebSocket.OPEN) {
          const pcm16k = downsampleTo16k(rawSamples, inputCtx.sampleRate);
          const base64Audio = float32ToInt16Base64(pcm16k);
          ws.send(JSON.stringify({ audio: base64Audio }));
        }
      };

      ws.onmessage = (event) => {
        try {
          const msg = JSON.parse(event.data) as {
            type?: string;
            text?: string;
            data?: string;
            message?: string;
            reason?: string;
          };

          switch (msg.type) {
            case "ready":
              setConnectionState("live");
              setStatusMessage(
                "Traducción activa. Habla con claridad hacia el micrófono."
              );
              break;
            case "inputTranscript":
              if (msg.text) {
                setInputTranscript((prev) =>
                  prev ? `${prev}${msg.text}` : msg.text!
                );
              }
              break;
            case "outputTranscript":
              if (msg.text) {
                setOutputTranscript((prev) =>
                  prev ? `${prev}${msg.text}` : msg.text!
                );
              }
              break;
            case "audio":
              if (msg.data) {
                playPcmChunk(msg.data);
              }
              break;
            case "interrupted":
              stopQueuedAudio();
              break;
            case "error":
              setErrorMessage(
                msg.message || "Error durante la traducción de voz en vivo."
              );
              setConnectionState("error");
              setStatusMessage("Sesión interrumpida por un error.");
              cleanupSession(true);
              break;
            case "closed":
              cleanupSession(false);
              break;
          }
        } catch {
          // Ignore invalid JSON message
        }
      };

      ws.onerror = () => {
        setErrorMessage(
          "No se pudo mantener la conexión WebSocket con el servidor de traducción."
        );
        setConnectionState("error");
        setStatusMessage("Error de conexión.");
        cleanupSession(true);
      };

      ws.onclose = () => {
        if (wsRef.current === ws) {
          cleanupSession(connectionState === "error");
        }
      };
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : "No se pudo inicializar el sistema de audio del navegador.";
      setErrorMessage(msg);
      setConnectionState("error");
      cleanupSession(true);
    }
  };

  const handleStop = () => {
    cleanupSession(false);
  };

  const handleClearTranscripts = () => {
    setInputTranscript("");
    setOutputTranscript("");
  };

  const handleCopyTranscripts = async () => {
    const combined = [
      inputTranscript ? `Entrada:\n${inputTranscript.trim()}` : "",
      outputTranscript ? `Traducción:\n${outputTranscript.trim()}` : "",
    ]
      .filter(Boolean)
      .join("\n\n");

    if (!combined) return;
    try {
      await navigator.clipboard.writeText(combined);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard unavailable
    }
  };

  const isActive = connectionState === "live" || connectionState === "connecting";
  const selectedLangLabel =
    TARGET_LANGUAGES.find((l) => l.code === targetLanguage)?.label ?? targetLanguage;

  return (
    <section
      id="traductor-en-vivo"
      aria-labelledby="titulo-traductor-vivo"
      className="py-16 md:py-20 border-t border-slate-200"
    >
      <div className="max-w-7xl mx-auto px-6">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 mb-8">
          <div className="max-w-2xl">
            <p className="text-sm font-medium text-blue-700 mb-1">
              03. Traductor de voz y subtítulos en vivo
            </p>
            <h2
              id="titulo-traductor-vivo"
              className="text-2xl md:text-3xl font-semibold tracking-tight text-slate-900"
            >
              Voz a voz en más de 70 idiomas con subtítulos simultáneos
            </h2>
          </div>

          <div className="flex items-center gap-3 text-sm text-slate-600 shrink-0">
            {connectionState === "live" && (
              <span
                className="inline-block w-2.5 h-2.5 rounded-full bg-emerald-600 animate-pulse"
                aria-hidden="true"
              />
            )}
            {connectionState === "connecting" && (
              <span
                className="inline-block w-2.5 h-2.5 rounded-full bg-amber-500 animate-pulse"
                aria-hidden="true"
              />
            )}
            <span className="font-medium text-slate-800">{statusMessage}</span>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-6 md:p-8 shadow-xs">
          {/* Controls Row */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5 pb-6 border-b border-slate-200">
            <div>
              <label
                htmlFor="target-language-select"
                className="block text-sm font-medium text-slate-800 mb-1.5"
              >
                Idioma de salida (voz y subtítulos)
              </label>
              <select
                id="target-language-select"
                value={targetLanguage}
                disabled={isActive}
                onChange={(e) => setTargetLanguage(e.target.value)}
                className="w-full h-11 px-3.5 rounded-lg border border-slate-300 bg-white text-sm text-slate-900 focus-visible:outline-2 focus-visible:outline-blue-700 disabled:bg-slate-100 disabled:text-slate-500"
              >
                {TARGET_LANGUAGES.map((lang) => (
                  <option key={lang.code} value={lang.code}>
                    {lang.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="voice-preset-select"
                className="block text-sm font-medium text-slate-800 mb-1.5"
              >
                Voz de la traducción
              </label>
              <select
                id="voice-preset-select"
                value={voiceName}
                disabled={isActive}
                onChange={(e) => setVoiceName(e.target.value)}
                className="w-full h-11 px-3.5 rounded-lg border border-slate-300 bg-white text-sm text-slate-900 focus-visible:outline-2 focus-visible:outline-blue-700 disabled:bg-slate-100 disabled:text-slate-500"
              >
                {VOICE_PRESETS.map((voice) => (
                  <option key={voice.id} value={voice.id}>
                    {voice.label} — {voice.description}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-col justify-between">
              <span className="block text-sm font-medium text-slate-800 mb-1.5">
                Comportamiento en el idioma destino
              </span>
              <label className="flex items-center gap-3 h-11 px-3.5 rounded-lg border border-slate-200 bg-slate-50 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={echoTargetLanguage}
                  disabled={isActive}
                  onChange={(e) => setEchoTargetLanguage(e.target.checked)}
                  className="w-4 h-4 accent-blue-700"
                />
                <span className="text-sm text-slate-700 truncate">
                  Repetir si ya hablas en {selectedLangLabel.split(" ")[0]}
                </span>
              </label>
            </div>
          </div>

          {/* Primary Action & Audio Controls */}
          <div className="flex flex-wrap items-center justify-between gap-4 py-6 border-b border-slate-200">
            <div className="flex flex-wrap items-center gap-3">
              {!isActive ? (
                <button
                  type="button"
                  onClick={startLiveTranslation}
                  className="inline-flex items-center gap-2.5 h-11 px-5 rounded-lg bg-blue-700 text-white text-sm font-medium hover:bg-blue-800 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Mic className="w-4 h-4" aria-hidden="true" />
                  <span>Iniciar traducción en vivo</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleStop}
                  className="inline-flex items-center gap-2.5 h-11 px-5 rounded-lg bg-rose-700 text-white text-sm font-medium hover:bg-rose-800 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-700 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Square className="w-4 h-4" aria-hidden="true" />
                  <span>Detener traducción</span>
                </button>
              )}

              {isActive && (
                <>
                  <button
                    type="button"
                    onClick={() => setIsMicMuted((v) => !v)}
                    className="inline-flex items-center gap-2 h-11 px-4 rounded-lg border border-slate-300 bg-white text-sm font-medium text-slate-800 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {isMicMuted ? (
                      <>
                        <MicOff className="w-4 h-4 text-rose-700" aria-hidden="true" />
                        <span>Micrófono silenciado</span>
                      </>
                    ) : (
                      <>
                        <Mic className="w-4 h-4 text-slate-700" aria-hidden="true" />
                        <span>Silenciar micrófono</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => setIsSpeakerMuted((v) => !v)}
                    className="inline-flex items-center gap-2 h-11 px-4 rounded-lg border border-slate-300 bg-white text-sm font-medium text-slate-800 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {isSpeakerMuted ? (
                      <>
                        <VolumeX className="w-4 h-4 text-rose-700" aria-hidden="true" />
                        <span>Audio silenciado</span>
                      </>
                    ) : (
                      <>
                        <Volume2 className="w-4 h-4 text-slate-700" aria-hidden="true" />
                        <span>Silenciar salida</span>
                      </>
                    )}
                  </button>
                </>
              )}
            </div>

            {/* Live Microphone Input Meter */}
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2.5">
                <span className="text-xs font-medium text-slate-500 whitespace-nowrap">
                  Nivel de micrófono
                </span>
                <div
                  className="w-28 h-2 bg-slate-100 rounded-full overflow-hidden border border-slate-200"
                  role="progressbar"
                  aria-label="Nivel de entrada del micrófono"
                  aria-valuenow={Math.round(micLevel * 100)}
                  aria-valuemin={0}
                  aria-valuemax={100}
                >
                  <div
                    className="h-full bg-blue-700 transition-transform duration-75 origin-left"
                    style={{
                      transform: `scaleX(${Math.max(0.02, micLevel)})`,
                    }}
                  />
                </div>
              </div>

              {(inputTranscript || outputTranscript) && (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleCopyTranscripts}
                    className="inline-flex items-center gap-1.5 h-10 px-3 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {copied ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-700" aria-hidden="true" />
                        <span>Copiado</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Copiar texto</span>
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={handleClearTranscripts}
                    className="inline-flex items-center gap-1.5 h-10 px-3 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Limpiar</span>
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Error Banner */}
          {errorMessage && (
            <div
              role="alert"
              className="mt-6 flex items-start gap-3 p-4 rounded-xl border border-rose-200 bg-rose-50 text-rose-900"
            >
              <AlertCircle className="w-5 h-5 text-rose-700 shrink-0 mt-0.5" aria-hidden="true" />
              <div className="text-sm leading-relaxed">
                <p className="font-semibold">No se pudo completar la sesión en vivo</p>
                <p className="mt-0.5 text-rose-800">{errorMessage}</p>
              </div>
            </div>
          )}

          {/* Dual Live Caption / Transcript Panels */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mt-6">
            <div className="flex flex-col rounded-xl border border-slate-200 bg-slate-50 p-5 min-h-56">
              <div className="flex items-center justify-between gap-2 pb-3 mb-3 border-b border-slate-200">
                <h3 className="text-sm font-semibold text-slate-900">
                  Audio original detectado
                </h3>
                <span className="text-xs font-mono text-slate-500 tabular-nums">
                  Entrada 16 kHz PCM
                </span>
              </div>
              <div
                aria-live="polite"
                className="flex-1 text-base leading-relaxed text-slate-800 whitespace-pre-wrap"
              >
                {inputTranscript ? (
                  inputTranscript
                ) : (
                  <span className="text-slate-400">
                    Aquí aparecerá la transcripción automática de lo que se hable por el
                    micrófono.
                  </span>
                )}
              </div>
            </div>

            <div className="flex flex-col rounded-xl border border-slate-200 bg-slate-900 text-slate-50 p-5 min-h-56">
              <div className="flex items-center justify-between gap-2 pb-3 mb-3 border-b border-slate-700">
                <h3 className="text-sm font-semibold text-white">
                  Traducción simultánea ({selectedLangLabel.split(" ")[0]})
                </h3>
                <span className="text-xs font-mono text-slate-300 tabular-nums">
                  Voz 24 kHz + Subtítulos
                </span>
              </div>
              <div
                aria-live="polite"
                className="flex-1 text-lg leading-relaxed text-white whitespace-pre-wrap tracking-[0.01em]"
              >
                {outputTranscript ? (
                  outputTranscript
                ) : (
                  <span className="text-slate-400 text-base">
                    Aquí aparecerán los subtítulos traducidos al instante mientras se
                    reproduce la voz traducida.
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
