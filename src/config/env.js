import dotenv from 'dotenv';

dotenv.config();

const LONGITUD_MINIMA_SECRETO = 32;

// Fragmentos típicos de valores de ejemplo que nunca deben usarse como secreto real
const PATRONES_SECRETO_DEBIL = [/default/i, /cambiar/i, /changeme/i, /reemplazar/i, /^tu_/i, /secreto_/i];

/**
 * Devuelve la razón por la que el secreto es inválido, o null si es aceptable.
 */
export const motivoSecretoInvalido = (secreto) => {
  if (!secreto) return 'JWT_SECRET no está definido';
  if (secreto.length < LONGITUD_MINIMA_SECRETO) {
    return `JWT_SECRET debe tener al menos ${LONGITUD_MINIMA_SECRETO} caracteres`;
  }
  if (PATRONES_SECRETO_DEBIL.some((patron) => patron.test(secreto))) {
    return 'JWT_SECRET parece un valor de ejemplo; genere uno aleatorio';
  }
  return null;
};

/**
 * Obtiene el secreto JWT validado. No existe valor de respaldo:
 * si falta o es débil se lanza un error en lugar de firmar con un secreto conocido.
 */
export const obtenerJwtSecret = () => {
  const secreto = process.env.JWT_SECRET;
  const motivo = motivoSecretoInvalido(secreto);
  if (motivo) {
    throw new Error(`Configuración insegura: ${motivo}`);
  }
  return secreto;
};
