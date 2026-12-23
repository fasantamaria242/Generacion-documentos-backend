import * as publico from '../services/publico.service.js';

export const buscar = async (req, res) => res.json(await publico.buscar(req.datos.query, req.usuario));
export const tipos = async (_req, res) => res.json({ datos: await publico.tipos() });
export const estadisticas = async (_req, res) => res.json({ porColor: await publico.estadisticas() });
export const trabajos = async (req, res) => res.json(await publico.trabajos(req.datos.query));
export const trabajo = async (req, res) => res.json({ trabajo: await publico.trabajo(req.datos.params.id) });
