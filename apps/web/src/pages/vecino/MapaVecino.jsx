// Mapa (solo vecinos registrados): comercios adheridos, lugares de entrega, contenedores especiales y el Centro RAEE.
import { lazy, Suspense, useEffect, useState } from 'react';
import { traer } from '../publico/Marco.jsx';

const MapaPublico = lazy(() => import('../MapaPublico.jsx'));

export default function MapaVecino() {
  const [comercios, setComercios] = useState([]);
  const [puntos, setPuntos] = useState([]);
  useEffect(() => {
    traer('/api/public/comercios').then((d) => setComercios(d?.items ?? []));
    traer('/api/public/acopio/puntos').then((d) => setPuntos(d?.items ?? []));
  }, []);
  return (
    <section style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <p style={{ margin: 0, fontSize: 15 }}>Dónde llevar tus reciclables y dónde canjear tus puntos.</p>
      <Suspense fallback={<p className="muted">Cargando mapa…</p>}>
        <MapaPublico comercios={comercios} puntos={puntos} />
      </Suspense>
    </section>
  );
}
