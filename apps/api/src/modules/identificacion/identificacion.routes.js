import { Router } from 'express';
import { z } from 'zod';
import multer from 'multer';
import { Identificacion } from './identificacion.model.js';
import { identificarResiduos } from '../../lib/ia-residuos.js';
import { storage } from '../../lib/storage.js';
import { HttpError } from '../../middleware/error.js';

const subirImagen = multer({ storage: multer.memoryStorage(), limits: { fileSize: 10 * 1024 * 1024 }, fileFilter: (_r, f, cb) => cb(null, f.mimetype.startsWith('image/')) });

const FUENTES = ['gps', 'foto', 'manual', 'direccion'];
const lat = z.coerce.number().min(-90).max(90);
const lng = z.coerce.number().min(-180).max(180);

// Ubicación que llega con la foto (multipart: todo viene como texto)
const ubicacionForm = z.object({
  lat: lat.optional(),
  lng: lng.optional(),
  precision: z.coerce.number().min(0).optional(),
  direccion: z.string().trim().max(200).optional(),
  fuente: z.enum(FUENTES).optional(),
});

const texto = (max) => z.string().trim().max(max).nullish();
const itemZ = z.object({
  tipo: z.string().trim().min(1, 'Indicá qué residuo es').max(120),
  material: texto(80),
  categoria: texto(40),
  reciclable: z.boolean().nullish(),
  peligroso: z.boolean().nullish(),
  caracteristica_peligrosidad: texto(40),
  corriente: texto(80),
  cantidad_estimada: texto(80),
  estado: texto(40),
  contenedor: texto(80),
  reutilizacion: texto(300),
  consejo: texto(300),
});

// Revisión de la persona: corrige los residuos y completa la ubicación
const revisionZ = z.object({
  items: z.array(itemZ).max(50),
  ubicacion: z.object({
    lat: lat.nullable().optional(),
    lng: lng.nullable().optional(),
    direccion: z.string().trim().max(200).optional(),
    fuente: z.enum(FUENTES).optional(),
  }).optional(),
  notas: z.string().trim().max(500).optional(),
});

/** Arma la ubicación solo si hay coordenadas completas o una dirección. */
function armarUbicacion({ lat, lng, precision, direccion, fuente }) {
  const tieneCoords = lat != null && lng != null;
  if (!tieneCoords && !direccion) return undefined;
  return {
    ...(tieneCoords && { lat, lng, precision }),
    direccion: direccion || undefined,
    fuente: tieneCoords ? fuente ?? 'gps' : 'direccion',
  };
}

export const identificacionRouter = Router();

identificacionRouter.post('/analizar', subirImagen.single('foto'), async (req, res) => {
  if (!req.file) throw new HttpError(422, 'Adjuntá la foto en el campo "foto"');
  const datosUbicacion = ubicacionForm.parse({
    lat: req.body.lat || undefined,
    lng: req.body.lng || undefined,
    precision: req.body.precision || undefined,
    direccion: req.body.direccion || undefined,
    fuente: req.body.fuente || undefined,
  });

  const resultado = await identificarResiduos(req.file.buffer, req.file.mimetype);
  if (!resultado.disponible) throw new HttpError(503, 'La identificación con IA no está configurada en el servidor');

  const fotoUrl = await storage.save(req.file.buffer, { prefix: 'identificacion', mimetype: req.file.mimetype });
  const items = Array.isArray(resultado.datos.items) ? resultado.datos.items.slice(0, 50) : [];

  const doc = await Identificacion.create({
    foto: fotoUrl,
    ubicacion: armarUbicacion(datosUbicacion),
    items,
    itemsIa: items,
    observaciones: resultado.datos.observaciones,
    recomendacion: resultado.datos.recomendacion,
    fueraDelContenedor: resultado.datos.fuera_del_contenedor === true,
    privacidad: {
      patentes: resultado.datos.privacidad?.patentes === true,
      caras: resultado.datos.privacidad?.caras === true,
    },
    usuario: req.user.sub,
    notas: req.body.notas || undefined,
  });

  res.status(201).json(doc);
});

identificacionRouter.get('/', async (req, res) => {
  const filtro = {};
  if (req.query.conUbicacion === '1') filtro['ubicacion.lat'] = { $ne: null };
  const items = await Identificacion.find(filtro).sort('-createdAt').limit(200).select('-itemsIa').populate('usuario', 'nombre');
  res.json({ items });
});

identificacionRouter.get('/:id', async (req, res) => {
  const doc = await Identificacion.findById(req.params.id).populate('usuario', 'nombre');
  if (!doc) throw new HttpError(404, 'Registro no encontrado');
  res.json(doc);
});

// Confirmar o corregir lo que identificó la IA
identificacionRouter.patch('/:id', async (req, res) => {
  const data = revisionZ.parse(req.body);
  const doc = await Identificacion.findById(req.params.id);
  if (!doc) throw new HttpError(404, 'Registro no encontrado');

  doc.items = data.items;
  if (data.ubicacion) {
    const actual = doc.ubicacion?.toObject?.() ?? {};
    const sinCoords = data.ubicacion.lat === null || data.ubicacion.lng === null;
    const nuevaLat = sinCoords ? undefined : data.ubicacion.lat ?? actual.lat;
    const nuevaLng = sinCoords ? undefined : data.ubicacion.lng ?? actual.lng;
    const mismasCoords = nuevaLat === actual.lat && nuevaLng === actual.lng;
    doc.ubicacion = armarUbicacion({
      lat: nuevaLat,
      lng: nuevaLng,
      precision: mismasCoords ? actual.precision : undefined,
      direccion: data.ubicacion.direccion ?? actual.direccion,
      fuente: data.ubicacion.fuente ?? actual.fuente,
    });
  }
  if (data.notas !== undefined) doc.notas = data.notas || undefined;
  doc.revisado = true;
  doc.revisadoPor = req.user.sub;
  doc.revisadoEn = new Date();
  await doc.save();
  res.json(doc);
});

identificacionRouter.delete('/:id', async (req, res) => {
  const doc = await Identificacion.findByIdAndDelete(req.params.id);
  if (!doc) throw new HttpError(404, 'Registro no encontrado');
  res.json({ eliminado: true });
});
