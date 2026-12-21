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

/** Puntos por kg de referencia (cartón y papel). */
export const PUNTOS_POR_KG = 10;

/**
 * Puntos por kg según material, de menor a mayor, proporcionales al precio de venta en planta
 * (punto medio de la referencia de precios de Reaquila, nov. 2026, base cartón y papel = 10):
 * vidrio $50–85 · cartón/papel $80–370 · hojalata/acero $100–250 · PET $250–560 · aluminio $1.500–3.500.
 * Son puntos, no pesos: los beneficios se fijan en puntos, así la inflación no los desactualiza.
 */
export const MATERIALES = [
  { id: 'vidrio', label: 'Vidrio', puntosPorKg: 4 },
  { id: 'mezcla', label: 'Mezcla de secos', puntosPorKg: 5 },
  { id: 'carton_papel', label: 'Cartón y papel', puntosPorKg: 10 },
  { id: 'metal', label: 'Latas de conserva y metal', puntosPorKg: 10 },
  { id: 'plastico', label: 'Plástico (PET, botellas)', puntosPorKg: 25 },
  { id: 'aluminio', label: 'Latas de aluminio', puntosPorKg: 150 },
  // Corrientes especiales: se registran y se trazan, pero no suman puntos (no tienen precio de venta
  // que los respalde). Solo se ofrecen en los lugares que tienen el contenedor correspondiente.
  { id: 'aceite', label: 'Aceite de cocina usado (RAAVU)', puntosPorKg: 0, especial: 'aceite' },
  { id: 'raee', label: 'Electrónicos chicos (RAEE)', puntosPorKg: 0, especial: 'electronicos' },
  { id: 'textil', label: 'Ropa, textiles y juguetes', puntosPorKg: 0, especial: 'textil' },
];
export const PUNTOS_MATERIAL = Object.fromEntries(MATERIALES.map((m) => [m.id, m.puntosPorKg]));

/** Puntos por kg de un lote: promedio de los materiales pesados, ponderado por sus kilos. */
export function puntosPorKgLote(pesos) {
  const total = pesos.reduce((s, p) => s + (p.kg || 0), 0);
  if (!total) return PUNTOS_POR_KG;
  return pesos.reduce((s, p) => s + (p.kg || 0) * (PUNTOS_MATERIAL[p.material] ?? PUNTOS_POR_KG), 0) / total;
}

/** Estimado para una entrega pendiente: kilos esperables × promedio de los materiales declarados. */
export function puntosEstimados(volumen, materiales = []) {
  const f = materiales.length ? materiales.reduce((s, m) => s + (PUNTOS_MATERIAL[m] ?? PUNTOS_POR_KG), 0) / materiales.length : PUNTOS_POR_KG;
  return Math.round(volumen * f);
}

export const volumenDe = (tamano, cantidad = 1) => (TAMANOS[tamano]?.volumen ?? 1) * Math.max(1, cantidad);

const r2 = (n) => Math.round(n * 100) / 100;

/**
 * @param {number} netoKg kilos netos del lote (sin rechazo)
 * @param {{id: string, volumen: number, rechazada?: boolean}[]} entregas
 * @param {number} [puntosPorKg] puntos por kg del lote (ver puntosPorKgLote)
 * @returns {{id: string, kg: number, puntos: number, rechazada: boolean}[]}
 */
export function repartir(netoKg, entregas, puntosPorKg = PUNTOS_POR_KG) {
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

  for (const o of out) if (!o.rechazada) o.puntos = Math.round(o.kg * puntosPorKg);
  return out;
}
