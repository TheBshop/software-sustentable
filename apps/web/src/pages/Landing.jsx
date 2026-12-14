// Inicio público para vecinos: separá en casa, llevalo a un lugar de entrega del barrio, mirá a dónde va y sumá beneficios.
// Las organizaciones (cooperativas, municipios, empresas) tienen su página en /organizaciones.
import { Link, Navigate } from 'react-router-dom';
import { esOperador, getToken, getUser } from '../api.js';
import { PiePublico } from './publico/Marco.jsx';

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
          <a href={WPP_COMERCIO} target="_blank" rel="noreferrer" className="secondary button" style={{ whiteSpace: 'nowrap' }}>Sumar comercio</a>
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
        </div>
        <div className="land-hero-vid">
          <video src="/como-funciona.mp4" poster="/como-funciona.jpg" autoPlay muted loop playsInline preload="auto" aria-label="Video: cómo funciona Gestión RSU para vecinos, comercios y recicladores" />
        </div>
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



      <PiePublico />
    </div>
  );
}

