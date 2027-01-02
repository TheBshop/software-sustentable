// Página que abre el QR de un lugar de entrega: el vecino declara qué deja y queda pendiente hasta el pesaje.
import { useState, useEffect } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api, getUser, getToken } from '../api.js';

export default function EntregarPunto() {
  const { codigo } = useParams();
  const navigate = useNavigate();
  const user = getUser();
  const esVecino = !!getToken() && user?.organizacion?.rol === 'vecino';
  const volver = encodeURIComponent(`/entregar/${codigo}`);

  const [punto, setPunto] = useState(null);
  const [error, setError] = useState(null);
  const [materiales, setMateriales] = useState([]);
  const [tamano, setTamano] = useState('bolsa_chica');
  const [cantidad, setCantidad] = useState(1);
  const [enviando, setEnviando] = useState(false);
  const [hecho, setHecho] = useState(null);

  useEffect(() => {
    if (!esVecino) return;
    api(`/vecino/punto/${codigo}`).then(setPunto).catch((e) => setError(e.message));
  }, [codigo, esVecino]);

  async function enviar(e) {
    e.preventDefault();
    setError(null);
    setEnviando(true);
    try {
      setHecho(await api('/vecino/entregas', { method: 'POST', body: { codigo, materiales, tamano, cantidad } }));
    } catch (err) { setError(err.message); } finally { setEnviando(false); }
  }

  const toggle = (m) => setMateriales((xs) => (xs.includes(m) ? xs.filter((x) => x !== m) : [...xs, m]));

  return (
    <main style={{ maxWidth: 480, margin: '0 auto', padding: 16 }}>
      <p style={{ margin: '8px 0 16px', fontWeight: 600, color: '#0f766e' }}>Gestión RSU</p>

      {!esVecino && (
        <div className="card">
          <h2 style={{ marginTop: 0 }}>Registrá tu entrega de reciclables</h2>
          <p>Para sumar puntos por lo que dejás en este punto necesitás una cuenta de vecino. Es gratis.</p>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button type="button" onClick={() => navigate(`/register-vecino?volver=${volver}`)}>Crear cuenta</button>
            <button type="button" className="secondary" onClick={() => navigate(`/login?volver=${volver}`)}>Ya tengo cuenta</button>
          </div>
        </div>
      )}

      {esVecino && !punto && !error && <p className="muted">Cargando…</p>}
      {esVecino && error && !punto && <div className="card"><p className="error">{error}</p><Link to="/vecino">Ir a mi cuenta</Link></div>}

      {punto && !hecho && (
        <form className="card" onSubmit={enviar} style={{ display: 'grid', gap: 14 }}>
          <div>
            <h2 style={{ margin: 0 }}>{punto.nombre}</h2>
            <div className="muted" style={{ fontSize: 14 }}>{[punto.horario, punto.cooperativa && `Retira: ${punto.cooperativa}`].filter(Boolean).join(' · ')}</div>
          </div>

          <fieldset style={{ border: 'none', padding: 0, margin: 0 }}>
            <legend style={{ fontWeight: 600, marginBottom: 6 }}>¿Qué dejás?</legend>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              {punto.materiales.map((m) => (
                <button key={m.id} type="button" className={materiales.includes(m.id) ? '' : 'secondary'} aria-pressed={materiales.includes(m.id)} onClick={() => toggle(m.id)}>
                  {m.label} <span style={{ fontWeight: 400, opacity: 0.8 }}>· {m.puntosPorKg ? `${m.puntosPorKg} pts/kg` : 'no suma puntos'}</span>
                </button>
              ))}
            </div>
          </fieldset>

          <fieldset style={{ border: 'none', padding: 0, margin: 0 }}>
            <legend style={{ fontWeight: 600, marginBottom: 6 }}>¿Cuánto?</legend>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              {Object.entries(punto.tamanos).map(([k, t]) => (
                <button key={k} type="button" className={tamano === k ? '' : 'secondary'} aria-pressed={tamano === k} onClick={() => setTamano(k)}>{t.label}</button>
              ))}
            </div>
            <label style={{ marginTop: 10, maxWidth: 120 }}>
              Cantidad
              <input type="number" min="1" max="10" value={cantidad} onChange={(e) => setCantidad(Math.min(10, Math.max(1, Number(e.target.value) || 1)))} />
            </label>
          </fieldset>

          <p className="muted" style={{ margin: 0, fontSize: 13 }}>Traelo limpio y seco. Los puntos se acreditan cuando la cooperativa pesa el lote, según los kilos reales de cada material: lo que más vale para reciclar, más puntos suma.</p>
          {error && <p className="error">{error}</p>}
          <button type="submit" disabled={enviando || materiales.length === 0}>{enviando ? 'Registrando…' : 'Registrar entrega'}</button>
        </form>
      )}

      {hecho && (
        <div className="card">
          <h2 style={{ marginTop: 0 }}>¡Entrega registrada!</h2>
          <p>Quedó <strong>pendiente</strong> en {hecho.punto}. Cuando la cooperativa retire y pese el lote, vas a ver los kilos reales y tus puntos (estimamos unos {hecho.puntosEstimados}).</p>
          <button type="button" onClick={() => navigate('/vecino?vista=entregas')}>Ver mis entregas</button>
        </div>
      )}
    </main>
  );
}
