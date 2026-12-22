import { z } from 'zod';

export const paramId = z.object({ id: z.uuid('Id inválido') });

export const booleanoQuery = z.enum(['true', 'false']).transform((v) => v === 'true');

export const paginacion = {
  pagina: z.coerce.number().int().min(1).default(1),
  porPagina: z.coerce.number().int().min(1).max(100).default(20),
};

export const algunCambio = (o) => Object.keys(o).length > 0;
