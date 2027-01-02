import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { setupSeed, NV, LITORAL } from './helpers.js';

const app = createApp();
let ctx;
let vecino;
let vecino2;

async function nuevoVecino(email) {
  const res = await request(app).post('/api/auth/register-vecino')
    .send({ nombre: email.split('@')[0], email, password: 'Vecino1234!', provincia: 'Entre Ríos', municipio: 'Paraná' });
  expect(res.status).toBe(201);
  return { Authorization: `Bearer ${res.body.token}` };
}

beforeAll(async () => {
  ctx = await setupSeed(app);
  vecino = await nuevoVecino('ana@vecinos.local');
  vecino2 = await nuevoVecino('beto@vecinos.local');
});
afterAll(() => ctx.teardown());

describe('entregas en puntos de acopio y pesaje que valida puntos', () => {
  let punto;
  let loteId;

  it('la cooperativa crea un punto de acopio con QR', async () => {
    const res = await request(app).post('/api/acopio/puntos').set(ctx.as(NV)).send({ nombre: 'Club Echagüe', tipo: 'club', horario: 'Sábados 9 a 12' });
    expect(res.status).toBe(201);
    expect(res.body.url).toMatch(/\/entregar\/[a-z0-9]+$/);
    punto = res.body;
    const qr = await request(app).get(`/api/acopio/puntos/${punto._id}/qr`).set(ctx.as(NV));
    expect(qr.body.qr).toMatch(/^data:image\/png;base64,/);
  });

  it('el vecino ve el punto al escanear y registra entregas pendientes', async () => {
    const info = await request(app).get(`/api/vecino/punto/${punto.codigo}`).set(vecino);
    expect(info.status).toBe(200);
    expect(info.body).toMatchObject({ nombre: 'Club Echagüe', cooperativa: expect.any(String) });

    const a = await request(app).post('/api/vecino/entregas').set(vecino).send({ codigo: punto.codigo, materiales: ['carton_papel'], tamano: 'bolsa_consorcio' });
    expect(a.status).toBe(201);
    expect(a.body.estado).toBe('pendiente');
    const b = await request(app).post('/api/vecino/entregas').set(vecino2).send({ codigo: punto.codigo, materiales: ['plastico'], tamano: 'bolsa_chica' });
    expect(b.status).toBe(201);

    const mias = await request(app).get('/api/vecino/entregas').set(vecino);
    expect(mias.body.resumen).toMatchObject({ pendientes: 1, puntosEstimados: 30, puntosValidados: 0 });
  });

  it('otra cooperativa no ve ni pesa el lote', async () => {
    const lotes = await request(app).get('/api/acopio/lotes?estado=abierto').set(ctx.as(LITORAL));
    expect(lotes.body.items).toHaveLength(0);
    const propios = await request(app).get('/api/acopio/lotes?estado=abierto').set(ctx.as(NV));
    expect(propios.body.items).toHaveLength(1);
    expect(propios.body.items[0]).toMatchObject({ entregas: 2, codigo: expect.stringMatching(/^ACO-\d{4}-\d{6}$/) });
    loteId = propios.body.items[0]._id;
    const ajeno = await request(app).post(`/api/acopio/lotes/${loteId}/pesar`).set(ctx.as(LITORAL)).send({ pesos: [{ material: 'carton_papel', kg: 10 }] });
    expect(ajeno.status).toBe(409);
  });

  it('el pesaje reparte los kilos netos y valida los puntos', async () => {
    const res = await request(app).post(`/api/acopio/lotes/${loteId}/pesar`).set(ctx.as(NV))
      .send({ pesos: [{ material: 'carton_papel', kg: 9 }, { material: 'plastico', kg: 3 }], rechazoKg: 4 });
    expect(res.status).toBe(200);
    // 9 kg cartón (10 pts/kg) + 3 kg plástico (25 pts/kg) → 13,75 pts/kg promedio
    expect(res.body.lote).toMatchObject({ estado: 'pesado', netoKg: 8, entregasAceptadas: 2, puntosRepartidos: 111, puntosPorKg: 13.75 });

    const ana = await request(app).get('/api/vecino/entregas').set(vecino);
    expect(ana.body.resumen).toMatchObject({ pendientes: 0, validadas: 1, kgValidados: 6, puntosValidados: 83 });
    const beto = await request(app).get('/api/vecino/entregas').set(vecino2);
    expect(beto.body.resumen).toMatchObject({ kgValidados: 2, puntosValidados: 28 });

    const otraVez = await request(app).post(`/api/acopio/lotes/${loteId}/pesar`).set(ctx.as(NV)).send({ pesos: [{ material: 'plastico', kg: 1 }] });
    expect(otraVez.status).toBe(409);
  });

  it('la siguiente entrega abre un lote nuevo y una entrega rechazada no suma', async () => {
    await request(app).post('/api/vecino/entregas').set(vecino).send({ codigo: punto.codigo, materiales: ['vidrio'], tamano: 'caja' });
    const abiertos = await request(app).get('/api/acopio/lotes?estado=abierto').set(ctx.as(NV));
    expect(abiertos.body.items).toHaveLength(1);
    const nuevo = abiertos.body.items[0];
    expect(nuevo._id).not.toBe(loteId);
    const detalle = await request(app).get(`/api/acopio/lotes/${nuevo._id}`).set(ctx.as(NV));
    const entregaId = detalle.body.entregasDetalle[0]._id;
    const res = await request(app).post(`/api/acopio/lotes/${nuevo._id}/pesar`).set(ctx.as(NV))
      .send({ pesos: [{ material: 'vidrio', kg: 5 }], entregasRechazadas: [entregaId] });
    expect(res.body.lote.puntosRepartidos).toBe(0);
    const ana = await request(app).get('/api/vecino/entregas').set(vecino);
    expect(ana.body.resumen).toMatchObject({ rechazadas: 1, puntosValidados: 83 });
  });

  it('solo una cuenta de vecino registra entregas', async () => {
    const res = await request(app).post('/api/vecino/entregas').set(ctx.as(NV)).send({ codigo: punto.codigo, materiales: ['plastico'], tamano: 'bolsa_chica' });
    expect(res.status).toBe(403);
  });

  it('la página pública lista los puntos con sus kilos recuperados, sin el código del QR', async () => {
    const res = await request(app).get('/api/public/acopio/puntos');
    expect(res.status).toBe(200);
    const club = res.body.items.find((p) => p.nombre === 'Club Echagüe');
    expect(club).toMatchObject({ kgRecuperados: 8, vecinos: 2, horario: 'Sábados 9 a 12', recibe: [{ id: 'secos', especial: false }] });
    expect(club.codigo).toBeUndefined();
  });

  it('la cooperativa marca la ubicación y el contenedor especial del lugar', async () => {
    const res = await request(app).patch(`/api/acopio/puntos/${punto._id}`).set(ctx.as(NV)).send({ lat: -31.74, lng: -60.52, recibe: ['secos', 'pilas', 'aceite'] });
    expect(res.status).toBe(200);
    const pub = await request(app).get('/api/public/acopio/puntos');
    const club = pub.body.items.find((p) => p.nombre === 'Club Echagüe');
    expect(club).toMatchObject({ lat: -31.74 });
    expect(club.recibe.filter((r) => r.especial).map((r) => r.id)).toEqual(['pilas', 'aceite']);
    const malo = await request(app).patch(`/api/acopio/puntos/${punto._id}`).set(ctx.as(NV)).send({ recibe: ['uranio'] });
    expect(malo.status).toBe(400);
  });

  it('la página de impacto suma los kilos pesados por material, sin datos personales', async () => {
    const res = await request(app).get('/api/public/acopio/impacto');
    expect(res.status).toBe(200);
    // Dos lotes pesados: 12 kg brutos − 4 de rechazo = 8 netos, y 5 kg de vidrio (su única entrega fue rechazada)
    expect(res.body).toMatchObject({ lotes: 2, kgRecuperados: 13, kgRechazados: 4, vecinos: 2, puntosRepartidos: 111 });
    expect(res.body.porMaterial.map((m) => m.material)).toEqual(['carton_papel', 'vidrio', 'plastico']);
    expect(res.body.porMes).toHaveLength(1);
    expect(JSON.stringify(res.body)).not.toMatch(/@/);
  });

  it('la Copa Ecolonias ordena los lugares por kilos por vecino, sin datos personales', async () => {
    const res = await request(app).get('/api/public/acopio/ranking?periodo=total');
    expect(res.status).toBe(200);
    const club = res.body.items.find((i) => i.nombre === 'Club Echagüe');
    expect(club).toMatchObject({ kg: 8, vecinos: 2, kgPorVecino: 4 });
    expect(res.body.totalKg).toBe(8);
    expect(JSON.stringify(res.body)).not.toMatch(/@|codigo/);
  });

  it('la constancia pública de un lote muestra kilos y cooperativa, y no existe para un código inventado', async () => {
    const lotes = await request(app).get('/api/acopio/lotes?estado=pesado').set(ctx.as(NV));
    const codigo = (lotes.body.items ?? lotes.body).find((l) => l.estado === 'pesado').codigo;
    const res = await request(app).get(`/api/public/acopio/constancias/${codigo}`);
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ codigo, lugar: { nombre: 'Club Echagüe' }, cooperativa: expect.any(String) });
    expect(res.body.pesos.length).toBeGreaterThan(0);
    expect(JSON.stringify(res.body)).not.toMatch(/@/);
    expect((await request(app).get('/api/public/acopio/constancias/ACO-2099-999999')).status).toBe(404);
  });

  it('las corrientes especiales solo se ofrecen donde hay contenedor y no suman puntos', async () => {
    const info = await request(app).get(`/api/vecino/punto/${punto.codigo}`).set(vecino);
    const ids = info.body.materiales.map((m) => m.id);
    expect(ids).toContain('plastico');
    expect(ids).toContain('aceite'); // el test anterior le marcó contenedor de aceite
    expect(ids).not.toContain('textil');
    expect(info.body.materiales.find((m) => m.id === 'aceite').puntosPorKg).toBe(0);
  });
});
