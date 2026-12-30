import { randomBytes } from 'node:crypto';
import { Router } from 'express';
import { z } from 'zod';
import { env } from '../../config/env.js';
import { HttpError } from '../../middleware/error.js';
import { ComercioAdherido } from '../comercios/comercio.model.js';
import { RetiroCarton, LinkRecorrido } from './carton.model.js';

const parada = (c, ultimo) => ({
  id: c._id, nombre: c.nombre, direccion: c.direccion, ciudad: c.ciudad, horario: c.horario, lat: c.lat, lng: c.lng,
  whatsapp: c.whatsapp, cartonListo: c.cartonListo ?? null, ultimoRetiro: ultimo ?? null,
});

async function recorrido() {
  const comercios = await ComercioAdherido.find({ aporta: 'carton', activo: true, estado: { $ne: 'pendiente' } }).lean();
  const ultimos = await RetiroCarton.aggregate([
    { $match: { comercio: { $in: comercios.map((c) => c._id) } } },
    { $group: { _id: '$comercio', fecha: { $max: '$fecha' } } },
  ]);
  const ult = new Map(ultimos.map((u) => [String(u._id), u.fecha]));
  const items = comercios.map((c) => parada(c, ult.get(String(c._id))));
  // Primero los que avisaron, en orden de aviso; después el resto por nombre.
  const listos = items.filter((p) => p.cartonListo).sort((a, b) => a.cartonListo - b.cartonListo);
  const resto = items.filter((p) => !p.cartonListo).sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
  return { listos, resto };
}

const retiroInput = z.object({
  comercio: z.string().regex(/^[a-f\d]{24}$/i, 'Comercio inválido'),
  kg: z.coerce.number().min(0, 'Los kilos no pueden ser negativos').max(5000, 'Revisá los kilos'),
  nota: z.string().trim().max(200).optional(),
});

async function registrarRetiro(data, recolector) {
  const c = await ComercioAdherido.findOne({ _id: data.comercio, aporta: 'carton' }).lean();
  if (!c) throw new HttpError(404, 'Ese comercio no aporta cartón');
  const r = await RetiroCarton.create({ ...data, recolector });
  await ComercioAdherido.updateOne({ _id: c._id }, { $unset: { cartonListo: 1 } });
  return r;
}

// ---- Público: el recolector, con su link ----
export const recorridoPublicoRouter = Router();
async function linkDeToken(token) {
  const l = await LinkRecorrido.findOne({ token: String(token), activo: true }).lean();
  if (!l) throw new HttpError(404, 'Este link de recorrido no es válido. Pedí uno nuevo.');
  return l;
}
recorridoPublicoRouter.get('/:token', async (req, res) => {
  const l = await linkDeToken(req.params.token);
  const hoy = new Date(); hoy.setHours(0, 0, 0, 0);
  const deHoy = await RetiroCarton.find({ fecha: { $gte: hoy } }).populate('comercio', 'nombre').sort('-fecha').lean();
  res.json({
    recolector: l.nombre, ...(await recorrido()),
    hoy: { kg: deHoy.reduce((s, r) => s + r.kg, 0), retiros: deHoy.map((r) => ({ comercio: r.comercio?.nombre, kg: r.kg })) },
  });
});
recorridoPublicoRouter.post('/:token/retiros', async (req, res) => {
  const l = await linkDeToken(req.params.token);
  const r = await registrarRetiro(retiroInput.parse(req.body), l.nombre);
  res.status(201).json({ ok: true, id: r._id });
});

// ---- Plataforma ----
export const cartonAdminRouter = Router();
cartonAdminRouter.get('/carton/recorrido', async (_req, res) => res.json(await recorrido()));
cartonAdminRouter.post('/carton/retiros', async (req, res) => {
  const r = await registrarRetiro(retiroInput.parse(req.body), 'Plataforma');
  res.status(201).json({ ok: true, id: r._id });
});
cartonAdminRouter.post('/carton/link', async (req, res) => {
  const { nombre } = z.object({ nombre: z.string().trim().min(2).max(60).optional() }).parse(req.body ?? {});
  await LinkRecorrido.updateMany({ activo: true }, { $set: { activo: false } }); // un link vigente por vez
  const token = randomBytes(18).toString('base64url');
  await LinkRecorrido.create({ nombre: nombre || 'Recolector', token });
  res.json({ url: `${env.publicWebUrl}/recorrido/${token}` });
});
// Resumen del mes: kilos por comercio. El precio y el porcentaje se calculan en la pantalla.
cartonAdminRouter.get('/carton/resumen', async (req, res) => {
  const mes = /^\d{4}-\d{2}$/.test(String(req.query.mes)) ? String(req.query.mes) : new Date().toISOString().slice(0, 7);
  const [a, m] = mes.split('-').map(Number);
  const desde = new Date(a, m - 1, 1); const hasta = new Date(a, m, 1);
  const filas = await RetiroCarton.aggregate([
    { $match: { fecha: { $gte: desde, $lt: hasta } } },
    { $group: { _id: '$comercio', kg: { $sum: '$kg' }, retiros: { $sum: 1 } } },
    { $lookup: { from: ComercioAdherido.collection.name, localField: '_id', foreignField: '_id', as: 'c' } },
    { $project: { kg: 1, retiros: 1, nombre: { $ifNull: [{ $first: '$c.nombre' }, 'Comercio borrado'] } } },
    { $sort: { kg: -1 } },
  ]);
  res.json({ mes, items: filas.map((f) => ({ comercio: f._id, nombre: f.nombre, kg: f.kg, retiros: f.retiros })), totalKg: filas.reduce((s, f) => s + f.kg, 0) });
});
