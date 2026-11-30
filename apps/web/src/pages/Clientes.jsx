import { useEffect, useState } from 'react';
import { api, fmtPeso, openPdf } from '../api.js';
import { ConfirmButton, Tag, useLoad } from '../ui.jsx';
import Ayuda from '../shell/Ayuda.jsx';
import AccesoPortal from './AccesoPortal.jsx';

const VACIO = { tipo: 'generador', razonSocial: '', cuit: '', email: '', telefono: '', direccion: '', modalidad: 'por_retiro', montoFijo: 0, ggJurisdiccion: '', ggNroRegistro: '', ggCategoria: '', ggCodigoValorizacion: '', ggCategoriaYA: '', ggCategoriaResiduoCABA: '', ggClasificacionResiduo: '' };
const TIPOS = { generador: 'Generador', comprador: 'Comprador', proveedor: 'Proveedor (le compramos)', ambos: 'Generador y comprador' };
const MODALIDADES = { por_retiro: 'Por retiro', por_kg: 'Por kg', abono_mensual: 'Abono mensual', sin_cargo: 'Sin cargo' };

export default function Clientes() {
  const [items, setItems] = useState([]);
  const [q, setQ] = useState('');
  const [form, setForm] = useState(VACIO);
  const [editId, setEditId] = useState(null);
  const [error, setError] = useState(null);
  const [acceso, setAcceso] = useState(null); // cliente al que se le da acceso al portal

  const load = () => api(`/clientes?q=${encodeURIComponent(q)}`).then((r) => setItems(r.items));
  useEffect(() => {
    load().catch((e) => setError(e.message));
  }, [q]);

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  function edit(c) {
    setEditId(c._id);
    setForm({
      tipo: c.tipo ?? 'generador',
      direccion: c.direcciones?.[0]?.direccion ?? '',
      razonSocial: c.razonSocial,
      cuit: c.cuit ?? '',
      email: c.contacto?.email ?? '',
      telefono: c.contacto?.telefono ?? '',
      modalidad: c.tarifa?.modalidad ?? 'por_retiro',
      montoFijo: c.tarifa?.montoFijo ?? 0,
      ggJurisdiccion: c.regimenGG?.jurisdiccion ?? '',
      ggNroRegistro: c.regimenGG?.nroRegistroGG ?? '',
      ggCategoria: c.regimenGG?.categoriaGG ?? '',
      ggCodigoValorizacion: c.regimenGG?.codigoValorizacion ?? '',
      ggCategoriaYA: c.regimenGG?.categoriaYA ?? '',
      ggCategoriaResiduoCABA: c.regimenGG?.categoriaResiduoCABA ?? '',
      ggClasificacionResiduo: c.regimenGG?.clasificacionResiduo ?? '',
    });
  }

  async function save(e) {
    e.preventDefault();
    setError(null);
    const gg = form.ggJurisdiccion ? {
      jurisdiccion: form.ggJurisdiccion,
      ...(form.ggNroRegistro && { nroRegistroGG: form.ggNroRegistro }),
      ...(form.ggCategoria && { categoriaGG: form.ggCategoria }),
      ...(form.ggCodigoValorizacion && { codigoValorizacion: form.ggCodigoValorizacion }),
      ...(form.ggCategoriaYA && { categoriaYA: form.ggCategoriaYA }),
      ...(form.ggCategoriaResiduoCABA && { categoriaResiduoCABA: form.ggCategoriaResiduoCABA }),
      ...(form.ggClasificacionResiduo && { clasificacionResiduo: form.ggClasificacionResiduo }),
    } : undefined;
    const body = {
      tipo: form.tipo,
      ...(form.direccion.trim() && { direcciones: [{ direccion: form.direccion.trim() }] }),
      razonSocial: form.razonSocial,
      ...(form.cuit && { cuit: form.cuit }),
      contacto: { ...(form.email && { email: form.email }), ...(form.telefono && { telefono: form.telefono }) },
      tarifa: { modalidad: form.modalidad, montoFijo: Number(form.montoFijo) },
      ...(gg && { regimenGG: gg }),
    };
    try {
      await api(editId ? `/clientes/${editId}` : '/clientes', { method: editId ? 'PATCH' : 'POST', body });
      setForm(VACIO);
      setEditId(null);
      await load();
    } catch (err) {
      setError(err.message);
    }
  }

  async function remove(id) {
    await api(`/clientes/${id}`, { method: 'DELETE' });
    await load();
  }

  return (
    <>
      <h2>Clientes</h2>
      {acceso && <AccesoPortal key={acceso._id} cliente={acceso} onClose={() => setAcceso(null)} onDone={load} />}
      <div className="grid2">
        <section className="card">
          <input placeholder="Buscar por razón social o CUIT…" value={q} onChange={(e) => setQ(e.target.value)} />
          <table>
            <thead>
              <tr><th>Razón social</th><th>CUIT</th><th>Tarifa</th><th /></tr>
            </thead>
            <tbody>
              {items.map((c) => (
                <tr key={c._id}>
                  <td>
                    {c.razonSocial} {c.organizacion && <Tag tone="info">Portal</Tag>}
                    <div className="muted small">{TIPOS[c.tipo]}{c.direcciones?.[0] && ` · ${c.direcciones[0].direccion}`}</div>
                  </td>
                  <td>{c.cuit}</td>
                  <td>
                    {MODALIDADES[c.tarifa?.modalidad]}
                    {c.tarifa?.montoFijo ? ` · ${fmtPeso(c.tarifa.montoFijo)}` : ''}
                  </td>
                  <td className="actions">
                    <button className="link" onClick={() => edit(c)}>Editar</button>
                    {['generador', 'ambos'].includes(c.tipo) && (
                      <button className="link" onClick={() => setAcceso(c)}>{c.organizacion ? 'Sumar usuario al portal' : 'Dar acceso al portal'}</button>
                    )}
                    {['generador', 'ambos'].includes(c.tipo) && (
                      <button className="link" title="Respaldo de la declaración jurada del generador (Ley 25.612)" onClick={() => openPdf(`/clientes/${c._id}/constancia-reciclado.pdf?anio=${new Date().getFullYear()}`).catch(() => alert('No se pudo generar la constancia'))}>
                        Constancia de reciclado {new Date().getFullYear()}
                      </button>
                    )}
                    {['generador', 'ambos'].includes(c.tipo) && (
                      <>
                        <button className="link" onClick={() => openPdf(`/clientes/${c._id}/informe-sustentabilidad.pdf?anio=${new Date().getFullYear()}`).catch(() => alert('No se pudo generar el informe'))}>
                          Informe de sustentabilidad {new Date().getFullYear()}
                        </button>
                        <Ayuda label="Criterios del informe de sustentabilidad">
                          <strong>CO₂e evitado:</strong> UK GHG Conversion Factors 2024 (Defra) por fracción de material reciclado vs producción virgen.<br />
                          <strong>Agua ahorrada:</strong> Water Footprint Network / UNEP 2022 / EPA 2023 — diferencia de consumo hídrico entre producción virgen y reciclada (ej: papel 26 L/kg, metales 44 L/kg).<br />
                          <strong>Electricidad ahorrada:</strong> EPA WARM Model 2024 / Bureau of International Recycling — diferencia energética virgen vs reciclado (ej: metales 14 kWh/kg, plásticos 5,3 kWh/kg).<br />
                          <strong>Emisiones generadas:</strong> transporte (Defra, camión mediano), electricidad (mix argentino ~0,4 kg CO₂/kWh), combustible de planta.<br />
                          <strong>Equivalencias:</strong> 22 kg CO₂/árbol/año, 0,21 kg CO₂/km auto, 2 tn CO₂/hogar/año.
                        </Ayuda>
                      </>
                    )}
                    <ConfirmButton onConfirm={() => remove(c._id)} confirmLabel="Sí, dar de baja">Baja</ConfirmButton>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        <form className="card" onSubmit={save}>
          <h3>{editId ? 'Editar cliente' : 'Nuevo cliente'}</h3>
          <label>
            Tipo
            <select value={form.tipo} onChange={set('tipo')}>
              {Object.entries(TIPOS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
          </label>
          <label>Razón social<input value={form.razonSocial} onChange={set('razonSocial')} required /></label>
          <label>Dirección de retiro<input value={form.direccion} onChange={set('direccion')} /></label>
          <label>CUIT<input value={form.cuit} onChange={set('cuit')} placeholder="30-12345678-9" /></label>
          <label>Email<input type="email" value={form.email} onChange={set('email')} /></label>
          <label>WhatsApp<input value={form.telefono} onChange={set('telefono')} placeholder="5493434..." /></label>
          <label>
            Modalidad de cobro
            <select value={form.modalidad} onChange={set('modalidad')}>
              {Object.entries(MODALIDADES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
          </label>
          {['por_retiro', 'abono_mensual'].includes(form.modalidad) && (
            <label>Monto ($)<input type="number" min="0" step="any" value={form.montoFijo} onChange={set('montoFijo')} /></label>
          )}
          {['generador', 'ambos'].includes(form.tipo) && <RegimenGG form={form} setForm={setForm} set={set} />}
          {error && <p className="error">{error}</p>}
          <div className="row">
            <button type="submit">Guardar</button>
            {editId && <button type="button" className="secondary" onClick={() => { setEditId(null); setForm(VACIO); }}>Cancelar</button>}
          </div>
        </form>
      </div>
    </>
  );
}

function RegimenGG({ form, setForm, set }) {
  const { data } = useLoad('/regimenes-gg');
  const regimenes = data?.items ?? [];
  const seleccionado = regimenes.find((r) => r.clave === form.ggJurisdiccion);
  const camposExtra = seleccionado?.camposCertificado ?? [];
  const necesitaCategoria = camposExtra.some((c) => c.campo === 'categoriaResiduoCABA');
  const necesitaCategoriaYA = camposExtra.some((c) => c.campo === 'categoriaYA');
  const necesitaClasificacion = camposExtra.some((c) => c.campo === 'clasificacionResiduo');
  const necesitaCodigo = camposExtra.some((c) => c.campo === 'codigoValorizacion');

  return (
    <fieldset style={{ border: '1px solid var(--border, #e5e7eb)', borderRadius: 8, padding: '12px 14px', marginTop: 8 }}>
      <legend style={{ fontSize: 13, fontWeight: 600, color: 'var(--accent, #2f7d32)' }}>Régimen de grandes generadores</legend>
      <label>
        Jurisdicción
        <select value={form.ggJurisdiccion} onChange={(e) => setForm({ ...form, ggJurisdiccion: e.target.value, ggNroRegistro: '', ggCategoria: '', ggCodigoValorizacion: '', ggCategoriaYA: '', ggCategoriaResiduoCABA: '', ggClasificacionResiduo: '' })}>
          <option value="">Sin régimen específico</option>
          {regimenes.map((r) => <option key={r.clave} value={r.clave}>{r.nombre}</option>)}
        </select>
      </label>
      {seleccionado && (
        <>
          <p className="muted small" style={{ margin: '4px 0 8px' }}>{seleccionado.definicion} — {seleccionado.normaGG}{!seleccionado.verificado && ' ⚠ sin verificar'}</p>
          <label>N° registro como gran generador<input value={form.ggNroRegistro} onChange={set('ggNroRegistro')} placeholder="Según la jurisdicción" /></label>
          <label>Categoría del generador<input value={form.ggCategoria} onChange={set('ggCategoria')} placeholder="Ej: I, II, III" /></label>
          {necesitaCodigo && (
            <label>
              Código de valorización
              <select value={form.ggCodigoValorizacion} onChange={set('ggCodigoValorizacion')}>
                <option value="">—</option>
                {Object.entries(data?.codigosValorizacion ?? {}).map(([k, v]) => <option key={k} value={k}>{k} — {v}</option>)}
              </select>
            </label>
          )}
          {necesitaCategoria && <label>Categoría residuo CABA<input value={form.ggCategoriaResiduoCABA} onChange={set('ggCategoriaResiduoCABA')} /></label>}
          {necesitaCategoriaYA && <label>Categorías Y/A (Ley 11.720 PBA)<input value={form.ggCategoriaYA} onChange={set('ggCategoriaYA')} /></label>}
          {necesitaClasificacion && <label>Clasificación del residuo<input value={form.ggClasificacionResiduo} onChange={set('ggClasificacionResiduo')} /></label>}
        </>
      )}
    </fieldset>
  );
}
