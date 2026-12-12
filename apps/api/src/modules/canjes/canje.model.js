import mongoose from 'mongoose';

const { ObjectId } = mongoose.Schema.Types;

export const MINUTOS_VIGENCIA = 10;

// Canje de puntos por el beneficio de un comercio adherido. El vecino muestra el código en caja y el comercio lo valida.
const canjeSchema = new mongoose.Schema({
  usuario: { type: ObjectId, ref: 'User', required: true, index: true },
  comercio: { type: ObjectId, ref: 'ComercioAdherido', required: true, index: true },
  puntos: { type: Number, required: true, min: 1 },
  beneficio: { type: String, required: true }, // copia del beneficio al momento del canje
  codigo: { type: String, required: true }, // 4 dígitos, único entre los pendientes del comercio
  estado: { type: String, enum: ['pendiente', 'usado', 'vencido', 'anulado'], default: 'pendiente', index: true },
  expiraEn: { type: Date, required: true },
  usadoEn: Date,
}, { timestamps: true });

// Un solo canje pendiente por vecino (evita gastar dos veces el mismo saldo en paralelo)
canjeSchema.index({ usuario: 1 }, { name: 'un_canje_pendiente_por_vecino', unique: true, partialFilterExpression: { estado: 'pendiente' } });
canjeSchema.index({ comercio: 1, codigo: 1, estado: 1 });

export const Canje = mongoose.model('Canje', canjeSchema);
