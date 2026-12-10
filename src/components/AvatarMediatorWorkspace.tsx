import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  AlertCircle,
  Camera,
  CameraOff,
  CheckCircle2,
  Loader2,
  Mic,
  MicOff,
  Send,
  Volume2,
} from "lucide-react";
import {
  expandGlossSequence,
  type GlossToken,
  type SignSystem,
} from "../data/signPoses";
import SignAvatarCanvas, { type TimelineStep } from "./SignAvatarCanvas";
import SignPictogramStrip from "./SignPictogramStrip";

interface ToSignsResponse {
  targetText: string;
  grammarNote: string;
  glossSequence: GlossToken[];
}

interface RecognizeSignResponse {
  detectedSign: string;
  spokenText: string;
  confidence: string;
  visualObservation: string;
}

interface DialogueEntry {
  id: string;
  role: "emisor" | "receptor";
  text: string;
  subText?: string;
  system: SignSystem;
  glosses?: GlossToken[];
  timestamp: string;
}

const QUICK_SENDER_PHRASES: Record<SignSystem, string[]> = {
  LSE: [
    "Hola, ¿en qué puedo ayudarte?",
    "Por favor, espera un momento",
    "¿Dónde te duele?",
    "¿Puedes repetir más despacio?",
  ],
  BSL: [
    "Hello, how can I help you?",
    "Please wait a moment",
    "Where does it hurt?",
    "Could you repeat slowly?",
  ],
  ASL: [
    "Hello, how can I help you?",
    "Please wait a moment",
    "Where does it hurt?",
    "Could you repeat slowly?",
  ],
};

const QUICK_DEAF_SIGNS: Array<{
  gloss: string;
  labelEs: string;
  spokenEs: string;
  spokenEn: string;
}> = [
  { gloss: "SI", labelEs: "Sí", spokenEs: "Sí, de acuerdo.", spokenEn: "Yes, okay." },
  { gloss: "NO", labelEs: "No", spokenEs: "No, gracias.", spokenEn: "No, thank you." },
  {
    gloss: "GRACIAS",
    labelEs: "Gracias",
    spokenEs: "Muchas gracias.",
    spokenEn: "Thank you very much.",
  },
  {
    gloss: "AYUDA",
    labelEs: "Necesito ayuda",
    spokenEs: "Necesito ayuda, por favor.",
    spokenEn: "I need help, please.",
  },
  {
    gloss: "NO_ENTIENDO",
    labelEs: "No entiendo",
    spokenEs: "Perdona, no entiendo.",
    spokenEn: "Sorry, I don't understand.",
  },
  {
    gloss: "DESPACIO",
    labelEs: "Más despacio",
    spokenEs: "Por favor, habla más despacio.",
    spokenEn: "Please speak more slowly.",
  },
  {
    gloss: "MEDICO",
    labelEs: "Médico",
    spokenEs: "Necesito ver a un médico.",
    spokenEn: "I need to see a doctor.",
  },
  {
    gloss: "AGUA",
    labelEs: "Agua",
    spokenEs: "¿Me das agua, por favor?",
    spokenEn: "May I have water, please?",
  },
];

export default function AvatarMediatorWorkspace() {
  const [signSystem, setSignSystem] = useState<SignSystem>("LSE");
  const [speedMultiplier, setSpeedMultiplier] = useState<number>(0.9);
  const [senderInput, setSenderInput] = useState<string>(
    "Hola, ¿en qué puedo ayudarte?"
  );

  const [isTranslating, setIsTranslating] = useState<boolean>(false);
  const [isDictating, setIsDictating] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [glossTokens, setGlossTokens] = useState<GlossToken[]>([
    {
      gloss: "HOLA",
      displayLabel: "HOLA",
      meaning: "Saludo inicial",
      expression: "warm",
      isFingerspelled: false,
    },
    {
      gloss: "TU",
      displayLabel: "TÚ",
      meaning: "Destinatario",
      expression: "question",
      isFingerspelled: false,
    },
    {
      gloss: "AYUDA",
      displayLabel: "AYUDA",
      meaning: "Asistencia",
      expression: "question",
      isFingerspelled: false,
    },
    {
      gloss: "QUE",
      displayLabel: "¿QUÉ?",
      meaning: "Partícula interrogativa al final en LSE",
      expression: "question",
      isFingerspelled: false,
    },
  ]);
  const [grammarNote, setGrammarNote] = useState<string>(
    "En LSE las preguntas llevan la partícula interrogativa al final y se acompañan de cejas elevadas o fruncidas."
  );
  const [playbackKey, setPlaybackKey] = useState<number>(1);
  const [activeTimelineIndex, setActiveTimelineIndex] = useState<number | null>(
    null
  );
  const [jumpToStep, setJumpToStep] = useState<{
    index: number;
    nonce: number;
  } | null>(null);

  const [cameraActive, setCameraActive] = useState<boolean>(false);
  const [isAnalyzingFrame, setIsAnalyzingFrame] = useState<boolean>(false);
  const [isSpeakingTts, setIsSpeakingTts] = useState<boolean>(false);
  const [lastRecognition, setLastRecognition] =
    useState<RecognizeSignResponse | null>(null);

  const [dialogueHistory, setDialogueHistory] = useState<DialogueEntry[]>([]);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const cameraStreamRef = useRef<MediaStream | null>(null);
  const recognitionRef = useRef<unknown>(null);
  const audioElRef = useRef<HTMLAudioElement | null>(null);

  const timeline: TimelineStep[] = useMemo(
    () => expandGlossSequence(glossTokens, signSystem),
    [glossTokens, signSystem]
  );

  const activeGlossToken =
    activeTimelineIndex !== null && timeline[activeTimelineIndex]
      ? timeline[activeTimelineIndex].token
      : null;

  const stopCamera = useCallback(() => {
    if (cameraStreamRef.current) {
      for (const track of cameraStreamRef.current.getTracks()) {
        track.stop();
      }
      cameraStreamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setCameraActive(false);
  }, []);

  useEffect(() => {
    return () => {
      stopCamera();
      if (audioElRef.current) {
        audioElRef.current.pause();
      }
    };
  }, [stopCamera]);

  const handleSystemChange = (next: SignSystem) => {
    setSignSystem(next);
    if (next === "LSE" && senderInput.startsWith("Hello")) {
      setSenderInput("Hola, ¿en qué puedo ayudarte?");
    } else if (next !== "LSE" && senderInput.startsWith("Hola")) {
      setSenderInput("Hello, how can I help you?");
    }
  };

  const speakTextViaTts = async (text: string, lang: "es" | "en") => {
    if (!text.trim()) return;
    setIsSpeakingTts(true);
    try {
      const res = await fetch("/api/mediator/tts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text,
          lang,
          voiceName: lang === "es" ? "Kore" : "Zephyr",
        }),
      });
      const data = (await res.json()) as {
        audioBase64?: string;
        mimeType?: string;
        error?: string;
      };
      if (!res.ok || !data.audioBase64) {
        throw new Error(
          data.error || "No se pudo reproducir la voz del mediador."
        );
      }

      if (audioElRef.current) {
        audioElRef.current.pause();
      }
      const audio = new Audio(
        `data:${data.mimeType || "audio/wav"};base64,${data.audioBase64}`
      );
      audioElRef.current = audio;
      await audio.play();
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Error al sintetizar voz."
      );
    } finally {
      setIsSpeakingTts(false);
    }
  };

  const translateTextToSigns = async (overrideText?: string) => {
    const textToSend = (overrideText ?? senderInput).trim();
    if (!textToSend) return;

    setErrorMessage(null);
    setIsTranslating(true);
    if (overrideText !== undefined) {
      setSenderInput(overrideText);
    }

    const sourceLang: "es" | "en" =
      signSystem === "LSE"
        ? /[a-zA-Z]/.test(textToSend) &&
          /\b(hello|please|thank|where|help|doctor|water|sorry)\b/i.test(
            textToSend
          )
          ? "en"
          : "es"
        : /\b(hola|por favor|gracias|dónde|donde|ayuda|médico|medico|agua|perdón)\b/i.test(
              textToSend
            )
          ? "es"
          : "en";

    try {
      const res = await fetch("/api/mediator/to-signs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text: textToSend,
          sourceLang,
          signSystem,
        }),
      });

      const data = (await res.json()) as ToSignsResponse & { error?: string };
      if (!res.ok) {
        throw new Error(data.error || "No se pudo traducir el mensaje a signos.");
      }

      setGlossTokens(data.glossSequence || []);
      setGrammarNote(data.grammarNote || "");
      setPlaybackKey((k) => k + 1);

      setDialogueHistory((prev) => [
        {
          id: `${Date.now()}-emisor`,
          role: "emisor",
          text: textToSend,
          subText: data.targetText,
          system: signSystem,
          glosses: data.glossSequence,
          timestamp: new Date().toLocaleTimeString("es-ES", {
            hour: "2-digit",
            minute: "2-digit",
          }),
        },
        ...prev.slice(0, 11),
      ]);
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Error traduciendo a signos."
      );
    } finally {
      setIsTranslating(false);
    }
  };

  const toggleDictation = () => {
    if (isDictating) {
      const rec = recognitionRef.current as { stop?: () => void } | null;
      rec?.stop?.();
      setIsDictating(false);
      return;
    }

    const SpeechRecognitionCtor =
      (
        window as unknown as {
          SpeechRecognition?: new () => {
            lang: string;
            interimResults: boolean;
            maxAlternatives: number;
            onresult: (e: {
              results: ArrayLike<ArrayLike<{ transcript: string }>>;
            }) => void;
            onerror: () => void;
            onend: () => void;
            start: () => void;
            stop: () => void;
          };
          webkitSpeechRecognition?: new () => {
            lang: string;
            interimResults: boolean;
            maxAlternatives: number;
            onresult: (e: {
              results: ArrayLike<ArrayLike<{ transcript: string }>>;
            }) => void;
            onerror: () => void;
            onend: () => void;
            start: () => void;
            stop: () => void;
          };
        }
      ).SpeechRecognition ||
      (
        window as unknown as {
          webkitSpeechRecognition?: new () => {
            lang: string;
            interimResults: boolean;
            maxAlternatives: number;
            onresult: (e: {
              results: ArrayLike<ArrayLike<{ transcript: string }>>;
            }) => void;
            onerror: () => void;
            onend: () => void;
            start: () => void;
            stop: () => void;
          };
        }
      ).webkitSpeechRecognition;

    if (!SpeechRecognitionCtor) {
      setErrorMessage(
        "El dictado por voz directo no está disponible en este navegador. Puedes escribir el mensaje o usar el puente de voz en vivo."
      );
      return;
    }

    setErrorMessage(null);
    const recognition = new SpeechRecognitionCtor();
    recognition.lang = signSystem === "LSE" ? "es-ES" : "en-GB";
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;

    recognition.onresult = (event) => {
      const transcript = event.results?.[0]?.[0]?.transcript;
      if (transcript) {
        setSenderInput(transcript);
        void translateTextToSigns(transcript);
      }
    };
    recognition.onerror = () => {
      setIsDictating(false);
      setErrorMessage("No se pudo capturar voz por el micrófono para dictado.");
    };
    recognition.onend = () => {
      setIsDictating(false);
    };

    recognitionRef.current = recognition;
    setIsDictating(true);
    recognition.start();
  };

  const startCamera = async () => {
    setErrorMessage(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: "user",
          width: { ideal: 640 },
          height: { ideal: 480 },
        },
      });
      cameraStreamRef.current = stream;
      setCameraActive(true);
      window.setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
      }, 40);
    } catch {
      setErrorMessage(
        "No se pudo activar la cámara web. Comprueba los permisos del navegador o usa las respuestas rápidas en signos."
      );
    }
  };

  const captureAndRecognizeSign = async () => {
    const video = videoRef.current;
    if (!video || !cameraActive) return;

    setErrorMessage(null);
    setIsAnalyzingFrame(true);

    try {
      const canvas = document.createElement("canvas");
      canvas.width = video.videoWidth || 640;
      canvas.height = video.videoHeight || 480;
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("No se pudo procesar el fotograma de vídeo.");
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      const dataUrl = canvas.toDataURL("image/jpeg", 0.85);

      const targetSpokenLang: "es" | "en" = signSystem === "LSE" ? "es" : "en";
      const res = await fetch("/api/mediator/recognize-sign", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          imageBase64: dataUrl,
          mimeType: "image/jpeg",
          signSystem,
          targetSpokenLang,
        }),
      });

      const data = (await res.json()) as RecognizeSignResponse & {
        error?: string;
      };
      if (!res.ok) {
        throw new Error(data.error || "No se pudo interpretar el signo capturado.");
      }

      setLastRecognition(data);

      if (data.spokenText && data.confidence !== "baja") {
        setDialogueHistory((prev) => [
          {
            id: `${Date.now()}-receptor-cam`,
            role: "receptor",
            text: data.spokenText,
            subText: `Detectado (${data.confidence}): ${data.detectedSign}`,
            system: signSystem,
            timestamp: new Date().toLocaleTimeString("es-ES", {
              hour: "2-digit",
              minute: "2-digit",
            }),
          },
          ...prev.slice(0, 11),
        ]);
        await speakTextViaTts(data.spokenText, targetSpokenLang);
      }
    } catch (err) {
      setErrorMessage(
        err instanceof Error
          ? err.message
          : "Error analizando la captura de cámara."
      );
    } finally {
      setIsAnalyzingFrame(false);
    }
  };

  const handleQuickDeafSign = async (
    item: (typeof QUICK_DEAF_SIGNS)[number]
  ) => {
    setErrorMessage(null);
    const spokenLang: "es" | "en" = signSystem === "LSE" ? "es" : "en";
    const spoken = spokenLang === "es" ? item.spokenEs : item.spokenEn;

    const token: GlossToken = {
      gloss: item.gloss,
      displayLabel: item.labelEs.toUpperCase(),
      meaning: spoken,
      expression: item.gloss === "NO_ENTIENDO" ? "emphasis" : "warm",
      isFingerspelled: false,
    };

    setGlossTokens([token]);
    setGrammarNote(
      `Respuesta rápida signada en ${signSystem} y emitida por voz para el receptor.`
    );
    setPlaybackKey((k) => k + 1);

    setDialogueHistory((prev) => [
      {
        id: `${Date.now()}-receptor`,
        role: "receptor",
        text: spoken,
        subText: `Signo emitido: ${item.labelEs}`,
        system: signSystem,
        glosses: [token],
        timestamp: new Date().toLocaleTimeString("es-ES", {
          hour: "2-digit",
          minute: "2-digit",
        }),
      },
      ...prev.slice(0, 11),
    ]);

    await speakTextViaTts(spoken, spokenLang);
  };

  return (
    <section
      id="avatar-mediador"
      aria-labelledby="titulo-avatar-mediador"
      className="py-16 md:py-20 border-t border-slate-200"
    >
      <div className="max-w-7xl mx-auto px-6 space-y-8">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div>
            <p className="text-sm font-medium text-blue-700 mb-1">
              02. Avatar mediador 3D (LSE · BSL · ASL)
            </p>
            <h2
              id="titulo-avatar-mediador"
              className="text-2xl md:text-3xl font-semibold tracking-tight text-slate-900"
            >
              Mediador bidireccional con zoom de manos y pictogramas
            </h2>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center gap-4 shrink-0">
            <div
              className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-xl border border-slate-200"
              role="group"
              aria-label="Seleccionar lengua de signos del mediador"
            >
              {(
                [
                  { id: "LSE", label: "LSE (España)" },
                  { id: "BSL", label: "BSL (UK)" },
                  { id: "ASL", label: "ASL (EE. UU.)" },
                ] as const
              ).map((sys) => {
                const active = signSystem === sys.id;
                return (
                  <button
                    key={sys.id}
                    type="button"
                    onClick={() => handleSystemChange(sys.id)}
                    aria-pressed={active}
                    className={`px-3 py-2 text-xs md:text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      active
                        ? "bg-white text-slate-900 shadow-xs"
                        : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    {sys.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {errorMessage && (
          <div
            role="alert"
            className="flex items-start gap-3 p-4 rounded-xl border border-rose-200 bg-rose-50 text-rose-900"
          >
            <AlertCircle
              className="w-5 h-5 text-rose-700 shrink-0 mt-0.5"
              aria-hidden="true"
            />
            <p className="text-sm">{errorMessage}</p>
          </div>
        )}

        {/* Band 1: Spacious 3D Stage (7 cols) + Emisor Panel (5 cols) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-7 flex flex-col gap-2.5">
            <SignAvatarCanvas
              timeline={timeline}
              playbackKey={playbackKey}
              speedMultiplier={speedMultiplier}
              jumpToStep={jumpToStep}
              onActiveStepChange={setActiveTimelineIndex}
            />
            <p className="text-xs text-slate-500">
              Arrastra con el ratón para girar al avatar · La ventana inferior derecha
              enfoca automáticamente la mano activa ·{" "}
              {signSystem === "BSL"
                ? "Dactilología bimanual (BSL)"
                : `Dactilología unimodal (${signSystem})`}
            </p>
          </div>

          <div className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-6 flex flex-col gap-5">
            <div>
              <div className="flex items-center justify-between gap-2 mb-1">
                <h3 className="text-lg font-semibold text-slate-900">
                  1. Emisor (oyente → signos)
                </h3>
                <span className="text-xs font-mono text-slate-500">
                  {signSystem}
                </span>
              </div>
              <p className="text-xs text-slate-600">
                Escribe o dicta una frase para generar su glosa, los pictogramas y la
                animación 3D.
              </p>
            </div>

            <div>
              <label htmlFor="sender-message" className="sr-only">
                Mensaje del emisor
              </label>
              <textarea
                id="sender-message"
                rows={3}
                value={senderInput}
                onChange={(e) => setSenderInput(e.target.value)}
                placeholder={
                  signSystem === "LSE"
                    ? "Escribe aquí lo que quieres decir..."
                    : "Type what you want to sign in English..."
                }
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus-visible:outline-2 focus-visible:outline-blue-700"
              />

              <div className="mt-3 flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={isTranslating || !senderInput.trim()}
                  onClick={() => void translateTextToSigns()}
                  className="inline-flex items-center gap-2 h-10 px-4 rounded-lg bg-blue-700 text-white text-sm font-medium hover:bg-blue-800 disabled:bg-slate-300 disabled:text-slate-500 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {isTranslating ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                      <span>Traduciendo...</span>
                    </>
                  ) : (
                    <>
                      <Send className="w-4 h-4" aria-hidden="true" />
                      <span>Traducir y signar</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={toggleDictation}
                  className={`inline-flex items-center gap-2 h-10 px-3.5 rounded-lg border text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    isDictating
                      ? "border-rose-300 bg-rose-50 text-rose-800"
                      : "border-slate-300 bg-white text-slate-800 hover:bg-slate-50"
                  }`}
                >
                  {isDictating ? (
                    <>
                      <MicOff className="w-4 h-4" aria-hidden="true" />
                      <span>Detener dictado</span>
                    </>
                  ) : (
                    <>
                      <Mic className="w-4 h-4" aria-hidden="true" />
                      <span>Dictar frase</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            <div>
              <p className="text-xs font-medium text-slate-500 mb-2">
                Frases rápidas de ejemplo
              </p>
              <div className="flex flex-wrap gap-1.5">
                {QUICK_SENDER_PHRASES[signSystem].map((phrase) => (
                  <button
                    key={phrase}
                    type="button"
                    onClick={() => void translateTextToSigns(phrase)}
                    className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-slate-50 text-xs text-slate-700 hover:bg-slate-100 hover:text-slate-900 transition-colors text-left cursor-pointer"
                  >
                    {phrase}
                  </button>
                ))}
              </div>
            </div>

            <div className="pt-3 border-t border-slate-200">
              <div className="flex items-center justify-between text-xs mb-1.5">
                <label
                  htmlFor="sign-speed-slider"
                  className="font-medium text-slate-700"
                >
                  Velocidad de signado
                </label>
                <span className="font-mono text-slate-900 tabular-nums">
                  {speedMultiplier.toFixed(1)}x
                </span>
              </div>
              <input
                id="sign-speed-slider"
                type="range"
                min={0.5}
                max={1.5}
                step={0.1}
                value={speedMultiplier}
                onChange={(e) => setSpeedMultiplier(Number(e.target.value))}
                className="w-full accent-blue-700 cursor-pointer"
              />
            </div>

            <div className="pt-3 border-t border-slate-200">
              <p className="text-xs font-medium text-slate-500 mb-2">
                Glosa lingüística ({signSystem})
              </p>
              <div className="flex flex-wrap gap-1.5">
                {glossTokens.map((tok, i) => {
                  const isCurrent =
                    activeGlossToken &&
                    activeGlossToken.gloss === tok.gloss &&
                    activeGlossToken.displayLabel === tok.displayLabel;
                  return (
                    <span
                      key={`${tok.gloss}-${i}`}
                      className={`px-2.5 py-1 rounded-md text-xs font-mono border transition-colors ${
                        isCurrent
                          ? "bg-blue-700 text-white border-blue-700"
                          : "bg-slate-50 text-slate-800 border-slate-200"
                      }`}
                    >
                      {tok.displayLabel}
                    </span>
                  );
                })}
              </div>
              {grammarNote && (
                <p className="mt-2.5 text-xs text-slate-600 leading-relaxed">
                  {grammarNote}
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Band 2: Full-width Pictogram Sequence Strip */}
        <SignPictogramStrip
          timeline={timeline}
          activeStepIndex={activeTimelineIndex}
          onSelectStep={(idx) =>
            setJumpToStep((prev) => ({ index: idx, nonce: (prev?.nonce ?? 0) + 1 }))
          }
        />

        {/* Band 3: Receptor (Persona Sorda -> Voz) & Shared Dialogue History */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-6 space-y-5">
            <div>
              <div className="flex items-center justify-between gap-2 mb-1">
                <h3 className="text-lg font-semibold text-slate-900">
                  2. Receptor (signos → voz)
                </h3>
                <span className="text-xs font-mono text-slate-500">
                  {signSystem === "LSE" ? "Voz ES" : "Voice EN"}
                </span>
              </div>
              <p className="text-xs text-slate-600">
                Captura un signo por cámara o pulsa una respuesta rápida para emitirla
                con voz natural.
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
              <div className="flex items-center justify-between gap-2 mb-3">
                <span className="text-xs font-semibold text-slate-800">
                  Lectura visual por cámara
                </span>
                {!cameraActive ? (
                  <button
                    type="button"
                    onClick={() => void startCamera()}
                    className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg bg-slate-900 text-white text-xs font-medium hover:bg-slate-800 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Camera className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Activar cámara</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={stopCamera}
                    className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg border border-slate-300 bg-white text-xs font-medium text-slate-700 hover:bg-slate-100 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <CameraOff className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Apagar cámara</span>
                  </button>
                )}
              </div>

              {cameraActive ? (
                <div className="space-y-3">
                  <div className="aspect-4/3 rounded-lg overflow-hidden bg-slate-900 border border-slate-200">
                    <video
                      ref={videoRef}
                      autoPlay
                      playsInline
                      muted
                      className="w-full h-full object-cover scale-x-[-1]"
                    />
                  </div>
                  <button
                    type="button"
                    disabled={isAnalyzingFrame}
                    onClick={() => void captureAndRecognizeSign()}
                    className="w-full inline-flex items-center justify-center gap-2 h-10 px-4 rounded-lg bg-blue-700 text-white text-sm font-medium hover:bg-blue-800 disabled:bg-slate-300 whitespace-nowrap cursor-pointer"
                  >
                    {isAnalyzingFrame ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                        <span>Analizando gesto...</span>
                      </>
                    ) : (
                      <>
                        <Camera className="w-4 h-4" aria-hidden="true" />
                        <span>Interpretar signo en cámara</span>
                      </>
                    )}
                  </button>
                </div>
              ) : (
                <p className="text-xs text-slate-600 leading-relaxed">
                  Activa tu cámara para capturar un signo o letra dactilológica y
                  convertirlo a texto y voz.
                </p>
              )}

              {lastRecognition && (
                <div className="mt-3 pt-3 border-t border-slate-200 text-xs space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-slate-900">
                      {lastRecognition.detectedSign}
                    </span>
                    <span className="inline-flex items-center gap-1 font-medium text-slate-700">
                      <CheckCircle2
                        className="w-3.5 h-3.5 text-blue-700"
                        aria-hidden="true"
                      />
                      <span>Confianza: {lastRecognition.confidence}</span>
                    </span>
                  </div>
                  <p className="text-slate-600">
                    {lastRecognition.visualObservation}
                  </p>
                </div>
              )}
            </div>
          </div>

          <div className="lg:col-span-7 space-y-6">
            <div className="bg-white border border-slate-200 rounded-2xl p-6">
              <div className="flex items-center justify-between gap-2 mb-3">
                <h3 className="text-base font-semibold text-slate-900">
                  Respuestas rápidas en signos ({signSystem})
                </h3>
                {isSpeakingTts && (
                  <span className="inline-flex items-center gap-1 text-xs font-medium text-blue-700">
                    <Volume2 className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Hablando...</span>
                  </span>
                )}
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {QUICK_DEAF_SIGNS.map((item) => (
                  <button
                    key={item.gloss}
                    type="button"
                    onClick={() => void handleQuickDeafSign(item)}
                    className="h-11 px-3 rounded-lg border border-slate-200 bg-slate-50 text-xs font-medium text-slate-800 hover:bg-white hover:border-slate-300 transition-colors text-left truncate cursor-pointer"
                  >
                    {item.labelEs}
                  </button>
                ))}
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-2xl p-6">
              <div className="flex items-center justify-between gap-4 pb-3 mb-3 border-b border-slate-200">
                <h3 className="text-base font-semibold text-slate-900">
                  Historial del diálogo mediado
                </h3>
                {dialogueHistory.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setDialogueHistory([])}
                    className="text-xs font-medium text-slate-500 hover:text-slate-900 cursor-pointer"
                  >
                    Borrar historial
                  </button>
                )}
              </div>

              {dialogueHistory.length === 0 ? (
                <p className="text-sm text-slate-500">
                  Aquí aparecerá cada turno entre emisor y receptor para repetir signos
                  o escuchar la locución en voz alta.
                </p>
              ) : (
                <div className="divide-y divide-slate-100">
                  {dialogueHistory.map((entry) => (
                    <div
                      key={entry.id}
                      className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div>
                        <div className="flex items-center gap-2 text-xs text-slate-500 mb-0.5">
                          <span className="font-semibold text-slate-800">
                            {entry.role === "emisor"
                              ? "Emisor (oyente)"
                              : "Receptor (signante)"}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>{entry.system}</span>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono tabular-nums">
                            {entry.timestamp}
                          </span>
                        </div>
                        <p className="text-sm font-medium text-slate-900">
                          {entry.text}
                        </p>
                        {entry.subText && (
                          <p className="text-xs text-slate-600 mt-0.5">
                            {entry.subText}
                          </p>
                        )}
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        {entry.glosses && entry.glosses.length > 0 && (
                          <button
                            type="button"
                            onClick={() => {
                              setGlossTokens(entry.glosses!);
                              setPlaybackKey((k) => k + 1);
                            }}
                            className="h-9 px-3 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap cursor-pointer"
                          >
                            Repetir signos
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() =>
                            void speakTextViaTts(
                              entry.text,
                              entry.system === "LSE" ? "es" : "en"
                            )
                          }
                          className="inline-flex items-center gap-1.5 h-9 px-3 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap cursor-pointer"
                        >
                          <Volume2 className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Escuchar voz</span>
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
