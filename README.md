# Nextracking — Sitio corporativo

Landing page de Nextracking: rastreo satelital, telemetría y protección de flotas
en México. Sitio estático (Vite + Tailwind CSS), optimizado para SEO, CRO y
Core Web Vitals, publicado en GitHub Pages.

**Producción:** https://nextracking.com.mx/

## Stack

- [Vite](https://vitejs.dev/) — build y servidor de desarrollo.
- [Tailwind CSS](https://tailwindcss.com/) (compilado vía PostCSS, sin runtime en el navegador).
- JavaScript vanilla (sin frameworks de UI) para animaciones, modales y formularios.
- [Sharp](https://sharp.pixelplumbing.com/) para procesar y comprimir imágenes a WebP.
- Google Apps Script como backend serverless para la captura de leads.

## Desarrollo local

```bash
npm install
npm run dev        # servidor de desarrollo con hot-reload
npm run build       # build de producción en dist/
npm run preview     # sirve el build de producción localmente
```

El sitio usa `base: '/'` en `vite.config.js` (dominio propio `nextracking.com.mx`
vía GitHub Pages, con archivo `public/CNAME`).

## Estructura

```
index.html              Página principal (SEO, estructura, contenido)
src/
  main.js                Punto de entrada: importa estilos e inicializa módulos
  styles/main.css         Tailwind + animaciones de scroll-reveal
  modules/
    scrollReveal.js        Animaciones de aparición al hacer scroll (IntersectionObserver)
    loginModal.js           Botón de acceso: abre la consola Wialon en popup (ver docs/login-wialon-popup.md)
    chatWidget.js            Asistente virtual flotante (reglas simples, sin IA real)
    leadForm.js               Envío del formulario de cotización (inline y modal "Cotiza tu paquete") al backend
                               de leads, y el modal de confirmación animado tras enviar
  assets/images/            Fotografías e imagen del logo (WebP)
public/                  Archivos estáticos servidos tal cual (favicons, manifest, robots, sitemap)
apps-script/             Backend de leads (Google Apps Script) + guía de despliegue
scripts/                 Utilidades de procesamiento de imágenes (ver abajo)
.github/workflows/       Workflow de build y despliegue a GitHub Pages
desing/                  Especificación de diseño original (tokens, mockup de referencia)
```

## Variables de entorno

Copiar `.env.example` a `.env` (no se sube a git):

```
VITE_LEADS_WEBAPP_URL=   # URL /exec del Google Apps Script (ver apps-script/README.md)
OPENAI_API_KEY=          # Solo para scripts/generate-images.mjs, no se usa en producción
```

Para que el build de GitHub Actions también tenga `VITE_LEADS_WEBAPP_URL`,
agregarla como **Secret** del repositorio: *Settings → Secrets and variables →
Actions → New repository secret*.

## Captura de leads (Google Sheets + correo)

Hay dos puntos de entrada al mismo formulario de cotización — el inline de
`#contacto` y el modal "Cotiza tu paquete" que abren los botones de la
sección `#planes` (`data-open-quote`, precarga el paquete elegido) — y
ambos envían los datos al mismo Google Apps Script Web App, que los guarda
en la misma hoja de cálculo y notifica por correo a
`contacto@nextracking.com.mx`. Instrucciones de despliegue completas en
[`apps-script/README.md`](apps-script/README.md).

Al enviar cualquiera de los dos formularios se dispara un evento
`quote-sent` que abre `#quote-success-modal`: una confirmación animada
("un vehículo recorre su ruta hasta un pin y confirma con check") con
cierre automático a los 6s, botón "Entendido", clic fuera y Esc. No hay
precios fijos visibles en el sitio — las tarjetas de planes muestran
"desde $X" y dirigen siempre a cotización.

## Imágenes

- `scripts/generate-images.mjs` — genera las fotografías del sitio (requiere
  una `OPENAI_API_KEY` propia, se corre una sola vez de forma local, nunca en CI).
- `scripts/process-brand-assets.mjs` — procesa assets de marca entregados en
  PNG (logo, favicon) a WebP/PNG optimizados con fondo transparente.
- `scripts/generate-placeholders.mjs` — genera placeholders de marca mientras
  no existan las imágenes finales, para que el build nunca falle por archivos
  faltantes.

## Acceso a la consola (login)

El botón "Login" abre la consola Wialon en una ventana emergente propia —
detalle de la implementación, restricciones y limitaciones conocidas en
[`docs/login-wialon-popup.md`](docs/login-wialon-popup.md).

## Despliegue

El workflow [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml)
compila el sitio y lo publica en GitHub Pages en cada push a `main`. Requiere
que en *Settings → Pages* la fuente esté configurada como **GitHub Actions**.
