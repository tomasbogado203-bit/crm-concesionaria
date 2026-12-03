import { z } from 'zod';

const fechaVencimientoSchema = z
  .string()
  .datetime({ offset: true, message: 'La fecha debe ser ISO 8601 e incluir zona horaria' })
  .transform((fecha) => new Date(fecha));

export const crearTareaSchema = z.object({
  descripcion: z.string().trim().min(3, 'La descripción debe tener al menos 3 caracteres'),
  fechaVencimiento: fechaVencimientoSchema,
  clienteId: z.number().int().positive('ID de cliente inválido').nullable().optional(),
});

export const actualizarTareaSchema = z
  .object({
    descripcion: z.string().trim().min(3, 'La descripción debe tener al menos 3 caracteres').optional(),
    fechaVencimiento: fechaVencimientoSchema.optional(),
    clienteId: z.number().int().positive('ID de cliente inválido').nullable().optional(),
    estado: z.enum(['PENDIENTE', 'COMPLETADA']).optional(),
  })
  .refine((datos) => Object.keys(datos).length > 0, 'Debe enviar al menos un campo para actualizar');
