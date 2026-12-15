import { useState, useEffect } from 'react';
import GuiaReciclaje from './publico/GuiaReciclaje.jsx';
import MapaVecino from './vecino/MapaVecino.jsx';
import { useNavigate } from 'react-router-dom';
import { api, getUser, getToken, logout } from '../api.js';
import InicioVecino from './vecino/InicioVecino.jsx';
import BeneficiosVecino from './vecino/BeneficiosVecino.jsx';
import FichaComercio from './vecino/FichaComercio.jsx';
import BajaCuenta from './vecino/BajaCuenta.jsx';
import { useUbicacion } from './vecino/cercania.js';

const BASE = import.meta.env.VITE_API_URL || '';

const fmtKg = (n) => Number(n || 0).toLocaleString('es-AR', { maximumFractionDigits: 1 });
const fmtFecha = (d) => d ? new Date(d).toLocaleDateString('es-AR') : '-';

export default function Vecino() {
  const navigate = useNavigate();
  const user = getUser();

  const [vista, setVista] = useState(() => (new URLSearchParams(window.location.search).get('vista') === 'beneficios' ? 'beneficios' : 'entregas'));
  const [beneficios, setBeneficios] = useState(null);
  const recargarBeneficios = () => api('/vecino/beneficios').then(setBeneficios).catch(() => {});
  const [ficha, setFicha] = useState(null);
  const [generandoCanje, setGenerandoCanje] = useState(false);
  const ubicacion = useUbicacion();
  async function canjearDesdeFicha(c) {
    setGenerandoCanje(true);
    try {
      await api('/vecino/canjes', { method: 'POST', body: { comercio: c.id } });
      await recargarBeneficios();
      setFicha(null); setVista('beneficios'); window.scrollTo(0, 0);
    } catch (e) { setFicha(null); setError(e.message); } finally { setGenerandoCanje(false); }
  }
  const [stats, setStats] = useState(null);
  // Entregas en puntos de acopio
  const [entregas, setEntregas] = useState({ resumen: null, items: [] });
  
  // Perfil
  const [perfil, setPerfil] = useState({ telefono: '', dni: '', direccion: '', ciudad: '', provincia: '', fechaNacimiento: '' });
  const [editandoPerfil, setEditandoPerfil] = useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => { cargarTodo(); }, []);

  async function cargarTodo() {
    try {
      const [s, p, en] = await Promise.all([
        api('/vecino/stats').catch(() => null),
        api('/vecino/perfil').catch(() => null),
        api('/vecino/entregas').catch(() => ({ resumen: null, items: [] })),
        recargarBeneficios(),
      ]);
      if (s) setStats(s);
      setEntregas(en ?? { resumen: null, items: [] });
      if (p) setPerfil({ telefono: p.telefono ?? '', dni: p.dni ?? '', direccion: p.direccion ?? '', ciudad: p.ciudad ?? '', provincia: p.provincia ?? '', fechaNacimiento: p.fechaNacimiento ? new Date(p.fechaNacimiento).toISOString().slice(0, 10) : '' });
    } catch {}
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

  // Tres cosas que hace el vecino: entregar, canjear y saber dónde va algo (más su cuenta)
  const TABS = [['entregas', 'Inicio', '🏠'], ['beneficios', 'Beneficios', '🎁'], ['mapa', 'Mapa', '🗺️'], ['identificar', '¿Dónde va?', '♻️'], ['perfil', 'Cuenta', '👤']];
  const irA = (k) => { setVista(k); setError(null); if (k === 'beneficios') recargarBeneficios(); window.scrollTo(0, 0); };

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


      {/* Barra de navegación abajo, a mano del pulgar */}
      <nav aria-label="Secciones" style={{ position: 'fixed', left: 0, right: 0, bottom: 'calc(10px + env(safe-area-inset-bottom))', zIndex: 40, display: 'flex', justifyContent: 'center', pointerEvents: 'none' }}>
        <div style={{ pointerEvents: 'auto', display: 'flex', gap: 2, background: 'rgba(255,255,255,0.97)', borderRadius: 99, padding: 5, boxShadow: '0 8px 28px rgba(15,40,38,0.18)', border: '1px solid var(--borde, #e2e8ea)', maxWidth: 'calc(100vw - 16px)' }}>
          {TABS.map(([k, label, icono]) => {
            const activo = vista === k;
            return (
              <button key={k} type="button" onClick={() => irA(k)} aria-current={activo ? 'page' : undefined}
                style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 1, minWidth: 0, minHeight: 50, padding: '4px clamp(6px, 2.4vw, 14px)', border: 0, borderRadius: 99, cursor: 'pointer', background: activo ? '#0b4f49' : 'transparent', color: activo ? '#fff' : 'var(--gris, #5f7177)' }}>
                <span aria-hidden="true" style={{ fontSize: 19, lineHeight: 1 }}>{icono}</span>
                <span style={{ fontSize: 'clamp(10px, 2.9vw, 12px)', fontWeight: activo ? 700 : 500, whiteSpace: 'nowrap' }}>{label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {ficha && <FichaComercio c={ficha} saldo={beneficios?.saldo} pos={ubicacion.pos} generando={generandoCanje} onCanjear={canjearDesdeFicha} onCerrar={() => setFicha(null)} />}

      <main style={{ maxWidth: 640, margin: '0 auto', padding: '16px 16px calc(100px + env(safe-area-inset-bottom))', display: 'flex', flexDirection: 'column', gap: 16 }}>
        {error && <p style={{ background: '#fef2f2', color: '#dc2626', padding: 12, borderRadius: 8, fontSize: 14, margin: 0 }}>{error}</p>}

        {/* ======== INICIO: puntos, entregar y a dónde fue cada entrega ======== */}
        {vista === 'entregas' && <InicioVecino entregas={entregas} beneficios={beneficios} irABeneficios={() => setVista('beneficios')} irADondeVa={() => irA('identificar')} irAMapa={() => irA('mapa')} onAbrirComercio={setFicha} ubicacion={ubicacion} />}

        {/* ======== BENEFICIOS Y CANJE ======== */}
        {vista === 'beneficios' && <BeneficiosVecino beneficios={beneficios} recargar={recargarBeneficios} onAbrirComercio={setFicha} />}

        {/* ======== ¿DÓNDE VA? (guía) ======== */}
        {vista === 'mapa' && <MapaVecino />}
        {vista === 'identificar' && <GuiaReciclaje enApp />}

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
            <p style={{ margin: '8px 0 0', fontSize: 13, color: 'var(--gris, #5f7177)' }}><a href="/terminos" target="_blank" rel="noreferrer">Términos y condiciones</a> · <a href="/privacidad" target="_blank" rel="noreferrer">Política de privacidad</a></p>
            <BajaCuenta alSalir={() => navigate('/', { replace: true })} />
          </>
        )}

        {/* ======== GUÍA ======== */}
      </main>
    </div>
  );
}
