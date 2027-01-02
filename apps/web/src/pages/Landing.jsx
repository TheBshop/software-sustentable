// Inicio público: una plataforma de reciclaje para vecinos, comercios, empresas y municipios de Paraná.
// Las organizaciones (cooperativas, municipios, empresas) tienen su página en /organizaciones.
import { Link, Navigate } from 'react-router-dom';
import { esOperador, getToken, getUser } from '../api.js';
import { PiePublico } from './publico/Marco.jsx';

const WPP = 'https://wa.me/5493435254141?text=';
const WPP_CLUB = WPP + encodeURIComponent('Hola! Quiero que mi club o escuela sea lugar de entrega de Gestión RSU.');
const WPP_DEMO = WPP + encodeURIComponent('Hola! Quiero ver una demo de Gestión RSU para mi municipio.');

const PERFILES = [
  { t: 'Vecinos', s: 'Entregá tus reciclables en un lugar de entrega del barrio, mirá los kilos reales y canjeá beneficios.', cta: 'Empezá a reciclar', to: '/register-vecino' },
  { t: 'Empresas y hoteles', s: 'Retiro programado de cartón y papel, y un reporte mensual con los kilos recuperados y el CO₂ evitado.', cta: 'Cotizá tu retiro', to: '/calculadora-empresa' },
  { t: 'Comercios', s: 'Ofrecé un beneficio a quien recicla o aportá tu cartón: nosotros lo retiramos una vez por semana.', cta: 'Sumá tu comercio', to: '/sumar-comercio' },
  { t: 'Clubes y escuelas', s: 'Sé lugar de entrega y competí en la Copa Ecolonias por los kilos recuperados por socio.', cta: 'Quiero ser lugar de entrega', href: WPP_CLUB },
  { t: 'Municipios', s: 'Datos de lo que se recupera en cada barrio y de lo que deja de ir al relleno sanitario.', cta: 'Pedí una demo', href: WPP_DEMO },
  { t: 'Cooperativas y recuperadores', s: 'Recibí material separado, pesá cada lote y vendé con trazabilidad.', cta: 'Ver la plataforma', to: '/organizaciones' },
];

const PASOS = [
  { t: 'Separar', s: 'Cartón, papel, plástico, vidrio y latas, limpios y secos. La guía indica dónde va cada residuo.' },
  { t: 'Entregar', s: 'En un club, escuela o comercio del barrio, o con un pedido de retiro a domicilio.' },
  { t: 'Pesar', s: 'Cada lote se pesa y queda registrado. Cuentan los kilos reales, no los declarados.' },
  { t: 'Medir y canjear', s: 'Los vecinos canjean puntos en comercios; las empresas reciben su reporte mensual.' },
];

const GARANTIAS = [
  { t: 'Kilos pesados', s: 'no declarados' },
  { t: 'Constancia por lote', s: 'verificable en línea' },
  { t: 'Gratis para vecinos', s: 'sin letra chica' },
  { t: 'Hecho en Paraná', s: 'con comercios locales' },
];

const EMPRESAS = [
  { t: 'Retiro programado', s: 'Un día fijo por semana. Nos avisás desde tu link si tenés material y pasamos.' },
  { t: 'Reporte mensual', s: 'Kilos por mes, histórico y CO₂e evitado estimado, listo para imprimir o guardar en PDF.' },
  { t: 'Constancia por lote', s: 'Cada pesaje queda registrado con fecha, lugar y kilos por material.' },
  { t: 'Sin costo de alta', s: 'Calculá cuánto recicla tu empresa y coordinamos el primer retiro.' },
];

const A = ({ p, className, children }) => (p.to ? <Link to={p.to} className={className}>{children}</Link> : <a href={p.href} target="_blank" rel="noreferrer" className={className}>{children}</a>);

export default function Landing() {
  if (getToken()) {
    const u = getUser();
    const destino = u?.organizacion?.rol === 'plataforma' ? '/plataforma' : u?.organizacion?.rol === 'vecino' ? '/vecino' : esOperador(u) ? '/panel' : '/portal';
    return <Navigate to={destino} replace />;
  }

  return (
    <div className="land">
      <header className="land-top">
        <Link to="/" className="land-logo" aria-label="Gestión RSU — Inicio"><img src="/logo.svg" alt="Gestión RSU" height="38" style={{ display: 'block' }} /></Link>
        <nav className="land-nav">
          <a href="#como">Cómo funciona</a>
          <a href="#empresas">Empresas</a>
          <Link to="/donde-va">Guía de reciclaje</Link>
          <Link to="/ecolonias">Copa Ecolonias</Link>
          <Link to="/login" className="secondary button">Entrar</Link>
          <Link to="/calculadora-empresa" className="primary button">Cotizá tu retiro</Link>
        </nav>
      </header>

      <div className="land-oscuro">
        <section className="land-hero">
          <div>
            <p className="land-eyebrow">Plataforma de reciclaje · Paraná, Entre Ríos</p>
            <h1>Separar tus residuos hace la diferencia.</h1>
            <p className="land-lead">Conectamos vecinos, comercios, empresas y municipios con quienes recuperan el material. Cada kilo se pesa, se registra y se puede verificar.</p>
            <div className="land-ctas">
              <Link to="/register-vecino" className="land-btn land-btn-acento" style={{ padding: '13px 22px', fontSize: 15 }}>Empezá a reciclar</Link>
              <Link to="/pedir-retiro" className="land-btn-sec" style={{ padding: '13px 22px', fontSize: 15 }}>Pedí un retiro</Link>
            </div>
          </div>
          <div className="land-hero-vid">
            <video src="/como-funciona.mp4" poster="/como-funciona.jpg" autoPlay muted loop playsInline preload="metadata" aria-label="Video: cómo funciona Gestión RSU" />
          </div>
        </section>
        <div className="land-franja">
          <ul>{GARANTIAS.map((g) => <li key={g.t}><b>{g.t}</b><span>{g.s}</span></li>)}</ul>
        </div>
      </div>

      <section className="land-sec">
        <div className="land-sec-in">
          <p className="land-eyebrow">Para cada actor</p>
          <h2>Una plataforma, todos los que reciclan</h2>
          <p className="land-sub">Elegí tu perfil y entrá directo a lo que necesitás.</p>
          <div className="land-perfiles">
            {PERFILES.map((p) => (
              <A key={p.t} p={p}><h3>{p.t}</h3><p>{p.s}</p><span className="ir">{p.cta} →</span></A>
            ))}
          </div>
        </div>
      </section>

      <section id="como" className="land-sec suave">
        <div className="land-sec-in">
          <p className="land-eyebrow">Cómo funciona</p>
          <h2>Del hogar a la industria, con trazabilidad</h2>
          <p className="land-sub">Cuatro pasos, y cada uno deja un registro.</p>
          <ol className="land-pasos">{PASOS.map((p) => <li key={p.t}><b>{p.t}</b><span>{p.s}</span></li>)}</ol>
        </div>
      </section>

      <section id="empresas" className="land-sec">
        <div className="land-sec-in land-dos">
          <div>
            <p className="land-eyebrow">Empresas, hoteles y comercios</p>
            <h2>Tu cartón retirado y medido, todos los meses</h2>
            <p className="land-sub" style={{ marginBottom: 24 }}>Sabé cuánto recupera tu organización y mostralo con datos.</p>
            <div className="land-ctas" style={{ marginTop: 0 }}>
              <Link to="/calculadora-empresa" className="land-btn">Calculá cuánto recicla tu empresa</Link>
            </div>
          </div>
          <ul className="land-lista">{EMPRESAS.map((e) => <li key={e.t}><b>{e.t}</b><span>{e.s}</span></li>)}</ul>
        </div>
      </section>

      <div className="land-oscuro">
        <section className="land-cta-final">
          <h2>Empezá hoy a reciclar con datos</h2>
          <p>Gratis para vecinos. Para empresas y comercios, coordinamos el primer retiro sin costo de alta.</p>
          <div className="land-ctas">
            <Link to="/register-vecino" className="land-btn land-btn-acento">Crear cuenta de vecino</Link>
            <Link to="/calculadora-empresa" className="land-btn-sec">Cotizá el retiro para tu empresa</Link>
          </div>
        </section>
      </div>

      <PiePublico />
    </div>
  );
}
