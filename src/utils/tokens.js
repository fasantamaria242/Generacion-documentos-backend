import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';

const EMISOR = 'eer-api';

/** Token de acceso corto (JWT). `ver` permite invalidarlo subiendo version_token. */
export function firmarAcceso(usuario) {
  return jwt.sign({ rol: usuario.rol, ver: usuario.version_token }, env.JWT_ACCESS_SECRET, {
    subject: usuario.id,
    expiresIn: env.JWT_ACCESS_EXPIRA,
    issuer: EMISOR,
    algorithm: 'HS256',
  });
}

export function verificarAcceso(token) {
  return jwt.verify(token, env.JWT_ACCESS_SECRET, { issuer: EMISOR, algorithms: ['HS256'] });
}

/** Token de renovación: aleatorio y opaco. En la base solo se guarda su hash. */
export function generarRefresh() {
  const token = crypto.randomBytes(48).toString('base64url');
  return { token, hash: hashToken(token) };
}

export function hashToken(token) {
  return crypto.createHash('sha256').update(token).digest('hex');
}
