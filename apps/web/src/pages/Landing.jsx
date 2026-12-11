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
const TIPO = { club: 'Club', escuela: 'Escuela', comercio: 'Comercio', vecinal: 'Vecinal', otro: 'Punto' };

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
          <a href="#como">Cómo funciona</a>
          <a href="#mapa">Mapa</a>
          <Link to="/organizaciones">Organizaciones</Link>
          <Link to="/login" className="primary button">Entrar</Link>
        </nav>
      </header>

      <section className="land-hero">
        <div className="land-hero-txt">
          <span className="land-eyebrow">Reciclaje en tu barrio — Paraná</span>
          <h1>Separá en casa y mirá a dónde va tu bolsa.</h1>
          <p className="land-lead">Llevá tus reciclables a un punto del barrio, la cooperativa los pesa y vos ves los <strong>kilos reales</strong> que recuperaste. Sumás puntos para <strong>beneficios en comercios</strong> y para <strong>tu club</strong>. Es gratis.</p>
          <div className="land-ctas">
            <Link to="/register-vecino" className="primary button">Crear mi cuenta gratis</Link>
            <a href="#puntos" className="secondary button">Ver puntos de entrega</a>
          </div>
        </div>
        <div className="land-hero-vid">
          <img src="/hero-reciclaje.jpg" alt="Materiales reciclables separados" loading="eager" style={{ width: '100%', borderRadius: 12, display: 'block' }} />
        </div>
      </section>

      <section id="como" className="land-prod">
        <h2>Cómo funciona</h2>
        <div className="land-grid">
          {PASOS.map((p) => <article key={p.t}><h3>{p.t}</h3><p>{p.s}</p></article>)}
        </div>
      </section>

      <MapaYComercios />

      <section className="land-prod">
        <h2>¿Tenés un comercio o un club?</h2>
        <div className="land-grid">
          <article>
            <h3>Comercios adheridos</h3>
            <p>Ofrecé un beneficio a los vecinos que reciclan y recibí clientes del barrio. Aparecés en la app como comercio que acompaña el reciclaje.</p>
            <a href={WPP_COMERCIO} target="_blank" rel="noreferrer" className="secondary button">Quiero sumar mi comercio</a>
          </article>
          <article>
            <h3>Clubes y escuelas</h3>
            <p>Sé punto de entrega: tus socios y familias llevan sus reciclables y los kilos suman para metas del club.</p>
            <a href={WPP_CLUB} target="_blank" rel="noreferrer" className="secondary button">Quiero ser punto de acopio</a>
          </article>
          <article>
            <h3>Cooperativas, municipios y empresas</h3>
            <p>Pesaje, trazabilidad sellada, certificados y reportes para toda la cadena.</p>
            <Link to="/organizaciones" className="secondary button">Ver la plataforma</Link>
          </article>
        </div>
      </section>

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
