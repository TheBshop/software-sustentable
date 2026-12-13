// Inicio público para vecinos: separá en casa, llevalo a un lugar de entrega del barrio, mirá a dónde va y sumá beneficios.
// Las organizaciones (cooperativas, municipios, empresas) tienen su página en /organizaciones.
import { lazy, Suspense, useEffect, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { esOperador, getToken, getUser } from '../api.js';
import { PiePublico } from './publico/Marco.jsx';

const BASE = import.meta.env.VITE_API_URL || '';
const MapaPublico = lazy(() => import('./MapaPublico.jsx'));
const WPP = 'https://wa.me/5493435254141?text=';
const WPP_COMERCIO = WPP + encodeURIComponent('Hola! Tengo un comercio y quiero sumarme a Gestión RSU con beneficios para vecinos que reciclan.');
const WPP_CLUB = WPP + encodeURIComponent('Hola! Quiero que mi club / escuela sea lugar de entrega de Gestión RSU.');
const WPP_DEMO = WPP + encodeURIComponent('Hola! Quiero ver una demo de Gestión RSU para mi empresa / municipio.');
const TIPO = { club: 'Club', escuela: 'Escuela', comercio: 'Comercio', vecinal: 'Vecinal', otro: 'Punto' };

// "¿Qué querés hacer?": cada perfil entra directo a lo suyo
const PERFILES = [
  { t: 'Vecinos', s: 'Entregá tus reciclables en un lugar de entrega del barrio, mirá los kilos reales y sumá beneficios.', cta: 'Empezá a reciclar', to: '/register-vecino', fondo: '#e6f4f1', tinta: '#0f5e57' },
  { t: 'Comercios', s: 'Ofrecé un beneficio a quien recicla y recibí clientes del barrio.', cta: 'Quiero adherirme', href: WPP_COMERCIO, fondo: '#fdf1e3', tinta: '#8a4b0f' },
  { t: 'Clubes y escuelas', s: 'Sé lugar de entrega: los kilos de tus socios suman para metas del club.', cta: 'Quiero ser lugar de entrega', href: WPP_CLUB, fondo: '#eef3fd', tinta: '#23467f' },
  { t: 'Cooperativas y recuperadores', s: 'Recibí material separado, pesá cada lote y vendé con trazabilidad.', cta: 'Ver la plataforma', to: '/organizaciones', fondo: '#eef7e6', tinta: '#3b6212' },
  { t: 'Empresas', s: 'Mostrá a dónde van tus residuos con registros verificables, lote por lote.', cta: 'Pedir una demo', href: WPP_DEMO, fondo: '#f4eefb', tinta: '#5b3a85' },
  { t: 'Municipios', s: 'Datos de lo que se recupera en cada barrio y lo que deja de ir al relleno.', cta: 'Pedir una demo', href: WPP_DEMO, fondo: '#fbf6dc', tinta: '#6b5a0b' },
];

const PASOS = [
  { i: '🏠', t: 'Separá', s: 'Cartón, papel, plástico, vidrio y latas: limpios y secos. ¿Dudás? Fijate en la guía.' },
  { i: '📍', t: 'Llevá', s: 'Dejalo en un club, escuela o comercio del barrio y escaneá el QR del lugar.' },
  { i: '⚖️', t: 'Sumá', s: 'La cooperativa pesa el material y tus puntos se validan por kilo real.' },
  { i: '🎁', t: 'Canjeá', s: 'Usá tus puntos en comercios de Paraná: un código en el celular y listo.' },
];

const POR_QUE = [
  { t: 'Menos basura en el relleno', s: 'Lo que separás no termina enterrado ni quemado: vuelve a la industria como materia prima.' },
  { t: 'Un río más limpio', s: 'El plástico que no se recupera termina en arroyos y en el Paraná.' },
  { t: 'Trabajo para recuperadores', s: 'El material limpio vale más y eso es ingreso para las cooperativas de la ciudad.' },
  { t: 'Comercios del barrio', s: 'Cada canje lleva un vecino a un comercio local.' },
];

const REGLAS = [
  'Es gratis, para siempre. Sin tarjeta y sin letra chica.',
  'Los puntos se validan cuando la cooperativa pesa el material: cuentan los kilos reales, no lo declarado.',
  'Canjear es opcional y presencial: el código dura 10 minutos y se valida en la caja del comercio.',
  'Cada comercio define su beneficio y cuántos canjes da por mes.',
  'Si el material llega mezclado con basura, esa entrega no suma.',
];

export default function Landing() {
  // Ya hay sesión: no mostrar la landing, mandar a la pantalla que corresponda
  if (getToken()) {
    const u = getUser();
    const destino = u?.organizacion?.rol === 'plataforma' ? '/plataforma' : u?.organizacion?.rol === 'vecino' ? '/vecino' : esOperador(u) ? '/panel' : '/portal';
    return <Navigate to={destino} replace />;
  }

  return (
    <div className="land">
      <header className="land-top">
        <Link to="/" className="land-logo" aria-label="Gestión RSU — Inicio">
          <img src="/logo.svg" alt="Gestión RSU" height="40" style={{ display: 'block' }} />
        </Link>
        <nav className="land-nav">
          <a href="#como">Cómo funciona</a>
          <Link to="/donde-va">¿Dónde va esto?</Link>
          <Link to="/parana">Paraná</Link>
          <Link to="/organizaciones">Organizaciones</Link>
          <a href={WPP_COMERCIO} target="_blank" rel="noreferrer" className="secondary button">Sumar mi comercio</a>
          <Link to="/login" className="primary button">Entrar</Link>
        </nav>
      </header>

      <section className="land-hero">
        <div className="land-hero-txt">
          <span className="land-eyebrow">Reciclaje con premios — Paraná</span>
          <h1>Separar tus residuos hace la diferencia.</h1>
          <p className="land-lead">Llevá tus reciclables a un lugar de entrega del barrio, sumá puntos por cada kilo y canjealos en <strong>comercios de Paraná</strong>.</p>
          <div className="land-ctas">
            <Link to="/register-vecino" className="primary button" style={{ fontSize: 18, padding: '14px 26px' }}>Empezar a reciclar</Link>
          </div>
          <p style={{ marginTop: 12, fontWeight: 600 }}>Gratis, para siempre. Sin tarjeta, sin trampas.</p>
        </div>
        <div className="land-hero-vid">
          <img src="/hero-reciclaje.jpg" alt="Materiales reciclables separados" loading="eager" style={{ width: '100%', borderRadius: 12, display: 'block' }} />
        </div>
      </section>

      <Numeros />

      <section className="land-prod" style={{ textAlign: 'center' }}>
        <h2 style={{ fontSize: 'clamp(24px, 4vw, 34px)', maxWidth: 760, margin: '0 auto 12px' }}>El premio no es el descuento: es un barrio más limpio.</h2>
        <p className="muted" style={{ maxWidth: 680, margin: '0 auto' }}>Los beneficios son la excusa para empezar. Lo que queremos es que separar se vuelva costumbre, y que cada kilo se pueda seguir de tu casa a la industria.</p>
      </section>

      <section id="como" className="land-prod">
        <h2>Cómo funciona</h2>
        <div className="land-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))' }}>
          {PASOS.map((p, n) => (
            <article key={p.t} style={{ textAlign: 'center' }}>
              <div style={{ fontSize: 40 }}>{p.i}</div>
              <h3>{n + 1}. {p.t}</h3>
              <p style={{ margin: 0 }}>{p.s}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="land-prod">
        <h2>¿Por qué separar?</h2>
        <div className="land-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))' }}>
          {POR_QUE.map((p) => <article key={p.t} style={{ background: '#e6f4f1', borderColor: 'transparent' }}><h3 style={{ color: '#0f5e57' }}>{p.t}</h3><p style={{ margin: 0 }}>{p.s}</p></article>)}
        </div>
      </section>

      <MapaYComercios />

      <section className="land-prod">
        <h2>Las reglas, claras</h2>
        <ul style={{ maxWidth: 760, margin: 0, paddingLeft: 20, lineHeight: 1.7, fontSize: 16 }}>
          {REGLAS.map((r) => <li key={r}>{r}</li>)}
        </ul>
      </section>

      <section id="perfiles" className="land-prod">
        <h2>¿Qué querés hacer?</h2>
        <p className="muted" style={{ maxWidth: 1240, margin: '0 auto 20px' }}>Elegí tu perfil y entrá directo a lo tuyo.</p>
        <div className="land-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))' }}>
          {PERFILES.map((p) => {
            const estilo = { display: 'inline-block', marginTop: 10, fontWeight: 650, color: p.tinta, textDecoration: 'none' };
            return (
              <article key={p.t} style={{ background: p.fondo, borderColor: 'transparent' }}>
                <h3 style={{ color: p.tinta }}>{p.t}</h3>
                <p style={{ margin: 0 }}>{p.s}</p>
                {p.to
                  ? <Link to={p.to} style={estilo}>{p.cta} →</Link>
                  : <a href={p.href} target="_blank" rel="noreferrer" style={estilo}>{p.cta} →</a>}
              </article>
            );
          })}
        </div>
      </section>

      <section className="land-prod" style={{ textAlign: 'center' }}>
        <h2>Empezá hoy</h2>
        <Link to="/register-vecino" className="primary button" style={{ fontSize: 18, padding: '14px 26px' }}>Empezar a reciclar</Link>
        <p className="muted" style={{ marginTop: 10 }}>Gratis, desde el celular, sin descargar nada.</p>
      </section>


      <PiePublico />
    </div>
  );
}

function Numeros() {
  const [d, setD] = useState(null);
  useEffect(() => { fetch(`${BASE}/api/public/acopio/impacto`).then((r) => (r.ok ? r.json() : null)).then(setD).catch(() => {}); }, []);
  if (!d) return null;
  const fmt = (n) => Number(n || 0).toLocaleString('es-AR', { maximumFractionDigits: 0 });
  const datos = [
    [fmt(d.comerciosAdheridos), 'comercios adheridos'],
    [fmt(d.puntosDeEntrega), 'lugares de entrega'],
    [fmt(d.vecinos), 'vecinos reciclando'],
    [`${fmt(d.kgRecuperados)} kg`, 'recuperados'],
  ];
  return (
    <section style={{ background: '#0f766e', color: '#fff', padding: '28px 20px' }}>
      <div style={{ maxWidth: 1100, margin: '0 auto', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 16, textAlign: 'center' }}>
        {datos.map(([n, l]) => (
          <div key={l}><div style={{ fontSize: 'clamp(28px, 5vw, 40px)', fontWeight: 800 }}>{n}</div><div style={{ opacity: 0.9 }}>{l}</div></div>
        ))}
      </div>
      <p style={{ textAlign: 'center', margin: '14px 0 0' }}><Link to="/impacto" style={{ color: '#fff' }}>Ver el impacto completo →</Link></p>
    </section>
  );
}

const RUBRO = { almacen: 'Almacén', verduleria: 'Verdulería', panaderia: 'Panadería', carniceria: 'Carnicería', dietetica: 'Dietética', farmacia: 'Farmacia', cafe_bar: 'Café / bar', restaurante: 'Restaurante', indumentaria: 'Indumentaria', libreria: 'Librería', ferreteria: 'Ferretería', servicios: 'Servicios', otro: 'Comercio' };
const traer = (path) => fetch(`${BASE}${path}`).then((r) => (r.ok ? r.json() : { items: [] })).then((d) => d.items ?? []).catch(() => []);

function MapaYComercios() {
  const [comercios, setComercios] = useState(null);
  const [puntos, setPuntos] = useState(null);
  useEffect(() => {
    traer('/api/public/comercios').then(setComercios);
    traer('/api/public/acopio/puntos').then(setPuntos);
  }, []);
  const hayMapa = [...(comercios ?? []), ...(puntos ?? [])].some((x) => x.lat != null);

  return (
    <>
      <section id="mapa" className="land-prod">
        <h2>Comercios adheridos y lugares de entrega</h2>
        {comercios?.length > 0 && (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, maxWidth: 1240, margin: '0 auto 20px' }}>
            {comercios.map((c) => <span key={c.id} style={{ background: '#fff', border: '1px solid #e2e8ea', borderRadius: 999, padding: '6px 14px', fontWeight: 600 }}>{c.nombre}</span>)}
          </div>
        )}
        {hayMapa && (
          <div style={{ maxWidth: 1240, margin: '0 auto 24px' }}>
            <Suspense fallback={<p className="muted">Cargando mapa…</p>}>
              <MapaPublico comercios={comercios ?? []} puntos={puntos ?? []} />
            </Suspense>
          </div>
        )}
        {comercios?.length > 0 && (
          <div className="land-grid">
            {comercios.map((c) => (
              <article key={c.id}>
                <h3>{c.nombre}</h3>
                <p className="muted" style={{ margin: '0 0 6px' }}>{[RUBRO[c.rubro] ?? 'Comercio', c.direccion].filter(Boolean).join(' · ')}</p>
                <p style={{ margin: 0 }}><strong>{c.beneficio}</strong> · {c.puntos} puntos</p>
                {c.condiciones && <p className="muted" style={{ margin: '6px 0 0', fontSize: 13 }}>{c.condiciones}</p>}
              </article>
            ))}
          </div>
        )}
        {comercios?.length === 0 && <p className="muted">Estamos sumando los primeros comercios de Paraná.</p>}
      </section>
      <Puntos items={puntos} />
    </>
  );
}

function Puntos({ items }) {
  const fmt = (n) => Number(n || 0).toLocaleString('es-AR', { maximumFractionDigits: 1 });

  return (
    <section id="puntos" className="land-prod">
      <h2>Lugares de entrega</h2>
      {items === null && <p className="muted">Cargando…</p>}
      {items?.length === 0 && <p className="muted">Estamos sumando los primeros clubes y comercios de Paraná. Creá tu cuenta y te avisamos cuando haya un lugar de entrega cerca.</p>}
      {items?.length > 0 && (
        <div className="land-grid">
          {items.map((p, i) => (
            <article key={`${p.nombre}-${i}`}>
              <h3>{p.nombre}</h3>
              <p className="muted" style={{ margin: '0 0 6px' }}>{[TIPO[p.tipo] ?? 'Punto', p.direccion].filter(Boolean).join(' · ')}</p>
              {p.horario && <p style={{ margin: '0 0 6px' }}>{p.horario}</p>}
              <p style={{ margin: 0 }}><strong>{fmt(p.kgRecuperados)} kg</strong> recuperados{p.vecinos ? ` por ${p.vecinos} vecinos` : ''}</p>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
