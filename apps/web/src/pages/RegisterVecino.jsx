import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api, setToken, setUser } from '../api.js';

// Solo se vuelve a páginas propias conocidas (QR de un lugar de entrega)
const volverSeguro = (v) => (/^\/entregar\/[a-z0-9]+$/.test(v ?? '') ? v : null);

const PROVINCIAS = [
  'Buenos Aires', 'CABA', 'Catamarca', 'Chaco', 'Chubut', 'Córdoba', 'Corrientes',
  'Entre Ríos', 'Formosa', 'Jujuy', 'La Pampa', 'La Rioja', 'Mendoza', 'Misiones',
  'Neuquén', 'Río Negro', 'Salta', 'San Juan', 'San Luis', 'Santa Cruz', 'Santa Fe',
  'Santiago del Estero', 'Tierra del Fuego', 'Tucumán',
];

export default function RegisterVecino() {
  const navigate = useNavigate();
  const [f, setF] = useState({ nombre: '', email: '', password: '', confirm: '', provincia: '', municipio: '', acepta: false, emails: false });
  const [showPwd, setShowPwd] = useState(false);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);

  const passwordOk = f.password.length >= 8;
  const coinciden = f.password === f.confirm;
  const formOk = f.nombre.trim() && f.email && f.provincia && passwordOk && coinciden && f.acepta;

  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  async function onSubmit(e) {
    e.preventDefault();
    setError(null);
    if (!coinciden) return setError('Las contraseñas no coinciden');
    setLoading(true);
    try {
      const { token, user } = await api('/auth/register-vecino', {
        method: 'POST',
        body: {
          nombre: f.nombre.trim(),
          email: f.email,
          password: f.password,
          provincia: f.provincia,
          aceptaTerminos: f.acepta,
          aceptaEmails: f.emails,
          ...(f.municipio.trim() && { municipio: f.municipio.trim() }),
        },
      });
      setToken(token);
      setUser(user);
      navigate(volverSeguro(new URLSearchParams(window.location.search).get('volver')) ?? '/vecino', { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="login-pant">
      <section className="login-hero">
        <span className="eyebrow">Gestión RSU</span>
        <h1>Sumate como vecino</h1>
        <p>Gratis. Separá en casa, llevalo a un lugar de entrega del barrio y mirá a dónde va.</p>
        <ul>
          <li>Registrá tus entregas escaneando el QR del punto</li>
          <li>Mirá los kilos reales que pesó la cooperativa</li>
          <li>Sumá puntos para comercios adheridos y para tu club</li>
          <li>¿No sabés dónde va algo? Buscalo en la guía ¿Dónde va?</li>
        </ul>
      </section>
      <div className="login-form-col">
        <form className="card login" onSubmit={onSubmit}>
          <h2>Crear cuenta vecino</h2>
          <p className="muted">Solo te pedimos lo necesario para registrar tus entregas.</p>

          <label>
            Nombre completo
            <input value={f.nombre} onChange={set('nombre')} required placeholder="Tu nombre" />
          </label>
          <label>
            Email
            <input type="email" value={f.email} onChange={set('email')} required autoComplete="email" placeholder="tu@email.com" />
          </label>
          <label>
            Provincia
            <select value={f.provincia} onChange={set('provincia')} required>
              <option value="">Elegí tu provincia</option>
              {PROVINCIAS.map((p) => <option key={p} value={p}>{p}</option>)}
            </select>
          </label>
          <label>
            Municipio <span className="muted" style={{ fontWeight: 400 }}>(opcional)</span>
            <input value={f.municipio} onChange={set('municipio')} placeholder="Ej: Paraná" />
          </label>
          <label>
            Contraseña
            <div style={{ position: 'relative' }}>
              <input type={showPwd ? 'text' : 'password'} value={f.password} onChange={set('password')} required minLength={8} autoComplete="new-password" style={{ paddingRight: 44 }} />
              <button type="button" onClick={() => setShowPwd(!showPwd)} tabIndex={-1} style={{ position: 'absolute', right: 8, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', padding: 4, cursor: 'pointer', fontSize: 13, color: '#6b7280' }}>{showPwd ? 'Ocultar' : 'Ver'}</button>
            </div>
          </label>
          {f.password && !passwordOk && <p style={{ fontSize: 12, color: '#dc2626', margin: '2px 0 0' }}>Mínimo 8 caracteres</p>}
          <label>
            Repetir contraseña
            <input type={showPwd ? 'text' : 'password'} value={f.confirm} onChange={set('confirm')} required minLength={8} autoComplete="new-password" />
          </label>
          {f.confirm && !coinciden && <p style={{ fontSize: 12, color: '#dc2626', margin: '2px 0 0' }}>Las contraseñas no coinciden</p>}

          <label style={{ display: 'flex', flexDirection: 'row', gap: 10, alignItems: 'flex-start', fontSize: 14, lineHeight: 1.45, fontWeight: 400 }}>
            <input type="checkbox" checked={f.acepta} onChange={(e) => setF({ ...f, acepta: e.target.checked })} required style={{ marginTop: 3, width: 20, height: 20, flexShrink: 0 }} />
            <span>Acepto los <Link to="/terminos" target="_blank">Términos y condiciones</Link> y la <Link to="/privacidad" target="_blank">Política de privacidad</Link>, y presto mi consentimiento para que Gestión RSU trate mis datos para registrar mis entregas, calcular mis puntos y gestionar mis canjes. Tengo 16 años o más (si tengo 16 o 17, con autorización de un adulto responsable).</span>
          </label>
          <label style={{ display: 'flex', flexDirection: 'row', gap: 10, alignItems: 'flex-start', fontSize: 14, lineHeight: 1.45, fontWeight: 400 }}>
            <input type="checkbox" checked={f.emails} onChange={(e) => setF({ ...f, emails: e.target.checked })} style={{ marginTop: 3, width: 20, height: 20, flexShrink: 0 }} />
            <span>Quiero recibir por email novedades, desafíos y beneficios nuevos (opcional; puedo darme de baja cuando quiera).</span>
          </label>

          {error && <p className="error" role="alert">{error}</p>}
          <button type="submit" disabled={loading || !formOk}>{loading ? 'Creando cuenta…' : 'Crear cuenta'}</button>
          <p style={{ textAlign: 'center', marginTop: 12 }}>
            <span style={{ fontSize: 13, color: '#6b7280' }}>¿Ya tenés cuenta? </span>
            <Link to={`/login${window.location.search}`} style={{ fontSize: 13 }}>Ingresar</Link>
            <span style={{ fontSize: 13, color: '#6b7280' }}> · </span>
            <Link to="/register" style={{ fontSize: 13 }}>Registrar organización</Link>
          </p>
        </form>
      </div>
    </div>
  );
}
