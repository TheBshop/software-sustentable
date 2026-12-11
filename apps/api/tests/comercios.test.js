import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { setupSeed, NV, SUPERADMIN } from './helpers.js';

const app = createApp();
let ctx;
beforeAll(async () => { ctx = await setupSeed(app); });
afterAll(() => ctx.teardown());

describe('comercios adheridos', () => {
  let id;

  it('la plataforma da de alta un comercio con su beneficio y ubicación', async () => {
    const res = await request(app).post('/api/admin/comercios').set(ctx.as(SUPERADMIN)).send({
      nombre: 'Verdulería Don José', rubro: 'verduleria', direccion: 'Urquiza 1200', lat: -31.733, lng: -60.529,
      beneficio: '10% de descuento', puntos: 300, topeMensual: 50, responsable: 'José', whatsapp: '3434000000',
    });
    expect(res.status).toBe(201);
    id = res.body._id;
  });

  it('una cooperativa no puede administrar comercios', async () => {
    const res = await request(app).post('/api/admin/comercios').set(ctx.as(NV)).send({ nombre: 'X', beneficio: 'Y', puntos: 1 });
    expect(res.status).toBe(403);
  });

  it('la lista pública muestra el beneficio y la ubicación, sin datos internos', async () => {
    const res = await request(app).get('/api/public/comercios');
    expect(res.status).toBe(200);
    const c = res.body.items.find((x) => x.nombre === 'Verdulería Don José');
    expect(c).toMatchObject({ beneficio: '10% de descuento', puntos: 300, lat: -31.733 });
    expect(c.whatsapp).toBeUndefined();
    expect(c.responsable).toBeUndefined();
  });

  it('un comercio dado de baja deja de aparecer', async () => {
    await request(app).patch(`/api/admin/comercios/${id}`).set(ctx.as(SUPERADMIN)).send({ activo: false });
    const res = await request(app).get('/api/public/comercios');
    expect(res.body.items.find((x) => x.nombre === 'Verdulería Don José')).toBeUndefined();
  });
});
