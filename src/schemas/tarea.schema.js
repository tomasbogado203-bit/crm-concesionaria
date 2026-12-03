import { z } from 'zod';

const descripcionSchema = z
  .string()
  .trim()
  .min(3, 'La descripción debe tener al menos 3 caracteres')
  .max(255, 'La descripción no puede superar los 255 caracteres');

// ISO 8601 con zona horaria (ej: 2026-12-10T12:00:00.000Z), para no depender del huso del servidor
const fechaVencimientoSchema = z
  .string({ required_error: 'La fecha de vencimiento es obligatoria' })
  .datetime({ offset: true, message: 'La fecha debe ser ISO 8601 e incluir zona horaria' });

const clienteIdSchema = z.number().int().positive('ID de cliente inválido').nullable().optional();

const estadoSchema = z.enum(['PENDIENTE', 'COMPLETADA'], {
  errorMap: () => ({ message: 'El estado debe ser PENDIENTE o COMPLETADA' }),
});

export const crearTareaSchema = z.object({
  descripcion: descripcionSchema,
  fechaVencimiento: fechaVencimientoSchema,
  clienteId: clienteIdSchema,
});

export const actualizarTareaSchema = z
  .object({
    descripcion: descripcionSchema.optional(),
    fechaVencimiento: fechaVencimientoSchema.optional(),
    clienteId: clienteIdSchema,
    estado: estadoSchema.optional(),
  })
  .refine((datos) => Object.keys(datos).length > 0, 'Debe enviar al menos un campo para actualizar');

export const cambiarEstadoTareaSchema = z.object({
  estado: estadoSchema,
});
