import mongoose from 'mongoose';

// Retiro de cartón en un comercio que lo aporta en lugar de dar un beneficio.
const retiroCartonSchema = new mongoose.Schema({
  comercio: { type: mongoose.Schema.Types.ObjectId, ref: 'ComercioAdherido', required: true, index: true },
  kg: { type: Number, required: true, min: 0 },
  nota: { type: String, trim: true },
  recolector: { type: String, trim: true }, // nombre de quien retiró (del link de recorrido)
  fecha: { type: Date, default: Date.now, index: true },
}, { timestamps: true });
export const RetiroCarton = mongoose.model('RetiroCarton', retiroCartonSchema);

// Link del recolector: abre el recorrido del día en el celular, sin usuario ni contraseña.
const linkRecorridoSchema = new mongoose.Schema({
  nombre: { type: String, trim: true, default: 'Recolector' },
  token: { type: String, required: true, select: false, index: { unique: true } },
  activo: { type: Boolean, default: true },
}, { timestamps: true });
export const LinkRecorrido = mongoose.model('LinkRecorrido', linkRecorridoSchema);

// Empresa que dejó sus datos en la calculadora pública "¿Cuánto recicla tu empresa?".
const leadEmpresaSchema = new mongoose.Schema({
  empresa: { type: String, required: true, trim: true },
  contacto: { type: String, trim: true },
  email: { type: String, required: true, trim: true, lowercase: true },
  whatsapp: { type: String, trim: true },
  rubro: String,
  personas: Number,
  estimadoKgMes: Number,
  estado: { type: String, enum: ['nuevo', 'contactado', 'cliente', 'descartado'], default: 'nuevo' },
}, { timestamps: true });
export const LeadEmpresa = mongoose.model('LeadEmpresa', leadEmpresaSchema);

// Pedido de retiro de un vecino, oficina o comercio no adherido: entra en el recorrido del recolector.
const pedidoRetiroSchema = new mongoose.Schema({
  nombre: { type: String, required: true, trim: true },
  direccion: { type: String, required: true, trim: true },
  whatsapp: { type: String, required: true, trim: true },
  material: { type: String, enum: ['carton', 'papel', 'mezcla'], default: 'carton' },
  volumen: { type: String, enum: ['bolsa', 'varias_bolsas', 'mucho'], default: 'bolsa' },
  detalle: { type: String, trim: true },
  estado: { type: String, enum: ['pendiente', 'retirado', 'cancelado'], default: 'pendiente', index: true },
  kg: Number,
  retiradoEn: Date,
  recolector: String,
}, { timestamps: true });
export const PedidoRetiro = mongoose.model('PedidoRetiro', pedidoRetiroSchema);
