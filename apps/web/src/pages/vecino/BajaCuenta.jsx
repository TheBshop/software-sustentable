// Botón de baja de la cuenta (Res. 316/2018). Pide la contraseña y explica qué se pierde.
import { useState } from 'react';
import { api, logout } from '../../api.js';

export default function BajaCuenta({ alSalir }) {
  const [abierto, setAbierto] = useState(false);
  const [password, setPassword] = useState('');
  const [error, setError] = useState(null);
  const [enviando, setEnviando] = useState(false);

  async function confirmar(e) {
    e.preventDefault();
    setEnviando(true); setError(null);
    try {
      await api('/vecino/cuenta', { method: 'DELETE', body: { password } });
      logout();
      alSalir();
    } catch (x) { setError(x.message); setEnviando(false); }
  }

  if (!abierto) {
    return (
      <button type="button" onClick={() => setAbierto(true)} style={{ alignSelf: 'flex-start', background: 'none', border: 0, padding: 0, color: '#b91c1c', textDecoration: 'underline', fontSize: 14, cursor: 'pointer', minHeight: 0 }}>
        Darme de baja
      </button>
    );
  }
  return (
    <form onSubmit={confirmar} style={{ background: '#fff', border: '1px solid #fecaca', borderRadius: 12, padding: 16, display: 'flex', flexDirection: 'column', gap: 10 }}>
      <b style={{ color: '#991b1b' }}>Darme de baja</b>
      <p style={{ margin: 0, fontSize: 14 }}>Se borran tu cuenta y tus datos personales, y perdés los puntos que no canjeaste. Tus entregas quedan solo como kilos anónimos en las estadísticas. No se puede deshacer.</p>
      <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: 14, fontWeight: 600 }}>
        Tu contraseña
        <input type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required style={{ padding: 10, borderRadius: 8, border: '1px solid #e2e8ea' }} />
      </label>
      {error && <p role="alert" style={{ margin: 0, color: '#b91c1c', fontSize: 14 }}>{error}</p>}
      <div style={{ display: 'flex', gap: 8 }}>
        <button type="submit" disabled={enviando} style={{ background: '#b91c1c', color: '#fff', border: 0, borderRadius: 8, padding: '10px 16px', fontWeight: 700 }}>{enviando ? 'Dando de baja…' : 'Confirmar la baja'}</button>
        <button type="button" onClick={() => { setAbierto(false); setPassword(''); setError(null); }} style={{ background: '#fff', border: '1px solid #e2e8ea', borderRadius: 8, padding: '10px 16px' }}>Cancelar</button>
      </div>
    </form>
  );
}
