// Ficha de un comercio adherido: quién es, dónde está, dónde ver sus productos y su beneficio con cómo canjearlo.
import { useEffect } from 'react';
import { enlacesComercio } from '../../components/enlacesComercio.js';
import { distanciaKm, fmtDistancia } from './cercania.js';

const RUBRO = {
  almacen: 'Almacén', verduleria: 'Verdulería', panaderia: 'Panadería', carniceria: 'Carnicería', dietetica: 'Dietética',
  farmacia: 'Farmacia', cafe_bar: 'Café / bar', restaurante: 'Restaurante', indumentaria: 'Indumentaria', libreria: 'Librería',
  ferreteria: 'Ferretería', servicios: 'Servicios', otro: 'Comercio',
};
const gris = 'var(--gris, #5f7177)';
const caja = { background: '#fff', borderRadius: 18, border: '1px solid var(--borde, #e2e8ea)', padding: 18 };
const chip = { display: 'inline-flex', alignItems: 'center', gap: 6, border: '1px solid var(--borde, #cbd5d1)', borderRadius: 99, padding: '7px 13px', fontSize: 14, fontWeight: 600, color: 'var(--verde, #0f766e)', textDecoration: 'none', background: '#fff' };

export function Logo({ c, tam = 56 }) {
  if (c.logo) return <img src={c.logo} alt="" style={{ width: tam, height: tam, borderRadius: tam / 4, objectFit: 'cover', border: '1px solid var(--borde, #e2e8ea)', background: '#fff', flexShrink: 0 }} />;
  return <div aria-hidden="true" style={{ width: tam, height: tam, borderRadius: tam / 4, background: '#e6f4f1', color: '#0b5a54', display: 'grid', placeItems: 'center', fontWeight: 800, fontSize: tam * 0.4, flexShrink: 0 }}>{c.nombre?.[0] ?? '·'}</div>;
}

export default function FichaComercio({ c, saldo, pos, generando, onCanjear, onCerrar }) {
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const esc = (e) => { if (e.key === 'Escape') onCerrar(); };
    window.addEventListener('keydown', esc);
    return () => { document.body.style.overflow = prev; window.removeEventListener('keydown', esc); };
  }, [onCerrar]);

  const dist = fmtDistancia(distanciaKm(pos, c));
  const enlaces = enlacesComercio(c);
  const faltan = Math.max(0, c.puntos - (saldo ?? 0));
  const comoLlegar = c.lat != null ? `https://www.google.com/maps/dir/?api=1&destination=${c.lat},${c.lng}` : c.direccion ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${c.direccion}, ${c.ciudad || 'Paraná'}`)}` : null;

  return (
    <div role="dialog" aria-modal="true" aria-label={c.nombre} style={{ position: 'fixed', inset: 0, zIndex: 50, background: 'var(--fondo, #f5f7f8)', overflowY: 'auto', WebkitOverflowScrolling: 'touch' }}>
      <div style={{ background: 'linear-gradient(160deg, #0f766e, #115e59)', height: 150, position: 'relative' }}>
        <button type="button" onClick={onCerrar} aria-label="Volver" style={{ position: 'absolute', top: 14, left: 14, width: 42, height: 42, minHeight: 0, borderRadius: 99, border: 0, background: 'rgba(255,255,255,0.95)', color: '#0f172a', fontSize: 22, fontWeight: 700, cursor: 'pointer', boxShadow: '0 2px 8px rgba(0,0,0,0.15)' }}>←</button>
      </div>
      <div style={{ maxWidth: 640, margin: '-44px auto 0', padding: '0 16px 40px', display: 'flex', flexDirection: 'column', gap: 14, position: 'relative' }}>
        <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', gap: 12 }}>
          <div style={{ borderRadius: 24, boxShadow: '0 6px 20px rgba(0,0,0,0.12)' }}><Logo c={c} tam={88} /></div>
          {dist && <span style={{ fontSize: 14, color: gris, paddingBottom: 6 }}>Estás a {dist}</span>}
        </div>
        <div>
          <h1 style={{ margin: 0, fontSize: 28 }}>{c.nombre}</h1>
          <div style={{ fontSize: 15, color: gris, marginTop: 2 }}>{RUBRO[c.rubro] ?? 'Comercio'}</div>
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          {c.direccion && <span style={{ ...chip, color: '#0f172a' }}>📍 {c.direccion}</span>}
          {c.horario && <span style={{ ...chip, color: '#0f172a' }}>🕒 {c.horario}</span>}
          {enlaces.map((e) => <a key={e.id} href={e.href} target="_blank" rel="noopener noreferrer" style={chip}>{e.label}</a>)}
        </div>
        {c.canjearon > 0 && <div style={{ fontSize: 14, color: gris }}>♻️ {c.canjearon} {c.canjearon === 1 ? 'vecino ya canjeó' : 'vecinos ya canjearon'} acá</div>}

        <h2 style={{ margin: '8px 0 0', fontSize: 19 }}>Beneficio</h2>
        <section style={{ ...caja, display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10, alignItems: 'flex-start' }}>
            <strong style={{ fontSize: 20, lineHeight: 1.25 }}>{c.beneficio}</strong>
            <span style={{ background: '#e6f4f1', color: '#0b5a54', borderRadius: 99, padding: '5px 11px', fontWeight: 800, fontSize: 15, whiteSpace: 'nowrap' }}>{c.puntos} pts</span>
          </div>
          <div>
            <b style={{ fontSize: 15 }}>Cómo canjear</b>
            <ol style={{ margin: '8px 0 0', paddingLeft: 0, listStyle: 'none', display: 'flex', flexDirection: 'column', gap: 8, fontSize: 15 }}>
              {['Andá al local y tocá “Obtener código” cuando estés en la caja.', 'Mostrá el código de 4 números (vence a los 10 minutos).', 'El cajero lo valida y te da el beneficio.'].map((t, i) => (
                <li key={t} style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
                  <span style={{ flexShrink: 0, width: 24, height: 24, borderRadius: 99, background: '#fde68a', display: 'grid', placeItems: 'center', fontWeight: 800, fontSize: 13 }}>{i + 1}</span>{t}
                </li>
              ))}
            </ol>
          </div>
          {c.condiciones && <div><b style={{ fontSize: 15 }}>Condiciones</b><p style={{ margin: '4px 0 0', fontSize: 14, color: gris }}>{c.condiciones}</p></div>}
          {faltan === 0 ? (
            <button type="button" disabled={generando} onClick={() => onCanjear(c)} style={{ background: 'var(--verde, #0f766e)', color: '#fff', border: 'none', borderRadius: 12, padding: 14, fontSize: 17, fontWeight: 800, cursor: 'pointer' }}>{generando ? 'Generando…' : 'Obtener código'}</button>
          ) : (
            <div style={{ background: '#f1f5f4', borderRadius: 12, padding: 14, textAlign: 'center', fontSize: 15, color: gris }}>Te faltan <b>{faltan}</b> puntos para este beneficio</div>
          )}
        </section>

        {comoLlegar && (
          <a href={comoLlegar} target="_blank" rel="noopener noreferrer" style={{ ...caja, textAlign: 'center', fontWeight: 700, color: 'var(--verde, #0f766e)', textDecoration: 'none', fontSize: 16 }}>🧭 Cómo llegar</a>
        )}
      </div>
    </div>
  );
}
