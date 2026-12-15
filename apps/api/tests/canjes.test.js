import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { setupSeed, NV, SUPERADMIN } from './helpers.js';

const app = createApp();
let ctx;
let vecino;
let comercioId;
let caja;

beforeAll(async () => {
  ctx = await setupSeed(app);
  const reg = await request(app).post('/api/auth/register-vecino')
    .send({ nombre: 'Ana Pérez', email: 'ana.canje@vecinos.local', password: 'Vecino1234!', provincia: 'Entre Ríos', municipio: 'Paraná' });
  vecino = { Authorization: `Bearer ${reg.body.token}` };

  // La cooperativa crea un punto, el vecino entrega y se pesa: 20 kg de cartón = 200 puntos
  const punto = (await request(app).post('/api/acopio/puntos').set(ctx.as(NV)).send({ nombre: 'Club Canje' })).body;
  await request(app).post('/api/vecino/entregas').set(vecino).send({ codigo: punto.codigo, materiales: ['carton_papel'], tamano: 'bolsa_consorcio' });
  const lote = (await request(app).get('/api/acopio/lotes?estado=abierto').set(ctx.as(NV))).body.items[0];
  await request(app).post(`/api/acopio/lotes/${lote._id}/pesar`).set(ctx.as(NV)).send({ pesos: [{ material: 'carton_papel', kg: 20 }] });

  comercioId = (await request(app).post('/api/admin/comercios').set(ctx.as(SUPERADMIN))
    .send({ nombre: 'Panadería Sol', beneficio: '10% de descuento', puntos: 150, topeMensual: 1 })).body._id;
  caja = (await request(app).post(`/api/admin/comercios/${comercioId}/caja`).set(ctx.as(SUPERADMIN))).body.url.split('/caja/')[1];
});
afterAll(() => ctx.teardown());

describe('canje de puntos en comercios', () => {
  let codigo;

  it('el vecino ve su saldo, el beneficio y si le alcanza', async () => {
    const res = await request(app).get('/api/vecino/beneficios').set(vecino);
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ ganados: 200, saldo: 200 });
    expect(res.body.comercios.find((c) => c.nombre === 'Panadería Sol')).toMatchObject({ alcanza: true, faltan: 0 });
  });

  it('genera un código de 4 números que reserva los puntos', async () => {
    const res = await request(app).post('/api/vecino/canjes').set(vecino).send({ comercio: comercioId });
    expect(res.status).toBe(201);
    expect(res.body.codigo).toMatch(/^\d{4}$/);
    codigo = res.body.codigo;
    const b = await request(app).get('/api/vecino/beneficios').set(vecino);
    expect(b.body.saldo).toBe(50);
    expect(b.body.activo.codigo).toBe(codigo);
  });

  it('un código incorrecto no se acepta', async () => {
    const otro = codigo === '0000' ? '0001' : '0000';
    const res = await request(app).post(`/api/public/caja/${caja}/validar`).send({ codigo: otro });
    expect(res.status).toBe(404);
  });

  it('el comercio valida el código en caja y no se puede usar dos veces', async () => {
    const res = await request(app).post(`/api/public/caja/${caja}/validar`).send({ codigo });
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ beneficio: '10% de descuento', vecino: 'Ana', usadosEsteMes: 1 });
    const otra = await request(app).post(`/api/public/caja/${caja}/validar`).send({ codigo });
    expect(otra.status).toBe(404);
    const b = await request(app).get('/api/vecino/beneficios').set(vecino);
    expect(b.body).toMatchObject({ saldo: 50, activo: null });
    expect(b.body.usados).toHaveLength(1);
    expect(b.body.comercios.find((c) => String(c.id) === String(comercioId))?.canjearon).toBe(1);
  });

  it('sin saldo suficiente o con el tope del mes alcanzado no se genera código', async () => {
    const res = await request(app).post('/api/vecino/canjes').set(vecino).send({ comercio: comercioId });
    expect(res.status).toBe(422);
  });

  it('un link de caja inválido no muestra nada', async () => {
    const res = await request(app).get('/api/public/caja/no-existe');
    expect(res.status).toBe(404);
    const ok = await request(app).get(`/api/public/caja/${caja}`);
    expect(ok.body).toMatchObject({ nombre: 'Panadería Sol', usadosEsteMes: 1, topeMensual: 1 });
  });

  it('la entrega muestra a qué cooperativa llegó y qué se pesó', async () => {
    const res = await request(app).get('/api/vecino/entregas').set(vecino);
    expect(res.body.items[0]).toMatchObject({ estado: 'validada', cooperativa: expect.any(String), materialesLote: ['Cartón y papel'] });
  });

  it('el comercio cambia su beneficio desde el link de caja', async () => {
    expect((await request(app).patch(`/api/public/caja/${caja}/beneficio`).send({ beneficio: 'x', puntos: 10 })).status).toBe(400);
    const r = await request(app).patch(`/api/public/caja/${caja}/beneficio`).send({ beneficio: '2x1 en medialunas', puntos: 150, condiciones: 'De lunes a viernes', topeMensual: 30 });
    expect(r.status).toBe(200);
    const info = await request(app).get(`/api/public/caja/${caja}`);
    expect(info.body).toMatchObject({ beneficio: '2x1 en medialunas', puntos: 150, condiciones: 'De lunes a viernes', topeMensual: 30 });
    expect((await request(app).patch('/api/public/caja/token-falso/beneficio').send({ beneficio: '2x1 en medialunas', puntos: 150 })).status).toBe(404);
  });

  it('un vecino se da de baja con su contraseña y su sesión deja de servir', async () => {
    const reg = await request(app).post('/api/auth/register-vecino')
      .send({ nombre: 'Baja Prueba', email: 'baja@example.com', password: 'clave-segura-123', provincia: 'Entre Ríos', aceptaTerminos: true });
    expect(reg.status).toBe(201);
    const h = { Authorization: `Bearer ${reg.body.token}` };
    expect((await request(app).delete('/api/vecino/cuenta').set(h).send({ password: 'otra-clave' })).status).toBe(400);
    expect((await request(app).delete('/api/vecino/cuenta').set(h).send({ password: 'clave-segura-123' })).status).toBe(200);
    const login = await request(app).post('/api/auth/login').send({ email: 'baja@example.com', password: 'clave-segura-123' });
    expect(login.status).not.toBe(200);
  });
});
