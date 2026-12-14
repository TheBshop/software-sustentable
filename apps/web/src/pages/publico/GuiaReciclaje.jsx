// Guía de reciclaje compartida: la página pública y la pestaña "¿Dónde va?" de la app del vecino.
import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { traer } from './Marco.jsx';
import { GUIA, ESTADO, DESTINO, PUNTOS_POR_KG, buscar } from './guia.js';
import { MATERIALES_GUIA } from './materiales.js';

const RECIBE_POR_OBJETO = {
  'Pilas y baterías': 'pilas', 'Aceite de cocina usado': 'aceite', 'Celulares y computadoras': 'electronicos',
  'Ropa y telas': 'textil', 'Tapitas de plástico': 'tapitas',
};

function Lista({ titulo, items, color }) {
  if (!items.length) return null;
  return (
    <div>
      <b style={{ fontSize: 14, color }}>{titulo}</b>
      <ul style={{ margin: '6px 0 0', paddingLeft: 18, fontSize: 14, lineHeight: 1.5 }}>{items.map((x) => <li key={x}>{x}</li>)}</ul>
    </div>
  );
}

function FichaMaterial({ m, onCerrar, verObjetos }) {
  return (
    <article className="card" style={{ padding: 20, borderTop: `4px solid ${m.color}`, display: 'flex', flexDirection: 'column', gap: 14 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
        <h2 style={{ margin: 0, fontSize: 22 }}>{m.icono} {m.nombre}</h2>
        <button onClick={onCerrar} aria-label="Cerrar" style={{ background: 'none', border: 0, fontSize: 20, cursor: 'pointer', color: '#334155' }}>✕</button>
      </div>
      <p style={{ margin: 0, fontWeight: 600, color: m.color }}>{m.puntos ? `Suma ${m.puntos} puntos por kg en los lugares de entrega` : 'No suma puntos.'}</p>
      <div><b style={{ fontSize: 14 }}>¿Por qué separarlo?</b><p style={{ margin: '4px 0 0', fontSize: 14, lineHeight: 1.5 }}>{m.porque}</p></div>
      <Lista titulo="Cómo prepararlo" items={m.preparar} color="#0f172a" />
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 14 }}>
        <Lista titulo="✓ Sí va" items={m.si} color="#166534" />
        <Lista titulo="✕ No va" items={m.no} color="#991b1b" />
      </div>
      <div>
        <b style={{ fontSize: 14 }}>¿Cómo se recicla?</b>
        <ol style={{ margin: '6px 0 0', paddingLeft: 20, fontSize: 14, lineHeight: 1.5 }}>{m.proceso.map((x) => <li key={x}>{x}</li>)}</ol>
      </div>
      <button onClick={verObjetos} style={{ alignSelf: 'flex-start', background: m.color, color: '#fff', border: 0, borderRadius: 10, padding: '10px 16px', fontWeight: 600, cursor: 'pointer' }}>Ver objetos de {m.nombre.toLowerCase()}</button>
    </article>
  );
}

export default function GuiaReciclaje({ enApp = false }) {
  const [q, setQ] = useState('');
  const [abierto, setAbierto] = useState(null);
  const [lugares, setLugares] = useState([]);
  useEffect(() => { traer('/api/public/acopio/puntos').then((d) => setLugares(d?.items ?? [])); }, []);
  const quienRecibe = (nombre) => { const k = RECIBE_POR_OBJETO[nombre]; return k ? lugares.filter((l) => l.recibe?.some((r) => r.id === k)) : []; };
  const resultados = useMemo(() => buscar(q), [q]);
  const grupos = useMemo(() => {
    const m = new Map();
    for (const it of resultados) m.set(it.grupo, [...(m.get(it.grupo) ?? []), it]);
    return [...m.entries()];
  }, [resultados]);
  const mat = MATERIALES_GUIA.find((m) => m.id === abierto);

  return (
    <div>
      <h2 style={{ fontSize: enApp ? 18 : 22, margin: '0 0 10px' }}>Elegí un material</h2>
      <div style={{ display: 'grid', gridTemplateColumns: `repeat(auto-fill, minmax(${enApp ? 100 : 130}px, 1fr))`, gap: 10, marginBottom: 16 }}>
        {MATERIALES_GUIA.map((m) => (
          <button key={m.id} onClick={() => setAbierto(abierto === m.id ? null : m.id)}
            style={{ background: abierto === m.id ? m.color : '#fff', color: abierto === m.id ? '#fff' : '#0f172a', border: `2px solid ${m.color}`, borderRadius: 12, padding: '12px 8px', cursor: 'pointer', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4, fontWeight: 600, fontSize: 13 }}>
            <span style={{ fontSize: 26 }}>{m.icono}</span>{m.nombre}
            <span style={{ fontSize: 11, fontWeight: 500, opacity: 0.85 }}>{m.puntos ? `${m.puntos} pts/kg` : 'No suma puntos'}</span>
          </button>
        ))}
      </div>
      {mat && <div style={{ marginBottom: 24 }}><FichaMaterial m={mat} onCerrar={() => setAbierto(null)} verObjetos={() => { setQ(mat.grupo); setAbierto(null); }} /></div>}

      <h2 style={{ fontSize: enApp ? 18 : 22, margin: '8px 0 10px' }}>O buscá un objeto</h2>
      <input type="search" aria-label="Buscar un objeto" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Ej.: caja de pizza, pilas, tetra, lata"
        style={{ width: '100%', maxWidth: 560, fontSize: 17, padding: '13px 16px', borderRadius: 12, boxSizing: 'border-box' }} />
      <p className="muted" style={{ fontSize: 13, margin: '8px 0 24px' }}>{q ? `${resultados.length} resultado${resultados.length === 1 ? '' : 's'}` : `${GUIA.length} objetos`}</p>

      {grupos.map(([grupo, items]) => (
        <section key={grupo} style={{ marginBottom: 28 }}>
          <h3 style={{ fontSize: 18, margin: '0 0 12px' }}>{grupo}</h3>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: 12 }}>
            {items.map((it) => {
              const est = ESTADO[it.e];
              const pts = PUNTOS_POR_KG[it.d];
              const reciben = quienRecibe(it.n);
              return (
                <article key={it.n} className="card" style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 6 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, alignItems: 'flex-start' }}>
                    <h4 style={{ margin: 0, fontSize: 16 }}>{it.n}</h4>
                    <span style={{ background: est.fondo, color: est.tinta, borderRadius: 999, padding: '2px 8px', fontSize: 12, fontWeight: 600, whiteSpace: 'nowrap' }}>{est.label}</span>
                  </div>
                  <p style={{ margin: 0, fontSize: 14, lineHeight: 1.45 }}>{it.t}</p>
                  <p className="muted" style={{ margin: 0, fontSize: 13 }}>{DESTINO[it.d]}{pts && it.e !== 'no' ? ` · ${pts} puntos por kg` : ''}</p>
                  {reciben.length > 0 && (
                    <p style={{ margin: 0, fontSize: 13, color: '#5b21b6', fontWeight: 600 }}>Lo reciben: {reciben.map((l) => l.nombre).join(', ')} · <Link to="/parana">ver en el mapa</Link></p>
                  )}
                </article>
              );
            })}
          </div>
        </section>
      ))}
      {!resultados.length && <p>No encontramos “{q}”. Probá con otra palabra o elegí un material arriba.</p>}
      <p className="muted" style={{ fontSize: 13, marginTop: 24 }}>Criterio general para Argentina. Cada cooperativa puede recibir más o menos materiales: ante la duda, consultá en tu lugar de entrega. Para residuos especiales, consultá en la Municipalidad de Paraná dónde se reciben.</p>
    </div>
  );
}
