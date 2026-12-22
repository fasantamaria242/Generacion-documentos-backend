import * as trabajos from '../services/trabajos.service.js';

export const listar = async (req, res) =>
  res.json({ datos: await trabajos.listar(req.usuario, { todos: req.datos.query.todos === 'true' }) });

export const crear = async (req, res) =>
  res.status(201).json({ trabajo: await trabajos.crear(req.datos.body, req.usuario.id) });

export const actualizar = async (req, res) =>
  res.json({ trabajo: await trabajos.actualizar(req.datos.params.id, req.datos.body) });

export const solicitarAcceso = async (req, res) =>
  res.status(201).json({ solicitud: await trabajos.solicitarAcceso(req.datos.params.id, req.usuario.id) });

export const listarSolicitudes = async (req, res) =>
  res.json({ datos: await trabajos.listarSolicitudes(req.datos.params.id, req.datos.query.estado) });

export const resolverSolicitud = async (req, res) => {
  const { id, usuarioId } = req.datos.params;
  res.json({ solicitud: await trabajos.resolverSolicitud(id, usuarioId, req.datos.body, req.usuario.id) });
};

export const miembros = async (req, res) => res.json({ datos: await trabajos.miembros(req.datos.params.id) });
