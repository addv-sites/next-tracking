# Acceso a la consola Wialon desde el botón "Login"

## Contexto

El login de la plataforma de rastreo ya no es propio: lo provee un tercero,
Wialon/Gurtam, en `https://wialontest.com/?lang=es`. El requisito del negocio
fue que el usuario no perciba que sale de `nextracking.com.mx` al iniciar
sesión.

Restricciones del proyecto, confirmadas antes de diseñar la solución:

- Sitio 100% estático, hosteado en **GitHub Pages**, desplegado solo vía
  **GitHub Actions** (`.github/workflows/deploy.yml`). Sin servidor propio.
- **Sin APIs ni backend propios** para intermediar el login (se descartó
  token-handoff vía API de Wialon, proxy inverso, Cloudflare Worker, etc.).
- La única vía viable: abrir el link real en una **ventana emergente**
  (`window.open`) manipulando solo lo que el navegador permite desde JS de
  cliente.

## Investigación: qué sí y qué no se puede ocultar

Verificado en vivo (navegación directa + `window.open` desde un tab de
prueba) antes de implementar nada:

| Pregunta | Resultado |
|---|---|
| ¿El link carga directo sin bloqueos? | Sí — es la pantalla real de login de Wialon/Gurtam, top-level, sin CORS ni framing issues (no se usa iframe). |
| ¿Se puede abrir sin tabs, sin barra de marcadores, sin menú? | Sí, con `window.open(url, name, 'toolbar=no,location=no,menubar=no,...')`. |
| ¿Se puede ocultar el dominio al 100%? | **No.** Chrome/Edge igual muestran el hostname en una franja mínima no editable; Firefox ignora `location=no` por completo desde hace años. Es protección anti-phishing del navegador, no una limitación de código — ningún truco de JS la evade. |
| ¿Se puede saber desde nextracking cuándo el usuario terminó de loguearse? | No directamente (el popup es de otro origen, no se puede leer su URL/contenido por CORS). Solo se puede detectar que el usuario **cerró** la ventana (`popup.closed`), no que inició sesión con éxito. |

Conclusión: se puede minimizar el chrome del navegador al máximo que cada
motor permite, pero no eliminar por completo el indicador de origen. Se
diseñaron 6 variantes del mismo mecanismo (tamaño/posición/comportamiento del
popup) y se compararon visualmente antes de elegir. De esas 6, se
implementaron las opciones **4** (popup casi pantalla completa) y **6**
(fallback si el navegador bloquea el popup).

## Qué se implementó

**`src/modules/loginModal.js`**

- `openWialonPopup()` abre `https://wialontest.com/?lang=es` en una ventana
  de ~95% del ancho y ~90% del alto de la pantalla, centrada, sin
  `toolbar`/`menubar`/`location`/`status` — la franja de dominio que el
  navegador insiste en mostrar queda proporcionalmente mínima.
- Si `window.open` devuelve `null`/`undefined` (bloqueador de popups activo),
  cae a navegación en la misma pestaña (`window.location.href`) — el usuario
  nunca se queda sin poder entrar.
- El popup debe abrirse **síncronamente** dentro del handler de clic; no se
  puede anteponer lógica async o el bloqueador de popups lo mata.

**`index.html`**

- El modal de login dejó de simular un formulario de usuario/contraseña (no
  había backend que recibiera esos datos — guardarlos sin usarlos era un
  antipatrón). Ahora es un *launcher*: un solo botón "Abrir consola de
  rastreo" que dispara el popup. Las credenciales reales se capturan en la
  página de Wialon, nunca en nextracking.

## Cómo probar

```bash
npm run dev
```

Clic en "Login" (header) → "Abrir consola de rastreo". Debe abrirse una
ventana casi de pantalla completa con el login real de Wialon, y el modal de
nextracking debe cerrarse solo. Para probar el fallback, bloquea popups para
`localhost` en los ajustes del navegador y repite el clic: debe navegar la
misma pestaña al link real en vez de quedarse sin reaccionar.

## Pendiente / advertencias para quien continúe esto

- **Confirmar en el contrato/ToS de Wialon** que empaquetar su login de esta
  forma está permitido antes de considerarlo definitivo.
- Ninguna variante oculta el dominio al 100% en todos los navegadores —
  asumir que siempre quedará visible una franja mínima con el hostname en
  Chrome/Edge, y la barra completa en Firefox.
- Si en el futuro se habilita un backend (aunque sea serverless), la opción
  más sólida pasa a ser un *token handoff* contra la API de Wialon
  (`token_login`) o un CNAME de marca blanca si el plan de Wialon lo soporta
  — ambas quedaron descartadas únicamente por la restricción actual de "solo
  GitHub Pages + GitHub Actions, sin backend".

## Nota operativa: cuenta de GitHub para el push

El repo `addv-sites/next-tracking` requiere push desde la cuenta de GitHub
con permiso de escritura. Si `git push` falla con
`Permission ... denied to addv-prototipos`, la sesión de `gh`/Credential
Manager tiene activa la cuenta equivocada. Si ya está logueada la cuenta
correcta (`gh auth status` la lista aunque esté inactiva), basta con:

```bash
gh auth switch --hostname github.com --user addv-sites
gh auth setup-git
```

Si no aparece listada, hay que loguearla primero con
`gh auth login --hostname github.com --git-protocol https --web`.
