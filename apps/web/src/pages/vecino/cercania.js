// Ubicación del vecino (solo si dio permiso) y distancia a cada comercio.
import { useEffect, useState } from 'react';

export function distanciaKm(a, b) {
  if (!a || b?.lat == null || b?.lng == null) return null;
  const R = 6371, r = (x) => (x * Math.PI) / 180;
  const dLat = r(b.lat - a.lat), dLng = r(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(r(a.lat)) * Math.cos(r(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

export const fmtDistancia = (km) => (km == null ? null : km < 1 ? `${Math.round(km * 1000 / 50) * 50} m` : `${km.toLocaleString('es-AR', { maximumFractionDigits: 1 })} km`);

let cache = null;
/** Devuelve { pos, pedir }. Solo consulta la ubicación sola si el permiso ya estaba dado. */
export function useUbicacion() {
  const [pos, setPos] = useState(cache);
  const pedir = () => navigator.geolocation?.getCurrentPosition(
    (p) => { cache = { lat: p.coords.latitude, lng: p.coords.longitude }; setPos(cache); },
    () => {}, { maximumAge: 300000, timeout: 10000 },
  );
  useEffect(() => {
    if (cache || !navigator.permissions?.query) return;
    navigator.permissions.query({ name: 'geolocation' }).then((r) => { if (r.state === 'granted') pedir(); }).catch(() => {});
  }, []);
  return { pos, pedir };
}
