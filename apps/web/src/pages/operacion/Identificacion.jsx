import { lazy, Suspense, useCallback, useRef, useState } from 'react';
import { apiForm, api, fileUrl } from '../../api.js';
import { useLoad } from '../../ui.jsx';
import { gpsDeFoto, parsearCoordenadas, enMapa } from '../../lib/exif-gps.js';

const MapaIdentificaciones = lazy(() => import('./MapaIdentificaciones.jsx'));

const FUENTE = { gps: 'GPS del celular', foto: 'datos de la foto', manual: 'coordenadas cargadas', direccion: 'dirección' };

/** Pide la ubicación al navegador y no la espera más de `ms`. */
function pedirUbicacion(ms = 10000) {
  return new Promise((resolve) => {
    if (!('geolocation' in navigator)) return resolve(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => resolve({ lat: pos.coords.latitude, lng: pos.coords.longitude, precision: pos.coords.accuracy, fuente: 'gps' }),
      () => resolve(null),
      { enableHighAccuracy: true, timeout: ms, maximumAge: 60000 },
    );
  });
}
const conTope = (p, ms) => Promise.race([p, new Promise((r) => setTimeout(() => r(null), ms))]);

function TextoUbicacion({ u }) {
  if (!u?.lat && !u?.direccion) return <span className="muted">Sin ubicación</span>;
  return (
    <>
      {u.lat != null && (
        <a href={enMapa(u.lat, u.lng)} target="_blank" rel="noopener noreferrer">
          📍 {u.lat.toFixed(5)}, {u.lng.toFixed(5)}
        </a>
      )}
      {u.precision ? ` (±${Math.round(u.precision)} m)` : ''}
      {u.direccion ? `${u.lat != null ? ' · ' : ''}${u.direccion}` : ''}
      {u.fuente ? <span className="muted"> · {FUENTE[u.fuente]}</span> : null}
    </>
  );
}

function NuevoAnalisis({ onAnalizado }) {
  const [preview, setPreview] = useState(null);
  const [archivo, setArchivo] = useState(null);
  const [ubicacion, setUbicacion] = useState(null);
  const [buscando, setBuscando] = useState(false);
  const [direccion, setDireccion] = useState('');
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState(null);
  const gpsPendiente = useRef(null);

  async function onFoto(e) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setArchivo(file);
    setPreview(URL.createObjectURL(file));
    setError(null);
    setUbicacion(null);
    setBuscando(true);
    // El GPS se pide apenas se elige la foto; si no llega, se usan los datos guardados en la foto
    gpsPendiente.current = pedirUbicacion();
    const [gps, deFoto] = await Promise.all([gpsPendiente.current, gpsDeFoto(file)]);
    setUbicacion(gps ?? (deFoto && { ...deFoto, fuente: 'foto' }));
    setBuscando(false);
  }

  async function enviar() {
    if (!archivo) return;
    setCargando(true);
    setError(null);
    try {
      // Si el GPS todavía no respondió, se lo espera unos segundos más
      const u = ubicacion ?? (gpsPendiente.current && (await conTope(gpsPendiente.current, 5000)));
      const fd = new FormData();
      fd.append('foto', archivo);
      if (u) {
        fd.append('lat', u.lat);
        fd.append('lng', u.lng);
        if (u.precision) fd.append('precision', u.precision);
        fd.append('fuente', u.fuente);
      }
      if (direccion.trim()) fd.append('direccion', direccion.trim());
      const doc = await apiForm('/identificacion/analizar', fd);
      setPreview(null);
      setArchivo(null);
      setUbicacion(null);
      setDireccion('');
      onAnalizado(doc);
    } catch (e) {
      setError(e.message);
    } finally {
      setCargando(false);
    }
  }

  return (
    <div className="card stack">
      <h3>Nuevo reporte</h3>
      <p className="muted">Sacá una foto con el celular. La IA identifica los residuos y vos confirmás o corregís antes de que quede registrado.</p>
      <div className="row" style={{ gap: 12, flexWrap: 'wrap', alignItems: 'flex-start' }}>
        <label className="primary button" style={{ cursor: 'pointer', margin: 0 }}>
          📷 Sacar foto
          <input type="file" accept="image/*" capture="environment" onChange={onFoto} hidden />
        </label>
        <label className="secondary button" style={{ cursor: 'pointer', margin: 0 }}>
          Subir imagen
          <input type="file" accept="image/*" onChange={onFoto} hidden />
        </label>
      </div>
      {preview && (
        <div className="stack" style={{ gap: 10 }}>
          <img src={preview} alt="Vista previa" style={{ maxWidth: '100%', maxHeight: 320, objectFit: 'contain', borderRadius: 8, border: '1px solid var(--borde)' }} />
          <p className="small" style={{ margin: 0 }}>
            {buscando ? <span className="muted">Buscando ubicación…</span> : ubicacion ? <TextoUbicacion u={ubicacion} /> : <span className="muted">No se pudo obtener la ubicación. Escribí una dirección o completala después.</span>}
          </p>
          <label>
            Dirección o referencia (opcional)
            <input value={direccion} onChange={(e) => setDireccion(e.target.value)} placeholder="Ej.: Urquiza 1200, frente al jardín" maxLength={200} />
          </label>
          <div className="row">
            <button type="button" onClick={enviar} disabled={cargando}>{cargando ? 'Analizando…' : 'Identificar residuos'}</button>
          </div>
        </div>
      )}
      {error && <p className="error" role="alert">{error}</p>}
    </div>
  );
}

const itemVacio = () => ({ tipo: '', material: '', cantidad_estimada: '', reciclable: true, peligroso: false });
const limpiarItem = ({ tipo, material, categoria, reciclable, peligroso, caracteristica_peligrosidad, corriente, cantidad_estimada, estado, contenedor, reutilizacion, consejo }) => ({
  tipo: tipo?.trim() ?? '', material, categoria, reciclable: !!reciclable, peligroso: !!peligroso,
  caracteristica_peligrosidad: caracteristica_peligrosidad || undefined, corriente, cantidad_estimada, estado, contenedor,
  reutilizacion: reutilizacion || undefined, consejo,
});

/** La persona revisa lo que propuso la IA: corrige residuos y completa la ubicación. */
function Revision({ r, onGuardado, onCancelar }) {
  const [items, setItems] = useState(() => (r.items?.length ? r.items.map((i) => ({ ...i })) : [itemVacio()]));
  const [coords, setCoords] = useState('');
  const [direccion, setDireccion] = useState(r.ubicacion?.direccion ?? '');
  const [ubicacion, setUbicacion] = useState(r.ubicacion?.lat != null ? { lat: r.ubicacion.lat, lng: r.ubicacion.lng, fuente: r.ubicacion.fuente, precision: r.ubicacion.precision } : null);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState(null);

  const set = (i, patch) => setItems((xs) => xs.map((x, j) => (j === i ? { ...x, ...patch } : x)));

  async function usarGps() {
    setError(null);
    const u = await pedirUbicacion();
    if (u) setUbicacion(u);
    else setError('El navegador no dio la ubicación. Pegá las coordenadas o escribí la dirección.');
  }
  function onCoords(texto) {
    setCoords(texto);
    const c = parsearCoordenadas(texto);
    if (c) setUbicacion({ ...c, fuente: 'manual' });
  }

  async function guardar() {
    const validos = items.filter((i) => i.tipo?.trim());
    if (coords.trim() && !parsearCoordenadas(coords)) return setError('No entendí las coordenadas. Usá el formato -31.7333, -60.5297.');
    setGuardando(true);
    setError(null);
    try {
      const doc = await api(`/identificacion/${r._id}`, {
        method: 'PATCH',
        body: {
          items: validos.map(limpiarItem),
          ubicacion: {
            ...(ubicacion ? { lat: ubicacion.lat, lng: ubicacion.lng, fuente: ubicacion.fuente } : r.ubicacion?.lat != null ? { lat: null, lng: null } : {}),
            direccion: direccion.trim(),
          },
        },
      });
      onGuardado(doc);
    } catch (e) {
      setError(e.message);
    } finally {
      setGuardando(false);
    }
  }

  return (
    <div className="card stack" style={{ gap: 12, borderColor: 'var(--verde)' }}>
      <h3 style={{ margin: 0 }}>Revisá lo que identificó la IA</h3>
      <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap', alignItems: 'flex-start' }}>
        <img src={fileUrl(r.foto)} alt="Foto del reporte" style={{ width: 200, maxWidth: '100%', borderRadius: 8, border: '1px solid var(--borde)' }} />
        <div style={{ flex: 1, minWidth: 220 }} className="stack">
          {r.observaciones && <p style={{ margin: 0 }}>{r.observaciones}</p>}
          {r.fueraDelContenedor && <p className="small" style={{ margin: 0, color: 'var(--rojo)', fontWeight: 600 }}>Hay residuos fuera del contenedor.</p>}
          {(r.privacidad?.patentes || r.privacidad?.caras) && (
            <p className="small" style={{ margin: 0, background: '#fff7ed', color: '#9a3412', padding: '6px 10px', borderRadius: 6 }}>
              La foto muestra {[r.privacidad.patentes && 'patentes de autos', r.privacidad.caras && 'caras de personas'].filter(Boolean).join(' y ')}. No la compartas fuera de la organización.
            </p>
          )}
        </div>
      </div>

      <div className="stack" style={{ gap: 10 }}>
        {items.map((it, i) => (
          <div key={i} style={{ border: '1px solid var(--borde)', borderRadius: 8, padding: 10, display: 'grid', gap: 8, gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))' }}>
            <label style={{ gridColumn: '1 / -1' }}>
              Residuo
              <input value={it.tipo ?? ''} onChange={(e) => set(i, { tipo: e.target.value })} placeholder="Ej.: caja de cartón" maxLength={120} />
            </label>
            <label>
              Material
              <input value={it.material ?? ''} onChange={(e) => set(i, { material: e.target.value })} maxLength={80} />
            </label>
            <label>
              Cantidad
              <input value={it.cantidad_estimada ?? ''} onChange={(e) => set(i, { cantidad_estimada: e.target.value })} placeholder="Ej.: 2 bolsas" maxLength={80} />
            </label>
            <div className="row" style={{ gridColumn: '1 / -1', gap: 16, flexWrap: 'wrap', alignItems: 'center' }}>
              <label className="check"><input type="checkbox" checked={!!it.reciclable} onChange={(e) => set(i, { reciclable: e.target.checked })} /> Reciclable</label>
              <label className="check"><input type="checkbox" checked={!!it.peligroso} onChange={(e) => set(i, { peligroso: e.target.checked })} /> Peligroso</label>
              <button type="button" className="link danger" style={{ marginLeft: 'auto' }} onClick={() => setItems((xs) => xs.filter((_, j) => j !== i))}>Quitar</button>
            </div>
          </div>
        ))}
        {!items.length && <p className="small muted" style={{ margin: 0 }}>Sin residuos. Si la IA se equivocó, agregalos a mano.</p>}
      </div>
      <div><button type="button" className="secondary" onClick={() => setItems((xs) => [...xs, itemVacio()])}>Agregar residuo</button></div>

      <div className="stack" style={{ gap: 8 }}>
        <b>Ubicación</b>
        <p className="small" style={{ margin: 0 }}>{ubicacion ? <TextoUbicacion u={ubicacion} /> : <span className="muted">Sin coordenadas</span>}</p>
        <div className="row" style={{ gap: 8, flexWrap: 'wrap' }}>
          <button type="button" className="secondary" onClick={usarGps}>Usar mi ubicación actual</button>
          {ubicacion && <button type="button" className="link danger" onClick={() => { setUbicacion(null); setCoords(''); }}>Quitar coordenadas</button>}
        </div>
        <label>
          Coordenadas pegadas desde un mapa (opcional)
          <input value={coords} onChange={(e) => onCoords(e.target.value)} placeholder="-31.7333, -60.5297" inputMode="decimal" />
        </label>
        <label>
          Dirección o referencia
          <input value={direccion} onChange={(e) => setDireccion(e.target.value)} maxLength={200} />
        </label>
      </div>

      {error && <p className="error" role="alert">{error}</p>}
      <div className="row" style={{ gap: 8 }}>
        <button type="button" onClick={guardar} disabled={guardando}>{guardando ? 'Guardando…' : 'Confirmar reporte'}</button>
        <button type="button" className="secondary" onClick={onCancelar}>Revisar después</button>
      </div>
    </div>
  );
}

function Resultado({ r, onRevisar }) {
  return (
    <div className="card stack" style={{ gap: 10 }} id={`reporte-${r._id}`}>
      <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap' }}>
        <img src={fileUrl(r.foto)} alt="Foto" style={{ width: 120, height: 90, objectFit: 'cover', borderRadius: 8, border: '1px solid var(--borde)' }} />
        <div style={{ flex: 1, minWidth: 200 }}>
          <div className="small muted">
            {new Date(r.createdAt).toLocaleString('es-AR')} · {r.usuario?.nombre ?? '—'} ·{' '}
            {r.revisado ? <span className="tag green">Confirmado</span> : <span className="tag gray">Sin revisar</span>}
            {r.fueraDelContenedor && <> <span className="tag red">Fuera del contenedor</span></>}
          </div>
          <div className="small"><TextoUbicacion u={r.ubicacion} /></div>
          {r.observaciones && <p style={{ margin: '6px 0 0', fontSize: 14 }}>{r.observaciones}</p>}
          {r.recomendacion && <p style={{ margin: '4px 0 0', fontSize: 13, color: 'var(--verde-oscuro)', fontWeight: 600 }}>{r.recomendacion}</p>}
          <button type="button" className="link" style={{ paddingLeft: 0 }} onClick={() => onRevisar(r)}>{r.revisado ? 'Corregir' : 'Revisar y confirmar'}</button>
        </div>
      </div>
      {r.items?.length > 0 && (
        <div className="table-wrap">
          <table>
            <thead>
              <tr><th>Residuo</th><th>Material</th><th>Cantidad</th><th>Estado</th><th>Reciclable</th><th>Peligroso</th><th>Corriente</th></tr>
            </thead>
            <tbody>
              {r.items.map((it, i) => (
                <tr key={i}>
                  <td><b>{it.tipo}</b></td>
                  <td>{it.material}</td>
                  <td className="small">{it.cantidad_estimada}</td>
                  <td>{it.estado && <span className="tag gray">{it.estado}</span>}</td>
                  <td>{it.reciclable ? <span className="tag green">Sí</span> : <span className="tag gray">No</span>}</td>
                  <td>{it.peligroso ? <span className="tag red">Sí</span> : <span className="tag gray">No</span>}</td>
                  <td className="small">{it.corriente}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export default function Identificacion() {
  const { data, reload } = useLoad('/identificacion');
  const [vista, setVista] = useState('lista');
  const [revisando, setRevisando] = useState(null);

  const abrir = useCallback((id) => {
    setVista('lista');
    setTimeout(() => document.getElementById(`reporte-${id}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 50);
  }, []);

  const items = data?.items ?? [];
  const conUbicacion = items.filter((r) => r.ubicacion?.lat != null).length;

  return (
    <div className="stack">
      <div className="page-h">
        <div>
          <h2>Identificación de residuos</h2>
          <p className="muted">Sacá una foto, la IA identifica los residuos y vos confirmás qué hay y dónde.</p>
        </div>
      </div>

      {revisando ? (
        <Revision
          key={revisando._id}
          r={revisando}
          onGuardado={() => { setRevisando(null); reload(); }}
          onCancelar={() => { setRevisando(null); reload(); }}
        />
      ) : (
        <NuevoAnalisis onAnalizado={(doc) => setRevisando(doc)} />
      )}

      <div className="tb-tabs" role="tablist">
        <button type="button" role="tab" aria-selected={vista === 'lista'} className={vista === 'lista' ? 'active' : ''} onClick={() => setVista('lista')}>Reportes ({items.length})</button>
        <button type="button" role="tab" aria-selected={vista === 'mapa'} className={vista === 'mapa' ? 'active' : ''} onClick={() => setVista('mapa')}>Mapa ({conUbicacion})</button>
      </div>

      {vista === 'mapa' ? (
        <Suspense fallback={<p className="muted">Cargando mapa…</p>}>
          <MapaIdentificaciones reportes={items} onAbrir={abrir} />
        </Suspense>
      ) : (
        <>
          {items.map((r) => <Resultado key={r._id} r={r} onRevisar={(x) => { setRevisando(x); window.scrollTo({ top: 0, behavior: 'smooth' }); }} />)}
          {data?.items && !items.length && <p className="muted">Todavía no hay reportes. Sacá una foto para empezar.</p>}
        </>
      )}
    </div>
  );
}
