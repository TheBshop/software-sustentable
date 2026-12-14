// Inicio del vecino: saldo y próximo beneficio, botón grande para entregar (escanea el QR) y a dónde fue cada entrega.
import { lazy, Suspense, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Logo } from './FichaComercio.jsx';
import { distanciaKm, fmtDistancia } from './cercania.js';

const EscanerQR = lazy(() => import('../../components/EscanerQR.jsx'));
const fmtKg = (n) => Number(n || 0).toLocaleString('es-AR', { maximumFractionDigits: 1 });
const fmtFecha = (d) => new Date(d).toLocaleDateString('es-AR', { day: 'numeric', month: 'short' });
const card = { background: '#fff', borderRadius: 16, border: '1px solid var(--borde, #e2e8ea)', padding: 18 };

/** Extrae el código del lugar de entrega de un QR (link .../entregar/<código>) o de lo que escriba el vecino. */
export const codigoDeLugar = (texto) => String(texto).trim().toLowerCase().split('?')[0].split('#')[0].replace(/\/+$/, '').split('/').pop();

// Semana que empieza el lunes, en hora local.
function lunes(d) { const x = new Date(d); x.setHours(0, 0, 0, 0); x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); return x.getTime(); }

/** Racha: semanas seguidas con al menos una entrega aceptada. Si esta semana todavía no entregó, cuenta desde la anterior. */
function racha(items) {
  const semanas = new Set(items.filter((e) => e.estado !== 'rechazada').map((e) => lunes(e.fecha)));
  const SEM = 7 * 864e5;
  let s = lunes(Date.now());
  if (!semanas.has(s)) s -= SEM;
  let n = 0;
  while (semanas.has(s)) { n += 1; s -= SEM; }
  return n;
}

function Carrusel({ titulo, items, onAbrir, pos, accion }) {
  if (!items.length) return null;
  return (
    <section style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
        <h2 style={{ margin: 0, fontSize: 18 }}>{titulo}</h2>
        {accion}
      </div>
      <div style={{ display: 'flex', gap: 12, overflowX: 'auto', scrollSnapType: 'x mandatory', padding: '2px 2px 8px', WebkitOverflowScrolling: 'touch' }}>
        {items.map((c) => {
          const d = fmtDistancia(distanciaKm(pos, c));
          return (
            <button key={c.id} type="button" onClick={() => onAbrir(c)} style={{ ...card, padding: 14, minWidth: 220, maxWidth: 240, flex: '0 0 auto', scrollSnapAlign: 'start', textAlign: 'left', display: 'flex', flexDirection: 'column', gap: 8, cursor: 'pointer', font: 'inherit', color: 'inherit' }}>
              <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                <Logo c={c} tam={44} />
                <div style={{ minWidth: 0 }}>
                  <strong style={{ display: 'block', fontSize: 15, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{c.nombre}</strong>
                  <span style={{ fontSize: 12, color: 'var(--gris, #5f7177)' }}>{d ? `a ${d}` : c.direccion}</span>
                </div>
              </div>
              <span style={{ fontSize: 14, fontWeight: 600, lineHeight: 1.3 }}>{c.beneficio}</span>
              <span style={{ alignSelf: 'flex-start', background: '#e6f4f1', color: '#0b5a54', borderRadius: 99, padding: '3px 9px', fontWeight: 800, fontSize: 13 }}>{c.puntos} pts</span>
            </button>
          );
        })}
      </div>
    </section>
  );
}

export default function InicioVecino({ entregas, beneficios, irABeneficios, irADondeVa, irAMapa, onAbrirComercio, ubicacion }) {
  const navigate = useNavigate();
  const [escaneando, setEscaneando] = useState(false);
  const [aMano, setAMano] = useState(false);
  const [codigo, setCodigo] = useState('');

  const saldo = beneficios?.saldo ?? 0;
  const proximo = (beneficios?.comercios ?? []).filter((c) => c.puntos > saldo).sort((a, b) => a.puntos - b.puntos)[0];
  const alcanzables = (beneficios?.comercios ?? []).filter((c) => c.alcanza).length;
  const pendientes = entregas.resumen?.pendientes ?? 0;
  const semanas = racha(entregas.items);
  const estaSemana = entregas.items.filter((e) => e.estado !== 'rechazada' && lunes(e.fecha) === lunes(Date.now())).length;
  const mes = new Date(); mes.setDate(1); mes.setHours(0, 0, 0, 0);
  const kgMes = entregas.items.filter((e) => e.estado === 'validada' && new Date(e.pesadoEn ?? e.fecha) >= mes).reduce((a, e) => a + (e.kg ?? 0), 0);
  const comercios = beneficios?.comercios ?? [];
  const teAlcanza = comercios.filter((c) => c.alcanza);
  const { pos, pedir } = ubicacion ?? {};
  const cerca = [...comercios].sort((a, b) => (distanciaKm(pos, a) ?? 1e9) - (distanciaKm(pos, b) ?? 1e9));
  const ir = (texto) => { const c = codigoDeLugar(texto); if (c) navigate(`/entregar/${c}`); };

  return (
    <>
      <section style={{ ...card, background: 'var(--verde, #0f766e)', color: '#fff', border: 'none' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ fontSize: 14, opacity: 0.85 }}>Tus puntos</div>
          {semanas > 0 && <span style={{ background: '#fde68a', color: '#713f12', borderRadius: 99, padding: '4px 10px', fontWeight: 800, fontSize: 13 }}>{semanas} {semanas === 1 ? 'semana' : 'semanas'} 🔥</span>}
        </div>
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

      <section style={{ ...card, display: 'flex', gap: 14, alignItems: 'center' }}>
        <div aria-hidden="true" style={{ fontSize: 30 }}>{estaSemana ? '✅' : '🎯'}</div>
        <div style={{ flex: 1 }}>
          <b style={{ fontSize: 16 }}>{estaSemana ? '¡Meta de la semana cumplida!' : 'Meta de la semana: 1 entrega'}</b>
          <div style={{ background: '#e2e8ea', borderRadius: 99, height: 8, margin: '8px 0 6px', overflow: 'hidden' }}>
            <div style={{ background: estaSemana ? '#16a34a' : '#f59e0b', height: 8, width: estaSemana ? '100%' : '6%' }} />
          </div>
          <div style={{ fontSize: 13, color: 'var(--gris, #5f7177)' }}>
            {estaSemana ? 'Seguí así: entregá todas las semanas y sumá a tu racha.' : semanas ? `Entregá esta semana para no cortar tu racha de ${semanas}.` : 'Entregá esta semana y empezá tu racha.'}
            {kgMes > 0 ? ` Este mes: ${fmtKg(kgMes)} kg recuperados.` : ''}
          </div>
        </div>
      </section>

      <Carrusel titulo="Te alcanza para" items={teAlcanza} onAbrir={onAbrirComercio} pos={pos} accion={<button type="button" onClick={irABeneficios} style={{ background: 'none', border: 0, color: 'var(--verde, #0f766e)', fontWeight: 700, fontSize: 14, cursor: 'pointer', minHeight: 0 }}>Ver más</button>} />
      <Carrusel titulo={pos ? 'Comercios cerca tuyo' : 'Comercios adheridos'} items={cerca} onAbrir={onAbrirComercio} pos={pos}
        accion={pos ? <button type="button" onClick={irAMapa} style={{ background: 'none', border: 0, color: 'var(--verde, #0f766e)', fontWeight: 700, fontSize: 14, cursor: 'pointer', minHeight: 0 }}>Ver mapa</button>
          : <button type="button" onClick={pedir} style={{ background: 'none', border: 0, color: 'var(--verde, #0f766e)', fontWeight: 700, fontSize: 14, cursor: 'pointer', minHeight: 0 }}>📍 Ver cerca mío</button>} />

      <section style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <h2 style={{ margin: '8px 0 0', fontSize: 18 }}>Tus entregas</h2>
        {entregas.items.length === 0 && (
          <div style={card}>
            <p style={{ margin: '0 0 8px' }}>Todavía no entregaste. Separá cartón, plástico, vidrio y latas, limpios y secos, y llevalos a un lugar de entrega.</p>
            <button type="button" onClick={irAMapa} style={{ background: 'none', border: 0, padding: 0, color: 'var(--verde, #0f766e)', textDecoration: 'underline', cursor: 'pointer', font: 'inherit', minHeight: 0 }}>Ver lugares de entrega en el mapa →</button> · <button type="button" onClick={irADondeVa} style={{ background: 'none', border: 0, padding: 0, color: 'inherit', textDecoration: 'underline', cursor: 'pointer', font: 'inherit' }}>¿Dónde va esto?</button>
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
