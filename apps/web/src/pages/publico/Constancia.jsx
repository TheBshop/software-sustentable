// Constancia pública de un lote pesado: para hoteles, empresas y municipios que necesitan respaldo de lo recuperado.
import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import Marco, { traer } from './Marco.jsx';

const fmt = (n) => Number(n ?? 0).toLocaleString('es-AR', { maximumFractionDigits: 1 });

export default function Constancia() {
  const { codigo } = useParams();
  const [d, setD] = useState(undefined);
  useEffect(() => { traer(`/api/public/acopio/constancias/${encodeURIComponent(codigo)}`).then((x) => setD(x ?? null)); }, [codigo]);
  const celda = { padding: '8px 10px', borderTop: '1px solid #e2e8ea' };

  return (
    <Marco titulo={`Constancia ${codigo}`}>
      <style>{'@media print { .land-top, footer, .no-print { display: none !important; } main { padding: 0 !important; } }'}</style>
      {d === undefined && <p className="muted">Buscando la constancia…</p>}
      {d === null && <p>No encontramos un lote pesado con el código <strong>{codigo}</strong>. Revisá que esté bien escrito.</p>}
      {d && (
        <article className="card" style={{ padding: 28, maxWidth: 720 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap', alignItems: 'baseline' }}>
            <h1 style={{ margin: 0, fontSize: 26 }}>Constancia de material recuperado</h1>
            <span style={{ fontFamily: 'monospace', fontSize: 16, fontWeight: 700 }}>{d.codigo}</span>
          </div>
          <p className="muted" style={{ margin: '6px 0 20px' }}>Registro de los kilos pesados por la cooperativa en un retiro de Gestión RSU.</p>
          <dl style={{ display: 'grid', gridTemplateColumns: 'max-content 1fr', gap: '6px 16px', margin: '0 0 20px' }}>
            <dt className="muted">Fecha de pesaje</dt><dd style={{ margin: 0 }}>{d.pesadoEn ? new Date(d.pesadoEn).toLocaleDateString('es-AR', { day: 'numeric', month: 'long', year: 'numeric' }) : '—'}</dd>
            <dt className="muted">Lugar de entrega</dt><dd style={{ margin: 0 }}>{d.lugar?.nombre}{d.lugar?.direccion ? `, ${d.lugar.direccion}` : ''}</dd>
            <dt className="muted">Pesó y retiró</dt><dd style={{ margin: 0 }}>{d.cooperativa ?? '—'}</dd>
            <dt className="muted">Entregas incluidas</dt><dd style={{ margin: 0 }}>{d.entregas}</dd>
          </dl>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 15 }}>
            <thead><tr><th style={{ ...celda, borderTop: 0, textAlign: 'left' }}>Material</th><th style={{ ...celda, borderTop: 0, textAlign: 'right' }}>Kilos</th></tr></thead>
            <tbody>
              {d.pesos.map((p) => <tr key={p.material}><td style={celda}>{p.label}</td><td style={{ ...celda, textAlign: 'right' }}>{fmt(p.kg)}</td></tr>)}
              <tr><td style={celda}>Rechazo (no reciclable)</td><td style={{ ...celda, textAlign: 'right' }}>−{fmt(d.rechazoKg)}</td></tr>
              <tr><td style={{ ...celda, fontWeight: 800 }}>Total recuperado</td><td style={{ ...celda, textAlign: 'right', fontWeight: 800 }}>{fmt(d.netoKg)} kg</td></tr>
            </tbody>
          </table>
          <p style={{ fontSize: 13, color: '#4b5b57', margin: '20px 0 0', lineHeight: 1.5 }}>Los kilos son los informados por la cooperativa al pesar el lote. Esta constancia no es una certificación de un organismo ni de un tercero independiente. Se puede verificar en gestionrsu.com/constancia/{d.codigo}.</p>
          <button type="button" className="primary button no-print" onClick={() => window.print()} style={{ marginTop: 20 }}>Imprimir o guardar en PDF</button>
        </article>
      )}
    </Marco>
  );
}
