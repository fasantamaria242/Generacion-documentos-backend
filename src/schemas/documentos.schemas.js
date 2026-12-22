import { z } from 'zod';
import { paginacion, algunCambio } from './comunes.schemas.js';

// El contenido de `respuestas` se valida contra la plantilla (plantillas/validador.js).
const respuestas = z.record(z.string().max(60), z.any());
const coordenadas = {
  latitud: z.number().min(-90).max(90).nullable().optional(),
  longitud: z.number().min(-180).max(180).nullable().optional(),
};

export const esquemaNuevoDocumento = z
  .object({
    codigo: z.string().trim().min(6).max(64).regex(/^[A-Za-z0-9_-]+$/, 'Código con caracteres no permitidos'),
    tipo: z.string().trim().max(40).optional(), // código de plantilla (usa la versión activa)
    plantilla_id: z.uuid().optional(), // o una versión específica
    trabajo_id: z.uuid().nullable().optional(),
    respuestas: respuestas.optional(),
    ...coordenadas,
  })
  .refine((d) => d.tipo || d.plantilla_id, { message: 'Indique el tipo de planilla', path: ['tipo'] });

export const esquemaCambiosDocumento = z
  .object({
    trabajo_id: z.uuid().nullable(),
    respuestas,
    justificacion_clasificacion: z.string().trim().max(2000).nullable(),
    ...coordenadas,
  })
  .partial()
  .refine(algunCambio, 'No hay cambios');

export const esquemaEnvio = z.object({
  justificacion_clasificacion: z.string().trim().max(2000).optional(),
});

export const esquemaBusquedaDocumentos = z
  .object({
    usuarioId: z.uuid().optional(),
    tipo: z.string().trim().max(40).optional(),
    desde: z.iso.date().optional(),
    hasta: z.iso.date().optional(),
    trabajoId: z.uuid().optional(),
    estado: z.enum(['borrador', 'enviado']).optional(),
    color: z.enum(['verde', 'amarillo', 'naranja', 'rojo']).optional(),
    comuna: z.string().trim().max(120).optional(),
    q: z.string().trim().max(100).optional(),
    ...paginacion,
  })
  .refine((f) => !f.desde || !f.hasta || f.desde <= f.hasta, { message: '"Desde" debe ser anterior a "hasta"', path: ['desde'] });

export const esquemaResumen = z.object({ trabajoId: z.uuid() });

export const esquemaFotoCampos = z.object({
  campo: z.string().trim().min(1).max(60),
  referencia: z.string().trim().max(60).optional().transform((v) => v || undefined),
});
