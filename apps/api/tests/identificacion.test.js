import { beforeAll, afterAll, describe, it, expect, vi } from 'vitest';
import request from 'supertest';

// La IA real necesita ANTHROPIC_API_KEY: en los tests devuelve siempre lo mismo
vi.mock('../src/lib/ia-residuos.js', () => ({
  identificarResiduos: vi.fn(async () => ({
    disponible: true,
    datos: {
      items: [
        { tipo: 'Caja de cartón', material: 'cartón', categoria: 'seco', reciclable: true, peligroso: false, cantidad_estimada: '1 caja', estado: 'limpio' },
        { tipo: 'Lámina impresa', material: 'cartón pluma', categoria: 'rechazo', reciclable: false, peligroso: false, cantidad_estimada: '1', estado: 'limpio' },
      ],
      observaciones: 'Residuos junto al contenedor.',
      recomendacion: 'Separar el cartón antes de que llueva.',
      fuera_del_contenedor: true,
      privacidad: { patentes: true, caras: false },
    },
  })),
}));

const { createApp } = await import('../src/app.js');
const { setupSeed, NV, LITORAL } = await import('./helpers.js');

const app = createApp();
let ctx;
beforeAll(async () => {
  ctx = await setupSeed(app);
});
afterAll(() => ctx.teardown());

const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==', 'base64');
const analizar = (email, campos = {}) => {
  let r = request(app).post('/api/identificacion/analizar').set(ctx.as(email)).attach('foto', PNG, { filename: 'foto.png', contentType: 'image/png' });
  for (const [k, v] of Object.entries(campos)) r = r.field(k, String(v));
  return r;
};

describe('Identificación de residuos con foto', () => {
  it('guarda lo que propone la IA, la ubicación y los avisos de privacidad', async () => {
    const res = await analizar(NV, { lat: -31.7333, lng: -60.5297, precision: 12, fuente: 'gps' }).expect(201);
    expect(res.body.items).toHaveLength(2);
    expect(res.body.ubicacion).toMatchObject({ lat: -31.7333, lng: -60.5297, fuente: 'gps' });
    expect(res.body.fueraDelContenedor).toBe(true);
    expect(res.body.privacidad).toMatchObject({ patentes: true, caras: false });
    expect(res.body.revisado).toBe(false);
  });

  it('rechaza coordenadas imposibles', async () => {
    await analizar(NV, { lat: 120, lng: -60 }).expect(400);
  });

  it('acepta una dirección sin coordenadas', async () => {
    const res = await analizar(NV, { direccion: 'Urquiza 1200, Paraná' }).expect(201);
    expect(res.body.ubicacion).toMatchObject({ direccion: 'Urquiza 1200, Paraná', fuente: 'direccion' });
    expect(res.body.ubicacion.lat).toBeUndefined();
  });

  it('la persona corrige los residuos y completa la ubicación; se conserva lo que dijo la IA', async () => {
    const creado = (await analizar(NV).expect(201)).body;
    expect(creado.ubicacion).toBeUndefined();

    const corregido = (await request(app).patch(`/api/identificacion/${creado._id}`).set(ctx.as(NV)).send({
      items: [{ tipo: 'Caja de cartón', material: 'cartón', reciclable: true, cantidad_estimada: '2 cajas' }],
      ubicacion: { lat: -31.74, lng: -60.52, fuente: 'manual' },
    }).expect(200)).body;
    expect(corregido.items).toHaveLength(1);
    expect(corregido.items[0].cantidad_estimada).toBe('2 cajas');
    expect(corregido.ubicacion).toMatchObject({ lat: -31.74, lng: -60.52, fuente: 'manual' });
    expect(corregido.revisado).toBe(true);
    expect(corregido.itemsIa).toHaveLength(2);
  });

  it('se pueden quitar coordenadas equivocadas y dejar solo la dirección', async () => {
    const creado = (await analizar(NV, { lat: -31.7, lng: -60.5, fuente: 'foto' }).expect(201)).body;
    const res = (await request(app).patch(`/api/identificacion/${creado._id}`).set(ctx.as(NV)).send({
      items: [{ tipo: 'Bolsa', material: null, reciclable: null }],
      ubicacion: { lat: null, lng: null, direccion: 'Plaza Alvear' },
    }).expect(200)).body;
    expect(res.ubicacion.lat).toBeUndefined();
    expect(res.ubicacion).toMatchObject({ direccion: 'Plaza Alvear', fuente: 'direccion' });
  });

  it('un residuo sin nombre no se puede guardar', async () => {
    const creado = (await analizar(NV).expect(201)).body;
    await request(app).patch(`/api/identificacion/${creado._id}`).set(ctx.as(NV)).send({ items: [{ tipo: '' }] }).expect(400);
  });

  it('otra organización no ve ni corrige los reportes ajenos', async () => {
    const creado = (await analizar(NV).expect(201)).body;
    await request(app).get(`/api/identificacion/${creado._id}`).set(ctx.as(LITORAL)).expect(404);
    await request(app).patch(`/api/identificacion/${creado._id}`).set(ctx.as(LITORAL)).send({ items: [] }).expect(404);
    const lista = (await request(app).get('/api/identificacion').set(ctx.as(LITORAL)).expect(200)).body.items;
    expect(lista.find((r) => r._id === creado._id)).toBeUndefined();
  });

  it('el mapa pide solo los reportes con coordenadas', async () => {
    const lista = (await request(app).get('/api/identificacion?conUbicacion=1').set(ctx.as(NV)).expect(200)).body.items;
    expect(lista.length).toBeGreaterThan(0);
    expect(lista.every((r) => r.ubicacion?.lat != null)).toBe(true);
  });
});
