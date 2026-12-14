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

  describe('autoregistro', () => {
    const solicitud = {
      nombre: 'Panadería La Espiga', rubro: 'panaderia', direccion: 'Laprida 300', lat: -31.73, lng: -60.52,
      beneficio: 'Una docena de facturas', puntos: 400, responsable: 'Marta', whatsapp: '3434111111',
      whatsappClientes: '3434222222', instagram: 'laespiga', emailContacto: 'marta@example.com',
    };
    let pendienteId;

    it('un comercio se postula solo y queda pendiente, sin aparecer en la lista pública', async () => {
      const res = await request(app).post('/api/public/comercios/solicitud').send(solicitud);
      expect(res.status).toBe(201);
      const pub = await request(app).get('/api/public/comercios');
      expect(pub.body.items.find((x) => x.nombre === 'Panadería La Espiga')).toBeUndefined();
      const adm = await request(app).get('/api/admin/comercios').set(ctx.as(SUPERADMIN));
      const c = adm.body.items.find((x) => x.nombre === 'Panadería La Espiga');
      expect(c).toMatchObject({ estado: 'pendiente', activo: false, responsable: 'Marta' });
      pendienteId = c._id;
    });

    it('al postularse no puede activarse ni fijar su estado', async () => {
      const res = await request(app).post('/api/public/comercios/solicitud').send({ ...solicitud, nombre: 'Intruso', estado: 'aprobado', activo: true });
      expect(res.status).toBe(201);
      const adm = await request(app).get('/api/admin/comercios').set(ctx.as(SUPERADMIN));
      expect(adm.body.items.find((x) => x.nombre === 'Intruso')).toMatchObject({ estado: 'pendiente', activo: false });
    });

    it('pide los datos mínimos y rechaza un logo que no es imagen', async () => {
      expect((await request(app).post('/api/public/comercios/solicitud').send({ nombre: 'X' })).status).toBe(400);
      expect((await request(app).post('/api/public/comercios/solicitud').send({ ...solicitud, logo: 'javascript:alert(1)' })).status).toBe(400);
    });

    it('la plataforma lo aprueba y aparece con sus enlaces públicos, sin datos internos', async () => {
      await request(app).patch(`/api/admin/comercios/${pendienteId}`).set(ctx.as(SUPERADMIN)).send({ estado: 'aprobado', activo: true });
      const pub = await request(app).get('/api/public/comercios');
      const c = pub.body.items.find((x) => x.nombre === 'Panadería La Espiga');
      expect(c).toMatchObject({ instagram: 'laespiga', whatsappClientes: '3434222222' });
      expect(c.whatsapp).toBeUndefined();
      expect(c.emailContacto).toBeUndefined();
    });
  });
});
