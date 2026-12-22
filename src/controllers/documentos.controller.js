import * as documentos from '../services/documentos.service.js';
import { generarPdf } from '../services/pdf.service.js';

export async function crear(req, res) {
  const { documento, duplicado } = await documentos.crear(req.usuario, req.datos.body);
  res.status(duplicado ? 200 : 201).json({ documento, duplicado });
}

export const actualizar = async (req, res) =>
  res.json({ documento: await documentos.actualizar(req.datos.params.id, req.usuario, req.datos.body) });

export const enviar = async (req, res) =>
  res.json(await documentos.enviar(req.datos.params.id, req.usuario, req.datos.body));

export async function eliminar(req, res) {
  await documentos.eliminarBorrador(req.datos.params.id, req.usuario);
  res.status(204).end();
}

export const obtener = async (req, res) => res.json(await documentos.obtener(req.datos.params.id, req.usuario));

export const buscar = async (req, res) => res.json(await documentos.buscar(req.usuario, req.datos.query));

export const autores = async (req, res) => res.json({ datos: await documentos.autoresVisibles(req.usuario) });

export const resumen = async (req, res) => res.json(await documentos.resumen(req.datos.query.trabajoId));

// ---- Fotos ----

export async function subirFoto(req, res) {
  const foto = await documentos.agregarFoto(req.datos.params.id, req.usuario, {
    ...req.datos.body,
    buffer: req.file.buffer,
    mime: req.file.mimeReal,
    nombreOriginal: req.file.originalname,
  });
  res.status(201).json({ foto });
}

export async function verFoto(req, res, next) {
  const { foto, stream } = await documentos.obtenerArchivoFoto(req.datos.params.id, req.usuario);
  res.set({
    'Content-Type': foto.mime,
    'Content-Length': foto.bytes,
    'Cache-Control': 'private, max-age=86400, immutable',
  });
  stream.on('error', next).pipe(res);
}

export async function eliminarFoto(req, res) {
  await documentos.eliminarFoto(req.datos.params.id, req.usuario);
  res.status(204).end();
}

/** PDF del documento con el formato de la planilla (borradores llevan marca de agua). */
export async function pdf(req, res) {
  const { buffer, nombreArchivo } = await generarPdf(req.datos.params.id, req.usuario);
  res.set({
    'Content-Type': 'application/pdf',
    'Content-Length': buffer.length,
    'Content-Disposition': `attachment; filename="${nombreArchivo}"; filename*=UTF-8''${encodeURIComponent(nombreArchivo)}`,
    'Cache-Control': 'private, no-store',
  });
  res.send(buffer);
}
