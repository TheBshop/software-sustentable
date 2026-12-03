import mongoose from 'mongoose';
import { tenantPlugin } from '../../lib/tenancy.js';

const itemSchema = new mongoose.Schema({
  tipo: String,
  material: String,
  categoria: String,
  reciclable: Boolean,
  peligroso: Boolean,
  caracteristica_peligrosidad: String,
  corriente: String,
  cantidad_estimada: String,
  estado: String,
  contenedor: String,
  reutilizacion: String,
  consejo: String,
}, { _id: false });

const schema = new mongoose.Schema({
  foto: { type: String, required: true },
  ubicacion: {
    lat: Number,
    lng: Number,
    precision: Number,
    direccion: String,
    // De dónde salió: GPS del celular, datos de la foto, coordenadas cargadas a mano o solo una dirección
    fuente: { type: String, enum: ['gps', 'foto', 'manual', 'direccion'] },
  },
  items: [itemSchema],
  // Lo que propuso la IA, sin las correcciones de la persona (para medir cuánto acierta)
  itemsIa: [itemSchema],
  observaciones: String,
  recomendacion: String,
  fueraDelContenedor: Boolean,
  privacidad: { patentes: Boolean, caras: Boolean },
  // La persona revisó y confirmó (o corrigió) lo que identificó la IA
  revisado: { type: Boolean, default: false },
  revisadoPor: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  revisadoEn: Date,
  usuario: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  notas: String,
}, { timestamps: true });

schema.plugin(tenantPlugin);

export const Identificacion = mongoose.model('Identificacion', schema);
