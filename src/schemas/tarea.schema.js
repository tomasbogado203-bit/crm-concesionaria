import { z } from 'zod';

export const crearTareaSchema = z.object({
  descripcion: z
    .string()
    .trim()
    .min(3, 'La descripción debe tener al menos 3 caracteres')
    .max(255, 'La descripción no puede superar los 255 caracteres'),
  fechaVencimiento: z
    .string()
    .min(1, 'La fecha de vencimiento es obligatoria')
    .refine((valor) => !Number.isNaN(Date.parse(valor)), 'Fecha de vencimiento inválida'),
  clienteId: z.number().int().positive('ID de cliente inválido').optional().nullable(),
});

export const cambiarEstadoTareaSchema = z.object({
  estado: z.enum(['PENDIENTE', 'COMPLETADA'], {
    errorMap: () => ({ message: 'El estado debe ser PENDIENTE o COMPLETADA' }),
  }),
});
