# Infobono

Portal independiente para consultar bonos, becas y programas sociales del Perú. Las entidades responsables confirman el acceso y los plazos de cada beneficio.

[Sitio oficial de Infobono](https://infobono.com/)

## Fuentes

### Noticias

El servidor consulta las secciones de noticias en Gob.pe para detectar novedades sobre bonos, pagos, becas y convocatorias. Cada tarjeta publicada apunta a un artículo de Infobono que enlaza al comunicado original.

- [Midis](https://www.gob.pe/institucion/midis/noticias)
- [Juntos](https://www.gob.pe/institucion/juntos/noticias)
- [Vivienda](https://www.gob.pe/institucion/vivienda/noticias)
- [Pronabec](https://www.gob.pe/institucion/pronabec/noticias)
- [Pensión 65](https://www.gob.pe/institucion/pension65/noticias)
- [ONP](https://www.gob.pe/institucion/onp/noticias)
- [Contigo](https://www.gob.pe/institucion/contigo/noticias)
- [Minem](https://www.gob.pe/institucion/minem/noticias)

El Worker comprueba al recibir una visita si corresponde actualizar las fuentes según la fecha de Lima. La portada selecciona entre las noticias publicadas en D1 mientras se consultan las fuentes en segundo plano. La lógica de selección está en [src/feed.ts](src/feed.ts).

### Requisitos y trámites

Cada guía enlaza a su fuente principal, que puede ser la página de un trámite, una convocatoria, un comunicado o una norma. Por ejemplo, la guía del bono preventivo por El Niño enlaza al [Decreto de Urgencia 021-2026 en El Peruano](https://busquedas.elperuano.pe/dispositivo/NL/2582038-4), la de Beca 18 a [Pronabec](https://www.pronabec.gob.pe/Beca-18/) y la de clasificación socioeconómica al [trámite oficial del Sisfoh](https://www.gob.pe/445).

## Contenido en D1

La base `infobono`, vinculada como `DB`, contiene las guías en `guides`, las noticias en `news_articles` y las redirecciones históricas en `news_aliases`. La portada, el buscador, los detalles, los enlaces cortos y el mapa del sitio usan esas tablas. El HTML de cada publicación sale renderizado del servidor, con su URL canónica y los metadatos para compartir.

Para editar una publicación, actualiza su registro en D1. El cuerpo de `sections` se guarda como una lista JSON de secciones con `heading` y `paragraphs`. Conserva los identificadores y códigos cortos al editar. Los datos en caché se revisan en segundo plano tras cinco minutos de antigüedad cuando llega una visita. La caché puede conservar la última versión disponible durante un día ante fallos de lectura de D1.

El catálogo inicial en el repositorio permite reproducir la carga. El script `scripts/editorial-seed.mjs` valida las 1.000 palabras del cuerpo y genera inserciones que preservan las filas existentes. `npm run share:images` genera las tarjetas para compartir a partir del catálogo de guías del repositorio.

## Desarrollo

```sh
npm ci
npm run dev -- --background
npm run astro -- dev status
npm run astro -- dev stop
```

Para cargar el catálogo inicial en una instancia local de D1, prepara y aplica estas migraciones desde el directorio del proyecto:

```sh
editorial_migrations="$(mktemp -d)"
cp migrations/0001_editorial.sql "$editorial_migrations/"
cp migrations/0003_infographics.sql "$editorial_migrations/"
cp migrations/0004_infographic_covers.sql "$editorial_migrations/"
cp migrations/0005_news_pending.sql "$editorial_migrations/"
cp migrations/0006_news_flyer_retries.sql "$editorial_migrations/"
node scripts/editorial-seed.mjs > "$editorial_migrations/0002_contenido_inicial.sql"
npx cf d1 migrations apply 025622dc-02f4-4c5b-9b03-ade76f7ec8c4 --dir "$editorial_migrations" --local
```

Para compilar y previsualizar el Worker localmente:

```sh
npm run build
npm start
```

## Despliegue en Cloudflare Workers

En **Settings → Builds** del Worker `infobono` se usan estos comandos:

| Campo | Comando |
| --- | --- |
| Build command | `npx cf build` |
| Deploy command | `npx cf deploy --prebuilt` |

La compilación genera `.cloudflare/output/v1/`. Para validar el despliegue localmente sin publicar, ejecuta `npx cf deploy --prebuilt --dry-run` después del build.

## Espacios para AdSense

Los espacios están definidos en `src/components/AdPlacement.astro` y se usan en la portada, los índices y la lectura de artículos. Para revisar sus dimensiones en desarrollo, inicia Astro con `PUBLIC_AD_PREVIEW=true`. En producción los espacios quedan inactivos hasta que se configuren los bloques de la cuenta de AdSense.

La ubicación deja espacio entre anuncios y filtros, pestañas, enlaces, paginación y botones de fuentes o de compartir. Los espacios empotrados reservan altura en escritorio y móvil. La búsqueda por perfil, los resultados sin contenido y las páginas utilitarias quedan fuera de estos espacios. Las páginas con perfil usan una política de referencia que evita compartir la URL filtrada al seguir enlaces.

Al habilitar anuncios, conserva la separación y usa bloques manuales identificados como «Publicidad». Aplica el código de editor, las comprobaciones del dominio y la configuración de privacidad y consentimiento que correspondan antes de activar la carga. [Políticas de ubicación de Google AdSense](https://support.google.com/adsense/answer/1346295)

## Automatización editorial

- **Noticias diarias** consulta Gob.pe a las 7:19 a. m., hora de Lima. Apify ayuda a detectar publicaciones oficiales y se detiene si la ejecución alcanza su límite de USD 0,05. Se aplica una ventana de 15 días y se excluyen notas duplicadas por su enlace o por similitud con títulos recientes.
- **Revisión de guías** se ejecuta los lunes y jueves a las 8:37 a. m., hora de Lima. Prioriza guías faltantes y revisa las del catálogo editorial que tengan al menos 30 días desde su última revisión. Los temas y sus fuentes autorizadas están en `src/editorial/publication.mjs`.

El mismo Action revisa a las 12:30 p. m. de Lima los pendientes de la mañana y de días anteriores. La tabla privada `news_pending` en D1 guarda fuentes, borrador disponible, hallazgos y número de intentos. El Worker crea la tabla en el primer acceso editorial autorizado. Cada tema dispone de una revisión inicial y hasta tres recuperaciones, máximo una por día de Lima dentro de los tres días siguientes a la primera revisión. La primera recuperación puede ser el mismo día a las 12:30. Los intentos anteriores cuentan. Dejar un tema sin revisar por falta de cupo no consume intentos. Las correcciones internas de un borrador cuentan como parte de la misma revisión. Los temas publicados, agotados o fuera de la ventana de 15 días salen de la cola. Se conserva el identificador del tema agotado para evitar su reingreso. Para dar prioridad a los que llevan más tiempo esperando, el segundo turno los ordena por última revisión.

La revisión del mediodía busca comunicados de apoyo en Gob.pe, con hasta cinco consultas de Apify compartidas por tema y un máximo de USD 0,05 por ejecución. Los temas con problemas de formato o extensión tienen prioridad. La consulta identifica el sector, la entidad, el programa y la región. Nunca deduce un monto solo porque se mencione El Niño. Se vuelven a leer los artículos originales y los antecedentes guardados antes de redactar. Se permiten hasta dos comunicados oficiales complementarios del último año, atribuidos por fecha y entidad. La noticia principal mantiene la ventana de 15 días. En GitHub selecciona `nuevas` o `pendientes` para probar cada turno. La simulación conserva los registros pendientes.

Noticias diarias revisa hasta 12 temas distintos por turno y publica en D1 todos los aprobados. El comando `npm run editorial:noticias -- --max-corrections=3` usa las instrucciones de `.agents/skills/infobono-noticias/SKILL.md` con Agnes 3.0 Flash. Ante fallos técnicos puede recurrir a 2.5 Flash. El código normaliza campos, agrupa párrafos y redistribuye frases completas antes de la revisión de Agnes. Cada corrección vuelve a pasar los controles de formato, extensión obligatoria de 1000 a 1600 palabras, cifras y evidencia. GitHub agrupa las decisiones por resultado y detalla los reintentos por tema.

El comando requiere la identidad OIDC del workflow. El horario automático activa `--publish`. Al iniciarlo desde GitHub, la publicación es opcional y la simulación es el modo predeterminado. El workflow de guías trabaja una guía por ejecución.

La publicación de noticias admite los últimos 15 días calendario, incluido el día actual en Lima. Esa misma ventana se aplica al regenerar sus láminas. Las noticias anteriores siguen disponibles en el archivo. El workflow de guías usa 30 días desde la última revisión para volver a trabajar el texto de una guía existente; el catálogo completo de guías se puede regenerar sin ese plazo.

GitHub usa los secretos `AGNES_API_KEY` y `APIFY_TOKEN`. El Worker autentica las dos tareas mediante OpenID Connect, vinculado al ID del repositorio, el archivo del workflow y la rama `main`. Los tokens de servicios externos se mantienen fuera del sitio público. En repositorios públicos, GitHub puede desactivar las programaciones tras 60 días sin actividad. [Documentación de GitHub Actions](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows#schedule)

## Infografías para TikTok

Las noticias y guías se abren y se comparten con enlaces cortos como `/n/vxoq` y `/g/e3`. El botón «Infografías para TikTok» añade `/media` al enlace de la publicación. Las URLs largas también siguen disponibles y su sufijo `/media` redirige al destino correspondiente. Cada PNG vertical de 1080 × 1920 se genera a partir del texto publicado y su fuente. Las ilustraciones temáticas de `public/media/` fueron creadas con Agnes. El PNG se descarga desde el navegador y puede compartirse directamente en dispositivos compatibles.

La portada de la noticia, las tarjetas y la vista previa social priorizan la imagen de la publicación original. El lector comprueba los metadatos y la foto principal del artículo antes de guardar su URL en D1. Solo acepta imágenes accesibles del medio correspondiente. Si ninguna funciona, se utiliza la ilustración de la infografía cuando está disponible y, en su defecto, el arte temático del sitio. Las ilustraciones interiores son independientes de la portada.

Cada noticia y guía ofrece cuatro infografías descargables con miniaturas para elegir. En las noticias, Agnes revisa si la foto oficial aporta una escena pertinente. Si la imagen es un cartel, un logo o un aviso dominado por texto, se genera una ilustración específica y se identifica como ilustrativa. Si el generador no está disponible, se usa el arte temático del sitio. La composición responde al contenido de cada lámina, por ejemplo con una comparación de fechas, una línea de tiempo, un gráfico de cobros o una ruta de trámites. Las guías incluyen requisitos y pasos, y destacan los montos cuando el propio subtítulo de la guía los indica.

Al terminar cada lote con publicaciones, «Noticias diarias» envía las rutas cortas de los artículos recién publicados a «Regenerar infografías». Sin altas y en simulaciones no se inicia la generación. Un fallo gráfico deja publicado el texto. «Revisión de guías» y «Regenerar infografías» instalan Impeccable. Agnes elige cuatro composiciones a partir del contenido aprobado y revisa la serie en una segunda pasada. Tras el primer intento, se reintenta hasta tres veces, con esperas de 5, 15 y 45 segundos. D1 reserva un único turno posterior por noticia en `news_flyer_retries`. Se revisan a las 10:30 de Lima las pendientes del lote de las 7:19 y a las 15:30 las del lote de las 12:30. Si una publicación llega tarde, usa el siguiente turno disponible. Solo se reclaman series sin plan guardado. Si el turno está vacío, se omiten Chromium, Impeccable y Agnes. Tras agotar ese turno queda disponible la regeneración manual. Chromium comprueba que el texto está completo, sin superposiciones y dentro de la zona segura. Los PNG quedan en **Artifacts**.

La ejecución manual de «Regenerar infografías» procesa todas las guías y las noticias de los últimos 15 días, o un catálogo por separado. La opción de publicación guarda las selecciones aprobadas en D1 y las muestra en `/media`. Si una pieza no supera la revisión, conserva sus láminas disponibles y puede reintentarse con «Procesar solo contenidos que todavía necesitan láminas». En `/media`, «Mostrar zona segura» dibuja la guía de TikTok sobre la vista previa y «Leer las láminas en texto» ofrece el contenido como texto ampliable.

En cada PNG de 1080 px de ancho, el cuerpo tiene un mínimo de 54 px, equivalente a 18 px cuando se muestra a 360 px de ancho. La fuente, la fecha y el número de lámina tienen un mínimo de 42 px. La imagen cede espacio al titular y los datos se distribuyen en cuatro láminas con frases completas. Chromium comprueba estos tamaños, los márgenes y las superposiciones antes de exportar.

El archivo `public/media/infobono-cierre.png` es la última diapositiva y muestra una vista imaginada de Lima al atardecer. Se puede descargar desde cualquier página de infografías.
