import { describe, it, expect } from 'vitest';
import { repartir, volumenDe, PUNTOS_POR_KG } from '../src/modules/acopio/reparto.js';

const suma = (xs) => Math.round(xs.reduce((s, x) => s + x.kg, 0) * 100) / 100;

describe('reparto de un lote pesado', () => {
  it('reparte los kilos netos en proporción al volumen declarado', () => {
    const r = repartir(60, [
      { id: 'a', volumen: volumenDe('bolsa_chica') }, // 1
      { id: 'b', volumen: volumenDe('caja') }, // 2
      { id: 'c', volumen: volumenDe('bolsa_consorcio') }, // 3
    ]);
    expect(r.map((x) => x.kg)).toEqual([10, 20, 30]);
    expect(r.map((x) => x.puntos)).toEqual([10 * PUNTOS_POR_KG, 20 * PUNTOS_POR_KG, 30 * PUNTOS_POR_KG]);
  });

  it('la suma asignada es exactamente el neto aunque haya redondeo', () => {
    const r = repartir(10, [{ id: 'a', volumen: 1 }, { id: 'b', volumen: 1 }, { id: 'c', volumen: 1 }]);
    expect(suma(r)).toBe(10);
  });

  it('las entregas rechazadas no reciben kilos ni puntos y no diluyen al resto', () => {
    const r = repartir(30, [{ id: 'a', volumen: 3 }, { id: 'b', volumen: 3, rechazada: true }]);
    expect(r.find((x) => x.id === 'a')).toMatchObject({ kg: 30, rechazada: false });
    expect(r.find((x) => x.id === 'b')).toMatchObject({ kg: 0, puntos: 0, rechazada: true });
  });

  it('la cantidad de bolsas multiplica el volumen', () => {
    expect(volumenDe('bolsa_chica', 3)).toBe(3);
    const r = repartir(8, [{ id: 'a', volumen: volumenDe('bolsa_chica', 3) }, { id: 'b', volumen: volumenDe('bolsa_chica') }]);
    expect(r.map((x) => x.kg)).toEqual([6, 2]);
  });

  it('sin kilos netos o sin entregas aceptadas no reparte nada', () => {
    expect(repartir(0, [{ id: 'a', volumen: 1 }])[0]).toMatchObject({ kg: 0, puntos: 0 });
    expect(repartir(10, [{ id: 'a', volumen: 1, rechazada: true }])[0]).toMatchObject({ kg: 0, rechazada: true });
    expect(repartir(10, [])).toEqual([]);
  });
});
