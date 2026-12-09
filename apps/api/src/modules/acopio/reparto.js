// Reparto de un lote pesado entre las entregas de los vecinos.
//
// En el punto de acopio el vecino solo declara el tamaño de lo que deja (no hay balanza).
// Cuando la cooperativa pesa el lote, los kilos netos se reparten en proporción al volumen
// declarado de cada entrega aceptada, y los puntos salen de esos kilos reales.

/** Volumen relativo de cada tamaño declarable (≈ kg esperables). */
export const TAMANOS = {
  bolsa_chica: { label: 'Bolsa chica', volumen: 1 },
  caja: { label: 'Caja', volumen: 2 },
  bolsa_consorcio: { label: 'Bolsa de consorcio', volumen: 3 },
};

export const PUNTOS_POR_KG = 10;

export const volumenDe = (tamano, cantidad = 1) => (TAMANOS[tamano]?.volumen ?? 1) * Math.max(1, cantidad);

const r2 = (n) => Math.round(n * 100) / 100;

/**
 * @param {number} netoKg kilos netos del lote (sin rechazo)
 * @param {{id: string, volumen: number, rechazada?: boolean}[]} entregas
 * @returns {{id: string, kg: number, puntos: number, rechazada: boolean}[]}
 */
export function repartir(netoKg, entregas) {
  const aceptadas = entregas.filter((e) => !e.rechazada && e.volumen > 0);
  const totalVol = aceptadas.reduce((s, e) => s + e.volumen, 0);
  const neto = Math.max(0, Number(netoKg) || 0);

  const out = entregas.map((e) => ({ id: e.id, kg: 0, puntos: 0, rechazada: !!e.rechazada || !(e.volumen > 0) }));
  if (!totalVol || !neto) return out;

  // Kilos: proporcionales y redondeados a centésimas; el residuo del redondeo va a la entrega más grande
  const porId = new Map(out.map((o) => [o.id, o]));
  let asignado = 0;
  for (const e of aceptadas) {
    const kg = r2((neto * e.volumen) / totalVol);
    porId.get(e.id).kg = kg;
    asignado += kg;
  }
  const mayor = aceptadas.reduce((a, b) => (b.volumen > a.volumen ? b : a));
  porId.get(mayor.id).kg = r2(porId.get(mayor.id).kg + (neto - asignado));

  for (const o of out) if (!o.rechazada) o.puntos = Math.round(o.kg * PUNTOS_POR_KG);
  return out;
}
