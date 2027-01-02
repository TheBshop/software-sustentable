import { randomBytes } from 'node:crypto';
import { Router } from 'express';
import { z } from 'zod';
import { env } from '../../config/env.js';
import { HttpError } from '../../middleware/error.js';
import { ComercioAdherido } from '../comercios/comercio.model.js';
import { RetiroCarton, LinkRecorrido, LeadEmpresa, PedidoRetiro } from './carton.model.js';

// Factor de referencia (kg CO2e evitados por kg de cartón reciclado), el mismo del catálogo de materiales.
export const FACTOR_CO2_CARTON = 0.9;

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
  const pedidos = (await PedidoRetiro.find({ estado: 'pendiente' }).sort('createdAt').lean()).map((p) => ({
    id: p._id, nombre: p.nombre, direccion: p.direccion, whatsapp: p.whatsapp, material: p.material, volumen: p.volumen, detalle: p.detalle, pedidoEn: p.createdAt,
  }));
  return { listos, resto, pedidos };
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

const kgInput = z.object({ kg: z.coerce.number().min(0, 'Los kilos no pueden ser negativos').max(5000, 'Revisá los kilos') });
async function cerrarPedido(id, kg, recolector) {
  const p = await PedidoRetiro.findOneAndUpdate({ _id: id, estado: 'pendiente' }, { estado: 'retirado', kg, retiradoEn: new Date(), recolector }, { new: true });
  if (!p) throw new HttpError(404, 'Ese pedido ya no está pendiente');
  return p;
}
recorridoPublicoRouter.post('/:token/pedidos/:id', async (req, res) => {
  const l = await linkDeToken(req.params.token);
  await cerrarPedido(req.params.id, kgInput.parse(req.body).kg, l.nombre);
  res.json({ ok: true });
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
  const items = filas.map((f) => ({ comercio: f._id, nombre: f.nombre, kg: f.kg, retiros: f.retiros }));
  const [ped] = await PedidoRetiro.aggregate([
    { $match: { estado: 'retirado', retiradoEn: { $gte: desde, $lt: hasta } } },
    { $group: { _id: null, kg: { $sum: { $ifNull: ['$kg', 0] } }, retiros: { $sum: 1 } } },
  ]);
  if (ped) items.push({ comercio: 'pedidos', nombre: 'Pedidos de retiro (particulares)', kg: ped.kg, retiros: ped.retiros });
  res.json({ mes, items, totalKg: items.reduce((s, f) => s + f.kg, 0) });
});

const rangoMes = (q) => {
  const mes = /^\d{4}-\d{2}$/.test(String(q)) ? String(q) : new Date().toISOString().slice(0, 7);
  const [a, m] = mes.split('-').map(Number);
  return { mes, desde: new Date(a, m - 1, 1), hasta: new Date(a, m, 1) };
};

// ---- Público: reporte mensual del comercio o empresa (con su link de caja) ----
export const reportePublicoRouter = Router();
reportePublicoRouter.get('/:token', async (req, res) => {
  const c = await ComercioAdherido.findOne({ cajaToken: String(req.params.token), activo: true }).select('+cajaToken').lean();
  if (!c) throw new HttpError(404, 'Este link no es válido. Pedí uno nuevo a Gestión RSU.');
  const { mes, desde, hasta } = rangoMes(req.query.mes);
  const retiros = await RetiroCarton.find({ comercio: c._id, fecha: { $gte: desde, $lt: hasta } }).sort('fecha').lean();
  const seisAtras = new Date(desde.getFullYear(), desde.getMonth() - 5, 1);
  const hist = await RetiroCarton.aggregate([
    { $match: { comercio: c._id, fecha: { $gte: seisAtras, $lt: hasta } } },
    { $group: { _id: { $dateToString: { format: '%Y-%m', date: '$fecha', timezone: '-03:00' } }, kg: { $sum: '$kg' } } },
    { $sort: { _id: 1 } },
  ]);
  const kg = retiros.reduce((s, r) => s + r.kg, 0);
  const totalHist = await RetiroCarton.aggregate([{ $match: { comercio: c._id } }, { $group: { _id: null, kg: { $sum: '$kg' } } }]);
  res.json({
    comercio: { nombre: c.nombre, direccion: c.direccion, ciudad: c.ciudad, logo: c.logo },
    mes, kg, co2: kg * FACTOR_CO2_CARTON, factor: FACTOR_CO2_CARTON,
    retiros: retiros.map((r) => ({ fecha: r.fecha, kg: r.kg })),
    historico: hist.map((h) => ({ mes: h._id, kg: h.kg })),
    totalKg: totalHist[0]?.kg ?? 0,
  });
});

// ---- Público: calculadora para empresas (deja sus datos) ----
export const empresasPublicoRouter = Router();
const leadInput = z.object({
  empresa: z.string().trim().min(2, 'Falta el nombre de la empresa').max(120),
  contacto: z.string().trim().max(80).optional(),
  email: z.string().trim().email('El email no es válido'),
  whatsapp: z.string().trim().max(30).optional(),
  rubro: z.string().trim().max(40).optional(),
  personas: z.coerce.number().int().min(1).max(100000).optional(),
  estimadoKgMes: z.coerce.number().min(0).max(1e7).optional(),
  sitio: z.string().optional(), // trampa para bots
});
empresasPublicoRouter.post('/lead', async (req, res) => {
  const { sitio, ...data } = leadInput.parse(req.body);
  if (sitio) return res.status(201).json({ ok: true });
  const hoy = await LeadEmpresa.countDocuments({ createdAt: { $gte: new Date(Date.now() - 864e5) } });
  if (hoy >= 300) throw new HttpError(429, 'Recibimos muchas consultas hoy. Probá de nuevo mañana.');
  await LeadEmpresa.create(data);
  res.status(201).json({ ok: true });
});

cartonAdminRouter.get('/leads', async (_req, res) => res.json({ items: await LeadEmpresa.find().sort('-createdAt').limit(200).lean() }));
cartonAdminRouter.patch('/leads/:id', async (req, res) => {
  const { estado } = z.object({ estado: z.enum(['nuevo', 'contactado', 'cliente', 'descartado']) }).parse(req.body);
  const l = await LeadEmpresa.findByIdAndUpdate(req.params.id, { estado }, { new: true });
  if (!l) throw new HttpError(404, 'No encontrado');
  res.json(l);
});

// ---- Público: cualquiera pide un retiro ----
const pedidoInput = z.object({
  nombre: z.string().trim().min(2, 'Falta tu nombre').max(80),
  direccion: z.string().trim().min(4, 'Falta la dirección').max(160),
  whatsapp: z.string().trim().min(6, 'Falta un WhatsApp de contacto').max(30),
  material: z.enum(['carton', 'papel', 'mezcla']).optional(),
  volumen: z.enum(['bolsa', 'varias_bolsas', 'mucho']).optional(),
  detalle: z.string().trim().max(300).optional(),
  sitio: z.string().optional(), // trampa para bots
});
empresasPublicoRouter.post('/retiro', async (req, res) => {
  const { sitio, ...data } = pedidoInput.parse(req.body);
  if (sitio) return res.status(201).json({ ok: true });
  if (await PedidoRetiro.countDocuments({ estado: 'pendiente' }) >= 300) throw new HttpError(429, 'Hay muchos pedidos en espera. Probá de nuevo en unos días.');
  await PedidoRetiro.create(data);
  res.status(201).json({ ok: true });
});
cartonAdminRouter.post('/carton/pedidos/:id', async (req, res) => {
  const body = z.object({ kg: z.coerce.number().min(0).max(5000).optional(), cancelar: z.boolean().optional() }).parse(req.body);
  if (body.cancelar) {
    const p = await PedidoRetiro.findOneAndUpdate({ _id: req.params.id, estado: 'pendiente' }, { estado: 'cancelado' });
    if (!p) throw new HttpError(404, 'Ese pedido ya no está pendiente');
  } else await cerrarPedido(req.params.id, body.kg ?? 0, 'Plataforma');
  res.json({ ok: true });
});
