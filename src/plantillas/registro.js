import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

/**
 * Registro de tipos de planilla.
 *
 * Descubre las carpetas de `tipos/` al arrancar: cada una con un index.js que
 * exporta `definirTipo({...})`. Agregar una planilla = agregar una carpeta;
 * ningún otro archivo cambia (principio abierto/cerrado).
 * Las carpetas que empiezan con "_" (p. ej. _comun, _ejemplo) se ignoran.
 */

export const CARPETA_TIPOS = path.join(path.dirname(fileURLToPath(import.meta.url)), 'tipos');

export async function cargarTipos(carpeta = CARPETA_TIPOS) {
  const tipos = new Map();
  const carpetas = fs
    .readdirSync(carpeta, { withFileTypes: true })
    .filter((d) => d.isDirectory() && !d.name.startsWith('_') && !d.name.startsWith('.'))
    .map((d) => d.name)
    .sort();

  for (const nombre of carpetas) {
    const archivo = path.join(carpeta, nombre, 'index.js');
    if (!fs.existsSync(archivo)) throw new Error(`La carpeta de planilla "${nombre}" no tiene index.js`);
    const { default: tipo } = await import(pathToFileURL(archivo).href);
    if (!tipo?.definicion || !Object.isFrozen(tipo)) {
      throw new Error(`tipos/${nombre}/index.js debe exportar por defecto definirTipo({ ... })`);
    }
    if (tipos.has(tipo.codigo)) {
      throw new Error(`Código de planilla repetido "${tipo.codigo}" (tipos/${nombre} y otra carpeta)`);
    }
    tipos.set(tipo.codigo, tipo);
  }
  return tipos;
}

const TIPOS = await cargarTipos();

/** Todos los tipos de planilla instalados. */
export const listarTipos = () => [...TIPOS.values()];

/** Tipo por código (EER, ATC20_RAPIDA...). null si no existe. */
export const obtenerTipo = (codigo) => TIPOS.get(codigo) ?? null;
