// "Reciclar en <ciudad>": mapa de lugares de entrega y comercios adheridos, qué llevar y cómo sumarse.
// Molde por ciudad: sumar una entrada en CIUDADES y su ruta en main.jsx.
import { lazy, Suspense, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Marco, { traer } from './Marco.jsx';

const MapaPublico = lazy(() => import('../MapaPublico.jsx'));
const fmt = (n) => Number(n || 0).toLocaleString('es-AR', { maximumFractionDigits: 1 });
const TIPO = { club: 'Club', escuela: 'Escuela', comercio: 'Comercio', vecinal: 'Vecinal', otro: 'Punto' };
const normalizar = (s) => String(s ?? '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

export const CIUDADES = {
  parana: { nombre: 'Paraná', provincia: 'Entre Ríos' },
};

export default function Ciudad({ ciudad = 'parana' }) {
  const c = CIUDADES[ciudad];
  const [puntos, setPuntos] = useState(null);
  const [comercios, setComercios] = useState(null);
  const [impacto, setImpacto] = useState(null);
  useEffect(() => {
    traer('/api/public/acopio/puntos').then((d) => setPuntos(d?.items ?? []));
    traer('/api/public/comercios').then((d) => setComercios((d?.items ?? []).filter((x) => !x.ciudad || normalizar(x.ciudad) === normalizar(c.nombre))));
    traer('/api/public/acopio/impacto').then(setImpacto);
  }, [c.nombre]);
  const hayMapa = [...(puntos ?? []), ...(comercios ?? [])].some((x) => x.lat != null);

  return (
    <Marco titulo={`Reciclar en ${c.nombre}`} descripcion={`Dónde llevar tus reciclables en ${c.nombre}, ${c.provincia}: lugares de entrega, horarios y comercios con beneficios para quienes reciclan.`}>
      <h1 style={{ margin: '0 0 8px', fontSize: 'clamp(30px, 5vw, 48px)' }}>Reciclar en {c.nombre}</h1>
      <p style={{ margin: '0 0 16px', maxWidth: 680, fontSize: 18, lineHeight: 1.5 }}>Separá en casa, llevalo a un lugar de entrega del barrio y mirá los kilos reales que recuperaste. Con tus puntos tenés beneficios en comercios de {c.nombre}.</p>
      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginBottom: 28 }}>
        <Link to="/register-vecino" className="primary button">Empezá a reciclar</Link>
        <Link to="/donde-va" className="secondary button">¿Dónde va esto?</Link>
      </div>

      {impacto && impacto.kgRecuperados > 0 && (
        <p className="muted" style={{ margin: '0 0 20px' }}>Hasta hoy: <strong>{fmt(impacto.kgRecuperados)} kg</strong> recuperados por {fmt(impacto.vecinos)} vecinos. <Link to="/impacto">Ver impacto</Link></p>
      )}

      <section style={{ marginBottom: 32 }}>
        <h2 style={{ fontSize: 24, margin: '0 0 12px' }}>Mapa</h2>
        {hayMapa ? (
          <Suspense fallback={<p className="muted">Cargando mapa…</p>}>
            <MapaPublico comercios={comercios ?? []} puntos={puntos ?? []} />
          </Suspense>
        ) : (
          <p className="muted">{puntos === null ? 'Cargando…' : `Estamos sumando los primeros puntos y comercios de ${c.nombre}.`}</p>
        )}
      </section>

      <section style={{ marginBottom: 32 }}>
        <h2 style={{ fontSize: 24, margin: '0 0 12px' }}>Lugares de entrega</h2>
        {puntos?.length ? (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: 12 }}>
            {puntos.map((p, i) => (
              <article key={`${p.nombre}-${i}`} className="card" style={{ padding: 16 }}>
                <h3 style={{ margin: '0 0 4px', fontSize: 17 }}>{p.nombre}</h3>
                <p className="muted" style={{ margin: '0 0 6px', fontSize: 14 }}>{[TIPO[p.tipo] ?? 'Punto', p.direccion].filter(Boolean).join(' · ')}</p>
                {p.horario && <p style={{ margin: '0 0 6px', fontSize: 14 }}>{p.horario}</p>}
                {p.recibe?.length > 0 && (
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, margin: '0 0 8px' }}>
                    {p.recibe.map((r) => <span key={r.id} style={{ fontSize: 12, borderRadius: 99, padding: '2px 8px', background: r.especial ? '#ede9fe' : '#e6f4f1', color: r.especial ? '#5b21b6' : '#0b5a54', fontWeight: 600 }}>{r.label}</span>)}
                  </div>
                )}
                <p style={{ margin: 0, fontSize: 14 }}><strong>{fmt(p.kgRecuperados)} kg</strong> recuperados</p>
              </article>
            ))}
          </div>
        ) : puntos && <p className="muted">Todavía no hay puntos activos. ¿Tu club o escuela quiere ser el primero? <Link to="/preguntas-frecuentes">Mirá cómo sumarse</Link>.</p>}
      </section>

      <section style={{ marginBottom: 32 }}>
        <h2 style={{ fontSize: 24, margin: '0 0 12px' }}>Comercios con beneficios</h2>
        {comercios?.length ? (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: 12 }}>
            {comercios.map((x) => (
              <article key={x.id} className="card" style={{ padding: 16 }}>
                <h3 style={{ margin: '0 0 4px', fontSize: 17 }}>{x.nombre}</h3>
                {x.direccion && <p className="muted" style={{ margin: '0 0 6px', fontSize: 14 }}>{x.direccion}</p>}
                <p style={{ margin: 0 }}><strong>{x.beneficio}</strong> · {x.puntos} puntos</p>
                {x.condiciones && <p className="muted" style={{ margin: '6px 0 0', fontSize: 13 }}>{x.condiciones}</p>}
              </article>
            ))}
          </div>
        ) : comercios && <p className="muted">Estamos sumando los primeros comercios. <Link to="/preguntas-frecuentes">¿Tenés un comercio?</Link></p>}
      </section>

      <section className="card" style={{ padding: 20 }}>
        <h2 style={{ fontSize: 20, margin: '0 0 8px' }}>¿Qué llevar?</h2>
        <p style={{ margin: '0 0 8px', lineHeight: 1.55 }}>Cartón y papel, plástico, vidrio, latas de conserva y latas de aluminio: limpios, secos y sin restos de comida. Los orgánicos no van a los lugares de entrega.</p>
        <p style={{ margin: '0 0 8px', lineHeight: 1.55 }}><strong>Pilas, electrónicos, lamparitas y otros residuos especiales</strong> van al <strong>Centro Municipal de Recepción y Transferencia de RAEE</strong>: Fragata Sarmiento 2482, entre Toscanini y Pérez Colman, de lunes a viernes de 7 a 13. Es el único punto habilitado de la ciudad.</p>
        <Link to="/donde-va">Buscá cualquier objeto en ¿Dónde va esto? →</Link>
      </section>
    </Marco>
  );
}
