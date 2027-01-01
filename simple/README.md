# At Scale — Randy S Riverol Arévalo (Simple / Static Edition)

**Working directory:** `/home/randy/Projects/Blood/A-Escala/simple/`  
**Build output (deployable static site):** `/home/randy/Projects/Blood/A-Escala/simple/dist/`  
**Local preview URL:** `http://127.0.0.1:4331/`

> Portfolio web estático de **Randy S Riverol Arévalo** (*Software, AI & 3D worlds*). Zero dependencias de runtime (HTML, CSS, Vanilla JS y dos shaders WebGL ligeros). Presenta **33 proyectos** organizados en **28 secciones verticales** (Hero + 5 portadas + 19 proyectos individuales + 2 carriles horizontales infinitos de ArchViz + Contacto).

---

## 1. Cómo compilar y levantar en local

En este entorno está instalado **Deno 2** (`/usr/bin/deno`) y **Python 3** (`/usr/bin/python3` con `Pillow` y soporte para WebP y AVIF). `build.mjs` usa `node:fs` estándar y corre directamente con Deno (o con Node si está instalado):

```bash
cd /home/randy/Projects/Blood/A-Escala/simple

# Compilar src/ + public/ -> dist/
deno run --allow-all build.mjs
# (alternativa si hay node: node build.mjs)

# Servir dist/ en local
python3 -m http.server 4331 --bind 127.0.0.1 --directory dist
```

### Prueba 3G de todo el sitio en WebP

Genera [la variante local](http://127.0.0.1:4331/webp/) con `deno run --allow-all build.mjs --webp`. Repite este comando al cambiar los originales. El resultado en `dist/webp/` es autónomo. Para publicar solo la versión principal, excluye esa carpeta de la copia a `Randy/`.

La entrada precarga DM Sans y el retrato antes de solicitar la lente. `src/intro.js` se incrusta en la cabecera durante la compilación WebP. Mantiene el fondo negro hasta que la fuente y el retrato estén listos y activa una sola entrada de fundido y zoom. La lente queda fuera de la espera. Si falla una descarga, la página se muestra con lo disponible y hay un límite de 15 segundos para solicitudes bloqueadas. Se respetan los enlaces directos y el movimiento reducido. Comprueba la entrada con `node qa/intro.mjs`.

`prepare-webp.py` genera un único WebP por ilustración desde el PNG, calidad 82 y método 6, con un máximo de 1440 px por lado y 1080 px para el retrato. Es compresión con pérdida. Las fotos y capturas conservan el WebP original. El globo usa texturas 2K.

`src/webp.js` mantiene una sola descarga de imágenes en curso. Continúa aunque no haya desplazamiento. Da prioridad a la sección visible, anticipa las cercanas según la dirección del movimiento y completa las demás ilustraciones, capturas y texturas. Las fotos se descargan únicamente al abrir su galería, empezando por la actual y sus vecinas. Cuando se cierra, cancela la solicitud pendiente y sigue con el sitio. Las respuestas completadas se conservan en memoria durante la visita.

Con el servidor local activo ejecuta `node qa/hero.mjs` y `node qa/webp.mjs` para simular 3G, `node qa/queue.mjs` para verificar la cola y las cancelaciones y `node qa/mobile.mjs http://127.0.0.1:4331/webp/` para comprobar el desplazamiento.

### Prueba de galerías ArchViz

Al abrir una galería se descarga directamente la foto WebP original de `photos/`. Cuando se decodifica, se precargan las dos vecinas. La portada, los renders y las capturas conservan la carga progresiva. Se siguen generando las variantes de las fotos para comparar los dos modos.

- [WebP directo](http://127.0.0.1:4331/?gallery=webp#A01) es el modo predeterminado.
- [Carga progresiva](http://127.0.0.1:4331/?gallery=progressive#A01) permite comparar con los tres niveles.
- Con el servidor local activo, `node qa/gallery.mjs` mide el tiempo hasta la primera foto a resolución completa y verifica las solicitudes de red.

### Actualizar imágenes

Después de sustituir una fuente, ejecuta la compilación desde `A-Escala/simple/`. Necesitas Python 3, Pillow con WebP y AVIF, y Deno o Node.

```bash
# Regenerar los niveles que falten o cuyas fuentes hayan cambiado
deno run --allow-all build.mjs

# Forzar los tres niveles de una ilustración aunque el contenido sea idéntico
deno run --allow-all build.mjs --force-image art/C05.png

# Comando equivalente con Node
node build.mjs --force-image art/C05.png
```

| Fuente | Miniatura | Media | Alta |
|---|---|---|---|
| `art/*.png` | WebP 96 px | AVIF 520 px | AVIF hasta 1440 px |
| `public/photos/*.webp` y `public/screens/*.webp` | WebP 96 px | AVIF 520 px | WebP original |

Los tamaños indican el lado mayor. Se conservan las proporciones y el canal alfa y se evita ampliar los originales. Para la lente se usa `art/P00_alpha.png`.

`build.mjs` ejecuta `prepare-levels.py` y compara las huellas del contenido de las fuentes y del generador con `dist/levels/manifest.json`. La primera compilación crea todas las versiones. Las siguientes reutilizan las que siguen vigentes y muestran cuántas se regeneraron. Puedes repetir `--force-image` para varias fuentes.

Ejecuta siempre la compilación completa para actualizar también las miniaturas en `dist/index.html`, las referencias de `dist/levels.js` y sus versiones de caché. Recarga la página y comprueba la sección afectada. Evita editar `dist/` a mano. El script antiguo `prepare.sh` genera otros tamaños y no actualiza esta página.


---

## 2. Estructura del proyecto (`/home/randy/Projects/Blood/A-Escala/simple/`)

| Ruta | Propósito |
| --- | --- |
| `build.mjs` | Generador estático: construye `dist/index.html`, incrusta `public/DM.woff2` en `dist/site.css`, copia `public/` y `src/{site.js,globe.js,yt3d.js}`, y genera `dist/offline-maps.js`. |
| `src/content.mjs` | Textos reales, títulos, descripciones técnicas, `alt` y nombres de grupos (`E`: Software Vibe-Engineering, `D`: AI - Machine Learning, `A`: ArchViz · Stills, `B`: ArchViz · Tours, `C`: Games & Tutorials). |
| `src/inventory.json` | Orden de los 33 proyectos, IDs (`E01`–`C05`), URLs externas (GitHub/YouTube), conteo de fotos de galería (`count`) y lado del encuadre (`side`: `D`, `I`, `C`). |
| `src/screens.json` | Manifiesto de capturas reales multi-vista para los programas (`E01`–`E09`) y `ModelBuilder` (`D05`). |
| `src/site.css` | Estilos completos: layout sticky, coreografías de scroll (`data-fx`), máscara suave anti-cortes, guía de *shake*, previews, comparador Clay/Color con máscara alfa, galería con bolitas, barra lateral y punteros custom. |
| `src/site.js` | Motor de scroll discreto por paradas (rueda + touch con rebote), *shake-to-preview* multi-vista (auto-avance 1s + drag en bucle + cierre en móvil), carril infinito ArchViz, comparador Clay/Color al hover, galería con física y bolitas clicables, barra lateral arrastrable, cursores custom y reset al inicio en F5. |
| `src/globe.js` | Tierra 3D interactiva en WebGL (`#C02`): rotación inercial con click izquierdo, ángulo solar horizontal 360° con click derecho, antialiasing analítico en borde + mipmaps anisotrópicos y carga progresiva a texturas 4K. |
| `src/yt3d.js` | Icono 3D PBR de YouTube en WebGL (~5.8 KB, raymarching SDF con un solo contexto compartido): cuerpo *squircle* rojo brillante, triángulo blanco en relieve con AO, reflejos de estudio reales y seguimiento 3D al cursor. |
| `art/` | Renders maestros PNG (incluyendo `art/P00_alpha.png`, el lente del Hero con canal alfa transparente). |
| `public/images/` | Se publican las máscaras de silueta alfa `A01-mask.webp`–`A08-mask.webp` para el comparador Clay/Color. |
| `public/screens/` | Capturas reales de software convertidas a WebP (`E01-1.webp`…`E09-1.webp`, `D05-1.webp`). |
| `public/photos/` | Las 139 fotografías originales de los 8 proyectos de ArchViz Stills (`A01-1.webp`…`A08-18.webp`). |
| `public/earth/` | Mapas 2K (`daymap`, `nightmap`, `clouds`) para arranque rápido y mapas 4K (`*-hq.webp`, 4096×2048, Solar System Scope / NASA, CC BY 4.0) para mejora progresiva. |
| `public/cursors/` | Soft SVG cursors shared with the desktop shake and mobile tap hints. |
| `dist/` | Sitio compilado listo para desplegar. |

---

## 3. Reglas de UX e interacciones implementadas

### Portrait and chapter covers

- The D in RANDY opens `#profile`. Click or tap the background or a transparent pixel to dismiss it. Escape and the close button work too.
- The five covers precede E01 (Software), D01 (Biology), D03 (AI - Machine Learning), A01 (ArchViz) and C01 (GameDev). Both ArchViz rails share one index entry. The project IDs and direct links are unchanged.
- `prepare-levels.py` genera las imágenes de `dist/levels/` de forma incremental al compilar. Usa los PNG de `art/` (incluido `P00_alpha.png` para la lente), las fotos y las capturas de `public/`.
- `src/levels.js` prioriza la sección visible y anticipa las vecinas. Para la imagen principal visible pide media y alta en paralelo. Sustituye la imagen directamente después de decodificar una versión superior, sin esperar a la media ni hacer fundidos. Una respuesta tardía nunca reduce la calidad. En la dirección del desplazamiento anticipa la siguiente sección en alta si el navegador no indica ahorro de datos, y la segunda en media. Las miniaturas de 96 px se incluyen en el HTML salvo en las galerías. El nivel medio usa AVIF de hasta 520 px. El nivel alto usa AVIF de hasta 1440 px para las ilustraciones y el WebP original para fotos y capturas. El retrato pequeño llega al nivel medio y el ampliado al alto.
- Para comprobarlo con el servidor local activo, ejecuta `node qa/levels.mjs`. La prueba usa Chrome y el Playwright de `../web` y simula una descarga fallida.

### Navigation and interactions

- On Earth, left drag rotates the map under fixed lighting. Right drag changes the solar azimuth and stops immediately on release.
- On touchscreens, drag a still to compare, tap to open the gallery and use the side arrows to change projects. The gallery retains swipe navigation.
- Up and Down move one stop per keypress. Left and Right navigate the active rail or gallery.
- The compact mobile ruler shows the desktop chapter icons and supports taps and vertical dragging. Releasing a drag snaps to the nearest stop.

1. **Scroll unificado por paradas desde el inicio (`F5` siempre vuelve arriba):**
   - `history.scrollRestoration = 'manual'` y limpieza de hash en recarga (`reload`).
   - Paradas discretas: **Parada 0** (`RANDY` despejado) → **Parada 1** (el lente rojo con alfa transparente `P00_alpha.png` sube frente a `RANDY`) → **Parada 2..N** (`#software` hasta `#contact`).
   - **Rueda en PC:** umbral sensible (`40`) para bajar/subir con un solo giro, bloqueado estrictamente hasta completar la llegada (`620ms` + `260ms`) y sin parpadeos en micro-toques.
   - **Móvil.** El navegador desplaza la página con el dedo. Los marcadores de CSS Scroll Snap fijan las 29 paradas, incluida la lente a 72,5 svh. Al soltar, un gesto vertical de más del 18 % del alto o con velocidad media superior a 0,45 px/ms avanza o retrocede una parada. El resto vuelve a la parada más próxima al inicio del gesto. Con movimiento reducido se mantiene el desplazamiento libre.
   - **Rendimiento.** `src/site.js` mide la geometría al inicio y cuando cambia el tamaño. Durante el recorrido actualiza la sección actual y las dos vecinas. En móvil, `src/site.css` pausa las animaciones repetitivas distantes y retrasa las máscaras y el icono de vídeo. `src/yt3d.js` omite el contexto WebGL del botón en equipos táctiles con icono estático.
   - **Pruebas.** Con el servidor activo ejecuta `node qa/mobile.mjs` para comprobar gestos, paradas, vistas previas, galería, rotación y movimiento reducido. Para medir únicamente cuatro gestos en una copia local usa `node qa/mobile.mjs http://127.0.0.1:4331/ --benchmark`. Chrome emula un móvil de 390 × 844 px con densidad 3x y CPU ralentizada 4x.
2. **Barra lateral (`.ruler`) y sin scrollbar nativo:**
   - Scrollbar nativo oculto.
   - Iconos de capítulo al doble de tamaño (`25×25px` en `28×28px`), sin raya al lado del icono, alineados en una sola columna vertical. Click salta a la sección y drag vertical hace scroll continuo.
3. **Previews reales de programas (`E01`–`E09` + `D05` ModelBuilder únicamente):**
   - **Desktop:** se abren agitando el mouse (*shake*) con efecto de apertura iris desde el cursor. La guía animada de *shake* permanece siempre visible debajo de cada elemento compatible (`bottom: -1.5%`) para señalar cuáles tienen preview.
   - **Multi-vista (`E01`, `E02`, `E03`, `E04`, `E08`):** avance automático cada **1 segundo** en bucle, drag horizontal en bucle y puntos clicables.
   - **Móvil/táctil:** guía animada de pulsación; se abre tocando la imagen y se cierra tocando fuera o haciendo scroll.
4. **ArchViz Stills (`A01`–`A08`) y Tours (`B01`–`B06`):**
   - Carriles horizontales con **bucle infinito real** (clonado de extremos + salto invisible) y flechas solo-icono (`‹` / `›`) a los laterales de la imagen (sin texto ni contador).
   - En Stills (`A01`–`A08`), la línea roja Clay/Color sigue el mouse al hover (sin cartel), está enmascarada con `A0x-mask.webp` para no salirse de la silueta del render, regresa suavemente al centro tras **1 segundo** al salir el mouse, y **click en la imagen abre la galería**.
5. **Galería (`#viewer`):**
   - Apertura y cierre animados, drag horizontal con inercia sin rebote al avanzar (rebote elástico solo al volver si no alcanza el umbral).
   - Indicador de **bolitas clicables** (`.viewer-dots`) en desktop y móvil. En móvil no hay botones UI; en ambos modos, tocar/clicar fuera de la imagen cierra la galería.
6. **Videos con icono 3D WebGL de YouTube (`B01`–`B06`, `C01`, `C03`, `C04`, `C05`):**
   - Al hacer hover sobre la imagen crece el icono 3D PBR de YouTube rotando hacia el puntero. El cursor solo cambia a la manito de click directamente encima del icono 3D.
7. **Tierra 3D (`#C02`):**
   - Sin botón de pausa. Click izquierdo + drag rota con inercia; click derecho + drag mueve el Sol solo en horizontal (azimut 360°, inclinación axial realista fija). Mejora progresiva a texturas 4K al entrar en la sección.
8. **Punteros personalizados (solo desktop `hover: hover` + `pointer: fine`):**
   - Flecha (`default`, `32×36px`), mano Soft (`pointer`, `36×40px`), cápsula horizontal (`drag`) sobre Tierra, galería y previews multi-vista, y vertical (`vdrag`) sobre `.ruler`. Selección de texto y arrastre nativo desactivados globalmente.
9. **Etiquetas y créditos:**
   - Grupo `D` se llama **AI - Machine Learning**; solo `D01` (`Thesis / Bio & AI`) y `D02` (`Bio & AI`) llevan etiqueta Bio. Sin referencias a ZorinOS (entorno actual: **Arch Linux / GNOME**). Nombre completo **Randy S Riverol Arévalo.** en Hero y Contacto.

---

## 4. Dónde vive el contenido real (fuentes, fichas y repositorios)

### Documentación y fuentes dentro de `A-Escala`
- **Guion y dirección original:** `/home/randy/Projects/Blood/A-Escala/Guion.md`
- **Inventario maestro:** `/home/randy/Projects/Blood/A-Escala/Preproduccion/Inventario.json`
- **Fichas individuales (`A01.md`–`E09.md`):** `/home/randy/Projects/Blood/A-Escala/Preproduccion/Fichas/`
- **READMEs de repositorios archivados:** `/home/randy/Projects/Blood/A-Escala/Preproduccion/Fuentes/repos/`
- **Capturas originales de Linux, IA, ArchViz y miniaturas:**
  - Linux: `/home/randy/Projects/Blood/A-Escala/Preproduccion/Fuentes/linux/`
  - IA: `/home/randy/Projects/Blood/A-Escala/Preproduccion/Fuentes/ai/`
  - ArchViz (139 fotos): `/home/randy/Projects/Blood/A-Escala/Preproduccion/Fuentes/archviz/`
  - Miniaturas de videos: `/home/randy/Projects/Blood/A-Escala/Preproduccion/Fuentes/thumbs/`

### Repositorios locales en `/home/randy/Projects/Blood/` y remotos (GitHub / YouTube)

| ID | Proyecto | Repo local (si existe en workspace) | Enlace público / origen |
| --- | --- | --- | --- |
| `E01` | Randy Desktop (Arch Linux + GNOME 51) | — (`Fuentes/repos/randy-desktop.md`) | https://github.com/Maxdesigna7x/randy-desktop |
| `E02` | OpenXplorer | `/home/randy/Projects/Blood/OpenXplorer-Zero/` | https://github.com/Maxdesigna7x/OpenXplorer |
| `E03` | Mission Center Zero | `/home/randy/Projects/Blood/Mission-Center-Zero/` | https://github.com/Maxdesigna7x/Mission-Center-Zero |
| `E04` | MD | `/home/randy/Projects/Blood/MD/` | https://github.com/Maxdesigna7x/MD |
| `E05` | Lights | — (`Fuentes/repos/Lights.md`) | https://github.com/Maxdesigna7x/Lights |
| `E06` | Calculator | `/home/randy/Projects/Blood/calculadora/` | https://github.com/Maxdesigna7x/calculadora |
| `E08` | CompressO Zero | `/home/randy/Projects/Blood/CompressO-Zero/` | https://github.com/Maxdesigna7x/CompressO-Zero |
| `E09` | XDM Adwaita | `/home/randy/Projects/Blood/xdm-adwaita/` | https://github.com/Maxdesigna7x/xdm-adwaita |
| `E07` | Terminal Zero | `/home/randy/Projects/Blood/Terminal-Zero/` | https://github.com/Maxdesigna7x/Terminal-Zero |
| `D01` | Vydra (Tesis · Bio & AI) | — (`Fuentes/repos/Vydra.md`) | https://github.com/Maxdesigna7x/Vydra |
| `D02` | CRISP U-Net (Bio & AI) | — (`Fuentes/repos/CRISP-Unet-Seq2Mask.md`) | Repositorio privado (abre modal `#study`) |
| `D03` | Plate recognition (AI) | — (`Fuentes/repos/End-to-End-License-Plate-Recognition-Pipeline.md`) | https://github.com/Maxdesigna7x/End-to-End-License-Plate-Recognition-Pipeline |
| `D04` | Sign language (AI) | — (`Fuentes/repos/Sign-Language-Recognition-with-Contrastive-Embeddings.md`) | https://github.com/Maxdesigna7x/Sign-Language-Recognition-with-Contrastive-Embeddings |
| `D05` | ModelBuilder (AI) | — (`Fuentes/repos/Model_Builder.md`) | https://github.com/Maxdesigna7x/Model_Builder |
| `A01`–`A08` | ArchViz · Stills (8 proyectos, 139 fotos) | `/home/randy/Projects/Blood/A-Escala/Preproduccion/Fuentes/archviz/` | Galería local (`public/photos/`) |
| `B01`–`B06` | ArchViz · Tours (6 recorridos) | — (`Fuentes/thumbs/`) | Videos de YouTube en `src/inventory.json` |
| `C01`–`C05` | Games & Tutorials (Unity Reel, Earth, Dynamic Shader & GI, Unity City, F-22 Flight Simulator) | — (`Fuentes/thumbs/`) | Videos de YouTube en `src/inventory.json` |
| CV / Perfil | Randy S Riverol Arévalo | `/home/randy/Projects/Blood/Randy_CV.github.io/` | https://maxdesigna7x.github.io/Randy_CV.github.io/ · https://github.com/Maxdesigna7x |

## GitHub Pages

- [Public site](https://maxdesigna7x.github.io/Randy/) · [Repository](https://github.com/Maxdesigna7x/Randy)
- The local Git working tree is `Randy/`. GitHub Pages publishes its root on every push to `main`. Keep source files, private notes and master artwork in the parent workspace.
- Rebuild from `simple/` with `deno run --allow-all build.mjs`, then copy the generated files with `cp -R dist/. Randy/`. Review `git -C Randy status --short` and remove any obsolete published assets before committing. Keep `Randy/.nojekyll` and the public README.
- A local build alone does not publish changes. Commit reviewed files and push to `origin main` from `Randy/`. Check the Pages deployment and test the public URL after each release.
