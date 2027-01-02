import { vi } from 'vitest';

// Los datos de ejemplo se crean con fechas de "hace N días" y muchos tests consultan el año actual.
// En los primeros días de enero esas fechas caen en el año anterior y los tests fallan.
// Fijamos el reloj a mediados del año en curso (y lo dejamos avanzar) para que no dependan del día en que corren.
vi.useFakeTimers({ toFake: ['Date'], shouldAdvanceTime: true, advanceTimeDelta: 1, now: new Date(`${new Date().getFullYear()}-07-15T12:00:00-03:00`) });
