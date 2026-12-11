// Mapa para ubicar un comercio: tocar el mapa pone el pin; también se puede buscar la dirección.
import { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

const PARANA = [-31.7333, -60.5238];

export default function SelectorUbicacion({ lat, lng, direccion, ciudad, onCambio }) {
  const nodo = useRef(null);
  const mapa = useRef(null);
  const pin = useRef(null);
  const [buscando, setBuscando] = useState(false);
  const [aviso, setAviso] = useState(null);

  function poner(la, ln, centrar) {
    if (!pin.current) pin.current = L.circleMarker([la, ln], { radius: 10, color: '#fff', weight: 2, fillColor: '#d97706', fillOpacity: 0.95 }).addTo(mapa.current);
    else pin.current.setLatLng([la, ln]);
    if (centrar) mapa.current.setView([la, ln], 16);
  }

  useEffect(() => {
    mapa.current = L.map(nodo.current).setView(lat != null ? [lat, lng] : PARANA, lat != null ? 16 : 13);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '&copy; OpenStreetMap' }).addTo(mapa.current);
    if (lat != null) poner(lat, lng);
    mapa.current.on('click', (e) => {
      const la = Math.round(e.latlng.lat * 1e6) / 1e6;
      const ln = Math.round(e.latlng.lng * 1e6) / 1e6;
      poner(la, ln);
      onCambio({ lat: la, lng: ln });
    });
    return () => { mapa.current.remove(); pin.current = null; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function buscar() {
    if (!direccion) { setAviso('Escribí la dirección primero.'); return; }
    setBuscando(true);
    setAviso(null);
    try {
      const q = encodeURIComponent(`${direccion}, ${ciudad || 'Paraná'}, Entre Ríos, Argentina`);
      const r = await fetch(`https://nominatim.openstreetmap.org/search?format=json&limit=1&countrycodes=ar&q=${q}`, { headers: { 'Accept-Language': 'es' } });
      const [hit] = await r.json();
      if (!hit) { setAviso('No encontré esa dirección. Tocá el mapa donde está el comercio.'); return; }
      const la = Math.round(Number(hit.lat) * 1e6) / 1e6;
      const ln = Math.round(Number(hit.lon) * 1e6) / 1e6;
      poner(la, ln, true);
      onCambio({ lat: la, lng: ln });
      setAviso('Revisá que el punto esté bien; si no, tocá el mapa para corregirlo.');
    } catch {
      setAviso('No se pudo buscar la dirección. Tocá el mapa donde está el comercio.');
    } finally {
      setBuscando(false);
    }
  }

  return (
    <div>
      <div className="row" style={{ gap: 8, marginBottom: 6, alignItems: 'center' }}>
        <button type="button" className="secondary sm" onClick={buscar} disabled={buscando}>{buscando ? 'Buscando…' : 'Ubicar la dirección en el mapa'}</button>
        <span className="muted" style={{ fontSize: 13 }}>{lat != null ? `Ubicado (${lat}, ${lng})` : 'Sin ubicar: tocá el mapa o buscá la dirección'}</span>
      </div>
      <div ref={nodo} style={{ height: 260, borderRadius: 8, overflow: 'hidden', border: '1px solid var(--borde, #e2e8ea)' }} />
      {aviso && <p className="muted" style={{ fontSize: 13, margin: '6px 0 0' }}>{aviso}</p>}
    </div>
  );
}
