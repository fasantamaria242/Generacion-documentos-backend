import { db } from '../db/knex.js';
import { conflicto, noEncontrado } from '../utils/errores.js';

export async function estadoMembresia(trabajoId, usuarioId, trx = db) {
  const m = await trx('trabajo_miembros').where({ trabajo_id: trabajoId, usuario_id: usuarioId }).first();
  return m?.estado ?? null;
}

/** Ids de trabajos donde el usuario está aceptado (subconsulta). */
export const trabajosAceptados = (usuarioId) =>
  db('trabajo_miembros').select('trabajo_id').where({ usuario_id: usuarioId, estado: 'aceptado' });

export function listar(usuario, { todos }) {
  const q = db('trabajos as t')
    .leftJoin('trabajo_miembros as m', function () {
      this.on('m.trabajo_id', 't.id').andOn('m.usuario_id', db.raw('?', [usuario.id]));
    })
    .select('t.id', 't.nombre', 't.descripcion', 't.fecha_evento', 't.region', 't.activo', 'm.estado as mi_estado')
    .orderBy('t.created_at', 'desc');
  if (usuario.rol !== 'admin' || !todos) q.where('t.activo', true);
  return q;
}

export async function crear(datos, usuarioId) {
  const [trabajo] = await db('trabajos').insert({ ...datos, creado_por: usuarioId }).returning('*');
  return trabajo;
}

export async function actualizar(id, cambios) {
  const [trabajo] = await db('trabajos').where({ id }).update({ ...cambios, updated_at: db.fn.now() }).returning('*');
  if (!trabajo) throw noEncontrado('Trabajo no encontrado');
  return trabajo;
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
