import { useState } from "react";
import { ExternalLink, Hand, Mic } from "lucide-react";
import AvatarMediatorWorkspace from "./components/AvatarMediatorWorkspace";
import FaqSection from "./components/FaqSection";
import LiveTranslationStudio from "./components/LiveTranslationStudio";
import ResourcesBar from "./components/ResourcesBar";

export default function App() {
  const [heroImageError, setHeroImageError] = useState(false);

  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: "smooth" });
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      {/* Top Bar Contract: 1-line brand, 4 concise nav links, 1 primary CTA */}
      <header className="sticky top-0 z-30 bg-slate-50/95 backdrop-blur-xs border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between gap-8">
          <a
            href="#inicio"
            className="text-xl font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 font-display"
          >
            SignoVoz
          </a>

          <nav
            aria-label="Navegación principal"
            className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600"
          >
            <a
              href="#recursos"
              className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Recursos
            </a>
            <a
              href="#avatar-mediador"
              className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Avatar 3D
            </a>
            <a
              href="#traductor-en-vivo"
              className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Voz en vivo
            </a>
            <a
              href="#guia-rapida"
              className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Guía rápida
            </a>
          </nav>

          <div className="shrink-0">
            <button
              type="button"
              onClick={() => scrollToSection("avatar-mediador")}
              className="h-10 px-4 rounded-lg bg-slate-900 text-white text-sm font-medium hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Usar mediador
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* Compact Tool-First Hero */}
        <section id="inicio" className="py-10 md:py-12">
          <div className="max-w-7xl mx-auto px-6">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
              <div className="lg:col-span-7 flex flex-col justify-between py-1">
                <div>
                  <p className="text-sm text-slate-500 mb-3">
                    LSE · BSL · ASL · Intérpretes gratuitos
                  </p>
                  <h1 className="text-3xl md:text-5xl font-semibold tracking-tight text-slate-900 leading-[1.08] text-balance">
                    Mediación y recursos de lengua de signos al alcance de todos
                  </h1>
                  <p className="mt-4 text-base text-slate-600 leading-relaxed max-w-xl">
                    Comunica mensajes directos con el avatar 3D y sus pictogramas,
                    traduce voz en tiempo real o conecta gratis con un intérprete
                    titulado en SVIsual.
                  </p>
                </div>

                <div className="mt-6 flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => scrollToSection("avatar-mediador")}
                    className="inline-flex items-center gap-2 h-11 px-5 rounded-lg bg-blue-700 text-white text-sm font-medium hover:bg-blue-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Hand className="w-4 h-4" aria-hidden="true" />
                    <span>Abrir avatar 3D</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => scrollToSection("traductor-en-vivo")}
                    className="inline-flex items-center gap-2 h-11 px-4 rounded-lg border border-slate-300 bg-white text-sm font-medium text-slate-800 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Mic className="w-4 h-4" aria-hidden="true" />
                    <span>Voz en vivo</span>
                  </button>

                  <a
                    href="https://www.svisual.org/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 h-11 px-4 rounded-lg border border-blue-200 bg-blue-50 text-sm font-medium text-blue-800 hover:bg-blue-100 transition-colors whitespace-nowrap shrink-0"
                  >
                    <span>Ir a SVIsual (gratis 24h)</span>
                    <ExternalLink className="w-4 h-4" aria-hidden="true" />
                  </a>
                </div>
              </div>

              <div className="lg:col-span-5">
                <div className="h-full min-h-60 lg:min-h-72 rounded-2xl overflow-hidden border border-slate-200 bg-slate-100">
                  {!heroImageError ? (
                    <img
                      src="/src/assets/images/hero_interpreter_studio_1796930837310.jpg"
                      alt="Intérprete de lengua de signos comunicándose con gestos claros"
                      referrerPolicy="no-referrer"
                      onError={() => setHeroImageError(true)}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center p-6 text-center text-slate-600">
                      <p className="text-sm font-medium">
                        Mediación en lengua de signos
                      </p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </section>

        <ResourcesBar />
        <AvatarMediatorWorkspace />
        <LiveTranslationStudio />
        <FaqSection />
      </main>

      <footer className="border-t border-slate-200 bg-white py-8">
        <div className="max-w-7xl mx-auto px-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div>
            <p className="text-base font-bold text-slate-900 font-display">SignoVoz</p>
            <p className="text-xs text-slate-500 mt-1">
              Herramientas accesibles en LSE, BSL y ASL · Enlaces externos informativos
              sin afiliación oficial.
            </p>
          </div>
          <nav
            aria-label="Enlaces del pie de página"
            className="flex flex-wrap items-center gap-5 text-sm text-slate-600"
          >
            <a
              href="https://www.svisual.org/"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-slate-900"
            >
              SVIsual
            </a>
            <a
              href="https://fundacioncnse-dilse.org/"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-slate-900"
            >
              DILSE
            </a>
            <a href="#avatar-mediador" className="hover:text-slate-900">
              Avatar 3D
            </a>
            <a href="#traductor-en-vivo" className="hover:text-slate-900">
              Voz en vivo
            </a>
            <a href="#guia-rapida" className="hover:text-slate-900">
              Guía rápida
            </a>
          </nav>
        </div>
      </footer>
    </div>
  );
}
