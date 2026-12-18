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

El Worker comprueba al recibir una visita si corresponde actualizar las fuentes según la fecha de Lima. La portada selecciona entre las noticias que ya tienen redacción editorial, incluso mientras se consultan las fuentes en segundo plano. La lógica de lectura y selección está en [src/feed.ts](src/feed.ts).

### Requisitos y trámites

Cada una de las [27 guías](src/guides.json) enlaza a su fuente principal, que puede ser la página de un trámite, una convocatoria, un comunicado o una norma. Por ejemplo, la guía del bono preventivo por El Niño enlaza al [Decreto de Urgencia 021-2026 en El Peruano](https://busquedas.elperuano.pe/dispositivo/NL/2582038-4), la de Beca 18 a [Pronabec](https://www.pronabec.gob.pe/Beca-18/) y la de clasificación socioeconómica al [trámite oficial del Sisfoh](https://www.gob.pe/445).

Los pasos y requisitos de cada guía se actualizan editando el catálogo. En la web puedes abrir el enlace principal con el botón **Ver fuente oficial**.

Las guías tienen URL propia en `/guias/`. Sus secciones ampliadas están en `src/editorial/guides.json`. Tras editar sus títulos o añadir guías, ejecuta `npm run share:images` para regenerar las tarjetas de redes sociales. Para añadir una noticia redactada, registra la publicación en `src/news-backup.json`, el título y el resumen en `src/news-editorial.ts` y las secciones de detalle en `src/editorial/news.json`, usando el mismo ID oficial. El mapa del sitio incluye las guías y las notas con redacción de Infobono.

El comando `npm run build` exige un mínimo de 1.000 palabras en los párrafos y pasos de cada guía y noticia publicada. Las explicaciones de referencia se definen en `src/editorial/contextos.json` y su selección por página está en `src/editorial/context-by-page.json`.

## Desarrollo

```sh
npm ci
npm run dev -- --background
npm run astro -- dev status
npm run astro -- dev stop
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
