import { Router } from 'express';
import { z } from 'zod';
import { HttpError } from '../../middleware/error.js';
import { ComercioAdherido, RUBROS, vistaPublica } from './comercio.model.js';

const opt = z.string().trim().optional().transform((v) => v || undefined);
const comercioInput = z.object({
  nombre: z.string().trim().min(2, 'Falta el nombre'),
  rubro: z.enum(RUBROS).optional(),
  direccion: opt,
  ciudad: opt,
  horario: opt,
  lat: z.number().min(-90).max(90).nullish(),
  lng: z.number().min(-180).max(180).nullish(),
  beneficio: z.string().trim().min(2, 'Falta el beneficio'),
  puntos: z.number().int().min(1, 'Los puntos tienen que ser al menos 1'),
  topeMensual: z.number().int().min(1).nullish(),
  condiciones: opt,
  instagram: opt,
  web: opt,
  responsable: opt,
  whatsapp: opt,
  notas: opt,
  activo: z.boolean().optional(),
});

// ---- Administración (solo la plataforma) ----
export const comerciosAdminRouter = Router();

comerciosAdminRouter.get('/', async (_req, res) => {
  res.json({ items: await ComercioAdherido.find().sort('nombre').lean(), rubros: RUBROS });
});

comerciosAdminRouter.post('/', async (req, res) => {
  res.status(201).json(await ComercioAdherido.create(comercioInput.parse(req.body)));
});

comerciosAdminRouter.patch('/:id', async (req, res) => {
  const data = comercioInput.partial().parse(req.body);
  const doc = await ComercioAdherido.findByIdAndUpdate(req.params.id, data, { new: true, runValidators: true });
  if (!doc) throw new HttpError(404, 'Comercio no encontrado');
  res.json(doc);
});

// ---- Público (mapa y lista de la página de inicio) ----
export const comerciosPublicoRouter = Router();

comerciosPublicoRouter.get('/', async (_req, res) => {
  const items = await ComercioAdherido.find({ activo: true }).sort('nombre').lean();
  res.set('Cache-Control', 'public, max-age=300');
  res.json({ items: items.map(vistaPublica) });
});
