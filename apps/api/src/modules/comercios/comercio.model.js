import mongoose from 'mongoose';

export const RUBROS = ['almacen', 'verduleria', 'panaderia', 'carniceria', 'dietetica', 'farmacia', 'cafe_bar', 'restaurante', 'indumentaria', 'libreria', 'ferreteria', 'servicios', 'otro'];

// Comercio adherido: ofrece un beneficio canjeable con puntos de reciclaje.
// Lo da de alta la plataforma o se postula solo desde /sumar-comercio (queda pendiente hasta que la plataforma lo aprueba).
const comercioSchema = new mongoose.Schema({
  nombre: { type: String, required: true, trim: true },
  rubro: { type: String, enum: RUBROS, default: 'otro' },
  direccion: { type: String, trim: true },
  ciudad: { type: String, trim: true, default: 'Paraná' },
  horario: String,
  lat: Number,
  lng: Number,
  // Qué aporta: un beneficio canjeable con puntos, o su cartón limpio y seco para el recorrido semanal.
  aporta: { type: String, enum: ['beneficio', 'carton'], default: 'beneficio', index: true },
  beneficio: { type: String, trim: true, required() { return this.aporta !== 'carton'; } }, // "10% de descuento"
  puntos: { type: Number, min: 1, required() { return this.aporta !== 'carton'; } }, // costo del beneficio en puntos
  cartonListo: Date, // el comercio avisó que tiene cartón para el próximo retiro; se limpia al retirar
  topeMensual: { type: Number, min: 1 }, // canjes por mes; vacío = sin tope
  condiciones: String,
  instagram: String,
  web: String,
  whatsappClientes: String, // WhatsApp público para que los vecinos consulten productos
  logo: String, // imagen chica (data URL, ~256px) que sube el comercio
  // Datos internos (no se publican)
  responsable: String,
  whatsapp: String,
  notas: String,
  cajaToken: { type: String, select: false, index: { unique: true, sparse: true } }, // link de caja para validar canjes
  pilotoDesde: { type: Date, default: Date.now },
  activo: { type: Boolean, default: true, index: true },
  estado: { type: String, enum: ['pendiente', 'aprobado', 'rechazado'], default: 'aprobado', index: true },
  emailContacto: String, // interno: lo deja el comercio al postularse
}, { timestamps: true });

export const ComercioAdherido = mongoose.model('ComercioAdherido', comercioSchema);

/** Lo que se muestra en la web pública (sin responsable, WhatsApp ni notas). */
export const vistaPublica = (c) => ({
  id: c._id, nombre: c.nombre, rubro: c.rubro, direccion: c.direccion, ciudad: c.ciudad, horario: c.horario,
  lat: c.lat, lng: c.lng, beneficio: c.beneficio, puntos: c.puntos, condiciones: c.condiciones, instagram: c.instagram, web: c.web,
  whatsappClientes: c.whatsappClientes, logo: c.logo,
});
