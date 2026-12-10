import { useState } from "react";
import { ChevronDown } from "lucide-react";

const COMPACT_FAQ = [
  {
    id: "cuando-svisual",
    question: "¿Cuándo usar SVIsual en lugar del avatar 3D?",
    answer:
      "En consultas médicas, juzgados o conversaciones abiertas, usa siempre SVIsual con un intérprete humano. El avatar y los pictogramas sirven para mensajes directos, recepción o vocabulario básico.",
  },
  {
    id: "diferencia-lenguas",
    question: "¿Qué diferencia hay entre LSE, BSL y ASL?",
    answer:
      "La LSE es la lengua de signos de España, la BSL la de Reino Unido (con deletreo a dos manos) y la ASL la de Estados Unidos. Cada una tiene su propia gramática.",
  },
  {
    id: "puente-voz",
    question: "¿Para qué sirve el traductor de voz en vivo?",
    answer:
      "Traduce al instante la voz de un oyente o de un intérprete a más de 70 idiomas y genera subtítulos en tiempo real.",
  },
];

export default function FaqSection() {
  const [openId, setOpenId] = useState<string | null>(COMPACT_FAQ[0].id);

  const toggleItem = (id: string) => {
    setOpenId((current) => (current === id ? null : id));
  };

  return (
    <section
      id="guia-rapida"
      aria-labelledby="titulo-guia"
      className="py-12 md:py-16 border-t border-slate-200"
    >
      <div className="max-w-4xl mx-auto px-6">
        <div className="mb-7">
          <p className="text-sm font-medium text-blue-700 mb-1">
            04. Guía rápida
          </p>
          <h2
            id="titulo-guia"
            className="text-2xl md:text-3xl font-semibold tracking-tight text-slate-900"
          >
            Dudas clave en tres respuestas
          </h2>
        </div>

        <div className="divide-y divide-slate-200 border border-slate-200 bg-white rounded-2xl px-6">
          {COMPACT_FAQ.map((item) => {
            const isOpen = openId === item.id;
            return (
              <div key={item.id} className="py-4">
                <button
                  type="button"
                  aria-expanded={isOpen}
                  aria-controls={`faq-panel-${item.id}`}
                  onClick={() => toggleItem(item.id)}
                  className="w-full flex items-center justify-between gap-4 text-left focus-visible:outline-2 focus-visible:outline-blue-700 rounded-md cursor-pointer"
                >
                  <span className="text-sm md:text-base font-semibold text-slate-900">
                    {item.question}
                  </span>
                  <ChevronDown
                    className={`w-5 h-5 text-slate-500 shrink-0 transition-transform duration-200 ${
                      isOpen ? "rotate-180" : ""
                    }`}
                    aria-hidden="true"
                  />
                </button>
                {isOpen && (
                  <div
                    id={`faq-panel-${item.id}`}
                    className="mt-2 text-sm text-slate-600 leading-relaxed pr-6"
                  >
                    {item.answer}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
