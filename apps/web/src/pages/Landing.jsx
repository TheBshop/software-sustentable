// Inicio público para vecinos: separá en casa, llevalo a un punto del barrio, mirá a dónde va y sumá beneficios.
// Las organizaciones (cooperativas, municipios, empresas) tienen su página en /organizaciones.
import { lazy, Suspense, useEffect, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { esOperador, getToken, getUser } from '../api.js';

const BASE = import.meta.env.VITE_API_URL || '';
const MapaPublico = lazy(() => import('./MapaPublico.jsx'));
const WPP = 'https://wa.me/5493435254141?text=';
const WPP_COMERCIO = WPP + encodeURIComponent('Hola! Tengo un comercio y quiero sumarme a Gestión RSU con beneficios para vecinos que reciclan.');
const WPP_CLUB = WPP + encodeURIComponent('Hola! Quiero que mi club / escuela sea punto de acopio de Gestión RSU.');
const WPP_DEMO = WPP + encodeURIComponent('Hola! Quiero ver una demo de Gestión RSU para mi empresa / municipio.');
const TIPO = { club: 'Club', escuela: 'Escuela', comercio: 'Comercio', vecinal: 'Vecinal', otro: 'Punto' };

// "¿Qué querés hacer?": cada perfil entra directo a lo suyo
const PERFILES = [
  { t: 'Vecinos', s: 'Entregá tus reciclables en un punto del barrio, mirá los kilos reales y sumá beneficios.', cta: 'Empezá a reciclar', to: '/register-vecino', fondo: '#e6f4f1', tinta: '#0f5e57' },
  { t: 'Comercios', s: 'Ofrecé un beneficio a quien recicla y recibí clientes del barrio.', cta: 'Quiero adherirme', href: WPP_COMERCIO, fondo: '#fdf1e3', tinta: '#8a4b0f' },
  { t: 'Clubes y escuelas', s: 'Sé punto de entrega: los kilos de tus socios suman para metas del club.', cta: 'Quiero ser punto', href: WPP_CLUB, fondo: '#eef3fd', tinta: '#23467f' },
  { t: 'Cooperativas y recuperadores', s: 'Recibí material separado, pesá cada lote y vendé con trazabilidad.', cta: 'Ver la plataforma', to: '/organizaciones', fondo: '#eef7e6', tinta: '#3b6212' },
  { t: 'Empresas', s: 'Mostrá a dónde van tus residuos con registros verificables, lote por lote.', cta: 'Pedir una demo', href: WPP_DEMO, fondo: '#f4eefb', tinta: '#5b3a85' },
  { t: 'Municipios', s: 'Datos de lo que se recupera en cada barrio y lo que deja de ir al relleno.', cta: 'Pedir una demo', href: WPP_DEMO, fondo: '#fbf6dc', tinta: '#6b5a0b' },
];

const PASOS = [
  { t: '1. Separá en casa', s: 'Cartón, papel, plástico, vidrio y latas: limpios y secos. ¿No sabés dónde va algo? Sacale una foto y te lo decimos.' },
  { t: '2. Llevalo a un punto', s: 'Dejalo en un club, escuela o comercio del barrio y escaneá el QR. Tu entrega queda registrada.' },
  { t: '3. Mirá a dónde fue', s: 'La cooperativa lo pesa y te avisa cuántos kilos recuperaste. Nada se mezcla: cada lote tiene su código.' },
  { t: '4. Sumá beneficios', s: 'Tus kilos se convierten en puntos para canjear en comercios adheridos o para sumarle a tu club.' },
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
          <a href="#perfiles">¿Qué querés hacer?</a>
          <a href="#como">Cómo funciona</a>
          <a href="#mapa">Mapa</a>
          <Link to="/organizaciones">Organizaciones</Link>
          <Link to="/login" className="primary button">Entrar</Link>
        </nav>
      </header>

      <section className="land-hero">
        <div className="land-hero-txt">
          <span className="land-eyebrow">Reciclaje con trazabilidad — Paraná</span>
          <h1>Reciclar, fácil y a la vista.</h1>
          <p className="land-lead">Separá en casa, llevalo a un punto del barrio y seguí cada kilo <strong>del vecino a la industria</strong>. La cooperativa lo pesa, vos ves a dónde fue y sumás <strong>beneficios en comercios</strong> y para <strong>tu club</strong>. Gratis para vecinos.</p>
          <div className="land-ctas">
            <Link to="/register-vecino" className="primary button">Empezá a reciclar</Link>
            <a href="#perfiles" className="secondary button">¿Qué querés hacer?</a>
          </div>
          <p className="muted" style={{ marginTop: 12 }}>¿Cooperativa, empresa o municipio? <Link to="/organizaciones">Conocé la plataforma</Link></p>
        </div>
        <div className="land-hero-vid">
          <img src="/hero-reciclaje.jpg" alt="Materiales reciclables separados" loading="eager" style={{ width: '100%', borderRadius: 12, display: 'block' }} />
        </div>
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

      <section id="como" className="land-prod">
        <h2>Cómo funciona</h2>
        <div className="land-grid">
          {PASOS.map((p) => <article key={p.t}><h3>{p.t}</h3><p>{p.s}</p></article>)}
        </div>
      </section>

      <MapaYComercios />

      <footer className="land-foot">
        <span>Gestión RSU — Argentina, {new Date().getFullYear()}</span>
        <Link to="/organizaciones">Para organizaciones</Link>
        <Link to="/login">Entrar</Link>
      </footer>
    </div>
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
        <h2>Comercios adheridos y puntos de entrega</h2>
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
      <h2>Puntos de entrega</h2>
      {items === null && <p className="muted">Cargando…</p>}
      {items?.length === 0 && <p className="muted">Estamos sumando los primeros clubes y comercios de Paraná. Creá tu cuenta y te avisamos cuando haya un punto cerca.</p>}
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
