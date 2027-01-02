// Copa Ecolonias Paraná: ranking público de clubes y lugares de entrega por kilos validados por vecino.
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Marco, { traer } from './Marco.jsx';

const fmt = (n, d = 1) => Number(n ?? 0).toLocaleString('es-AR', { maximumFractionDigits: d });
const MEDALLA = ['🥇', '🥈', '🥉'];

export default function Ecolonias() {
  const [periodo, setPeriodo] = useState('mes');
  const [data, setData] = useState(null);
  useEffect(() => { setData(null); traer(`/api/public/acopio/ranking?periodo=${periodo}`).then(setData); }, [periodo]);
  const items = data?.items ?? [];
  const max = Math.max(1, ...items.map((i) => i.kgPorVecino));
  const boton = (k, t) => (
    <button type="button" onClick={() => setPeriodo(k)} aria-pressed={periodo === k}
      style={{ border: periodo === k ? '2px solid #0f766e' : '1px solid #cbd5d1', background: periodo === k ? '#0f766e' : '#fff', color: periodo === k ? '#fff' : '#0f172a', borderRadius: 99, padding: '8px 16px', fontWeight: 700, cursor: 'pointer' }}>{t}</button>
  );

  return (
    <Marco titulo="Copa Ecolonias Paraná" descripcion="Ranking en vivo de los clubes y lugares de entrega de Paraná que más reciclan por vecino.">
      <h1 style={{ margin: '0 0 8px', fontSize: 'clamp(30px, 5vw, 44px)' }}>Copa Ecolonias Paraná</h1>
      <p className="muted" style={{ margin: '0 0 20px', maxWidth: 680, fontSize: 17 }}>Los clubes y lugares de entrega compiten por quién recupera más kilos por vecino que entrega, así un club chico puede ganarle a uno grande. Cuentan solo los kilos que pesó la cooperativa.</p>

      <div style={{ display: 'flex', gap: 8, marginBottom: 20 }}>{boton('mes', 'Este mes')}{boton('total', 'Desde el inicio')}</div>

      {data && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 12, marginBottom: 24 }}>
          {[[`${fmt(data.totalKg)} kg`, 'recuperados'], [fmt(data.totalVecinos, 0), 'vecinos que entregaron'], [fmt(items.filter((i) => i.kg > 0).length, 0), 'lugares con entregas']].map(([n, l]) => (
            <div key={l} className="card" style={{ padding: 16, textAlign: 'center' }}><div style={{ fontSize: 28, fontWeight: 800, color: '#0f766e' }}>{n}</div><div className="muted" style={{ fontSize: 14 }}>{l}</div></div>
          ))}
        </div>
      )}

      {!data && <p className="muted">Cargando…</p>}
      {data && items.length === 0 && <p>Todavía no hay lugares de entrega participando. ¿Tu club quiere ser el primero? Escribinos a <a href="mailto:valentinoruberto@icloud.com">valentinoruberto@icloud.com</a>.</p>}

      <ol style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: 10 }}>
        {items.map((i, n) => (
          <li key={i.nombre} className="card" style={{ padding: 16, display: 'flex', gap: 14, alignItems: 'center' }}>
            <div style={{ width: 40, textAlign: 'center', fontSize: i.kg > 0 && n < 3 ? 28 : 18, fontWeight: 800, color: '#5f7177', flexShrink: 0 }}>{i.kg > 0 && n < 3 ? MEDALLA[n] : n + 1}</div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
                <strong style={{ fontSize: 17 }}>{i.nombre}</strong>
                <span style={{ fontWeight: 800, color: '#0f766e' }}>{fmt(i.kgPorVecino)} kg por vecino</span>
              </div>
              <div style={{ background: '#e2e8ea', borderRadius: 99, height: 10, margin: '8px 0 6px', overflow: 'hidden' }}>
                <div style={{ background: '#0f766e', height: 10, width: `${(i.kgPorVecino / max) * 100}%`, transition: 'width .5s' }} />
              </div>
              <div className="muted" style={{ fontSize: 13 }}>{fmt(i.kg)} kg · {i.vecinos} {i.vecinos === 1 ? 'vecino' : 'vecinos'} · {i.entregas} entregas</div>
            </div>
          </li>
        ))}
      </ol>

      <section className="card" style={{ padding: 20, marginTop: 28 }}>
        <h2 style={{ margin: '0 0 8px', fontSize: 20 }}>¿Cómo suma tu club?</h2>
        <p style={{ margin: 0, lineHeight: 1.55 }}>Los socios llevan sus reciclables limpios y secos al bolsón del club y escanean el QR con la app. Cuando la cooperativa pesa el bolsón, los kilos suman al club y cada socio recibe sus puntos para canjear en comercios. <Link to="/register-vecino">Creá tu cuenta</Link> o escribinos para sumar tu club: <a href="mailto:valentinoruberto@icloud.com">valentinoruberto@icloud.com</a>.</p>
      </section>
    </Marco>
  );
}
