# JuegoLimpio — Canal seguro y protección integral en el deporte base

**JuegoLimpio** es una aplicación web progresiva (**PWA**) full-stack diseñada para clubes deportivos, escuelas y federaciones de deporte base. Centraliza protocolos de actuación en tiempo real, un canal seguro de reporte confidencial y herramientas de prevención y cumplimiento frente al **racismo, machismo, consumo de drogas, robos y violencia**.

---

## Funcionalidades principales

### Actuación y reporte
- **Modo Encuentro / Patio**: guía paso a paso (antes, durante y después del evento) adaptada a deporte federado base y deporte escolar.
- **Guía para el público**: pautas claras para aficionados y espectadores sobre cómo ayudar sin confrontar ni grabar a menores.
- **Canal de reporte adaptado por rol**:
  - **Flujo Joven / Deportista**: lenguaje cercano acompañado por *L.King*, con opción de aviso rápido o reporte confidencial.
  - **Flujo Adulto (Técnico, Familia, Docente)**: formulario guiado en 6 pasos con sello opcional de geolocalización y marca temporal.
  - **Flujo Arbitral**: protección de identidad frente al club implicado y solicitud confidencial de no designación.
- **Seguimiento por código**: consulta pública del estado (`activo` / `cerrado`) y resolución mediante código único (`INC-YYYYMMDD-XX`) sin exponer datos privados ni identidad de testigos.

### Gestión del club y prevención
- **Panel Mi Club (Delegado/a de Protección LOPIVI)**: listado y filtrado de expedientes, notas de resolución, cierre/reapertura de casos y personalización de datos y contactos del club.
- **Declaración privada de testigos**: enlaces únicos e intransferibles para recabar testimonios de forma confidencial.
- **Termómetro de Inclusión y Certificado**: autodiagnóstico del club con cálculo de madurez inclusiva y **Certificado de Diligencia Debida** listo para imprimir o guardar en PDF.
- **Cápsula formativa y Pacto de Convivencia de Grada**: dinámica semanal de vestuario y firma digital persistente para familias y deportistas.
- **Observatorio comunitario**: estadísticas agregadas y anónimas por zona y categoría.
- **Apoyo a víctimas y marco legal**: primeros auxilios emocionales, teléfonos de emergencia (`112`, `016`, `021`), directorio territorial y referencia normativa (LOPIVI, Ley 19/2007, Ley 39/2022, RGPD/LOPDGDD).

### Compartir, QR e instalación móvil (PWA / APK)
- **Generador de cartelería QR**: códigos QR descargables en PNG e imprimibles para vestuarios, gradas y pactos de convivencia.
- **PWA instalable**: manifiesto web, iconos adaptativos y caché sin conexión (`vite-plugin-pwa`) para instalar directamente desde Chrome en Android o Safari en iOS.

---

## Stack tecnológico

- **Frontend**: React 19, React Router DOM, Vite, Tailwind CSS v4, Lucide Icons, `qrcode`.
- **PWA**: `vite-plugin-pwa` (Workbox + Web App Manifest).
- **Backend**: Node.js + Express (`server.ts` ejecutado con `tsx` en desarrollo o `node` en producción).
- **Persistencia**: almacenamiento atómico en JSON (`data/juegolimpio.json`).

---

## Instalación y ejecución en local

### Requisitos
- **Node.js 22+** (necesario para ejecutar `server.ts` directamente en producción con `node server.ts`).

### Pasos

```bash
# 1. Instalar dependencias
npm install

# 2. Arrancar en modo desarrollo (Express + Vite en http://localhost:3000)
npm run dev
```

### Scripts disponibles

| Comando | Descripción |
| :--- | :--- |
| `npm run dev` | Inicia el servidor Express + middleware de Vite en el puerto `3000` |
| `npm run build` | Compila la aplicación y genera el Service Worker PWA en `dist/` |
| `npm start` | Sirve la aplicación compilada y la API en producción (`node server.ts`) |
| `npm run lint` | Comprueba los tipos de TypeScript (`tsc --noEmit`) |

---

## Despliegue en producción (Render / Cloud Run / VPS)

Al incluir tanto la interfaz web como los endpoints `/api/*`, debe desplegarse como **Web Service** (no como *Static Site*):

- **Build Command**: `npm install && npm run build`
- **Start Command**: `NODE_ENV=production npm start`
- **Health Check Path**: `/api/health`

### Variables de entorno
- `PORT`: puerto HTTP de escucha (por defecto `3000`).
- `NODE_ENV`: establecer en `production` al servir desde `dist/`.

> **Nota sobre persistencia**: los datos se guardan en `data/juegolimpio.json`. En alojamientos con sistema de archivos efímero, monta un disco persistente en `/data` si deseas conservar expedientes entre reinicios.

---

## Estructura del proyecto

```text
├── public/                 # Iconos PWA, manifest assets y robots.txt
├── src/
│   ├── components/         # Shell, QrShareCard, GpsCapture, Mascot, PWAInstallButton
│   ├── hooks/              # Hook de instalación PWA y estado de conexión
│   ├── pages/              # Vistas de reporte, protocolos, Mi Club, seguimiento y legal
│   ├── api.js              # Cliente HTTP tipado para /api/*
│   ├── App.tsx             # Enrutador principal
│   ├── AppContext.jsx      # Estado global del perfil/rol activo
│   └── index.css           # Estilos responsivos e impresión (@media print)
├── server.ts               # Servidor Express + API REST + servido SPA
├── vite.config.ts          # Configuración Vite, Tailwind y VitePWA
└── index.html              # Metadatos SEO, OpenGraph, JSON-LD y fuentes
```

## Endpoints principales de la API

- `GET /api/health` — Estado del servicio.
- `GET /api/incidentes` · `POST /api/incidentes` — Listado y creación de reportes.
- `GET /api/incidentes/:id` · `PATCH /api/incidentes/:id` — Detalle, testigos y actualización de estado/resolución.
- `GET /api/seguimiento/:codigo` — Consulta pública segura del estado de un expediente.
- `POST /api/incidentes/:id/testigos` · `GET /api/testigos/:id` · `POST /api/testigos/:id/declaracion` — Gestión privada de testigos.
- `GET /api/club` · `PATCH /api/club` — Resumen y configuración del club o centro.
- `POST /api/evaluaciones` · `GET /api/evaluaciones/ultima` — Termómetro de Inclusión.
- `GET /api/capsulas` · `POST /api/capsulas/completar` — Registro de cápsulas formativas.
- `GET /api/pactos` · `POST /api/pactos` — Firmas del Pacto de Convivencia de Grada.
- `GET /api/observatorio` — Métricas agregadas y anónimas por zona y categoría.

---

## Nota legal

El contenido normativo incluido en la aplicación tiene carácter orientativo y no sustituye la revisión ni validación por asesoría jurídica especializada en protección de menores y derecho deportivo.
