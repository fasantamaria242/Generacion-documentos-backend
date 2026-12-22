import * as plantillas from '../services/plantillas.service.js';
import { validarRespuestas } from '../plantillas/validador.js';
import { clasificar } from '../plantillas/index.js';

/** Tipos de planilla disponibles para crear documentos. */
export const tipos = async (_req, res) => res.json({ datos: await plantillas.listarActivas() });

export const listarTodas = async (_req, res) => res.json({ datos: await plantillas.listarTodas() });

/** Definición completa (secciones y campos). La app la guarda para trabajar sin señal. */
export async function obtenerActiva(req, res) {
  const p = await plantillas.activaPorCodigo(req.datos.params.codigo);
  res.set('ETag', `"${p.id}-${new Date(p.updated_at).getTime()}"`);
  res.json({ plantilla: p });
}

export const obtener = async (req, res) => res.json({ plantilla: await plantillas.obtener(req.datos.params.id) });

/** Valida y calcula la clasificación sugerida sin guardar nada. */
export async function previsualizar(req, res) {
  const p = await plantillas.obtener(req.datos.params.id);
  const { respuestas } = req.datos.body;
  res.json({
    errores: validarRespuestas(p.definicion, respuestas),
    clasificacionSugerida: clasificar(p.definicion, respuestas),
  });
}

export const activar = async (req, res) => res.json({ plantilla: await plantillas.activar(req.datos.params.id) });
