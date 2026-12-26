import { beforeAll, afterAll, describe, it, expect } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { setupSeed, NV, LITORAL } from './helpers.js';

const app = createApp();
const anio = new Date().getFullYear();
let ctx;
let muni;
let codigo;
beforeAll(async () => {
  ctx = await setupSeed(app);
});
afterAll(() => ctx.teardown());

const registrar = (body) => request(app).post('/api/auth/register').send({ tipo: 'municipio', nombre: 'Municipio de Prueba', admin: { nombre: 'Ana', email: 'ana@muni.local', password: 'clave-segura-1' }, ...body });
const portal = (token, p) => request(app).get(`/api/v1/portal${p}`).set({ Authorization: `Bearer ${token}` });
const buscar = async (q) => (await request(app).get(`/api/clientes?q=${q}`).set(ctx.as(NV))).body.items[0];
const vincular = (email, id, cod) => request(app).post(`/api/clientes/${id}/vincular-portal`).set(ctx.as(email)).send({ codigo: cod });

describe('Municipio que se registra solo', () => {
  it('entra al portal como administrador, con el tablero vacío y su código', async () => {
    const { body } = await registrar().expect(201);
    muni = body.token;
    expect(body.user).toMatchObject({ rol: 'cliente_admin', organizacion: { tipo: 'municipio', rol: 'generador' } });
    const org = (await portal(muni, '/organizacion').expect(200)).body;
    expect(org.servicios).toEqual([]);
    expect(org.codigoVinculacion).toMatch(/^[A-Z2-9]{10}$/);
    codigo = org.codigoVinculacion;
    const r = (await portal(muni, `/resumen?anio=${anio}`).expect(200)).body;
    expect(r.totales).toMatchObject({ kg: 0, retiros: 0 });
    expect(r.separacion.ingresadoKg).toBe(0);
    expect(r.inclusion).toMatchObject({ recoleccionMunicipalKg: 0, recuperadoresKg: 0, entregaVoluntariaKg: 0 });
  });

  it('no puede entrar a la gestión de las cooperativas ni repetir el email', async () => {
    await request(app).get('/api/clientes').set({ Authorization: `Bearer ${muni}` }).expect(403);
    await registrar().expect(409);
  });

  it('declarar el CUIT de otra organización no da acceso a sus datos', async () => {
    const escuela = await buscar('Escuela');
    const intruso = (await registrar({ cuit: escuela.cuit, admin: { nombre: 'Otro', email: 'otro@muni.local', password: 'clave-segura-1' } }).expect(201)).body.token;
    const alta = await request(app).post(`/api/clientes/${escuela._id}/acceso-portal`).set(ctx.as(NV)).send({ email: 'direccion@escuela.local', nombre: 'Dirección' }).expect(201);
    expect(alta.body.vinculadaExistente).toBe(false);
    expect((await portal(intruso, '/organizacion')).body.servicios).toEqual([]);
  });

  it('la cooperativa lo vincula con el código y el tablero toma sus datos', async () => {
    const hotel = await buscar('Hotel');
    await vincular(NV, hotel._id, 'AAAAA-AAAAA').expect(404);
    await vincular(NV, hotel._id, '---').expect(404);
    // Otra cooperativa no puede vincular un cliente ajeno
    await vincular(LITORAL, hotel._id, codigo).expect(404);
    const { body } = await vincular(NV, hotel._id, `${codigo.slice(0, 5).toLowerCase()}-${codigo.slice(5)}`).expect(200);
    expect(body.organizacion.nombre).toBe('Municipio de Prueba');
    expect((await portal(muni, '/organizacion')).body.cooperativas).toEqual(['Cooperativa Nueva Vida']);
    const r = (await portal(muni, `/resumen?anio=${anio}`).expect(200)).body;
    expect(r.totales.retiros).toBeGreaterThan(0);
    expect(r.totales.kg).toBeGreaterThan(0);
  });

  it('un cliente ya vinculado a otra cuenta no se puede reasignar', async () => {
    await vincular(NV, (await buscar('Escuela'))._id, codigo).expect(409);
  });

  it('las cooperativas se siguen registrando como operadoras', async () => {
    const { body } = await registrar({ tipo: 'cooperativa', nombre: 'Coop Nueva', admin: { nombre: 'Coo', email: 'coo@coop.local', password: 'clave-segura-1' } }).expect(201);
    expect(body.user).toMatchObject({ rol: 'admin', organizacion: { tipo: 'cooperativa', rol: 'operador' } });
  });
});
