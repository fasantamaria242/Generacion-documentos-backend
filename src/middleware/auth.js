import jwt from 'jsonwebtoken';
import { db } from '../db/knex.js';
import { verificarAcceso } from '../utils/tokens.js';
import { noAutorizado, prohibido } from '../utils/errores.js';
import { estadoMembresia } from '../services/trabajos.service.js';
import { env } from '../config/env.js';

/**
 * Exige un token de acceso válido en `Authorization: Bearer <token>`.
 * Además del JWT, consulta la base para confirmar que el usuario sigue activo y
 * que el token no fue invalidado (cambio de clave, desactivación, cambio de rol).
 * Deja el usuario en `req.usuario`.
 */
export async function autenticar(req, _res, next) {
  const cabecera = req.get('authorization') ?? '';
  const [tipo, token] = cabecera.split(' ');
  if (tipo !== 'Bearer' || !token) throw noAutorizado();

  let carga;
  try {
    carga = verificarAcceso(token);
  } catch (err) {
    if (err instanceof jwt.TokenExpiredError) {
      throw noAutorizado('El token expiró', 'TOKEN_EXPIRADO');
    }
    throw noAutorizado('Token inválido', 'TOKEN_INVALIDO');
  }

  const usuario = await db('usuarios')
    .select('id', 'nombre', 'correo', 'rol', 'activo', 'version_token')
    .where({ id: carga.sub })
    .first();

  if (!usuario || !usuario.activo) throw noAutorizado('Usuario inactivo o inexistente', 'USUARIO_INACTIVO');
  if (usuario.version_token !== carga.ver) throw noAutorizado('La sesión ya no es válida', 'TOKEN_REVOCADO');

  req.usuario = usuario;
  next();
}

/** Restringe la ruta a uno o más roles. Usar después de `autenticar`. */
export function requerirRol(...roles) {
  return (req, _res, next) => {
    if (!req.usuario) throw noAutorizado();
    if (!roles.includes(req.usuario.rol)) throw prohibido();
    next();
  };
}

/** Permite el acceso si es admin o si el recurso pertenece al propio usuario (`:id`). */
export function propioOAdmin(param = 'id') {
  return (req, _res, next) => {
    if (req.usuario.rol === 'admin' || req.usuario.id === req.params[param]) return next();
    throw prohibido();
  };
}

/**
 * El usuario debe ser miembro aceptado del trabajo (o admin).
 * `obtenerTrabajoId(req)` indica de dónde sacar el id (params, query o body).
 */
export function requerirMiembro(obtenerTrabajoId) {
  return async (req, _res, next) => {
    if (req.usuario.rol === 'admin') return next();
    const trabajoId = obtenerTrabajoId(req);
    if ((await estadoMembresia(trabajoId, req.usuario.id)) !== 'aceptado') {
      throw prohibido('Debe ser miembro aceptado del trabajo');
    }
    next();
  };
}

/**
 * Como `autenticar`, pero la sesión es opcional: sin cabecera Authorization se
 * sigue como visitante (req.usuario = undefined). Con un token inválido o
 * vencido responde 401 igual, para que la app renueve la sesión.
 */
export function autenticarOpcional(req, res, next) {
  if (!req.get('authorization')) return next();
  return autenticar(req, res, next);
}

/**
 * Para leer documentos enviados de trabajos: sesión opcional si
 * DOCUMENTOS_PUBLICOS=true; si no, obligatoria.
 */
export function autenticarLectura(req, res, next) {
  return env.DOCUMENTOS_PUBLICOS ? autenticarOpcional(req, res, next) : autenticar(req, res, next);
}
