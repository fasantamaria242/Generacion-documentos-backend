import { z } from 'zod';
import { datosPerfil } from './auth.schemas.js';
import { booleanoQuery, paginacion, algunCambio } from './comunes.schemas.js';

export const esquemaPerfil = z.object(datosPerfil).partial().refine(algunCambio, 'No hay cambios');

export const esquemaCambiosAdmin = z
  .object({ rol: z.enum(['admin', 'inspector']), activo: z.boolean() })
  .partial()
  .refine(algunCambio, 'No hay cambios');

export const esquemaListadoUsuarios = z.object({
  q: z.string().trim().max(100).optional(),
  rol: z.enum(['admin', 'inspector']).optional(),
  activo: booleanoQuery.optional(),
  trabajoId: z.uuid().optional(),
  ...paginacion,
});
