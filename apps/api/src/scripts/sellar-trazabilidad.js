// Sella la cadena de custodia de los productos cargados antes de que existieran los sellos,
// y da código a sus lotes. Correrlo una vez después de desplegar.
// Uso: MONGO_URI="..." npm run sellar-trazabilidad -w apps/api
// Es idempotente: los productos ya sellados no cambian. El sello de los datos anteriores queda
// marcado como retroactivo (fecha de sellado posterior a la de creación).
import mongoose from 'mongoose';
import { env } from '../config/env.js';
import { runWithTenant } from '../lib/tenancy.js';
import { ProductoReciclado } from '../modules/trazabilidad/trazabilidad.model.js';
import { sellarProducto } from '../modules/trazabilidad/sellos.js';

await mongoose.connect(env.mongoUri);
const pendientes = await ProductoReciclado.find({
  $or: [{ 'eventos.hash': { $exists: false } }, { 'lotes.codigo': { $exists: false } }, { 'lotes.eventos.hash': { $exists: false } }],
}).setOptions({ sinTenant: true });

let n = 0;
for (const doc of pendientes) {
  await runWithTenant(doc.coop, async () => {
    await sellarProducto(doc, { responsableNombre: 'Sellado inicial' });
    await doc.save();
  });
  n++;
  console.log(`${doc.nombre}: ${doc.lotes.map((l) => l.codigo).join(', ') || 'sin lotes'}`);
}
console.log(`Listo: ${n} productos sellados.`);
await mongoose.disconnect();
