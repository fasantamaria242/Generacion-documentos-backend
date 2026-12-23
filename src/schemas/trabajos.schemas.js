import { z } from 'zod';

export const esquemaTrabajo = z.object({
  nombre: z.string().trim().min(3).max(160),
  descripcion: z.string().trim().max(2000).optional().transform((v) => v || undefined),
  fecha_evento: z.union([z.iso.date(), z.literal('')]).optional().transform((v) => v || undefined),
  region: z.string().trim().max(120).optional().transform((v) => v || undefined),
});

export const esquemaCambiosTrabajo = esquemaTrabajo.extend({ activo: z.boolean() }).partial();

export const esquemaListadoTrabajos = z.object({ todos: z.enum(['true', 'false']).optional() });

export const esquemaFiltroSolicitudes = z.object({
  estado: z.enum(['pendiente', 'aceptado', 'rechazado']).optional(),
});

export const paramSolicitud = z.object({ id: z.uuid(), usuarioId: z.uuid() });

export const esquemaResolucion = z.object({
  estado: z.enum(['aceptado', 'rechazado']),
  motivo: z.string().trim().max(500).optional(),
});
