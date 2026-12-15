// "Sumá tu comercio": el comercio se postula solo. Queda pendiente hasta que la plataforma lo aprueba.
import { lazy, Suspense, useState } from 'react';
import { Link } from 'react-router-dom';
import Marco, { BASE } from './Marco.jsx';
import CalculadoraPuntos from '../../components/CalculadoraPuntos.jsx';

const SelectorUbicacion = lazy(() => import('../../components/SelectorUbicacion.jsx'));

const RUBRO = {
  almacen: 'Almacén', verduleria: 'Verdulería', panaderia: 'Panadería', carniceria: 'Carnicería', dietetica: 'Dietética',
  farmacia: 'Farmacia', cafe_bar: 'Café / bar', restaurante: 'Restaurante', indumentaria: 'Indumentaria', libreria: 'Librería',
  ferreteria: 'Ferretería', servicios: 'Servicios', otro: 'Otro',
};

// Achica la imagen a 256px de lado y la pasa a JPEG liviano, para guardarla junto al comercio.
async function achicar(file) {
  const img = await createImageBitmap(file);
  const lado = 256;
  const k = Math.min(1, lado / Math.max(img.width, img.height));
  const c = document.createElement('canvas');
  c.width = Math.round(img.width * k);
  c.height = Math.round(img.height * k);
  const cx = c.getContext('2d');
  cx.fillStyle = '#fff';
  cx.fillRect(0, 0, c.width, c.height);
  cx.drawImage(img, 0, 0, c.width, c.height);
  return c.toDataURL('image/jpeg', 0.82);
}

const grid = { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 14 };
const label = { display: 'flex', flexDirection: 'column', gap: 6, fontWeight: 600, fontSize: 15 };
const ayuda = { fontWeight: 400, fontSize: 13, color: 'var(--gris, #5f7177)' };

export default function SumarComercio() {
  const [f, setF] = useState({
    nombre: '', rubro: 'otro', direccion: '', horario: '', lat: null, lng: null, beneficio: '', puntos: 300, condiciones: '',
    instagram: '', web: '', whatsappClientes: '', logo: null, responsable: '', whatsapp: '', emailContacto: '', sitio: '', acepta: false,
  });
  const [err, setErr] = useState(null);
  const [enviando, setEnviando] = useState(false);
  const [listo, setListo] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  async function elegirLogo(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    try { const logo = await achicar(file); setF((x) => ({ ...x, logo })); } catch { setErr('No pudimos leer esa imagen. Probá con otra.'); }
  }

  async function enviar(e) {
    e.preventDefault();
    setErr(null);
    setEnviando(true);
    try {
      const r = await fetch(`${BASE}/api/public/comercios/solicitud`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...f, acepta: undefined, puntos: Number(f.puntos), instagram: f.instagram.replace(/^@/, '') }),
      });
      if (!r.ok) {
        const d = await r.json().catch(() => ({}));
        throw new Error(d.details?.[0]?.message || d.error || 'No pudimos enviar la solicitud. Revisá los datos.');
      }
      setListo(true);
      window.scrollTo(0, 0);
    } catch (x) { setErr(x.message); } finally { setEnviando(false); }
  }

  if (listo) {
    return (
      <Marco titulo="Sumá tu comercio">
        <div className="card" style={{ padding: 28, maxWidth: 620, margin: '20px auto', textAlign: 'center' }}>
          <div style={{ fontSize: 48 }}>🎉</div>
          <h1 style={{ fontSize: 28, margin: '8px 0' }}>¡Recibimos tu solicitud!</h1>
          <p style={{ fontSize: 17, lineHeight: 1.5 }}>La revisamos y te escribimos por WhatsApp para confirmar el beneficio. Cuando esté aprobada, tu comercio aparece en la app y te mandamos el link de caja para validar los canjes.</p>
          <Link to="/" className="primary button">Volver al inicio</Link>
        </div>
      </Marco>
    );
  }

  return (
    <Marco titulo="Sumá tu comercio" descripcion="Ofrecé un beneficio a los vecinos de Paraná que reciclan y recibí clientes del barrio. Es gratis.">
      <h1 style={{ margin: '0 0 8px', fontSize: 'clamp(28px, 5vw, 42px)' }}>Sumá tu comercio</h1>
      <p style={{ margin: '0 0 24px', maxWidth: 680, fontSize: 17, lineHeight: 1.5 }}>Ofrecé un beneficio a los vecinos que reciclan y recibí clientes del barrio. Es gratis: vos elegís qué das y cuántos canjes por mes. Revisamos cada solicitud antes de publicarla.</p>

      <form onSubmit={enviar} style={{ display: 'flex', flexDirection: 'column', gap: 22, maxWidth: 860 }}>
        <section className="card" style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 14 }}>
          <h2 style={{ margin: 0, fontSize: 20 }}>Tu comercio</h2>
          <div style={grid}>
            <label style={label}>Nombre del comercio<input value={f.nombre} onChange={set('nombre')} required /></label>
            <label style={label}>Rubro<select value={f.rubro} onChange={set('rubro')}>{Object.entries(RUBRO).map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></label>
            <label style={label}>Dirección<input value={f.direccion} onChange={set('direccion')} placeholder="San Martín 650" required /></label>
            <label style={label}>Horario<input value={f.horario} onChange={set('horario')} placeholder="Lun a sáb de 9 a 20" /></label>
          </div>
          <div>
            <p style={{ ...label, margin: '0 0 6px' }}>Ubicación en el mapa <span style={ayuda}>Buscá la dirección o tocá el mapa donde está el local.</span></p>
            <Suspense fallback={<p className="muted">Cargando mapa…</p>}>
              <SelectorUbicacion lat={f.lat} lng={f.lng} direccion={f.direccion} ciudad="Paraná" onCambio={(u) => setF((x) => ({ ...x, ...u }))} />
            </Suspense>
          </div>
          <label style={label}>Logo o foto del local <span style={ayuda}>Opcional. Se muestra en la app junto a tu beneficio.</span>
            <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
              {f.logo && <img src={f.logo} alt="Logo elegido" style={{ width: 72, height: 72, objectFit: 'cover', borderRadius: 12, border: '1px solid #e2e8ea' }} />}
              <input type="file" accept="image/*" onChange={elegirLogo} />
            </div>
          </label>
        </section>

        <section className="card" style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 14 }}>
          <h2 style={{ margin: 0, fontSize: 20 }}>El beneficio</h2>
          <div style={grid}>
            <label style={label}>¿Qué ofrecés?<input value={f.beneficio} onChange={set('beneficio')} required placeholder="10% de descuento, un café, envío gratis" /></label>
            <label style={label}>Puntos que cuesta <span style={ayuda}>Elegí un nivel o escribí el número.</span><input type="number" min="50" max="20000" value={f.puntos} onChange={set('puntos')} required /></label>
          </div>
          <CalculadoraPuntos puntos={f.puntos} onElegir={(puntos) => setF((x) => ({ ...x, puntos }))} />
          <label style={label}>Condiciones <span style={ayuda}>Opcional.</span><input value={f.condiciones} onChange={set('condiciones')} placeholder="No acumulable. Compra mínima $10.000" /></label>
        </section>

        <section className="card" style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 14 }}>
          <h2 style={{ margin: 0, fontSize: 20 }}>Dónde ver tus productos</h2>
          <p style={{ ...ayuda, margin: 0, fontSize: 14 }}>Los vecinos van a ver botones para entrar a tu Instagram, tu web o escribirte. Completá los que tengas.</p>
          <div style={grid}>
            <label style={label}>Instagram<input value={f.instagram} onChange={set('instagram')} placeholder="@tucomercio" /></label>
            <label style={label}>Web o tienda online<input value={f.web} onChange={set('web')} placeholder="https://..." /></label>
            <label style={label}>WhatsApp para clientes<input type="tel" value={f.whatsappClientes} onChange={set('whatsappClientes')} placeholder="343 4123456" /></label>
          </div>
        </section>

        <section className="card" style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 14 }}>
          <h2 style={{ margin: 0, fontSize: 20 }}>Contacto</h2>
          <p style={{ ...ayuda, margin: 0, fontSize: 14 }}>No se publica. Lo usamos para confirmar tu solicitud y mandarte el link de caja.</p>
          <div style={grid}>
            <label style={label}>Tu nombre<input value={f.responsable} onChange={set('responsable')} required /></label>
            <label style={label}>WhatsApp<input type="tel" value={f.whatsapp} onChange={set('whatsapp')} required placeholder="343 4123456" /></label>
            <label style={label}>Email <span style={ayuda}>Opcional.</span><input type="email" value={f.emailContacto} onChange={set('emailContacto')} /></label>
          </div>
          <input tabIndex={-1} autoComplete="off" aria-hidden="true" value={f.sitio} onChange={set('sitio')} style={{ position: 'absolute', left: -9999, width: 1, height: 1, opacity: 0 }} />
        </section>

        <label style={{ display: 'flex', flexDirection: 'row', gap: 10, alignItems: 'flex-start', fontSize: 15, lineHeight: 1.45 }}>
          <input type="checkbox" checked={f.acepta} onChange={(e) => setF({ ...f, acepta: e.target.checked })} required style={{ marginTop: 3, width: 20, height: 20, flexShrink: 0 }} />
          <span>Acepto los <Link to="/terminos" target="_blank">Términos y condiciones</Link> y la <Link to="/privacidad" target="_blank">Política de privacidad</Link>. Declaro que la información de mi comercio es verdadera y me comprometo a entregar el beneficio a quien presente un código válido.</span>
        </label>
        {err && <p role="alert" style={{ margin: 0, background: '#fef2f2', color: '#b91c1c', padding: 12, borderRadius: 10 }}>{err}</p>}
        <button type="submit" className="primary button" disabled={enviando} style={{ fontSize: 18, padding: '14px 26px', alignSelf: 'flex-start' }}>{enviando ? 'Enviando…' : 'Enviar solicitud'}</button>
      </form>
    </Marco>
  );
}
