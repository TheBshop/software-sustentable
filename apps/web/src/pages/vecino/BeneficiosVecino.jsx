// Beneficios: comercios adheridos con lo que cuesta cada beneficio, y el código para mostrar en caja.
import { useEffect, useState } from 'react';
import { enlacesComercio } from '../../components/enlacesComercio.js';
import { api } from '../../api.js';

const card = { background: '#fff', borderRadius: 16, border: '1px solid var(--borde, #e2e8ea)', padding: 16 };

function CodigoEnCaja({ canje, onTerminar }) {
  const [qr, setQr] = useState(null);
  const [resta, setResta] = useState(() => new Date(canje.expiraEn) - Date.now());
  useEffect(() => {
    import('qrcode').then((m) => m.default.toDataURL(`GESTIONRSU:${canje.codigo}`, { width: 220, margin: 1 })).then(setQr).catch(() => {});
    const t = setInterval(() => setResta(new Date(canje.expiraEn) - Date.now()), 1000);
    return () => clearInterval(t);
  }, [canje]);
  const vencido = resta <= 0;
  const mm = Math.max(0, Math.floor(resta / 60000));
  const ss = String(Math.max(0, Math.floor((resta % 60000) / 1000))).padStart(2, '0');

  return (
    <section style={{ ...card, border: '2px solid var(--verde, #0f766e)', textAlign: 'center' }}>
      <div style={{ fontSize: 15 }}>Mostrá este código en <strong>{canje.comercio?.nombre}</strong></div>
      <div style={{ fontSize: 15, color: 'var(--gris, #5f7177)', marginBottom: 8 }}>{canje.beneficio}</div>
      {vencido ? (
        <p style={{ fontSize: 16 }}>El código venció. Tus puntos siguen disponibles: generá uno nuevo cuando estés en el comercio.</p>
      ) : (
        <>
          <div aria-label={`Código ${canje.codigo.split('').join(' ')}`} style={{ fontSize: 56, fontWeight: 800, letterSpacing: 14, fontVariantNumeric: 'tabular-nums', color: '#13221f' }}>{canje.codigo}</div>
          {qr && <img src={qr} alt="" width="180" height="180" style={{ display: 'block', margin: '4px auto' }} />}
          <div style={{ fontSize: 14, color: 'var(--gris, #5f7177)' }}>Vence en {mm}:{ss}</div>
        </>
      )}
      <button type="button" onClick={onTerminar} style={{ marginTop: 12, background: '#fff', color: '#13221f', border: '1px solid #cbd5d1', borderRadius: 10, padding: '10px 16px', fontSize: 14 }}>{vencido ? 'Cerrar' : 'Cancelar el canje'}</button>
    </section>
  );
}

export default function BeneficiosVecino({ beneficios, recargar, onAbrirComercio }) {
  const [error, setError] = useState(null);
  const [generando, setGenerando] = useState(null);
  const activo = beneficios?.activo;

  async function canjear(c) {
    setError(null); setGenerando(c.id);
    try { await api('/vecino/canjes', { method: 'POST', body: { comercio: c.id } }); await recargar(); } catch (e) { setError(e.message); } finally { setGenerando(null); }
  }
  async function terminar() {
    if (activo && new Date(activo.expiraEn) > Date.now()) await api(`/vecino/canjes/${activo._id}/anular`, { method: 'POST' }).catch(() => {});
    await recargar();
  }

  if (!beneficios) return <p style={{ color: 'var(--gris)' }}>Cargando…</p>;
  return (
    <>
      <p style={{ margin: 0, fontSize: 16 }}>Tenés <strong>{beneficios.saldo.toLocaleString('es-AR')} puntos</strong>. Generá el código cuando estés en el comercio: vence a los 10 minutos.</p>
      {activo && <CodigoEnCaja canje={activo} onTerminar={terminar} />}
      {error && <p role="alert" style={{ margin: 0, background: '#fef2f2', color: '#b91c1c', padding: 12, borderRadius: 10 }}>{error}</p>}
      {beneficios.comercios.length === 0 && <div style={card}>Estamos sumando los primeros comercios del barrio. ¡Mientras tanto, seguí sumando puntos!</div>}
      {beneficios.comercios.map((c) => (
        <article key={c.id} style={{ ...card, display: 'flex', flexDirection: 'column', gap: 6 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, alignItems: 'flex-start' }}>
            <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
              {c.logo && <img src={c.logo} alt="" style={{ width: 48, height: 48, borderRadius: 10, objectFit: 'cover', border: '1px solid var(--borde, #e2e8ea)', flexShrink: 0 }} />}
              <div>
              <strong style={{ fontSize: 17 }}>{c.nombre}</strong>
              {c.direccion && <div style={{ fontSize: 13, color: 'var(--gris, #5f7177)' }}>{c.direccion}</div>}
              </div>
            </div>
            <span style={{ background: '#e6f4f1', color: '#0b5a54', borderRadius: 99, padding: '4px 10px', fontWeight: 700, fontSize: 14, whiteSpace: 'nowrap' }}>{c.puntos} pts</span>
          </div>
          <div style={{ fontSize: 16, fontWeight: 600 }}>{c.beneficio}</div>
          {c.condiciones && <div style={{ fontSize: 13, color: 'var(--gris, #5f7177)' }}>{c.condiciones}</div>}
          {c.canjearon > 0 && <div style={{ fontSize: 13, color: 'var(--gris, #5f7177)' }}>♻️ {c.canjearon} {c.canjearon === 1 ? 'vecino ya canjeó' : 'vecinos ya canjearon'} acá</div>}
          {onAbrirComercio && <button type="button" onClick={() => onAbrirComercio(c)} style={{ alignSelf: 'flex-start', background: 'none', border: 0, padding: 0, color: 'var(--verde, #0f766e)', fontWeight: 700, fontSize: 14, cursor: 'pointer', minHeight: 0 }}>Ver local y cómo canjear →</button>}
          {enlacesComercio(c).length > 0 && (
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <span style={{ fontSize: 13, color: 'var(--gris, #5f7177)', alignSelf: 'center' }}>Ver productos:</span>
              {enlacesComercio(c).map((e) => (
                <a key={e.id} href={e.href} target="_blank" rel="noopener noreferrer" style={{ border: '1px solid var(--borde, #cbd5d1)', borderRadius: 99, padding: '6px 12px', fontSize: 14, fontWeight: 600, color: 'var(--verde, #0f766e)', textDecoration: 'none' }}>{e.label}</a>
              ))}
            </div>
          )}
          {c.alcanza ? (
            <button type="button" disabled={generando === c.id} onClick={() => canjear(c)} style={{ background: 'var(--verde, #0f766e)', color: '#fff', border: 'none', borderRadius: 10, padding: 12, fontSize: 16, fontWeight: 700 }}>{generando === c.id ? 'Generando…' : 'Canjear ahora'}</button>
          ) : (
            <div style={{ fontSize: 14, color: 'var(--gris, #5f7177)' }}>Te faltan {c.faltan} puntos</div>
          )}
        </article>
      ))}
      {beneficios.usados?.length > 0 && (
        <section>
          <h2 style={{ fontSize: 16, margin: '8px 0' }}>Canjes que usaste</h2>
          {beneficios.usados.map((u) => (
            <div key={u._id} style={{ fontSize: 14, padding: '8px 0', borderTop: '1px solid var(--borde, #e2e8ea)' }}>{new Date(u.usadoEn).toLocaleDateString('es-AR')} · {u.comercio?.nombre} · {u.beneficio} (−{u.puntos})</div>
          ))}
        </section>
      )}
    </>
  );
}
