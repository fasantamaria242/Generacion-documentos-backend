import { db } from '../db/knex.js';
import { noEncontrado } from '../utils/errores.js';

const RESUMEN = ['id', 'codigo', 'version', 'nombre', 'activa', 'created_at', 'updated_at'];

/** Tipos disponibles para crear documentos (versiones activas). */
export async function listarActivas() {
  const filas = await db('plantillas').where({ activa: true }).select([...RESUMEN, 'definicion']).orderBy('nombre');
  return filas.map(({ definicion: d, ...p }) => ({
    ...p,
    nombreCorto: d.nombreCorto,
    descripcion: d.descripcion,
    fuente: d.fuente,
  }));
}

export function listarTodas() {
  return db('plantillas').select(RESUMEN).orderBy([{ column: 'codigo' }, { column: 'created_at', order: 'desc' }]);
}

export async function obtener(id, trx = db) {
  const p = await trx('plantillas').where({ id }).first();
  if (!p) throw noEncontrado('Plantilla no encontrada');
  return p;
}

export async function activaPorCodigo(codigo, trx = db) {
  const p = await trx('plantillas').where({ codigo, activa: true }).first();
  if (!p) throw noEncontrado(`No hay una plantilla activa del tipo ${codigo}`);
  return p;
}

export async function activar(id) {
  return db.transaction(async (trx) => {
    const p = await obtener(id, trx);
    await trx('plantillas').where({ codigo: p.codigo, activa: true }).update({ activa: false });
    const [act] = await trx('plantillas')
      .where({ id: p.id })
      .update({ activa: true, updated_at: trx.fn.now() })
      .returning(['id', 'codigo', 'version', 'activa']);
    return act;
  });
}
