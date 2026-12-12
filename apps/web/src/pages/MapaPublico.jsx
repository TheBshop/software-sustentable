// Mapa público de comercios adheridos y lugares de entrega. Se carga aparte (lazy) para no sumar Leaflet al inicio.
import { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const PARANA = [-31.7333, -60.5238];

/** @param {{ comercios: object[], puntos: object[] }} props */
export default function MapaPublico({ comercios = [], puntos = [] }) {
  const nodo = useRef(null);
  const mapa = useRef(null);
  const capa = useRef(null);

  useEffect(() => {
    mapa.current = L.map(nodo.current, { scrollWheelZoom: false }).setView(PARANA, 13);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; colaboradores de <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    }).addTo(mapa.current);
    capa.current = L.layerGroup().addTo(mapa.current);
    return () => mapa.current.remove();
  }, []);

  useEffect(() => {
    capa.current.clearLayers();
    const marcas = [];
    const agregar = (lat, lng, color, html) => {
      if (lat == null || lng == null) return;
      L.circleMarker([lat, lng], { radius: 9, color: '#fff', weight: 2, fillColor: color, fillOpacity: 0.95 }).bindPopup(html).addTo(capa.current);
      marcas.push([lat, lng]);
    };
    for (const c of comercios) {
      agregar(c.lat, c.lng, '#d97706', `<strong>${esc(c.nombre)}</strong><br>${esc(c.beneficio)} · ${esc(c.puntos)} puntos${c.direccion ? `<br><span style="color:#6b7280">${esc(c.direccion)}</span>` : ''}${c.condiciones ? `<br><span style="color:#6b7280;font-size:12px">${esc(c.condiciones)}</span>` : ''}`);
    }
    for (const p of puntos) {
      agregar(p.lat, p.lng, '#0f766e', `<strong>${esc(p.nombre)}</strong><br>Lugar de entrega${p.horario ? ` · ${esc(p.horario)}` : ''}${p.direccion ? `<br><span style="color:#6b7280">${esc(p.direccion)}</span>` : ''}`);
    }
    if (marcas.length > 1) mapa.current.fitBounds(marcas, { padding: [30, 30], maxZoom: 15 });
    else if (marcas.length === 1) mapa.current.setView(marcas[0], 15);
  }, [comercios, puntos]);

  return (
    <div>
      <div ref={nodo} style={{ height: 380, borderRadius: 12, overflow: 'hidden', border: '1px solid var(--borde, #e2e8ea)' }} />
      <div style={{ display: 'flex', gap: 16, fontSize: 13, marginTop: 8, color: 'var(--gris, #6b7280)' }}>
        <span><span style={{ display: 'inline-block', width: 10, height: 10, borderRadius: 99, background: '#d97706', marginRight: 6 }} />Comercios adheridos</span>
        <span><span style={{ display: 'inline-block', width: 10, height: 10, borderRadius: 99, background: '#0f766e', marginRight: 6 }} />Lugares de entrega</span>
      </div>
    </div>
  );
}
