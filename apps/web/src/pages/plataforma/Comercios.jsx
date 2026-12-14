// Comercios adheridos: alta, edición, baja y aprobación de los que se postulan solos. Lo que se carga acá aparece en el mapa y la lista de gestionrsu.com.
import { lazy, Suspense, useState } from 'react';
import { api, fmtFecha } from '../../api.js';
import { useLoad, ErrorMsg } from '../../ui.jsx';

const SelectorUbicacion = lazy(() => import('../../components/SelectorUbicacion.jsx'));

const RUBRO = {
  almacen: 'Almacén', verduleria: 'Verdulería', panaderia: 'Panadería', carniceria: 'Carnicería', dietetica: 'Dietética',
  farmacia: 'Farmacia', cafe_bar: 'Café / bar', restaurante: 'Restaurante', indumentaria: 'Indumentaria', libreria: 'Librería',
  ferreteria: 'Ferretería', servicios: 'Servicios', otro: 'Otro',
};
// WhatsApp argentino: agrega 549 si el número se cargó sin código de país
const waNumero = (n) => { const d = String(n).replace(/\D/g, '').replace(/^0/, ''); return d.startsWith('54') ? d : `549${d}`; };
const VACIO = { nombre: '', rubro: 'otro', direccion: '', ciudad: 'Paraná', horario: '', lat: null, lng: null, beneficio: '', puntos: 300, topeMensual: '', condiciones: '', instagram: '', web: '', whatsappClientes: '', logo: null, responsable: '', whatsapp: '', notas: '' };

function Formulario({ inicial, onListo, onCancelar }) {
  const [f, setF] = useState({ ...VACIO, ...inicial });
  const [err, setErr] = useState(null);
  const [guardando, setGuardando] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  async function guardar(e) {
    e.preventDefault();
    setErr(null);
    setGuardando(true);
    const body = {
      ...Object.fromEntries(Object.entries(f).filter(([k]) => k in VACIO)),
      puntos: Number(f.puntos),
      topeMensual: f.topeMensual ? Number(f.topeMensual) : null,
      lat: f.lat ?? null,
      lng: f.lng ?? null,
    };
    try {
      if (inicial?._id) await api(`/admin/comercios/${inicial._id}`, { method: 'PATCH', body });
      else await api('/admin/comercios', { method: 'POST', body });
      onListo();
    } catch (x) { setErr(x.message); } finally { setGuardando(false); }
  }

  return (
    <form className="card stack" onSubmit={guardar}>
      <h3 style={{ margin: 0 }}>{inicial?._id ? `Editar ${inicial.nombre}` : 'Nuevo comercio adherido'}</h3>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 12 }}>
        <label>Nombre<input value={f.nombre} onChange={set('nombre')} required /></label>
        <label>Rubro
          <select value={f.rubro} onChange={set('rubro')}>{Object.entries(RUBRO).map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
        </label>
        <label>Dirección<input value={f.direccion} onChange={set('direccion')} placeholder="Urquiza 1200" /></label>
        <label>Ciudad<input value={f.ciudad} onChange={set('ciudad')} /></label>
        <label>Horario<input value={f.horario} onChange={set('horario')} placeholder="Lun a sáb de 8 a 20" /></label>
        <label>Instagram<input value={f.instagram} onChange={set('instagram')} placeholder="@comercio" /></label>
        <label>Web o tienda online<input value={f.web} onChange={set('web')} placeholder="https://..." /></label>
        <label>WhatsApp para clientes (público)<input value={f.whatsappClientes} onChange={set('whatsappClientes')} /></label>
      </div>
      {f.logo && (
        <div className="row" style={{ gap: 10, alignItems: 'center' }}>
          <img src={f.logo} alt="Logo" style={{ width: 56, height: 56, objectFit: 'cover', borderRadius: 10, border: '1px solid #e2e8ea' }} />
          <button type="button" className="secondary sm" onClick={() => setF({ ...f, logo: null })}>Quitar logo</button>
        </div>
      )}
      <Suspense fallback={<p className="muted">Cargando mapa…</p>}>
        <SelectorUbicacion lat={f.lat} lng={f.lng} direccion={f.direccion} ciudad={f.ciudad} onCambio={(u) => setF((x) => ({ ...x, ...u }))} />
      </Suspense>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 12 }}>
        <label>Beneficio<input value={f.beneficio} onChange={set('beneficio')} required placeholder="10% de descuento" /></label>
        <label>Puntos que cuesta<input type="number" min="1" value={f.puntos} onChange={set('puntos')} required /></label>
        <label>Tope de canjes por mes<input type="number" min="1" value={f.topeMensual} onChange={set('topeMensual')} placeholder="Sin tope" /></label>
        <label>Condiciones<input value={f.condiciones} onChange={set('condiciones')} placeholder="No acumulable. Compra mínima $5.000" /></label>
      </div>
      <p className="muted" style={{ margin: 0, fontSize: 13 }}>Datos internos (no se publican):</p>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 12 }}>
        <label>Responsable<input value={f.responsable} onChange={set('responsable')} /></label>
        <label>WhatsApp<input value={f.whatsapp} onChange={set('whatsapp')} /></label>
        {inicial?.emailContacto && <label>Email<input readOnly value={inicial.emailContacto} /></label>}
      </div>
      <label>Notas<input value={f.notas} onChange={set('notas')} /></label>
      <ErrorMsg error={err} />
      <div className="row" style={{ gap: 8 }}>
        <button type="submit" disabled={guardando}>{guardando ? 'Guardando…' : 'Guardar'}</button>
        <button type="button" className="secondary" onClick={onCancelar}>Cancelar</button>
      </div>
    </form>
  );
}

export default function Comercios() {
  const { data, error, reload } = useLoad('/admin/comercios');
  const [editando, setEditando] = useState(null);
  const [caja, setCaja] = useState(null);

  async function linkCaja(c, nuevo = false) {
    const r = await api(`/admin/comercios/${c._id}/caja${nuevo ? '?nuevo=1' : ''}`, { method: 'POST' });
    setCaja({ comercio: c, url: r.url });
  }

  async function decidir(c, aprobar) {
    await api(`/admin/comercios/${c._id}`, { method: 'PATCH', body: aprobar ? { estado: 'aprobado', activo: true } : { estado: 'rechazado', activo: false } });
    reload();
  }

  async function alternar(c) {
    await api(`/admin/comercios/${c._id}`, { method: 'PATCH', body: { activo: !c.activo } });
    reload();
  }

  const orden = { pendiente: 0, aprobado: 1, rechazado: 2 };
  const items = [...(data?.items ?? [])].sort((a, b) => (orden[a.estado ?? 'aprobado'] - orden[b.estado ?? 'aprobado']));
  const pendientes = items.filter((c) => c.estado === 'pendiente').length;
  const sinUbicar = items.filter((c) => c.activo && c.lat == null).length;

  return (
    <div className="stack">
      <ErrorMsg error={error} />
      <div className="page-h">
        <div>
          <h2>Comercios adheridos</h2>
          <p className="muted">{items.filter((c) => c.activo).length} activos. Los activos con ubicación aparecen en el mapa de gestionrsu.com.{sinUbicar ? ` ${sinUbicar} sin ubicar.` : ''}</p>
          {pendientes > 0 && <p style={{ margin: '6px 0 0', fontWeight: 700, color: '#b45309' }}>{pendientes} solicitud{pendientes === 1 ? '' : 'es'} nueva{pendientes === 1 ? '' : 's'} para revisar (se postularon desde gestionrsu.com/sumar-comercio).</p>}
        </div>
        {!editando && <button onClick={() => setEditando({})}>Nuevo comercio</button>}
      </div>
      {caja && (
        <div className="card stack">
          <h3 style={{ margin: 0 }}>Link de caja de {caja.comercio.nombre}</h3>
          <p className="muted" style={{ margin: 0 }}>Con este link, quien atiende valida los canjes desde el celular, sin usuario ni contraseña. Mandáselo solo al comercio.</p>
          <input readOnly value={caja.url} onFocus={(e) => e.target.select()} />
          <div className="row" style={{ gap: 8, flexWrap: 'wrap' }}>
            <button onClick={() => navigator.clipboard?.writeText(caja.url)}>Copiar</button>
            {caja.comercio.whatsapp && <a className="button secondary" target="_blank" rel="noreferrer" href={`https://wa.me/${waNumero(caja.comercio.whatsapp)}?text=${encodeURIComponent(`Hola! Este es el link de caja de ${caja.comercio.nombre} para validar los canjes de Gestión RSU. Guardalo en el celular de la caja: ${caja.url}`)}`}>Enviar por WhatsApp</a>}
            <button className="secondary" onClick={() => linkCaja(caja.comercio, true)}>Generar uno nuevo (anula el anterior)</button>
            <button className="secondary" onClick={() => setCaja(null)}>Cerrar</button>
          </div>
        </div>
      )}
      {editando && <Formulario key={editando._id ?? 'nuevo'} inicial={editando} onListo={() => { setEditando(null); reload(); }} onCancelar={() => setEditando(null)} />}
      <div className="card flush table-wrap">
        <table>
          <thead><tr><th>Comercio</th><th>Beneficio</th><th className="r">Puntos</th><th>Ubicación</th><th>Estado</th><th>Desde</th><th /></tr></thead>
          <tbody>
            {items.map((c) => (
              <tr key={c._id}>
                <td><div className="row" style={{ gap: 8, alignItems: 'center' }}>{c.logo && <img src={c.logo} alt="" style={{ width: 32, height: 32, borderRadius: 6, objectFit: 'cover' }} />}<div><b>{c.nombre}</b><div className="muted" style={{ fontSize: 12 }}>{RUBRO[c.rubro]}{c.direccion ? ` · ${c.direccion}` : ''}</div>{c.estado === 'pendiente' && <div style={{ fontSize: 12 }}>{c.responsable} · {c.whatsapp}</div>}</div></div></td>
                <td>{c.beneficio}{c.topeMensual ? <div className="muted" style={{ fontSize: 12 }}>Tope {c.topeMensual}/mes</div> : null}</td>
                <td className="r">{c.puntos}</td>
                <td>{c.lat != null ? 'En el mapa' : <span className="muted">Sin ubicar</span>}</td>
                <td>{c.estado === 'pendiente' ? <b style={{ color: '#b45309' }}>Pendiente</b> : c.estado === 'rechazado' ? <span className="muted">Rechazado</span> : c.activo ? 'Activo' : <span className="muted">De baja</span>}</td>
                <td>{fmtFecha(c.pilotoDesde)}</td>
                <td className="r" style={{ whiteSpace: 'nowrap' }}>
                  {c.estado === 'pendiente' && <><button className="sm" onClick={() => decidir(c, true)}>Aprobar</button>{' '}<button className="secondary sm" onClick={() => decidir(c, false)}>Rechazar</button>{' '}</>}
                  {c.estado !== 'pendiente' && c.estado !== 'rechazado' && <><button className="secondary sm" onClick={() => linkCaja(c)}>Link de caja</button>{' '}</>}
                  <button className="secondary sm" onClick={() => setEditando(c)}>Editar</button>{' '}
                  {c.estado !== 'pendiente' && <button className="secondary sm" onClick={() => (c.estado === 'rechazado' ? decidir(c, true) : alternar(c))}>{c.estado === 'rechazado' ? 'Aprobar' : c.activo ? 'Dar de baja' : 'Reactivar'}</button>}
                </td>
              </tr>
            ))}
            {data && !items.length && <tr><td colSpan={7} className="muted">Todavía no cargaste comercios.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}
