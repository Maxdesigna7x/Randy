# Imágenes de A-Escala/simple

Trabaja desde esta carpeta. La página usa tres niveles de calidad y carga las galerías bajo demanda.

- Edita las fuentes en `art/*.png`, `public/photos/*.webp` o `public/screens/*.webp`. La lente usa `art/P00_alpha.png`. Conserva los originales y sus transparencias.
- Después de cambiar una imagen ejecuta `deno run --allow-all build.mjs` o `node build.mjs`. La compilación llama a `prepare-levels.py`, actualiza las miniaturas incrustadas en el HTML, el manifiesto y las URL con versión. No edites `dist/` a mano.
- Para forzar una regeneración usa `deno run --allow-all build.mjs --force-image art/C05.png`, sustituyendo la ruta por la fuente deseada. El antiguo `prepare.sh` solo produce WebP de 720 y 1440 px para el flujo anterior.
- Conserva el encuadre y los tres niveles de `src/levels.js`. Comprueba en la página la imagen modificada y, si cambias la carga progresiva, ejecuta `node qa/levels.mjs` con el servidor de desarrollo activo.
- Consulta [README.md](README.md#actualizar-imágenes) para conocer formatos, requisitos y comandos.

La variante de prueba de toda la página en WebP se genera aparte con `deno run --allow-all build.mjs --webp` en `dist/webp/`. Mantén una resolución por imagen y prueba con `node qa/webp.mjs`. Excluye esta carpeta al publicar la versión principal.
