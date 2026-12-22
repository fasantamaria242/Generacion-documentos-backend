import multer from 'multer';
import { env } from '../config/env.js';
import { detectarImagen } from '../services/almacenamiento.service.js';
import { ErrorHttp, solicitudInvalida } from '../utils/errores.js';

const subir = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: env.MAX_FOTO_MB * 1024 * 1024, files: 1, fields: 5 },
});

/**
 * Recibe una imagen en el campo multipart `archivo` (desde la galería, la cámara
 * o un croquis dibujado). Verifica que sea JPEG, PNG o WebP por su contenido.
 */
export function recibirImagen(req, res, next) {
  subir.single('archivo')(req, res, (err) => {
    if (err instanceof multer.MulterError) {
      if (err.code === 'LIMIT_FILE_SIZE') {
        return next(new ErrorHttp(413, `La imagen supera ${env.MAX_FOTO_MB} MB`, { codigo: 'DEMASIADO_GRANDE' }));
      }
      return next(solicitudInvalida(`Error al subir: ${err.message}`));
    }
    if (err) return next(err);
    if (!req.file) return next(solicitudInvalida('Adjunte una imagen en el campo "archivo"'));
    const mime = detectarImagen(req.file.buffer);
    if (!mime) return next(solicitudInvalida('Formato no admitido: use JPEG, PNG o WebP'));
    req.file.mimeReal = mime;
    next();
  });
}
