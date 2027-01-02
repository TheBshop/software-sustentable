// Recorrido del recolector de cartón: lista de comercios que avisaron y carga de kilos en cada parada. Se entra con su link, sin usuario.
import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';

const BASE = import.meta.env.VITE_API_URL || '';
const kg = (n) => Number(n ?? 0).toLocaleString('es-AR', { maximumFractionDigits: 1 });
const dia = (d) => new Date(d).toLocaleDateString('es-AR', { weekday: 'short', day: 'numeric', month: 'numeric' });
const mapa = (p) => (p.lat != null ? `https://www.google.com/maps/dir/?api=1&destination=${p.lat},${p.lng}` : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${p.direccion ?? p.nombre}, ${p.ciudad ?? 'Paraná'}`)}`);
const waNumero = (n) => { const d = String(n).replace(/\D/g, '').replace(/^0/, ''); return d.startsWith('54') ? d : `549${d}`; };

async function llamar(path, body) {
  const r = await fetch(`${BASE}${path}`, body ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) } : undefined);
  const data = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(data.details?.[0]?.message || data.error || 'No se pudo completar. Probá de nuevo.');
  return data;
}

function Parada({ p, token, alCargar, avisado }) {
  const [valor, setValor] = useState('');
  const [error, setError] = useState(null);
  const [enviando, setEnviando] = useState(false);
  async function cargar(e) {
    e.preventDefault();
    const n = Number(String(valor).replace(',', '.'));
    if (!valor || Number.isNaN(n) || n < 0) { setError('Escribí los kilos (0 si no había).'); return; }
    setEnviando(true); setError(null);
    try { await llamar(`/api/public/recorrido/${token}/retiros`, { comercio: p.id, kg: n }); setValor(''); alCargar(); } catch (x) { setError(x.message); } finally { setEnviando(false); }
  }
  return (
    <li style={{ background: '#fff', border: `1px solid ${avisado ? '#86efac' : '#e2e8ea'}`, borderRadius: 14, padding: 14 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
        <div><strong style={{ fontSize: 17 }}>{p.nombre}</strong><div style={{ color: '#4b5b57', fontSize: 14 }}>{p.direccion ?? 'Sin dirección'}{p.horario ? ` · ${p.horario}` : ''}</div>
          <div style={{ color: '#5f7177', fontSize: 13 }}>{avisado ? `Avisó el ${dia(p.cartonListo)}` : p.ultimoRetiro ? `Último retiro: ${dia(p.ultimoRetiro)}` : 'Sin retiros todavía'}</div></div>
      </div>
      <div style={{ display: 'flex', gap: 8, margin: '10px 0' }}>
        <a href={mapa(p)} target="_blank" rel="noreferrer" style={{ flex: 1, textAlign: 'center', border: '1px solid #0f766e', color: '#0f766e', borderRadius: 10, padding: 10, fontWeight: 600, textDecoration: 'none' }}>Cómo llegar</a>
        {p.whatsapp && <a href={`https://wa.me/${waNumero(p.whatsapp)}`} target="_blank" rel="noreferrer" style={{ flex: 1, textAlign: 'center', border: '1px solid #cbd5d1', color: '#334155', borderRadius: 10, padding: 10, textDecoration: 'none' }}>WhatsApp</a>}
      </div>
      <form onSubmit={cargar} style={{ display: 'flex', gap: 8 }}>
        <label style={{ flex: 1 }}><span style={{ position: 'absolute', left: -9999 }}>Kilos retirados en {p.nombre}</span>
          <input inputMode="decimal" value={valor} onChange={(e) => { setValor(e.target.value); setError(null); }} placeholder="Kilos" style={{ width: '100%', boxSizing: 'border-box', fontSize: 18, padding: 12, borderRadius: 10, border: '1px solid #cbd5d1' }} /></label>
        <button type="submit" disabled={enviando} style={{ background: '#0f766e', color: '#fff', border: 'none', borderRadius: 10, padding: '0 18px', fontSize: 16, fontWeight: 700 }}>{enviando ? '…' : 'Cargar'}</button>
      </form>
      {error && <p role="alert" style={{ margin: '6px 0 0', color: '#b91c1c', fontSize: 14 }}>{error}</p>}
    </li>
  );
}

const VOL = { bolsa: '1 bolsa', varias_bolsas: 'Varias bolsas', mucho: 'Mucho (más de 20 kg)' };
const MAT = { carton: 'Cartón', papel: 'Papel', mezcla: 'Cartón y papel' };

function Pedido({ p, token, alCargar }) {
  const [valor, setValor] = useState('');
  const [error, setError] = useState(null);
  const [enviando, setEnviando] = useState(false);
  async function cerrar(e) {
    e.preventDefault();
    const n = Number(String(valor).replace(',', '.'));
    if (!valor || Number.isNaN(n) || n < 0) { setError('Escribí los kilos (0 si no había).'); return; }
    setEnviando(true); setError(null);
    try { await llamar(`/api/public/recorrido/${token}/pedidos/${p.id}`, { kg: n }); alCargar(); } catch (x) { setError(x.message); } finally { setEnviando(false); }
  }
  return (
    <li style={{ background: '#fff', border: '1px solid #93c5fd', borderRadius: 14, padding: 14 }}>
      <strong style={{ fontSize: 17 }}>{p.nombre}</strong>
      <div style={{ color: '#4b5b57', fontSize: 14 }}>{p.direccion}</div>
      <div style={{ color: '#5f7177', fontSize: 13 }}>{MAT[p.material] ?? 'Cartón'} · {VOL[p.volumen] ?? ''} · pidió el {dia(p.pedidoEn)}{p.detalle ? ` · ${p.detalle}` : ''}</div>
      <div style={{ display: 'flex', gap: 8, margin: '10px 0' }}>
        <a href={mapa({ direccion: p.direccion })} target="_blank" rel="noreferrer" style={{ flex: 1, textAlign: 'center', border: '1px solid #0f766e', color: '#0f766e', borderRadius: 10, padding: 10, fontWeight: 600, textDecoration: 'none' }}>Cómo llegar</a>
        <a href={`https://wa.me/${waNumero(p.whatsapp)}`} target="_blank" rel="noreferrer" style={{ flex: 1, textAlign: 'center', border: '1px solid #cbd5d1', color: '#334155', borderRadius: 10, padding: 10, textDecoration: 'none' }}>WhatsApp</a>
      </div>
      <form onSubmit={cerrar} style={{ display: 'flex', gap: 8 }}>
        <label style={{ flex: 1 }}><span style={{ position: 'absolute', left: -9999 }}>Kilos retirados en {p.direccion}</span>
          <input inputMode="decimal" value={valor} onChange={(e) => { setValor(e.target.value); setError(null); }} placeholder="Kilos" style={{ width: '100%', boxSizing: 'border-box', fontSize: 18, padding: 12, borderRadius: 10, border: '1px solid #cbd5d1' }} /></label>
        <button type="submit" disabled={enviando} style={{ background: '#0f766e', color: '#fff', border: 'none', borderRadius: 10, padding: '0 18px', fontSize: 16, fontWeight: 700 }}>{enviando ? '…' : 'Retirado'}</button>
      </form>
      {error && <p role="alert" style={{ margin: '6px 0 0', color: '#b91c1c', fontSize: 14 }}>{error}</p>}
    </li>
  );
}

export default function Recorrido() {
  const { token } = useParams();
  const [d, setD] = useState(null);
  const [err, setErr] = useState(null);
  const [verResto, setVerResto] = useState(false);
  const cargar = () => llamar(`/api/public/recorrido/${token}`).then(setD).catch((e) => setErr(e.message));
  useEffect(() => { document.title = 'Recorrido de cartón — Gestión RSU'; cargar(); }, [token]);
  const marco = { maxWidth: 520, margin: '0 auto', padding: 16, fontFamily: 'Inter, system-ui, sans-serif', color: '#13221f' };
  if (err) return <main style={marco}><h1 style={{ fontSize: 22 }}>Recorrido</h1><p>{err}</p></main>;
  if (!d) return <main style={marco}><p>Cargando…</p></main>;
  const lista = { listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: 10 };
  return (
    <main style={marco}>
      <p style={{ margin: '0 0 2px', color: '#0f766e', fontWeight: 600 }}>Gestión RSU · Recorrido de cartón</p>
      <h1 style={{ margin: '0 0 4px', fontSize: 24 }}>Hola, {d.recolector}</h1>
      <p style={{ margin: '0 0 16px', color: '#4b5b57' }}>Hoy llevás <strong>{kg(d.hoy.kg)} kg</strong> en {d.hoy.retiros.length} parada{d.hoy.retiros.length === 1 ? '' : 's'}.</p>
      <h2 style={{ fontSize: 18, margin: '0 0 8px' }}>Avisaron que tienen cartón ({d.listos.length})</h2>
      {d.listos.length === 0 ? <p style={{ color: '#4b5b57' }}>Ningún comercio avisó todavía.</p> : <ol style={lista}>{d.listos.map((p) => <Parada key={p.id} p={p} token={token} alCargar={cargar} avisado />)}</ol>}
      {d.pedidos?.length > 0 && (
        <>
          <h2 style={{ fontSize: 18, margin: '20px 0 8px' }}>Pedidos de retiro ({d.pedidos.length})</h2>
          <ol style={lista}>{d.pedidos.map((p) => <Pedido key={p.id} p={p} token={token} alCargar={cargar} />)}</ol>
        </>
      )}
      {d.resto.length > 0 && (
        <>
          <button type="button" onClick={() => setVerResto(!verResto)} style={{ width: '100%', margin: '18px 0 10px', background: '#fff', border: '1px solid #cbd5d1', borderRadius: 12, padding: 12, fontSize: 15 }}>
            {verResto ? 'Ocultar' : 'Ver'} los otros {d.resto.length} comercios (sin aviso)
          </button>
          {verResto && <ul style={lista}>{d.resto.map((p) => <Parada key={p.id} p={p} token={token} alCargar={cargar} />)}</ul>}
        </>
      )}
    </main>
  );
}
