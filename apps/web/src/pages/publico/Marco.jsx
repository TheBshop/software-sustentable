// Marco común de las páginas públicas para vecinos: encabezado, título de la pestaña y pie.
import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import WhatsAppSoporte from '../../components/WhatsAppSoporte.jsx';

export const BASE = import.meta.env.VITE_API_URL || '';
export const traer = (path) => fetch(`${BASE}${path}`).then((r) => (r.ok ? r.json() : null)).catch(() => null);

export default function Marco({ titulo, descripcion, children }) {
  useEffect(() => {
    document.title = titulo ? `${titulo} — Gestión RSU` : 'Gestión RSU';
    const meta = document.querySelector('meta[name="description"]');
    const anterior = meta?.getAttribute('content');
    if (meta && descripcion) meta.setAttribute('content', descripcion);
    window.scrollTo(0, 0);
    return () => { if (meta && anterior) meta.setAttribute('content', anterior); };
  }, [titulo, descripcion]);

  return (
    <div className="land">
      <header className="land-top">
        <Link to="/" className="land-logo" aria-label="Gestión RSU — Inicio">
          <img src="/logo.svg" alt="Gestión RSU" height="40" style={{ display: 'block' }} />
        </Link>
        <nav className="land-nav">
          <Link to="/donde-va">Guía de reciclaje</Link>
          <Link to="/ecolonias">Copa Ecolonias</Link>
          <Link to="/pedir-retiro">Pedí un retiro</Link>
          <Link to="/login" className="secondary button">Entrar</Link>
          <Link to="/calculadora-empresa" className="primary button">Cotizá tu retiro</Link>
        </nav>
      </header>
      <main style={{ maxWidth: 1080, margin: '0 auto', padding: '32px 20px 64px' }}>{children}</main>
      <PiePublico />
    </div>
  );
}

export function PiePublico() {
  return (
    <footer className="land-foot" style={{ flexWrap: 'wrap', gap: 16 }}>
      <span>Gestión RSU — Argentina, {new Date().getFullYear()}</span>
      <Link to="/donde-va">¿Dónde va esto?</Link>
      <Link to="/parana">Reciclar en Paraná</Link>
      <Link to="/impacto">Impacto</Link>
      <Link to="/ecolonias">Copa Ecolonias</Link>
      <Link to="/preguntas-frecuentes">Preguntas frecuentes</Link>
      <Link to="/organizaciones">Para organizaciones</Link>
      <Link to="/calculadora-empresa">¿Cuánto recicla tu empresa?</Link>
      <Link to="/pedir-retiro">Pedí un retiro</Link>
      <Link to="/terminos">Términos y condiciones</Link>
      <Link to="/privacidad">Política de privacidad</Link>
      <WhatsAppSoporte />
    </footer>
  );
}
