import { beforeAll, afterAll, describe, it, expect } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { ProductoReciclado } from '../src/modules/trazabilidad/trazabilidad.model.js';
import { setupSeed, NV, LITORAL } from './helpers.js';

const app = createApp();
let ctx;
beforeAll(async () => {
  ctx = await setupSeed(app);
});
afterAll(() => ctx.teardown());

const lote = (extra = {}) => ({
  tipo: 'plastico_pet',
  pesoKg: 12.5,
  origenTipo: 'gran_generador',
  generador: { nombre: 'Supermercado X', cuit: '30-11111111-1', direccion: 'San Martín 100', ciudad: 'Paraná' },
  transportista: { nombre: 'Fletes Sur', patente: 'AB123CD' },
  ...extra,
});
const crear = (email = NV) => request(app).post('/api/trazabilidad').set(ctx.as(email)).send({ nombre: 'Ecoladrillo serie 12', categoria: 'ecoladrillo', lotes: [lote(), lote({ tipo: 'carton', pesoKg: 30 })] });

describe('Trazabilidad con códigos por lote y cadena sellada', () => {
  it('cada lote recibe un código correlativo y la cadena queda íntegra', async () => {
    const p = (await crear().expect(201)).body;
    const anio = new Date().getFullYear();
    expect(p.lotes[0].codigo).toMatch(new RegExp(`^[A-Z]{2,4}-${anio}-\\d{6}$`));
    expect(p.lotes[1].codigo).not.toBe(p.lotes[0].codigo);
    expect(p.lotes[0].eventos[0].hash).toMatch(/^[0-9a-f]{64}$/);

    const v = (await request(app).get(`/api/trazabilidad/${p._id}/verificar`).set(ctx.as(NV)).expect(200)).body;
    expect(v).toMatchObject({ estado: 'integra', problemas: [] });
  });

  it('los eventos nuevos se sellan y siguen la cadena', async () => {
    const p = (await crear().expect(201)).body;
    const loteId = p.lotes[0]._id;
    await request(app).post(`/api/trazabilidad/${p._id}/lotes/${loteId}/eventos`).set(ctx.as(NV)).send({ etapa: 'recepcion', observaciones: 'Recibido en planta' }).expect(200);
    await request(app).post(`/api/trazabilidad/${p._id}/lotes`).set(ctx.as(NV)).send([lote({ tipo: 'vidrio', pesoKg: 8 })]).expect(200);
    await request(app).patch(`/api/trazabilidad/${p._id}/estado`).set(ctx.as(NV)).send({ estado: 'disponible' }).expect(200);
    const v = (await request(app).get(`/api/trazabilidad/${p._id}/verificar`).set(ctx.as(NV)).expect(200)).body;
    expect(v.estado).toBe('integra');
  });

  it('un cambio directo en la base rompe la cadena', async () => {
    const p = (await crear().expect(201)).body;
    await ProductoReciclado.collection.updateOne({ _id: new ProductoReciclado.base.Types.ObjectId(p._id) }, { $set: { 'lotes.0.pesoKg': 50 } });
    const v = (await request(app).get(`/api/trazabilidad/${p._id}/verificar`).set(ctx.as(NV)).expect(200)).body;
    expect(v.estado).toBe('rota');
    expect(v.problemas.join(' ')).toContain(p.lotes[0].codigo);
  });

  it('la etiqueta del lote trae su código y un QR a su página pública', async () => {
    const p = (await crear().expect(201)).body;
    const e = (await request(app).get(`/api/trazabilidad/${p._id}/lotes/${p.lotes[0]._id}/etiqueta`).set(ctx.as(NV)).expect(200)).body;
    expect(e.codigo).toBe(p.lotes[0].codigo);
    expect(e.url).toContain('/trazabilidad/lote/');
    expect(e.qr).toMatch(/^data:image\/png;base64,/);

    const token = e.url.split('/trazabilidad/lote/')[1];
    const pub = (await request(app).get(`/api/public/trazabilidad/lote/${token}`).expect(200)).body;
    expect(pub.loteDestacado).toBe(p.lotes[0].codigo);
    expect(pub.integridad.estado).toBe('integra');
  });

  it('la página pública no muestra CUIT, dirección del generador ni patente', async () => {
    const p = (await crear().expect(201)).body;
    const pub = (await request(app).get(`/api/public/trazabilidad/${p.qrToken}`).expect(200)).body;
    const texto = JSON.stringify(pub);
    expect(texto).not.toContain('30-11111111-1');
    expect(texto).not.toContain('San Martín 100');
    expect(texto).not.toContain('AB123CD');
    expect(pub.lotes[0].generador).toEqual({ ciudad: 'Paraná' });
    expect(pub.lotes[0].codigo).toBe(p.lotes[0].codigo);
    expect(pub.integridad).toMatchObject({ estado: 'integra', retroactivo: false });
    expect(pub.cooperativa?.nombre).toBeTruthy();
  });

  it('otra organización no puede verificar ni pedir etiquetas de productos ajenos', async () => {
    const p = (await crear().expect(201)).body;
    await request(app).get(`/api/trazabilidad/${p._id}/verificar`).set(ctx.as(LITORAL)).expect(404);
    await request(app).get(`/api/trazabilidad/${p._id}/lotes/${p.lotes[0]._id}/etiqueta`).set(ctx.as(LITORAL)).expect(404);
  });
});
