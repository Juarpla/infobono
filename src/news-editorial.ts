type Editorial = {
  title: string;
  published: string;
  intro: string;
  details: string;
  guide?: string;
};

const firstEdition = "2026-12-17";

const pension65Bonus: Editorial = {
  published: firstEdition,
  title: "Bono extraordinario de S/350 para usuarios de Pensión 65",
  intro:
    "Más de 824 mil usuarios de Pensión 65 pudieron cobrar un bono único de S/350 desde el 30 de noviembre de 2026.",
  details:
    "En ese operativo el pago sumó S/700 al juntar la subvención bimestral de S/350 y el bono extraordinario. Si te corresponde el abono, revisa el canal de cobro que te asignó el programa.",
  guide: "pension-65",
};

const fenPreventive: Editorial = {
  published: firstEdition,
  title: "Bono preventivo El Niño de S/200: qué establece el decreto",
  intro:
    "El Decreto de Urgencia N.° 021-2026 autorizó un pago único de S/200 para adultos en pobreza o pobreza extrema que cumplan las condiciones de residencia y del padrón.",
  details:
    "Pensión 65 administra el pago a través de entidades financieras. Consulta el padrón y la modalidad que publique el programa. El plazo de cobro se cuenta desde la resolución que apruebe la planilla.",
  guide: "fen-preventivo",
};

const fenAnnouncements: Editorial = {
  published: firstEdition,
  title: "Bonos por El Niño de S/200 y S/500: a quiénes van dirigidos",
  intro:
    "El Midis presentó un bono preventivo de S/200 por adulto elegible y un apoyo de S/500 por hogar con daños acreditados por El Niño.",
  details:
    "El pago preventivo se anunció para fines de diciembre. Para el apoyo por daños, el Midis anunció dos tramos de S/300 y S/200. Si tu vivienda resultó afectada, consulta a tu municipalidad por la evaluación y revisa el cronograma que publique Pensión 65.",
  guide: "fen-damnificados",
};

const onpRegions: Editorial = {
  published: firstEdition,
  title:
    "ONP entrega pensiones a domicilio en regiones del 16 al 28 de diciembre",
  intro:
    "La ONP programó visitas a domicilio para 3.350 pensionistas de distintas regiones entre el 16 y el 28 de diciembre de 2026.",
  details:
    "El Banco de la Nación realiza las visitas del servicio. Los pagos adicionales dependen del régimen y del padrón de la bonificación. La lista de regiones y el canal de atención están en el comunicado.",
};

export const editorials: Record<string, Editorial> = {
  "1488476": {
    published: firstEdition,
    title: "Juntos adelanta su pago de diciembre para más de 736 mil hogares",
    intro:
      "El sexto pago de Juntos empezó el 15 de diciembre de 2026. El adelanto abarca a 736.963 hogares afiliados en situación de pobreza o pobreza extrema.",
    details:
      "El operativo también incluye incentivos de primera infancia y alta secundaria para hogares que cumplen las condiciones de cada modalidad. Si tu hogar pertenece a Juntos, consulta el depósito y el canal de cobro por las vías del programa.",
    guide: "juntos",
  },
  "1485439": fenAnnouncements,
  "1485169": fenPreventive,
  "1484877": fenAnnouncements,
  "1482577": pension65Bonus,
  "1482487": pension65Bonus,
  "1488758": {
    published: firstEdition,
    title: "Vivienda destina S/20 millones a bonos de alquiler por emergencias",
    intro:
      "El Ministerio de Vivienda autorizó fondos para financiar hasta 1.666 bonos de alquiler para familias que perdieron su vivienda por desastres, incluidos los asociados a El Niño.",
    details:
      "El bono de arrendamiento para emergencias es de S/500 mensuales por un máximo de dos años. La evaluación y el acceso dependen de las convocatorias correspondientes. Si sufriste daños, consulta a tu municipalidad por el registro y la convocatoria de tu zona.",
    guide: "emergencia",
  },
  "1487565": {
    published: firstEdition,
    title:
      "Sapillica evalúa hogares afectados para el bono de alquiler de emergencia",
    intro:
      "Vivienda y la municipalidad de Sapillica coordinan la identificación de hogares afectados en Pampa Verde, en la provincia piurana de Ayabaca.",
    details:
      "El registro ayuda a evaluar qué hogares pueden recibir el bono de alquiler. Si tu vivienda está afectada, consulta a la municipalidad por el estado de la inspección y el padrón.",
    guide: "emergencia",
  },
  "1485833": {
    published: firstEdition,
    title: "Vivienda verifica daños para el bono de alquiler en Piura y Tumbes",
    intro:
      "Los equipos de Vivienda inspeccionan inmuebles afectados por las lluvias para identificar hogares que necesitan alojamiento temporal.",
    details:
      "Si tu hogar sufrió daños, consulta con tu municipalidad por la visita de evaluación y revisa si existe una convocatoria con plazos y requisitos para tu distrito.",
    guide: "emergencia",
  },
  "1487706": {
    published: firstEdition,
    title:
      "Beca Generación del Bicentenario: aceptación hasta el 21 de diciembre",
    intro:
      "Pronabec programó para el 15 de diciembre la publicación de los resultados de la convocatoria extraordinaria 2026 para estudiar maestrías y doctorados en el extranjero.",
    details:
      "Los seleccionados tienen del 16 al 21 de diciembre para aceptar la beca en el módulo del Sibec y firmar el compromiso de servicio al Perú. El comunicado enlaza al portal del concurso.",
  },
  "1485628": {
    published: firstEdition,
    title:
      "Beca 18 ofrece simulacros y material gratuito para el examen de admisión",
    intro:
      "Pronabec ofrece ejercicios, simulacros y orientación vocacional en la Plataforma de Apoyo y Orientación para quienes postulan a Beca 18.",
    details:
      "Puedes entrar con los datos de inscripción del examen nacional de preselección y descargar material para practicar sin conexión. La etapa de selección exige acreditar el ingreso a una institución elegible.",
    guide: "beca-18",
  },
  "1485400": {
    published: firstEdition,
    title:
      "Becas en Chile para escolares peruanos: postulación hasta el 8 de enero",
    intro:
      "La Universidad de Tarapacá abrió una convocatoria para estudiantes peruanos del último año de secundaria ubicados entre los cuatro mejores promedios de su colegio.",
    details:
      "La beca cubre los costos académicos y contempla apoyo para alojamiento y alimentación. La solicitud es virtual hasta el 8 de enero de 2027 mediante el portal de admisión de la universidad.",
  },
  "1485066": {
    published: firstEdition,
    title:
      "Beca 18 publicará los resultados de preselección el 23 de diciembre",
    intro:
      "Pronabec anunció que la lista de preseleccionados de Beca 18 para la convocatoria 2027 se publicará el 23 de diciembre de 2026.",
    details:
      "La entidad también avisará en la casilla electrónica de cada participante. Quienes continúen en el concurso deberán acreditar el ingreso a una universidad, instituto o escuela elegible.",
    guide: "beca-18",
  },
  "1485647": {
    published: firstEdition,
    title: "Pensión 65 llevó el pago móvil a siete localidades de Ayacucho",
    intro:
      "Más de mil usuarios de Pensión 65 cobraron su subvención durante un operativo con carritos pagadores que terminó el 3 de diciembre de 2026.",
    details:
      "Las visitas acercan el cobro a personas de zonas alejadas. Para un próximo operativo, comprueba la localidad y la fecha asignadas en los canales del programa.",
    guide: "pension-65",
  },
  "1479518": pension65Bonus,
  "1488255": {
    published: firstEdition,
    title: "ONP refuerza la atención a pensionistas de Lambayeque ante El Niño",
    intro:
      "La ONP informó que reforzó su centro de atención en Chiclayo para reducir interrupciones durante lluvias intensas.",
    details:
      "Las medidas incluyen mantenimiento de drenajes, protección contra filtraciones y capacitación de brigadas. La ONP mantiene canales telefónicos y virtuales para consultas durante una contingencia.",
  },
  "1488109": {
    published: firstEdition,
    title:
      "ONP traslada al 18 de diciembre el pago de pensiones del Decreto Ley 18846",
    intro:
      "La ONP pasó del 15 al 18 de diciembre de 2026 el pago que corresponde a pensionistas del Seguro de Accidentes de Trabajo y Enfermedades Profesionales.",
    details:
      "El cambio responde a un ajuste operativo de ese cronograma. Si perteneces a este régimen, consulta con la ONP el abono según tu modalidad de cobro.",
  },
  "1486881": onpRegions,
  "1486876": {
    published: firstEdition,
    title: "ONP inicia el pago a domicilio del 16 al 29 de diciembre",
    intro:
      "La ONP programó un operativo de pago a domicilio, a través del Banco de la Nación, para más de 10 mil pensionistas.",
    details:
      "El aviso publica fechas por sectores de Lima para las primeras visitas del 16 al 23 de diciembre y una segunda visita del 24 al 29 para quienes no fueron ubicados. Revisa el tramo y el distrito que te corresponden.",
  },
  "1483040": {
    published: firstEdition,
    title: "ONP: cronograma de diciembre y pago extraordinario de S/200",
    intro:
      "El operativo de pensiones de diciembre de 2026 arrancó el día 7 para más de 818 mil asegurados.",
    details:
      "En el régimen general hay una pensión adicional. La bonificación de S/200 se paga a pensionistas y beneficiarios comprendidos por el decreto que la autoriza. Revisa el cronograma según tu régimen y modalidad.",
  },
  "1474901": {
    published: firstEdition,
    title:
      "Gobierno autoriza un bono de S/200 para pensionistas del Sistema Nacional de Pensiones",
    intro:
      "El Decreto de Urgencia N.° 018-2026 autorizó una bonificación única de S/200 para pensionistas y beneficiarios elegibles del Sistema Nacional de Pensiones.",
    details:
      "La ONP administra el pago. Consulta el comunicado y la norma para revisar los requisitos aplicables a tu caso y la modalidad de cobro.",
  },
  "1472965": onpRegions,
};
