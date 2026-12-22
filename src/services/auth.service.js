import bcrypt from 'bcryptjs';
import { db } from '../db/knex.js';
import { env } from '../config/env.js';
import * as usuarios from './usuarios.service.js';
import { firmarAcceso, generarRefresh, hashToken } from '../utils/tokens.js';
import { conflicto, noAutorizado } from '../utils/errores.js';

// Hash ficticio para que un login con correo inexistente tarde lo mismo que uno real
// (evita adivinar qué correos están registrados midiendo tiempos).
const HASH_FICTICIO = bcrypt.hashSync('clave-ficticia-para-igualar-tiempos', env.BCRYPT_COSTO);

export const hashClave = (clave) => bcrypt.hash(clave, env.BCRYPT_COSTO);

/** Crea un par acceso + refresh y guarda el hash del refresh. */
async function emitirSesion(usuario, agente, trx = db) {
  const { token, hash } = generarRefresh();
  const expira = new Date(Date.now() + env.REFRESH_DIAS * 24 * 60 * 60 * 1000);
  const [fila] = await trx('refresh_tokens')
    .insert({ usuario_id: usuario.id, token_hash: hash, expira_en: expira, agente: agente?.slice(0, 255) })
    .returning('id');
  return {
    accessToken: firmarAcceso(usuario),
    refreshToken: token,
    refreshExpiraEn: expira.toISOString(),
    _refreshId: fila.id,
  };
}

const limpiar = ({ _refreshId, ...sesion }) => sesion;

export async function registrar(datos, agente) {
  return db.transaction(async (trx) => {
    if (await usuarios.buscarPorCorreo(datos.correo, trx)) {
      throw conflicto('Ya existe una cuenta con ese correo', 'CORREO_EN_USO');
    }
    const { clave, ...resto } = datos;
    const publico = await usuarios.crear({ ...resto, clave_hash: await hashClave(clave), rol: 'inspector' }, trx);
    const completo = await usuarios.buscarPorId(publico.id, trx);
    const sesion = await emitirSesion(completo, agente, trx);
    return { usuario: publico, ...limpiar(sesion) };
  });
}

export async function iniciarSesion({ correo, clave }, agente) {
  const usuario = await usuarios.buscarPorCorreo(correo);
  const ok = await bcrypt.compare(clave, usuario?.clave_hash ?? HASH_FICTICIO);
  if (!usuario || !ok) throw noAutorizado('Correo o clave incorrectos', 'CREDENCIALES_INVALIDAS');
  if (!usuario.activo) throw noAutorizado('La cuenta está desactivada', 'USUARIO_INACTIVO');

  await db('usuarios').where({ id: usuario.id }).update({ ultimo_acceso_en: db.fn.now() });
  const sesion = await emitirSesion(usuario, agente);
  return { usuario: await usuarios.obtenerPublico(usuario.id), ...limpiar(sesion) };
}

/**
 * Rotación de refresh token: cada uso entrega uno nuevo y revoca el anterior.
 * Si llega un token ya revocado, se asume robo y se cierran todas las sesiones.
 */
export async function renovar(refreshToken, agente) {
  const resultado = await db.transaction(async (trx) => {
    const fila = await trx('refresh_tokens')
      .where({ token_hash: hashToken(refreshToken) })
      .forUpdate()
      .first();

    if (!fila) throw noAutorizado('Sesión inválida', 'REFRESH_INVALIDO');

    if (fila.revocado_en) {
      // No se lanza el error aquí: un throw desharía la transacción y la revocación.
      await cerrarTodas(fila.usuario_id, trx);
      return { reutilizado: true };
    }
    if (new Date(fila.expira_en) <= new Date()) throw noAutorizado('La sesión expiró', 'REFRESH_EXPIRADO');

    const usuario = await usuarios.buscarPorId(fila.usuario_id, trx);
    if (!usuario?.activo) throw noAutorizado('La cuenta está desactivada', 'USUARIO_INACTIVO');

    const sesion = await emitirSesion(usuario, agente, trx);
    await trx('refresh_tokens')
      .where({ id: fila.id })
      .update({ revocado_en: trx.fn.now(), reemplazado_por: sesion._refreshId });

    return { usuario: await usuarios.obtenerPublico(usuario.id, trx), ...limpiar(sesion) };
  });

  if (resultado.reutilizado) {
    throw noAutorizado('Sesión reutilizada; se cerraron todas las sesiones', 'REFRESH_REUTILIZADO');
  }
  return resultado;
}

export async function cerrarSesion(refreshToken) {
  await db('refresh_tokens')
    .where({ token_hash: hashToken(refreshToken) })
    .whereNull('revocado_en')
    .update({ revocado_en: db.fn.now() });
}

/** Revoca todos los refresh y sube version_token (cierra sesión en todos lados). */
export async function cerrarTodas(usuarioId, trx = db) {
  await trx('refresh_tokens').where({ usuario_id: usuarioId }).whereNull('revocado_en').update({ revocado_en: trx.fn.now() });
  await usuarios.invalidarSesiones(usuarioId, trx);
}

export async function cambiarClave(usuarioId, { claveActual, claveNueva }, agente) {
  return db.transaction(async (trx) => {
    const usuario = await usuarios.buscarPorId(usuarioId, trx);
    if (!(await bcrypt.compare(claveActual, usuario.clave_hash))) {
      throw noAutorizado('La clave actual no es correcta', 'CREDENCIALES_INVALIDAS');
    }
    await trx('usuarios').where({ id: usuarioId }).update({ clave_hash: await hashClave(claveNueva), updated_at: trx.fn.now() });
    await cerrarTodas(usuarioId, trx);
    const actualizado = await usuarios.buscarPorId(usuarioId, trx);
    return limpiar(await emitirSesion(actualizado, agente, trx));
  });
}
