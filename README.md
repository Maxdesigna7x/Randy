# Randy · Proyecto editable de At Scale

Esta copia conserva la carpeta `simple/` correspondiente al [sitio publicado](https://maxdesigna7x.github.io/Randy/) en [e3871f1](https://github.com/Maxdesigna7x/Randy/commit/e3871f1). Para recuperar el proyecto, descarga o clona esta copia y conserva la estructura de carpetas.

## Editar y probar la versión publicada

Instala Python 3 con Pillow compatible con WebP y AVIF, y Deno 2 o Node.js. Desde la raíz de esta copia ejecuta

```sh
cd simple
deno run --allow-all build.mjs --webp
python3 -m http.server 4331 --bind 127.0.0.1 --directory dist/webp
```

Con Node.js puedes usar `node build.mjs --webp`. Abre [la vista local](http://127.0.0.1:4331/). Para ver la copia guardada sin recompilar basta con iniciar el servidor.

- Edita textos e interacciones en [src](simple/src/), y los 49 PNG maestros en [art](simple/art/).
- [public](simple/public/) contiene los recursos de la web, incluidas las 139 fotos de galería en WebP. [variants](simple/variants/) conserva alternativas y archivos de diseño.
- [dist/webp](simple/dist/webp/) es el resultado de la versión publicada. El comando sin `--webp` genera la versión progresiva anterior.
- [Randy](simple/Randy/) conserva una copia plana de los archivos publicados. Su historial Git sigue en la rama `main` del repositorio de la web.
- [qa](simple/qa/) contiene pruebas y capturas. Las pruebas de navegador usan Chrome y Playwright Core desde la carpeta externa `web/node_modules`. Esa dependencia y los proyectos externos enlazados en las notas no forman parte de `simple/`.

## Publicar cambios

Usa un clon separado de [Randy](https://github.com/Maxdesigna7x/Randy) en la rama `main`. Para actualizar la web copia el contenido de `simple/dist/webp/` a la raíz de ese clon, conserva `.nojekyll` y el README público, revisa los cambios y publica el commit. Guarda también las fuentes actualizadas en la copia editable. El ZIP antiguo y las instrucciones históricas de [simple/README.md](simple/README.md) corresponden a distintas etapas del proyecto.
