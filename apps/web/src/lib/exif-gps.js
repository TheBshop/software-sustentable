/**
 * Lee las coordenadas GPS que algunas cámaras guardan dentro de un JPEG (EXIF).
 * Sirve de respaldo cuando el navegador no da la ubicación. Devuelve { lat, lng } o null.
 * Muchos celulares quitan estos datos al compartir la foto: que falten es normal.
 */
export async function gpsDeFoto(file) {
  try {
    const buf = await file.slice(0, 256 * 1024).arrayBuffer();
    const v = new DataView(buf);
    if (v.byteLength < 4 || v.getUint16(0) !== 0xffd8) return null;
    let o = 2;
    while (o + 4 < v.byteLength) {
      const marcador = v.getUint16(o);
      const largo = v.getUint16(o + 2);
      if (marcador === 0xffe1 && o + 10 < v.byteLength && v.getUint32(o + 4) === 0x45786966) {
        const t = o + 10;
        const le = v.getUint16(t) === 0x4949;
        const u16 = (p) => v.getUint16(t + p, le);
        const u32 = (p) => v.getUint32(t + p, le);
        const ifd0 = u32(4);
        let gps = 0;
        for (let i = 0; i < u16(ifd0); i++) {
          const e = ifd0 + 2 + i * 12;
          if (u16(e) === 0x8825) gps = u32(e + 8);
        }
        if (!gps) return null;
        const tags = {};
        for (let i = 0; i < u16(gps); i++) {
          const e = gps + 2 + i * 12;
          const tag = u16(e);
          const tipo = u16(e + 2);
          if ((tag === 1 || tag === 3) && tipo === 2) tags[tag] = String.fromCharCode(v.getUint8(t + e + 8));
          if ((tag === 2 || tag === 4) && tipo === 5) {
            const off = u32(e + 8);
            const r = (k) => u32(off + k * 8) / (u32(off + k * 8 + 4) || 1);
            tags[tag] = r(0) + r(1) / 60 + r(2) / 3600;
          }
        }
        if (tags[2] == null || tags[4] == null) return null;
        const lat = tags[2] * (tags[1] === 'S' ? -1 : 1);
        const lng = tags[4] * (tags[3] === 'W' ? -1 : 1);
        return lat || lng ? { lat, lng } : null;
      }
      if ((marcador & 0xff00) !== 0xff00) break;
      o += 2 + largo;
    }
  } catch {
    // Archivo raro o recortado: seguimos sin ubicación
  }
  return null;
}

/** Interpreta coordenadas pegadas desde un mapa: "-31.7333, -60.5297". */
export function parsearCoordenadas(texto) {
  const m = String(texto ?? '').match(/(-?\d+(?:\.\d+)?)\s*[,; ]\s*(-?\d+(?:\.\d+)?)/);
  if (!m) return null;
  const lat = Number(m[1]);
  const lng = Number(m[2]);
  return Math.abs(lat) <= 90 && Math.abs(lng) <= 180 ? { lat, lng } : null;
}

export const enMapa = (lat, lng) => `https://www.openstreetmap.org/?mlat=${lat.toFixed(5)}&mlon=${lng.toFixed(5)}#map=18/${lat.toFixed(5)}/${lng.toFixed(5)}`;
