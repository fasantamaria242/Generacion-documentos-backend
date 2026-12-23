import { db } from '../db/knex.js';
import { conflicto, noEncontrado, prohibido } from '../utils/errores.js';

export async function estadoMembresia(trabajoId, usuarioId, trx = db) {
  const m = await trx('trabajo_miembros').where({ trabajo_id: trabajoId, usuario_id: usuarioId }).first();
  return m?.estado ?? null;
}

/** Ids de trabajos donde el usuario está aceptado (subconsulta). */
export const trabajosAceptados = (usuarioId) =>
  db('trabajo_miembros').select('trabajo_id').where({ usuario_id: usuarioId, estado: 'aceptado' });

/**
 * Trabajos abiertos: cualquier usuario los crea, todos los ven y cualquiera
 * puede asociarles documentos. Los documentos ENVIADOS de un trabajo los ve
 * (y descarga) cualquier usuario con sesión.
 */
export function listar(usuario, { todos }) {
  const q = db('trabajos as t')
    .leftJoin('trabajo_miembros as m', function () {
      this.on('m.trabajo_id', 't.id').andOn('m.usuario_id', db.raw('?', [usuario.id]));
    })
    .leftJoin('usuarios as c', 'c.id', 't.creado_por')
    .select(
      't.id', 't.nombre', 't.descripcion', db.raw("to_char(t.fecha_evento, 'YYYY-MM-DD') as fecha_evento"), 't.region', 't.activo', 't.creado_por', 't.created_at',
      'c.nombre as creado_por_nombre', 'm.estado as mi_estado',
      db.raw("(select count(*)::int from documentos d where d.trabajo_id = t.id and d.estado = 'enviado') as documentos"),
    )
    .orderBy('t.created_at', 'desc');
  if (!todos) q.where('t.activo', true);
  return q;
}

/** Crea el trabajo y deja al creador como miembro. */
export async function crear(datos, usuarioId) {
  return db.transaction(async (trx) => {
    const repetido = await trx('trabajos').whereRaw('lower(nombre) = lower(?)', [datos.nombre]).first('id');
    if (repetido) throw conflicto('Ya existe un trabajo con ese nombre', 'TRABAJO_REPETIDO');
    const [trabajo] = await trx('trabajos').insert({ ...datos, creado_por: usuarioId }).returning('*');
    await unirse(trabajo.id, usuarioId, trx);
    return trabajo;
  });
}

/** Solo el creador o un administrador pueden editar o cerrar un trabajo. */
export async function actualizar(id, cambios, usuario) {
  const actual = await db('trabajos').where({ id }).first();
  if (!actual) throw noEncontrado('Trabajo no encontrado');
  if (usuario.rol !== 'admin' && actual.creado_por !== usuario.id) {
    throw prohibido('Solo quien creó el trabajo o un administrador puede modificarlo');
  }
  if (cambios.nombre) {
    const repetido = await db('trabajos').whereRaw('lower(nombre) = lower(?)', [cambios.nombre]).whereNot({ id }).first('id');
    if (repetido) throw conflicto('Ya existe un trabajo con ese nombre', 'TRABAJO_REPETIDO');
  }
  const [trabajo] = await db('trabajos').where({ id }).update({ ...cambios, updated_at: db.fn.now() }).returning('*');
  return trabajo;
}

/** Deja al usuario como miembro del trabajo (sin aprobación). Idempotente. */
export async function unirse(trabajoId, usuarioId, trx = db) {
  await trx('trabajo_miembros')
    .insert({ trabajo_id: trabajoId, usuario_id: usuarioId, estado: 'aceptado', resuelto_en: trx.fn.now() })
    .onConflict(['trabajo_id', 'usuario_id'])
    .merge({ estado: 'aceptado', resuelto_en: trx.fn.now(), motivo: null });
}

export async function solicitarAcceso(trabajoId, usuarioId) {
  const trabajo = await db('trabajos').where({ id: trabajoId, activo: true }).first();
  if (!trabajo) throw noEncontrado('Trabajo no encontrado o cerrado');

  const estado = await estadoMembresia(trabajoId, usuarioId);
  if (estado === 'pendiente') throw conflicto('Ya tiene una solicitud pendiente', 'SOLICITUD_PENDIENTE');
  if (estado === 'aceptado') throw conflicto('Ya es miembro de este trabajo', 'YA_MIEMBRO');

  // Nueva solicitud, o re-solicitud después de un rechazo.
  const [solicitud] = await db('trabajo_miembros')
    .insert({ trabajo_id: trabajoId, usuario_id: usuarioId, estado: 'pendiente' })
    .onConflict(['trabajo_id', 'usuario_id'])
    .merge({ estado: 'pendiente', solicitado_en: db.fn.now(), resuelto_en: null, resuelto_por: null, motivo: null })
    .returning('*');
  return solicitud;
}

export function listarSolicitudes(trabajoId, estado) {
  const q = db('trabajo_miembros as m')
    .join('usuarios as u', 'u.id', 'm.usuario_id')
    .where('m.trabajo_id', trabajoId)
    .select('u.id as usuario_id', 'u.nombre', 'u.correo', 'u.profesion', 'u.institucion', 'm.estado', 'm.solicitado_en', 'm.resuelto_en', 'm.motivo')
    .orderBy('m.solicitado_en');
  if (estado) q.where('m.estado', estado);
  return q;
}

export async function resolverSolicitud(trabajoId, usuarioId, { estado, motivo }, adminId) {
  const [solicitud] = await db('trabajo_miembros')
    .where({ trabajo_id: trabajoId, usuario_id: usuarioId })
    .update({ estado, motivo, resuelto_en: db.fn.now(), resuelto_por: adminId })
    .returning('*');
  if (!solicitud) throw noEncontrado('Solicitud no encontrada');
  return solicitud;
}

export function miembros(trabajoId) {
  return db('trabajo_miembros as m')
    .join('usuarios as u', 'u.id', 'm.usuario_id')
    .where({ 'm.trabajo_id': trabajoId, 'm.estado': 'aceptado' })
    .select('u.id', 'u.nombre', 'u.profesion', 'u.institucion')
    .orderBy('u.nombre');
}

/** Personas que tienen documentos enviados en el trabajo (para filtrar por autor). */
export async function personas(trabajoId) {
  const existe = await db('trabajos').where({ id: trabajoId }).first('id');
  if (!existe) throw noEncontrado('Trabajo no encontrado');
  const filas = await db('documentos as d')
    .join('usuarios as u', 'u.id', 'd.usuario_id')
    .where({ 'd.trabajo_id': trabajoId, 'd.estado': 'enviado' })
    .groupBy('u.id', 'u.nombre')
    .select('u.id', 'u.nombre')
    .count({ documentos: '*' })
    .orderBy('u.nombre');
  return filas.map((f) => ({ ...f, documentos: Number(f.documentos) }));
}
