# Infobono

Portal independiente para consultar bonos, becas y programas sociales del Perú. Las entidades responsables confirman el acceso y los plazos de cada beneficio.

[Sitio oficial de Infobono](https://infobono.com/)

## Fuentes

### Noticias

El servidor lee las secciones oficiales de noticias en Gob.pe y selecciona las notas sobre bonos, pagos, becas y convocatorias. Cada tarjeta muestra la entidad, la fecha y un enlace a la publicación original.

- [Midis](https://www.gob.pe/institucion/midis/noticias)
- [Juntos](https://www.gob.pe/institucion/juntos/noticias)
- [Vivienda](https://www.gob.pe/institucion/vivienda/noticias)
- [Pronabec](https://www.gob.pe/institucion/pronabec/noticias)
- [Pensión 65](https://www.gob.pe/institucion/pension65/noticias)
- [ONP](https://www.gob.pe/institucion/onp/noticias)
- [Contigo](https://www.gob.pe/institucion/contigo/noticias)
- [Minem](https://www.gob.pe/institucion/minem/noticias)

El Worker comprueba al recibir una visita si corresponde actualizar las noticias según la fecha de Lima. Mientras consulta las fuentes en segundo plano, muestra la edición de la caché regional de Cloudflare o la [edición de respaldo](src/news-backup.json). Si las fuentes fallan, conserva una edición previa. La lógica de lectura y selección está en [src/feed.ts](src/feed.ts).

### Requisitos y trámites

Las [27 guías](src/guides.json) son resúmenes editoriales guardados en el repositorio. Cada guía enlaza a su fuente principal, que puede ser la página de un trámite, una convocatoria, un comunicado o una norma. Por ejemplo, la guía del bono preventivo por El Niño enlaza al [Decreto de Urgencia 021-2026 en El Peruano](https://busquedas.elperuano.pe/dispositivo/NL/2582038-4), la de Beca 18 a [Pronabec](https://www.pronabec.gob.pe/Beca-18/) y la de clasificación socioeconómica al [trámite oficial del Sisfoh](https://www.gob.pe/445).

La actualización automática se aplica a las noticias. Los pasos y requisitos de cada guía se actualizan editando el catálogo. En la web puedes abrir el enlace principal con el botón **Ver fuente oficial**.

Las guías tienen URL propia en `/guias/`. Sus secciones ampliadas están en `src/editorial/guides.json`. Tras editar sus títulos o añadir guías, ejecuta `npm run share:images` para regenerar las tarjetas de redes sociales. Para añadir una noticia redactada, registra la publicación en `src/news-backup.json`, el título y el resumen en `src/news-editorial.ts` y las secciones de detalle en `src/editorial/news.json`, usando el mismo ID oficial. El mapa del sitio incluye las guías y las notas con redacción de Infobono.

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
