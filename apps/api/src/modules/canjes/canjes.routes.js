import { Router } from 'express';
import { z } from 'zod';
import { env } from '../../config/env.js';
import { HttpError } from '../../middleware/error.js';
import { ComercioAdherido, vistaPublica } from '../comercios/comercio.model.js';
import { Canje } from './canje.model.js';
import { saldoDe, crearCanje, validarEnCaja, usadosEsteMes, vencerPendientes, nuevoTokenCaja } from './canjes.service.js';

const soloVecino = (req) => { if (req.user.orgRol !== 'vecino') throw new HttpError(403, 'Los canjes son para cuentas de vecino'); };
const vistaCanje = (c, comercio) => ({
  _id: c._id, codigo: c.codigo, estado: c.estado, puntos: c.puntos, beneficio: c.beneficio, expiraEn: c.expiraEn, usadoEn: c.usadoEn,
  comercio: comercio ? { id: comercio._id, nombre: comercio.nombre, direccion: comercio.direccion } : undefined,
});

// ======================= Vecino (/api/vecino) =======================
export const canjesVecinoRouter = Router();

/** Saldo, comercios con su beneficio (y si le alcanza) y el código vigente, si tiene uno. */
canjesVecinoRouter.get('/beneficios', async (req, res) => {
  soloVecino(req);
  const saldo = await saldoDe(req.user.sub);
  const comercios = await ComercioAdherido.find({ activo: true, estado: { $ne: 'pendiente' } }).sort('puntos').lean();
  const activo = await Canje.findOne({ usuario: req.user.sub, estado: 'pendiente' }).lean();
  // Cuántos vecinos distintos ya canjearon en cada comercio (prueba social en la ficha).
  const porComercio = await Canje.aggregate([
    { $match: { estado: 'usado' } },
    { $group: { _id: { comercio: '$comercio', usuario: '$usuario' } } },
    { $group: { _id: '$_id.comercio', n: { $sum: 1 } } },
  ]);
  const canjearon = new Map(porComercio.map((x) => [String(x._id), x.n]));
  const usados = await Canje.find({ usuario: req.user.sub, estado: 'usado' }).sort('-usadoEn').limit(20).populate('comercio', 'nombre direccion').lean();
  res.json({
    ...saldo,
    comercios: comercios.map((c) => ({ ...vistaPublica(c), canjearon: canjearon.get(String(c._id)) ?? 0, alcanza: saldo.saldo >= c.puntos, faltan: Math.max(0, c.puntos - saldo.saldo) })),
    activo: activo ? vistaCanje(activo, comercios.find((c) => String(c._id) === String(activo.comercio))) : null,
    usados: usados.map((c) => vistaCanje(c, c.comercio)),
  });
});

canjesVecinoRouter.post('/canjes', async (req, res) => {
  soloVecino(req);
  const { comercio } = z.object({ comercio: z.string().min(1) }).parse(req.body);
  const canje = await crearCanje(req.user.sub, comercio);
  const c = await ComercioAdherido.findById(comercio).lean();
  res.status(201).json(vistaCanje(canje, c));
});

canjesVecinoRouter.post('/canjes/:id/anular', async (req, res) => {
  soloVecino(req);
  await Canje.updateOne({ _id: req.params.id, usuario: req.user.sub, estado: 'pendiente' }, { estado: 'anulado' });
  res.json({ ok: true });
});

// ======================= Caja del comercio (pública, con el token del link) =======================
export const cajaRouter = Router();

async function comercioDeToken(token) {
  const c = await ComercioAdherido.findOne({ cajaToken: String(token), activo: true }).select('+cajaToken').lean();
  if (!c) throw new HttpError(404, 'Este link de caja no es válido. Pedí uno nuevo a Gestión RSU.');
  return c;
}

cajaRouter.get('/:token', async (req, res) => {
  const c = await comercioDeToken(req.params.token);
  await vencerPendientes({ comercio: c._id });
  const recientes = await Canje.find({ comercio: c._id, estado: 'usado' }).sort('-usadoEn').limit(10).lean();
  res.json({
    nombre: c.nombre, beneficio: c.beneficio, puntos: c.puntos, topeMensual: c.topeMensual ?? null,
    usadosEsteMes: await usadosEsteMes(c._id),
    recientes: recientes.map((r) => ({ usadoEn: r.usadoEn, beneficio: r.beneficio, codigo: r.codigo })),
  });
});

cajaRouter.post('/:token/validar', async (req, res) => {
  const { codigo } = z.object({ codigo: z.string().trim().regex(/^\d{4}$/, 'El código tiene 4 números') }).parse(req.body);
  const c = await comercioDeToken(req.params.token);
  const canje = await validarEnCaja(c, codigo);
  res.json({ ok: true, beneficio: canje.beneficio, vecino: (canje.usuario?.nombre ?? 'Vecino').split(' ')[0], usadosEsteMes: await usadosEsteMes(c._id) });
});

// ======================= Admin (link de caja de cada comercio) =======================
export const cajaAdminRouter = Router();

cajaAdminRouter.post('/:id/caja', async (req, res) => {
  const regenerar = req.query.nuevo === '1';
  const c = await ComercioAdherido.findById(req.params.id).select('+cajaToken');
  if (!c) throw new HttpError(404, 'Comercio no encontrado');
  if (!c.cajaToken || regenerar) { c.cajaToken = nuevoTokenCaja(); await c.save(); }
  res.json({ url: `${env.publicWebUrl}/caja/${c.cajaToken}` });
});
