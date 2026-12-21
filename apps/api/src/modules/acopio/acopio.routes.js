import { Router } from 'express';
import { randomBytes } from 'node:crypto';
import { z } from 'zod';
import mongoose from 'mongoose';
import QRCode from 'qrcode';
import { env } from '../../config/env.js';
import { HttpError } from '../../middleware/error.js';
import { requireRole } from '../../middleware/auth.js';
import { runWithTenant, runWithoutTenant } from '../../lib/tenancy.js';
import { Organization } from '../organizations/organization.model.js';
import { PuntoAcopio, LoteAcopio, EntregaVecino, TIPOS_PUNTO, MATERIALES_ENTREGA, RECIBE, ESPECIALES } from './acopio.model.js';
import { ComercioAdherido } from '../comercios/comercio.model.js';
import { loteAbierto, pesarLote } from './acopio.service.js';
import { TAMANOS, PUNTOS_POR_KG, MATERIALES, volumenDe, puntosEstimados } from './reparto.js';

const GESTIONA = ['admin', 'administracion', 'operador_planta'];
const urlEntrega = (codigo) => `${env.publicWebUrl}/entregar/${codigo}`;
const nuevoCodigo = () => randomBytes(5).toString('base64url').toLowerCase().replace(/[^a-z0-9]/g, 'x');
const MAX_ENTREGAS_DIA = 5;

// ======================= Cooperativa =======================

export const acopioRouter = Router();

const puntoInput = z.object({
  nombre: z.string().trim().min(2),
  tipo: z.enum(TIPOS_PUNTO).optional(),
  direccion: z.string().optional(),
  horario: z.string().optional(),
  lat: z.number().nullish(),
  lng: z.number().nullish(),
  activo: z.boolean().optional(),
  recibe: z.array(z.enum(Object.keys(RECIBE))).optional(),
});

acopioRouter.get('/config', (_req, res) => { res.json({ tamanos: TAMANOS, puntosPorKg: PUNTOS_POR_KG, materiales: MATERIALES, tipos: TIPOS_PUNTO, recibe: RECIBE, especiales: ESPECIALES }); });

acopioRouter.get('/puntos', async (_req, res) => {
  const puntos = await PuntoAcopio.find().sort('nombre').lean();
  const abiertos = await LoteAcopio.find({ estado: 'abierto' }).select('punto entregas codigo').lean();
  const porPunto = new Map(abiertos.map((l) => [String(l.punto), l]));
  res.json({ items: puntos.map((p) => ({ ...p, url: urlEntrega(p.codigo), loteAbierto: porPunto.get(String(p._id)) ?? null })) });
});

acopioRouter.post('/puntos', requireRole(...GESTIONA), async (req, res) => {
  const data = puntoInput.parse(req.body);
  const punto = await PuntoAcopio.create({ ...data, codigo: nuevoCodigo() });
  res.status(201).json({ ...punto.toObject(), url: urlEntrega(punto.codigo) });
});

acopioRouter.patch('/puntos/:id', requireRole(...GESTIONA), async (req, res) => {
  const data = puntoInput.partial().parse(req.body);
  const punto = await PuntoAcopio.findOneAndUpdate({ _id: req.params.id }, data, { new: true });
  if (!punto) throw new HttpError(404, 'Punto no encontrado');
  res.json(punto);
});

/** Cartel con el QR para imprimir y pegar en el punto. */
acopioRouter.get('/puntos/:id/qr', async (req, res) => {
  const punto = await PuntoAcopio.findOne({ _id: req.params.id }).lean();
  if (!punto) throw new HttpError(404, 'Punto no encontrado');
  const url = urlEntrega(punto.codigo);
  res.json({ nombre: punto.nombre, horario: punto.horario, url, qr: await QRCode.toDataURL(url, { width: 500, margin: 2 }) });
});

acopioRouter.get('/lotes', async (req, res) => {
  const filtro = {};
  if (['abierto', 'pesado'].includes(req.query.estado)) filtro.estado = req.query.estado;
  const lotes = await LoteAcopio.find(filtro).sort('-updatedAt').limit(100).populate('punto', 'nombre tipo').lean();
  res.json({ items: lotes });
});

acopioRouter.get('/lotes/:id', async (req, res) => {
  const lote = await LoteAcopio.findOne({ _id: req.params.id }).populate('punto', 'nombre tipo').lean();
  if (!lote) throw new HttpError(404, 'Lote no encontrado');
  const entregas = await EntregaVecino.find({ lote: lote._id }).sort('createdAt').populate({ path: 'usuario', select: 'nombre', options: { sinTenant: true } }).lean();
  res.json({ ...lote, entregasDetalle: entregas.map((e) => ({ ...e, vecino: e.usuario?.nombre ?? 'Vecino' , usuario: undefined })) });
});

const pesajeInput = z.object({
  pesos: z.array(z.object({ material: z.enum(MATERIALES_ENTREGA), kg: z.number().positive() })).min(1, 'Cargá al menos un peso'),
  rechazoKg: z.number().min(0).optional(),
  entregasRechazadas: z.array(z.string()).optional(),
  observaciones: z.string().optional(),
});

acopioRouter.post('/lotes/:id/pesar', requireRole(...GESTIONA), async (req, res) => {
  const datos = pesajeInput.parse(req.body);
  const { lote, reparto } = await pesarLote(req.params.id, datos, req.user.sub);
  res.json({ lote, reparto });
});

// ======================= Vecino =======================

export const entregasVecinoRouter = Router();

async function puntoPorCodigo(codigo) {
  const punto = await PuntoAcopio.findOne({ codigo: String(codigo), activo: true }).setOptions({ sinTenant: true }).lean();
  if (!punto) throw new HttpError(404, 'Punto de acopio no encontrado');
  return punto;
}

/** Datos del punto al escanear el QR. */
entregasVecinoRouter.get('/punto/:codigo', async (req, res) => {
  const punto = await puntoPorCodigo(req.params.codigo);
  const coop = await Organization.findById(punto.coop).select('nombre').lean();
  res.json({
    nombre: punto.nombre, tipo: punto.tipo, direccion: punto.direccion, horario: punto.horario,
    cooperativa: coop?.nombre ?? null, tamanos: TAMANOS, puntosPorKg: PUNTOS_POR_KG,
    // Las corrientes especiales solo aparecen si el lugar tiene ese contenedor
    materiales: MATERIALES.filter((m) => !m.especial || (punto.recibe ?? []).includes(m.especial)),
  });
});

const entregaInput = z.object({
  codigo: z.string().min(1),
  materiales: z.array(z.enum(MATERIALES_ENTREGA)).min(1, 'Elegí al menos un material'),
  tamano: z.enum(Object.keys(TAMANOS)),
  cantidad: z.number().int().min(1).max(10).optional(),
});

entregasVecinoRouter.post('/entregas', async (req, res) => {
  if (req.user.orgRol !== 'vecino') throw new HttpError(403, 'Las entregas se registran con una cuenta de vecino');
  const data = entregaInput.parse(req.body);
  const punto = await puntoPorCodigo(data.codigo);

  const entrega = await runWithTenant(punto.coop, async () => {
    const desde = new Date(Date.now() - 24 * 3600 * 1000);
    const hoy = await EntregaVecino.countDocuments({ usuario: req.user.sub, punto: punto._id, createdAt: { $gte: desde } });
    if (hoy >= MAX_ENTREGAS_DIA) throw new HttpError(429, 'Llegaste al máximo de entregas por día en este punto');
    const lote = await loteAbierto(punto._id);
    const cantidad = data.cantidad ?? 1;
    const doc = await EntregaVecino.create({
      usuario: req.user.sub, punto: punto._id, lote: lote._id,
      materiales: data.materiales, tamano: data.tamano, cantidad, volumen: volumenDe(data.tamano, cantidad),
    });
    await LoteAcopio.updateOne({ _id: lote._id }, { $inc: { entregas: 1 } });
    return doc;
  });

  res.status(201).json({ _id: entrega._id, estado: entrega.estado, punto: punto.nombre, puntosEstimados: puntosEstimados(entrega.volumen, entrega.materiales) });
});

/** Entregas del vecino y su saldo: pendientes (estimado) y validados (con kilos reales). */
entregasVecinoRouter.get('/entregas', async (req, res) => {
  const items = await runWithoutTenant(async () => await EntregaVecino.find({ usuario: req.user.sub }).sort('-createdAt').limit(100)
    .populate('punto', 'nombre').populate('lote', 'codigo estado pesadoEn pesos').lean());
  const coops = await Organization.find({ _id: { $in: [...new Set(items.map((e) => String(e.coop)))] } }).select('nombre').lean();
  const nombreCoop = new Map(coops.map((c) => [String(c._id), c.nombre]));

  // Totales sobre todas las entregas (no solo las últimas 100 del listado)
  const grupos = await runWithoutTenant(async () => await EntregaVecino.aggregate([
    { $match: { usuario: new mongoose.Types.ObjectId(req.user.sub) } },
    { $group: { _id: '$estado', n: { $sum: 1 }, volumen: { $sum: '$volumen' }, puntos: { $sum: '$puntos' }, kg: { $sum: { $ifNull: ['$kgAsignados', 0] } } } },
  ]));
  const g = Object.fromEntries(grupos.map((x) => [x._id, x]));
  const pendientes = await runWithoutTenant(async () => await EntregaVecino.find({ usuario: req.user.sub, estado: 'pendiente' }).select('volumen materiales').lean());
  const resumen = {
    pendientes: g.pendiente?.n ?? 0,
    puntosEstimados: pendientes.reduce((s, e) => s + puntosEstimados(e.volumen, e.materiales), 0),
    validadas: g.validada?.n ?? 0,
    puntosValidados: g.validada?.puntos ?? 0,
    kgValidados: Math.round((g.validada?.kg ?? 0) * 100) / 100,
    rechazadas: g.rechazada?.n ?? 0,
  };

  res.json({
    resumen,
    items: items.map((e) => ({
      _id: e._id, fecha: e.createdAt, punto: e.punto?.nombre, materiales: e.materiales, tamano: e.tamano, cantidad: e.cantidad,
      estado: e.estado, kg: e.kgAsignados ?? null, puntos: e.puntos, lote: e.lote?.codigo, pesadoEn: e.lote?.pesadoEn ?? null,
      cooperativa: nombreCoop.get(String(e.coop)) ?? null,
      materialesLote: (e.lote?.pesos ?? []).map((p) => MATERIALES.find((m) => m.id === p.material)?.label ?? p.material),
    })),
  });
});

// ======================= Público =======================

/** Puntos de acopio activos y kilos recuperados en cada uno (página de inicio para vecinos). */
export const acopioPublicoRouter = Router();

acopioPublicoRouter.get('/puntos', async (_req, res) => {
  const puntos = await PuntoAcopio.find({ activo: true }).select('nombre tipo direccion horario lat lng coop recibe').lean();
  const kilos = await EntregaVecino.aggregate([
    { $match: { estado: 'validada' } },
    { $group: { _id: '$punto', kg: { $sum: '$kgAsignados' }, vecinos: { $addToSet: '$usuario' } } },
  ]);
  const porPunto = new Map(kilos.map((k) => [String(k._id), k]));
  const coops = await Organization.find({ _id: { $in: [...new Set(puntos.map((p) => String(p.coop)))] } }).select('nombre').lean();
  const nombreCoop = new Map(coops.map((c) => [String(c._id), c.nombre]));
  const items = puntos.map((p) => {
    const k = porPunto.get(String(p._id));
    return {
      nombre: p.nombre, tipo: p.tipo, direccion: p.direccion, horario: p.horario, lat: p.lat, lng: p.lng,
      recibe: (p.recibe?.length ? p.recibe : ['secos']).map((r) => ({ id: r, label: RECIBE[r] ?? r, especial: ESPECIALES.includes(r) })),
      cooperativa: nombreCoop.get(String(p.coop)) ?? null,
      kgRecuperados: Math.round((k?.kg ?? 0) * 10) / 10,
      vecinos: k?.vecinos.length ?? 0,
    };
  }).sort((a, b) => b.kgRecuperados - a.kgRecuperados);
  res.set('Cache-Control', 'public, max-age=300');
  res.json({ items });
});

/**
 * Copa Ecolonias: ranking de lugares de entrega por kilos validados por vecino que entregó,
 * para que un club chico pueda ganarle a uno grande. periodo = 'mes' (mes en curso) o 'total'.
 */
acopioPublicoRouter.get('/ranking', async (req, res) => {
  const periodo = req.query.periodo === 'total' ? 'total' : 'mes';
  const match = { estado: 'validada' };
  if (periodo === 'mes') {
    const ahora = new Date(new Date().toLocaleString('en-US', { timeZone: 'America/Argentina/Buenos_Aires' }));
    match.createdAt = { $gte: new Date(Date.UTC(ahora.getFullYear(), ahora.getMonth(), 1, 3)) }; // 00:00 en Argentina
  }
  const [puntos, kilos] = await Promise.all([
    PuntoAcopio.find({ activo: true }).select('nombre tipo direccion').lean(),
    EntregaVecino.aggregate([
      { $match: match },
      { $group: { _id: '$punto', kg: { $sum: '$kgAsignados' }, vecinos: { $addToSet: '$usuario' }, entregas: { $sum: 1 } } },
    ]),
  ]);
  const porPunto = new Map(kilos.map((k) => [String(k._id), k]));
  const r1 = (n) => Math.round((n ?? 0) * 10) / 10;
  const items = puntos.map((p) => {
    const k = porPunto.get(String(p._id));
    const vecinos = k?.vecinos.length ?? 0;
    return { nombre: p.nombre, tipo: p.tipo, direccion: p.direccion, kg: r1(k?.kg), vecinos, entregas: k?.entregas ?? 0, kgPorVecino: vecinos ? r1(k.kg / vecinos) : 0 };
  }).sort((a, b) => b.kgPorVecino - a.kgPorVecino || b.kg - a.kg || a.nombre.localeCompare(b.nombre));
  res.set('Cache-Control', 'public, max-age=120');
  res.json({ periodo, items, totalKg: r1(items.reduce((s, i) => s + i.kg, 0)), totalVecinos: items.reduce((s, i) => s + i.vecinos, 0) });
});

/** Constancia pública de un lote pesado: kilos por material, lugar, cooperativa y fecha. Sin datos de vecinos. */
acopioPublicoRouter.get('/constancias/:codigo', async (req, res) => {
  const codigo = String(req.params.codigo).trim().toUpperCase().slice(0, 40);
  const lote = await LoteAcopio.findOne({ codigo, estado: 'pesado' }).setOptions({ sinTenant: true }).lean();
  if (!lote) throw new HttpError(404, 'No encontramos un lote pesado con ese código.');
  const [punto, coop] = await Promise.all([
    PuntoAcopio.findById(lote.punto).setOptions({ sinTenant: true }).select('nombre direccion coop').lean(),
    Organization.findById(lote.coop).select('nombre').lean(),
  ]);
  const r1 = (n) => Math.round((n ?? 0) * 10) / 10;
  res.set('Cache-Control', 'public, max-age=600');
  res.json({
    codigo: lote.codigo, pesadoEn: lote.pesadoEn,
    lugar: punto ? { nombre: punto.nombre, direccion: punto.direccion } : null,
    cooperativa: coop?.nombre ?? null,
    pesos: (lote.pesos ?? []).filter((p) => p.kg > 0).map((p) => ({ material: p.material, label: MATERIALES.find((m) => m.id === p.material)?.label ?? p.material, kg: r1(p.kg) })),
    brutoKg: r1(lote.brutoKg), rechazoKg: r1(lote.rechazoKg), netoKg: r1(lote.netoKg),
    entregas: lote.entregasAceptadas ?? lote.entregas ?? 0,
  });
});

/** Impacto acumulado, con los kilos que pesaron las cooperativas (página /impacto). */
acopioPublicoRouter.get('/impacto', async (_req, res) => {
  const desde = new Date();
  desde.setMonth(desde.getMonth() - 11, 1);
  desde.setHours(0, 0, 0, 0);
  const [totales] = await LoteAcopio.aggregate([
    { $match: { estado: 'pesado' } },
    { $group: { _id: null, lotes: { $sum: 1 }, netoKg: { $sum: '$netoKg' }, rechazoKg: { $sum: '$rechazoKg' } } },
  ]);
  const porMaterial = await LoteAcopio.aggregate([
    { $match: { estado: 'pesado' } },
    { $unwind: '$pesos' },
    { $group: { _id: '$pesos.material', kg: { $sum: '$pesos.kg' } } },
  ]);
  const porMes = await LoteAcopio.aggregate([
    { $match: { estado: 'pesado', pesadoEn: { $gte: desde } } },
    { $group: { _id: { $dateToString: { format: '%Y-%m', date: '$pesadoEn', timezone: 'America/Argentina/Buenos_Aires' } }, kg: { $sum: '$netoKg' } } },
    { $sort: { _id: 1 } },
  ]);
  const [vecinos] = await EntregaVecino.aggregate([
    { $match: { estado: 'validada' } },
    { $group: { _id: null, usuarios: { $addToSet: '$usuario' }, entregas: { $sum: 1 }, puntos: { $sum: '$puntos' } } },
  ]);
  const puntosActivos = await PuntoAcopio.countDocuments({ activo: true });
  const comercios = await ComercioAdherido.countDocuments({ activo: true });

  const r1 = (n) => Math.round((n ?? 0) * 10) / 10;
  const orden = new Map(MATERIALES.map((m, i) => [m.id, i]));
  res.set('Cache-Control', 'public, max-age=300');
  res.json({
    kgRecuperados: r1(totales?.netoKg),
    kgRechazados: r1(totales?.rechazoKg),
    lotes: totales?.lotes ?? 0,
    vecinos: vecinos?.usuarios.length ?? 0,
    entregas: vecinos?.entregas ?? 0,
    puntosRepartidos: vecinos?.puntos ?? 0,
    puntosDeEntrega: puntosActivos,
    comerciosAdheridos: comercios,
    porMaterial: porMaterial
      .map((m) => ({ material: m._id, label: MATERIALES.find((x) => x.id === m._id)?.label ?? m._id, kg: r1(m.kg) }))
      .sort((a, b) => b.kg - a.kg || (orden.get(a.material) ?? 99) - (orden.get(b.material) ?? 99)),
    porMes: porMes.map((m) => ({ mes: m._id, kg: r1(m.kg) })),
  });
});
