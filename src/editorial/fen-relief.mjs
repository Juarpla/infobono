// The Midis and Pensión 65 notices describe the same extraordinary payment.
export const fenRelief = {
  id: "1491238",
  mirrorId: "1491231",
  date: "2026-12-22",
  decree: "https://busquedas.elperuano.pe/dispositivo/NL/2585819-1",
  headline: "Bono de S/500 por El Niño: el Midis confirma dos pagos para familias damnificadas",
  details: "Pensión 65 entregará S/300 una vez aprobado el padrón de beneficiarios y S/200 dentro de los 30 días calendario siguientes al primer pago.",
};

export function isFenReliefNotice(id) {
  return id === fenRelief.id || id === fenRelief.mirrorId;
}

// Separate from the S/500 relief payment. Pensión 65 administers this
// preventive benefit, but its name and logo should not identify the benefit.
export const fenPreventive = {
  id: "1493458",
  code: "w0cy",
  name: "Bono del Fenómeno del Niño (FEN)",
  intro: "El Bono del Fenómeno del Niño (FEN) de S/200 se abonará a 989 862 personas por Yape e Interbank entre el 30 de diciembre de 2026 y el 7 de enero de 2027.",
};

export function newsHeadline(code, headline) {
  return code === fenPreventive.code
    ? fenPreventive.name + " de S/200 por Yape e Interbank hasta el 7 de enero"
    : headline;
}

export function newsIntro(code, intro) {
  return code === fenPreventive.code
    ? intro.replace(/^(?:El )?(?:Programa )?Pensión 65 confirmó que [^.]+\./i, fenPreventive.intro)
    : intro;
}
