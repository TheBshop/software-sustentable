// Inicio del vecino: saldo y próximo beneficio, botón grande para entregar (escanea el QR) y a dónde fue cada entrega.
import { lazy, Suspense, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';

const EscanerQR = lazy(() => import('../../components/EscanerQR.jsx'));
const fmtKg = (n) => Number(n || 0).toLocaleString('es-AR', { maximumFractionDigits: 1 });
const fmtFecha = (d) => new Date(d).toLocaleDateString('es-AR', { day: 'numeric', month: 'short' });
const card = { background: '#fff', borderRadius: 16, border: '1px solid var(--borde, #e2e8ea)', padding: 18 };

/** Extrae el código del lugar de entrega de un QR (link .../entregar/<código>) o de lo que escriba el vecino. */
export const codigoDeLugar = (texto) => String(texto).trim().toLowerCase().split('?')[0].split('#')[0].replace(/\/+$/, '').split('/').pop();

export default function InicioVecino({ entregas, beneficios, irABeneficios, irADondeVa }) {
  const navigate = useNavigate();
  const [escaneando, setEscaneando] = useState(false);
  const [aMano, setAMano] = useState(false);
  const [codigo, setCodigo] = useState('');

  const saldo = beneficios?.saldo ?? 0;
  const proximo = (beneficios?.comercios ?? []).filter((c) => c.puntos > saldo).sort((a, b) => a.puntos - b.puntos)[0];
  const alcanzables = (beneficios?.comercios ?? []).filter((c) => c.alcanza).length;
  const pendientes = entregas.resumen?.pendientes ?? 0;
  const ir = (texto) => { const c = codigoDeLugar(texto); if (c) navigate(`/entregar/${c}`); };

  return (
    <>
      <section style={{ ...card, background: 'var(--verde, #0f766e)', color: '#fff', border: 'none' }}>
        <div style={{ fontSize: 14, opacity: 0.85 }}>Tus puntos</div>
        <div style={{ fontSize: 44, fontWeight: 800, lineHeight: 1.1 }}>{saldo.toLocaleString('es-AR')}</div>
        {proximo ? (
          <>
            <div style={{ background: 'rgba(255,255,255,0.25)', borderRadius: 99, height: 10, margin: '12px 0 8px', overflow: 'hidden' }}>
              <div style={{ background: '#fff', height: 10, width: `${Math.min(100, (saldo / proximo.puntos) * 100)}%` }} />
            </div>
            <div style={{ fontSize: 15 }}>Te faltan <strong>{proximo.puntos - saldo}</strong> para {proximo.beneficio.toLowerCase()} en {proximo.nombre}</div>
          </>
        ) : null}
        {alcanzables > 0 && (
          <button type="button" onClick={irABeneficios} style={{ marginTop: 12, background: '#fff', color: 'var(--verde, #0f766e)', border: 'none', borderRadius: 10, padding: '10px 16px', fontWeight: 700, fontSize: 15 }}>
            Ya podés canjear en {alcanzables} {alcanzables === 1 ? 'comercio' : 'comercios'} →
          </button>
        )}
        {pendientes > 0 && <div style={{ fontSize: 13, opacity: 0.9, marginTop: 10 }}>+ unos {entregas.resumen.puntosEstimados} puntos en camino, cuando la cooperativa pese {pendientes === 1 ? 'tu entrega' : `tus ${pendientes} entregas`}.</div>}
      </section>

      <button type="button" onClick={() => setEscaneando(true)} style={{ background: '#d97706', color: '#fff', border: 'none', borderRadius: 16, padding: '22px 16px', fontSize: 22, fontWeight: 800, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4 }}>
        <span aria-hidden="true" style={{ fontSize: 30 }}>📷</span>
        Entregar reciclables
        <span style={{ fontSize: 14, fontWeight: 500, opacity: 0.95 }}>Tocá para abrir la cámara y escanear el QR</span>
      </button>
      {!aMano ? (
        <button type="button" onClick={() => setAMano(true)} style={{ background: 'none', border: 'none', color: 'var(--verde, #0f766e)', textDecoration: 'underline', fontSize: 14, alignSelf: 'center' }}>No puedo escanear: escribir el código</button>
      ) : (
        <form onSubmit={(e) => { e.preventDefault(); ir(codigo); }} style={{ display: 'flex', gap: 8 }}>
          <label htmlFor="codigo-lugar" style={{ position: 'absolute', left: -9999 }}>Código del lugar de entrega</label>
          <input id="codigo-lugar" value={codigo} onChange={(e) => setCodigo(e.target.value)} placeholder="Código debajo del QR" style={{ flex: 1, padding: '12px', borderRadius: 10, border: '1px solid var(--borde, #e2e8ea)', fontSize: 16 }} />
          <button type="submit" style={{ background: 'var(--verde, #0f766e)', color: '#fff', border: 'none', borderRadius: 10, padding: '0 18px', fontWeight: 700 }}>Ir</button>
        </form>
      )}

      <section style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <h2 style={{ margin: '8px 0 0', fontSize: 18 }}>Tus entregas</h2>
        {entregas.items.length === 0 && (
          <div style={card}>
            <p style={{ margin: '0 0 8px' }}>Todavía no entregaste. Separá cartón, plástico, vidrio y latas, limpios y secos, y llevalos a un lugar de entrega.</p>
            <Link to="/parana">Ver lugares de entrega →</Link> · <button type="button" onClick={irADondeVa} style={{ background: 'none', border: 0, padding: 0, color: 'inherit', textDecoration: 'underline', cursor: 'pointer', font: 'inherit' }}>¿Dónde va esto?</button>
          </div>
        )}
        {entregas.items.map((e) => (
          <article key={e._id} style={{ ...card, padding: 14, display: 'flex', flexDirection: 'column', gap: 4 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
              <strong>{e.punto}</strong>
              <span style={{ fontSize: 13, color: 'var(--gris, #5f7177)' }}>{fmtFecha(e.fecha)}</span>
            </div>
            {e.estado === 'pendiente' && <span style={{ fontSize: 14, color: '#92400e' }}>Esperando que la cooperativa pese el lote</span>}
            {e.estado === 'validada' && (
              <span style={{ fontSize: 14 }}>
                <span style={{ color: '#166534', fontWeight: 700 }}>+{e.puntos} puntos</span> · {fmtKg(e.kg)} kg
                <span style={{ display: 'block', color: 'var(--gris, #5f7177)', fontSize: 13 }}>Llegó a {e.cooperativa ?? 'la cooperativa'}{e.materialesLote?.length ? ` · ${e.materialesLote.join(', ')}` : ''}{e.lote ? ` · lote ${e.lote}` : ''}</span>
              </span>
            )}
            {e.estado === 'rechazada' && <span style={{ fontSize: 14, color: '#991b1b' }}>No se aceptó: llegó con basura o material que no se recicla. <button type="button" onClick={irADondeVa} style={{ background: 'none', border: 0, padding: 0, color: 'inherit', textDecoration: 'underline', cursor: 'pointer', font: 'inherit' }}>Ver qué va</button></span>}
          </article>
        ))}
      </section>

      {escaneando && (
        <Suspense fallback={null}>
          <EscanerQR titulo="Escaneá el QR del lugar" onCerrar={() => setEscaneando(false)} onLeido={(t) => { setEscaneando(false); ir(t); }} />
        </Suspense>
      )}
    </>
  );
}
