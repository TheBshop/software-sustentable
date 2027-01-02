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
  aporta: z.enum(['beneficio', 'carton']).optional(),
  beneficio: z.string().trim().min(2, 'Falta el beneficio').optional(),
  puntos: z.number().int().min(1, 'Los puntos tienen que ser al menos 1').optional(),
  topeMensual: z.number().int().min(1).nullish(),
  condiciones: opt,
  instagram: opt,
  web: opt,
  whatsappClientes: opt,
  logo: z.string().regex(/^data:image\/(png|jpe?g|webp);base64,/, 'El logo tiene que ser una imagen').max(120_000, 'El logo es muy pesado').nullish(),
  responsable: opt,
  whatsapp: opt,
  notas: opt,
  activo: z.boolean().optional(),
  estado: z.enum(['pendiente', 'aprobado', 'rechazado']).optional(),
});

// Lo que puede mandar un comercio al postularse: sin tope, notas ni estado.
const solicitudInput = comercioInput.pick({
  nombre: true, rubro: true, direccion: true, horario: true, lat: true, lng: true, beneficio: true, puntos: true,
  condiciones: true, instagram: true, web: true, whatsappClientes: true, logo: true, responsable: true, whatsapp: true,
}).extend({
  responsable: z.string().trim().min(2, 'Falta el nombre de quien atiende'),
  whatsapp: z.string().trim().min(6, 'Falta un WhatsApp de contacto'),
  emailContacto: z.string().trim().email('El email no es válido').optional().or(z.literal('').transform(() => undefined)),
  sitio: z.string().optional(), // trampa para bots: un humano no lo ve ni lo completa
});

// ---- Administración (solo la plataforma) ----
export const comerciosAdminRouter = Router();

comerciosAdminRouter.get('/', async (_req, res) => {
  res.json({ items: await ComercioAdherido.find().sort('nombre').lean(), rubros: RUBROS });
});

const conBeneficio = (d) => {
  if (d.aporta !== 'carton' && (!d.beneficio || !d.puntos)) throw new HttpError(400, 'Falta el beneficio y los puntos que cuesta');
  return d;
};
comerciosAdminRouter.post('/', async (req, res) => {
  res.status(201).json(await ComercioAdherido.create(conBeneficio(comercioInput.parse(req.body))));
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
  const items = await ComercioAdherido.find({ activo: true, estado: { $ne: 'pendiente' }, aporta: { $ne: 'carton' } }).sort('nombre').lean();
  res.set('Cache-Control', 'public, max-age=300');
  res.json({ items: items.map(vistaPublica) });
});

// Un comercio se postula solo. Queda pendiente e inactivo hasta que la plataforma lo aprueba.
comerciosPublicoRouter.post('/solicitud', async (req, res) => {
  const { sitio, ...data } = solicitudInput.parse(req.body);
  conBeneficio(data);
  if (sitio) return res.status(201).json({ ok: true }); // bot: se ignora en silencio
  const pendientes = await ComercioAdherido.countDocuments({ estado: 'pendiente' });
  if (pendientes >= 200) throw new HttpError(429, 'Hay muchas solicitudes en revisión. Probá de nuevo en unos días.');
  await ComercioAdherido.create({ ...data, ciudad: 'Paraná', estado: 'pendiente', activo: false });
  res.status(201).json({ ok: true });
});
