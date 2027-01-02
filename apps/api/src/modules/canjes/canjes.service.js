import { randomInt, randomBytes } from 'node:crypto';
import mongoose from 'mongoose';
import { HttpError } from '../../middleware/error.js';
import { runWithoutTenant } from '../../lib/tenancy.js';
import { EntregaVecino } from '../acopio/acopio.model.js';
import { ComercioAdherido } from '../comercios/comercio.model.js';
import { Canje, MINUTOS_VIGENCIA } from './canje.model.js';

export const nuevoTokenCaja = () => randomBytes(18).toString('base64url');

/** Marca vencidos los canjes pendientes cuyo código ya expiró (libera esos puntos). */
export async function vencerPendientes(filtro = {}) {
  await Canje.updateMany({ ...filtro, estado: 'pendiente', expiraEn: { $lte: new Date() } }, { estado: 'vencido' });
}

/** Saldo del vecino: puntos validados − canjes usados o pendientes vigentes. */
export async function saldoDe(usuarioId) {
  const usuario = new mongoose.Types.ObjectId(String(usuarioId));
  await vencerPendientes({ usuario });
  const [g] = await runWithoutTenant(async () => await EntregaVecino.aggregate([
    { $match: { usuario, estado: 'validada' } },
    { $group: { _id: null, puntos: { $sum: '$puntos' } } },
  ]));
  const [c] = await Canje.aggregate([
    { $match: { usuario, estado: { $in: ['usado', 'pendiente'] } } },
    { $group: { _id: null, puntos: { $sum: '$puntos' } } },
  ]);
  return { ganados: g?.puntos ?? 0, gastados: c?.puntos ?? 0, saldo: (g?.puntos ?? 0) - (c?.puntos ?? 0) };
}

const inicioDeMes = () => { const d = new Date(); d.setDate(1); d.setHours(0, 0, 0, 0); return d; };

export async function usadosEsteMes(comercioId) {
  return Canje.countDocuments({ comercio: comercioId, estado: 'usado', usadoEn: { $gte: inicioDeMes() } });
}

/** El vecino genera un código para usar en caja. Reserva los puntos hasta que vence. */
export async function crearCanje(usuarioId, comercioId) {
  const comercio = await ComercioAdherido.findOne({ _id: comercioId, activo: true, estado: { $ne: 'pendiente' }, aporta: { $ne: 'carton' } }).lean();
  if (!comercio) throw new HttpError(404, 'Ese comercio no está disponible');
  // Si ya tenía un código vigente, se anula y se reemplaza por el nuevo (sus puntos vuelven al saldo)
  await Canje.updateMany({ usuario: usuarioId, estado: 'pendiente' }, { estado: 'anulado' });
  const { saldo } = await saldoDe(usuarioId);
  if (saldo < comercio.puntos) throw new HttpError(422, `Te faltan ${comercio.puntos - saldo} puntos para este beneficio`);
  if (comercio.topeMensual && (await usadosEsteMes(comercio._id)) >= comercio.topeMensual) {
    throw new HttpError(409, 'Este comercio ya llegó a su tope de canjes del mes. Probá con otro.');
  }
  for (let i = 0; i < 8; i += 1) {
    const codigo = String(randomInt(0, 10000)).padStart(4, '0');
    const choca = await Canje.exists({ comercio: comercio._id, codigo, estado: 'pendiente' });
    if (choca) continue;
    try {
      return await Canje.create({
        usuario: usuarioId, comercio: comercio._id, puntos: comercio.puntos, beneficio: comercio.beneficio, codigo,
        expiraEn: new Date(Date.now() + MINUTOS_VIGENCIA * 60 * 1000),
      });
    } catch (e) {
      if (e.code === 11000) throw new HttpError(409, 'Ya estás generando un código. Probá de nuevo.');
      throw e;
    }
  }
  throw new HttpError(503, 'No pudimos generar el código. Probá de nuevo.');
}

// Intentos fallidos por caja, para que nadie adivine códigos (en memoria; alcanza para una sola instancia)
const fallos = new Map();
const MAX_FALLOS = 8;
const VENTANA_MS = 10 * 60 * 1000;

/** El comercio valida en caja el código que le muestra el vecino. */
export async function validarEnCaja(comercio, codigo) {
  const ahora = Date.now();
  const f = fallos.get(String(comercio._id));
  if (f && f.hasta > ahora && f.n >= MAX_FALLOS) throw new HttpError(429, 'Demasiados códigos incorrectos. Esperá unos minutos.');
  await vencerPendientes({ comercio: comercio._id });
  const canje = await Canje.findOneAndUpdate(
    { comercio: comercio._id, codigo: String(codigo).trim(), estado: 'pendiente', expiraEn: { $gt: new Date() } },
    { estado: 'usado', usadoEn: new Date() },
    { new: true },
  ).populate('usuario', 'nombre');
  if (!canje) {
    const actual = f && f.hasta > ahora ? f : { n: 0, hasta: ahora + VENTANA_MS };
    actual.n += 1;
    fallos.set(String(comercio._id), actual);
    throw new HttpError(404, 'Código incorrecto o vencido. Pedile al vecino que lo genere de nuevo.');
  }
  fallos.delete(String(comercio._id));
  return canje;
}
