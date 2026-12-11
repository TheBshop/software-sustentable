import { nextSeq } from '../../lib/counters.js';
import { HttpError } from '../../middleware/error.js';
import { LoteAcopio, EntregaVecino } from './acopio.model.js';
import { repartir, puntosPorKgLote } from './reparto.js';

const r2 = (n) => Math.round(n * 100) / 100;

/** Lote abierto del punto (lo crea si no hay). Debe correr con la cooperativa del punto en contexto. */
export async function loteAbierto(puntoId) {
  let lote;
  try {
    lote = await LoteAcopio.findOneAndUpdate(
      { punto: puntoId, estado: 'abierto' },
      { $setOnInsert: { punto: puntoId, estado: 'abierto' } },
      { upsert: true, new: true },
    );
  } catch (e) {
    if (e.code !== 11000) throw e; // otro request lo creó en paralelo
    lote = await LoteAcopio.findOne({ punto: puntoId, estado: 'abierto' });
  }
  if (!lote.codigo) {
    const anio = new Date().getFullYear();
    const codigo = `ACO-${anio}-${String(await nextSeq(`acopio-${anio}`)).padStart(6, '0')}`;
    await LoteAcopio.updateOne({ _id: lote._id, codigo: { $exists: false } }, { codigo });
    lote = await LoteAcopio.findById(lote._id);
  }
  return lote;
}

/**
 * Pesa un lote: lo cierra, reparte los kilos netos entre las entregas aceptadas y les acredita puntos.
 * @param {{pesos: {material: string, kg: number}[], rechazoKg?: number, entregasRechazadas?: string[], observaciones?: string}} datos
 */
export async function pesarLote(loteId, datos, usuarioId) {
  const brutoKg = r2(datos.pesos.reduce((s, p) => s + p.kg, 0));
  const rechazoKg = r2(datos.rechazoKg ?? 0);
  if (rechazoKg > brutoKg) throw new HttpError(422, 'El rechazo no puede superar el peso total');
  const netoKg = r2(brutoKg - rechazoKg);

  // Se reclama el lote de forma atómica: si dos personas pesan a la vez, solo una lo cierra
  const lote = await LoteAcopio.findOneAndUpdate(
    { _id: loteId, estado: 'abierto' },
    { estado: 'pesado', pesos: datos.pesos, brutoKg, rechazoKg, netoKg, pesadoEn: new Date(), pesadoPor: usuarioId, observaciones: datos.observaciones },
    { new: true },
  );
  if (!lote) throw new HttpError(409, 'El lote no existe o ya fue pesado');

  const entregas = await EntregaVecino.find({ lote: lote._id, estado: 'pendiente' }).lean();
  const rechazadas = new Set((datos.entregasRechazadas ?? []).map(String));
  const puntosPorKg = Math.round(puntosPorKgLote(datos.pesos) * 100) / 100;
  const reparto = repartir(netoKg, entregas.map((e) => ({ id: String(e._id), volumen: e.volumen, rechazada: rechazadas.has(String(e._id)) })), puntosPorKg);

  const ahora = new Date();
  if (reparto.length) {
    await EntregaVecino.bulkWrite(reparto.map((r) => ({
      updateOne: {
        filter: { _id: r.id, coop: lote.coop, estado: 'pendiente' },
        update: r.rechazada
          ? { estado: 'rechazada', kgAsignados: 0, puntos: 0, validadaEn: ahora }
          : { estado: 'validada', kgAsignados: r.kg, puntos: r.puntos, validadaEn: ahora },
      },
    })));
  }

  // Entregas que llegaron justo mientras se pesaba: pasan al lote abierto siguiente
  const tardias = await EntregaVecino.find({ lote: lote._id, estado: 'pendiente' }).select('_id volumen').lean();
  if (tardias.length) {
    const siguiente = await loteAbierto(lote.punto);
    await EntregaVecino.updateMany({ _id: { $in: tardias.map((t) => t._id) } }, { lote: siguiente._id });
    await LoteAcopio.updateOne({ _id: siguiente._id }, { $inc: { entregas: tardias.length } });
  }

  const aceptadas = reparto.filter((r) => !r.rechazada);
  lote.entregas = reparto.length;
  lote.entregasAceptadas = aceptadas.length;
  lote.puntosRepartidos = aceptadas.reduce((s, r) => s + r.puntos, 0);
  lote.puntosPorKg = puntosPorKg;
  await lote.save();

  return { lote, reparto };
}
