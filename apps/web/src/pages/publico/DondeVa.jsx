// "¿Dónde va esto?": buscador de objetos de uso diario con su destino y, si se recicla, los puntos que suma.
import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import Marco, { traer } from './Marco.jsx';
import { GUIA, ESTADO, DESTINO, PUNTOS_POR_KG, buscar } from './guia.js';

// Objetos de la guía que algún lugar de entrega puede recibir en un contenedor especial
const RECIBE_POR_OBJETO = {
  'Pilas y baterías': 'pilas', 'Aceite de cocina usado': 'aceite', 'Celulares y computadoras': 'electronicos',
  'Ropa y telas': 'textil', 'Tapitas de plástico': 'tapitas',
};

export default function DondeVa() {
  const [q, setQ] = useState('');
  const [lugares, setLugares] = useState([]);
  useEffect(() => { traer('/api/public/acopio/puntos').then((d) => setLugares(d?.items ?? [])); }, []);
  const quienRecibe = (nombre) => { const k = RECIBE_POR_OBJETO[nombre]; return k ? lugares.filter((l) => l.recibe?.some((r) => r.id === k)) : []; };
  const resultados = useMemo(() => buscar(q), [q]);
  const grupos = useMemo(() => {
    const m = new Map();
    for (const it of resultados) m.set(it.grupo, [...(m.get(it.grupo) ?? []), it]);
    return [...m.entries()];
  }, [resultados]);

  return (
    <Marco titulo="¿Dónde va esto?" descripcion="Buscá cualquier objeto y te decimos si se recicla, cómo prepararlo y dónde llevarlo en Paraná.">
      <h1 style={{ margin: '0 0 8px', fontSize: 'clamp(30px, 5vw, 44px)' }}>¿Dónde va esto?</h1>
      <p className="muted" style={{ margin: '0 0 20px', maxWidth: 640 }}>Buscá un objeto y te decimos si se recicla, cómo prepararlo y dónde llevarlo. Los reciclables se entregan en los <Link to="/parana">lugares de entrega de Paraná</Link> y suman puntos.</p>

      <label style={{ display: 'block', maxWidth: 560 }}>
        <span className="sr-only" style={{ position: 'absolute', left: -9999 }}>Buscar un objeto</span>
        <input type="search" autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="Ej.: caja de pizza, pilas, tetra, lata"
          style={{ width: '100%', fontSize: 18, padding: '14px 16px', borderRadius: 12, boxSizing: 'border-box' }} />
      </label>
      <p className="muted" style={{ fontSize: 13, margin: '8px 0 28px' }}>
        {q ? `${resultados.length} resultado${resultados.length === 1 ? '' : 's'}` : `${GUIA.length} objetos`} · ¿No lo encontrás? <Link to="/register-vecino">Creá tu cuenta</Link> y sacale una foto: te decimos qué es y cómo separarlo.
      </p>

      {grupos.map(([grupo, items]) => (
        <section key={grupo} style={{ marginBottom: 28 }}>
          <h2 style={{ fontSize: 20, margin: '0 0 12px' }}>{grupo}</h2>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 12 }}>
            {items.map((it) => {
              const est = ESTADO[it.e];
              const pts = PUNTOS_POR_KG[it.d];
              return (
                <article key={it.n} className="card" style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 6 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, alignItems: 'flex-start' }}>
                    <h3 style={{ margin: 0, fontSize: 16 }}>{it.n}</h3>
                    <span style={{ background: est.fondo, color: est.tinta, borderRadius: 999, padding: '2px 8px', fontSize: 12, fontWeight: 600, whiteSpace: 'nowrap' }}>{est.label}</span>
                  </div>
                  <p style={{ margin: 0, fontSize: 14, lineHeight: 1.45 }}>{it.t}</p>
                  <p className="muted" style={{ margin: 0, fontSize: 13 }}>{DESTINO[it.d]}{pts && it.e !== 'no' ? ` · ${pts} puntos por kg` : ''}</p>
                  {quienRecibe(it.n).length > 0 && (
                    <p style={{ margin: 0, fontSize: 13, color: '#5b21b6', fontWeight: 600 }}>Lo reciben: {quienRecibe(it.n).map((l) => l.nombre).join(', ')} · <Link to="/parana">ver en el mapa</Link></p>
                  )}
                </article>
              );
            })}
          </div>
        </section>
      ))}
      {!resultados.length && (
        <p>No encontramos “{q}”. Probá con otra palabra, o <Link to="/register-vecino">creá tu cuenta</Link> y sacale una foto.</p>
      )}
      <p className="muted" style={{ fontSize: 13, marginTop: 32 }}>Criterio general para Argentina. Cada cooperativa puede recibir más o menos materiales: ante la duda, consultá en tu lugar de entrega. Para residuos especiales, consultá en la Municipalidad de Paraná dónde se reciben.</p>
    </Marco>
  );
}
