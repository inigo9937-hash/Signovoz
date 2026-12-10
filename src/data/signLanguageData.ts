export type SolutionCategory =
  | "all"
  | "humano"
  | "vision"
  | "avatar"
  | "puente";

export interface SignSolution {
  id: string;
  category: Exclude<SolutionCategory, "all">;
  categoryLabel: string;
  title: string;
  direction: string;
  maturity: string;
  summary: string;
  examples: string;
  strengths: string;
  limitations: string;
}

export interface ContextRecommendation {
  context: string;
  recommendedApproach: string;
  viability: "Alta" | "Parcial" | "No recomendada";
  reason: string;
}

export interface FaqItem {
  id: string;
  question: string;
  answer: string;
}

export const SOLUTION_FILTERS: { id: SolutionCategory; label: string }[] = [
  { id: "all", label: "Todas las soluciones" },
  { id: "humano", label: "Videointerpretación humana" },
  { id: "vision", label: "Visión por computador" },
  { id: "avatar", label: "Avatares 3D" },
  { id: "puente", label: "Puente de voz en vivo" },
];

export const SIGN_SOLUTIONS: SignSolution[] = [
  {
    id: "video-interpretacion",
    category: "humano",
    categoryLabel: "Estándar profesional",
    title: "Servicios de videointerpretación humana (VRS / SVIsual)",
    direction: "Bidireccional (Signo ↔ Voz / Texto)",
    maturity: "Producción consolidada",
    summary:
      "Conectan mediante videollamada en directo con un intérprete titulado de lengua de signos (como SVIsual en España o servicios VRS en América y Europa). Es la única vía con validez comunicativa plena en trámites médicos, legales o educativos.",
    examples: "SVIsual (Fundación CNSE), SVisual, Sorenson VRS, Convo",
    strengths:
      "Comprende gramática espacial, ironía, expresión facial, contexto cultural y variaciones dialectales regionales.",
    limitations:
      "Requiere disponibilidad de agenda o turnos del servicio y buena conexión de vídeo estable.",
  },
  {
    id: "vision-computador",
    category: "vision",
    categoryLabel: "IA experimental y nicho",
    title: "Reconocimiento visual con cámara e inteligencia artificial",
    direction: "Signo → Texto / Voz",
    maturity: "Experimental / vocabulario acotado",
    summary:
      "Sistemas basados en cámaras RGB o sensores de profundidad que rastrean manos, postura y rostro mediante redes neuronales para traducir signos aislados o frases estructuradas.",
    examples: "SignAll, KinTrans, modelos con MediaPipe y SignWriting",
    strengths:
      "Útil para aprender dactilología (deletreo), frases cortas de atención en mostradores fijos o prototipos educativos.",
    limitations:
      "La precisión cae drásticamente ante iluminación variable, ropa similar al tono de piel, velocidad conversacional o rasgos no manuales (cejas, boca, inclinación corporal).",
  },
  {
    id: "avatares-3d",
    category: "avatar",
    categoryLabel: "Accesibilidad web",
    title: "Avatares 3D de síntesis desde texto o voz",
    direction: "Texto / Voz → Signo animado",
    maturity: "Uso informativo puntual",
    summary:
      "Personajes digitales integrados en páginas web, quioscos o aplicaciones móviles que convierten texto escrito en secuencias animadas de lengua de signos.",
    examples: "Hand Talk (Libras / ASL), proyectos institucionales con glosarios LSE",
    strengths:
      "Permiten traducir mensajes breves, avisos de transporte, menús o glosarios fijos de forma inmediata y automatizada.",
    limitations:
      "Muchos usuarios sordos señalan movimientos robóticos y falta de naturalidad facial, por lo que no sustituyen a un intérprete en conversaciones abiertas.",
  },
  {
    id: "puente-voz-vivo",
    category: "puente",
    categoryLabel: "Asistencia multilingüe",
    title: "Traductor de voz en tiempo real para entornos con intérprete",
    direction: "Voz ↔ Voz + Subtítulos en vivo",
    maturity: "Disponible en tiempo real",
    summary:
      "Cuando un intérprete de lengua de signos oraliza al español lo que firma una persona sorda (o necesita recibir un discurso en otro idioma), un puente voz-a-voz traduce al instante entre más de 70 idiomas con transcripción escrita simultánea.",
    examples: "Puente integrado abajo en SignoVoz (audio bidireccional y subtítulos)",
    strengths:
      "Elimina la barrera de un tercer idioma oral en congresos, consultas médicas internacionales o reuniones donde el intérprete solo domina una lengua oral.",
    limitations:
      "Traduce la parte oral y escrita; no captura signos directamente por cámara.",
  },
];

export const CONTEXT_RECOMMENDATIONS: ContextRecommendation[] = [
  {
    context: "Consulta médica, urgencias o juzgado",
    recommendedApproach: "Intérprete humano presencial o videointerpretación (SVIsual / VRS)",
    viability: "Alta",
    reason: "Exige fidelidad jurídica y clínica sin margen de error en matices faciales o términos técnicos.",
  },
  {
    context: "Reunión internacional con intérprete de LSE",
    recommendedApproach: "Intérprete de LSE + puente de traducción de voz en vivo",
    viability: "Alta",
    reason: "El intérprete signa/oraliza en español y el traductor en vivo convierte la voz a inglés, francés u otro idioma con subtítulos.",
  },
  {
    context: "Práctica de alfabeto dactilológico y vocabulario básico",
    recommendedApproach: "Aplicaciones de visión por computador con cámara",
    viability: "Parcial",
    reason: "Funcionan bien con signos estáticos o deletreo lento en condiciones de luz controlada.",
  },
  {
    context: "Conversación abierta espontánea solo con IA de cámara",
    recommendedApproach: "No confiar aún en traductores automáticos de signos",
    viability: "No recomendada",
    reason: "Todavía no existe un traductor universal automático capaz de seguir conversaciones fluidas entre desconocidos.",
  },
];

export const FAQ_ITEMS: FaqItem[] = [
  {
    id: "google-translate-signos",
    question: "¿Por qué todavía no existe un traductor automático universal de lengua de signos como los de texto?",
    answer:
      "Porque las lenguas de signos son tridimensionales y simultáneas: el significado no depende solo de la forma de la mano, sino también de su ubicación en el espacio alrededor del cuerpo, la velocidad del movimiento, la dirección de la mirada, el movimiento de cejas y la expresión bucal. Captar todos esos canales a la vez en tiempo real y con cualquier fondo o cámara sigue siendo un problema abierto de investigación.",
  },
  {
    id: "universalidad",
    question: "¿La lengua de signos es universal o cambia según el país?",
    answer:
      "No es universal. Existen más de 300 lenguas de signos distintas con gramáticas propias: en España conviven la Lengua de Signos Española (LSE) y la Lengua de Signos Catalana (LSC); en México se usa la LSM; en Argentina la LSA; en Estados Unidos la ASL y en Reino Unido la BSL (que ni siquiera son inteligibles entre sí aunque ambos países hablen inglés).",
  },
  {
    id: "guantes-traductores",
    question: "¿Funcionan los guantes electrónicos que prometen traducir lengua de signos?",
    answer:
      "Son prototipos académicos o demostraciones puntuales, pero la comunidad sorda y los lingüistas suelen rechazarlos como solución práctica: obligan a llevar hardware en las manos, no registran las expresiones faciales (esenciales para preguntas, negaciones o énfasis) y dificultan la vida cotidiana.",
  },
  {
    id: "como-usar-puente",
    question: "¿Para qué sirve entonces el traductor de voz en vivo de esta página?",
    answer:
      "Resuelve un cuello de botella muy real: cuando una persona sorda se comunica mediante su intérprete habitual en español (o viceversa) pero el interlocutor habla inglés, francés, alemán u otro de los más de 70 idiomas disponibles, este módulo traduce la voz al instante y genera transcripción escrita dual para facilitar la lectura simultánea.",
  },
];

export interface TargetLanguageOption {
  code: string;
  label: string;
}

export const TARGET_LANGUAGES: TargetLanguageOption[] = [
  { code: "en", label: "Inglés (English)" },
  { code: "es", label: "Español" },
  { code: "fr", label: "Francés (Français)" },
  { code: "de", label: "Alemán (Deutsch)" },
  { code: "it", label: "Italiano" },
  { code: "pt", label: "Portugués (Português)" },
  { code: "ca", label: "Catalán (Català)" },
  { code: "eu", label: "Euskera" },
  { code: "gl", label: "Gallego (Galego)" },
  { code: "ar", label: "Árabe (العربية)" },
  { code: "zh", label: "Chino mandarín (中文)" },
  { code: "ja", label: "Japonés (日本語)" },
  { code: "ko", label: "Coreano (한국어)" },
  { code: "ru", label: "Ruso (Русский)" },
  { code: "nl", label: "Neerlandés (Nederlands)" },
  { code: "pl", label: "Polaco (Polski)" },
  { code: "tr", label: "Turco (Türkçe)" },
  { code: "uk", label: "Ucraniano (Українська)" },
  { code: "hi", label: "Hindi (हिन्दी)" },
  { code: "sv", label: "Sueco (Svenska)" },
];

export interface VoicePresetOption {
  id: string;
  label: string;
  description: string;
}

export const VOICE_PRESETS: VoicePresetOption[] = [
  {
    id: "mirror",
    label: "Espejo de voz original",
    description: "Imita el timbre de quien habla",
  },
  {
    id: "Kore",
    label: "Kore",
    description: "Voz femenina clara y pausada",
  },
  {
    id: "Zephyr",
    label: "Zephyr",
    description: "Voz neutra equilibrada",
  },
  {
    id: "Puck",
    label: "Puck",
    description: "Voz masculina ágil",
  },
  {
    id: "Charon",
    label: "Charon",
    description: "Voz masculina grave y serena",
  },
  {
    id: "Aoede",
    label: "Aoede",
    description: "Voz femenina expresiva",
  },
];
