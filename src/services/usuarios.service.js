import { db } from '../db/knex.js';

/** Columnas que se pueden mostrar (nunca clave_hash ni version_token). */
export const COLUMNAS_PUBLICAS = [
  'id',
  'nombre',
  'correo',
  'telefono',
  'profesion',
  'institucion',
  'rol',
  'activo',
  'ultimo_acceso_en',
  'created_at',
];

export function buscarPorCorreo(correo, trx = db) {
  return trx('usuarios').whereRaw('lower(correo) = ?', [correo.toLowerCase()]).first();
}

export function buscarPorId(id, trx = db) {
  return trx('usuarios').where({ id }).first();
}

export function obtenerPublico(id, trx = db) {
  return trx('usuarios').select(COLUMNAS_PUBLICAS).where({ id }).first();
}

export async function crear(datos, trx = db) {
  const [u] = await trx('usuarios').insert(datos).returning(COLUMNAS_PUBLICAS);
  return u;
}

export async function actualizar(id, cambios, trx = db) {
  const [u] = await trx('usuarios')
    .where({ id })
    .update({ ...cambios, updated_at: trx.fn.now() })
    .returning(COLUMNAS_PUBLICAS);
  return u;
}

/** Sube version_token: invalida todos los tokens de acceso emitidos. */
export function invalidarSesiones(id, trx = db) {
  return trx('usuarios').where({ id }).increment('version_token', 1);
}

/**
 * Listado con filtros y paginación.
 * q busca en nombre, correo e institución; trabajoId filtra miembros aceptados.
 */
export async function listar({ q, rol, activo, trabajoId, pagina, porPagina }, trx = db) {
  const base = trx('usuarios as u');

  if (q) {
    const patron = `%${q.replace(/[\\%_]/g, (c) => `\\${c}`)}%`;
    base.where((w) =>
      w.whereILike('u.nombre', patron).orWhereILike('u.correo', patron).orWhereILike('u.institucion', patron),
    );
  }
  if (rol) base.where('u.rol', rol);
  if (activo !== undefined) base.where('u.activo', activo);
  if (trabajoId) {
    base.whereExists(
      trx('trabajo_miembros as m')
        .whereRaw('m.usuario_id = u.id')
        .where({ 'm.trabajo_id': trabajoId, 'm.estado': 'aceptado' }),
    );
  }

  const [{ total }] = await base.clone().count({ total: '*' });
  const filas = await base
    .select(COLUMNAS_PUBLICAS.map((c) => `u.${c}`))
    .orderBy('u.nombre')
    .limit(porPagina)
    .offset((pagina - 1) * porPagina);

  return { datos: filas, total: Number(total), pagina, porPagina };
}

/** Usuarios que comparten al menos un trabajo aceptado con `usuarioId`. */
export function companeros(usuarioId, trx = db) {
  return trx('trabajo_miembros as yo')
    .join('trabajo_miembros as otro', function () {
      this.on('otro.trabajo_id', 'yo.trabajo_id').andOn('otro.usuario_id', '!=', 'yo.usuario_id');
    })
    .join('usuarios as u', 'u.id', 'otro.usuario_id')
    .join('trabajos as t', 't.id', 'yo.trabajo_id')
    .where({ 'yo.usuario_id': usuarioId, 'yo.estado': 'aceptado', 'otro.estado': 'aceptado', 'u.activo': true })
    .groupBy('u.id', 'u.nombre', 'u.profesion', 'u.institucion')
    .select(
      'u.id',
      'u.nombre',
      'u.profesion',
      'u.institucion',
      trx.raw("json_agg(json_build_object('id', t.id, 'nombre', t.nombre) ORDER BY t.nombre) as trabajos"),
    )
    .orderBy('u.nombre');
}
