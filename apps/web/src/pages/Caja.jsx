// Caja del comercio adherido: valida el código de canje que muestra el vecino. Se entra con el link de caja, sin usuario.
import { lazy, Suspense, useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';

import CalculadoraPuntos from '../components/CalculadoraPuntos.jsx';

const EscanerQR = lazy(() => import('../components/EscanerQR.jsx'));
const BASE = import.meta.env.VITE_API_URL || '';
const fecha = (d) => new Date(d).toLocaleString('es-AR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });

async function llamar(path, body, method = 'POST') {
  const r = await fetch(`${BASE}${path}`, body ? { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) } : undefined);
  const data = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(data.details?.[0]?.message || data.error || 'No se pudo completar. Probá de nuevo.');
  return data;
}

export default function Caja() {
  const { token } = useParams();
  const [info, setInfo] = useState(null);
  const [errorCarga, setErrorCarga] = useState(null);
  const [codigo, setCodigo] = useState('');
  const [resultado, setResultado] = useState(null);
  const [error, setError] = useState(null);
  const [enviando, setEnviando] = useState(false);
  const [escaneando, setEscaneando] = useState(false);

  const cargar = () => llamar(`/api/public/caja/${token}`).then(setInfo).catch((e) => setErrorCarga(e.message));
  useEffect(() => { document.title = 'Caja — Gestión RSU'; cargar(); }, [token]);

  async function validar(c = codigo) {
    const limpio = String(c).replace(/\D/g, '').slice(0, 4);
    if (limpio.length !== 4) { setError('El código tiene 4 números.'); return; }
    setError(null); setEnviando(true);
    try {
      setResultado(await llamar(`/api/public/caja/${token}/validar`, { codigo: limpio }));
      setCodigo('');
      cargar();
    } catch (e) { setError(e.message); } finally { setEnviando(false); }
  }

  const caja = { maxWidth: 480, margin: '0 auto', padding: 20, fontFamily: 'Inter, system-ui, sans-serif', color: '#13221f' };
  if (errorCarga) return <main style={caja}><h1 style={{ fontSize: 22 }}>Caja</h1><p>{errorCarga}</p></main>;
  if (!info) return <main style={caja}><p>Cargando…</p></main>;

  if (info.aporta === 'carton') return <CajaCarton token={token} info={info} alCambiar={cargar} estilo={caja} />;

  return (
    <main style={caja}>
      <p style={{ margin: '0 0 4px', color: '#0f766e', fontWeight: 600 }}>Gestión RSU · Caja</p>
      <h1 style={{ margin: '0 0 4px', fontSize: 26 }}>{info.nombre}</h1>
      <p style={{ margin: '0 0 20px', color: '#4b5b57' }}>Beneficio: <strong>{info.beneficio}</strong> · {info.puntos} puntos</p>

      {resultado ? (
        <div style={{ background: '#dcfce7', border: '2px solid #16a34a', borderRadius: 16, padding: 24, textAlign: 'center' }}>
          <div aria-hidden="true" style={{ fontSize: 44, color: '#166534', lineHeight: 1 }}>✓</div>
          <p style={{ margin: '8px 0 4px', fontSize: 15, color: '#166534' }}>Canje válido de {resultado.vecino}</p>
          <p style={{ margin: '0 0 16px', fontSize: 26, fontWeight: 700, color: '#14532d' }}>Aplicá: {resultado.beneficio}</p>
          <button type="button" onClick={() => setResultado(null)} style={{ background: '#0f766e', color: '#fff', border: 'none', borderRadius: 10, padding: '14px 22px', fontSize: 17, fontWeight: 600 }}>Validar otro</button>
        </div>
      ) : (
        <form onSubmit={(e) => { e.preventDefault(); validar(); }} style={{ background: '#fff', border: '1px solid #d5ebe6', borderRadius: 16, padding: 20, display: 'flex', flexDirection: 'column', gap: 14 }}>
          <label htmlFor="codigo" style={{ fontWeight: 600, fontSize: 17 }}>Código que te muestra el vecino</label>
          <input id="codigo" inputMode="numeric" autoComplete="off" maxLength={4} value={codigo} onChange={(e) => setCodigo(e.target.value.replace(/\D/g, ''))}
            placeholder="0000" style={{ fontSize: 40, letterSpacing: 12, textAlign: 'center', padding: '12px 8px', borderRadius: 12, border: '2px solid #cbd5d1', fontVariantNumeric: 'tabular-nums' }} />
          {error && <p role="alert" style={{ margin: 0, color: '#b91c1c', fontSize: 15 }}>{error}</p>}
          <button type="submit" disabled={enviando} style={{ background: '#0f766e', color: '#fff', border: 'none', borderRadius: 12, padding: 16, fontSize: 19, fontWeight: 700 }}>{enviando ? 'Validando…' : 'Validar canje'}</button>
          <button type="button" onClick={() => setEscaneando(true)} style={{ background: '#fff', color: '#0f766e', border: '2px solid #0f766e', borderRadius: 12, padding: 14, fontSize: 17, fontWeight: 600 }}>Escanear el QR del vecino</button>
        </form>
      )}

      <p style={{ margin: '20px 0 8px', fontSize: 15 }}>
        Canjes este mes: <strong>{info.usadosEsteMes}</strong>{info.topeMensual ? ` de ${info.topeMensual}` : ''}
      </p>
      {info.recientes.length > 0 && (
        <ul style={{ listStyle: 'none', padding: 0, margin: 0, fontSize: 14, color: '#4b5b57' }}>
          {info.recientes.map((r, i) => <li key={i} style={{ padding: '6px 0', borderTop: '1px solid #e5efec' }}>{fecha(r.usadoEn)} · código {r.codigo}</li>)}
        </ul>
      )}
      <MiBeneficio token={token} info={info} alGuardar={cargar} />

      <p style={{ marginTop: 24, fontSize: 13, color: '#4b5b57' }}>Guardá este link en el celular de la caja. No lo compartas fuera del comercio.</p>

      {escaneando && (
        <Suspense fallback={null}>
          <EscanerQR titulo="Escaneá el QR del vecino" onCerrar={() => setEscaneando(false)} onLeido={(t) => { setEscaneando(false); const c = String(t).replace(/\D/g, '').slice(-4); setCodigo(c); validar(c); }} />
        </Suspense>
      )}
    </main>
  );
}

// El comercio cambia su beneficio, cuántos puntos cuesta y su tope mensual. Rige para los códigos nuevos.
function MiBeneficio({ token, info, alGuardar }) {
  const [abierto, setAbierto] = useState(false);
  const [f, setF] = useState({ beneficio: info.beneficio === 'Beneficio a confirmar' ? '' : info.beneficio, puntos: info.puntos, condiciones: info.condiciones ?? '', topeMensual: info.topeMensual ?? '' });
  const [msg, setMsg] = useState(null);
  const [guardando, setGuardando] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const inp = { fontSize: 16, padding: '12px', borderRadius: 10, border: '1px solid #cbd5d1', width: '100%', boxSizing: 'border-box' };
  const lbl = { display: 'flex', flexDirection: 'column', gap: 6, fontWeight: 600, fontSize: 15 };

  async function guardar(e) {
    e.preventDefault();
    setGuardando(true); setMsg(null);
    try {
      await llamar(`/api/public/caja/${token}/beneficio`, { ...f, puntos: Number(f.puntos), topeMensual: f.topeMensual === '' ? null : Number(f.topeMensual) }, 'PATCH');
      setMsg({ ok: true, t: 'Listo: los vecinos ya ven tu beneficio nuevo.' });
      alGuardar();
    } catch (x) { setMsg({ ok: false, t: x.message }); } finally { setGuardando(false); }
  }

  if (!abierto) {
    return (
      <button type="button" onClick={() => setAbierto(true)} style={{ marginTop: 20, width: '100%', background: '#fff', color: '#0f766e', border: '2px solid #0f766e', borderRadius: 12, padding: 14, fontSize: 16, fontWeight: 700 }}>
        {info.beneficio === 'Beneficio a confirmar' ? 'Cargar mi beneficio' : 'Cambiar mi beneficio'}
      </button>
    );
  }
  return (
    <form onSubmit={guardar} style={{ marginTop: 20, background: '#fff', border: '1px solid #d5ebe6', borderRadius: 16, padding: 20, display: 'flex', flexDirection: 'column', gap: 14 }}>
      <h2 style={{ margin: 0, fontSize: 20 }}>Mi beneficio</h2>
      <label style={lbl}>¿Qué ofrecés?<input style={inp} value={f.beneficio} onChange={set('beneficio')} required placeholder="10% de descuento, un café, 2x1" /></label>
      <label style={lbl}>Puntos que cuesta<input style={inp} type="number" min="50" max="20000" value={f.puntos} onChange={set('puntos')} required /></label>
      <CalculadoraPuntos puntos={f.puntos} onElegir={(puntos) => setF((x) => ({ ...x, puntos }))} />
      <label style={lbl}>Condiciones <span style={{ fontWeight: 400, fontSize: 13, color: '#4b5b57' }}>Opcional.</span><input style={inp} value={f.condiciones} onChange={set('condiciones')} placeholder="No acumulable. De lunes a viernes" /></label>
      <label style={lbl}>Máximo de canjes por mes <span style={{ fontWeight: 400, fontSize: 13, color: '#4b5b57' }}>Vacío = sin tope.</span><input style={inp} type="number" min="1" value={f.topeMensual} onChange={set('topeMensual')} /></label>
      {msg && <p role="status" style={{ margin: 0, color: msg.ok ? '#166534' : '#b91c1c' }}>{msg.t}</p>}
      <div style={{ display: 'flex', gap: 10 }}>
        <button type="submit" disabled={guardando} style={{ flex: 1, background: '#0f766e', color: '#fff', border: 'none', borderRadius: 12, padding: 14, fontSize: 17, fontWeight: 700 }}>{guardando ? 'Guardando…' : 'Guardar'}</button>
        <button type="button" onClick={() => setAbierto(false)} style={{ background: '#fff', color: '#334155', border: '1px solid #cbd5d1', borderRadius: 12, padding: '14px 18px', fontSize: 16 }}>Cerrar</button>
      </div>
      <p style={{ margin: 0, fontSize: 13, color: '#4b5b57' }}>Los cambios rigen para los códigos nuevos. Los que ya generó un vecino se respetan.</p>
    </form>
  );
}

// Comercio que aporta cartón: avisa con un toque que tiene cartón para el próximo retiro.
function CajaCarton({ token, info, alCambiar, estilo }) {
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState(null);
  const listo = Boolean(info.cartonListo);
  async function avisar(v) {
    setEnviando(true); setError(null);
    try { await llamar(`/api/public/caja/${token}/carton-listo`, { listo: v }); alCambiar(); } catch (e) { setError(e.message); } finally { setEnviando(false); }
  }
  const kg = (n) => Number(n).toLocaleString('es-AR', { maximumFractionDigits: 1 });
  return (
    <main style={estilo}>
      <p style={{ margin: '0 0 4px', color: '#0f766e', fontWeight: 600 }}>Gestión RSU · Retiro de cartón</p>
      <h1 style={{ margin: '0 0 16px', fontSize: 26 }}>{info.nombre}</h1>
      {listo ? (
        <div style={{ background: '#dcfce7', border: '2px solid #16a34a', borderRadius: 16, padding: 22, textAlign: 'center' }}>
          <div aria-hidden="true" style={{ fontSize: 40, color: '#166534', lineHeight: 1 }}>✓</div>
          <p style={{ margin: '8px 0 4px', fontSize: 20, fontWeight: 700, color: '#14532d' }}>Avisado: pasamos en el próximo retiro</p>
          <p style={{ margin: '0 0 14px', color: '#166534' }}>Desde el {fecha(info.cartonListo)}</p>
          <button type="button" disabled={enviando} onClick={() => avisar(false)} style={{ background: '#fff', color: '#334155', border: '1px solid #cbd5d1', borderRadius: 12, padding: '12px 18px', fontSize: 16 }}>Cancelar aviso</button>
        </div>
      ) : (
        <button type="button" disabled={enviando} onClick={() => avisar(true)} style={{ width: '100%', background: '#0f766e', color: '#fff', border: 'none', borderRadius: 16, padding: 22, fontSize: 21, fontWeight: 700 }}>
          {enviando ? 'Avisando…' : 'Tengo cartón listo para retirar'}
        </button>
      )}
      {error && <p role="alert" style={{ color: '#b91c1c' }}>{error}</p>}
      <p style={{ margin: '16px 0 0', fontSize: 15, color: '#334155', lineHeight: 1.5 }}>Dejalo plegado, seco y atado. Pasamos una vez por semana por los comercios que avisaron.</p>
      {info.retiros?.length > 0 && (
        <>
          <h2 style={{ fontSize: 17, margin: '22px 0 6px' }}>Últimos retiros</h2>
          <ul style={{ listStyle: 'none', padding: 0, margin: 0, fontSize: 15, color: '#4b5b57' }}>
            {info.retiros.map((r, i) => <li key={i} style={{ padding: '6px 0', borderTop: '1px solid #e5efec' }}>{fecha(r.fecha)} · {kg(r.kg)} kg</li>)}
          </ul>
        </>
      )}
      <a href={`/reporte/${token}`} style={{ display: 'block', marginTop: 20, textAlign: 'center', border: '2px solid #0f766e', color: '#0f766e', borderRadius: 12, padding: 14, fontSize: 16, fontWeight: 700, textDecoration: 'none' }}>Ver mi reporte mensual</a>
      <p style={{ marginTop: 24, fontSize: 13, color: '#4b5b57' }}>Guardá este link en el celular del comercio. No lo compartas.</p>
    </main>
  );
}
