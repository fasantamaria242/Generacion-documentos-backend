import * as trabajos from '../services/trabajos.service.js';
import { csvTrabajo, datosZipFotos, escribirZipFotos } from '../services/exportacion.service.js';

export const listar = async (req, res) =>
  res.json({ datos: await trabajos.listar(req.usuario, { todos: req.datos.query.todos === 'true' }) });

export const crear = async (req, res) =>
  res.status(201).json({ trabajo: await trabajos.crear(req.datos.body, req.usuario.id) });

export const actualizar = async (req, res) =>
  res.json({ trabajo: await trabajos.actualizar(req.datos.params.id, req.datos.body, req.usuario) });

export const solicitarAcceso = async (req, res) =>
  res.status(201).json({ solicitud: await trabajos.solicitarAcceso(req.datos.params.id, req.usuario.id) });

export const listarSolicitudes = async (req, res) =>
  res.json({ datos: await trabajos.listarSolicitudes(req.datos.params.id, req.datos.query.estado) });

export const resolverSolicitud = async (req, res) => {
  const { id, usuarioId } = req.datos.params;
  res.json({ solicitud: await trabajos.resolverSolicitud(id, usuarioId, req.datos.body, req.usuario.id) });
};

export const miembros = async (req, res) => res.json({ datos: await trabajos.miembros(req.datos.params.id) });

export const personas = async (req, res) => res.json({ datos: await trabajos.personas(req.datos.params.id) });

/** CSV con todos los datos de los documentos enviados del trabajo (sin fotos). */
export async function csv(req, res) {
  const { contenido, nombreArchivo, total } = await csvTrabajo(req.datos.params.id);
  res.set({
    'Content-Type': 'text/csv; charset=utf-8',
    'Content-Disposition': `attachment; filename="${nombreArchivo}"; filename*=UTF-8''${encodeURIComponent(nombreArchivo)}`,
    'Cache-Control': 'private, no-store',
    'X-Total-Documentos': String(total),
  });
  res.send(contenido);
}

/** ZIP con todas las imágenes de los documentos enviados, por dirección y tipo de foto. */
export async function fotosZip(req, res) {
  const datos = await datosZipFotos(req.datos.params.id); // 404 antes de empezar a enviar
  res.set({
    'Content-Type': 'application/zip',
    'Content-Disposition': `attachment; filename="${datos.nombreArchivo}"; filename*=UTF-8''${encodeURIComponent(datos.nombreArchivo)}`,
    'Cache-Control': 'private, no-store',
    'X-Total-Fotos': String(datos.fotos.length),
  });
  let cerrada = false;
  req.on('close', () => { cerrada = !res.writableFinished; });
  try {
    await escribirZipFotos(datos, res, { cancelado: () => cerrada });
  } catch (err) {
    // Ya se enviaron cabeceras: solo queda cortar la conexión.
    console.error('Error al generar el ZIP de fotos:', err);
    res.destroy(err);
  }
}
