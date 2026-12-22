// The Midis and Pensión 65 notices describe the same extraordinary payment.
export const fenRelief = {
  id: "1491238",
  mirrorId: "1491231",
  date: "2026-12-22",
  headline: "Bono de S/500 por El Niño: el Midis confirma dos pagos para familias damnificadas",
  details: "Pensión 65 entregará S/300 dentro de los 10 días hábiles posteriores a la aprobación del padrón y S/200 dentro de los 30 días calendario siguientes al primer pago.",
};

export function isFenReliefNotice(id) {
  return id === fenRelief.id || id === fenRelief.mirrorId;
}
