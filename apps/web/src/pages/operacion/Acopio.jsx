// Puntos de acopio (clubes, escuelas, comercios) con QR y pesaje de lotes que valida los puntos de los vecinos.
import { lazy, Suspense, useState, useEffect } from 'react';
import { api } from '../../api.js';

// De menor a mayor puntos por kg (mismo orden que la API)
const SelectorUbicacion = lazy(() => import('../../components/SelectorUbicacion.jsx'));
const RECIBE = { secos: 'Reciclables secos', vidrio: 'Vidrio', tapitas: 'Tapitas', pilas: 'Pilas y baterías', aceite: 'Aceite de cocina usado', electronicos: 'Electrónicos chicos', textil: 'Ropa y textiles' };
const ESPECIALES = ['pilas', 'aceite', 'electronicos', 'textil'];
const MATERIAL = { vidrio: 'Vidrio', mezcla: 'Mezcla', carton_papel: 'Cartón y papel', metal: 'Hojalata y metal', plastico: 'Plástico', aluminio: 'Aluminio' };
const TAMANO = { bolsa_chica: 'Bolsa chica', caja: 'Caja', bolsa_consorcio: 'Bolsa de consorcio' };
const TIPO = { club: 'Club', escuela: 'Escuela', comercio: 'Comercio', vecinal: 'Vecinal', otro: 'Otro' };
const fmt = (n) => Number(n || 0).toLocaleString('es-AR', { maximumFractionDigits: 2 });
const fecha = (d) => (d ? new Date(d).toLocaleString('es-AR', { dateStyle: 'short', timeStyle: 'short' }) : '-');

export default function Acopio() {
  const [vista, setVista] = useState('lotes');
  const [puntos, setPuntos] = useState([]);
  const [lotes, setLotes] = useState([]);
  const [error, setError] = useState(null);
  const [nuevo, setNuevo] = useState(null);
  const [cartel, setCartel] = useState(null);
  const [pesando, setPesando] = useState(null);

  async function cargar() {
    try {
      const [p, l] = await Promise.all([api('/acopio/puntos'), api('/acopio/lotes')]);
      setPuntos(p.items);
      setLotes(l.items);
    } catch (e) { setError(e.message); }
  }
  useEffect(() => { cargar(); }, []);

  async function crearPunto(e) {
    e.preventDefault();
    setError(null);
    try {
      const { _id, nombre, tipo, direccion, horario, lat, lng, recibe } = nuevo;
      const body = { nombre, tipo, direccion, horario, lat: lat ?? null, lng: lng ?? null, recibe };
      if (_id) await api(`/acopio/puntos/${_id}`, { method: 'PATCH', body });
      else await api('/acopio/puntos', { method: 'POST', body });
      setNuevo(null);
      cargar();
    } catch (err) { setError(err.message); }
  }

  async function verCartel(p) {
    try { setCartel(await api(`/acopio/puntos/${p._id}/qr`)); } catch (err) { setError(err.message); }
  }

  async function abrirPesaje(lote) {
    try {
      const d = await api(`/acopio/lotes/${lote._id}`);
      const materiales = [...new Set(d.entregasDetalle.flatMap((e) => e.materiales))];
      setPesando({ lote: d, pesos: Object.fromEntries((materiales.length ? materiales : ['mezcla']).map((m) => [m, ''])), rechazoKg: '', rechazadas: [], resultado: null });
    } catch (err) { setError(err.message); }
  }

  const abiertos = lotes.filter((l) => l.estado === 'abierto');
  const pesados = lotes.filter((l) => l.estado === 'pesado');

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap', marginBottom: 12 }}>
        <h2 style={{ margin: 0 }}>Puntos de acopio</h2>
        <nav className="tb-tabs" role="tablist">
          <button role="tab" aria-selected={vista === 'lotes'} type="button" className={vista === 'lotes' ? 'active' : ''} onClick={() => setVista('lotes')}>Lotes y pesaje</button>
          <button role="tab" aria-selected={vista === 'puntos'} type="button" className={vista === 'puntos' ? 'active' : ''} onClick={() => setVista('puntos')}>Lugares y QR</button>
        </nav>
      </div>
      <p className="muted" style={{ marginTop: 0 }}>Los vecinos escanean el QR del punto y declaran qué dejan. Cuando retirás y pesás el lote, los kilos netos se reparten entre sus entregas según el tamaño declarado y se les acreditan los puntos.</p>
      {error && <p className="error">{error}</p>}

      {vista === 'puntos' && (
        <>
          {!nuevo && <button onClick={() => setNuevo({ nombre: '', tipo: 'club', direccion: '', horario: '', lat: null, lng: null, recibe: ['secos'] })}>Nuevo lugar de entrega</button>}
          {nuevo && (
            <form key={nuevo._id ?? "nuevo"} className="card" onSubmit={crearPunto} style={{ display: 'grid', gap: 10, maxWidth: 640 }}>
              <label>Nombre<input value={nuevo.nombre} onChange={(e) => setNuevo({ ...nuevo, nombre: e.target.value })} required placeholder="Club Echagüe" /></label>
              <label>Tipo
                <select value={nuevo.tipo} onChange={(e) => setNuevo({ ...nuevo, tipo: e.target.value })}>
                  {Object.entries(TIPO).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                </select>
              </label>
              <label>Dirección<input value={nuevo.direccion} onChange={(e) => setNuevo({ ...nuevo, direccion: e.target.value })} /></label>
              <label>Días y horario de entrega<input value={nuevo.horario} onChange={(e) => setNuevo({ ...nuevo, horario: e.target.value })} placeholder="Sábados de 9 a 12" /></label>
              <fieldset style={{ border: 'none', padding: 0, margin: 0 }}>
                <legend style={{ fontWeight: 600, marginBottom: 6 }}>Qué recibe</legend>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px 16px' }}>
                  {Object.entries(RECIBE).map(([k, l]) => (
                    <label key={k} style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 400 }}>
                      <input type="checkbox" checked={nuevo.recibe?.includes(k) ?? false} onChange={() => setNuevo((x) => ({ ...x, recibe: x.recibe?.includes(k) ? x.recibe.filter((r) => r !== k) : [...(x.recibe ?? []), k] }))} />
                      {l}{ESPECIALES.includes(k) ? ' (contenedor especial)' : ''}
                    </label>
                  ))}
                </div>
              </fieldset>
              <Suspense fallback={<p className="muted">Cargando mapa…</p>}>
                <SelectorUbicacion lat={nuevo.lat} lng={nuevo.lng} direccion={nuevo.direccion} ciudad="Paraná" onCambio={(u) => setNuevo((x) => ({ ...x, ...u }))} />
              </Suspense>
              <div style={{ display: 'flex', gap: 8 }}>
                <button type="submit">{nuevo._id ? 'Guardar' : 'Crear'}</button>
                <button type="button" className="secondary" onClick={() => setNuevo(null)}>Cancelar</button>
              </div>
            </form>
          )}
          <div style={{ display: 'grid', gap: 10, marginTop: 12 }}>
            {puntos.length === 0 && <p className="muted">Todavía no hay puntos. Creá uno por cada club, escuela o comercio que reciba material.</p>}
            {puntos.map((p) => (
              <div key={p._id} className="card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
                <div>
                  <strong>{p.nombre}</strong> <span className="muted">· {TIPO[p.tipo]}</span>
                  <div className="muted" style={{ fontSize: 13 }}>{[p.direccion, p.horario].filter(Boolean).join(' · ') || 'Sin dirección ni horario'}</div>
                  <div className="muted" style={{ fontSize: 13 }}>{p.loteAbierto ? `Lote abierto ${p.loteAbierto.codigo ?? ''}: ${p.loteAbierto.entregas} entregas` : 'Sin entregas pendientes'}</div>
                  <div style={{ fontSize: 13 }}>{(p.recibe?.length ? p.recibe : ['secos']).map((r) => RECIBE[r]).join(' · ')}{p.lat == null ? <strong style={{ color: '#b45309' }}> · Sin ubicar en el mapa</strong> : ''}</div>
                </div>
                <div style={{ display: 'flex', gap: 6 }}>
                  <button className="secondary sm" onClick={() => setNuevo({ ...p, recibe: p.recibe?.length ? p.recibe : ['secos'] })}>Editar y ubicar</button>
                  <button className="secondary sm" onClick={() => verCartel(p)}>Cartel con QR</button>
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      {vista === 'lotes' && (
        <>
          <h3>Para retirar y pesar</h3>
          {abiertos.length === 0 && <p className="muted">No hay lotes con entregas pendientes.</p>}
          <div style={{ display: 'grid', gap: 10 }}>
            {abiertos.map((l) => (
              <div key={l._id} className="card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
                <div><strong>{l.punto?.nombre}</strong> <span className="muted">· {l.codigo}</span><div className="muted" style={{ fontSize: 13 }}>{l.entregas} entregas desde {fecha(l.createdAt)}</div></div>
                <button disabled={!l.entregas} onClick={() => abrirPesaje(l)}>Pesar lote</button>
              </div>
            ))}
          </div>
          <h3>Pesados</h3>
          {pesados.length === 0 && <p className="muted">Todavía no se pesó ningún lote.</p>}
          <div style={{ display: 'grid', gap: 8 }}>
            {pesados.map((l) => (
              <div key={l._id} className="card" style={{ fontSize: 14 }}>
                <strong>{l.codigo}</strong> · {l.punto?.nombre} · {fecha(l.pesadoEn)}
                <div className="muted">Neto {fmt(l.netoKg)} kg (rechazo {fmt(l.rechazoKg)} kg) · {l.entregasAceptadas}/{l.entregas} entregas aceptadas · {l.puntosRepartidos} puntos{l.puntosPorKg ? ` (${fmt(l.puntosPorKg)} pts/kg)` : ''}</div>
                <a href={`/constancia/${l.codigo}`} target="_blank" rel="noreferrer" style={{ fontSize: 13, fontWeight: 600 }}>Constancia para el generador →</a>
              </div>
            ))}
          </div>
        </>
      )}

      {cartel && (
        <div className="modal-fondo" style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,.45)', display: 'grid', placeItems: 'center', zIndex: 50 }} onClick={() => setCartel(null)}>
          <div className="card" style={{ maxWidth: 380, textAlign: 'center' }} onClick={(e) => e.stopPropagation()}>
            <h3 style={{ marginTop: 0 }}>{cartel.nombre}</h3>
            <p style={{ margin: '0 0 8px' }}>Escaneá y registrá tu entrega de reciclables</p>
            <img src={cartel.qr} alt="QR del punto de acopio" style={{ width: 260, height: 260 }} />
            {cartel.horario && <p className="muted">{cartel.horario}</p>}
            <p className="muted" style={{ fontSize: 12, wordBreak: 'break-all' }}>{cartel.url}</p>
            <div style={{ display: 'flex', gap: 8, justifyContent: 'center' }}>
              <button onClick={() => imprimirCartel(cartel)}>Imprimir</button>
              <button className="secondary" onClick={() => setCartel(null)}>Cerrar</button>
            </div>
          </div>
        </div>
      )}

      {pesando && <Pesaje estado={pesando} setEstado={setPesando} alTerminar={() => { setPesando(null); cargar(); }} />}
    </div>
  );
}

function Pesaje({ estado, setEstado, alTerminar }) {
  const { lote, pesos, rechazoKg, rechazadas, resultado } = estado;
  const [error, setError] = useState(null);
  const [enviando, setEnviando] = useState(false);
  const bruto = Object.values(pesos).reduce((s, v) => s + (Number(v) || 0), 0);
  const neto = Math.max(0, bruto - (Number(rechazoKg) || 0));
  const set = (k, v) => setEstado((s) => ({ ...s, [k]: v }));
  const toggle = (id) => set('rechazadas', rechazadas.includes(id) ? rechazadas.filter((x) => x !== id) : [...rechazadas, id]);

  async function confirmar() {
    setError(null);
    setEnviando(true);
    try {
      const body = {
        pesos: Object.entries(pesos).filter(([, v]) => Number(v) > 0).map(([material, v]) => ({ material, kg: Number(v) })),
        rechazoKg: Number(rechazoKg) || 0,
        entregasRechazadas: rechazadas,
      };
      const r = await api(`/acopio/lotes/${lote._id}/pesar`, { method: 'POST', body });
      set('resultado', r);
    } catch (err) { setError(err.message); } finally { setEnviando(false); }
  }

  const porId = new Map((resultado?.reparto ?? []).map((r) => [r.id, r]));

  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,.45)', display: 'grid', placeItems: 'center', zIndex: 50, padding: 12 }}>
      <div className="card" style={{ width: 'min(560px, 100%)', maxHeight: '90vh', overflow: 'auto' }}>
        <h3 style={{ marginTop: 0 }}>Pesar {lote.codigo} · {lote.punto?.nombre}</h3>
        {!resultado && (
          <>
            <p className="muted" style={{ marginTop: 0 }}>Kilos por material, como salen de la balanza.</p>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))', gap: 8 }}>
              {Object.keys(MATERIAL).map((m) => (
                <label key={m}>{MATERIAL[m]} (kg)
                  <input type="number" min="0" step="0.1" inputMode="decimal" value={pesos[m] ?? ''} onChange={(e) => set('pesos', { ...pesos, [m]: e.target.value })} />
                </label>
              ))}
              <label>Rechazo (kg)<input type="number" min="0" step="0.1" inputMode="decimal" value={rechazoKg} onChange={(e) => set('rechazoKg', e.target.value)} /></label>
            </div>
            <p><strong>Neto a repartir: {fmt(neto)} kg</strong> <span className="muted">(bruto {fmt(bruto)} kg)</span></p>
          </>
        )}
        <h4 style={{ marginBottom: 6 }}>Entregas ({lote.entregasDetalle.length})</h4>
        {!resultado && <p className="muted" style={{ marginTop: 0, fontSize: 13 }}>Marcá las que vinieron con basura o material no reciclable: no reciben kilos ni puntos.</p>}
        <div style={{ display: 'grid', gap: 6 }}>
          {lote.entregasDetalle.map((e) => {
            const r = porId.get(String(e._id));
            return (
              <div key={e._id} style={{ display: 'flex', justifyContent: 'space-between', gap: 8, fontSize: 14, padding: '6px 0', borderBottom: '1px solid var(--borde, #e2e8ea)' }}>
                <span>{e.vecino} · {e.cantidad > 1 ? `${e.cantidad} × ` : ''}{TAMANO[e.tamano]} · {e.materiales.map((m) => MATERIAL[m]).join(', ')}</span>
                {r ? <span>{r.rechazada ? 'Rechazada' : `${fmt(r.kg)} kg · ${r.puntos} pts`}</span>
                  : <label style={{ display: 'flex', alignItems: 'center', gap: 4, whiteSpace: 'nowrap' }}><input type="checkbox" checked={rechazadas.includes(String(e._id))} onChange={() => toggle(String(e._id))} /> Rechazar</label>}
              </div>
            );
          })}
        </div>
        {error && <p className="error">{error}</p>}
        <div style={{ display: 'flex', gap: 8, marginTop: 12 }}>
          {!resultado && <button disabled={enviando || bruto <= 0} onClick={confirmar}>{enviando ? 'Guardando…' : 'Confirmar pesaje'}</button>}
          {resultado
            ? <button onClick={alTerminar}>Listo</button>
            : <button className="secondary" onClick={() => setEstado(null)}>Cancelar</button>}
        </div>
        {resultado && <p className="muted">Se repartieron {resultado.lote.puntosRepartidos} puntos entre {resultado.lote.entregasAceptadas} entregas.</p>}
      </div>
    </div>
  );
}

function imprimirCartel(c) {
  const w = window.open('', '_blank');
  if (!w) return;
  const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[ch]);
  w.document.write(`<!doctype html><html><head><title>${esc(c.nombre)}</title><style>body{font-family:system-ui,sans-serif;text-align:center;padding:32px}h1{margin:0 0 8px}img{width:340px;height:340px}p{font-size:20px}</style></head><body>
<h1>${esc(c.nombre)}</h1><p>Escaneá con la cámara y registrá lo que dejás.<br>Sumás puntos cuando la cooperativa lo pesa.</p>
<img src="${c.qr}" alt="QR">${c.horario ? `<p>${esc(c.horario)}</p>` : ''}<p style="font-size:13px;color:#555">${esc(c.url)}</p>
<script>window.onload=()=>window.print()<\/script></body></html>`);
  w.document.close();
}
