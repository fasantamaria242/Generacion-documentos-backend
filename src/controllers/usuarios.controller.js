import { db } from '../db/knex.js';
import * as usuarios from '../services/usuarios.service.js';
import { cerrarTodas } from '../services/auth.service.js';
import { noEncontrado, solicitudInvalida } from '../utils/errores.js';

export const me = async (req, res) => res.json({ usuario: await usuarios.obtenerPublico(req.usuario.id) });

export const actualizarMe = async (req, res) =>
  res.json({ usuario: await usuarios.actualizar(req.usuario.id, req.datos.body) });

/** Personas con las que comparto algún trabajo aceptado. */
export const companeros = async (req, res) => res.json({ datos: await usuarios.companeros(req.usuario.id) });

export const listar = async (req, res) => res.json(await usuarios.listar(req.datos.query));

export async function obtener(req, res) {
  const usuario = await usuarios.obtenerPublico(req.datos.params.id);
  if (!usuario) throw noEncontrado('Usuario no encontrado');
  res.json({ usuario });
}

/** Trabajos del usuario con el estado de cada solicitud. */
export async function trabajos(req, res) {
  const datos = await db('trabajo_miembros as m')
    .join('trabajos as t', 't.id', 'm.trabajo_id')
    .where('m.usuario_id', req.datos.params.id)
    .select('t.id', 't.nombre', 't.activo', 'm.estado', 'm.solicitado_en', 'm.resuelto_en', 'm.motivo')
    .orderBy('m.solicitado_en', 'desc');
  res.json({ datos });
}

/** El admin cambia rol o activa/desactiva. Cualquiera de los dos cierra las sesiones del usuario. */
export async function actualizarComoAdmin(req, res) {
  const { id } = req.datos.params;
  if (id === req.usuario.id) throw solicitudInvalida('No puede cambiar su propio rol o estado');
  const usuario = await db.transaction(async (trx) => {
    if (!(await usuarios.buscarPorId(id, trx))) throw noEncontrado('Usuario no encontrado');
    const actualizado = await usuarios.actualizar(id, req.datos.body, trx);
    await cerrarTodas(id, trx);
    return actualizado;
  });
  res.json({ usuario });
}
