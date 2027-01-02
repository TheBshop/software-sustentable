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
const VACIO = { aporta: 'beneficio', nombre: '', rubro: 'otro', direccion: '', ciudad: 'Paraná', horario: '', lat: null, lng: null, beneficio: '', puntos: 300, topeMensual: '', condiciones: '', instagram: '', web: '', whatsappClientes: '', logo: null, responsable: '', whatsapp: '', notas: '' };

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
      puntos: f.aporta === 'carton' ? undefined : Number(f.puntos),
      beneficio: f.aporta === 'carton' ? undefined : f.beneficio,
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
      <label>Qué aporta
        <select value={f.aporta} onChange={set('aporta')}>
          <option value="beneficio">Un beneficio para los vecinos (canje con puntos)</option>
          <option value="carton">Su cartón limpio y seco (entra en el recorrido de retiro)</option>
        </select>
      </label>
      {f.aporta !== 'carton' && <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 12 }}>
        <label>Beneficio<input value={f.beneficio} onChange={set('beneficio')} required placeholder="10% de descuento" /></label>
        <label>Puntos que cuesta<input type="number" min="1" value={f.puntos} onChange={set('puntos')} required /></label>
        <label>Tope de canjes por mes<input type="number" min="1" value={f.topeMensual} onChange={set('topeMensual')} placeholder="Sin tope" /></label>
        <label>Condiciones<input value={f.condiciones} onChange={set('condiciones')} placeholder="No acumulable. Compra mínima $5.000" /></label>
      </div>}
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
            {caja.comercio.aporta === 'carton' && <a className="button secondary" target="_blank" rel="noreferrer" href={caja.url.replace('/caja/', '/reporte/')}>Ver reporte mensual</a>}
            <button className="secondary" onClick={() => linkCaja(caja.comercio, true)}>Generar uno nuevo (anula el anterior)</button>
            <button className="secondary" onClick={() => setCaja(null)}>Cerrar</button>
          </div>
        </div>
      )}
      <RecorridoCarton />
      <EmpresasInteresadas />
      {editando && <Formulario key={editando._id ?? 'nuevo'} inicial={editando} onListo={() => { setEditando(null); reload(); }} onCancelar={() => setEditando(null)} />}
      <div className="card flush table-wrap">
        <table>
          <thead><tr><th>Comercio</th><th>Beneficio</th><th className="r">Puntos</th><th>Ubicación</th><th>Estado</th><th>Desde</th><th /></tr></thead>
          <tbody>
            {items.map((c) => (
              <tr key={c._id}>
                <td><div className="row" style={{ gap: 8, alignItems: 'center' }}>{c.logo && <img src={c.logo} alt="" style={{ width: 32, height: 32, borderRadius: 6, objectFit: 'cover' }} />}<div><b>{c.nombre}</b><div className="muted" style={{ fontSize: 12 }}>{RUBRO[c.rubro]}{c.direccion ? ` · ${c.direccion}` : ''}</div>{c.estado === 'pendiente' && <div style={{ fontSize: 12 }}>{c.responsable} · {c.whatsapp}</div>}</div></div></td>
                <td>{c.aporta === 'carton' ? <b style={{ color: '#0f766e' }}>Aporta cartón</b> : c.beneficio}{c.topeMensual ? <div className="muted" style={{ fontSize: 12 }}>Tope {c.topeMensual}/mes</div> : null}</td>
                <td className="r">{c.aporta === 'carton' ? '—' : c.puntos}</td>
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

const fmtKg = (n) => Number(n ?? 0).toLocaleString('es-AR', { maximumFractionDigits: 1 });
const fmtPesos = (n) => Number(n ?? 0).toLocaleString('es-AR', { style: 'currency', currency: 'ARS', maximumFractionDigits: 0 });

// Recorrido de cartón: link para el recolector y resumen del mes con lo que te toca.
function RecorridoCarton() {
  const hoy = new Date();
  const [mes, setMes] = useState(`${hoy.getFullYear()}-${String(hoy.getMonth() + 1).padStart(2, '0')}`);
  const { data, error } = useLoad(`/admin/comercios/carton/resumen?mes=${mes}`);
  const { data: rec, reload: recargar } = useLoad('/admin/comercios/carton/recorrido');
  const [link, setLink] = useState(null);
  const [nombre, setNombre] = useState('');
  const leer = (k, d) => { try { return localStorage.getItem(k) ?? d; } catch { return d; } };
  const [precio, setPrecio] = useState(() => leer('carton.precio', ''));
  const [pct, setPct] = useState(() => leer('carton.pct', ''));
  const guardar = (k, v, set) => { set(v); try { localStorage.setItem(k, v); } catch { /* sin almacenamiento */ } };

  const totalKg = data?.totalKg ?? 0;
  const venta = totalKg * (Number(precio) || 0);
  const tuParte = venta * ((Number(pct) || 0) / 100);

  async function nuevoLink() {
    const r = await api('/admin/comercios/carton/link', { method: 'POST', body: nombre ? { nombre } : {} });
    setLink(r.url);
  }

  return (
    <div className="card stack">
      <h3 style={{ margin: 0 }}>Recorrido de cartón</h3>
      <p className="muted" style={{ margin: 0 }}>{rec ? `${rec.listos.length} comercio${rec.listos.length === 1 ? '' : 's'} avisaron que tienen cartón listo · ${rec.listos.length + rec.resto.length} aportan cartón.` : 'Cargando…'} Cada comercio avisa desde su link de caja; el recolector ve la lista y carga los kilos desde su propio link.</p>
      <div className="row" style={{ gap: 8, flexWrap: 'wrap', alignItems: 'end' }}>
        <label style={{ flex: '1 1 200px' }}>Nombre del recolector<input value={nombre} onChange={(e) => setNombre(e.target.value)} placeholder="Juan" /></label>
        <button onClick={nuevoLink}>Generar link del recolector</button>
      </div>
      {link && (
        <div className="stack" style={{ gap: 6 }}>
          <input readOnly value={link} onFocus={(e) => e.target.select()} />
          <div className="row" style={{ gap: 8, flexWrap: 'wrap' }}>
            <button className="secondary" onClick={() => navigator.clipboard?.writeText(link)}>Copiar</button>
            <a className="button secondary" target="_blank" rel="noreferrer" href={`https://wa.me/?text=${encodeURIComponent(`Este es tu link para el recorrido de cartón de Gestión RSU. Guardalo en el celular: ${link}`)}`}>Enviar por WhatsApp</a>
          </div>
          <p className="muted" style={{ margin: 0, fontSize: 13 }}>Generar uno nuevo anula el anterior.</p>
        </div>
      )}
      {rec?.pedidos?.length > 0 && (
        <div className="stack" style={{ gap: 6 }}>
          <b>Pedidos de retiro pendientes ({rec.pedidos.length})</b>
          {rec.pedidos.map((p) => (
            <div key={p.id} className="row" style={{ gap: 8, justifyContent: 'space-between', flexWrap: 'wrap', borderTop: '1px solid #e2e8ea', paddingTop: 6 }}>
              <span>{p.nombre} · {p.direccion} · <a target="_blank" rel="noreferrer" href={`https://wa.me/${waNumero(p.whatsapp)}`}>WhatsApp</a></span>
              <button className="secondary sm" onClick={async () => { await api(`/admin/comercios/carton/pedidos/${p.id}`, { method: 'POST', body: { cancelar: true } }); recargar(); }}>Cancelar</button>
            </div>
          ))}
        </div>
      )}
      <ErrorMsg error={error} />
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 12 }}>
        <label>Mes<input type="month" value={mes} onChange={(e) => setMes(e.target.value)} /></label>
        <label>Precio de venta por kg ($)<input type="number" min="0" step="any" inputMode="decimal" value={precio} onChange={(e) => guardar('carton.precio', e.target.value, setPrecio)} placeholder="Ej. 80" /></label>
        <label>Tu porcentaje (%)<input type="number" min="0" max="100" step="any" inputMode="decimal" value={pct} onChange={(e) => guardar('carton.pct', e.target.value, setPct)} placeholder="Ej. 30" /></label>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: 12 }}>
        {[[`${fmtKg(totalKg)} kg`, 'cartón retirado'], [fmtPesos(venta), 'venta estimada'], [fmtPesos(tuParte), 'tu parte']].map(([n, l]) => (
          <div key={l} style={{ border: '1px solid #e2e8ea', borderRadius: 12, padding: 12, textAlign: 'center' }}><div style={{ fontSize: 22, fontWeight: 800, color: '#0f766e' }}>{n}</div><div className="muted" style={{ fontSize: 13 }}>{l}</div></div>
        ))}
      </div>
      {data?.items?.length > 0 && (
        <div className="table-wrap">
          <table>
            <thead><tr><th>Comercio</th><th className="r">Retiros</th><th className="r">Kg</th><th className="r">Tu parte</th></tr></thead>
            <tbody>{data.items.map((i) => <tr key={i.comercio}><td>{i.nombre}</td><td className="r">{i.retiros}</td><td className="r">{fmtKg(i.kg)}</td><td className="r">{fmtPesos(i.kg * (Number(precio) || 0) * ((Number(pct) || 0) / 100))}</td></tr>)}</tbody>
          </table>
        </div>
      )}
      {data && !data.items.length && <p className="muted" style={{ margin: 0 }}>Todavía no hay retiros cargados en este mes.</p>}
    </div>
  );
}

const ESTADOS_LEAD = { nuevo: 'Nuevo', contactado: 'Contactado', cliente: 'Cliente', descartado: 'Descartado' };
// Empresas que dejaron sus datos en la calculadora pública.
function EmpresasInteresadas() {
  const { data, reload } = useLoad('/admin/comercios/leads');
  const items = data?.items ?? [];
  if (!items.length) return null;
  async function cambiar(l, estado) { await api(`/admin/comercios/leads/${l._id}`, { method: 'PATCH', body: { estado } }); reload(); }
  return (
    <div className="card stack">
      <h3 style={{ margin: 0 }}>Empresas interesadas ({items.filter((l) => l.estado === 'nuevo').length} nuevas)</h3>
      <p className="muted" style={{ margin: 0 }}>Dejaron sus datos en gestionrsu.com/calculadora-empresa.</p>
      <div className="table-wrap">
        <table>
          <thead><tr><th>Empresa</th><th>Contacto</th><th className="r">Estimado</th><th>Fecha</th><th>Estado</th></tr></thead>
          <tbody>{items.map((l) => (
            <tr key={l._id}>
              <td><b>{l.empresa}</b><div className="muted" style={{ fontSize: 12 }}>{l.rubro}{l.personas ? ` · ${l.personas} personas` : ''}</div></td>
              <td>{l.contacto}<div style={{ fontSize: 12 }}><a href={`mailto:${l.email}`}>{l.email}</a>{l.whatsapp && <> · <a target="_blank" rel="noreferrer" href={`https://wa.me/${waNumero(l.whatsapp)}`}>WhatsApp</a></>}</div></td>
              <td className="r">{l.estimadoKgMes != null ? `${fmtKg(l.estimadoKgMes)} kg/mes` : '—'}</td>
              <td>{fmtFecha(l.createdAt)}</td>
              <td><select value={l.estado} onChange={(e) => cambiar(l, e.target.value)}>{Object.entries(ESTADOS_LEAD).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></td>
            </tr>
          ))}</tbody>
        </table>
      </div>
    </div>
  );
}
