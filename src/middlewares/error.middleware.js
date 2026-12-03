import { ZodError } from 'zod';

// Códigos de Prisma de "no hay conexión con la base" (servidor caído, credenciales, base inexistente)
const CODIGOS_SIN_BASE = new Set(['P1000', 'P1001', 'P1002', 'P1003', 'P1017']);

export const esErrorDeConexionBD = (err) =>
  err?.name === 'PrismaClientInitializationError' ||
  CODIGOS_SIN_BASE.has(err?.errorCode) ||
  CODIGOS_SIN_BASE.has(err?.code);

export const manejadorErrores = (err, req, res, next) => {
  const esProduccion = process.env.NODE_ENV === 'production';

  // Base de datos caída: 503 con un mensaje que el usuario entienda, sin el detalle técnico de Prisma
  if (esErrorDeConexionBD(err)) {
    console.error('[DB] No hay conexión con la base de datos. ¿Está iniciado MySQL y es correcto DATABASE_URL?');
    return res.status(503).json({
      error: 'La base de datos no está disponible. Verificá que MySQL esté iniciado e intentá de nuevo.',
    });
  }

  // Solo loguear en desarrollo para no saturar los logs de prod
  if (!esProduccion) {
    console.error('Error capturado:', err);
  }

  // Errores de validación Zod → 400 con detalle de campos
  if (err instanceof ZodError) {
    return res.status(400).json({
      error: 'Error de validación',
      detalles: err.errors.map((e) => ({
        campo: e.path.join('.'),
        mensaje: e.message,
      })),
    });
  }

  // En producción nunca exponemos el mensaje interno de errores no esperados
  const statusCode = err.statusCode || 500;
  const mensaje =
    esProduccion && statusCode === 500
      ? 'Error interno del servidor'
      : err.message || 'Error interno del servidor';

  res.status(statusCode).json({
    error: mensaje,
  });
};
