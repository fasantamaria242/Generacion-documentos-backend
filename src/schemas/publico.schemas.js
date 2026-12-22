import { z } from 'zod';
import { paginacion } from './comunes.schemas.js';

export const esquemaConsultaPublica = z
  .object({
    q: z.string().trim().max(100).optional(), // dirección
    comuna: z.string().trim().max(120).optional(),
    tipo: z.string().trim().max(40).optional(),
    color: z.enum(['verde', 'amarillo', 'naranja', 'rojo']).optional(),
    desde: z.iso.date().optional(),
    hasta: z.iso.date().optional(),
    ...paginacion,
  })
  .refine((f) => !f.desde || !f.hasta || f.desde <= f.hasta, { message: '"Desde" debe ser anterior a "hasta"', path: ['desde'] });
