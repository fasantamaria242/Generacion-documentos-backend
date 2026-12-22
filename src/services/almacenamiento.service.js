import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import { env } from '../config/env.js';

/**
 * Almacenamiento de archivos (fotos, croquis, firmas).
 * Hoy guarda en disco local (UPLOADS_DIR). Para S3, Cloudflare R2 o Cloudinary
 * basta con escribir otro objeto con estos mismos tres métodos.
 */
const raiz = path.resolve(env.UPLOADS_DIR);

const EXTENSIONES = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' };

function rutaSegura(clave) {
  const ruta = path.resolve(raiz, clave);
  if (!ruta.startsWith(raiz + path.sep)) throw new Error('Clave de almacenamiento inválida');
  return ruta;
}

const local = {
  async guardar(carpeta, buffer, mime) {
    const clave = `${carpeta}/${crypto.randomUUID()}.${EXTENSIONES[mime] ?? 'bin'}`;
    const ruta = rutaSegura(clave);
    await fsp.mkdir(path.dirname(ruta), { recursive: true });
    await fsp.writeFile(ruta, buffer, { flag: 'wx' });
    return clave;
  },
  leer(clave) {
    return fs.createReadStream(rutaSegura(clave));
  },
  async eliminar(clave) {
    await fsp.rm(rutaSegura(clave), { force: true });
  },
};

export const almacenamiento = { local }[env.ALMACENAMIENTO];

/** Detecta el tipo real por sus primeros bytes (no confía en el nombre ni en el mime del cliente). */
export function detectarImagen(buffer) {
  if (buffer.length < 12) return null;
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) return 'image/jpeg';
  if (buffer.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'image/png';
  if (buffer.toString('ascii', 0, 4) === 'RIFF' && buffer.toString('ascii', 8, 12) === 'WEBP') return 'image/webp';
  return null;
}

/** Lee un archivo completo en memoria (para incrustarlo en el PDF). */
export async function leerBuffer(clave) {
  const partes = [];
  for await (const trozo of almacenamiento.leer(clave)) partes.push(trozo);
  return Buffer.concat(partes);
}
