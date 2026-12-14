# SignoVoz

**Traductor de Lenguaje de signos bidireccional — fase experimental**

SignoVoz es una aplicación web de mediación en lengua de signos que combina un avatar 3D con pictogramas, traducción de voz en tiempo real y reconocimiento de signos por cámara. Soporta **LSE** (Lengua de Signos Española), **BSL** (British Sign Language) y **ASL** (American Sign Language), con interfaz en español.

> ⚠️ **Proyecto experimental.** Las traducciones generadas por IA son asistenciales y no sustituyen a un intérprete titulado. Para atención profesional puedes enlazar con [SVIsual](https://www.svisual.org/) (interpretración gratuita 24h).

---

## Características

- **Avatar 3D mediador** — Lanza mensajes escritos o dictados y visualízalos como secuencia de glosas sobre un avatar 3D (Three.js), con expresión facial no manual, deletreo dactilológico (`FINGERSPELL`) y tira de pictogramas de apoyo.
- **Reconocimiento de signos por cámara** — Captura una imagen desde la webcam y el modelo analiza la postura de las manos para proponer el signo detectado y su traducción hablada, indicando el nivel de confianza.
- **Traducción de voz en vivo** — Sesión bidireccional por WebSocket con la Gemini Live API: habla en un idioma y recibe el audio traducido en tiempo real, con transcripciones de entrada y salida.
- **Voz sintética del mediador** — Síntesis de voz (TTS) con voces preestablecidas para leer en voz alta el texto traducido.
- **Barra de recursos** — Enlaces a recursos y asociaciones del sector (SVIsual, DILSE, etc.).
- **Guía rápida y FAQ** — Secciones de ayuda para empezar a usar la plataforma.

## Arquitectura

```
┌────────────────────────────┐        ┌──────────────────────────────┐
│  Frontend (React 19)       │  REST  │  Servidor (Express + ws)     │
│  · Avatar 3D (Three.js)    │ ─────► │  · /api/mediator/to-signs    │
│  · Estudio de traducción   │  WS    │  · /api/mediator/recognize-  │
│  · Pictogramas y FAQ       │ ─────► │    sign                      │
│  · Tailwind CSS 4          │        │  · /api/mediator/tts         │
└────────────────────────────┘        │  · /api/live-translate (WS)  │
                                      └──────────────┬───────────────┘
                                                     │
                                                     ▼
                                            Google Gemini API
                                     (generación de glosas, visión,
                                      TTS y traducción en vivo)
```

- **Frontend:** React 19 + Vite 8 + Tailwind CSS 4 + TypeScript, iconos con `lucide-react` y animaciones con `motion`.
- **Backend:** `server.ts` (Express + `ws`), que en desarrollo sirve la app mediante middleware de Vite y en producción sirve el build estático de `dist/`.
- **IA:** cliente `@google/genai` para generación de glosas, análisis de imágenes, síntesis de voz y sesión en vivo.

## Estructura del proyecto

```
Signovoz/
├── server.ts               # Servidor Express + WebSocket + endpoints Gemini
├── index.html              # Punto de entrada HTML (metadatos SEO)
├── vite.config.ts          # Configuración de Vite (React, Tailwind, alias @)
├── tsconfig.json
├── package.json
├── .env.example            # Variables de entorno requeridas
└── src/
    ├── App.tsx             # Layout, navegación y secciones de la página
    ├── main.tsx
    ├── index.css
    ├── components/
    │   ├── AvatarMediatorWorkspace.tsx   # Espacio de trabajo del avatar mediador
    │   ├── SignAvatarCanvas.tsx          # Canvas 3D del avatar (Three.js)
    │   ├── SignPictogramStrip.tsx        # Tira de pictogramas de apoyo
    │   ├── LiveTranslationStudio.tsx     # Estudio de traducción de voz en vivo
    │   ├── ResourcesBar.tsx              # Barra de recursos externos
    │   └── FaqSection.tsx                # Preguntas frecuentes
    ├── three/              # Utilidades y escena 3D
    ├── data/               # Datos estáticos (recursos, FAQ, glosas…)
    ├── utils/              # Helpers compartidos
    └── assets/images/      # Imágenes de la interfaz
```

## Requisitos

- **Node.js** ≥ 20 (o [Bun](https://bun.sh), ya que el repo incluye `bun.lock`)
- Una **clave de API de Google Gemini** ([Google AI Studio](https://aistudio.google.com/))

## Puesta en marcha

1. **Clonar el repositorio**

   ```bash
   git clone https://github.com/inigo9937-hash/Signovoz.git
   cd Signovoz
   ```

2. **Instalar dependencias**

   ```bash
   bun install
   # o bien
   npm install
   ```

3. **Configurar variables de entorno**

   Copia el archivo de ejemplo y rellena tus valores:

   ```bash
   cp .env.example .env
   ```

   | Variable         | Descripción                                                        |
   | ---------------- | ------------------------------------------------------------------ |
   | `GEMINI_API_KEY` | Clave de API de Gemini. **Obligatoria** para todos los endpoints de IA. |
   | `APP_URL`        | URL pública de la aplicación (usada para enlaces autorreferenciales). |
   | `PORT`           | Puerto del servidor (opcional, por defecto `3000`).                 |

4. **Ejecutar en desarrollo**

   ```bash
   bun run dev
   # o bien
   npm run dev
   ```

   Abre `http://localhost:3000` (o el puerto configurado en `PORT`).

## Scripts disponibles

| Script            | Comando             | Descripción                                        |
| ----------------- | ------------------- | -------------------------------------------------- |
| `dev`             | `tsx server.ts`     | Arranca el servidor con Vite en modo middleware.   |
| `build`           | `vite build`        | Compila el frontend a `dist/`.                     |
| `start`           | `node server.ts`    | Arranca el servidor (entorno de producción).       |
| `preview`         | `vite preview`      | Previsualiza el build de Vite.                     |
| `lint`            | `tsc --noEmit`      | Comprobación de tipos sin generar salida.          |
| `clean`           | `rm -rf dist …`     | Elimina artefactos de build.                       |

Para producción:

```bash
npm run build
NODE_ENV=production npm run start
```

## API

### REST

| Método | Ruta                          | Descripción                                                                 |
| ------ | ----------------------------- | --------------------------------------------------------------------------- |
| `GET`  | `/api/health`                 | Estado del servidor e indicación de si `GEMINI_API_KEY` está configurada.   |
| `GET`  | `/api/voices`                 | Lista de voces preestablecidas disponibles para TTS.                        |
| `POST` | `/api/mediator/to-signs`      | Convierte texto (ES/EN) en secuencia de glosas para el avatar en LSE/BSL/ASL. |
| `POST` | `/api/mediator/recognize-sign`| Analiza una imagen de la cámara e intenta identificar el signo realizado.   |
| `POST` | `/api/mediator/tts`           | Sintetiza voz a partir de texto con una de las voces permitidas.            |

**Ejemplo — texto a signos:**

```bash
curl -X POST http://localhost:3000/api/mediator/to-signs \
  -H "Content-Type: application/json" \
  -d '{"text": "Hola, ¿dónde está la estación?", "sourceLang": "es", "signSystem": "LSE"}'
```

Respuesta (estructura simplificada):

```json
{
  "targetText": "Hola, ¿dónde estación?",
  "grammarNote": "En LSE la partícula interrogativa DOÑDE va al final…",
  "glossSequence": [
    { "gloss": "HOLA", "displayLabel": "Hola", "meaning": "Saludo", "expression": "warm", "isFingerspelled": false }
  ]
}
```

**Parámetros comunes de sign system:** `signSystem` acepta `"LSE" | "BSL" | "ASL"`; `sourceLang`/`targetSpokenLang` aceptan `"es" | "en"`.

### WebSocket

| Ruta                    | Descripción                                                                     |
| ----------------------- | ------------------------------------------------------------------------------- |
| `/api/live-translate`   | Traducción de voz en tiempo real. Query params: `targetLanguageCode`, `voiceName`, `echoTargetLanguage`. |

**Mensajes del cliente → servidor:**

```json
{ "audio": "<base64 PCM 16 kHz>" }
```

**Mensajes del servidor → cliente:**

| Tipo                 | Contenido                                   |
| -------------------- | ------------------------------------------- |
| `ready`              | Sesión establecida (idioma y modo de voz).  |
| `inputTranscript`    | Transcripción del audio de entrada.         |
| `outputTranscript`   | Transcripción del audio traducido.          |
| `audio`              | Fragmento de audio traducido (base64).       |
| `interrupted`        | La generación fue interrumpida.             |
| `turnComplete`       | Turno de conversación completado.           |
| `error` / `closed`   | Error o cierre de sesión.                   |

## Sistemas de signos soportados

| Código | Lengua                                   | Idioma oral asociado |
| ------ | ---------------------------------------- | -------------------- |
| `LSE`  | Lengua de Signos Española (España)       | Español              |
| `BSL`  | British Sign Language (Reino Unido)      | Inglés               |
| `ASL`  | American Sign Language (Estados Unidos)  | Inglés               |

El prompt del servidor favorece un vocabulario de glosas conocidas (saludos, cortesía, necesidades básicas, dirección…) y recurre al deletreo dactilológico para el resto de palabras.

## Accesibilidad y enlaces relacionados

- [SVIsual](https://www.svisual.org/) — Interpretación en lengua de signos gratuita 24h.
- [DILSE — Fundación CNSE](https://fundacioncnse-dilse.org/) — Divulgación e inclusión de la Lengua de Signos Española.

Los enlaces externos son informativos y no implican afiliación oficial.

## Estado del proyecto

Fase **experimental**. Áreas conocidas en evolución:

- Cobertura limitada de vocabulario fuera del conjunto de glosas conocidas.
- El reconocimiento por cámara trabaja sobre capturas estáticas (sin análisis de movimiento) y declara su confianza cuando la imagen es ambigua.
- La calidad de la traducción depende de la latencia y disponibilidad de la API de Gemini.

## Licencia

Sin licencia definida todavía. Todos los derechos reservados por defecto mientras no se añada un archivo `LICENSE`.
