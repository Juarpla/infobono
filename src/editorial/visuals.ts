const pressPhotos: Record<string, { image: string; url: string; credit: string; alt: string }> = {
  m12fzkj2kqa: {
    image: "https://cdn.www.gob.pe/uploads/document/file/11167431/standard_1491260-huancavelica1.jpg",
    url: "https://www.gob.pe/institucion/presidencia/noticias/1491260-presidenta-fujimori-anuncia-entrega-de-bonos-viviendas-temporales-y-terrenos-a-familias-damnificadas-en-huancavelica",
    credit: "Presidencia de la República",
    alt: "Visita de la presidenta a las familias damnificadas en Ascensión, Huancavelica.",
  },
};

export function newsPhotoCredit(story: { image: string; share_code: string }) {
  return story.image ? undefined : pressPhotos[story.share_code];
}

export function newsImage(story: { image: string; share_code: string }) {
  return story.image || newsPhotoCredit(story)?.image || `/n/${story.share_code}/foto`;
}

const photos = {
  tramites:
    "Dos personas consultan cómo presentar sus documentos en una oficina de atención.",
  documentos:
    "Documentos organizados sobre una mesa, junto a un calendario y un lápiz.",
  estudio: "Un estudiante practica con un cuaderno y una computadora en casa.",
  becas:
    "Dos estudiantes revisan sus documentos en una biblioteca universitaria.",
  vivienda:
    "Dos personas recorren una calle residencial de viviendas de ladrillo.",
  alquiler: "Dos personas revisan una carpeta dentro de una vivienda vacía.",
  lluvias: "Una calle de un barrio peruano con charcos después de la lluvia.",
  familias:
    "Una familia revisa su presupuesto en casa junto a sus compras de alimentos.",
  pensiones: "Una persona mayor y una familiar revisan un calendario en casa.",
  cobro: "Una persona mayor revisa un comprobante en una ventanilla.",
  salud: "Un profesional de salud conversa con una persona en una recepción.",
  cuidado: "Dos personas conversan en casa alrededor de una mesa.",
  alimentos: "Vecinos sirven porciones de comida en una cocina comunitaria.",
  energia: "Un balón de gas junto a una cocina doméstica.",
};
type Photo = keyof typeof photos;
type PhotoPair = [Photo, Photo];

const guidePhotos: Record<string, PhotoPair> = {
  "fen-preventivo": ["lluvias", "documentos"],
  "fen-damnificados": ["lluvias", "tramites"],
  "pension-65": ["pensiones", "cobro"],
  "beca-18": ["estudio", "becas"],
  emergencia: ["alquiler", "lluvias"],
  "techo-propio": ["vivienda", "documentos"],
  juntos: ["familias", "tramites"],
  "vale-fise": ["energia", "cobro"],
  "vaso-de-leche": ["alimentos", "familias"],
  "renta-joven": ["alquiler", "documentos"],
  contigo: ["cuidado", "tramites"],
  viudez: ["pensiones", "documentos"],
  construir: ["vivienda", "tramites"],
  "buen-pagador": ["vivienda", "alquiler"],
  permanencia: ["becas", "estudio"],
  "beca-peru": ["becas", "documentos"],
  comedores: ["alimentos", "tramites"],
  "cuna-mas": ["familias", "alimentos"],
  orfandad: ["familias", "documentos"],
  lactancia: ["familias", "salud"],
  maternidad: ["salud", "familias"],
  sepelio: ["documentos", "tramites"],
  "sis-gratuito": ["salud", "tramites"],
  "sis-todos": ["salud", "documentos"],
  "cobro-contigo": ["cuidado", "cobro"],
  "consulta-sisfoh": ["documentos", "tramites"],
  "solicitud-sisfoh": ["tramites", "familias"],
};

const newsPhotos: Record<string, PhotoPair> = {
  "1474901": ["pensiones", "cobro"],
  "1482577": ["cobro", "pensiones"],
  "1483040": ["cobro", "documentos"],
  "1485066": ["becas", "estudio"],
  "1485169": ["lluvias", "documentos"],
  "1485400": ["becas", "documentos"],
  "1485439": ["lluvias", "familias"],
  "1485628": ["estudio", "becas"],
  "1485647": ["cobro", "tramites"],
  "1485833": ["lluvias", "alquiler"],
  "1486876": ["pensiones", "cuidado"],
  "1486881": ["cuidado", "pensiones"],
  "1487565": ["lluvias", "tramites"],
  "1487706": ["becas", "documentos"],
  "1488109": ["pensiones", "documentos"],
  "1488255": ["lluvias", "pensiones"],
  "1488476": ["familias", "cobro"],
  "1488758": ["alquiler", "lluvias"],
};

export function storyPhotos(
  kind: "guides" | "news",
  id: string,
  relatedGuide?: string,
) {
  const pair = (kind === "guides" ? guidePhotos : newsPhotos)[id] ??
    (relatedGuide ? guidePhotos[relatedGuide] : undefined) ?? [
      "tramites",
      "documentos",
    ];
  return pair.map((name) => ({ name, alt: photos[name] }));
}

export type StoryPhoto = ReturnType<typeof storyPhotos>[number];

const motifs = [
  {
    matches:
      /emergencia|\bdaños?\b|afectaci|\blluvia|damnificad|huaico|declaratoria|el niño/i,
    colors: ["#e4eef5", "#215879", "#c2e0ea"],
    icon: "storm",
  },
  {
    matches:
      /alquiler|arrendamiento|vivienda|predio|terreno|hogar|constru[ci]|casa|hipotecari/i,
    colors: ["#faead8", "#873e1d", "#f6cf8c"],
    icon: "home",
  },
  {
    matches:
      /calendario|cronograma|plazo|periodo|período|fecha|vencimiento|operativo/i,
    colors: ["#eee9fa", "#5e3d88", "#dac9f0"],
    icon: "calendar",
  },
  {
    matches:
      /beca|concurso|estudiante|carrera|estudio|académic|rendimiento|preselección|postula|universidad|vacante/i,
    colors: ["#e6edfa", "#2f518c", "#c2d6f5"],
    icon: "study",
  },
  {
    matches:
      /cobro|abono|pago|pensión|retiro|descuento|financia|gasto|monto|presupuesto|subsidio/i,
    colors: ["#e1f1e8", "#17644d", "#c0e8d5"],
    icon: "payment",
  },
  {
    matches:
      /\bsis\b|salud|seguro|asegurad|afiliaci|essalud|discapacidad|lactancia/i,
    colors: ["#dff2f0", "#16696b", "#b8e2db"],
    icon: "health",
  },
  {
    matches: /alimenta|comedor|ración|cocina|\bleche\b/i,
    colors: ["#fbe9e4", "#973d31", "#f5cfc2"],
    icon: "meal",
  },
  {
    matches: /cuida|parto|nacim|\bmenor\b|\bhijo|cuidador|familia/i,
    colors: ["#fae7ee", "#933e63", "#efcede"],
    icon: "care",
  },
  {
    matches: /vale|\bglp\b|\benergía|eléctric|fise|suministro|\bgas\b/i,
    colors: ["#fff1d1", "#82500f", "#f8d98d"],
    icon: "energy",
  },
  {
    matches:
      /document|expediente|constancia|registro|padrón|solicitud|trámite|certificado|comprobante|formulario/i,
    colors: ["#edf0f3", "#456077", "#d1dee8"],
    icon: "files",
  },
] as const;

export function illustrationFor(heading: string, firstParagraph: string) {
  return (
    motifs.find(({ matches }) => matches.test(heading)) ??
    motifs.find(({ matches }) => matches.test(firstParagraph)) ??
    motifs[motifs.length - 1]
  );
}
