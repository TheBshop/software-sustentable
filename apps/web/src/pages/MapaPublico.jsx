// Mapa público: comercios adheridos, lugares de entrega, contenedores especiales y el Centro RAEE municipal.
// Se carga aparte (lazy) para no sumar Leaflet al inicio.
import { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import { enlacesComercio } from '../components/enlacesComercio.js';
import 'leaflet/dist/leaflet.css';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const PARANA = [-31.7333, -60.5238];
const TACTIL = L.Browser.mobile || L.Browser.touch;
const CAPAS = {
  comercios: { label: 'Comercios adheridos', color: '#d97706' },
  lugares: { label: 'Lugares de entrega', color: '#0f766e' },
  especiales: { label: 'Con contenedor especial', color: '#7c3aed' },
  raee: { label: 'Centro RAEE municipal', color: '#dc2626' },
};

// Punto fijo: el único centro habilitado de la ciudad para residuos eléctricos y electrónicos.
export const CENTRO_RAEE = {
  nombre: 'Centro Municipal de Recepción y Transferencia de RAEE',
  direccion: 'Fragata Sarmiento 2482, entre Toscanini y Pérez Colman',
  horario: 'Lunes a viernes de 7 a 13',
  telefono: '0343 465-3544',
  lat: -31.7268951, lng: -60.5075351,
};

/** @param {{ comercios: object[], puntos: object[], inicial?: string[] }} props */
export default function MapaPublico({ comercios = [], puntos = [], inicial = ['comercios', 'lugares', 'especiales', 'raee'] }) {
  const nodo = useRef(null);
  const mapa = useRef(null);
  const capa = useRef(null);
  const encuadrado = useRef(false);
  const [visibles, setVisibles] = useState(() => new Set(inicial));
  const [activo, setActivo] = useState(false);

  useEffect(() => {
    // En el celular el mapa no atrapa el scroll de la página: se activa al tocarlo.
    mapa.current = L.map(nodo.current, { scrollWheelZoom: false, dragging: !TACTIL, tap: !TACTIL }).setView(PARANA, 13);
    if (TACTIL) mapa.current.once('click', () => { mapa.current.dragging.enable(); setActivo(true); });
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
    const agregar = (lat, lng, color, html, radio = 9) => {
      if (lat == null || lng == null) return;
      L.circleMarker([lat, lng], { radius: radio, color: '#fff', weight: 2, fillColor: color, fillOpacity: 0.95 }).bindPopup(html).addTo(capa.current);
      marcas.push([lat, lng]);
    };
    if (visibles.has('comercios')) {
      for (const c of comercios) {
        agregar(c.lat, c.lng, CAPAS.comercios.color, `<strong>${esc(c.nombre)}</strong><br>${esc(c.beneficio)} · ${esc(c.puntos)} puntos${c.direccion ? `<br><span style="color:#6b7280">${esc(c.direccion)}</span>` : ''}${c.condiciones ? `<br><span style="color:#6b7280;font-size:12px">${esc(c.condiciones)}</span>` : ''}${enlacesComercio(c).length ? `<br>${enlacesComercio(c).map((e) => `<a href="${esc(e.href)}" target="_blank" rel="noopener noreferrer">${esc(e.label)}</a>`).join(' · ')}` : ''}`);
      }
    }
    for (const p of puntos) {
      const especiales = (p.recibe ?? []).filter((r) => r.especial);
      const esEspecial = especiales.length > 0;
      if (esEspecial ? !visibles.has('especiales') && !visibles.has('lugares') : !visibles.has('lugares')) continue;
      const color = esEspecial && visibles.has('especiales') ? CAPAS.especiales.color : CAPAS.lugares.color;
      const recibe = (p.recibe ?? []).map((r) => (r.especial ? `<strong>${esc(r.label)}</strong>` : esc(r.label))).join(' · ');
      agregar(p.lat, p.lng, color, `<strong>${esc(p.nombre)}</strong><br>Lugar de entrega${p.horario ? ` · ${esc(p.horario)}` : ''}${recibe ? `<br><span style="font-size:12px">Recibe: ${recibe}</span>` : ''}${p.direccion ? `<br><span style="color:#6b7280">${esc(p.direccion)}</span>` : ''}`, esEspecial ? 10 : 9);
    }
    if (visibles.has('raee')) {
      const r = CENTRO_RAEE;
      agregar(r.lat, r.lng, CAPAS.raee.color, `<strong>${esc(r.nombre)}</strong><br>Pilas, electrónicos, electrodomésticos y lamparitas<br>${esc(r.horario)} · Tel. ${esc(r.telefono)}<br><span style="color:#6b7280">${esc(r.direccion)}</span>`, 11);
    }
    if (!encuadrado.current && marcas.length) {
      encuadrado.current = true;
      if (marcas.length > 1) mapa.current.fitBounds(marcas, { padding: [30, 30], maxZoom: 15 });
      else mapa.current.setView(marcas[0], 15);
    }
  }, [comercios, puntos, visibles]);

  const alternar = (k) => setVisibles((v) => { const n = new Set(v); n.has(k) ? n.delete(k) : n.add(k); return n; });

  return (
    <div>
      <div role="group" aria-label="Qué mostrar en el mapa" style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 10 }}>
        {Object.entries(CAPAS).map(([k, c]) => (
          <button key={k} type="button" aria-pressed={visibles.has(k)} onClick={() => alternar(k)}
            style={{ display: 'inline-flex', alignItems: 'center', gap: 8, borderRadius: 999, padding: '8px 14px', fontSize: 14, cursor: 'pointer', border: `2px solid ${c.color}`, background: visibles.has(k) ? c.color : '#fff', color: visibles.has(k) ? '#fff' : '#13221f' }}>
            <span aria-hidden="true" style={{ width: 10, height: 10, borderRadius: 99, background: visibles.has(k) ? '#fff' : c.color }} />
            {c.label}
          </button>
        ))}
      </div>
      <div ref={nodo} style={{ height: 'min(420px, 60vh)', borderRadius: 12, overflow: 'hidden', border: '1px solid var(--borde, #e2e8ea)' }} />
      {TACTIL && !activo && <p className="muted" style={{ fontSize: 13, margin: '6px 0 0' }}>En el celular, tocá el mapa para moverlo. Tocá un punto para ver los detalles.</p>}
    </div>
  );
}
