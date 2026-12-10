import { ExternalLink, Globe, Hand, PhoneCall, BookOpen } from "lucide-react";

interface ResourceItem {
  id: string;
  title: string;
  meta: string;
  description: string;
  href: string;
  ctaLabel: string;
  featured?: boolean;
  icon: "video" | "book" | "globe" | "hand";
}

const PUBLIC_RESOURCES: ResourceItem[] = [
  {
    id: "svisual",
    title: "SVIsual · Videointerpretación 24h",
    meta: "España · LSE y LSC · Gratuito",
    description:
      "Conecta por videollamada con un intérprete humano titulado para citas médicas, trámites o llamadas.",
    href: "https://www.svisual.org/",
    ctaLabel: "Abrir SVIsual",
    featured: true,
    icon: "video",
  },
  {
    id: "dilse",
    title: "DILSE · Diccionario LSE",
    meta: "Fundación CNSE · Vídeos oficiales",
    description:
      "Consulta miles de signos reales en vídeo de Lengua de Signos Española.",
    href: "https://fundacioncnse-dilse.org/",
    ctaLabel: "Consultar DILSE",
    icon: "book",
  },
  {
    id: "signbsl",
    title: "SignBSL · Diccionario Inglés (UK)",
    meta: "British Sign Language · Gratuito",
    description:
      "Diccionario abierto en vídeo para buscar vocabulario y frases en lengua de signos británica.",
    href: "https://www.signbsl.com/",
    ctaLabel: "Abrir SignBSL",
    icon: "globe",
  },
  {
    id: "cnse",
    title: "CNSE · Red de intérpretes",
    meta: "España · Atención presencial",
    description:
      "Encuentra federaciones autonómicas y servicios oficiales para solicitar intérprete presencial.",
    href: "https://www.cnse.es/",
    ctaLabel: "Ir a CNSE",
    icon: "hand",
  },
];

function ResourceIcon({ type }: { type: ResourceItem["icon"] }) {
  switch (type) {
    case "video":
      return <PhoneCall className="w-4 h-4 text-blue-700" aria-hidden="true" />;
    case "book":
      return <BookOpen className="w-4 h-4 text-slate-700" aria-hidden="true" />;
    case "globe":
      return <Globe className="w-4 h-4 text-slate-700" aria-hidden="true" />;
    case "hand":
      return <Hand className="w-4 h-4 text-slate-700" aria-hidden="true" />;
  }
}

export default function ResourcesBar() {
  return (
    <section
      id="recursos"
      aria-labelledby="titulo-recursos"
      className="py-12 md:py-14 border-t border-slate-200"
    >
      <div className="max-w-7xl mx-auto px-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-7">
          <div>
            <p className="text-sm font-medium text-blue-700 mb-1">
              01. Recursos al alcance de todos
            </p>
            <h2
              id="titulo-recursos"
              className="text-2xl md:text-3xl font-semibold tracking-tight text-slate-900"
            >
              Acceso directo a intérpretes y diccionarios oficiales
            </h2>
          </div>
          <p className="text-xs text-slate-500">
            Para trámites médicos o legales, usa siempre un intérprete titulado.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {PUBLIC_RESOURCES.map((item) => (
            <article
              key={item.id}
              className={`rounded-2xl border p-5 flex flex-col justify-between transition-colors ${
                item.featured
                  ? "bg-blue-50/50 border-blue-200"
                  : "bg-white border-slate-200"
              }`}
            >
              <div>
                <div className="flex items-center gap-2 text-xs text-slate-500 mb-2.5">
                  <ResourceIcon type={item.icon} />
                  <span>{item.meta}</span>
                </div>
                <h3 className="text-base font-semibold text-slate-900 leading-snug">
                  {item.title}
                </h3>
                <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                  {item.description}
                </p>
              </div>

              <div className="mt-5">
                <a
                  href={item.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`inline-flex items-center justify-center gap-2 w-full h-10 px-4 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                    item.featured
                      ? "bg-blue-700 text-white hover:bg-blue-800"
                      : "border border-slate-300 bg-white text-slate-800 hover:bg-slate-50"
                  }`}
                >
                  <span>{item.ctaLabel}</span>
                  <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                </a>
              </div>
            </article>
          ))}
        </div>

        <p className="mt-4 text-xs text-slate-500">
          Aviso informativo: estos enlaces externos redirigen a sitios públicos de sus
          respectivos titulares, sin afiliación oficial con SignoVoz y sujetos a sus
          propias condiciones de uso.
        </p>
      </div>
    </section>
  );
}
