import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { setupSeed, NV, SUPERADMIN } from './helpers.js';

const app = createApp();
let ctx;
beforeAll(async () => { ctx = await setupSeed(app); });
afterAll(() => ctx.teardown());

describe('retiros de cartón en comercios', () => {
  let id, caja, recorrido;

  it('la plataforma da de alta un comercio que aporta cartón, sin beneficio', async () => {
    const res = await request(app).post('/api/admin/comercios').set(ctx.as(SUPERADMIN)).send({ nombre: 'Kiosco Cartón', aporta: 'carton', direccion: 'Urquiza 900' });
    expect(res.status).toBe(201);
    id = res.body._id;
    const sinBeneficio = await request(app).post('/api/admin/comercios').set(ctx.as(SUPERADMIN)).send({ nombre: 'Otro' });
    expect(sinBeneficio.status).toBe(400);
  });

  it('no aparece en la lista pública de beneficios', async () => {
    const res = await request(app).get('/api/public/comercios');
    expect(res.body.items.find((c) => c.nombre === 'Kiosco Cartón')).toBeUndefined();
  });

  it('el comercio avisa desde su link que tiene cartón listo', async () => {
    const link = await request(app).post(`/api/admin/comercios/${id}/caja`).set(ctx.as(SUPERADMIN));
    caja = link.body.url.split('/caja/')[1];
    const r = await request(app).post(`/api/public/caja/${caja}/carton-listo`).send({ listo: true });
    expect(r.status).toBe(200);
    const info = await request(app).get(`/api/public/caja/${caja}`);
    expect(info.body).toMatchObject({ aporta: 'carton' });
    expect(info.body.cartonListo).toBeTruthy();
  });

  it('el recolector ve el recorrido y carga los kilos; el aviso se limpia', async () => {
    const link = await request(app).post('/api/admin/comercios/carton/link').set(ctx.as(SUPERADMIN)).send({ nombre: 'Juan' });
    recorrido = link.body.url.split('/recorrido/')[1];
    const r1 = await request(app).get(`/api/public/recorrido/${recorrido}`);
    expect(r1.status).toBe(200);
    expect(r1.body.listos.map((p) => p.nombre)).toContain('Kiosco Cartón');
    const carga = await request(app).post(`/api/public/recorrido/${recorrido}/retiros`).send({ comercio: id, kg: 12.5 });
    expect(carga.status).toBe(201);
    const r2 = await request(app).get(`/api/public/recorrido/${recorrido}`);
    expect(r2.body.listos).toHaveLength(0);
    expect(r2.body.hoy.kg).toBe(12.5);
  });

  it('el resumen del mes suma los kilos por comercio; una cooperativa no lo ve', async () => {
    const res = await request(app).get('/api/admin/comercios/carton/resumen').set(ctx.as(SUPERADMIN));
    expect(res.body.totalKg).toBe(12.5);
    expect(res.body.items[0]).toMatchObject({ nombre: 'Kiosco Cartón', kg: 12.5, retiros: 1 });
    const coop = await request(app).get('/api/admin/comercios/carton/resumen').set(ctx.as(NV));
    expect(coop.status).toBe(403);
  });

  it('un link nuevo anula el anterior', async () => {
    await request(app).post('/api/admin/comercios/carton/link').set(ctx.as(SUPERADMIN)).send({});
    const viejo = await request(app).get(`/api/public/recorrido/${recorrido}`);
    expect(viejo.status).toBe(404);
  });
});

describe('reporte mensual y calculadora para empresas', () => {
  it('el reporte del comercio suma los kilos del mes y estima el CO2', async () => {
    const alta = await request(app).post('/api/admin/comercios').set(ctx.as(SUPERADMIN)).send({ nombre: 'Hotel Cartón', aporta: 'carton' });
    const link = await request(app).post(`/api/admin/comercios/${alta.body._id}/caja`).set(ctx.as(SUPERADMIN));
    const token = link.body.url.split('/caja/')[1];
    await request(app).post('/api/admin/comercios/carton/retiros').set(ctx.as(SUPERADMIN)).send({ comercio: alta.body._id, kg: 20 });
    const r = await request(app).get(`/api/public/reporte/${token}`);
    expect(r.status).toBe(200);
    expect(r.body).toMatchObject({ kg: 20, co2: 18, comercio: { nombre: 'Hotel Cartón' } });
    expect((await request(app).get('/api/public/reporte/nada')).status).toBe(404);
  });

  it('una empresa deja sus datos y la plataforma los ve', async () => {
    const r = await request(app).post('/api/public/empresas/lead').send({ empresa: 'Hotel Costa', email: 'hola@hotel.com', personas: 30, estimadoKgMes: 200 });
    expect(r.status).toBe(201);
    const mal = await request(app).post('/api/public/empresas/lead').send({ empresa: 'X', email: 'no' });
    expect(mal.status).toBe(400);
    const lista = await request(app).get('/api/admin/comercios/leads').set(ctx.as(SUPERADMIN));
    expect(lista.body.items.some((l) => l.empresa === 'Hotel Costa')).toBe(true);
  });
});

describe('pedidos de retiro', () => {
  it('un vecino pide un retiro, aparece en el recorrido y el recolector lo cierra con los kilos', async () => {
    const r = await request(app).post('/api/public/empresas/retiro').send({ nombre: 'Ana', direccion: 'Córdoba 450', whatsapp: '3434111111', volumen: 'varias_bolsas' });
    expect(r.status).toBe(201);
    const link = await request(app).post('/api/admin/comercios/carton/link').set(ctx.as(SUPERADMIN)).send({ nombre: 'Juan' });
    const token = link.body.url.split('/recorrido/')[1];
    const rec = await request(app).get(`/api/public/recorrido/${token}`);
    const pedido = rec.body.pedidos.find((p) => p.nombre === 'Ana');
    expect(pedido).toBeTruthy();
    expect((await request(app).post(`/api/public/recorrido/${token}/pedidos/${pedido.id}`).send({ kg: 6 })).status).toBe(200);
    const despues = await request(app).get(`/api/public/recorrido/${token}`);
    expect(despues.body.pedidos.find((p) => p.nombre === 'Ana')).toBeUndefined();
    const resumen = await request(app).get('/api/admin/comercios/carton/resumen').set(ctx.as(SUPERADMIN));
    expect(resumen.body.items.find((i) => i.comercio === 'pedidos')).toMatchObject({ kg: 6, retiros: 1 });
  });
});
