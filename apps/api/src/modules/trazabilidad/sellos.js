// Sellado de la cadena de custodia, al estilo de una blockchain pero sin blockchain.
//
// Cada evento guarda una huella (SHA-256) calculada con sus datos y con la huella del evento
// anterior. Si alguien cambia un dato ya registrado (un peso, una fecha, un responsable), la
// huella de ese evento deja de coincidir y la cadena aparece rota desde ahí.
//
// Hay una cadena por lote y otra por producto:
// - El primer evento de cada lote sella también los datos del lote (tipo, peso, origen...).
// - Los eventos del producto registran qué lotes lo forman, con la huella de origen de cada uno.
//
// Límite honesto: quien tenga acceso a la base de datos y a este código puede recalcular todas
// las huellas. Para cerrar eso hace falta anclar las huellas fuera del sistema (próximo paso).
import crypto from 'node:crypto';
import { nextSeq } from '../../lib/counters.js';
import { currentTenant } from '../../lib/tenancy.js';
import { Organization } from '../organizations/organization.model.js';

export const GENESIS = '0'.repeat(64);

/** JSON estable: claves ordenadas, fechas en ISO, ids como texto; ignora vacíos. */
export function canon(v) {
  if (v === undefined || v === null || v === '') return undefined;
  if (v instanceof Date) return v.toISOString();
  if (typeof v === 'object' && (v._bsontype === 'ObjectId' || v._bsontype === 'ObjectID')) return String(v);
  if (Array.isArray(v)) return v.map((x) => canon(x) ?? null);
  if (typeof v === 'object') {
    const o = typeof v.toObject === 'function' ? v.toObject({ depopulate: true }) : v;
    const out = {};
    for (const k of Object.keys(o).sort()) {
      if (k === '_id' || k === 'id') continue;
      const c = canon(o[k]);
      if (c !== undefined) out[k] = c;
    }
    return Object.keys(out).length ? out : undefined;
  }
  return v;
}

const sha256 = (s) => crypto.createHash('sha256').update(s).digest('hex');

/** Datos del lote que quedan sellados en su primer evento. */
export const baseLote = (l) => ({
  codigo: l.codigo,
  tipo: l.tipo,
  pesoKg: l.pesoKg,
  unidad: l.unidad,
  descripcion: l.descripcion,
  estadoFisico: l.estadoFisico,
  peligroso: l.peligroso,
  caracteristicasPeligrosidad: l.caracteristicasPeligrosidad,
  origenTipo: l.origenTipo,
  origenDetalle: l.origenDetalle,
  generador: l.generador,
  transportista: l.transportista,
  fechaRecoleccion: l.fechaRecoleccion,
});

/** Datos del producto que quedan sellados en su primer evento. */
export const baseProducto = (p) => ({ qrToken: p.qrToken, nombre: p.nombre, categoria: p.categoria });

/** Huella de un evento. `base` solo va en el primer evento de la cadena. */
export function huellaEvento({ contexto, ancla, secuencia, evento, base, hashPrevio }) {
  const contenido = canon({
    contexto,
    ancla,
    secuencia,
    hashPrevio,
    base: secuencia === 0 ? base : undefined,
    datos: evento.datos,
    evento: {
      etapa: evento.etapa,
      fecha: evento.fecha,
      responsable: evento.responsable,
      responsableNombre: evento.responsableNombre,
      ubicacion: evento.ubicacion,
      observaciones: evento.observaciones,
      evidencia: evento.evidencia,
    },
  });
  return sha256(JSON.stringify(contenido));
}

/** Sella los eventos que todavía no tienen huella, continuando la cadena. */
function sellarCadena(eventos, { contexto, ancla, base }) {
  // Continúa desde el primer evento sin sellar. En datos anteriores a esta función ninguno
  // tiene sello, así que la cadena se arma completa desde el principio.
  const inicio = eventos.findIndex((e) => !e.hash);
  if (inicio === -1) return false;
  let previo = inicio === 0 ? GENESIS : eventos[inicio - 1].hash;
  for (let i = inicio; i < eventos.length; i++) {
    const e = eventos[i];
    e.secuencia = i;
    e.hashPrevio = previo;
    e.hash = huellaEvento({ contexto, ancla, secuencia: i, evento: e, base, hashPrevio: previo });
    previo = e.hash;
  }
  return true;
}

/** Prefijo de los códigos de lote a partir del nombre de la organización: "Cooperativa Nueva Vida" → "CNV". */
export function prefijoDe(nombre) {
  const iniciales = String(nombre ?? '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .split(/\s+/)
    .filter((p) => /^[A-Za-z]/.test(p) && p.length > 2)
    .map((p) => p[0].toUpperCase())
    .join('')
    .slice(0, 4);
  return iniciales || 'LOTE';
}

const token = () => crypto.randomBytes(9).toString('base64url');

/**
 * Deja todo el producto sellado antes de guardarlo:
 * 1. Da código y token de etiqueta a los lotes que no los tienen.
 * 2. Sella la cadena de cada lote.
 * 3. Registra en la cadena del producto los lotes que todavía no figuran, y la sella.
 */
export async function sellarProducto(doc, responsable) {
  const sinCodigo = doc.lotes.filter((l) => !l.codigo);
  if (sinCodigo.length) {
    const org = await Organization.findById(currentTenant()).select('nombre').lean();
    const prefijo = prefijoDe(org?.nombre);
    const anio = new Date().getFullYear();
    for (const l of sinCodigo) {
      const n = await nextSeq(`lote-${anio}`);
      l.codigo = `${prefijo}-${anio}-${String(n).padStart(6, '0')}`;
    }
  }
  for (const l of doc.lotes) {
    if (!l.qrToken) l.qrToken = token();
    if (!l.eventos.length) l.eventos.push({ etapa: 'generacion', fecha: new Date(), ...responsable, observaciones: 'Lote registrado' });
    sellarCadena(l.eventos, { contexto: 'lote', ancla: l.codigo, base: canon(baseLote(l)) });
  }

  // Lotes ya registrados en la cadena del producto (solo cuentan los eventos sellados)
  const registrados = new Set();
  for (const e of doc.eventos) if (e.hash) for (const r of e.datos?.lotes ?? []) registrados.add(r.codigo);
  const faltan = doc.lotes.filter((l) => !registrados.has(l.codigo)).map((l) => ({ codigo: l.codigo, hashOrigen: l.eventos[0].hash }));
  if (faltan.length) {
    let destino = doc.eventos.find((e) => !e.hash);
    if (!destino) {
      doc.eventos.push({ etapa: 'transformacion', fecha: new Date(), ...responsable, observaciones: `${faltan.length} lote(s) incorporado(s)` });
      destino = doc.eventos[doc.eventos.length - 1];
    }
    destino.datos = { ...(destino.datos ?? {}), lotes: [...(destino.datos?.lotes ?? []), ...faltan] };
    doc.markModified('eventos');
  }
  const habiaSinSellar = doc.eventos.some((e) => !e.hash);
  sellarCadena(doc.eventos, { contexto: 'producto', ancla: doc.qrToken, base: canon(baseProducto(doc)) });
  if (habiaSinSellar && !doc.selladoEn) doc.selladoEn = new Date();
}

/** Revisa una cadena. Devuelve el índice del primer evento que no coincide, o -1. */
function revisarCadena(eventos, { contexto, ancla, base }) {
  let previo = GENESIS;
  for (let i = 0; i < eventos.length; i++) {
    const e = eventos[i];
    if (!e.hash || e.hashPrevio !== previo || e.secuencia !== i) return i;
    if (huellaEvento({ contexto, ancla, secuencia: i, evento: e, base, hashPrevio: previo }) !== e.hash) return i;
    previo = e.hash;
  }
  return -1;
}

/**
 * Verifica todo el producto. estado: 'integra' | 'rota' | 'sin_sellar'.
 * `problemas` dice dónde se rompió, en palabras.
 */
export function verificarProducto(doc) {
  const p = typeof doc.toObject === 'function' ? doc.toObject() : doc;
  const todos = [...(p.eventos ?? []), ...(p.lotes ?? []).flatMap((l) => l.eventos ?? [])];
  if (!todos.length || todos.every((e) => !e.hash)) return { estado: 'sin_sellar', problemas: [] };

  const problemas = [];
  const rotaEn = revisarCadena(p.eventos ?? [], { contexto: 'producto', ancla: p.qrToken, base: canon(baseProducto(p)) });
  if (rotaEn !== -1) problemas.push(`Producto: el evento ${rotaEn + 1} fue modificado o falta su sello`);

  const registrados = new Map();
  for (const e of p.eventos ?? []) for (const r of e.datos?.lotes ?? []) registrados.set(r.codigo, r.hashOrigen);

  for (const l of p.lotes ?? []) {
    const en = revisarCadena(l.eventos ?? [], { contexto: 'lote', ancla: l.codigo, base: canon(baseLote(l)) });
    if (en === 0) problemas.push(`Lote ${l.codigo ?? 'sin código'}: cambiaron sus datos de origen o su primer evento`);
    else if (en !== -1) problemas.push(`Lote ${l.codigo}: el evento ${en + 1} fue modificado o falta su sello`);
    if (!registrados.has(l.codigo)) problemas.push(`Lote ${l.codigo ?? 'sin código'}: no figura en la cadena del producto`);
    else if (registrados.get(l.codigo) !== l.eventos?.[0]?.hash) problemas.push(`Lote ${l.codigo}: no coincide con el lote registrado en el producto`);
  }
  const actuales = new Set((p.lotes ?? []).map((l) => l.codigo));
  for (const codigo of registrados.keys()) if (!actuales.has(codigo)) problemas.push(`Lote ${codigo}: fue quitado del producto`);

  return { estado: problemas.length ? 'rota' : 'integra', problemas };
}
