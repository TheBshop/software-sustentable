// Reporte mensual de cartón recuperado de un comercio o empresa. Se abre con su link y se imprime o guarda en PDF.
import { useEffect, useState } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import { traer } from './Marco.jsx';

const fmt = (n, d = 1) => Number(n ?? 0).toLocaleString('es-AR', { maximumFractionDigits: d });
const nombreMes = (m) => { const [a, mm] = m.split('-').map(Number); return new Date(a, mm - 1, 1).toLocaleDateString('es-AR', { month: 'long', year: 'numeric' }); };
const mesActual = () => { const h = new Date(); return `${h.getFullYear()}-${String(h.getMonth() + 1).padStart(2, '0')}`; };

export default function Reporte() {
  const { token } = useParams();
  const [q, setQ] = useSearchParams();
  const mes = q.get('mes') || mesActual();
  const [d, setD] = useState(undefined);
  useEffect(() => { document.title = 'Reporte de reciclaje — Gestión RSU'; setD(undefined); traer(`/api/public/reporte/${token}?mes=${mes}`).then((x) => setD(x ?? null)); }, [token, mes]);
  const hoja = { maxWidth: 760, margin: '0 auto', padding: 24, fontFamily: 'Inter, system-ui, sans-serif', color: '#13221f' };
  if (d === undefined) return <main style={hoja}><p>Cargando…</p></main>;
  if (d === null) return <main style={hoja}><p>Este link no es válido. Pedí uno nuevo a Gestión RSU.</p></main>;
  const max = Math.max(1, ...d.historico.map((h) => h.kg));
  const celda = { padding: '8px 10px', borderTop: '1px solid #e2e8ea' };
  return (
    <main style={hoja}>
      <style>{'@media print { .no-print { display: none !important; } body { background: #fff; } }'}</style>
      <div className="no-print" style={{ display: 'flex', gap: 10, justifyContent: 'space-between', flexWrap: 'wrap', marginBottom: 18 }}>
        <label style={{ display: 'flex', gap: 8, alignItems: 'center' }}>Mes <input type="month" value={mes} onChange={(e) => setQ({ mes: e.target.value })} style={{ fontSize: 16, padding: 8, borderRadius: 8, border: '1px solid #cbd5d1' }} /></label>
        <button type="button" onClick={() => window.print()} style={{ background: '#0f766e', color: '#fff', border: 'none', borderRadius: 10, padding: '10px 16px', fontSize: 16, fontWeight: 700 }}>Imprimir o guardar en PDF</button>
      </div>
      <article style={{ background: '#fff', border: '1px solid #e2e8ea', borderRadius: 16, padding: 28 }}>
        <header style={{ display: 'flex', justifyContent: 'space-between', gap: 16, alignItems: 'center', marginBottom: 20 }}>
          <div style={{ display: 'flex', gap: 14, alignItems: 'center' }}>
            {d.comercio.logo && <img src={d.comercio.logo} alt="" style={{ width: 56, height: 56, borderRadius: 10, objectFit: 'cover' }} />}
            <div><h1 style={{ margin: 0, fontSize: 24 }}>{d.comercio.nombre}</h1><div style={{ color: '#4b5b57' }}>{[d.comercio.direccion, d.comercio.ciudad].filter(Boolean).join(', ')}</div></div>
          </div>
          <img src="/logo.svg" alt="Gestión RSU" height="36" />
        </header>
        <h2 style={{ margin: '0 0 14px', fontSize: 18 }}>Reporte de reciclaje · {nombreMes(d.mes)}</h2>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 12, marginBottom: 22 }}>
          {[[`${fmt(d.kg)} kg`, 'de cartón recuperado'], [`${fmt(d.co2)} kg`, 'de CO₂e evitados (estimado)'], [`${fmt(d.totalKg)} kg`, 'recuperados desde el inicio']].map(([n, l]) => (
            <div key={l} style={{ border: '1px solid #d5ebe6', borderRadius: 12, padding: 14, textAlign: 'center' }}><div style={{ fontSize: 26, fontWeight: 800, color: '#0f766e' }}>{n}</div><div style={{ color: '#4b5b57', fontSize: 14 }}>{l}</div></div>
          ))}
        </div>
        {d.historico.length > 1 && (
          <>
            <h3 style={{ margin: '0 0 8px', fontSize: 15 }}>Últimos meses (kg)</h3>
            <div style={{ display: 'flex', gap: 10, alignItems: 'flex-end', height: 130, marginBottom: 22 }}>
              {d.historico.map((h) => (
                <div key={h.mes} style={{ flex: 1, textAlign: 'center', fontSize: 12, color: '#4b5b57' }}>
                  <div style={{ fontWeight: 700, color: '#13221f' }}>{fmt(h.kg, 0)}</div>
                  <div style={{ background: h.mes === d.mes ? '#0f766e' : '#99d5c9', height: `${(h.kg / max) * 90}px`, borderRadius: 6, margin: '4px 0' }} />
                  {nombreMes(h.mes).slice(0, 3)}
                </div>
              ))}
            </div>
          </>
        )}
        <h3 style={{ margin: '0 0 6px', fontSize: 15 }}>Retiros del mes</h3>
        {d.retiros.length === 0 ? <p style={{ color: '#4b5b57' }}>No hubo retiros en este mes.</p> : (
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 15 }}>
            <thead><tr><th style={{ ...celda, borderTop: 0, textAlign: 'left' }}>Fecha</th><th style={{ ...celda, borderTop: 0, textAlign: 'right' }}>Kilos</th></tr></thead>
            <tbody>{d.retiros.map((r, i) => <tr key={i}><td style={celda}>{new Date(r.fecha).toLocaleDateString('es-AR')}</td><td style={{ ...celda, textAlign: 'right' }}>{fmt(r.kg)}</td></tr>)}</tbody>
          </table>
        )}
        <p style={{ fontSize: 12, color: '#5f7177', margin: '20px 0 0', lineHeight: 1.5 }}>Kilos registrados por Gestión RSU en cada retiro. El CO₂e evitado es una estimación con un factor de referencia de {fmt(d.factor)} kg de CO₂e por kg de cartón reciclado; no es una certificación de un tercero.</p>
      </article>
    </main>
  );
}
