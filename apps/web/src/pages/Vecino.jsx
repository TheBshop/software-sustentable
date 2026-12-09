import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { api, apiForm, getUser, getToken, logout } from '../api.js';

const BASE = import.meta.env.VITE_API_URL || '';

const CONTENEDOR_COLOR = {
  Azul: '#3b82f6', Amarillo: '#eab308', Verde: '#22c55e',
  'Marrón / compostera': '#92400e', 'Punto verde / punto limpio': '#6366f1',
  'Punto limpio municipal': '#dc2626', 'Contenedor textil / donación': '#a855f7',
  'Basura común (negro)': '#374151',
};

const MATERIALES_RETIRO = ['Papel/cartón', 'Plásticos', 'Vidrio', 'Metales', 'Electrónicos', 'Textiles', 'Otros'];
const FRANJA = { manana: 'Mañana (8-12)', tarde: 'Tarde (14-18)', todo_el_dia: 'Todo el día' };
const ESTADO_RETIRO = { pendiente: { label: 'Pendiente', bg: '#fef3c7', color: '#92400e' }, confirmado: { label: 'Confirmado', bg: '#dbeafe', color: '#1e40af' }, retirado: { label: 'Retirado', bg: '#dcfce7', color: '#166534' }, cancelado: { label: 'Cancelado', bg: '#fee2e2', color: '#991b1b' } };
const fmtKg = (n) => Number(n || 0).toLocaleString('es-AR', { maximumFractionDigits: 1 });
const fmtFecha = (d) => d ? new Date(d).toLocaleDateString('es-AR') : '-';

export default function Vecino() {
  const navigate = useNavigate();
  const user = getUser();
  const fileRef = useRef(null);

  const [vista, setVista] = useState(() => (new URLSearchParams(window.location.search).get('vista') === 'entregas' ? 'entregas' : 'inicio'));
  const [stats, setStats] = useState(null);
  const [guia, setGuia] = useState(null);

  // Identificar
  const [foto, setFoto] = useState(null);
  const [preview, setPreview] = useState(null);
  const [analizando, setAnalizando] = useState(false);
  const [resultado, setResultado] = useState(null);

  // Historial
  const [historial, setHistorial] = useState([]);

  // Entregas en puntos de acopio
  const [entregas, setEntregas] = useState({ resumen: null, items: [] });
  const [codigoPunto, setCodigoPunto] = useState('');

  // Retiros
  const [retiros, setRetiros] = useState([]);
  const [retiroForm, setRetiroForm] = useState({ direccion: '', ciudad: '', fechaPreferida: '', franjaHoraria: 'todo_el_dia', materiales: [], observaciones: '', pesoEstimadoKg: '' });
  const [creandoRetiro, setCreandoRetiro] = useState(false);

  // Perfil
  const [perfil, setPerfil] = useState({ telefono: '', dni: '', direccion: '', ciudad: '', provincia: '', fechaNacimiento: '' });
  const [editandoPerfil, setEditandoPerfil] = useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => { cargarTodo(); }, []);

  async function cargarTodo() {
    try {
      const [s, g, h, r, p, en] = await Promise.all([
        api('/vecino/stats').catch(() => null),
        api('/vecino/guia').catch(() => null),
        api('/vecino/identificaciones').catch(() => ({ items: [] })),
        api('/vecino/retiros').catch(() => ({ items: [] })),
        api('/vecino/perfil').catch(() => null),
        api('/vecino/entregas').catch(() => ({ resumen: null, items: [] })),
      ]);
      if (s) setStats(s);
      if (g) setGuia(g);
      setHistorial(h.items ?? []);
      setRetiros(r.items ?? []);
      setEntregas(en ?? { resumen: null, items: [] });
      if (p) setPerfil({ telefono: p.telefono ?? '', dni: p.dni ?? '', direccion: p.direccion ?? '', ciudad: p.ciudad ?? '', provincia: p.provincia ?? '', fechaNacimiento: p.fechaNacimiento ? new Date(p.fechaNacimiento).toISOString().slice(0, 10) : '' });
    } catch {}
  }

  // ---- Identificar ----
  function onFoto(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    setFoto(file);
    setPreview(URL.createObjectURL(file));
    setResultado(null);
    setError(null);
  }

  async function analizar() {
    if (!foto) return;
    setAnalizando(true);
    setError(null);
    try {
      const fd = new FormData();
      fd.append('foto', foto);
      const data = await apiForm('/vecino/identificar', fd);
      setResultado(data);
      setStats((s) => s ? { ...s, identificaciones: s.identificaciones + 1, pesoKg: s.pesoKg + (data.pesoEstimadoKg ?? 0), co2Kg: s.co2Kg + (data.co2EvitadoKg ?? 0) } : s);
    } catch (err) { setError(err.message); } finally { setAnalizando(false); }
  }

  function limpiarFoto() {
    setFoto(null); setPreview(null); setResultado(null); setError(null);
    if (fileRef.current) fileRef.current.value = '';
  }

  // ---- Retiros ----
  function toggleMaterial(m) {
    setRetiroForm((f) => ({ ...f, materiales: f.materiales.includes(m) ? f.materiales.filter((x) => x !== m) : [...f.materiales, m] }));
  }

  async function crearRetiro(e) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      await api('/vecino/retiros', { method: 'POST', body: { ...retiroForm, pesoEstimadoKg: retiroForm.pesoEstimadoKg ? Number(retiroForm.pesoEstimadoKg) : undefined } });
      setRetiroForm({ direccion: '', ciudad: '', fechaPreferida: '', franjaHoraria: 'todo_el_dia', materiales: [], observaciones: '', pesoEstimadoKg: '' });
      setCreandoRetiro(false);
      const r = await api('/vecino/retiros');
      setRetiros(r.items ?? []);
      const s = await api('/vecino/stats');
      setStats(s);
    } catch (err) { setError(err.message); } finally { setLoading(false); }
  }

  async function cancelarRetiro(id) {
    if (!confirm('¿Cancelar este retiro?')) return;
    try { await api(`/vecino/retiros/${id}`, { method: 'DELETE' }); const r = await api('/vecino/retiros'); setRetiros(r.items ?? []); } catch {}
  }

  // ---- Perfil ----
  async function guardarPerfil(e) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      await api('/vecino/perfil', { method: 'PUT', body: perfil });
      setEditandoPerfil(false);
    } catch (err) { setError(err.message); } finally { setLoading(false); }
  }

  // ---- Certificado ----
  async function descargarCertificado() {
    try {
      const token = getToken();
      const res = await fetch(`${BASE}/api/vecino/certificado`, { headers: { Authorization: `Bearer ${token}` } });
      if (!res.ok) { const e = await res.json().catch(() => ({})); throw new Error(e.error ?? 'Error al generar certificado'); }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'certificado-reciclaje.pdf';
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) { setError(err.message); }
  }

  const nombre = user?.nombre?.split(' ')[0] || 'Vecino';

  // Styles
  const btn = { background: 'var(--verde, #0f766e)', color: '#fff', border: 'none', borderRadius: 8, padding: '10px 20px', cursor: 'pointer', fontWeight: 600, fontSize: 14 };
  const btnSec = { ...btn, background: '#fff', color: 'var(--verde, #0f766e)', border: '1px solid var(--borde, #e2e8ea)' };
  const card = { background: '#fff', borderRadius: 12, border: '1px solid var(--borde, #e2e8ea)', padding: 16 };
  const inp = { width: '100%', padding: '10px 12px', border: '1px solid var(--borde, #e2e8ea)', borderRadius: 8, fontSize: 14, boxSizing: 'border-box' };
  const lbl = { fontSize: 13, fontWeight: 600, color: 'var(--gris, #5f7177)', marginBottom: 2 };

  const TABS = [['inicio', 'Inicio'], ['entregas', 'Mis entregas'], ['identificar', 'Identificar'], ['historial', 'Historial'], ['retiros', 'Retiros'], ['perfil', 'Mi perfil']];

  return (
    <div style={{ minHeight: '100vh', background: 'var(--fondo, #f5f7f8)' }}>
      {/* Header */}
      <header style={{ background: 'var(--verde, #0f766e)', color: '#fff', padding: '16px 20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <span style={{ fontSize: 13, opacity: 0.8 }}>Gestión RSU</span>
          <h1 style={{ margin: 0, fontSize: 18, fontWeight: 600 }}>Hola, {nombre}</h1>
        </div>
        <button onClick={() => { logout(); navigate('/login', { replace: true }); }} style={{ background: 'rgba(255,255,255,0.15)', color: '#fff', border: 'none', borderRadius: 8, padding: '8px 14px', cursor: 'pointer', fontSize: 13 }}>Salir</button>
      </header>

      {/* Tabs */}
      <nav style={{ display: 'flex', gap: 0, background: '#fff', borderBottom: '1px solid var(--borde, #e2e8ea)', overflowX: 'auto' }}>
        {TABS.map(([k, label]) => (
          <button key={k} onClick={() => { setVista(k); setError(null); }} style={{ flex: '0 0 auto', padding: '12px 16px', border: 'none', borderBottom: vista === k ? '2px solid var(--verde, #0f766e)' : '2px solid transparent', background: 'none', fontWeight: vista === k ? 600 : 400, color: vista === k ? 'var(--verde, #0f766e)' : 'var(--gris, #5f7177)', cursor: 'pointer', fontSize: 14, whiteSpace: 'nowrap' }}>{label}</button>
        ))}
      </nav>

      <main style={{ maxWidth: 640, margin: '0 auto', padding: 16, display: 'flex', flexDirection: 'column', gap: 16 }}>
        {error && <p style={{ background: '#fef2f2', color: '#dc2626', padding: 12, borderRadius: 8, fontSize: 14, margin: 0 }}>{error}</p>}

        {/* ======== ENTREGAS EN PUNTOS DE ACOPIO ======== */}
        {vista === 'entregas' && (
          <>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 10 }}>
              {[
                [entregas.resumen?.puntosValidados ?? 0, 'Puntos'],
                [`${fmtKg(entregas.resumen?.kgValidados)} kg`, 'Kilos reales'],
                [entregas.resumen?.pendientes ?? 0, 'Pendientes'],
              ].map(([v, l]) => (
                <div key={l} style={{ ...card, textAlign: 'center', padding: 16 }}>
                  <div style={{ fontSize: 24, fontWeight: 700, color: 'var(--verde, #0f766e)' }}>{v}</div>
                  <div style={{ fontSize: 12, color: 'var(--gris)', marginTop: 4 }}>{l}</div>
                </div>
              ))}
            </div>
            {entregas.resumen?.pendientes > 0 && (
              <p style={{ margin: 0, fontSize: 13, color: 'var(--gris)' }}>Tenés unos {entregas.resumen.puntosEstimados} puntos en camino: se confirman con el peso real cuando la cooperativa pese el lote.</p>
            )}

            <div style={card}>
              <h3 style={{ margin: '0 0 6px', fontSize: 16 }}>Entregar en un punto</h3>
              <p style={{ margin: '0 0 10px', fontSize: 13, color: 'var(--gris)' }}>Escaneá el QR del club o comercio con la cámara del celular. Si no podés, escribí el código que figura debajo del QR.</p>
              <form onSubmit={(e) => { e.preventDefault(); const c = codigoPunto.trim().toLowerCase().split('/').pop(); if (c) navigate(`/entregar/${c}`); }} style={{ display: 'flex', gap: 8 }}>
                <input style={inp} value={codigoPunto} onChange={(e) => setCodigoPunto(e.target.value)} placeholder="Código del punto" />
                <button type="submit" style={btn}>Ir</button>
              </form>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {entregas.items.length === 0 && <p style={{ margin: 0, color: 'var(--gris)', fontSize: 14 }}>Todavía no registraste entregas.</p>}
              {entregas.items.map((e) => {
                const est = { pendiente: ['Pendiente de pesaje', '#fef3c7', '#92400e'], validada: ['Validada', '#dcfce7', '#166534'], rechazada: ['Rechazada', '#fee2e2', '#991b1b'] }[e.estado];
                return (
                  <div key={e._id} style={{ ...card, padding: 12, display: 'flex', justifyContent: 'space-between', gap: 10, alignItems: 'center' }}>
                    <div style={{ fontSize: 14 }}>
                      <strong>{e.punto}</strong>
                      <div style={{ fontSize: 12, color: 'var(--gris)' }}>{fmtFecha(e.fecha)}{e.lote ? ` · Lote ${e.lote}` : ''}</div>
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <span style={{ background: est[1], color: est[2], borderRadius: 999, padding: '2px 8px', fontSize: 12, fontWeight: 600, whiteSpace: 'nowrap' }}>{est[0]}</span>
                      {e.estado === 'validada' && <div style={{ fontSize: 13, marginTop: 4 }}>{fmtKg(e.kg)} kg · {e.puntos} pts</div>}
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}

        {/* ======== INICIO ======== */}
        {vista === 'inicio' && (
          <>
            {/* Stats cards */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 10 }}>
              {[
                [stats?.identificaciones ?? 0, 'Identificaciones'],
                [`${fmtKg(stats?.pesoKg)} kg`, 'Kg reciclables'],
                [`${fmtKg(stats?.co2Kg)} kg`, 'CO₂ evitado'],
              ].map(([v, l]) => (
                <div key={l} style={{ ...card, textAlign: 'center', padding: 16 }}>
                  <div style={{ fontSize: 24, fontWeight: 700, color: 'var(--verde, #0f766e)' }}>{v}</div>
                  <div style={{ fontSize: 12, color: 'var(--gris)', marginTop: 4 }}>{l}</div>
                </div>
              ))}
            </div>

            {/* Retiros stats */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
              <div style={{ ...card, textAlign: 'center', padding: 16 }}>
                <div style={{ fontSize: 24, fontWeight: 700, color: 'var(--verde)' }}>{stats?.retiros ?? 0}</div>
                <div style={{ fontSize: 12, color: 'var(--gris)', marginTop: 4 }}>Retiros solicitados</div>
              </div>
              <div style={{ ...card, textAlign: 'center', padding: 16 }}>
                <div style={{ fontSize: 24, fontWeight: 700, color: 'var(--verde)' }}>{stats?.retirosCompletados ?? 0}</div>
                <div style={{ fontSize: 12, color: 'var(--gris)', marginTop: 4 }}>Retiros completados</div>
              </div>
            </div>

            {/* Quick actions */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
              <button onClick={() => setVista('identificar')} style={{ ...btn, padding: 20, fontSize: 15, borderRadius: 12, display: 'flex', flexDirection: 'column', gap: 4, alignItems: 'center' }}>
                <span style={{ fontSize: 24 }}>📷</span>
                Identificar residuos
              </button>
              <button onClick={() => { setVista('retiros'); setCreandoRetiro(true); }} style={{ ...btnSec, padding: 20, fontSize: 15, borderRadius: 12, display: 'flex', flexDirection: 'column', gap: 4, alignItems: 'center' }}>
                <span style={{ fontSize: 24 }}>🚛</span>
                Solicitar retiro
              </button>
            </div>

            {/* Certificado */}
            {(stats?.identificaciones ?? 0) > 0 && (
              <div style={{ ...card, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
                <div>
                  <b style={{ fontSize: 15 }}>Tu certificado de reciclaje</b>
                  <p style={{ margin: '4px 0 0', fontSize: 13, color: 'var(--gris)' }}>Descargá un PDF con tu impacto ambiental</p>
                </div>
                <button onClick={descargarCertificado} style={{ ...btn, fontSize: 13 }}>Descargar PDF</button>
              </div>
            )}

            {/* Guía preview */}
            <div style={{ ...card, cursor: 'pointer' }} onClick={() => setVista('guia')}>
              <b>♻️ Guía de reciclaje</b>
              <p style={{ margin: '4px 0 0', fontSize: 13, color: 'var(--gris)' }}>Consultá dónde va cada tipo de residuo</p>
            </div>
          </>
        )}

        {/* ======== IDENTIFICAR ======== */}
        {vista === 'identificar' && (
          <>
            {!preview && (
              <div style={{ border: '2px dashed var(--borde, #e2e8ea)', borderRadius: 12, padding: 32, textAlign: 'center', background: '#fff' }}>
                <p style={{ fontSize: 15, marginBottom: 12 }}>Sacale una foto a tus residuos</p>
                <label style={{ display: 'inline-block', ...btn, padding: '12px 24px', cursor: 'pointer' }}>
                  Abrir cámara
                  <input ref={fileRef} type="file" accept="image/*" capture="environment" onChange={onFoto} style={{ display: 'none' }} />
                </label>
                <p style={{ fontSize: 12, color: 'var(--gris, #5f7177)', marginTop: 8 }}>También podés elegir una foto de la galería</p>
              </div>
            )}

            {preview && (
              <div style={{ ...card, overflow: 'hidden', padding: 0 }}>
                <img src={preview} alt="Foto" style={{ width: '100%', maxHeight: 300, objectFit: 'cover' }} />
                <div style={{ padding: 16, display: 'flex', gap: 8 }}>
                  {!resultado && (
                    <>
                      <button onClick={analizar} disabled={analizando} style={{ flex: 1, ...btn }}>{analizando ? 'Analizando…' : 'Identificar residuos'}</button>
                      <button onClick={limpiarFoto} style={btnSec}>✕</button>
                    </>
                  )}
                  {resultado && <button onClick={limpiarFoto} style={{ flex: 1, ...btn }}>Nueva foto</button>}
                </div>
              </div>
            )}

            {resultado && (
              <div style={{ ...card, display: 'flex', flexDirection: 'column', gap: 12 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <h3 style={{ margin: 0, fontSize: 16 }}>Resultado del análisis</h3>
                  <span style={{ fontSize: 13, color: 'var(--gris)' }}>~{fmtKg(resultado.pesoEstimadoKg)} kg | CO₂ ~{fmtKg(resultado.co2EvitadoKg)} kg</span>
                </div>
                {resultado.items?.map((it, i) => {
                  const contenedor = it.contenedor || it.guia?.contenedor;
                  const colorCont = CONTENEDOR_COLOR[contenedor] || '#374151';
                  return (
                    <div key={i} style={{ padding: 12, borderRadius: 10, background: '#fff', border: '1px solid var(--borde, #e2e8ea)', display: 'flex', flexDirection: 'column', gap: 8 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <b style={{ fontSize: 15 }}>{it.tipo || it.material}</b>
                        <div style={{ display: 'flex', gap: 4 }}>
                          {it.peligroso && <span style={{ fontSize: 12, padding: '2px 8px', borderRadius: 20, background: '#fef2f2', color: '#991b1b' }}>Peligroso</span>}
                          <span style={{ fontSize: 12, padding: '2px 8px', borderRadius: 20, background: it.reciclable ? '#dcfce7' : '#fef2f2', color: it.reciclable ? '#166534' : '#991b1b' }}>
                            {it.reciclable ? 'Reciclable' : 'No reciclable'}
                          </span>
                        </div>
                      </div>

                      {/* Contenedor */}
                      {contenedor && (
                        <div style={{ padding: 10, borderRadius: 8, background: colorCont + '12', border: `1px solid ${colorCont}30`, display: 'flex', alignItems: 'center', gap: 10 }}>
                          <div style={{ width: 36, height: 36, borderRadius: 8, background: colorCont, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontSize: 16, flexShrink: 0 }}>🗑️</div>
                          <div>
                            <b style={{ fontSize: 14, color: colorCont }}>{contenedor}</b>
                            {it.consejo && <p style={{ margin: '2px 0 0', fontSize: 13, color: '#374151' }}>{it.consejo}</p>}
                            {!it.consejo && it.guia?.instruccion && <p style={{ margin: '2px 0 0', fontSize: 13, color: '#374151' }}>{it.guia.instruccion}</p>}
                          </div>
                        </div>
                      )}

                      {/* Reutilización */}
                      {it.reutilizacion && (
                        <div style={{ padding: 10, borderRadius: 8, background: '#fef9c3', border: '1px solid #fde047', display: 'flex', alignItems: 'flex-start', gap: 8 }}>
                          <span style={{ fontSize: 16, flexShrink: 0 }}>💡</span>
                          <div>
                            <b style={{ fontSize: 13, color: '#854d0e' }}>Idea de reutilización</b>
                            <p style={{ margin: '2px 0 0', fontSize: 13, color: '#713f12' }}>{it.reutilizacion}</p>
                          </div>
                        </div>
                      )}

                      {/* Info adicional */}
                      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', fontSize: 12, color: 'var(--gris)' }}>
                        {it.material && <span>Material: {it.material}</span>}
                        {it.cantidad_estimada && <span>· Cant: {it.cantidad_estimada}</span>}
                        {it.estado && <span>· Estado: {it.estado}</span>}
                      </div>
                    </div>
                  );
                })}
                {resultado.observaciones && <p style={{ fontSize: 13, color: 'var(--gris)', margin: 0 }}>{resultado.observaciones}</p>}
                {resultado.recomendacion && (
                  <div style={{ padding: 10, borderRadius: 8, background: '#f0fdf4', border: '1px solid #bbf7d0' }}>
                    <span style={{ fontSize: 13 }}>💡 {resultado.recomendacion}</span>
                  </div>
                )}
              </div>
            )}
          </>
        )}

        {/* ======== HISTORIAL ======== */}
        {vista === 'historial' && (
          <>
            <h3 style={{ margin: 0 }}>Historial de identificaciones</h3>
            {historial.length === 0 && <p style={{ color: 'var(--gris)', fontSize: 14 }}>Todavía no identificaste residuos. Sacale una foto desde la pestaña "Identificar".</p>}
            {historial.map((h) => (
              <div key={h._id} style={{ ...card, display: 'flex', flexDirection: 'column', gap: 8 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: 13, color: 'var(--gris)' }}>{fmtFecha(h.createdAt)}</span>
                  <div style={{ display: 'flex', gap: 6 }}>
                    <span style={{ background: '#dcfce7', color: '#166534', padding: '2px 8px', borderRadius: 20, fontSize: 12, fontWeight: 600 }}>~{fmtKg(h.pesoEstimadoKg)} kg</span>
                    <span style={{ background: '#dbeafe', color: '#1e40af', padding: '2px 8px', borderRadius: 20, fontSize: 12, fontWeight: 600 }}>CO₂ ~{fmtKg(h.co2EvitadoKg)} kg</span>
                  </div>
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                  {h.items?.map((it, i) => (
                    <span key={i} style={{ background: it.reciclable ? '#f0fdf4' : '#fef2f2', color: it.reciclable ? '#166534' : '#991b1b', padding: '4px 10px', borderRadius: 20, fontSize: 13 }}>
                      {it.tipo || it.material}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </>
        )}

        {/* ======== RETIROS ======== */}
        {vista === 'retiros' && (
          <>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 style={{ margin: 0 }}>Retiros de reciclables</h3>
              {!creandoRetiro && <button onClick={() => setCreandoRetiro(true)} style={btn}>+ Solicitar retiro</button>}
            </div>

            {creandoRetiro && (
              <form onSubmit={crearRetiro} style={{ ...card, display: 'flex', flexDirection: 'column', gap: 12 }}>
                <h4 style={{ margin: 0 }}>Nuevo retiro</h4>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                  <label style={lbl}>Dirección *</label>
                  <input value={retiroForm.direccion} onChange={(e) => setRetiroForm({ ...retiroForm, direccion: e.target.value })} style={inp} placeholder="Calle y número" required />
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                    <label style={lbl}>Ciudad</label>
                    <input value={retiroForm.ciudad} onChange={(e) => setRetiroForm({ ...retiroForm, ciudad: e.target.value })} style={inp} />
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                    <label style={lbl}>Fecha preferida</label>
                    <input type="date" value={retiroForm.fechaPreferida} onChange={(e) => setRetiroForm({ ...retiroForm, fechaPreferida: e.target.value })} style={inp} />
                  </div>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                  <label style={lbl}>Franja horaria</label>
                  <div style={{ display: 'flex', gap: 8 }}>
                    {Object.entries(FRANJA).map(([k, l]) => (
                      <button key={k} type="button" onClick={() => setRetiroForm({ ...retiroForm, franjaHoraria: k })} style={{ ...retiroForm.franjaHoraria === k ? btn : btnSec, flex: 1, fontSize: 13, padding: '8px 4px' }}>{l}</button>
                    ))}
                  </div>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                  <label style={lbl}>¿Qué materiales tenés?</label>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                    {MATERIALES_RETIRO.map((m) => (
                      <button key={m} type="button" onClick={() => toggleMaterial(m)} style={{ padding: '6px 12px', borderRadius: 20, border: '1px solid var(--borde)', background: retiroForm.materiales.includes(m) ? 'var(--verde)' : '#fff', color: retiroForm.materiales.includes(m) ? '#fff' : 'var(--gris)', cursor: 'pointer', fontSize: 13 }}>{m}</button>
                    ))}
                  </div>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                    <label style={lbl}>Peso estimado (kg)</label>
                    <input type="number" step="0.5" min="0" value={retiroForm.pesoEstimadoKg} onChange={(e) => setRetiroForm({ ...retiroForm, pesoEstimadoKg: e.target.value })} style={inp} />
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                    <label style={lbl}>Observaciones</label>
                    <input value={retiroForm.observaciones} onChange={(e) => setRetiroForm({ ...retiroForm, observaciones: e.target.value })} style={inp} placeholder="Timbre, piso, etc." />
                  </div>
                </div>
                <div style={{ display: 'flex', gap: 8 }}>
                  <button type="submit" disabled={loading} style={btn}>{loading ? 'Enviando…' : 'Solicitar retiro'}</button>
                  <button type="button" onClick={() => setCreandoRetiro(false)} style={btnSec}>Cancelar</button>
                </div>
              </form>
            )}

            {retiros.length === 0 && !creandoRetiro && <p style={{ color: 'var(--gris)', fontSize: 14 }}>No tenés retiros solicitados.</p>}
            {retiros.map((r) => {
              const est = ESTADO_RETIRO[r.estado] ?? ESTADO_RETIRO.pendiente;
              return (
                <div key={r._id} style={{ ...card, display: 'flex', flexDirection: 'column', gap: 8 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <b>{r.direccion}</b>
                    <span style={{ padding: '3px 10px', borderRadius: 20, fontSize: 12, fontWeight: 600, background: est.bg, color: est.color }}>{est.label}</span>
                  </div>
                  <div style={{ fontSize: 13, color: 'var(--gris)' }}>
                    {r.ciudad && <span>{r.ciudad} · </span>}
                    {r.fechaPreferida && <span>{fmtFecha(r.fechaPreferida)} · </span>}
                    <span>{FRANJA[r.franjaHoraria] ?? r.franjaHoraria}</span>
                    {r.pesoEstimadoKg > 0 && <span> · ~{fmtKg(r.pesoEstimadoKg)} kg</span>}
                  </div>
                  {r.materiales?.length > 0 && (
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                      {r.materiales.map((m) => <span key={m} style={{ background: '#f0fdf4', padding: '2px 8px', borderRadius: 12, fontSize: 12, color: '#166534' }}>{m}</span>)}
                    </div>
                  )}
                  {r.estado === 'pendiente' && (
                    <button onClick={() => cancelarRetiro(r._id)} style={{ ...btnSec, alignSelf: 'flex-start', fontSize: 13, padding: '6px 12px', color: '#dc2626' }}>Cancelar</button>
                  )}
                </div>
              );
            })}
          </>
        )}

        {/* ======== MI PERFIL ======== */}
        {vista === 'perfil' && (
          <>
            <div style={{ ...card, display: 'flex', alignItems: 'center', gap: 16 }}>
              <div style={{ width: 56, height: 56, borderRadius: '50%', background: 'var(--verde)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontSize: 24, fontWeight: 700 }}>
                {(user?.nombre ?? 'V')[0].toUpperCase()}
              </div>
              <div>
                <b style={{ fontSize: 18 }}>{user?.nombre ?? 'Vecino'}</b>
                <p style={{ margin: 0, fontSize: 13, color: 'var(--gris)' }}>Vecino · Miembro desde {fmtFecha(user?.createdAt ?? new Date())}</p>
              </div>
            </div>

            <form onSubmit={guardarPerfil} style={{ ...card, display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <h4 style={{ margin: 0 }}>Información personal</h4>
                {!editandoPerfil && <button type="button" onClick={() => setEditandoPerfil(true)} style={{ ...btnSec, fontSize: 13, padding: '6px 14px' }}>Editar</button>}
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                {[
                  ['DNI', 'dni'], ['Teléfono', 'telefono'], ['Dirección', 'direccion'], ['Ciudad', 'ciudad'], ['Provincia', 'provincia'], ['Fecha de nacimiento', 'fechaNacimiento'],
                ].map(([label, key]) => (
                  <div key={key} style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                    <label style={lbl}>{label}</label>
                    {editandoPerfil ? (
                      <input type={key === 'fechaNacimiento' ? 'date' : 'text'} value={perfil[key]} onChange={(e) => setPerfil({ ...perfil, [key]: e.target.value })} style={inp} />
                    ) : (
                      <span style={{ padding: '10px 12px', background: 'var(--fondo)', borderRadius: 8, fontSize: 14, minHeight: 20 }}>{perfil[key] || '-'}</span>
                    )}
                  </div>
                ))}
              </div>
              {editandoPerfil && (
                <div style={{ display: 'flex', gap: 8 }}>
                  <button type="submit" disabled={loading} style={btn}>{loading ? 'Guardando…' : 'Guardar'}</button>
                  <button type="button" onClick={() => setEditandoPerfil(false)} style={btnSec}>Cancelar</button>
                </div>
              )}
            </form>

            {/* Certificado */}
            {(stats?.identificaciones ?? 0) > 0 && (
              <div style={{ ...card, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
                <div>
                  <b>Certificado de reciclaje</b>
                  <p style={{ margin: '4px 0 0', fontSize: 13, color: 'var(--gris)' }}>{stats.identificaciones} identificaciones · {fmtKg(stats.pesoKg)} kg · CO₂ {fmtKg(stats.co2Kg)} kg</p>
                </div>
                <button onClick={descargarCertificado} style={btn}>Descargar PDF</button>
              </div>
            )}
          </>
        )}

        {/* ======== GUÍA ======== */}
        {vista === 'guia' && (
          <>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 style={{ margin: 0 }}>Guía de reciclaje</h3>
              <button onClick={() => setVista('inicio')} style={{ ...btnSec, fontSize: 13, padding: '6px 14px' }}>Volver</button>
            </div>
            <p style={{ fontSize: 14, color: 'var(--gris)', margin: 0 }}>Referencia rápida para saber dónde va cada tipo de residuo.</p>
            {guia && Object.entries(guia).map(([tipo, info]) => (
              <div key={tipo} style={{ ...card, display: 'flex', flexDirection: 'column', gap: 4 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <b style={{ fontSize: 15, textTransform: 'capitalize' }}>{tipo}</b>
                  <span style={{ fontSize: 12, padding: '2px 10px', borderRadius: 20, fontWeight: 600, color: '#fff', background: CONTENEDOR_COLOR[info.contenedor] || '#374151' }}>{info.contenedor}</span>
                </div>
                <p style={{ margin: 0, fontSize: 13, color: 'var(--gris)' }}>{info.instruccion}</p>
              </div>
            ))}
          </>
        )}
      </main>
    </div>
  );
}
