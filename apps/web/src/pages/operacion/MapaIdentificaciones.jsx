// Mapa de reportes con ubicación. Se carga aparte (lazy) para no sumar Leaflet al resto del panel.
import { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { fileUrl } from '../../api.js';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export default function MapaIdentificaciones({ reportes, onAbrir }) {
  const nodo = useRef(null);
  const mapa = useRef(null);
  const capa = useRef(null);

  useEffect(() => {
    mapa.current = L.map(nodo.current, { scrollWheelZoom: false }).setView([-31.73, -60.53], 12);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; colaboradores de <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    }).addTo(mapa.current);
    capa.current = L.layerGroup().addTo(mapa.current);
    return () => mapa.current.remove();
  }, []);

  useEffect(() => {
    const puntos = reportes.filter((r) => r.ubicacion?.lat != null && r.ubicacion?.lng != null);
    capa.current.clearLayers();
    for (const r of puntos) {
      const reciclables = (r.items ?? []).filter((i) => i.reciclable).length;
      const color = r.fueraDelContenedor ? '#dc2626' : reciclables ? '#0f766e' : '#6b7280';
      const m = L.circleMarker([r.ubicacion.lat, r.ubicacion.lng], { radius: 9, color: '#fff', weight: 2, fillColor: color, fillOpacity: 0.9 });
      const residuos = (r.items ?? []).map((i) => esc(i.tipo)).join(', ') || 'Sin residuos';
      m.bindPopup(
        `<div style="max-width:220px">
          <img src="${esc(fileUrl(r.foto))}" alt="" style="width:100%;border-radius:6px;margin-bottom:6px">
          <div style="font-size:12px;color:#6b7280">${esc(new Date(r.createdAt).toLocaleString('es-AR'))}${r.revisado ? '' : ' · sin revisar'}</div>
          <div style="font-size:13px;margin:4px 0">${residuos}</div>
          ${r.ubicacion.direccion ? `<div style="font-size:12px">${esc(r.ubicacion.direccion)}</div>` : ''}
          <button type="button" data-id="${esc(r._id)}" style="margin-top:6px;padding:4px 10px;font-size:13px">Ver reporte</button>
        </div>`,
      );
      m.on('popupopen', (e) => {
        e.popup.getElement()?.querySelector('button[data-id]')?.addEventListener('click', () => onAbrir?.(r._id));
      });
      m.addTo(capa.current);
    }
    if (puntos.length) mapa.current.fitBounds(L.latLngBounds(puntos.map((r) => [r.ubicacion.lat, r.ubicacion.lng])), { padding: [30, 30], maxZoom: 16 });
  }, [reportes, onAbrir]);

  return (
    <div className="card stack" style={{ gap: 8 }}>
      <div ref={nodo} style={{ height: 420, borderRadius: 8 }} role="region" aria-label="Mapa de reportes" />
      <p className="small muted" style={{ margin: 0 }}>
        <span style={{ color: '#dc2626' }}>●</span> residuos fuera del contenedor · <span style={{ color: '#0f766e' }}>●</span> con reciclables · <span style={{ color: '#6b7280' }}>●</span> sin reciclables
      </p>
    </div>
  );
}
