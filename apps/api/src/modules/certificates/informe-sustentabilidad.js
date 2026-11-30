// Informe de Sustentabilidad: documento multi-página que complementa al certificado verde
// y la constancia de reciclado. Incluye balance GEI completo, marco 7R, alineación ODS,
// trazabilidad por tratamiento y normativa jurisdiccional específica.
import PDFDocument from 'pdfkit';
import { Router } from 'express';
import { z } from 'zod';
import { Pickup } from '../pickups/pickup.model.js';
import { Client } from '../clients/client.model.js';
import { Organization } from '../organizations/organization.model.js';
import { FRACCIONES, TRATAMIENTOS } from '../materials/fracciones.js';
import { requireRole } from '../../middleware/auth.js';
import { HttpError } from '../../middleware/error.js';
import { leerArchivo } from '../../lib/storage.js';
import { parseLocalDate, endOfLocalDay, round2 } from '../../lib/validation.js';
import { regimenParaJurisdiccion, CODIGOS_VALORIZACION } from './regimenes-gg.js';
import mongoose from 'mongoose';

const VERDE = '#2f7d32';
const VERDE_CLARO = '#e8f5e9';
const GRIS = '#555';
const n = (v) => Number(v ?? 0).toLocaleString('es-AR', { maximumFractionDigits: 2 });
const nPct = (v) => Number(v ?? 0).toLocaleString('es-AR', { maximumFractionDigits: 1 });
const fmtFecha = (d) => d ? new Date(d).toLocaleDateString('es-AR', { day: '2-digit', month: 'long', year: 'numeric' }) : '—';

// ── Factores de emisión GEI (UK GHG Conversion Factors 2024, Defra) ──────────
const FACTORES_CO2_EVITADO = {
  papel_carton: { factor: 0.541, unidad: 'kg CO₂e/kg', fuente: 'UK GHG 2024 — Paper recycling' },
  plasticos: { factor: 1.264, unidad: 'kg CO₂e/kg', fuente: 'UK GHG 2024 — Plastics recycling' },
  vidrio: { factor: 0.315, unidad: 'kg CO₂e/kg', fuente: 'UK GHG 2024 — Glass recycling' },
  metales: { factor: 2.414, unidad: 'kg CO₂e/kg', fuente: 'UK GHG 2024 — Metals recycling' },
  organicos: { factor: 0.231, unidad: 'kg CO₂e/kg', fuente: 'UK GHG 2024 — Composting' },
  secos_valorizables: { factor: 0.541, unidad: 'kg CO₂e/kg', fuente: 'UK GHG 2024 — Mixed recycling' },
  basura: { factor: 0.0, unidad: 'kg CO₂e/kg', fuente: 'No aplica (disposición final)' },
};

// Emisiones del proceso operativo (estimaciones conservadoras por kg procesado)
const FACTOR_TRANSPORTE = 0.062; // kg CO₂e/kg·100km (camión mediano, Defra 2024)
const FACTOR_ELECTRICIDAD = 0.0004; // kg CO₂e/kg procesado (mix arg ~0.4 kgCO2/kWh, ~1kWh/ton)
const FACTOR_COMBUSTIBLE = 0.0001; // kg CO₂e/kg (uso maquinaria en planta)

// ── Ahorro de agua por valorización (litros/kg vs extracción virgen) ────────
// Fuentes: Water Footprint Network, UNEP 2022, EPA 2023, StEP/UNU RAEE studies
const FACTORES_AGUA = {
  papel_carton: { litros: 26, fuente: 'Water Footprint Network — Recycled vs virgin pulp (26 L/kg ahorrados)' },
  plasticos: { litros: 40, fuente: 'UNEP 2022 — Plástico reciclado vs virgen (petroquímica: ~40 L/kg)' },
  vidrio: { litros: 2.5, fuente: 'EPA 2023 — Glass recycling water savings (~2,5 L/kg)' },
  metales: { litros: 44, fuente: 'Water Footprint Network — Aluminio reciclado vs bauxita (~44 L/kg promedio Al/Fe)' },
  organicos: { litros: 0.5, fuente: 'Estimación conservadora — Compostaje vs producción de fertilizante sintético' },
  secos_valorizables: { litros: 15, fuente: 'Promedio ponderado de fracciones secas mixtas' },
  basura: { litros: 0, fuente: 'No aplica (disposición final)' },
};

// ── Ahorro de electricidad por valorización (kWh/kg vs producción virgen) ───
// Fuentes: EPA WARM Model 2024, Bureau of International Recycling, StEP/UNU
const FACTORES_ELECTRICIDAD = {
  papel_carton: { kwh: 2.5, fuente: 'EPA WARM 2024 — Papel reciclado vs pasta virgen (2,5 kWh/kg)' },
  plasticos: { kwh: 5.3, fuente: 'Bureau of International Recycling — Plástico reciclado vs virgen (5,3 kWh/kg)' },
  vidrio: { kwh: 0.32, fuente: 'EPA WARM 2024 — Vidrio reciclado vs arena fundida (0,32 kWh/kg)' },
  metales: { kwh: 14, fuente: 'BIR — Aluminio reciclado vs electrólisis de bauxita (~14 kWh/kg prom. Al/Fe)' },
  organicos: { kwh: 0.1, fuente: 'Estimación — Compostaje vs síntesis Haber-Bosch (fertilizante)' },
  secos_valorizables: { kwh: 3.0, fuente: 'Promedio ponderado de fracciones secas mixtas' },
  basura: { kwh: 0, fuente: 'No aplica (disposición final)' },
};

// ── Marco de las 7R ─────────────────────────────────────────────────────────
const MARCO_7R = [
  { r: 'Repensar', desc: 'Análisis de la composición de residuos para optimizar la gestión y reducir la generación en origen.' },
  { r: 'Rediseñar', desc: 'Adaptación de procesos de clasificación según la corriente de residuos recibida.' },
  { r: 'Reducir', desc: 'Minimización del rechazo a disposición final mediante clasificación exhaustiva.' },
  { r: 'Reutilizar', desc: 'Acondicionamiento de materiales y equipos para su reinserción directa en el mercado.' },
  { r: 'Reparar', desc: 'Restauración de equipos y componentes con vida útil remanente.' },
  { r: 'Reciclar', desc: 'Transformación de materiales recuperados en materia prima secundaria.' },
  { r: 'Recuperar', desc: 'Valorización energética o material de fracciones que no admiten otro tratamiento.' },
];

// ── Alineación ODS ──────────────────────────────────────────────────────────
const ODS_ALINEADOS = [
  { num: 8, nombre: 'Trabajo decente y crecimiento económico', aporte: 'Generación de empleo formal en la cadena de valorización de residuos.' },
  { num: 11, nombre: 'Ciudades y comunidades sostenibles', aporte: 'Contribución a la gestión integral de residuos urbanos.' },
  { num: 12, nombre: 'Producción y consumo responsables', aporte: 'Economía circular: reinserción de materiales recuperados como materia prima.' },
  { num: 13, nombre: 'Acción por el clima', aporte: 'Reducción de emisiones GEI por desvío de residuos del relleno sanitario.' },
];

// ── Normativa por tipo de tratamiento ───────────────────────────────────────
const NORMATIVA_TRATAMIENTO = {
  reciclado: {
    nacional: ['Ley 25.916 — Gestión integral de RSU (art. 3: etapas de gestión)', 'Ley 25.612 — Gestión integral de residuos industriales (arts. 11, 12, 43)', 'Ley 24.051 — Residuos peligrosos, Anexo III (operaciones R4, R5)', 'Decreto 779/2022 — Código de colores para clasificación'],
    desc: 'Transformación de materiales recuperados en materia prima secundaria para reinserción en cadenas productivas.',
  },
  reuso: {
    nacional: ['Ley 25.916 — Prioridad de valorización (art. 25)', 'Ley 25.612 — Cese de condición de residuo (art. 43 inc. b)', 'Res. 522/2016 MAyDS — REGU (gestión diferenciada)'],
    desc: 'Acondicionamiento de productos o componentes para su uso directo sin transformación material.',
  },
  compostaje: {
    nacional: ['Ley 25.916 — Tratamiento (art. 20)', 'Norma IRAM 29556-1 — Compost: requisitos', 'Res. 1/2022 MAyDS — Presupuestos mínimos de compostaje'],
    desc: 'Degradación biológica controlada de residuos orgánicos para obtención de enmienda orgánica.',
  },
  biodigestion: {
    nacional: ['Ley 25.916 — Tratamiento (art. 20)', 'Ley 27.424 — Generación distribuida de energía renovable', 'Res. 281/2017 MAyDS — Incineración y valorización energética'],
    desc: 'Degradación anaeróbica de residuos orgánicos para generación de biogás y digestato.',
  },
  disposicion_final: {
    nacional: ['Ley 25.916 — Disposición final (arts. 21-24)', 'Ley 25.612 — Responsabilidad del generador (art. 22)', 'Res. 1143/2002 — Disposición final de RSU'],
    desc: 'Depósito permanente en sitio habilitado para los residuos que no admiten valorización.',
  },
  incineracion: {
    nacional: ['Ley 24.051 — Anexo III, operación D10', 'Res. 281/2017 MAyDS — Incineración controlada', 'Ley 25.612 — Operaciones de eliminación'],
    desc: 'Destrucción térmica controlada con monitoreo de emisiones atmosféricas.',
  },
  tratamiento_quimico: {
    nacional: ['Ley 24.051 — Anexo III, operaciones D8/D9', 'Res. 523/2013 — Tratamiento de RAEE'],
    desc: 'Neutralización, estabilización o descontaminación por medios químicos o físicos.',
  },
  coprocesamiento: {
    nacional: ['Ley 24.051 — Anexo III, operación R1', 'Res. 104/2007 SAyDS — Coprocesamiento en hornos cementeros'],
    desc: 'Uso como combustible o materia prima alternativa en procesos industriales de alta temperatura.',
  },
};

// ── Helpers ──────────────────────────────────────────────────────────────────

function equivalencias(co2Neto) {
  const arboles = round2(co2Neto / 22); // ~22 kg CO2/árbol/año
  const kmAuto = round2(co2Neto / 0.21); // ~0.21 kg CO2/km auto promedio
  const hogares = round2(co2Neto / 2000 * 12); // ~2 tn CO2/hogar/año → meses
  return { arboles, kmAuto, hogares };
}

async function imagen(url) {
  if (!url) return null;
  try { return await leerArchivo(url); } catch { return null; }
}

function seccion(doc, titulo, y, W) {
  if (y > doc.page.height - 180) { doc.addPage(); y = 60; }
  doc.rect(44, y, W, 24).fill(VERDE);
  doc.fillColor('white').font('Helvetica-Bold').fontSize(13).text(titulo, 54, y + 5, { width: W - 20 });
  doc.fillColor('black').font('Helvetica');
  return y + 32;
}

function subseccion(doc, titulo, y, W) {
  if (y > doc.page.height - 120) { doc.addPage(); y = 60; }
  doc.font('Helvetica-Bold').fontSize(11).fillColor(VERDE).text(titulo, 44, y, { width: W });
  doc.fillColor('black').font('Helvetica');
  return doc.y + 6;
}

function kpi(doc, x, y, valor, label, color = 'black') {
  doc.rect(x, y, 115, 50).fillOpacity(0.06).fill(VERDE).fillOpacity(1);
  doc.fillColor(color).font('Helvetica-Bold').fontSize(18).text(valor, x + 8, y + 8, { width: 100 });
  doc.fillColor(GRIS).font('Helvetica').fontSize(8).text(label, x + 8, y + 32, { width: 100 });
  doc.fillColor('black');
}

// ── Recolección de datos ────────────────────────────────────────────────────

export async function datosInforme(clienteId, anio, opciones = {}) {
  const cliente = await Client.findById(clienteId).setOptions(opciones).select('razonSocial cuit coop direcciones regimenGG');
  if (!cliente) throw new HttpError(404, 'Cliente no encontrado');
  const emisor = await Organization.findById(cliente.coop).select('nombre cuit certificado habilitaciones jurisdiccion tipo');

  const pickups = await Pickup.aggregate([
    {
      $match: {
        cliente: new mongoose.Types.ObjectId(String(clienteId)),
        estado: { $ne: 'anulado' },
        fecha: { $gte: parseLocalDate(`${anio}-01-01`), $lte: endOfLocalDay(`${anio}-12-31`) },
      },
    },
    { $unwind: '$items' },
    { $lookup: { from: 'materials', localField: 'items.material', foreignField: '_id', as: 'm' } },
    { $set: { m: { $first: '$m' } } },
    {
      $group: {
        _id: {
          material: '$m.nombre',
          corriente: '$m.corriente',
          fraccion: { $ifNull: ['$m.fraccion', 'secos_valorizables'] },
          tratamiento: { $ifNull: ['$m.tratamiento', { $cond: [{ $eq: ['$m.valorizable', false] }, 'disposicion_final', 'reciclado'] }] },
          operacion: '$m.operacion',
        },
        kg: { $sum: { $ifNull: ['$items.pesoRealKg', '$items.pesoEstimadoKg'] } },
        retiros: { $addToSet: '$_id' },
        factorCo2: { $first: '$m.factorCo2' },
        factorCo2Fuente: { $first: '$m.factorCo2Fuente' },
      },
    },
    { $sort: { '_id.tratamiento': 1, kg: -1 } },
  ]).option(opciones);

  const materiales = pickups.map((f) => ({
    material: f._id.material,
    corriente: f._id.corriente,
    fraccion: f._id.fraccion,
    tratamiento: f._id.tratamiento,
    operacion: f._id.operacion,
    kg: round2(f.kg),
    retiros: f.retiros.length,
    factorCo2: f.factorCo2,
    factorCo2Fuente: f.factorCo2Fuente,
  }));

  const totalKg = round2(materiales.reduce((a, m) => a + m.kg, 0));
  const totalRetiros = new Set(pickups.flatMap((f) => f.retiros.map(String))).size;

  // Agrupar por tratamiento
  const porTratamiento = {};
  for (const m of materiales) {
    if (!porTratamiento[m.tratamiento]) porTratamiento[m.tratamiento] = { kg: 0, materiales: [] };
    porTratamiento[m.tratamiento].kg = round2(porTratamiento[m.tratamiento].kg + m.kg);
    porTratamiento[m.tratamiento].materiales.push(m);
  }

  // Agrupar por fracción
  const porFraccion = {};
  for (const m of materiales) {
    if (!porFraccion[m.fraccion]) porFraccion[m.fraccion] = { kg: 0, pct: 0 };
    porFraccion[m.fraccion].kg = round2(porFraccion[m.fraccion].kg + m.kg);
  }
  for (const f of Object.values(porFraccion)) f.pct = totalKg ? round2((f.kg / totalKg) * 100) : 0;

  // Balance GEI
  let co2Evitado = 0;
  const co2PorFraccion = [];
  for (const m of materiales) {
    const fBase = FACTORES_CO2_EVITADO[m.fraccion] ?? FACTORES_CO2_EVITADO.secos_valorizables;
    const factor = m.factorCo2 ?? fBase.factor;
    const evitado = m.tratamiento !== 'disposicion_final' ? round2(m.kg * factor) : 0;
    co2Evitado += evitado;
    co2PorFraccion.push({ ...m, co2Evitado: evitado, factor, fuente: m.factorCo2Fuente ?? fBase.fuente });
  }
  co2Evitado = round2(co2Evitado);
  const co2Transporte = round2(totalKg * FACTOR_TRANSPORTE);
  const co2Electricidad = round2(totalKg * FACTOR_ELECTRICIDAD);
  const co2Combustible = round2(totalKg * FACTOR_COMBUSTIBLE);
  const co2Emitido = round2(co2Transporte + co2Electricidad + co2Combustible);
  const co2Neto = round2(co2Evitado - co2Emitido);

  // Ahorro de agua y electricidad por valorización
  let aguaTotal = 0;
  let elecTotal = 0;
  const recursosPorFraccion = [];
  for (const m of materiales) {
    if (m.tratamiento === 'disposicion_final') continue;
    const fAgua = FACTORES_AGUA[m.fraccion] ?? FACTORES_AGUA.secos_valorizables;
    const fElec = FACTORES_ELECTRICIDAD[m.fraccion] ?? FACTORES_ELECTRICIDAD.secos_valorizables;
    const agua = round2(m.kg * fAgua.litros);
    const elec = round2(m.kg * fElec.kwh);
    aguaTotal += agua;
    elecTotal += elec;
    recursosPorFraccion.push({ material: m.material, fraccion: m.fraccion, kg: m.kg, aguaLitros: agua, elecKwh: elec, fuenteAgua: fAgua.fuente, fuenteElec: fElec.fuente, factorAgua: fAgua.litros, factorElec: fElec.kwh });
  }
  aguaTotal = round2(aguaTotal);
  elecTotal = round2(elecTotal);

  const regimen = regimenParaJurisdiccion(cliente.regimenGG?.jurisdiccion);

  return {
    anio, cliente, emisor, materiales, totalKg, totalRetiros,
    porTratamiento, porFraccion, co2PorFraccion,
    gei: { evitado: co2Evitado, emitido: co2Emitido, neto: co2Neto, transporte: co2Transporte, electricidad: co2Electricidad, combustible: co2Combustible },
    recursos: { aguaLitros: aguaTotal, elecKwh: elecTotal, porFraccion: recursosPorFraccion },
    equivalencias: equivalencias(co2Neto),
    regimen,
  };
}

// ── Renderizado del PDF ─────────────────────────────────────────────────────

export async function renderInformePdf(d, stream) {
  const { anio, cliente, emisor, materiales, totalKg, totalRetiros, porTratamiento, porFraccion, co2PorFraccion, gei, regimen } = d;
  const cert = emisor?.certificado ?? {};
  const [firma, sello] = await Promise.all([imagen(cert.firmaUrl), imagen(cert.selloUrl)]);
  const doc = new PDFDocument({ size: 'A4', margin: 44, info: { Title: `Informe de Sustentabilidad ${anio} — ${cliente.razonSocial}` } });
  doc.pipe(stream);
  const W = doc.page.width - 88;
  const X = 44;

  // ═══════════════════════════════════════════════════════════════════════════
  // PÁGINA 1: PORTADA
  // ═══════════════════════════════════════════════════════════════════════════
  doc.rect(0, 0, doc.page.width, doc.page.height).fill(VERDE);
  doc.fillColor('white').font('Helvetica-Bold').fontSize(32).text('Informe de', X + 20, 180, { width: W });
  doc.fontSize(32).text('Sustentabilidad', X + 20, doc.y + 4, { width: W });
  doc.font('Helvetica').fontSize(18).text(`${anio}`, X + 20, doc.y + 20, { width: W });
  doc.moveDown(2).fontSize(14).text(`Preparado para: ${cliente.razonSocial}`, X + 20, doc.y, { width: W });
  if (cliente.cuit) doc.fontSize(12).text(`CUIT: ${cliente.cuit}`, X + 20, doc.y + 8, { width: W });
  doc.moveDown(3).fontSize(12).text(`Emitido por: ${emisor?.nombre ?? 'Operador'}`, X + 20, doc.y, { width: W });

  // Badges
  let yb = doc.page.height - 180;
  const badges = ['Triple Impacto', 'Economía Circular', 'Ley 25.916', 'Ley 25.612'];
  if (regimen) badges.push(regimen.normaPie?.split('(')[0]?.trim() ?? regimen.nombre);
  for (let i = 0; i < badges.length && i < 5; i++) {
    doc.roundedRect(X + 20 + i * 100, yb, 95, 24, 4).fillOpacity(0.2).fill('white').fillOpacity(1);
    doc.fillColor('white').fontSize(7).text(badges[i], X + 24 + i * 100, yb + 7, { width: 88, align: 'center' });
  }
  doc.fillColor('black').fillOpacity(1);

  // ═══════════════════════════════════════════════════════════════════════════
  // PÁGINA 2: ÍNDICE + DATOS GENERALES
  // ═══════════════════════════════════════════════════════════════════════════
  doc.addPage();
  let y = 60;
  y = seccion(doc, '1. Índice', y, W);
  const indice = [
    '1. Índice y datos generales',
    '2. Resumen ejecutivo — Indicadores clave',
    '3. Detalle por tipo de tratamiento',
    '4. Trazabilidad de materiales por fracción',
    '5. Balance de gases de efecto invernadero (GEI) y recursos naturales',
    '6. Marco de las 7R aplicado',
    '7. Alineación con los Objetivos de Desarrollo Sostenible',
    '8. Marco normativo aplicable',
    '9. Declaración del operador',
  ];
  doc.fontSize(10);
  for (const item of indice) {
    doc.text(item, X + 10, y, { width: W - 20 });
    y = doc.y + 4;
  }

  y += 16;
  y = subseccion(doc, 'Identificación de las partes', y, W);
  const fila = (label, valor) => {
    doc.font('Helvetica-Bold').fontSize(9).text(label, X + 10, y, { width: 140 });
    doc.font('Helvetica').text(valor, X + 150, y, { width: W - 160 });
    y = doc.y + 3;
  };
  fila('Generador', cliente.razonSocial ?? '—');
  if (cliente.cuit) fila('CUIT generador', cliente.cuit);
  if (cliente.direcciones?.[0]) fila('Domicilio', `${cliente.direcciones[0].calle ?? ''} ${cliente.direcciones[0].numero ?? ''}, ${cliente.direcciones[0].localidad ?? ''}`);
  fila('Operador', emisor?.nombre ?? '—');
  if (emisor?.cuit) fila('CUIT operador', emisor.cuit);
  fila('Período', `Año ${anio}`);
  fila('Retiros realizados', String(totalRetiros));
  if (regimen) {
    fila('Jurisdicción', regimen.nombre);
    fila('Normativa aplicable', regimen.normaGG);
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // PÁGINA 3: RESUMEN EJECUTIVO (KPIs)
  // ═══════════════════════════════════════════════════════════════════════════
  doc.addPage();
  y = 60;
  y = seccion(doc, '2. Resumen ejecutivo', y, W);

  kpi(doc, X, y, n(totalKg), 'Kg gestionados');
  kpi(doc, X + 125, y, String(totalRetiros), 'Retiros realizados');
  kpi(doc, X + 250, y, n(gei.evitado), 'Kg CO₂e evitados', VERDE);
  kpi(doc, X + 375, y, n(gei.neto), 'Kg CO₂e neto', VERDE);
  y += 65;

  const rec = d.recursos;
  kpi(doc, X, y, n(rec.aguaLitros / 1000), 'M³ agua ahorrados', '#1565c0');
  kpi(doc, X + 125, y, n(rec.elecKwh), 'kWh electricidad', '#f57f17');
  const tasaVal2 = totalKg ? round2(((totalKg - (porTratamiento.disposicion_final?.kg ?? 0)) / totalKg) * 100) : 0;
  kpi(doc, X + 250, y, `${nPct(tasaVal2)}%`, 'Tasa valorización', VERDE);
  kpi(doc, X + 375, y, String(materiales.length), 'Corrientes', '#6d4c41');
  y += 65;

  const valorizados = round2(totalKg - (porTratamiento.disposicion_final?.kg ?? 0));
  const tasaValorizacion = totalKg ? round2((valorizados / totalKg) * 100) : 0;
  doc.fontSize(10).text(`Tasa de valorización: ${nPct(tasaValorizacion)}% (${n(valorizados)} kg valorizados de ${n(totalKg)} kg gestionados)`, X, y, { width: W });
  y = doc.y + 12;

  // Resumen por tratamiento
  y = subseccion(doc, 'Distribución por tipo de tratamiento', y, W);
  doc.font('Helvetica-Bold').fontSize(9);
  doc.text('Tratamiento', X, y, { width: 200 }).text('Kg', X + 260, y).text('%', X + 340, y).text('Operación', X + 390, y);
  y = doc.y + 4;
  doc.moveTo(X, y).lineTo(X + W, y).strokeColor('#ccc').stroke();
  y += 4;
  doc.font('Helvetica');
  for (const [trat, data] of Object.entries(porTratamiento)) {
    const pct = totalKg ? round2((data.kg / totalKg) * 100) : 0;
    const ops = [...new Set(data.materiales.map((m) => m.operacion).filter(Boolean))].join(', ');
    doc.fontSize(9).text(TRATAMIENTOS[trat] ?? trat, X, y, { width: 255 }).text(n(data.kg), X + 260, y).text(`${nPct(pct)}%`, X + 340, y).text(ops || '—', X + 390, y);
    y = doc.y + 3;
  }
  doc.moveTo(X, y).lineTo(X + W, y).strokeColor('#ccc').stroke();
  y += 3;
  doc.font('Helvetica-Bold').text('Total', X, y).text(n(totalKg), X + 260, y);
  y = doc.y + 16;

  // ═══════════════════════════════════════════════════════════════════════════
  // SECCIÓN 3: DETALLE POR TIPO DE TRATAMIENTO (una sub-sección por cada uno)
  // ═══════════════════════════════════════════════════════════════════════════
  doc.addPage();
  y = 60;
  y = seccion(doc, '3. Detalle por tipo de tratamiento', y, W);

  for (const [trat, data] of Object.entries(porTratamiento)) {
    if (y > doc.page.height - 200) { doc.addPage(); y = 60; }
    const normativa = NORMATIVA_TRATAMIENTO[trat];
    const nombre = TRATAMIENTOS[trat] ?? trat;

    // Título del tratamiento
    doc.rect(X, y, W, 20).fill(VERDE_CLARO);
    doc.fillColor(VERDE).font('Helvetica-Bold').fontSize(11).text(nombre, X + 8, y + 4, { width: W - 16 });
    y += 26;
    doc.fillColor('black').font('Helvetica');

    // Descripción normativa
    if (normativa) {
      doc.fontSize(9).fillColor(GRIS).text(normativa.desc, X + 8, y, { width: W - 16 });
      y = doc.y + 6;
    }

    // Tabla de materiales para este tratamiento
    doc.font('Helvetica-Bold').fontSize(8).fillColor('black');
    doc.text('Material', X + 8, y, { width: 180 }).text('Corriente', X + 200, y).text('Kg', X + 310, y).text('CO₂e evitado', X + 370, y).text('Op.', X + 450, y);
    y = doc.y + 3;
    doc.moveTo(X + 8, y).lineTo(X + W - 8, y).strokeColor('#ddd').stroke();
    y += 3;
    doc.font('Helvetica');

    for (const m of data.materiales) {
      if (y > doc.page.height - 100) { doc.addPage(); y = 60; }
      const co2 = co2PorFraccion.find((c) => c.material === m.material && c.tratamiento === m.tratamiento);
      doc.fontSize(8).text(m.material ?? '—', X + 8, y, { width: 185 }).text(m.corriente ?? '—', X + 200, y, { width: 105 }).text(n(m.kg), X + 310, y).text(n(co2?.co2Evitado ?? 0), X + 370, y).text(m.operacion ?? '—', X + 450, y);
      y = doc.y + 2;
    }

    // Subtotal
    doc.moveTo(X + 8, y + 2).lineTo(X + W - 8, y + 2).strokeColor('#ddd').stroke();
    y += 6;
    doc.font('Helvetica-Bold').fontSize(8).text(`Subtotal: ${n(data.kg)} kg`, X + 8, y);
    y = doc.y + 4;

    // Normativa nacional aplicable
    if (normativa?.nacional?.length) {
      doc.font('Helvetica-Bold').fontSize(8).fillColor(VERDE).text('Normativa nacional aplicable:', X + 8, y, { width: W - 16 });
      y = doc.y + 2;
      doc.font('Helvetica').fillColor(GRIS);
      for (const norma of normativa.nacional) {
        doc.fontSize(7.5).text(`• ${norma}`, X + 16, y, { width: W - 32 });
        y = doc.y + 1;
      }
    }

    // Normativa jurisdiccional
    if (regimen) {
      doc.font('Helvetica-Bold').fontSize(8).fillColor(VERDE).text(`Normativa jurisdiccional (${regimen.nombre}):`, X + 8, y + 2, { width: W - 16 });
      y = doc.y + 2;
      doc.font('Helvetica').fillColor(GRIS).fontSize(7.5).text(`• ${regimen.normaPie}`, X + 16, y, { width: W - 32 });
      y = doc.y + 1;
      if (regimen.normaGG !== regimen.normaPie) {
        doc.text(`• ${regimen.normaGG}`, X + 16, y, { width: W - 32 });
        y = doc.y + 1;
      }
    }

    doc.fillColor('black');
    y += 14;
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // SECCIÓN 4: TRAZABILIDAD POR FRACCIÓN
  // ═══════════════════════════════════════════════════════════════════════════
  doc.addPage();
  y = 60;
  y = seccion(doc, '4. Trazabilidad de materiales por fracción', y, W);
  doc.fontSize(9).text('Composición gravimétrica de los residuos gestionados, según clasificación del Decreto 779/2022.', X, y, { width: W });
  y = doc.y + 12;

  doc.font('Helvetica-Bold').fontSize(9);
  doc.text('Fracción', X, y, { width: 160 }).text('Color', X + 165, y).text('Kg', X + 240, y).text('%', X + 320, y).text('Destino', X + 370, y);
  y = doc.y + 4;
  doc.moveTo(X, y).lineTo(X + W, y).strokeColor('#ccc').stroke();
  y += 4;
  doc.font('Helvetica');

  for (const [fraccion, data] of Object.entries(porFraccion)) {
    if (y > doc.page.height - 100) { doc.addPage(); y = 60; }
    const fInfo = FRACCIONES[fraccion];
    if (fInfo) doc.rect(X, y + 1, 8, 8).fillAndStroke(fInfo.hex, '#999');
    doc.fillColor('black').fontSize(9);
    doc.text(fInfo?.nombre ?? fraccion, X + 12, y, { width: 148 });
    doc.text(fInfo?.color ?? '—', X + 165, y);
    doc.text(n(data.kg), X + 240, y);
    doc.text(`${nPct(data.pct)}%`, X + 320, y);
    const destinos = [...new Set(materiales.filter((m) => m.fraccion === fraccion).map((m) => TRATAMIENTOS[m.tratamiento]?.split(' (')[0] ?? m.tratamiento))];
    doc.text(destinos.join(', '), X + 370, y, { width: W - 370 });
    y = doc.y + 4;
  }
  doc.moveTo(X, y).lineTo(X + W, y).strokeColor('#ccc').stroke();

  // ═══════════════════════════════════════════════════════════════════════════
  // SECCIÓN 5: BALANCE GEI
  // ═══════════════════════════════════════════════════════════════════════════
  doc.addPage();
  y = 60;
  y = seccion(doc, '5. Balance de gases de efecto invernadero (GEI)', y, W);

  // 5.1 Emisiones evitadas
  y = subseccion(doc, '5.1 Emisiones evitadas por valorización', y, W);
  doc.font('Helvetica-Bold').fontSize(8);
  doc.text('Material', X, y, { width: 160 }).text('Kg', X + 165, y).text('Factor', X + 240, y).text('CO₂e (kg)', X + 340, y).text('Fuente', X + 410, y);
  y = doc.y + 3;
  doc.moveTo(X, y).lineTo(X + W, y).strokeColor('#ccc').stroke();
  y += 3;
  doc.font('Helvetica');

  for (const m of co2PorFraccion) {
    if (y > doc.page.height - 100) { doc.addPage(); y = 60; }
    if (m.co2Evitado === 0 && m.tratamiento === 'disposicion_final') continue;
    doc.fontSize(7.5);
    doc.text(m.material ?? '—', X, y, { width: 160 });
    doc.text(n(m.kg), X + 165, y);
    doc.text(`${n(m.factor)} kg/kg`, X + 240, y, { width: 95 });
    doc.text(n(m.co2Evitado), X + 340, y);
    doc.text(m.fuente ?? '—', X + 410, y, { width: W - 410 });
    y = doc.y + 2;
  }
  doc.moveTo(X, y + 2).lineTo(X + W, y + 2).strokeColor('#ccc').stroke();
  y += 6;
  doc.font('Helvetica-Bold').fontSize(9).fillColor(VERDE).text(`Total emisiones evitadas: ${n(gei.evitado)} kg CO₂e`, X, y);
  y = doc.y + 14;

  // 5.2 Emisiones generadas
  y = subseccion(doc, '5.2 Emisiones generadas por la operación', y, W);
  doc.fillColor('black').font('Helvetica').fontSize(9);
  doc.text(`Transporte (recolección y flete): ${n(gei.transporte)} kg CO₂e`, X + 10, y, { width: W });
  y = doc.y + 3;
  doc.text(`Electricidad (procesamiento en planta): ${n(gei.electricidad)} kg CO₂e`, X + 10, y, { width: W });
  y = doc.y + 3;
  doc.text(`Combustible (maquinaria): ${n(gei.combustible)} kg CO₂e`, X + 10, y, { width: W });
  y = doc.y + 3;
  doc.moveTo(X + 10, y + 2).lineTo(X + 300, y + 2).strokeColor('#ccc').stroke();
  y += 6;
  doc.font('Helvetica-Bold').text(`Total emisiones generadas: ${n(gei.emitido)} kg CO₂e`, X + 10, y);
  y = doc.y + 14;

  // 5.3 Balance neto
  y = subseccion(doc, '5.3 Balance neto', y, W);
  doc.rect(X, y, W, 40).fillOpacity(0.08).fill(VERDE).fillOpacity(1);
  doc.fillColor(VERDE).font('Helvetica-Bold').fontSize(14).text(`${n(gei.neto)} kg CO₂e netos evitados`, X + 16, y + 6, { width: W - 32 });
  doc.font('Helvetica').fontSize(9).fillColor(GRIS).text(`(${n(gei.evitado)} evitados − ${n(gei.emitido)} emitidos)`, X + 16, y + 26, { width: W - 32 });
  y += 50;

  // Equivalencias
  const eq = d.equivalencias;
  doc.fillColor('black').font('Helvetica').fontSize(9);
  doc.text(`Equivale a la absorción anual de ${n(eq.arboles)} árboles`, X + 10, y, { width: W });
  y = doc.y + 3;
  doc.text(`O a evitar ${n(eq.kmAuto)} km recorridos en auto`, X + 10, y, { width: W });
  y = doc.y + 3;
  doc.text(`O al consumo eléctrico de un hogar durante ${nPct(eq.hogares)} meses`, X + 10, y, { width: W });
  y = doc.y + 10;

  doc.fontSize(7).fillColor('#999').text(
    'Metodología: factores de emisión UK GHG Conversion Factors 2024 (Defra). Emisiones de transporte calculadas con factor promedio de camión mediano. ' +
    'Electricidad con factor de emisión del mix argentino (~0,4 kg CO₂/kWh). Las equivalencias son orientativas.',
    X, y, { width: W },
  );

  // 5.4 Ahorro de recursos naturales
  y = doc.y + 14;
  if (y > doc.page.height - 250) { doc.addPage(); y = 60; }
  y = subseccion(doc, '5.4 Ahorro de recursos naturales por valorización', y, W);

  doc.rect(X, y, W / 2 - 4, 40).fillOpacity(0.08).fill('#1565c0').fillOpacity(1);
  doc.fillColor('#1565c0').font('Helvetica-Bold').fontSize(14).text(`${n(rec.aguaLitros / 1000)} m³`, X + 16, y + 6, { width: W / 2 - 32 });
  doc.font('Helvetica').fontSize(9).fillColor(GRIS).text('de agua ahorrada vs extracción virgen', X + 16, y + 26, { width: W / 2 - 32 });

  doc.rect(X + W / 2 + 4, y, W / 2 - 4, 40).fillOpacity(0.08).fill('#f57f17').fillOpacity(1);
  doc.fillColor('#f57f17').font('Helvetica-Bold').fontSize(14).text(`${n(rec.elecKwh)} kWh`, X + W / 2 + 20, y + 6, { width: W / 2 - 32 });
  doc.font('Helvetica').fontSize(9).fillColor(GRIS).text('de electricidad ahorrada vs producción virgen', X + W / 2 + 20, y + 26, { width: W / 2 - 32 });
  y += 50;

  // Tabla detallada por fracción
  doc.font('Helvetica-Bold').fontSize(8).fillColor('black');
  doc.text('Material', X, y, { width: 130 }).text('Kg', X + 135, y).text('L agua/kg', X + 200, y).text('Agua (L)', X + 265, y).text('kWh/kg', X + 335, y).text('Elec (kWh)', X + 400, y);
  y = doc.y + 3;
  doc.moveTo(X, y).lineTo(X + W, y).strokeColor('#ccc').stroke();
  y += 3;
  doc.font('Helvetica');
  for (const r of rec.porFraccion) {
    if (y > doc.page.height - 80) { doc.addPage(); y = 60; }
    doc.fontSize(7.5);
    doc.text(r.material ?? '—', X, y, { width: 130 });
    doc.text(n(r.kg), X + 135, y);
    doc.text(String(r.factorAgua), X + 200, y);
    doc.text(n(r.aguaLitros), X + 265, y);
    doc.text(String(r.factorElec), X + 335, y);
    doc.text(n(r.elecKwh), X + 400, y);
    y = doc.y + 2;
  }
  doc.moveTo(X, y + 2).lineTo(X + W, y + 2).strokeColor('#ccc').stroke();
  y += 6;
  doc.font('Helvetica-Bold').fontSize(8).fillColor('#1565c0').text(`Total agua: ${n(rec.aguaLitros)} litros (${n(rec.aguaLitros / 1000)} m³)`, X, y);
  y = doc.y + 3;
  doc.fillColor('#f57f17').text(`Total electricidad: ${n(rec.elecKwh)} kWh`, X, y);
  y = doc.y + 8;

  doc.fontSize(7).fillColor('#999').text(
    'Agua: diferencia de consumo hídrico entre producción con materia prima virgen y producción con material reciclado. ' +
    'Fuentes: Water Footprint Network, UNEP 2022, EPA 2023. ' +
    'Electricidad: diferencia de consumo energético entre producción virgen y reciclada. ' +
    'Fuentes: EPA WARM Model 2024, Bureau of International Recycling, StEP/UNU. ' +
    'Los factores son promedios internacionales y pueden variar según tecnología y región.',
    X, y, { width: W },
  );

  // ═══════════════════════════════════════════════════════════════════════════
  // SECCIÓN 6: MARCO 7R
  // ═══════════════════════════════════════════════════════════════════════════
  doc.addPage();
  y = 60;
  y = seccion(doc, '6. Marco de las 7R aplicado a la gestión', y, W);
  doc.fontSize(9).text('Aplicación del marco de las 7R de economía circular a los residuos gestionados en el período:', X, y, { width: W });
  y = doc.y + 10;

  for (const r7 of MARCO_7R) {
    if (y > doc.page.height - 80) { doc.addPage(); y = 60; }
    doc.rect(X, y, W, 1).fill(VERDE_CLARO);
    doc.font('Helvetica-Bold').fontSize(10).fillColor(VERDE).text(r7.r, X + 4, y + 4, { width: W - 8 });
    doc.font('Helvetica').fontSize(9).fillColor('black').text(r7.desc, X + 4, doc.y + 2, { width: W - 8 });

    // Materiales relevantes para esta R
    const relevantes = buscarMaterialesPara7R(r7.r, materiales, porTratamiento);
    if (relevantes) {
      doc.fontSize(8).fillColor(GRIS).text(relevantes, X + 12, doc.y + 2, { width: W - 20 });
    }
    y = doc.y + 10;
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // SECCIÓN 7: ODS
  // ═══════════════════════════════════════════════════════════════════════════
  if (y > doc.page.height - 200) { doc.addPage(); y = 60; }
  y = seccion(doc, '7. Alineación con los Objetivos de Desarrollo Sostenible', y, W);

  for (const ods of ODS_ALINEADOS) {
    if (y > doc.page.height - 80) { doc.addPage(); y = 60; }
    doc.font('Helvetica-Bold').fontSize(10).fillColor(VERDE).text(`ODS ${ods.num}: ${ods.nombre}`, X + 4, y, { width: W });
    doc.font('Helvetica').fontSize(9).fillColor('black').text(ods.aporte, X + 12, doc.y + 2, { width: W - 20 });
    y = doc.y + 10;
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // SECCIÓN 8: MARCO NORMATIVO
  // ═══════════════════════════════════════════════════════════════════════════
  doc.addPage();
  y = 60;
  y = seccion(doc, '8. Marco normativo aplicable', y, W);

  y = subseccion(doc, 'Normativa nacional', y, W);
  const normasNacionales = [
    'Ley 25.916 — Gestión integral de residuos domiciliarios (presupuestos mínimos)',
    'Ley 25.612 — Gestión integral de residuos industriales y de actividades de servicios',
    'Ley 25.675 — Ley General del Ambiente (principios de prevención y responsabilidad)',
    'Ley 24.051 — Residuos peligrosos (Anexo III: operaciones de eliminación y valorización)',
    'Decreto 779/2022 — Código de colores para clasificación de residuos',
    'Res. 522/2016 MAyDS — Residuos Especiales de Generación Universal (REGU)',
  ];
  doc.fontSize(8);
  for (const norma of normasNacionales) {
    doc.fillColor(GRIS).text(`• ${norma}`, X + 8, y, { width: W - 16 });
    y = doc.y + 2;
  }

  if (regimen) {
    y += 8;
    y = subseccion(doc, `Normativa jurisdiccional — ${regimen.nombre}`, y, W);
    doc.fontSize(8).fillColor(GRIS);
    doc.text(`• ${regimen.normaGG}`, X + 8, y, { width: W - 16 });
    y = doc.y + 2;
    doc.text(`• Autoridad de aplicación: ${regimen.autoridad}`, X + 8, y, { width: W - 16 });
    y = doc.y + 2;
    if (regimen.definicion) {
      doc.text(`• Definición de gran generador: ${regimen.definicion}`, X + 8, y, { width: W - 16 });
      y = doc.y + 2;
    }
    doc.text(`• ${regimen.normaPie}`, X + 8, y, { width: W - 16 });
    y = doc.y + 2;
    if (!regimen.verificado) {
      doc.fontSize(7).fillColor('#c62828').text('⚠ Requisitos compilados de fuentes secundarias. Verificar con la autoridad ambiental antes de presentar.', X + 8, y, { width: W - 16 });
      y = doc.y + 2;
    }
  }

  y += 8;
  y = subseccion(doc, 'Normas de referencia voluntarias', y, W);
  doc.fontSize(8).fillColor(GRIS);
  for (const norma of [
    'ISO 14001:2015 — Sistemas de gestión ambiental',
    'ISO 26000 — Guía de responsabilidad social',
    'GHG Protocol — Corporate Standard (Alcance 1, 2 y 3)',
    'UK GHG Conversion Factors 2024 (Defra) — Factores de emisión',
    'ODS de la Agenda 2030 — Naciones Unidas',
  ]) {
    doc.text(`• ${norma}`, X + 8, y, { width: W - 16 });
    y = doc.y + 2;
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // SECCIÓN 9: DECLARACIÓN + FIRMA
  // ═══════════════════════════════════════════════════════════════════════════
  doc.addPage();
  y = 60;
  y = seccion(doc, '9. Declaración del operador', y, W);

  doc.fontSize(10).fillColor('black').text(
    `${emisor?.nombre ?? 'El operador'} declara que los datos consignados en el presente informe son veraces y se corresponden con los registros ` +
    `operativos del período ${anio}. Los materiales detallados fueron recibidos de ${cliente.razonSocial} y sometidos a los tratamientos indicados ` +
    'en las instalaciones habilitadas del operador, conforme a la normativa ambiental vigente.',
    X, y, { width: W },
  );
  y = doc.y + 12;

  doc.text(
    'Este informe complementa los certificados de disposición sustentable emitidos para cada retiro y la constancia anual de reciclado. ' +
    'No reemplaza las declaraciones juradas ni los formularios que exija la autoridad ambiental de la jurisdicción.',
    X, y, { width: W },
  );
  y = doc.y + 30;

  // Firma
  if (sello) doc.image(sello, X + 240, y, { fit: [90, 90] });
  if (firma) doc.image(firma, X + 340, y + 10, { fit: [140, 60] });
  doc.moveTo(X + 340, y + 75).lineTo(X + W, y + 75).strokeColor('#999').stroke();
  doc.fontSize(10).fillColor('black').text(cert.responsable ?? 'Firma del responsable', X + 340, y + 80, { width: W - 340, align: 'center' });
  if (cert.cargo) doc.fontSize(9).fillColor(GRIS).text(cert.cargo, X + 340, y + 94, { width: W - 340, align: 'center' });
  y = Math.max(y + 120, doc.y + 20);

  doc.fontSize(8).fillColor('#999').text(`Emitido el ${new Date().toLocaleDateString('es-AR')} · Generado por Gestión RSU · gestionrsu.ar`, X, y, { width: W, align: 'center' });

  doc.end();
}

// ── Mapeo de materiales a las 7R ────────────────────────────────────────────

function buscarMaterialesPara7R(r, materiales, porTratamiento) {
  switch (r) {
    case 'Repensar':
      return `Se analizaron ${materiales.length} corrientes de materiales para optimizar su gestión.`;
    case 'Rediseñar': {
      const trats = Object.keys(porTratamiento).map((t) => TRATAMIENTOS[t]?.split(' (')[0] ?? t);
      return `Procesos adaptados: ${trats.join(', ')}.`;
    }
    case 'Reducir': {
      const df = porTratamiento.disposicion_final;
      if (!df) return 'No se envió material a disposición final en el período.';
      const total = materiales.reduce((a, m) => a + m.kg, 0);
      return `Solo el ${nPct(total ? (df.kg / total) * 100 : 0)}% fue a disposición final (${n(df.kg)} kg).`;
    }
    case 'Reutilizar': {
      const reuso = porTratamiento.reuso;
      if (!reuso) return 'No hubo materiales destinados a reúso directo en el período.';
      return `${n(reuso.kg)} kg destinados a reúso: ${reuso.materiales.map((m) => m.material).join(', ')}.`;
    }
    case 'Reparar':
      return porTratamiento.reuso
        ? `Componentes acondicionados para reinserción: ${porTratamiento.reuso.materiales.map((m) => m.material).join(', ')}.`
        : 'No se registraron operaciones de reparación específicas en el período.';
    case 'Reciclar': {
      const rec = porTratamiento.reciclado;
      if (!rec) return 'No hubo materiales reciclados en el período.';
      return `${n(rec.kg)} kg reciclados como materia prima: ${rec.materiales.slice(0, 5).map((m) => m.material).join(', ')}${rec.materiales.length > 5 ? '...' : ''}.`;
    }
    case 'Recuperar': {
      const valorizados = Object.entries(porTratamiento)
        .filter(([t]) => t !== 'disposicion_final')
        .reduce((a, [, d]) => a + d.kg, 0);
      return `Total valorizado: ${n(valorizados)} kg reinsertados en la economía circular.`;
    }
    default:
      return null;
  }
}

// ── Router ──────────────────────────────────────────────────────────────────

export const informeRouter = Router();
informeRouter.get('/:id/informe-sustentabilidad.pdf', requireRole('administracion'), async (req, res) => {
  const anio = z.coerce.number().int().min(2000).max(2100).default(new Date().getFullYear()).parse(req.query.anio);
  const d = await datosInforme(req.params.id, anio);
  res.type('application/pdf').setHeader('Content-Disposition', `attachment; filename="informe-sustentabilidad-${anio}.pdf"`);
  await renderInformePdf(d, res);
});
