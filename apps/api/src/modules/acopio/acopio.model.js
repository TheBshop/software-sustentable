import mongoose from 'mongoose';
import { tenantPlugin } from '../../lib/tenancy.js';
import { TAMANOS, MATERIALES } from './reparto.js';

const { ObjectId } = mongoose.Schema.Types;

export const TIPOS_PUNTO = ['club', 'escuela', 'comercio', 'vecinal', 'otro'];
export const MATERIALES_ENTREGA = MATERIALES.map((m) => m.id);

/** Qué recibe un lugar de entrega: reciclables secos y, si tiene contenedor especial, residuos especiales. */
export const RECIBE = {
  secos: 'Reciclables secos',
  vidrio: 'Vidrio',
  tapitas: 'Tapitas',
  pilas: 'Pilas y baterías',
  aceite: 'Aceite de cocina usado',
  electronicos: 'Electrónicos chicos',
  textil: 'Ropa y textiles',
};
export const ESPECIALES = ['pilas', 'aceite', 'electronicos', 'textil'];

// Punto de acopio (club, escuela, comercio) con un QR fijo. Lo administra la cooperativa que retira.
const puntoSchema = new mongoose.Schema({
  nombre: { type: String, required: true, trim: true },
  tipo: { type: String, enum: TIPOS_PUNTO, default: 'club' },
  direccion: String,
  horario: String, // "Sábados 9 a 12"
  lat: Number,
  lng: Number,
  codigo: { type: String, required: true }, // va en el QR: /entregar/<codigo>
  recibe: { type: [{ type: String, enum: Object.keys(RECIBE) }], default: ['secos'] },
  activo: { type: Boolean, default: true },
}, { timestamps: true });
puntoSchema.plugin(tenantPlugin);
puntoSchema.index({ codigo: 1 }, { unique: true });

export const PuntoAcopio = mongoose.model('PuntoAcopio', puntoSchema);

// Lote de acopio: lo que se juntó en un punto hasta que la cooperativa lo retira y lo pesa.
const pesoSchema = new mongoose.Schema({ material: { type: String, enum: MATERIALES_ENTREGA }, kg: Number }, { _id: false });

const loteAcopioSchema = new mongoose.Schema({
  codigo: String, // ACO-2026-000001
  punto: { type: ObjectId, ref: 'PuntoAcopio', required: true },
  estado: { type: String, enum: ['abierto', 'pesado'], default: 'abierto', index: true },
  pesos: [pesoSchema],
  brutoKg: Number,
  rechazoKg: { type: Number, default: 0 },
  netoKg: Number,
  entregas: { type: Number, default: 0 },
  entregasAceptadas: Number,
  puntosRepartidos: Number,
  puntosPorKg: Number, // promedio ponderado por material con que se repartió
  pesadoEn: Date,
  pesadoPor: { type: ObjectId, ref: 'User' },
  observaciones: String,
}, { timestamps: true });
loteAcopioSchema.plugin(tenantPlugin);
// Un solo lote abierto por punto: las entregas nuevas se suman a ese
loteAcopioSchema.index({ punto: 1 }, { name: 'un_lote_abierto_por_punto', unique: true, partialFilterExpression: { estado: 'abierto' } });

export const LoteAcopio = mongoose.model('LoteAcopio', loteAcopioSchema);

// Entrega de un vecino en un punto. Queda pendiente hasta que se pesa su lote.
const entregaSchema = new mongoose.Schema({
  usuario: { type: ObjectId, ref: 'User', required: true, index: true },
  punto: { type: ObjectId, ref: 'PuntoAcopio', required: true },
  lote: { type: ObjectId, ref: 'LoteAcopio', required: true, index: true },
  materiales: [{ type: String, enum: MATERIALES_ENTREGA }],
  tamano: { type: String, enum: Object.keys(TAMANOS), required: true },
  cantidad: { type: Number, default: 1, min: 1, max: 10 },
  volumen: { type: Number, required: true },
  estado: { type: String, enum: ['pendiente', 'validada', 'rechazada'], default: 'pendiente', index: true },
  kgAsignados: Number,
  puntos: { type: Number, default: 0 },
  validadaEn: Date,
}, { timestamps: true });
entregaSchema.plugin(tenantPlugin);

export const EntregaVecino = mongoose.model('EntregaVecino', entregaSchema);
