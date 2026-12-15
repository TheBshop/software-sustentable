// Impacto: kilos que pesaron las cooperativas en los lugares de entrega, por material y por mes.
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Marco, { traer } from './Marco.jsx';

const fmt = (n) => Number(n || 0).toLocaleString('es-AR', { maximumFractionDigits: 1 });
const MES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
const etiquetaMes = (m) => { const [a, mm] = m.split('-'); return `${MES[Number(mm) - 1]} ${a.slice(2)}`; };

export default function Impacto() {
  const [d, setD] = useState(undefined);
  useEffect(() => { traer('/api/public/acopio/impacto').then(setD); }, []);

  const maxMat = Math.max(1, ...(d?.porMaterial ?? []).map((m) => m.kg));
  const maxMes = Math.max(1, ...(d?.porMes ?? []).map((m) => m.kg));

  return (
    <Marco titulo="Impacto" descripcion="Kilos de reciclables recuperados en Paraná, pesados por las cooperativas y trazados lote por lote.">
      <h1 style={{ margin: '0 0 8px', fontSize: 'clamp(30px, 5vw, 44px)' }}>Impacto</h1>
      <p className="muted" style={{ margin: '0 0 28px', maxWidth: 680 }}>Estos números no son estimaciones: son los kilos que pesaron las cooperativas en balanza, lote por lote.</p>

      {d === undefined && <p className="muted">Cargando…</p>}
      {d === null && <p className="muted">No pudimos cargar los datos. Probá de nuevo en un rato.</p>}
      {d && (
        <>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: 12, marginBottom: 32 }}>
            {[
              [`${fmt(d.kgRecuperados)} kg`, 'recuperados'],
              [fmt(d.vecinos), 'vecinos con entregas validadas'],
              [fmt(d.lotes), 'lotes pesados'],
              [fmt(d.puntosDeEntrega), 'lugares de entrega'],
              [fmt(d.comerciosAdheridos), 'comercios adheridos'],
            ].map(([v, l]) => (
              <div key={l} className="card" style={{ padding: 18 }}>
                <div style={{ fontSize: 28, fontWeight: 700, color: 'var(--verde, #0f766e)' }}>{v}</div>
                <div className="muted" style={{ fontSize: 13, marginTop: 4 }}>{l}</div>
              </div>
            ))}
          </div>

          {d.kgRecuperados === 0 ? (
            <p>El piloto está arrancando: todavía no hay lotes pesados. <Link to="/register-vecino">Creá tu cuenta</Link>, buscá un lugar de entrega en el Mapa y sumá los primeros kilos.</p>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 24 }}>
              <section className="card" style={{ padding: 20 }}>
                <h2 style={{ fontSize: 18, margin: '0 0 16px' }}>Kilos por material</h2>
                <div style={{ display: 'grid', gap: 10 }}>
                  {d.porMaterial.map((m) => (
                    <div key={m.material} style={{ display: 'grid', gridTemplateColumns: '150px 1fr auto', gap: 10, alignItems: 'center', fontSize: 14 }}>
                      <span>{m.label}</span>
                      <span style={{ background: '#e6f4f1', borderRadius: 4, height: 14 }}><span style={{ display: 'block', height: 14, borderRadius: 4, background: '#0f766e', width: `${(m.kg / maxMat) * 100}%` }} /></span>
                      <span style={{ fontVariantNumeric: 'tabular-nums' }}>{fmt(m.kg)} kg</span>
                    </div>
                  ))}
                </div>
                <p className="muted" style={{ fontSize: 12, margin: '12px 0 0' }}>Peso bruto por material. Rechazo total: {fmt(d.kgRechazados)} kg.</p>
              </section>
              <section className="card" style={{ padding: 20 }}>
                <h2 style={{ fontSize: 18, margin: '0 0 16px' }}>Kilos recuperados por mes</h2>
                <div style={{ display: 'flex', alignItems: 'flex-end', gap: 8, height: 180 }}>
                  {d.porMes.map((m) => (
                    <div key={m.mes} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4, height: '100%', justifyContent: 'flex-end' }}>
                      <span style={{ fontSize: 12, fontVariantNumeric: 'tabular-nums' }}>{fmt(m.kg)}</span>
                      <span style={{ width: '100%', maxWidth: 40, background: '#0f766e', borderRadius: '4px 4px 0 0', height: `${Math.max(2, (m.kg / maxMes) * 140)}px` }} />
                      <span className="muted" style={{ fontSize: 12 }}>{etiquetaMes(m.mes)}</span>
                    </div>
                  ))}
                </div>
              </section>
            </div>
          )}
          <p className="muted" style={{ fontSize: 13, marginTop: 24 }}>Cada lote de un lugar de entrega tiene su código, con la fecha de pesaje y los kilos por material.</p>
        </>
      )}
    </Marco>
  );
}
