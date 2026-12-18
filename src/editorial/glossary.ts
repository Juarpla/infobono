const entries: [terms: string[], definition: string][] = [
  [
    ["clasificación socioeconómica", "CSE"],
    "Resultado del Sisfoh que clasifica al hogar como no pobre, pobre o pobre extremo.",
  ],
  [
    ["Sistema de Focalización de Hogares", "Sisfoh"],
    "Sistema que registra y clasifica la situación socioeconómica de los hogares peruanos.",
  ],
  [
    ["Unidad Local de Empadronamiento", "ULE"],
    "Oficina municipal que recibe solicitudes de clasificación socioeconómica y recoge información del hogar.",
  ],
  [
    ["ubigeo"],
    "Código que identifica un departamento, provincia y distrito. Un formulario puede pedir el del nacimiento o el de residencia.",
  ],
  [
    ["empadronamiento", "empadronado", "empadronada"],
    "Registro de las personas y las condiciones de un hogar para efectos de una evaluación.",
  ],
  [
    ["fecha de corte"],
    "Día de referencia que una entidad usa para decidir qué registros toma en cuenta en una evaluación.",
  ],
  [
    ["padrón", "padrones"],
    "Lista oficial de personas u hogares incluidos por un programa en una etapa.",
  ],
  [
    ["declaratoria de emergencia", "estado de emergencia"],
    "Medida oficial que identifica un territorio y un periodo para atender una emergencia.",
  ],
  [
    ["Fenómeno El Niño", "El Niño", "FEN"],
    "Fenómeno climático que modifica las temperaturas del Pacífico y puede alterar las lluvias en el Perú.",
  ],
  [
    ["distrito priorizado", "distritos priorizados"],
    "Distrito incluido en el ámbito inicial de una medida conforme a los criterios de atención.",
  ],
  [
    ["damnificado", "damnificados", "damnificada", "damnificadas"],
    "Persona que sufrió daños graves por una emergencia. La autoridad registra la afectación.",
  ],
  [
    ["inhabitable", "inhabitables"],
    "Condición de una vivienda que no puede habitarse con seguridad.",
  ],
  [
    ["huaico", "huaicos"],
    "Flujo rápido de agua, lodo y piedras que puede bajar por quebradas durante lluvias intensas.",
  ],
  [
    ["Bono de Arrendamiento de Vivienda para Emergencias", "BAE"],
    "Subsidio temporal de alquiler para hogares con vivienda colapsada o inhabitable que cumplan los requisitos.",
  ],
  [
    ["arrendamiento"],
    "Acuerdo que permite usar una vivienda de otra persona a cambio de un pago de alquiler.",
  ],
  [
    ["resolución ministerial"],
    "Acto formal de un ministerio que puede fijar convocatorias, reglas o decisiones administrativas.",
  ],
  [
    ["Bono Familiar Habitacional", "BFH"],
    "Subsidio de Techo Propio para comprar, construir o mejorar una vivienda según la modalidad.",
  ],
  [
    ["grupo familiar"],
    "Personas que integran una solicitud de vivienda conforme a las relaciones y requisitos que define el programa.",
  ],
  [
    ["crédito hipotecario"],
    "Préstamo que usa un inmueble como garantía, por ejemplo para financiar la compra de una vivienda.",
  ],
  [
    ["cuota inicial"],
    "Parte del precio de una vivienda que se cubre al inicio de la operación, antes del saldo del crédito.",
  ],
  [
    ["TCEA", "Tasa de Costo Efectivo Anual"],
    "Indicador anual que reúne intereses y otros costos del crédito para poder comparar ofertas.",
  ],
  [
    ["partida registral", "partida del predio"],
    "Registro oficial donde constan datos de un inmueble, sus titulares y los actos inscritos.",
  ],
  [
    ["entidad técnica", "entidades técnicas"],
    "Empresa o profesional autorizado para ejecutar y responder por la obra en la modalidad correspondiente de Techo Propio.",
  ],
  [
    ["Pronabec"],
    "Programa Nacional de Becas y Crédito Educativo, responsable de concursos como Beca 18.",
  ],
  [
    ["preselección", "preseleccionado", "preseleccionados"],
    "Etapa intermedia de un concurso que habilita a continuar conforme a las bases.",
  ],
  [
    ["bases del concurso", "bases de la convocatoria", "bases"],
    "Documento que fija las reglas, requisitos, plazos y criterios de evaluación de un concurso.",
  ],
  [
    ["convocatoria", "convocatorias"],
    "Apertura oficial de un proceso que indica quiénes pueden participar y en qué fechas.",
  ],
  [
    ["vacante", "vacantes"],
    "Plaza disponible en un concurso, programa de estudios o centro de atención.",
  ],
  [
    ["tercio superior"],
    "Grupo de estudiantes situado en el tercio con mejor rendimiento del conjunto evaluado.",
  ],
  [
    ["rendimiento académico", "rendimiento escolar"],
    "Desempeño en los estudios. En algunos concursos se acredita mediante notas u orden de mérito.",
  ],
  [
    ["orden de mérito"],
    "Posición obtenida en una lista ordenada por puntajes o rendimiento.",
  ],
  [
    ["matrícula"],
    "Registro que formaliza los estudios de una persona en una institución durante un periodo.",
  ],
  [
    ["subvención", "subvenciones"],
    "Apoyo económico entregado según las condiciones de un programa público.",
  ],
  [
    ["abono", "abonos"],
    "Registro de un pago a favor de una persona u hogar por el canal que usa el programa.",
  ],
  [
    ["bonificación extraordinaria", "pago extraordinario"],
    "Monto excepcional que se entrega en las condiciones y por el periodo que establece la norma aplicable.",
  ],
  [
    ["cronograma", "cronogramas"],
    "Calendario oficial que organiza los pagos, visitas, resultados u otras etapas por fecha.",
  ],
  [
    ["canal de pago", "modalidad de pago"],
    "Medio asignado para recibir el dinero, como depósito, atención presencial o visita a domicilio.",
  ],
  [
    ["pago a domicilio", "cobro a domicilio"],
    "Entrega del pago en la dirección registrada para quienes tienen asignada esa modalidad.",
  ],
  [
    ["punto de pago móvil", "pago móvil"],
    "Operativo en un punto temporal programado para acercar el servicio de pago a una localidad.",
  ],
  [
    ["ONP"],
    "Oficina de Normalización Previsional, administradora del Sistema Nacional de Pensiones y otros regímenes a su cargo.",
  ],
  [
    ["régimen pensionario", "régimen previsional", "régimen de pensiones"],
    "Conjunto de normas que define el acceso y las condiciones de una pensión.",
  ],
  [
    ["Decreto Ley 18846", "Decreto Ley N.° 18846"],
    "Régimen asociado a prestaciones por accidentes de trabajo y enfermedades profesionales alcanzadas por esa norma.",
  ],
  [
    ["Sistema Nacional de Pensiones", "SNP", "Decreto Ley 19990"],
    "Régimen público de pensiones regulado por el Decreto Ley 19990 y administrado por la ONP.",
  ],
  [
    ["aportes", "aportaciones"],
    "Contribuciones al sistema de pensiones o al seguro social que pueden ser un requisito para recibir una prestación.",
  ],
  [
    ["acta de nacimiento", "partida de nacimiento"],
    "Registro oficial que se usa para acreditar un nacimiento y, cuando corresponde, el parentesco.",
  ],
  [
    ["discapacidad severa"],
    "Nivel de discapacidad que un establecimiento autorizado consigna en el certificado tras la evaluación correspondiente.",
  ],
  [
    ["autorización de cobro", "persona autorizada"],
    "Permiso registrado para que otra persona realice el cobro conforme a las reglas del programa.",
  ],
  [
    ["representación legal", "representante legal"],
    "Facultad acreditada para actuar en nombre de otra persona en los trámites que correspondan.",
  ],
  [
    ["reembolso"],
    "Devolución de un gasto acreditado previamente, sujeta a las reglas y los montos que reconoce la entidad.",
  ],
  [
    ["expediente", "expedientes"],
    "Conjunto de formularios, solicitudes y documentos que la entidad registra para resolver un trámite.",
  ],
  [
    ["comprobante", "comprobantes"],
    "Documento que acredita una operación, por ejemplo un pago o un gasto declarado ante la entidad.",
  ],
  [
    ["constancia", "constancias"],
    "Documento con el que una entidad acredita un registro, dato, resultado o trámite.",
  ],
  [
    ["EsSalud"],
    "Seguro Social de Salud que otorga atención y prestaciones a las personas aseguradas según sus condiciones.",
  ],
  [
    ["Seguro Integral de Salud", "SIS"],
    "Seguro público de salud que cuenta con distintos planes de afiliación.",
  ],
  [
    ["afiliación", "afiliado", "afiliada"],
    "Registro que vincula a una persona con un seguro o programa y que puede tener una fecha de vigencia.",
  ],
  [
    ["CITT", "Certificado de Incapacidad Temporal para el Trabajo"],
    "Documento de EsSalud que acredita un periodo autorizado de incapacidad o descanso por maternidad.",
  ],
  [["parto múltiple"], "Nacimiento de dos o más bebés en un mismo parto."],
  [
    ["ración", "raciones"],
    "Porción de alimentos que corresponde a una persona en una atención o entrega del programa.",
  ],
  [
    ["Vale FISE"],
    "Vale de descuento para la compra de un balón de GLP en establecimientos autorizados.",
  ],
  [
    ["Fondo de Inclusión Social Energético", "FISE"],
    "Fondo que ayuda a hogares de menores recursos a acceder a la energía. Financia, entre otras medidas, el vale de descuento para el balón de gas.",
  ],
  [
    ["GLP"],
    "Gas licuado de petróleo, combustible que se comercializa, entre otras presentaciones, en balones domésticos.",
  ],
  [
    ["agente autorizado", "agentes autorizados"],
    "Establecimiento habilitado por el programa para aplicar el vale o brindar el servicio indicado.",
  ],
  [
    ["suministro eléctrico"],
    "Servicio de luz asociado a un código de contrato que suele figurar en el recibo.",
  ],
];

const definitions = new Map(
  entries.flatMap(([terms, definition]) =>
    terms.map((term) => [term.toLocaleLowerCase("es-PE"), definition] as const),
  ),
);

function escapePattern(term: string) {
  return term.replace(/[.*+?^$()|[\]\\{}]/g, "\\$&");
}

const termsPattern = [...definitions.keys()]
  .sort((a, b) => b.length - a.length)
  .map(escapePattern)
  .join("|");
const termRegex = new RegExp(
  "(?<![\\p{L}\\p{M}\\p{N}])(?:" + termsPattern + ")(?![\\p{L}\\p{M}\\p{N}])",
  "giu",
);

export type TextSegment = { text: string; definition?: string };

export function createGlossary() {
  const seen = new Set<string>();
  return (paragraph: string) => {
    const segments: TextSegment[] = [];
    let start = 0;
    for (const match of paragraph.matchAll(termRegex)) {
      const term = match[0];
      const definition = definitions.get(term.toLocaleLowerCase("es-PE"))!;
      if (seen.has(definition)) continue;
      const index = match.index;
      if (start < index) segments.push({ text: paragraph.slice(start, index) });
      segments.push({ text: term, definition });
      seen.add(definition);
      start = index + term.length;
    }
    if (start < paragraph.length)
      segments.push({ text: paragraph.slice(start) });
    return segments;
  };
}
