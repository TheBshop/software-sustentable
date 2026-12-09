// Sellos de la cadena de custodia. No usa base de datos: arma los documentos en memoria y simula
// el viaje de ida y vuelta a MongoDB con BSON, que es lo que importa para que las huellas coincidan.
import { describe, it, expect } from 'vitest';
import mongoose from 'mongoose';
import { ProductoReciclado } from '../src/modules/trazabilidad/trazabilidad.model.js';
import { sellarProducto, verificarProducto, prefijoDe, GENESIS } from '../src/modules/trazabilidad/sellos.js';

const { BSON } = mongoose.mongo;
const quien = { responsable: new mongoose.Types.ObjectId(), responsableNombre: 'Ana' };
const comoEnLaBase = (doc) => BSON.deserialize(BSON.serialize(doc.toObject({ depopulate: true })));

function nuevoProducto() {
  return new ProductoReciclado({
    nombre: 'Ecoladrillo serie 12',
    categoria: 'ecoladrillo',
    qrToken: 'tok-producto',
    lotes: [
      {
        codigo: 'CNV-2026-000001', tipo: 'pet', pesoKg: 12.5, origenTipo: 'gran_generador',
        generador: { nombre: 'Supermercado X', cuit: '30-11111111-1', ciudad: 'Paraná' },
        transportista: { nombre: 'Fletes Sur', patente: 'AB123CD' },
        eventos: [{ etapa: 'generacion', fecha: new Date('2026-12-01T10:00:00Z'), ...quien, observaciones: 'Lote registrado' }],
      },
      {
        codigo: 'CNV-2026-000002', tipo: 'carton', pesoKg: 30,
        eventos: [{ etapa: 'generacion', fecha: new Date('2026-12-01T11:00:00Z'), ...quien, observaciones: 'Lote registrado' }],
      },
    ],
    eventos: [{ etapa: 'generacion', fecha: new Date('2026-12-01T12:00:00Z'), ...quien, observaciones: 'Producto creado' }],
  });
}

async function sellado() {
  const doc = nuevoProducto();
  await sellarProducto(doc, quien);
  return doc;
}

describe('sellos de la cadena de custodia', () => {
  it('un producto recién sellado está íntegro, también leído desde la base', async () => {
    const doc = await sellado();
    expect(verificarProducto(doc).estado).toBe('integra');
    expect(verificarProducto(comoEnLaBase(doc))).toEqual({ estado: 'integra', problemas: [] });
    expect(doc.lotes[0].eventos[0].hashPrevio).toBe(GENESIS);
    expect(doc.lotes[0].eventos[0].hash).toMatch(/^[0-9a-f]{64}$/);
    expect(doc.lotes[0].qrToken).toBeTruthy();
    // El producto registra qué lotes lo forman, con la huella de origen de cada uno
    expect(doc.eventos[0].datos.lotes.map((l) => l.codigo)).toEqual(['CNV-2026-000001', 'CNV-2026-000002']);
  });

  it('detecta un peso cambiado en la base', async () => {
    const guardado = comoEnLaBase(await sellado());
    guardado.lotes[0].pesoKg = 20;
    const r = verificarProducto(guardado);
    expect(r.estado).toBe('rota');
    expect(r.problemas.join(' ')).toContain('CNV-2026-000001');
  });

  it('detecta un generador cambiado', async () => {
    const guardado = comoEnLaBase(await sellado());
    guardado.lotes[0].generador.cuit = '30-99999999-9';
    expect(verificarProducto(guardado).estado).toBe('rota');
  });

  it('detecta un evento intermedio editado', async () => {
    const doc = await sellado();
    doc.lotes[1].eventos.push({ etapa: 'recepcion', fecha: new Date('2026-12-02T09:00:00Z'), ...quien, observaciones: 'Recibido en planta' });
    doc.lotes[1].eventos.push({ etapa: 'clasificacion', fecha: new Date('2026-12-02T15:00:00Z'), ...quien, observaciones: 'Clasificado' });
    await sellarProducto(doc, quien);
    expect(verificarProducto(comoEnLaBase(doc)).estado).toBe('integra');

    const guardado = comoEnLaBase(doc);
    guardado.lotes[1].eventos[1].observaciones = 'Recibido en planta (2 bolsones)';
    const r = verificarProducto(guardado);
    expect(r.estado).toBe('rota');
    expect(r.problemas[0]).toContain('evento 2');
  });

  it('detecta un lote quitado o cambiado por otro', async () => {
    const quitado = comoEnLaBase(await sellado());
    quitado.lotes.pop();
    expect(verificarProducto(quitado).problemas.join(' ')).toContain('fue quitado');

    const otro = await sellado();
    const ajeno = nuevoProducto();
    ajeno.lotes[1].pesoKg = 300;
    await sellarProducto(ajeno, quien);
    const mezclado = comoEnLaBase(otro);
    mezclado.lotes[1] = comoEnLaBase(ajeno).lotes[1];
    expect(verificarProducto(mezclado).problemas.join(' ')).toContain('no coincide');
  });

  it('los eventos nuevos continúan la cadena sin rehacer lo anterior', async () => {
    const doc = await sellado();
    const huellaAnterior = doc.eventos[0].hash;
    doc.eventos.push({ etapa: 'entrega', fecha: new Date('2026-12-05T10:00:00Z'), ...quien, observaciones: 'Entregado' });
    await sellarProducto(doc, quien);
    expect(doc.eventos[0].hash).toBe(huellaAnterior);
    expect(doc.eventos[1].hashPrevio).toBe(huellaAnterior);
    expect(doc.eventos[1].secuencia).toBe(1);
    expect(verificarProducto(comoEnLaBase(doc)).estado).toBe('integra');
  });

  it('un producto cargado antes de los sellos figura "sin sellar" y se sella completo después', async () => {
    const viejo = nuevoProducto();
    expect(verificarProducto(viejo).estado).toBe('sin_sellar');
    await sellarProducto(viejo, quien);
    expect(viejo.selladoEn).toBeInstanceOf(Date);
    expect(verificarProducto(comoEnLaBase(viejo)).estado).toBe('integra');
  });

  it('arma el prefijo del código con las iniciales de la organización', () => {
    expect(prefijoDe('Cooperativa Nueva Vida')).toBe('CNV');
    expect(prefijoDe('Recicladora El Ñandú de Paraná')).toBe('RNP');
    expect(prefijoDe('')).toBe('LOTE');
  });
});
