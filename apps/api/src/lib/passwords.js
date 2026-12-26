import crypto from 'node:crypto';

// Sin letras confusas (0/O, 1/l/I): fácil de dictar por teléfono o WhatsApp.
const ALFABETO = 'abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789';

/** Contraseña aleatoria de 12 caracteres (~70 bits). */
export const randomPassword = (len = 12) => Array.from(crypto.randomBytes(len), (b) => ALFABETO[b % ALFABETO.length]).join('');

// Solo mayúsculas y números, para dictarlo sin confusiones. 10 caracteres ≈ 49 bits.
const ALFABETO_CODIGO = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export const codigoVinculacion = (len = 10) => Array.from(crypto.randomBytes(len), (b) => ALFABETO_CODIGO[b % ALFABETO_CODIGO.length]).join('');
/** Acepta el código con espacios, guiones o minúsculas. */
export const normalizarCodigo = (c) => String(c ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '');

export const normalizarCuit = (cuit) => String(cuit ?? '').replace(/\D/g, '');
