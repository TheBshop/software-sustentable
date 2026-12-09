import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api, setToken, setUser, esOperador } from '../api.js';

// Solo se vuelve a páginas propias conocidas (QR de un punto de acopio)
const volverSeguro = (v) => (/^\/entregar\/[a-z0-9]+$/.test(v ?? '') ? v : null);

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPwd, setShowPwd] = useState(false);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  async function onSubmit(e) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const { token, user } = await api('/auth/login', { method: 'POST', body: { email, password } });
      setToken(token);
      setUser(user);
      if (user.debeCambiarPassword) return navigate('/primera-vez', { replace: true });
      const volver = volverSeguro(new URLSearchParams(window.location.search).get('volver'));
      if (volver && user.organizacion?.rol === 'vecino') return navigate(volver, { replace: true });
      navigate(user.organizacion?.rol === 'plataforma' ? '/plataforma' : user.organizacion?.rol === 'vecino' ? '/vecino' : esOperador(user) ? '/panel' : '/portal');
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
        <h1>Separá en casa y mirá a dónde va tu bolsa</h1>
        <p>Registrá tus entregas en los puntos del barrio, mirá los kilos reales que recuperaste y sumá beneficios.</p>
        <div className="hero-features">
          <div className="hero-feat">
            <img className="hero-feat-img" src="/bg-clasificacion.jpg" alt="" />
            <div className="hero-feat-text"><strong>Llevalo a un punto</strong>Clubes, escuelas y comercios del barrio con QR</div>
          </div>
          <div className="hero-feat">
            <img className="hero-feat-img" src="/bg-contenedores.jpg" alt="" />
            <div className="hero-feat-text"><strong>Nada se mezcla</strong>La cooperativa pesa cada lote y te muestra los kilos</div>
          </div>
          <div className="hero-feat">
            <img className="hero-feat-img" src="/bg-materiales.jpg" alt="" />
            <div className="hero-feat-text"><strong>Sumá beneficios</strong>Puntos para comercios adheridos y para tu club</div>
          </div>
        </div>
      </section>
      <div className="login-form-col">
      <form className="card login" onSubmit={onSubmit}>
        <h2>Ingresar</h2>
        <p className="muted">Con el email y la contraseña de tu cuenta.</p>
        <label>
          Email
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="email" autoFocus />
        </label>
        <label>
          Contraseña
          <div style={{ position: 'relative' }}>
            <input type={showPwd ? 'text' : 'password'} value={password} onChange={(e) => setPassword(e.target.value)} required autoComplete="current-password" style={{ paddingRight: 44 }} />
            <button type="button" onClick={() => setShowPwd(!showPwd)} tabIndex={-1} style={{ position: 'absolute', right: 8, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', padding: 4, cursor: 'pointer', fontSize: 13, color: '#6b7280' }}>{showPwd ? 'Ocultar' : 'Ver'}</button>
          </div>
        </label>
        {error && <p className="error" role="alert">{error}</p>}
        <button type="submit" disabled={loading}>{loading ? 'Ingresando…' : 'Ingresar'}</button>
        <p style={{ textAlign: 'center', marginTop: 12 }}><Link to="/forgot-password" style={{ fontSize: 13, color: '#6b7280' }}>Olvidé mi contraseña</Link></p>
        <p style={{ textAlign: 'center', marginTop: 4 }}>
          <span style={{ fontSize: 13, color: '#6b7280' }}>¿No tenés cuenta? </span>
          <Link to={`/register-vecino${window.location.search}`} style={{ fontSize: 13 }}>Crear cuenta gratis</Link>
        </p>
        <p style={{ textAlign: 'center', marginTop: 4 }}>
          <Link to="/register" style={{ fontSize: 12, color: '#6b7280' }}>¿Sos cooperativa, municipio o empresa? Registrá tu organización</Link>
        </p>
      </form>
      </div>
    </div>
  );
}
