// Calculadora pública "¿Cuánto recicla tu empresa?": estimación simple y, al final, el contacto de la empresa.
import { useState } from 'react';
import Marco, { BASE } from './Marco.jsx';

// kg por persona por mes (valores de referencia aproximados para estimar, no mediciones)
const RUBROS = {
  oficina: { label: 'Oficina o estudio', carton: 1.5, papel: 3, plastico: 0.8, latas: 0.2 },
  comercio: { label: 'Comercio minorista', carton: 12, papel: 1, plastico: 2, latas: 0.3 },
  gastronomia: { label: 'Bar, restaurante o café', carton: 8, papel: 0.5, plastico: 3, latas: 2 },
  hotel: { label: 'Hotel u hospedaje', carton: 6, papel: 1.5, plastico: 3, latas: 1.5 },
  escuela: { label: 'Escuela o instituto', carton: 0.5, papel: 1.5, plastico: 0.4, latas: 0.1 },
  industria: { label: 'Industria o depósito', carton: 15, papel: 1, plastico: 5, latas: 0.3 },
};
const FACTOR = { carton: 0.9, papel: 0.9, plastico: 1.5, latas: 9 }; // kg CO2e evitados por kg reciclado (referencia)
const NOMBRE = { carton: 'Cartón', papel: 'Papel', plastico: 'Plástico', latas: 'Latas y aluminio' };
const fmt = (n) => Number(n).toLocaleString('es-AR', { maximumFractionDigits: 0 });

export default function CalculadoraEmpresa() {
  const [rubro, setRubro] = useState('oficina');
  const [personas, setPersonas] = useState(10);
  const [f, setF] = useState({ empresa: '', contacto: '', email: '', whatsapp: '', sitio: '' });
  const [estado, setEstado] = useState(null);
  const [enviando, setEnviando] = useState(false);
  const n = Math.max(0, Number(personas) || 0);
  const r = RUBROS[rubro];
  const filas = Object.keys(NOMBRE).map((k) => ({ k, kg: r[k] * n }));
  const totalKg = filas.reduce((s, x) => s + x.kg, 0);
  const co2 = filas.reduce((s, x) => s + x.kg * FACTOR[x.k], 0);
  const inp = { fontSize: 16, padding: 12, borderRadius: 10, border: '1px solid #cbd5d1', width: '100%', boxSizing: 'border-box' };
  const lbl = { display: 'flex', flexDirection: 'column', gap: 6, fontWeight: 600 };

  async function enviar(e) {
    e.preventDefault();
    setEnviando(true); setEstado(null);
    try {
      const res = await fetch(`${BASE}/api/public/empresas/lead`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...f, rubro: r.label, personas: n || undefined, estimadoKgMes: Math.round(totalKg) }) });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.details?.[0]?.message || data.error || 'No se pudo enviar.');
      setEstado({ ok: true });
    } catch (x) { setEstado({ ok: false, t: x.message }); } finally { setEnviando(false); }
  }

  return (
    <Marco titulo="¿Cuánto recicla tu empresa?" descripcion="Calculá en un minuto cuántos kilos de reciclables genera tu empresa por mes en Paraná y cuánto CO₂ podés evitar.">
      <h1 style={{ margin: '0 0 8px', fontSize: 'clamp(28px, 5vw, 40px)' }}>¿Cuánto recicla tu empresa?</h1>
      <p className="muted" style={{ margin: '0 0 22px', fontSize: 17, maxWidth: 640 }}>Una estimación en un minuto. Después podemos retirar tu cartón y mandarte cada mes un reporte con los kilos recuperados.</p>
      <div className="card" style={{ padding: 20, display: 'grid', gap: 14, gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', marginBottom: 18 }}>
        <label style={lbl}>Rubro<select style={inp} value={rubro} onChange={(e) => setRubro(e.target.value)}>{Object.entries(RUBROS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}</select></label>
        <label style={lbl}>Personas que trabajan ahí<input style={inp} type="number" min="1" inputMode="numeric" value={personas} onChange={(e) => setPersonas(e.target.value)} /></label>
      </div>
      <div className="card" style={{ padding: 20, marginBottom: 18 }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 12, marginBottom: 14 }}>
          {[[`${fmt(totalKg)} kg`, 'de reciclables por mes'], [`${fmt(totalKg * 12)} kg`, 'por año'], [`${fmt(co2)} kg`, 'de CO₂e evitables por mes']].map(([v, l]) => (
            <div key={l} style={{ textAlign: 'center' }}><div style={{ fontSize: 28, fontWeight: 800, color: '#0f766e' }}>{v}</div><div className="muted" style={{ fontSize: 14 }}>{l}</div></div>
          ))}
        </div>
        <ul style={{ listStyle: 'none', padding: 0, margin: 0 }}>
          {filas.map((x) => <li key={x.k} style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0', borderTop: '1px solid #e2e8ea' }}><span>{NOMBRE[x.k]}</span><strong>{fmt(x.kg)} kg/mes</strong></li>)}
        </ul>
        <p className="muted" style={{ fontSize: 13, margin: '10px 0 0' }}>Estimación con valores de referencia por persona y rubro. Los kilos reales dependen de cada lugar.</p>
      </div>
      {estado?.ok ? (
        <div className="card" style={{ padding: 20, borderColor: '#86efac' }}><h2 style={{ margin: '0 0 6px', fontSize: 20 }}>¡Gracias!</h2><p style={{ margin: 0 }}>Te vamos a escribir para coordinar el retiro y el reporte mensual.</p></div>
      ) : (
        <form onSubmit={enviar} className="card" style={{ padding: 20, display: 'grid', gap: 14 }}>
          <h2 style={{ margin: 0, fontSize: 20 }}>Quiero que retiren mi cartón y recibir el reporte</h2>
          <div style={{ display: 'grid', gap: 14, gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))' }}>
            <label style={lbl}>Empresa<input style={inp} required value={f.empresa} onChange={(e) => setF({ ...f, empresa: e.target.value })} /></label>
            <label style={lbl}>Tu nombre<input style={inp} value={f.contacto} onChange={(e) => setF({ ...f, contacto: e.target.value })} /></label>
            <label style={lbl}>Email<input style={inp} type="email" required value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} /></label>
            <label style={lbl}>WhatsApp (opcional)<input style={inp} inputMode="tel" value={f.whatsapp} onChange={(e) => setF({ ...f, whatsapp: e.target.value })} /></label>
          </div>
          <input tabIndex={-1} autoComplete="off" aria-hidden="true" value={f.sitio} onChange={(e) => setF({ ...f, sitio: e.target.value })} style={{ position: 'absolute', left: -9999 }} />
          {estado && !estado.ok && <p role="alert" style={{ margin: 0, color: '#b91c1c' }}>{estado.t}</p>}
          <button type="submit" className="primary button" disabled={enviando}>{enviando ? 'Enviando…' : 'Enviar'}</button>
          <p className="muted" style={{ margin: 0, fontSize: 13 }}>Usamos tus datos solo para contactarte por este servicio. Ver la <a href="/privacidad">política de privacidad</a>.</p>
        </form>
      )}
    </Marco>
  );
}
