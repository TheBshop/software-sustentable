// Pedido de retiro para vecinos, oficinas o comercios: pasamos a buscar el cartón y el papel en el próximo recorrido.
import { useState } from 'react';
import Marco, { BASE } from './Marco.jsx';

export default function PedirRetiro() {
  const [f, setF] = useState({ nombre: '', direccion: '', whatsapp: '', material: 'carton', volumen: 'varias_bolsas', detalle: '', sitio: '' });
  const [estado, setEstado] = useState(null);
  const [enviando, setEnviando] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const inp = { fontSize: 16, padding: 12, borderRadius: 8, border: '1px solid #cbd5d1', width: '100%', boxSizing: 'border-box', background: '#fff' };
  const lbl = { display: 'flex', flexDirection: 'column', gap: 6, fontWeight: 600, fontSize: 15 };

  async function enviar(e) {
    e.preventDefault();
    setEnviando(true); setEstado(null);
    try {
      const r = await fetch(`${BASE}/api/public/empresas/retiro`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(f) });
      const data = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(data.details?.[0]?.message || data.error || 'No se pudo enviar.');
      setEstado({ ok: true });
    } catch (x) { setEstado({ ok: false, t: x.message }); } finally { setEnviando(false); }
  }

  return (
    <Marco titulo="Pedí un retiro" descripcion="Pedí que pasen a buscar tu cartón y papel en Paraná. Retiramos una vez por semana.">
      <div style={{ maxWidth: 640 }}>
        <p className="land-eyebrow">Retiro de cartón y papel</p>
        <h1 style={{ margin: '8px 0', fontSize: 'clamp(28px, 5vw, 38px)' }}>Pedí un retiro</h1>
        <p className="muted" style={{ margin: '0 0 24px', fontSize: 17 }}>Pasamos una vez por semana. Dejalo plegado, seco y atado; te escribimos por WhatsApp para coordinar.</p>
        {estado?.ok ? (
          <div className="card" style={{ padding: 22 }}><h2 style={{ margin: '0 0 6px', fontSize: 20 }}>Pedido recibido</h2><p style={{ margin: 0 }}>Te escribimos por WhatsApp antes del próximo recorrido.</p></div>
        ) : (
          <form onSubmit={enviar} className="card" style={{ padding: 22, display: 'grid', gap: 14 }}>
            <label style={lbl}>Nombre o empresa<input style={inp} required value={f.nombre} onChange={set('nombre')} /></label>
            <label style={lbl}>Dirección<input style={inp} required value={f.direccion} onChange={set('direccion')} placeholder="Calle y número, Paraná" /></label>
            <label style={lbl}>WhatsApp<input style={inp} required inputMode="tel" value={f.whatsapp} onChange={set('whatsapp')} placeholder="343 ..." /></label>
            <div style={{ display: 'grid', gap: 14, gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))' }}>
              <label style={lbl}>Material<select style={inp} value={f.material} onChange={set('material')}><option value="carton">Cartón</option><option value="papel">Papel</option><option value="mezcla">Cartón y papel</option></select></label>
              <label style={lbl}>Cantidad<select style={inp} value={f.volumen} onChange={set('volumen')}><option value="bolsa">1 bolsa</option><option value="varias_bolsas">Varias bolsas</option><option value="mucho">Mucho (más de 20 kg)</option></select></label>
            </div>
            <label style={lbl}>Aclaraciones (opcional)<input style={inp} value={f.detalle} onChange={set('detalle')} placeholder="Horario, timbre, piso…" /></label>
            <input tabIndex={-1} autoComplete="off" aria-hidden="true" value={f.sitio} onChange={set('sitio')} style={{ position: 'absolute', left: -9999 }} />
            {estado && !estado.ok && <p role="alert" style={{ margin: 0, color: '#b91c1c' }}>{estado.t}</p>}
            <button type="submit" className="primary button" disabled={enviando}>{enviando ? 'Enviando…' : 'Pedir retiro'}</button>
            <p className="muted" style={{ margin: 0, fontSize: 13 }}>Usamos tus datos solo para coordinar el retiro. Ver la <a href="/privacidad">política de privacidad</a>.</p>
          </form>
        )}
      </div>
    </Marco>
  );
}
