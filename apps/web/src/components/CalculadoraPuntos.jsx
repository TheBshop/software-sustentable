// Muestra a cuánto reciclaje equivale un beneficio de X puntos, según el valor de cada material.
// La usan los comercios al elegir cuántos puntos cuesta su beneficio.
import { PUNTOS_POR_KG } from '../pages/publico/guia.js';

const fmt = (n, d = 1) => Number(n).toLocaleString('es-AR', { maximumFractionDigits: d });
// Pesos aproximados por unidad, para traducir kilos a cosas que el vecino reconoce.
const LATA_KG = 0.015; // lata de aluminio de 354 ml
const BOTELLA_KG = 0.035; // botella de PET de 1,5 l

export const PRESETS = [
  { puntos: 150, label: 'Chico', ej: 'un café, una medialuna, un 10 %' },
  { puntos: 300, label: 'Medio', ej: 'un 15 %, un producto chico' },
  { puntos: 600, label: 'Grande', ej: 'un 20 %, un regalo' },
  { puntos: 1200, label: 'Especial', ej: 'una orden de compra, un servicio' },
];

export default function CalculadoraPuntos({ puntos, onElegir }) {
  const p = Math.max(0, Number(puntos) || 0);
  const kgPlastico = p / PUNTOS_POR_KG.plastico;
  const kgCarton = p / PUNTOS_POR_KG.carton_papel;
  const kgAluminio = p / PUNTOS_POR_KG.aluminio;
  const semanas = p / (2 * PUNTOS_POR_KG.plastico); // ejemplo: 2 kg de plástico por semana
  const tabla = [
    ['Aluminio (latas)', PUNTOS_POR_KG.aluminio], ['Plástico', PUNTOS_POR_KG.plastico], ['Cartón y papel', PUNTOS_POR_KG.carton_papel],
    ['Latas de conserva y metal', PUNTOS_POR_KG.metal], ['Vidrio', PUNTOS_POR_KG.vidrio],
  ];
  return (
    <div style={{ background: '#f0f7f5', border: '1px solid #cfe6e0', borderRadius: 14, padding: 16, display: 'flex', flexDirection: 'column', gap: 12, fontSize: 14 }}>
      {onElegir && (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          {PRESETS.map((x) => (
            <button key={x.puntos} type="button" onClick={() => onElegir(x.puntos)} title={x.ej}
              style={{ border: p === x.puntos ? '2px solid #0f766e' : '1px solid #b9d9d1', background: p === x.puntos ? '#0f766e' : '#fff', color: p === x.puntos ? '#fff' : '#0b4f49', borderRadius: 99, padding: '6px 12px', fontWeight: 700, cursor: 'pointer', minHeight: 0 }}>
              {x.label} · {x.puntos} pts
            </button>
          ))}
        </div>
      )}
      {p > 0 && (
        <div>
          <b>{fmt(p, 0)} puntos equivalen a reciclar alrededor de:</b>
          <ul style={{ margin: '6px 0 0', paddingLeft: 18, lineHeight: 1.6 }}>
            <li>{fmt(kgPlastico)} kg de plástico (unas {fmt(kgPlastico / BOTELLA_KG, 0)} botellas de 1,5 l)</li>
            <li>{fmt(kgCarton)} kg de cartón y papel</li>
            <li>{fmt(kgAluminio, 2)} kg de aluminio (unas {fmt(kgAluminio / LATA_KG, 0)} latas)</li>
          </ul>
          <p style={{ margin: '6px 0 0', color: '#4b5b57' }}>Ejemplo: un vecino que entrega 2 kg de plástico por semana junta {fmt(p, 0)} puntos en {semanas < 1 ? 'menos de una semana' : `unas ${fmt(semanas, 0)} semanas`}.</p>
        </div>
      )}
      <details>
        <summary style={{ cursor: 'pointer', fontWeight: 600, color: '#0b4f49' }}>Puntos por kilo de cada material</summary>
        <p style={{ margin: '6px 0', color: '#4b5b57' }}>Se basan en lo que paga la industria por cada material: lo que más vale, más suma.</p>
        <table style={{ borderCollapse: 'collapse', width: '100%' }}>
          <tbody>
            {tabla.map(([m, v]) => <tr key={m}><td style={{ padding: '4px 0', borderTop: '1px solid #d7e8e3' }}>{m}</td><td style={{ padding: '4px 0', borderTop: '1px solid #d7e8e3', textAlign: 'right', fontWeight: 700 }}>{v} pts/kg</td></tr>)}
          </tbody>
        </table>
      </details>
    </div>
  );
}
