import { ErrorHttp } from '../utils/errores.js';
import { env } from '../config/env.js';

// Mensajes claros para las restricciones de la base de datos.
const RESTRICCIONES = {
  documentos_enviado_completo:
    'La base de datos aún exige un trabajo para enviar. Aplique la migración nueva: en la carpeta backend ejecute "npm run migrate" y reinicie el servidor.',
  documentos_dano_rango: 'El % de daño debe estar entre 0 y 100',
};

const PROBLEMAS_BASE = {
  ECONNREFUSED: 'No hay conexión con PostgreSQL: ¿está instalado y encendido?',
  ENOTFOUND: 'No se encuentra el servidor de PostgreSQL indicado en DATABASE_URL',
  ETIMEDOUT: 'PostgreSQL no responde (tiempo de espera agotado)',
  '28P01': 'Usuario o clave de PostgreSQL incorrectos: revise DATABASE_URL en backend/.env',
  '28000': 'PostgreSQL rechazó la conexión: revise el usuario en DATABASE_URL',
  '3D000': 'La base de datos no existe: ejecute "npm run setup" en backend',
  '42P01': 'Faltan tablas en la base: ejecute "npm run migrate" en backend',
};

export function rutaNoEncontrada(req, _res, next) {
  next(new ErrorHttp(404, `Ruta no encontrada: ${req.method} ${req.originalUrl}`, { codigo: 'RUTA_NO_ENCONTRADA' }));
}

// Express 5 envía aquí también los errores de funciones async.
// eslint-disable-next-line no-unused-vars
export function manejarErrores(err, _req, res, _next) {
  if (err instanceof ErrorHttp) {
    return res.status(err.status).json({
      error: { mensaje: err.message, codigo: err.codigo, detalles: err.detalles },
    });
  }

  // JSON mal formado en el body.
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: { mensaje: 'JSON inválido', codigo: 'JSON_INVALIDO' } });
  }
  if (err.type === 'entity.too.large') {
    return res.status(413).json({ error: { mensaje: 'Cuerpo demasiado grande', codigo: 'DEMASIADO_GRANDE' } });
  }

  // Violaciones de restricciones de Postgres.
  if (err.code === '23505') {
    return res.status(409).json({ error: { mensaje: 'Registro duplicado', codigo: 'DUPLICADO' } });
  }
  if (err.code === '23503') {
    return res.status(409).json({ error: { mensaje: 'Referencia inválida', codigo: 'REFERENCIA_INVALIDA' } });
  }
  if (err.code === '23514') {
    console.error(`[base de datos] Restricción no cumplida: ${err.constraint}`);
    const mensaje =
      RESTRICCIONES[err.constraint] ??
      (env.NODE_ENV === 'development' ? `Restricción de datos no cumplida (${err.constraint})` : 'Restricción de datos no cumplida');
    return res.status(400).json({ error: { mensaje, codigo: 'RESTRICCION' } });
  }

  // Problemas con la base de datos: mensaje claro en vez de un 500 genérico.
  const problemaBase = PROBLEMAS_BASE[err.code];
  if (problemaBase) {
    console.error(`[base de datos] ${problemaBase} (${err.code}: ${err.message})`);
    return res.status(503).json({
      error: {
        mensaje: env.NODE_ENV === 'production' ? 'Servicio no disponible, intente más tarde' : problemaBase,
        codigo: 'BASE_NO_DISPONIBLE',
      },
    });
  }

  console.error(err);
  res.status(500).json({
    error: {
      mensaje: env.NODE_ENV === 'development' ? `Error interno: ${err.message}` : 'Error interno del servidor',
      codigo: 'ERROR_INTERNO',
    },
  });
}
