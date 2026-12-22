/**
 * Punto de entrada del módulo de plantillas (lo que usa el resto del backend).
 *
 * Los tipos de planilla viven en tipos/<carpeta>/ y se descubren solos
 * (ver registro.js y tipos/LEAME.md). Este archivo no cambia al agregar planillas.
 */
export { recorrerCampos, buscarCampo, revisarDefinicion } from './estructura.js';
export { listarTipos, obtenerTipo } from './registro.js';
export { clasificar, describir } from './clasificacion.js';

import { listarTipos } from './registro.js';

/** Definiciones de todas las planillas instaladas (las carga el seed a la base). */
export const DEFINICIONES = listarTipos().map((t) => t.definicion);
